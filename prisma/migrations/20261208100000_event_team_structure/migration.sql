-- AlterTable
ALTER TABLE "Event" ADD COLUMN "teamStructure" JSONB;

-- AlterTable
ALTER TABLE "RecurringEvent" ADD COLUMN "teamStructure" JSONB;
