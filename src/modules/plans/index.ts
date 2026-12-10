import { db } from "@/lib/db";
import { makeEarnBalance, makeSpendBalance } from "./application/balance";
import { makeAdjustPlanCredits } from "./application/credit-adjustments";
import { makeConsumeCredit, makeGetCreditBalance, makeReturnCredits } from "./application/credits";
import { prismaBalanceRepository } from "./infrastructure/prisma-balance-repository";
import {
  makeCreatePlan,
  makeSetPlanActive,
  makeSetPlanImage,
  makeUpdatePlan,
} from "./application/plans";
import {
  makeApprovePlanVoucher,
  makeBuyPlan,
  makeRejectPlanVoucher,
  makeSettlePlanPurchaseNotification,
  makeSettlePlanPurchasePayment,
  makeStartPlanMercadoPagoPayment,
  makeSubmitPlanVoucher,
} from "./application/purchases";
import {
  clubCommunitiesAdapter,
  planImagesAdapter,
  serviceFeesAdapter,
} from "./infrastructure/clubs-adapter";
import { gatewayAdapter, purchasePaymentsAdapter } from "./infrastructure/payments-adapter";
import { listClubPlans, prismaPlanRepository } from "./infrastructure/prisma-plan-repository";
import {
  findCreditAdjustments,
  findCreditUses,
  findPlanPaidRegistrations,
  findPlayerPurchaseStatuses,
  findPurchases,
  fromPrismaTx,
  prismaCreditAdjustmentRepository,
  prismaPurchaseRepository,
  prismaTransactions,
} from "./infrastructure/prisma-purchase-repository";

const plans = prismaPlanRepository(db);
const purchases = prismaPurchaseRepository(db);
const transactions = prismaTransactions(db);
const now = () => new Date();

// ─── Plans (HU-26) ───
export const createPlan = makeCreatePlan({
  plans,
  communities: clubCommunitiesAdapter,
  images: planImagesAdapter,
});
export const updatePlan = makeUpdatePlan({ plans, communities: clubCommunitiesAdapter });
export const setPlanActive = makeSetPlanActive({ plans });
export const setPlanImage = makeSetPlanImage({ plans, images: planImagesAdapter });
/** The club's plan, or null when it is another club's. */
export const findPlan = async (clubId: string, planId: string) => {
  const plan = await plans.find(planId);
  return plan?.clubId === clubId ? plan : null;
};
export const listPlans = (clubId: string, options: { onlyActive: boolean }) =>
  listClubPlans(db, clubId, options);
export type { StoredPlan as Plan } from "./application/ports";
export { MAX_PLAN_CREDITS, MAX_PLAN_VALIDITY_DAYS, PLAN_NAME_MAX_LENGTH } from "./domain/plan";

// ─── Purchases (HU-27) ───
const paymentDeps = {
  purchases,
  gateway: gatewayAdapter,
  payments: purchasePaymentsAdapter,
  transactions,
  now,
};
const settlePlanPurchasePayment = makeSettlePlanPurchasePayment(paymentDeps);
export const buyPlan = makeBuyPlan({ plans, purchases, now: () => new Date() });
export const startPlanMercadoPagoPayment = makeStartPlanMercadoPagoPayment(
  { ...paymentDeps, serviceFees: serviceFeesAdapter },
  settlePlanPurchasePayment,
);
export const settlePlanPurchaseNotification = makeSettlePlanPurchaseNotification(
  paymentDeps,
  settlePlanPurchasePayment,
);
export const submitPlanVoucher = makeSubmitPlanVoucher(paymentDeps);
export const approvePlanVoucher = makeApprovePlanVoucher(paymentDeps);
export const rejectPlanVoucher = makeRejectPlanVoucher(paymentDeps);
export const findPlanPurchase = async (purchaseId: string) =>
  (await findPurchases(db, { id: purchaseId }))[0] ?? null;
export const listPlanPurchases = (clubId: string) => findPurchases(db, { clubId });
/** HU-51: what each sign-up paid with this purchase used. */
export const listCreditUses = (purchaseId: string) => findCreditUses(db, purchaseId);
/** The organizer's list tells plan payments apart from money ones. */
export const listPlanPaidRegistrations = (registrationIds: string[]) =>
  findPlanPaidRegistrations(db, registrationIds);
export const listPlayerPlanPurchases = (input: { clubId: string; userId: string }) =>
  findPlayerPurchaseStatuses(db, input);

// ─── Hand adjustments of the dates left (HU-52) ───
export const adjustPlanCredits = makeAdjustPlanCredits({
  adjustments: prismaCreditAdjustmentRepository,
  transactions,
  now,
});
export const listCreditAdjustments = (purchaseId: string) => findCreditAdjustments(db, purchaseId);
export { CREDIT_ADJUSTMENT_REASON_MAX_LENGTH } from "./domain/credit-adjustment";

// ─── Credits (HU-27): they run inside the registrations module's transaction ───
type PrismaTransaction = Parameters<typeof fromPrismaTx>[0];
export const getCreditBalance = makeGetCreditBalance({ purchases });
const consume = makeConsumeCredit({ purchases });
const giveBack = makeReturnCredits({ purchases });
export const consumeCredit = (input: Parameters<typeof consume>[0], tx: PrismaTransaction) =>
  consume(input, fromPrismaTx(tx));
/** Gives back plan credits and balance (HU-30) that these registrations used. */
export const returnCredits = async (registrationIds: string[], tx: PrismaTransaction) => {
  await giveBack(registrationIds, fromPrismaTx(tx));
  await balances.returnUses(registrationIds, fromPrismaTx(tx));
};

/**
 * A sign-up cancelled too late loses what it spent: its uses are forgotten, not given back, so
 * the same sign-up reused later can be paid again (one use per registration).
 */
export const forfeitSpentFunds = async (registrationIds: string[], tx: PrismaTransaction) => {
  await purchases.forfeitCredits(registrationIds, fromPrismaTx(tx));
  await balances.forfeitUses(registrationIds, fromPrismaTx(tx));
};

// ─── Balance in favor (HU-30): also inside the registrations module's transaction ───
const balances = prismaBalanceRepository(db);
const earn = makeEarnBalance({ balances });
const spend = makeSpendBalance({ balances });
export const getBalance = (input: { clubId: string; userId: string }) => balances.find(input);
export const earnBalance = (input: Parameters<typeof earn>[0], tx: PrismaTransaction) =>
  earn(input, fromPrismaTx(tx));
export const spendBalance = (input: Parameters<typeof spend>[0], tx: PrismaTransaction) =>
  spend(input, fromPrismaTx(tx));
export const paidWithoutMoney = (registrationId: string, tx: PrismaTransaction) =>
  balances.paidWithoutMoney(registrationId, fromPrismaTx(tx));

export {
  CreditsChangedError,
  InvalidCreditAdjustmentError,
  InvalidPlanError,
  MercadoPagoUnavailableError,
  NoBalanceAvailableError,
  NoCreditAvailableError,
  NothingToReviewError,
  PlanAlreadyOpenError,
  PlanNotFoundError,
  PlanPurchaseNotFoundError,
  PlanPurchaseStatusError,
  type InvalidPlanReason,
} from "./domain/errors";
export type { PlanPurchaseStatus, PurchaseStanding } from "./domain/purchase";
export { purchaseStanding } from "./domain/purchase";
