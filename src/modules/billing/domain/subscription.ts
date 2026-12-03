export const TRIAL_DAYS = 15;
/** The platform admin may give a longer trial when approving a club, up to this. */
export const MAX_TRIAL_DAYS = 90;
export const BILLING_PERIOD_DAYS = 30;
export const MONTHLY_PRICE_CENTS = 5000;
export const EXPIRY_WARNING_DAYS = 7;
/** HU-50: events a club on the free plan may create per calendar month. */
export const FREE_MONTHLY_EVENT_LIMIT = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SubscriptionRecord {
  clubId: string;
  trialEndsAt: Date;
  paidUntil: Date | null;
  suspendedAt: Date | null;
}

/** HU-50: "free" is where a club lands when its trial or paid month ends. */
export type SubscriptionStatus = "trial" | "active" | "free" | "suspended";
export type ClubPlan = "free" | "pro";

export interface ClubAccess {
  status: SubscriptionStatus;
  /** Pro while the trial or a paid month runs; free otherwise (suspended clubs included). */
  plan: ClubPlan;
  /** Last moment of Pro, trial or paid. */
  accessEndsAt: Date;
  /** Whole days left until `accessEndsAt` (0 once it passed). */
  daysLeft: number;
  /** True when the access ends soon and the organizer should be warned. */
  warn: boolean;
}

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

const accessEnd = (sub: SubscriptionRecord) =>
  sub.paidUntil && sub.paidUntil > sub.trialEndsAt ? sub.paidUntil : sub.trialEndsAt;

export function subscriptionState(sub: SubscriptionRecord, now: Date): ClubAccess {
  const accessEndsAt = accessEnd(sub);
  const daysLeft = Math.max(0, Math.ceil((accessEndsAt.getTime() - now.getTime()) / DAY_MS));
  const expired = accessEndsAt <= now;
  const status: SubscriptionStatus = sub.suspendedAt
    ? "suspended"
    : expired
      ? "free"
      : sub.paidUntil && sub.paidUntil > now
        ? "active"
        : "trial";
  const warn = !sub.suspendedAt && !expired && daysLeft <= EXPIRY_WARNING_DAYS;
  const plan: ClubPlan = status === "trial" || status === "active" ? "pro" : "free";
  return { status, plan, accessEndsAt, daysLeft, warn };
}

/** Events the club may create this month; null means no limit. */
export const monthlyEventLimit = (access: ClubAccess): number | null =>
  access.plan === "pro" ? null : FREE_MONTHLY_EVENT_LIMIT;

/** HU-50: Pro days the owner gives count from the end of the current Pro, or from now. */
export function proUntilAfterGift(sub: SubscriptionRecord, now: Date, days: number): Date {
  const end = accessEnd(sub);
  return addDays(end > now ? end : now, days);
}

/** HU-50: the owner moves a club to free now; past payments stay in the history. */
export function datesWithoutPro(sub: SubscriptionRecord, now: Date) {
  const atMostNow = (date: Date) => (date > now ? now : date);
  return {
    trialEndsAt: atMostNow(sub.trialEndsAt),
    paidUntil: sub.paidUntil && atMostNow(sub.paidUntil),
  };
}

/** Paying before the access ends doesn't lose days: the new period starts where the old ends. */
export function nextPaidUntil(sub: SubscriptionRecord, now: Date): Date {
  const end = accessEnd(sub);
  return addDays(end > now ? end : now, BILLING_PERIOD_DAYS);
}
