import { describe, expect, test } from "vitest";
import { ClubNotFoundError, ClubSlugTakenError, InvalidColorError } from "../domain/errors";
import { fakeClubRepository, fakeLogoStorage, profileProps } from "./fakes";
import { makeUpdateClubProfile } from "./update-club-profile";

const png = { bytes: new Uint8Array(100), contentType: "image/png" };

function setup(logoKey: string | null = "old.png") {
  const repo = fakeClubRepository([{ slug: "voleymiraflores", logoKey, ...profileProps() }]);
  const logos = fakeLogoStorage();
  const update = makeUpdateClubProfile({ clubs: repo.repository, logos: logos.storage });
  return { repo, logos, update };
}

describe("HU-02: updateClubProfile (editable en cualquier momento)", () => {
  test("HU-02: cambia los campos del perfil", async () => {
    const { update, repo } = setup();
    await update({
      clubSlug: "voleymiraflores",
      profile: profileProps({
        name: "Nuevo nombre",
        description: "Hola",
        primaryColor: "#FF0000",
        instagramUrl: "instagram.com/club",
      }),
      logo: null,
    });
    expect(repo.clubs.get("nuevonombre")).toMatchObject({
      name: "Nuevo nombre",
      description: "Hola",
      primaryColor: "#ff0000",
      instagramUrl: "https://instagram.com/club",
    });
  });

  test("HU-02: sin logo nuevo conserva el actual", async () => {
    const { update, repo } = setup();
    await update({ clubSlug: "voleymiraflores", profile: profileProps(), logo: null });
    expect(repo.clubs.get("voleymiraflores")?.logoKey).toBe("old.png");
  });

  test("HU-02: un logo nuevo reemplaza la key", async () => {
    const { update, repo, logos } = setup();
    await update({ clubSlug: "voleymiraflores", profile: profileProps(), logo: png });
    const logoKey = repo.clubs.get("voleymiraflores")?.logoKey;
    expect(logoKey).not.toBe("old.png");
    expect(logoKey).toMatch(/^[a-z0-9-]+\.png$/);
    expect(logos.saved.has(logoKey!)).toBe(true);
  });

  test("HU-02: un club inexistente da ClubNotFoundError", async () => {
    const { update } = setup();
    await expect(
      update({ clubSlug: "no-existe", profile: profileProps(), logo: null }),
    ).rejects.toThrow(ClubNotFoundError);
  });

  test("HU-02: un color inválido se rechaza y no cambia nada", async () => {
    const { update, repo } = setup();
    await expect(
      update({
        clubSlug: "voleymiraflores",
        profile: profileProps({ primaryColor: "rojo" }),
        logo: null,
      }),
    ).rejects.toThrow(InvalidColorError);
    expect(repo.clubs.get("voleymiraflores")?.primaryColor).toBeNull();
  });

  test("cambiar el nombre cambia el link y el anterior redirige al nuevo", async () => {
    const { update, repo } = setup();
    const result = await update({
      clubSlug: "voleymiraflores",
      profile: profileProps({ name: "Vóley Sora-Lima" }),
      logo: null,
    });
    expect(result.slug).toBe("voleysoralima");
    expect(repo.clubs.has("voleymiraflores")).toBe(false);
    expect(await repo.repository.findRenamedSlug("voleymiraflores")).toBe("voleysoralima");
  });

  test("con el mismo nombre el link no cambia", async () => {
    const { update, repo } = setup();
    const result = await update({
      clubSlug: "voleymiraflores",
      profile: profileProps(),
      logo: null,
    });
    expect(result.slug).toBe("voleymiraflores");
    expect(repo.redirects.size).toBe(0);
  });

  test("no se puede tomar el nombre de otro club", async () => {
    const { update, repo } = setup();
    await repo.repository.createWithAdmin({
      slug: "sora",
      profile: profileProps({ name: "Sora" }),
      logoKey: null,
      adminUserId: "u2",
    });
    await expect(
      update({ clubSlug: "voleymiraflores", profile: profileProps({ name: "SORA" }), logo: null }),
    ).rejects.toThrow(ClubSlugTakenError);
    expect(repo.clubs.get("voleymiraflores")?.name).toBe("Vóley Miraflores");
  });
});
