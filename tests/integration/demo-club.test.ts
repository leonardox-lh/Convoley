import { execSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";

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

const RUN_ID = Date.now();
const slug = `demo${RUN_ID}`;

// Loads app modules that read DATABASE_URL at import, so it is imported after pointing it at the test database.
let seedDemoClub: typeof import("@/modules/demo/infrastructure/demo-club-seeder").seedDemoClub;
let db: PrismaClient;
let clubId: string;
let ownerId: string;
const uploadedKeys: string[] = [];

const reset = () =>
  seedDemoClub(db, {
    slug,
    mode: "customer",
    putImage: async (key) => void uploadedKeys.push(key),
  });

const counts = async () => ({
  events: await db.event.count({ where: { clubId } }),
  registrations: await db.registration.count({ where: { event: { clubId } } }),
  products: await db.product.count({ where: { clubId } }),
  plans: await db.plan.count({ where: { clubId } }),
  venues: await db.venue.count({ where: { clubId } }),
  communities: await db.community.count({ where: { clubId } }),
});

beforeAll(async () => {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: "pipe",
  });
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  ({ seedDemoClub } = await import("@/modules/demo/infrastructure/demo-club-seeder"));
  db = new PrismaClient({ adapter: new PrismaPg({ connectionString: TEST_DATABASE_URL }) });
  ownerId = (await db.user.create({ data: { email: `demo-${RUN_ID}@convoley.test` } })).id;
  const club = await db.club.create({
    data: {
      slug,
      name: "Vóley Demo",
      isDemo: true,
      members: { create: { userId: ownerId, role: "admin" } },
      communities: { create: { name: "General" } },
    },
  });
  clubId = club.id;
}, 120_000);

afterAll(async () => {
  if (!db) return;
  // Same order as the seeder's wipe, then the club itself.
  const where = { clubId };
  await db.payment.deleteMany({ where });
  await db.creditUse.deleteMany({ where: { planPurchase: where } });
  await db.order.deleteMany({ where });
  await db.registration.deleteMany({ where: { event: where } });
  await db.event.deleteMany({ where });
  await db.recurringEvent.deleteMany({ where });
  await db.planPurchase.deleteMany({ where });
  await db.plan.deleteMany({ where });
  await db.product.deleteMany({ where });
  await db.clubEvent.deleteMany({ where });
  await db.subscription.deleteMany({ where });
  await db.club.delete({ where: { id: clubId } });
  await db.user.delete({ where: { id: ownerId } });
  await db.$disconnect();
});

describe("Restaurar demo", () => {
  it("fills the club, keeps its organizer and leaves it only by link and Pro", async () => {
    await reset();

    const club = await db.club.findUniqueOrThrow({
      where: { id: clubId },
      include: { members: true, subscription: true },
    });
    expect(club.name).toBe("Vóley Demo");
    expect(club.isListed).toBe(false);
    expect(club.isDemo).toBe(true);
    expect(club.members).toMatchObject([{ userId: ownerId, role: "admin" }]);
    expect(club.subscription?.paidUntil?.getTime()).toBeGreaterThan(Date.now());
    const filled = await counts();
    expect(filled.events).toBeGreaterThan(10);
    expect(filled.registrations).toBeGreaterThan(100);
    expect(filled).toMatchObject({ products: 4, plans: 3, venues: 2 });
    // No made-up phones on the hosted demo's players.
    expect(
      await db.registration.count({ where: { event: { clubId }, phone: { not: null } } }),
    ).toBe(0);
    expect(uploadedKeys.some((key) => key.startsWith(`logos/${slug}-court-`))).toBe(true);
  }, 120_000);

  it("can run again: it replaces what customers did instead of adding to it", async () => {
    const before = await counts();
    await db.event.create({
      data: {
        clubId,
        communityId: (await db.community.findFirstOrThrow({ where: { clubId } })).id,
        title: "Creada por un cliente",
        startsAt: new Date(),
        venueName: "Cancha",
        priceCents: 1000,
        capacity: 10,
      },
    });

    await reset();

    expect(await counts()).toEqual(before);
    expect(await db.event.count({ where: { clubId, title: "Creada por un cliente" } })).toBe(0);
    expect(await db.clubMember.count({ where: { clubId } })).toBe(1);
  }, 120_000);
});
