import { describe, expect, it } from "vitest";
import { CLUB, fakeVenueBook } from "./fakes";
import { VenueNotFoundError } from "../domain/errors";
import {
  makeFindVenuePhoto,
  makeListClubVenues,
  makeRemoveClubVenue,
  makeRemoveVenuePhoto,
  makeSetVenuePhoto,
} from "./venues";

const clubs = { findBySlug: async (slug: string) => (slug === CLUB.slug ? CLUB : null) };

const IMAGE = { bytes: new Uint8Array([1]), contentType: "image/jpeg" };

function setup() {
  const venues = fakeVenueBook();
  const photos = { save: async () => "voley/cancha.jpg" };
  return {
    venues,
    list: makeListClubVenues({ clubs, venues }),
    remove: makeRemoveClubVenue({ clubs, venues }),
    setPhoto: makeSetVenuePhoto({ clubs, venues, photos }),
    removePhoto: makeRemoveVenuePhoto({ clubs, venues }),
    findPhoto: makeFindVenuePhoto({ venues }),
  };
}

describe("Lugares guardados del club", () => {
  it("lista primero el último lugar usado, sin repetir", async () => {
    const { venues, list } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    await venues.remember(CLUB.id, { name: "Coliseo B", mapsUrl: null });
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: "https://maps.app.goo.gl/a" });
    expect(await list(CLUB.slug)).toEqual([
      {
        id: expect.any(String),
        name: "Coliseo A",
        mapsUrl: "https://maps.app.goo.gl/a",
        photoUrl: null,
      },
      { id: expect.any(String), name: "Coliseo B", mapsUrl: null, photoUrl: null },
    ]);
  });

  it("guardar sin link no borra el link que ya tenía", async () => {
    const { venues, list } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: "https://maps.app.goo.gl/a" });
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    expect((await list(CLUB.slug))[0].mapsUrl).toBe("https://maps.app.goo.gl/a");
  });

  it("eliminar lo saca de la lista del club", async () => {
    const { venues, list, remove } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    const [venue] = await list(CLUB.slug);
    await remove({ clubSlug: CLUB.slug, venueId: venue.id });
    expect(await list(CLUB.slug)).toEqual([]);
  });

  it("no elimina lugares de otro club", async () => {
    const { venues, list, remove } = setup();
    await venues.remember("otro-club", { name: "Coliseo X", mapsUrl: null });
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    const [own] = await list(CLUB.slug);
    await remove({ clubSlug: CLUB.slug, venueId: "venue-1" });
    expect(await list(CLUB.slug)).toEqual([own]);
    expect(await venues.listInClub("otro-club")).toHaveLength(1);
  });

  it("la foto de la cancha aparece en la lista y en las convocatorias de ese lugar", async () => {
    const { venues, list, setPhoto, findPhoto } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    const [venue] = await list(CLUB.slug);
    await setPhoto({ clubSlug: CLUB.slug, venueId: venue.id, image: IMAGE });
    expect((await list(CLUB.slug))[0].photoUrl).toBe("/logos/voley/cancha.jpg");
    expect(await findPhoto({ clubId: CLUB.id, venueName: " Coliseo A " })).toBe(
      "/logos/voley/cancha.jpg",
    );
  });

  it("eliminar la foto deja el lugar sin foto", async () => {
    const { venues, list, setPhoto, removePhoto, findPhoto } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    const [venue] = await list(CLUB.slug);
    await setPhoto({ clubSlug: CLUB.slug, venueId: venue.id, image: IMAGE });
    await removePhoto({ clubSlug: CLUB.slug, venueId: venue.id });
    expect(await findPhoto({ clubId: CLUB.id, venueName: "Coliseo A" })).toBeNull();
  });

  it("no cambia la foto de un lugar de otro club", async () => {
    const { venues, setPhoto, removePhoto } = setup();
    await venues.remember("otro-club", { name: "Coliseo X", mapsUrl: null });
    const [foreign] = await venues.listInClub("otro-club");
    await expect(
      setPhoto({ clubSlug: CLUB.slug, venueId: foreign.id, image: IMAGE }),
    ).rejects.toBeInstanceOf(VenueNotFoundError);
    await expect(removePhoto({ clubSlug: CLUB.slug, venueId: foreign.id })).rejects.toBeInstanceOf(
      VenueNotFoundError,
    );
  });

  it("un lugar con el mismo nombre en otro club no presta su foto", async () => {
    const { venues, setPhoto, findPhoto } = setup();
    await venues.remember(CLUB.id, { name: "Coliseo A", mapsUrl: null });
    const [own] = await venues.listInClub(CLUB.id);
    await setPhoto({ clubSlug: CLUB.slug, venueId: own.id, image: IMAGE });
    expect(await findPhoto({ clubId: "otro-club", venueName: "Coliseo A" })).toBeNull();
  });
});
