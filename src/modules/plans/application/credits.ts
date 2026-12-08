import { NoCreditAvailableError } from "../domain/errors";
import {
  availableCredits,
  creditCost,
  pickPurchaseForCredit,
  type CreditEvent,
} from "../domain/purchase";
import type { PlayerKey, PurchaseRepository, TransactionContext } from "./ports";

/**
 * HU-27: credits left for this event (null = unlimited, 0 = none) and whether one plan has
 * enough of them to pay its cost. HU-50: `plan` is the one that would pay it, to offer it.
 */
export function makeGetCreditBalance(deps: { purchases: PurchaseRepository }) {
  return async (input: { player: PlayerKey; event: CreditEvent }) => {
    const purchases = await deps.purchases.listForPlayer(input.player);
    const picked = pickPurchaseForCredit(purchases, input.event);
    return {
      remaining: availableCredits(purchases, input.event),
      enough: picked !== null,
      plan: picked && {
        name: picked.planName,
        imageKey: picked.planImageKey,
        expiresAt: picked.expiresAt,
        creditsRemaining: picked.creditsRemaining,
      },
    };
  };
}

/**
 * HU-27: pays a registration with the event's credits, inside the caller's transaction so the
 * registration is "paid" only if the credit was spent. The player's purchases stay locked, so
 * two sign-ups at once can't spend the same last credit.
 */
export function makeConsumeCredit(deps: { purchases: PurchaseRepository }) {
  return async (
    input: { player: PlayerKey; event: CreditEvent; registrationId: string },
    tx: TransactionContext,
  ) => {
    const purchases = await deps.purchases.listForPlayer(input.player, tx);
    const purchase = pickPurchaseForCredit(purchases, input.event);
    if (!purchase) throw new NoCreditAvailableError();
    await deps.purchases.useCredit(
      {
        purchaseId: purchase.id,
        registrationId: input.registrationId,
        credits: creditCost(input.event),
      },
      tx,
    );
  };
}

/** HU-27: a removed registration or a cancelled event gives back the credits it used. */
export function makeReturnCredits(deps: { purchases: PurchaseRepository }) {
  return (registrationIds: string[], tx: TransactionContext) =>
    deps.purchases.returnCredits(registrationIds, tx);
}
