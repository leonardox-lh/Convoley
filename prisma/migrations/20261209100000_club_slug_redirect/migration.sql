-- CreateTable
CREATE TABLE "ClubSlugRedirect" (
    "slug" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,

    CONSTRAINT "ClubSlugRedirect_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "ClubSlugRedirect_clubId_idx" ON "ClubSlugRedirect"("clubId");

-- AddForeignKey
ALTER TABLE "ClubSlugRedirect" ADD CONSTRAINT "ClubSlugRedirect_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Links are now the name without separators: existing hyphenated links move to the new form
-- and keep redirecting from the old one.
INSERT INTO "ClubSlugRedirect" ("slug", "clubId") SELECT "slug", "id" FROM "Club" WHERE "slug" LIKE '%-%';
UPDATE "Club" SET "slug" = REPLACE("slug", '-', '') WHERE "slug" LIKE '%-%';
