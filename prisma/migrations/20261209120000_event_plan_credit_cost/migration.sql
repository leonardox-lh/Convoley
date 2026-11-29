-- AlterTable
ALTER TABLE "Event" ADD COLUMN "planCreditCost" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Event" ADD CONSTRAINT "Event_planCreditCost_check" CHECK ("planCreditCost" >= 1);

-- AlterTable
ALTER TABLE "RecurringEvent" ADD COLUMN "planCreditCost" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "RecurringEvent" ADD CONSTRAINT "RecurringEvent_planCreditCost_check" CHECK ("planCreditCost" >= 1);

-- AlterTable
ALTER TABLE "CreditUse" ADD COLUMN "credits" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "CreditUse" ADD CONSTRAINT "CreditUse_credits_check" CHECK ("credits" >= 1);
