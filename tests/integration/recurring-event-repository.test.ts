import { execSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { prismaRecurringEventRepository } from "@/modules/events/infrastructure/prisma-recurring-event-repository";

config({ path: ".env.local", quiet: true });

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is not set.");
const testUrl = new URL(TEST_DATABASE_URL);
// Guard: only ever touch a local *_test database.
if (!["localhost", "127.0.0.1"].includes(testUrl.hostname)) {
  throw new Error(`Refusing to run: host "${testUrl.hostname}" is not local.`);
}
if (!testUrl.pathname.slice(1).endsWith("_test")) {
  throw new Error("Refusing to run: database name does not end in _test.");
}

let db: PrismaClient;
let clubId: string;
let communityId: string;

beforeAll(async () => {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: "pipe",
  });
  db = new PrismaClient({ adapter: new PrismaPg({ connectionString: TEST_DATABASE_URL }) });
  const club = await db.club.create({
    data: { slug: `recurrentes-${Date.now()}`, name: "Club recurrentes" },
  });
  clubId = club.id;
  communityId = (await db.community.create({ data: { clubId, name: "General" } })).id;
});

afterAll(async () => {
  if (!db) return;
  await db.event.deleteMany({ where: { clubId } });
  await db.recurringEvent.deleteMany({ where: { clubId } });
  await db.community.deleteMany({ where: { clubId } });
  await db.club.delete({ where: { id: clubId } });
  await db.$disconnect();
});

const SLOT = new Date("2030-12-03T01:00:00Z");

describe("Recurrentes en la base de datos", () => {
  it("editar cambia los datos de la plantilla", async () => {
    const recurring = prismaRecurringEventRepository(db);
    const template = {
      clubId,
      communityId,
      title: "Mixto martes",
      venueName: "Coliseo",
      mapsUrl: null,
      priceCents: 1500,
      capacity: 18,
      category: "mixed" as const,
      rules: null,
      weekday: 2,
      startMinute: 20 * 60,
      endMinute: 22 * 60,
      publishDaysBefore: 6,
    };
    const { id } = await recurring.create(template);
    await recurring.update({ ...template, id, title: "Mixto nivel medio", priceCents: 2000 });
    const [saved] = await recurring.listInClub(clubId);
    expect(saved).toMatchObject({ title: "Mixto nivel medio", priceCents: 2000, weekday: 2 });
  });

  it("eliminar borra la plantilla y deja las fechas publicadas como convocatorias sueltas", async () => {
    const recurring = prismaRecurringEventRepository(db);
    const [template] = await recurring.listInClub(clubId);
    await recurring.publishOccurrences(template!, [SLOT]);

    expect(await recurring.remove(clubId, template!.id)).toBe(true);

    expect(await recurring.listInClub(clubId)).toHaveLength(0);
    const events = await db.event.findMany({ where: { clubId } });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ recurringEventId: null, recurringSlot: null });
  });

  it("no elimina una recurrente de otro club", async () => {
    const recurring = prismaRecurringEventRepository(db);
    expect(await recurring.remove("otro-club", "no-existe")).toBe(false);
  });
});
