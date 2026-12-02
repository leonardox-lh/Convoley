// Run with tsx by e2e/helpers/login.ts: the generated Prisma client is ESM, which Playwright's
// own loader can't import. Usage: tsx e2e/helpers/create-user.ts <email> <password> <name>
// [club-creator | suspended-club:<slug>]
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "../../src/generated/prisma/client";
import { scryptPasswordHasher } from "../../src/modules/identity/infrastructure/scrypt-password-hasher";

config({ path: ".env.local", quiet: true });

const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  const [email, password, name, access] = process.argv.slice(2);
  const connectionString = process.env["DATABASE_URL"];
  if (!email || !password || !name || !connectionString) {
    throw new Error("Usage: create-user <email> <password> <name>, with DATABASE_URL set.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const user = await db.user.create({
      data: { name, email, passwordHash: await scryptPasswordHasher.hash(password) },
    });
    // Club creation is invite-only: the platform admin's approval, done directly.
    if (access === "club-creator") await db.clubCreatorAccess.create({ data: { email } });
    // A club of theirs that the platform admin suspended.
    if (access?.startsWith("suspended-club:")) {
      const slug = access.slice("suspended-club:".length);
      await db.club.create({
        data: {
          slug,
          name: `Club ${slug}`,
          ownerUserId: user.id,
          members: { create: { userId: user.id, role: "admin" } },
          subscription: {
            create: { trialEndsAt: new Date(Date.now() + DAY_MS), suspendedAt: new Date() },
          },
        },
      });
    }
  } finally {
    await db.$disconnect();
  }
}

void main();
