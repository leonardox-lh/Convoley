import type { Match, Pairing } from "../domain/game-day";
import type { PositionCounts, PositionSlots } from "../domain/positions";
import type {
  EventSeatInfo,
  PlayerGender,
  PlayerLevel,
  PlayerPosition,
  RegistrationStatus,
  SignUpStatus,
} from "../domain/registration";
import type { ChargeResult, StoredPaymentStatus } from "../domain/settlement";

declare const transactionBrand: unique symbol;
/** Handle of a running database transaction; only infrastructure looks inside it. */
export type TransactionContext = { readonly [transactionBrand]: true };

export interface TransactionRunner {
  run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}

/** Event seats owned by the `events` module. */
export interface EventSeats {
  /** Reads the event and locks its row until the transaction ends, so seats can't be oversold. */
  lock(eventId: string, tx: TransactionContext): Promise<EventSeatInfo | null>;
  markFull(eventId: string, tx: TransactionContext): Promise<void>;
  /** Full → published once a spot frees up. */
  reopen(eventId: string, tx: TransactionContext): Promise<void>;
}

export interface PlayerDetails {
  firstName: string;
  lastName: string;
  /** Normalized +519XXXXXXXX; null when the player signed up with just a name. */
  phone: string | null;
  /** Null for guests; set when the player signed in with Google. */
  userId: string | null;
  /** Optional, for balanced teams later (HU-10). */
  position?: PlayerPosition | null;
  level?: PlayerLevel | null;
  /** HU-31: only asked in mixed events. */
  gender?: PlayerGender | null;
}

export interface RegistrationRepository {
  countConfirmed(eventId: string, tx: TransactionContext): Promise<number>;
  /** Names of the event's sign-ups that aren't cancelled (waitlist included). */
  listActiveNames(
    eventId: string,
    tx: TransactionContext,
  ): Promise<{ firstName: string; lastName: string }[]>;
  findByPhone(
    eventId: string,
    phone: string,
    tx: TransactionContext,
  ): Promise<{ id: string; status: RegistrationStatus } | null>;
  /** A Google player's sign-up to the event; an active one before a cancelled one. */
  findByUser(
    eventId: string,
    userId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; status: RegistrationStatus } | null>;
  create(
    eventId: string,
    player: PlayerDetails,
    status: SignUpStatus,
    tx: TransactionContext,
  ): Promise<{ id: string }>;
  /** Brings back a cancelled registration with the new details, as a fresh sign-up (new time). */
  reactivate(
    id: string,
    player: PlayerDetails,
    status: SignUpStatus,
    tx: TransactionContext,
  ): Promise<void>;
  /** Seat-holding registrations per position. */
  countConfirmedByPosition(eventId: string, tx: TransactionContext): Promise<PositionCounts>;
  /**
   * Moves up to `seats` waitlisted registrations, by arrival, to pending payment; with `slots`
   * only those whose position has a free spot (see pickPromotions).
   */
  promoteWaitlisted(
    eventId: string,
    seats: number,
    tx: TransactionContext,
    slots?: PositionSlots | null,
  ): Promise<number>;
  /** 1-based place in the event's waitlist, or null if the registration isn't waiting. */
  waitlistPosition(id: string, tx: TransactionContext): Promise<number | null>;
  findInEvent(
    id: string,
    eventId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; status: RegistrationStatus; position?: PlayerPosition | null } | null>;
  findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{
    id: string;
    eventId: string;
    status: RegistrationStatus;
    phone: string | null;
    userId: string | null;
  } | null>;
  /** The player's own position, level and gender; their place in the list doesn't move. */
  updateDetails(
    id: string,
    details: Pick<PlayerDetails, "position" | "level" | "gender">,
    tx: TransactionContext,
  ): Promise<void>;
  /** Any status change also ends a reservation (HU-21). */
  setStatus(id: string, status: RegistrationStatus, tx: TransactionContext): Promise<void>;
  /** HU-21: holds the seat of a pending payment until `until`. */
  reserve(id: string, until: Date, tx: TransactionContext): Promise<void>;
  /** HU-21: cancels pending payments whose reservation ended; returns how many seats it freed. */
  releaseExpired(eventId: string, now: Date, tx: TransactionContext): Promise<number>;
}

