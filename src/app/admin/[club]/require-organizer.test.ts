import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectError = new Error("NEXT_REDIRECT");
const mocks = vi.hoisted(() => ({
  currentUserId: vi.fn(),
  isPlatformAdmin: vi.fn(),
  findClubMembership: vi.fn(),
  findClubBySlug: vi.fn(),
  isClubSuspended: vi.fn(),
  isClubPro: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/modules/identity", () => ({
  currentUserId: mocks.currentUserId,
  isPlatformAdmin: mocks.isPlatformAdmin,
  SIGN_IN_PATH: "/ingresar",
}));
vi.mock("@/modules/clubs", async () => ({
  can: (await import("@/modules/clubs/domain/permissions")).can,
  findClubMembership: mocks.findClubMembership,
  findClubBySlug: mocks.findClubBySlug,
}));
vi.mock("@/modules/billing", () => ({
  isClubSuspended: mocks.isClubSuspended,
  isClubPro: mocks.isClubPro,
}));

const { requireOrganizer } = await import("./require-organizer");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.redirect.mockImplementation(() => {
    throw redirectError;
  });
  mocks.currentUserId.mockResolvedValue("user-1");
  mocks.isPlatformAdmin.mockResolvedValue(false);
  mocks.findClubMembership.mockResolvedValue(null);
  mocks.findClubBySlug.mockResolvedValue({ id: "club-1", slug: "otro-club" });
  mocks.isClubSuspended.mockResolvedValue(false);
});

describe("acceso al panel de un club", () => {
  it("un usuario que no es miembro ni admin de plataforma no entra", async () => {
    expect(await requireOrganizer("otro-club", "run_game_day")).toBeNull();
  });

  it("un ayudante no gestiona el club", async () => {
    mocks.findClubMembership.mockResolvedValue({ role: "helper", clubId: "club-1" });
    expect(await requireOrganizer("otro-club", "manage_club")).toBeNull();
  });

  it("un miembro de un club suspendido va a la página de suspendido", async () => {
    mocks.findClubMembership.mockResolvedValue({ role: "admin", clubId: "club-1" });
    mocks.isClubSuspended.mockResolvedValue(true);
    await expect(requireOrganizer("otro-club", "run_game_day")).rejects.toBe(redirectError);
  });

  it("el admin de plataforma entra como admin a un club del que no es miembro", async () => {
    mocks.isPlatformAdmin.mockResolvedValue(true);
    expect(await requireOrganizer("otro-club", "manage_club")).toEqual({
      userId: "user-1",
      role: "admin",
      clubId: "club-1",
    });
  });

  it("el admin de plataforma entra aunque el club esté suspendido", async () => {
    mocks.isPlatformAdmin.mockResolvedValue(true);
    mocks.isClubSuspended.mockResolvedValue(true);
    expect(await requireOrganizer("otro-club", "manage_club")).not.toBeNull();
  });

  it("el admin de plataforma recibe null si el club no existe", async () => {
    mocks.isPlatformAdmin.mockResolvedValue(true);
    mocks.findClubBySlug.mockResolvedValue(null);
    expect(await requireOrganizer("no-existe", "run_game_day")).toBeNull();
  });
});
