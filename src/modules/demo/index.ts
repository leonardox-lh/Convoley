import { db } from "@/lib/db";
import { makeResetDemoClub } from "./application/reset-demo-club";
import { demoClubLookup } from "./infrastructure/clubs-adapter";
import { seedDemoClub } from "./infrastructure/demo-club-seeder";
import { s3DemoImages } from "./infrastructure/s3-demo-images";

export { NotADemoClubError } from "./domain/errors";

const putImage = s3DemoImages();

export const resetDemoClub = makeResetDemoClub({
  clubs: demoClubLookup,
  seeder: {
    async reset(slug) {
      await seedDemoClub(db, { slug, mode: "customer", putImage });
    },
  },
});
