import { assertCreditAdjustment } from "../domain/credit-adjustment";
import {
  CreditsChangedError,
  PlanPurchaseNotFoundError,
  PlanPurchaseStatusError,
} from "../domain/errors";
import type { CreditAdjustmentRepository, TransactionRunner } from "./ports";

/**
 * HU-52: the organizer fixes by hand the dates left on a paid purchase (e.g. a sign-up that
 * wasn't paid with the plan) and the change is recorded with who made it and why.
 */
export function makeAdjustPlanCredits(deps: {
  adjustments: CreditAdjustmentRepository;
  transactions: TransactionRunner;
  now: () => Date;
}) {
  return (input: {
    clubId: string;
    purchaseId: string;
    /** The dates left the organizer saw, so a sign-up in between isn't silently overwritten. */
    expectedCredits: number;
    newCredits: number;
    reason: string;
    adjustedByUserId: string;
  }) =>
    deps.transactions.run(async (tx) => {
      const purchase = await deps.adjustments.lock(input.purchaseId, tx);
      // Another club's purchase looks the same as a missing one.
      if (!purchase || purchase.clubId !== input.clubId) {
        throw new PlanPurchaseNotFoundError(input.purchaseId);
      }
      if (purchase.status !== "active") {
        throw new PlanPurchaseStatusError(purchase.id, purchase.status);
      }
      assertCreditAdjustment({ ...purchase, newCredits: input.newCredits });
      if (purchase.creditsRemaining !== input.expectedCredits) {
        throw new CreditsChangedError(purchase.id);
      }
      await deps.adjustments.record(
        {
          purchaseId: purchase.id,
          previousCredits: purchase.creditsRemaining,
          newCredits: input.newCredits,
          reason: input.reason,
          adjustedByUserId: input.adjustedByUserId,
          at: deps.now(),
        },
        tx,
      );
    });
}
