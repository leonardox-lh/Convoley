import { describe, expect, test } from "vitest";
import { InvalidPlanError, PlanNotFoundError } from "../domain/errors";
import type { PlanInput } from "../domain/plan";
import type { PlanRepository, StoredPlan } from "./ports";
import { makeCreatePlan, makeSetPlanActive, makeSetPlanImage, makeUpdatePlan } from "./plans";

function fakePlans(initial: StoredPlan[] = []) {
  const rows = [...initial];
  const plans: PlanRepository = {
    create: async (clubId, plan, imageKey) => {
      const id = `plan-${rows.length + 1}`;
      rows.push({ id, clubId, isActive: true, imageKey, ...plan });
      return { id };
    },
    find: async (id) => rows.find((row) => row.id === id) ?? null,
    update: async (id, plan) => {
      Object.assign(
        rows.find((row) => row.id === id)!,
        plan,
      );
    },
    setActive: async (id, isActive) => {
      rows.find((row) => row.id === id)!.isActive = isActive;
    },
    setImageKey: async (id, imageKey) => {
      rows.find((row) => row.id === id)!.imageKey = imageKey;
    },
  };
  return { plans, rows };
}

const input: PlanInput = {
  name: "Mensualidad",
  priceCents: 12_000,
  creditCount: null,
  validityDays: 30,
  communityIds: ["amateur"],
};
const club = { id: "club-1", slug: "voley" };
const communities = { idsOf: async () => ["general", "amateur"] };
function fakeImages() {
  const saved: string[] = [];
  return { saved, images: { save: async () => `key-${saved.push("x")}` } };
}
const photo = { bytes: new Uint8Array([1]), contentType: "image/png" };

describe("HU-26: crear planes o paquetes", () => {
  test("guarda precio, vigencia y comunidades del plan", async () => {
    const { plans, rows } = fakePlans();
    await makeCreatePlan({ plans, communities, images: fakeImages().images })({
      club,
      plan: input,
    });
    expect(rows[0]).toMatchObject({ clubId: "club-1", ...input, isActive: true });
  });

  test("no acepta comunidades de otro club", async () => {
    const { plans, rows } = fakePlans();
    await expect(
      makeCreatePlan({ plans, communities, images: fakeImages().images })({
        club,
        plan: { ...input, communityIds: ["ajena"] },
      }),
    ).rejects.toBeInstanceOf(InvalidPlanError);
    expect(rows).toHaveLength(0);
  });

  test("se desactiva sin editarlo, solo dentro del propio club", async () => {
    const { plans, rows } = fakePlans([
      { id: "plan-1", clubId: "club-1", isActive: true, imageKey: null, ...input },
    ]);
    const setActive = makeSetPlanActive({ plans });
    await expect(
      setActive({ clubId: "otro", planId: "plan-1", isActive: false }),
    ).rejects.toBeInstanceOf(PlanNotFoundError);
    await setActive({ clubId: "club-1", planId: "plan-1", isActive: false });
    expect(rows[0]!.isActive).toBe(false);
  });
});

describe("foto del plan", () => {
  test("se guarda al crear el plan; uno rechazado no sube la foto", async () => {
    const { plans, rows } = fakePlans();
    const { images, saved } = fakeImages();
    const create = makeCreatePlan({ plans, communities, images });
    await create({ club, plan: input, image: photo });
    expect(rows[0]!.imageKey).toBe("key-1");
    await expect(
      create({ club, plan: { ...input, communityIds: [] }, image: photo }),
    ).rejects.toBeInstanceOf(InvalidPlanError);
    expect(saved).toHaveLength(1);
  });

  test("se cambia o se quita, solo dentro del propio club", async () => {
    const { plans, rows } = fakePlans([
      { id: "plan-1", clubId: "club-1", isActive: true, imageKey: null, ...input },
    ]);
    const setImage = makeSetPlanImage({ plans, images: fakeImages().images });
    await expect(
      setImage({ club: { id: "otro", slug: "otro" }, planId: "plan-1", image: photo }),
    ).rejects.toBeInstanceOf(PlanNotFoundError);
    await setImage({ club, planId: "plan-1", image: photo });
    expect(rows[0]!.imageKey).toBe("key-1");
    await setImage({ club, planId: "plan-1", image: null });
    expect(rows[0]!.imageKey).toBeNull();
  });
});

describe("editar un plan", () => {
  const stored = (): StoredPlan => ({
    id: "plan-1",
    clubId: "club-1",
    isActive: true,
    imageKey: "foto",
    ...input,
  });

  test("cambia sus comunidades y condiciones, sin tocar foto ni estado", async () => {
    const { plans, rows } = fakePlans([stored()]);
    const changes = { ...input, name: " 8 fechas ", creditCount: 8, communityIds: ["general"] };
    await makeUpdatePlan({ plans, communities })({ club, planId: "plan-1", plan: changes });
    expect(rows[0]).toEqual({ ...stored(), ...changes, name: "8 fechas" });
  });

  test("solo dentro del propio club y con comunidades del club", async () => {
    const { plans, rows } = fakePlans([stored()]);
    const update = makeUpdatePlan({ plans, communities });
    await expect(
      update({ club: { id: "otro", slug: "otro" }, planId: "plan-1", plan: input }),
    ).rejects.toBeInstanceOf(PlanNotFoundError);
    await expect(
      update({ club, planId: "plan-1", plan: { ...input, communityIds: ["ajena"] } }),
    ).rejects.toBeInstanceOf(InvalidPlanError);
    expect(rows[0]).toEqual(stored());
  });
});
