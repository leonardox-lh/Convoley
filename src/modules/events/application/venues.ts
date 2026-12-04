import { VenueNotFoundError } from "../domain/errors";
import type { ClubReader, GroupPhotos, VenueBook } from "./ports";
import { requireClub } from "./require-club";

type Deps = { clubs: ClubReader; venues: VenueBook };

export function makeListClubVenues(deps: Deps) {
  return async function listClubVenues(clubSlug: string) {
    const club = await requireClub(deps.clubs, clubSlug);
    return deps.venues.listInClub(club.id);
  };
}

/** Takes the place off the club's list; events already held there keep it. */
export function makeRemoveClubVenue(deps: Deps) {
  return async function removeClubVenue(input: { clubSlug: string; venueId: string }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    await deps.venues.remove(club.id, input.venueId);
  };
}

/** A photo of the court so players know the place; a new one replaces the last. */
export function makeSetVenuePhoto(deps: Deps & { photos: GroupPhotos }) {
  return async function setVenuePhoto(input: {
    clubSlug: string;
    venueId: string;
    image: { bytes: Uint8Array; contentType: string };
  }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    // shortcut: a replaced or removed photo stays in the bucket, like the group photo; delete it if storage grows.
    const key = await deps.photos.save(input.clubSlug, input.image);
    if (!(await deps.venues.setPhotoKey(club.id, input.venueId, key))) {
      throw new VenueNotFoundError(input.venueId);
    }
  };
}

export function makeRemoveVenuePhoto(deps: Deps) {
  return async function removeVenuePhoto(input: { clubSlug: string; venueId: string }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    if (!(await deps.venues.setPhotoKey(club.id, input.venueId, null))) {
      throw new VenueNotFoundError(input.venueId);
    }
  };
}

/** Events keep their venue by name, so the photo is the one of the club's place with that name. */
export function makeFindVenuePhoto(deps: { venues: VenueBook }) {
  return function findVenuePhoto(input: { clubId: string; venueName: string }) {
    return deps.venues.findPhotoUrl(input.clubId, input.venueName.trim());
  };
}
