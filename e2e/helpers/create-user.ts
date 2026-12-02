// Run with tsx by e2e/helpers/login.ts: the generated Prisma client is ESM, which Playwright's
// own loader can't import. Usage: tsx e2e/helpers/create-user.ts <email> <password> <name> [club-creator]
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "../../src/generated/prisma/client";
import { scryptPasswordHasher } from "../../src/modules/identity/infrastructure/scrypt-password-hasher";

config({ path: ".env.local", quiet: true });

async function main() {
  const [email, password, name, access] = process.argv.slice(2);
  const connectionString = process.env["DATABASE_URL"];
  if (!email || !password || !name || !connectionString) {
    throw new Error("Usage: create-user <email> <password> <name>, with DATABASE_URL set.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await db.user.create({
      data: { name, email, passwordHash: await scryptPasswordHasher.hash(password) },
    });
    // Club creation is invite-only: the platform admin's approval, done directly.
    if (access === "club-creator") await db.clubCreatorAccess.create({ data: { email } });
  } finally {
    await db.$disconnect();
  }
}

void main();
