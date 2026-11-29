export type PlanPurchaseStatus = "pending_payment" | "in_review" | "active";

const MS_PER_DAY = 86_400_000;

/** HU-27: once paid, a plan has its credits and, if it has a validity, an end date. */
export function activation(
  plan: { creditCount: number | null; validityDays: number | null },
  paidAt: Date,
) {
  return {
    paidAt,
    creditsRemaining: plan.creditCount,
    expiresAt:
      plan.validityDays === null
        ? null
        : new Date(paidAt.getTime() + plan.validityDays * MS_PER_DAY),
  };
}

export interface CreditSource {
  id: string;
  status: PlanPurchaseStatus;
  /** null = unlimited. */
  creditsRemaining: number | null;
  expiresAt: Date | null;
  communityIds: string[];
}

export interface CreditEvent {
  communityId: string;
  startsAt: Date;
  /** Plan dates the event uses up (a long court can cost more than one); 1 if left out. */
  planCreditCost?: number;
}

const covers = (purchase: CreditSource, event: CreditEvent) =>
  purchase.status === "active" &&
  purchase.communityIds.includes(event.communityId) &&
  (purchase.expiresAt === null || event.startsAt < purchase.expiresAt);

/** Plan dates a sign-up to this event uses up. */
export const creditCost = (event: CreditEvent) => event.planCreditCost ?? 1;

/**
 * HU-27: the purchase that pays a registration: active, valid for the event's community, still
 * valid on the event's date and with enough credits left for the event's cost (one purchase
 * pays it whole). The one that ends first goes first, so no credit is wasted.
 */
export function pickPurchaseForCredit<T extends CreditSource>(
  purchases: T[],
  event: CreditEvent,
): T | null {
  const usable = purchases.filter(
    (purchase) =>
      covers(purchase, event) &&
      (purchase.creditsRemaining === null || purchase.creditsRemaining >= creditCost(event)),
  );
  const endsAt = (purchase: T) => purchase.expiresAt?.getTime() ?? Number.POSITIVE_INFINITY;
  return usable.sort((a, b) => endsAt(a) - endsAt(b))[0] ?? null;
}

/**
 * One plan at a time: a purchase in review, or an active one not expired and with dates left,
 * stops the player from buying another in the same club.
 */
export function blocksNewPurchase(
  purchase: Pick<CreditSource, "status" | "creditsRemaining" | "expiresAt">,
  now: Date,
): boolean {
  if (purchase.status === "in_review") return true;
  return (
    purchase.status === "active" &&
    (purchase.expiresAt === null || purchase.expiresAt > now) &&
    (purchase.creditsRemaining === null || purchase.creditsRemaining > 0)
  );
}

export type PurchaseStanding = PlanPurchaseStatus | "expired" | "used_up";

/** Where a purchase stands for the organizer: an active plan can also be expired or used up. */
export function purchaseStanding(
  purchase: Pick<CreditSource, "status" | "creditsRemaining" | "expiresAt">,
  now: Date,
): PurchaseStanding {
  if (purchase.status !== "active") return purchase.status;
  if (purchase.expiresAt !== null && purchase.expiresAt <= now) return "expired";
  if (purchase.creditsRemaining === 0) return "used_up";
  return "active";
}

/** Credits left in the plans valid for an event, whatever it costs; null = unlimited, 0 = none. */
export function availableCredits(purchases: CreditSource[], event: CreditEvent) {
  const usable = purchases.filter(
    (purchase) =>
      covers(purchase, event) &&
      (purchase.creditsRemaining === null || purchase.creditsRemaining > 0),
  );
  if (usable.some((purchase) => purchase.creditsRemaining === null)) return null;
  return usable.reduce((total, purchase) => total + purchase.creditsRemaining!, 0);
}

export type ChargeResult = "approved" | "rejected" | "pending";
export type StoredPaymentStatus =
  "pending" | "in_review" | "approved" | "rejected" | "refund_pending" | "refunded";
export type PurchaseSettlement =
  "ignore" | "keep_pending" | "mark_rejected" | "activate" | "refund" | "retry_refund";

const FINAL_PAYMENT_STATUSES: StoredPaymentStatus[] = ["approved", "rejected", "refunded"];

/** Mercado Pago's answer for a plan purchase; idempotent, and a second payment goes back. */
export function purchaseSettlement(input: {
  charge: ChargeResult;
  paymentStatus: StoredPaymentStatus;
  purchaseStatus: PlanPurchaseStatus;
}): PurchaseSettlement {
  if (FINAL_PAYMENT_STATUSES.includes(input.paymentStatus)) return "ignore";
  if (input.paymentStatus === "refund_pending") return "retry_refund";
  if (input.charge === "pending") return "keep_pending";
  if (input.charge === "rejected") return "mark_rejected";
  return input.purchaseStatus === "active" ? "refund" : "activate";
}