/** HU-27: plan credits, owned by the `plans` module; they run in our transaction. */
export interface Credits {
  /** Spends the event's credits for this registration; throws NoCreditError if one plan lacks them. */
  consume(
    input: {
      player: { clubId: string; userId: string };
      event: { communityId: string; startsAt: Date; planCreditCost: number };
      registrationId: string;
    },
    tx: TransactionContext,
  ): Promise<void>;
  /** Gives back the credits and balance (HU-30) these registrations used, if any. */
  giveBack(registrationIds: string[], tx: TransactionContext): Promise<void>;
  /** Forgets the credits and balance these registrations spent, without giving them back. */
  forfeit(registrationIds: string[], tx: TransactionContext): Promise<void>;
  /** HU-30: true when it was paid with a plan credit or balance instead of money. */
  paidWithoutMoney(registrationId: string, tx: TransactionContext): Promise<boolean>;
  /** HU-30: keeps the price of a cancelled sign-up as balance in the club. */
  earnBalance(
    input: { clubId: string; userId: string; amountCents: number },
    tx: TransactionContext,
  ): Promise<void>;
  /** HU-30: pays the whole price with balance; throws NoBalanceError when it doesn't cover it. */
  spendBalance(
    input: { clubId: string; userId: string; amountCents: number; registrationId: string },
    tx: TransactionContext,
  ): Promise<void>;
}

/** HU-30: the club's cancellation deadline, owned by the `clubs` module. */
export interface CancellationPolicies {
  deadlineHours(clubId: string): Promise<number | null>;
}

/** HU-22: the club's optional service fee, owned by the `clubs` module. */
export interface ServiceFees {
  forCharge(clubId: string, priceCents: number): Promise<number>;
}

/** Payments owned by the `payments` module. */
export interface ManualPayments {
  record(
    payment: {
      clubId: string;
      registrationId: string;
      amountCents: number;
      reviewedByUserId: string;
    },
    tx: TransactionContext,
  ): Promise<void>;
}

/** Approved payments taken back when the organizer reverts a "paid" (owned by `payments`). */
export interface PaymentReversals {
  revertApproved(
    input: { registrationId: string; reviewedByUserId: string },
    tx: TransactionContext,
  ): Promise<{ chargedByMercadoPago: boolean }>;
}

export interface RegistrationListItem {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  position: PlayerPosition | null;
  level: PlayerLevel | null;
  gender: PlayerGender | null;
  teamNumber: number | null;
  status: RegistrationStatus;
  /** HU-38: when the player was marked present, or null. */
  checkedInAt: Date | null;
  createdAt: Date;
}

export interface RegistrationListReader {
  listByEvent(eventId: string): Promise<RegistrationListItem[]>;
}

/** HU-31: team numbers, set by the organizer. */
export interface TeamAssignments {
  /** Replaces every team of the event: listed registrations get theirs, the rest none. */
  replaceAll(eventId: string, teams: Map<string, number>): Promise<void>;
  /** False when the registration isn't in the event. */
  setTeam(eventId: string, registrationId: string, teamNumber: number | null): Promise<boolean>;
}

export interface PlayerRegistration {
  id: string;
  eventId: string;
  status: RegistrationStatus;
  createdAt: Date;
  /** Only for waitlisted registrations (HU-12). */
  waitlistPosition: number | null;
  /** HU-51: when the player showed up (check-in), if they did. */
  checkedInAt: Date | null;
}

/** Registrations of a Google account (HU-48). */
export interface PlayerRegistrations {
  listByUser(userId: string): Promise<PlayerRegistration[]>;
  /** Gives the guest registrations made with this phone to the account; returns how many. */
  linkGuestsToUser(phone: string, userId: string): Promise<number>;
}

/** Voucher payments owned by the `payments` module (HU-14). */
export interface VoucherPayments {
  /** Validates the screenshot (format, size) and stores it privately; returns its key. */
  storeImage(image: { bytes: Uint8Array; contentType: string }): Promise<string>;
  record(
    payment: {
      clubId: string;
      registrationId: string;
      amountCents: number;
      proofFileKey: string;
      yapeSecurityCode: string | null;
      payerNote: string | null;
    },
    tx: TransactionContext,
  ): Promise<void>;
}

