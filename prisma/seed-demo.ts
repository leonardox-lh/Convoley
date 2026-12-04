// The promo video's demo club ("Club Manía") in the LOCAL database: `npm run seed:demo`.
// DEMO_PROMO=1 is the video's take. Re-running wipes and recreates it, so dates stay relative to
// "now". The club potential customers try is reset from /plataforma instead ("Restaurar demo").
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedDemoClub } from "../src/modules/demo/infrastructure/demo-club-seeder";
import { scryptPasswordHasher } from "../src/modules/identity/infrastructure/scrypt-password-hasher";

const DEMO_SLUG = "clubmania";
// Test-only password for the demo organizer (local screenshots). Never a real one.
const DEMO_PASSWORD = "convoley-demo-1234";

function bucketPut() {
  const {
    BUCKET_NAME,
    BUCKET_ENDPOINT,
    BUCKET_REGION,
    BUCKET_ACCESS_KEY_ID,
    BUCKET_SECRET_ACCESS_KEY,
  } = process.env;
  if (!BUCKET_NAME || !BUCKET_ENDPOINT || !BUCKET_ACCESS_KEY_ID || !BUCKET_SECRET_ACCESS_KEY) {
    throw new Error("Bucket is not configured: set the BUCKET_* variables (see .env.example).");
  }
  const s3 = new S3Client({
    endpoint: BUCKET_ENDPOINT,
    region: BUCKET_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: BUCKET_ACCESS_KEY_ID, secretAccessKey: BUCKET_SECRET_ACCESS_KEY },
  });
  return async (key: string, png: Buffer) => {
    await s3.send(
      new PutObjectCommand({ Bucket: BUCKET_NAME, Key: key, Body: png, ContentType: "image/png" }),
    );
  };
}

async function main() {
  if (process.env.NODE_ENV === "production")
    throw new Error("Refusing to seed a production database.");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set.");
  // Demo data must never reach a hosted database, only the docker-compose one.
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(connectionString)) {
    throw new Error("Refusing to seed demo data outside a local database.");
  }

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const signUps = await seedDemoClub(db, {
      slug: DEMO_SLUG,
      mode: "promo",
      promoTake: process.env.DEMO_PROMO === "1",
      promoPasswordHash: await scryptPasswordHasher.hash(DEMO_PASSWORD),
      putImage: bucketPut(),
    });
    console.info(
      `Demo club "${DEMO_SLUG}" ready: ${signUps} sign-ups. Organizer: carlos@demo.convoley.test`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
