-- CreateEnum
CREATE TYPE "FinanceEntryKind" AS ENUM ('income', 'expense');

-- CreateTable
CREATE TABLE "EventFinanceEntry" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" "FinanceEntryKind" NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventFinanceEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "EventFinanceEntry_amountCents_check" CHECK ("amountCents" > 0)
);

-- CreateIndex
CREATE INDEX "EventFinanceEntry_eventId_idx" ON "EventFinanceEntry"("eventId");

-- AddForeignKey
ALTER TABLE "EventFinanceEntry" ADD CONSTRAINT "EventFinanceEntry_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
