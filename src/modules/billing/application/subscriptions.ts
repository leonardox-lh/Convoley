import { InvalidProDaysError, StaleSubscriptionError } from "../domain/errors";
import {
  addDays,
  datesWithoutPro,
  MAX_TRIAL_DAYS,
  MONTHLY_PRICE_CENTS,
  monthlyEventLimit,
  nextPaidUntil,
  proUntilAfterGift,
  subscriptionState,
  TRIAL_DAYS,
} from "../domain/subscription";
import type { SubscriptionRepository } from "./ports";

interface Deps {
  subscriptions: SubscriptionRepository;
  now: () => Date;
}

/** HU-35: starts the free trial of a new club. Safe to call twice. */
export const makeStartTrial =
  ({ subscriptions, now }: Deps) =>
  async (clubId: string, trialDays = TRIAL_DAYS) => {
    await subscriptions.ensure(clubId, addDays(now(), trialDays));
  };

/** The club's subscription and its state; a club without one gets its trial now. */
export const makeGetClubSubscription =
  ({ subscriptions, now }: Deps) =>
  async (clubId: string) => {
    const at = now();
    const subscription = await subscriptions.ensure(clubId, addDays(at, TRIAL_DAYS));
    return { subscription, access: subscriptionState(subscription, at) };
  };

/** HU-50: true while the club has the trial or a paid month, so every feature is on. */
export const makeIsClubPro = (deps: Deps) => {
  const getSubscription = makeGetClubSubscription(deps);
  return async (clubId: string) => (await getSubscription(clubId)).access.plan === "pro";
};

/** HU-50: events the club may create per month; null when there's no limit. */
export const makeMonthlyEventLimit = (deps: Deps) => {
  const getSubscription = makeGetClubSubscription(deps);
  return async (clubId: string) => monthlyEventLimit((await getSubscription(clubId)).access);
};

/** HU-36: every club's subscription with its state, for the platform owner. */
export const makeListSubscriptions =
  ({ subscriptions, now }: Deps) =>
  async () => {
    const at = now();
    return (await subscriptions.listAll()).map((subscription) => ({
      subscription,
      access: subscriptionState(subscription, at),
    }));
  };

/** HU-35/36: the owner records one monthly payment received outside Convoley. */
export const makeRecordSubscriptionPayment =
  ({ subscriptions, now }: Deps) =>
  async (input: { clubId: string; expectedPaidUntil: Date | null; recordedByUserId: string }) => {
    const at = now();
    const subscription = await subscriptions.ensure(input.clubId, addDays(at, TRIAL_DAYS));
    if (subscription.paidUntil?.getTime() !== input.expectedPaidUntil?.getTime()) {
      throw new StaleSubscriptionError(input.clubId);
    }
    const recorded = await subscriptions.recordPayment({
      ...input,
      newPaidUntil: nextPaidUntil(subscription, at),
      amountCents: MONTHLY_PRICE_CENTS,
    });
    if (!recorded) throw new StaleSubscriptionError(input.clubId);
  };

/** HU-50: the owner gives Pro days (a gift or a longer trial), added after the current Pro. */
export const makeGiveProDays =
  ({ subscriptions, now }: Deps) =>
  async (input: { clubId: string; days: number }) => {
    if (!Number.isInteger(input.days) || input.days < 1 || input.days > MAX_TRIAL_DAYS) {
      throw new InvalidProDaysError(input.days);
    }
    const at = now();
    const subscription = await subscriptions.ensure(input.clubId, addDays(at, TRIAL_DAYS));
    await subscriptions.setAccessDates(input.clubId, {
      trialEndsAt: proUntilAfterGift(subscription, at, input.days),
      paidUntil: subscription.paidUntil,
    });
  };

/** HU-50: the owner moves the club to the free plan now. */
export const makeEndPro =
  ({ subscriptions, now }: Deps) =>
  async (clubId: string) => {
    const at = now();
    const subscription = await subscriptions.ensure(clubId, at);
    await subscriptions.setAccessDates(clubId, datesWithoutPro(subscription, at));
  };

/** HU-36: suspending hides the club; reactivating only lifts the suspension. */
export const makeSetClubSuspended =
  ({ subscriptions, now }: Deps) =>
  async (input: { clubId: string; suspended: boolean }) => {
    const at = now();
    await subscriptions.ensure(input.clubId, addDays(at, TRIAL_DAYS));
    await subscriptions.setSuspendedAt(input.clubId, input.suspended ? at : null);
  };
