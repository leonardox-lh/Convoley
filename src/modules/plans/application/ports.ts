import type { PlanInput } from "../domain/plan";
import type {
  ChargeResult,
  CreditSource,
  PlanPurchaseStatus,
  StoredPaymentStatus,
} from "../domain/purchase";

declare const transactionBrand: unique symbol;
/** Handle of a running database transaction; only infrastructure looks inside it. */
export type TransactionContext = { readonly [transactionBrand]: true };

export interface TransactionRunner {
  run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}

export interface StoredPlan extends PlanInput {
  id: string;
  clubId: string;
  isActive: boolean;
  imageKey: string | null;
}

export interface PlanRepository {
  create(clubId: string, plan: PlanInput, imageKey: string | null): Promise<{ id: string }>;
  find(planId: string): Promise<StoredPlan | null>;
  update(planId: string, plan: PlanInput): Promise<void>;
  setActive(planId: string, isActive: boolean): Promise<void>;
  setImageKey(planId: string, imageKey: string | null): Promise<void>;
}

export interface PlanImage {
  bytes: Uint8Array;
  contentType: string;
}

/** Stores a plan's photo with the club's public images (owned by `clubs`); returns its key. */
export interface PlanImages {
  save(clubSlug: string, image: PlanImage): Promise<string>;
}

/** The club's communities (owned by `clubs`). */
export interface ClubCommunities {
  idsOf(clubSlug: string): Promise<string[]>;
}

// ─── Purchases and credits (HU-27) ───

export interface Buyer {
  firstName: string;
  lastName: string;
  /** Normalized +519XXXXXXXX from Mi perfil, only for the organizer to contact them. */
  phone: string | null;
  /** Required: a plan is only bought signed in with Google, so nobody can use it by phone. */
  userId: string;
}

/** HU-27: plans belong to the buyer's Google account, the only identity Convoley verifies. */
export interface PlayerKey {
  clubId: string;
  userId: string;
}

/** HU-50: a purchase with what the player recognizes their plan by. */
export interface PlayerCreditSource extends CreditSource {
  planName: string;
  planImageKey: string | null;
}

export interface LockedPurchase {
  id: string;
  clubId: string;
  status: PlanPurchaseStatus;
  priceCents: number;
  creditCount: number | null;
  validityDays: number | null;
}

export interface PurchaseRepository {
  create(purchase: { clubId: string; planId: string; buyer: Buyer }): Promise<{ id: string }>;
  /** Reads the purchase with its plan's terms and locks its row until the transaction ends. */
  lock(purchaseId: string, tx: TransactionContext): Promise<LockedPurchase | null>;
  setStatus(purchaseId: string, status: PlanPurchaseStatus, tx: TransactionContext): Promise<void>;
  activate(
    purchaseId: string,
    terms: { paidAt: Date; creditsRemaining: number | null; expiresAt: Date | null },
    tx: TransactionContext,
  ): Promise<void>;
  /** The player's purchases in the club in review or active, whatever is left on them. */
  listOpenForPlayer(player: PlayerKey): Promise<CreditSource[]>;
  /** The player's purchases in the club; with `tx`, their rows stay locked. */
  listForPlayer(player: PlayerKey, tx?: TransactionContext): Promise<PlayerCreditSource[]>;
  /** Spends credits (none to count when unlimited) and records which registration used them. */
  useCredit(
    use: { purchaseId: string; registrationId: string; credits: number },
    tx: TransactionContext,
  ): Promise<void>;
  /** Gives back the credits these registrations used, if any. */
  returnCredits(registrationIds: string[], tx: TransactionContext): Promise<void>;
  /** Forgets what these registrations spent without giving it back (lost by cancelling late). */
  forfeitCredits(registrationIds: string[], tx: TransactionContext): Promise<void>;
}

/** HU-52: what a hand adjustment of a purchase's dates needs to know. */
export interface AdjustablePurchase {
  id: string;
  clubId: string;
  status: PlanPurchaseStatus;
  /** null = unlimited. */
  creditsRemaining: number | null;
  creditCount: number | null;
}

