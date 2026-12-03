import { db } from "@/lib/db";
import {
  makeEndPro,
  makeGetClubSubscription,
  makeGiveProDays,
  makeIsClubPro,
  makeListSubscriptions,
  makeMonthlyEventLimit,
  makeRecordSubscriptionPayment,
  makeSetClubSuspended,
  makeStartTrial,
} from "./application/subscriptions";
import { prismaSubscriptionRepository } from "./infrastructure/prisma-subscription-repository";

const deps = { subscriptions: prismaSubscriptionRepository(db), now: () => new Date() };

export const startTrial = makeStartTrial(deps);
export const getClubSubscription = makeGetClubSubscription(deps);
export const isClubPro = makeIsClubPro(deps);
export const monthlyEventLimit = makeMonthlyEventLimit(deps);
export const giveProDays = makeGiveProDays(deps);
export const endPro = makeEndPro(deps);
export const listSubscriptions = makeListSubscriptions(deps);
export const recordSubscriptionPayment = makeRecordSubscriptionPayment(deps);
export const setClubSuspended = makeSetClubSuspended(deps);
export const listSuspendedClubIds = () => deps.subscriptions.listSuspendedClubIds();
export const isClubSuspended = (clubId: string) => deps.subscriptions.isSuspended(clubId);

export {
  EXPIRY_WARNING_DAYS,
  FREE_MONTHLY_EVENT_LIMIT,
  MAX_TRIAL_DAYS,
  MONTHLY_PRICE_CENTS,
  TRIAL_DAYS,
  type ClubAccess,
  type ClubPlan,
  type SubscriptionStatus,
} from "./domain/subscription";
export { InvalidProDaysError, StaleSubscriptionError } from "./domain/errors";
