-- AlterTable
ALTER TABLE "ClubEvent" ADD COLUMN     "customKind" TEXT,
ADD COLUMN     "mapsUrl" TEXT,
ALTER COLUMN "venueName" DROP NOT NULL;

