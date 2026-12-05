import {
  AccountRequiredError,
  EventNotOpenError,
  NothingToReviewError,
  RegistrationNotFoundError,
} from "../domain/errors";
import type {
  EventSeats,
  OwnVoucherChanges,
  RegistrationRepository,
  TransactionContext,
  TransactionRunner,
  VoucherPayments,
} from "./ports";

interface OwnVoucherDeps {
  events: EventSeats;
  registrations: RegistrationRepository;
  changes: OwnVoucherChanges;
  transactions: TransactionRunner;
}

interface OwnVoucherInput {
  registrationId: string;
  signedInUserId: string | null;
}

/**
 * Only the registration's own account touches its screenshot: the link travels through
 * WhatsApp, and a stranger with it must not see or remove someone's payment.
 */
async function ownRegistrationInReview(
  deps: OwnVoucherDeps,
  input: OwnVoucherInput,
  tx: TransactionContext,
) {
  const registration = await deps.registrations.findById(input.registrationId, tx);
  if (!registration) throw new RegistrationNotFoundError(input.registrationId);
  if (!registration.userId || registration.userId !== input.signedInUserId) {
    throw new AccountRequiredError();
  }
  // The lock serializes this with the organizer approving or rejecting at the same moment.
  const event = await deps.events.lock(registration.eventId, tx);
  if (!event || event.status === "cancelled") throw new EventNotOpenError(registration.eventId);
  const current = await deps.registrations.findInEvent(registration.id, event.id, tx);
  if (!current) throw new RegistrationNotFoundError(registration.id);
  if (current.status !== "in_review") throw new NothingToReviewError(current.id);
  return current;
}

/** The player sends another screenshot in place of the one still waiting for review. */
export function makeReplaceOwnVoucher(deps: OwnVoucherDeps & { vouchers: VoucherPayments }) {
  return async function replaceOwnVoucher(
    input: OwnVoucherInput & {
      image: { bytes: Uint8Array; contentType: string };
      yapeSecurityCode: string | null;
      payerNote: string | null;
    },
  ) {
    // Checked before uploading, so a refused change doesn't leave files behind.
    await deps.transactions.run((tx) => ownRegistrationInReview(deps, input, tx));
    const proofFileKey = await deps.vouchers.storeImage(input.image);
    const replaced = await deps.transactions
      .run(async (tx) => {
        const registration = await ownRegistrationInReview(deps, input, tx);
        const result = await deps.changes.replaceInReview(
          registration.id,
          { proofFileKey, yapeSecurityCode: input.yapeSecurityCode, payerNote: input.payerNote },
          tx,
        );
        if (!result) throw new NothingToReviewError(registration.id);
        return result;
      })
      .catch(async (error: unknown) => {
        // The organizer reviewed it meanwhile: the new upload has no payment to belong to.
        await deps.changes.deleteImage(proofFileKey);
        throw error;
      });
    if (replaced.previousKey) await deps.changes.deleteImage(replaced.previousKey);
  };
}

/** The player takes back a screenshot still waiting (a wrong photo) and goes back to paying. */
export function makeWithdrawOwnVoucher(deps: OwnVoucherDeps) {
  return async function withdrawOwnVoucher(input: OwnVoucherInput) {
    const removed = await deps.transactions.run(async (tx) => {
      const registration = await ownRegistrationInReview(deps, input, tx);
      const result = await deps.changes.removeInReview(registration.id, tx);
      if (!result) throw new NothingToReviewError(registration.id);
      // Same as a rejection: the seat stays theirs while they pay again.
      await deps.registrations.setStatus(registration.id, "pending_payment", tx);
      return result;
    });
    if (removed.previousKey) await deps.changes.deleteImage(removed.previousKey);
  };
}
