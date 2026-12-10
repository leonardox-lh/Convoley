-- CreateTable
CREATE TABLE "PlanCreditAdjustment" (
    "id" TEXT NOT NULL,
    "planPurchaseId" TEXT NOT NULL,
    "previousCredits" INTEGER NOT NULL,
    "newCredits" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "adjustedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanCreditAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlanCreditAdjustment_planPurchaseId_idx" ON "PlanCreditAdjustment"("planPurchaseId");

-- AddForeignKey
ALTER TABLE "PlanCreditAdjustment" ADD CONSTRAINT "PlanCreditAdjustment_planPurchaseId_fkey" FOREIGN KEY ("planPurchaseId") REFERENCES "PlanPurchase"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanCreditAdjustment" ADD CONSTRAINT "PlanCreditAdjustment_adjustedByUserId_fkey" FOREIGN KEY ("adjustedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