export interface CreditAdjustmentRepository {
  /** Reads the purchase and locks its row, so no sign-up spends a date mid-adjustment. */
  lock(purchaseId: string, tx: TransactionContext): Promise<AdjustablePurchase | null>;
  /** Sets the dates left and keeps the record of the change. */
  record(
    adjustment: {
      purchaseId: string;
      previousCredits: number;
      newCredits: number;
      reason: string;
      adjustedByUserId: string;
      at: Date;
    },
    tx: TransactionContext,
  ): Promise<void>;
}

export interface ChargeReport {
  providerPaymentId: string;
  result: ChargeResult;
  statusDetail: string | null;
  amountCents: number;
  currency: string;
  externalReference: string | null;
}

/** Mercado Pago on the organizer's account (owned by `payments`). */
export interface MercadoPagoGateway {
  isEnabled(clubId: string): Promise<boolean>;
  charge(
    clubId: string,
    charge: {
      amountCents: number;
      token: string;
      paymentMethodId: string;
      installments: number;
      issuerId: string | null;
      payerEmail: string;
      description: string;
      externalReference: string;
      idempotencyKey: string;
    },
  ): Promise<ChargeReport>;
  find(clubId: string, providerPaymentId: string): Promise<ChargeReport>;
  refund(clubId: string, providerPaymentId: string, idempotencyKey: string): Promise<void>;
  clubIdForAccount(mpUserId: string): Promise<string | null>;
}

export interface ServiceFees {
  forCharge(clubId: string, priceCents: number): Promise<number>;
}

export interface StoredPayment {
  id: string;
  clubId: string;
  planPurchaseId: string | null;
  amountCents: number;
  status: StoredPaymentStatus;
}

/** Payment rows of plan purchases (owned by `payments`). */
export interface PurchasePayments {
  recordMercadoPago(
    payment: {
      clubId: string;
      planPurchaseId: string;
      amountCents: number;
      serviceFeeCents: number;
    },
    tx: TransactionContext,
  ): Promise<{ id: string }>;
  attachProviderId(paymentId: string, providerPaymentId: string): Promise<void>;
  find(
    where: { id: string } | { providerPaymentId: string },
    tx?: TransactionContext,
  ): Promise<StoredPayment | null>;
  setStatus(
    input: {
      paymentId: string;
      status: Exclude<StoredPaymentStatus, "in_review">;
      statusDetail: string | null;
      providerPaymentId?: string;
    },
    tx?: TransactionContext,
  ): Promise<void>;
  storeVoucherImage(image: { bytes: Uint8Array; contentType: string }): Promise<string>;
  recordVoucher(
    payment: {
      clubId: string;
      planPurchaseId: string;
      amountCents: number;
      proofFileKey: string;
      yapeSecurityCode: string | null;
      payerNote: string | null;
    },
    tx: TransactionContext,
  ): Promise<void>;
  findVoucherInReview(purchaseId: string, tx: TransactionContext): Promise<{ id: string } | null>;
  approveVoucher(
    input: { paymentId: string; reviewedByUserId: string; at: Date },
    tx: TransactionContext,
  ): Promise<void>;
  rejectVoucher(
    input: { paymentId: string; reason: string; reviewedByUserId: string; at: Date },
    tx: TransactionContext,
  ): Promise<void>;
}

// ─── Balance in favor (HU-30) ───

/** HU-30: balance belongs to the player's Google account, never to a phone anyone can type. */
export interface BalanceKey {
  clubId: string;
  userId: string;
}

export interface BalanceRepository {
  /** 0 when the player never had balance in the club. */
  find(key: BalanceKey): Promise<number>;
  add(key: BalanceKey, amountCents: number, tx: TransactionContext): Promise<void>;
  /** Takes the amount only if it is covered (one conditional UPDATE); false otherwise. */
  spend(
    key: BalanceKey,
    use: { amountCents: number; registrationId: string },
    tx: TransactionContext,
  ): Promise<boolean>;
  /** Deletes these registrations' uses and puts their amounts back. */
  returnUses(registrationIds: string[], tx: TransactionContext): Promise<void>;
  /** Forgets these registrations' uses without giving the amounts back (lost by cancelling late). */
  forfeitUses(registrationIds: string[], tx: TransactionContext): Promise<void>;
  /** How the registration was paid without money: plan credit, balance or neither. */
  paidWithoutMoney(
    registrationId: string,
    tx: TransactionContext,
  ): Promise<"plan_credit" | "balance" | null>;
}