/** The player's own screenshot while it waits for review, owned by the `payments` module. */
export interface OwnVoucherChanges {
  /** Returns the replaced image key, or null when no voucher was waiting. */
  replaceInReview(
    registrationId: string,
    voucher: { proofFileKey: string; yapeSecurityCode: string | null; payerNote: string | null },
    tx: TransactionContext,
  ): Promise<{ previousKey: string | null } | null>;
  /** Returns the removed image key, or null when no voucher was waiting. */
  removeInReview(
    registrationId: string,
    tx: TransactionContext,
  ): Promise<{ previousKey: string | null } | null>;
  /** Best effort: the change is already saved, a leftover private file harms nobody. */
  deleteImage(key: string): Promise<void>;
}

/** Voucher reviews owned by the `payments` module (HU-15). */
export interface VoucherReviews {
  findInReview(registrationId: string, tx: TransactionContext): Promise<{ id: string } | null>;
  approve(
    input: { paymentId: string; reviewedByUserId: string; at: Date },
    tx: TransactionContext,
  ): Promise<void>;
  reject(
    input: { paymentId: string; reason: string; reviewedByUserId: string; at: Date },
    tx: TransactionContext,
  ): Promise<void>;
}

/** A Mercado Pago charge as reported server to server; never built from browser data. */
export interface ChargeReport {
  providerPaymentId: string;
  result: ChargeResult;
  statusDetail: string | null;
  amountCents: number;
  currency: string;
  externalReference: string | null;
}

/** Mercado Pago on the organizer's account, owned by the `payments` module (network). */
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

export interface StoredMercadoPagoPayment {
  id: string;
  clubId: string;
  registrationId: string | null;
  amountCents: number;
  status: StoredPaymentStatus;
  providerPaymentId: string | null;
}

/** Mercado Pago payment rows, owned by the `payments` module (database). */
export interface MercadoPagoPaymentRecords {
  recordPending(
    payment: {
      clubId: string;
      registrationId: string;
      amountCents: number;
      serviceFeeCents: number;
    },
    tx: TransactionContext,
  ): Promise<{ id: string }>;
  attachProviderId(paymentId: string, providerPaymentId: string): Promise<void>;
  find(
    where: { id: string } | { providerPaymentId: string },
    tx?: TransactionContext,
  ): Promise<StoredMercadoPagoPayment | null>;
  setStatus(
    input: {
      paymentId: string;
      status: Exclude<StoredPaymentStatus, "in_review">;
      statusDetail: string | null;
      providerPaymentId?: string;
    },
    tx?: TransactionContext,
  ): Promise<void>;
}

/** HU-38: attendance on game day. */
export interface CheckIns {
  /** Sets or clears `checkedInAt` of a seat-holding registration; false if there is none. */
  set(eventId: string, registrationId: string, checkedInAt: Date | null): Promise<boolean>;
}

/** Game day: custom team names; a team without one shows its default name. */
export interface TeamNames {
  list(eventId: string): Promise<Map<number, string>>;
  /** Null removes the custom name. */
  set(eventId: string, teamNumber: number, name: string | null): Promise<void>;
}

export type StoredMatch = Match & { id: string };

/** Public photos, stored like the club's logo (owned by `clubs`); returns the stored key. */
export interface ChampionPhotos {
  save(clubSlug: string, image: { bytes: Uint8Array; contentType: string }): Promise<string>;
}

/** Game day: the round robin and its final. */
export interface TeamMatches {
  list(eventId: string): Promise<StoredMatch[]>;
  /** Replaces every match of the event with these, in play order. */
  replaceAll(eventId: string, pairings: Pairing[]): Promise<void>;
  /** False when the match isn't in the event. */
  setScore(input: {
    eventId: string;
    matchId: string;
    homeScore: number;
    awayScore: number;
  }): Promise<boolean>;
  /** A group match goes before the final (if any); the final goes last. */
  add(eventId: string, pairing: Pairing, isFinal: boolean): Promise<void>;
  setTeams(matchId: string, pairing: Pairing): Promise<void>;
  remove(matchId: string): Promise<void>;
  /** Swaps the play order of two matches of the event. */
  swapPositions(first: StoredMatch, second: StoredMatch): Promise<void>;
  /** The champion's photo, kept on the final (so restarting the game day drops it). */
  championPhotoKey(eventId: string): Promise<string | null>;
  setChampionPhotoKey(eventId: string, key: string): Promise<void>;
}
