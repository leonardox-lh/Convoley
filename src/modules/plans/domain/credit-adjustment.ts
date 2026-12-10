import { InvalidCreditAdjustmentError } from "./errors";

/** HU-52: the organizer explains every adjustment; long enough for "No se descontó el sábado 5". */
export const CREDIT_ADJUSTMENT_REASON_MAX_LENGTH = 200;

/**
 * HU-52: the organizer can set the dates left on a purchase that counts them, between none and
 * what the plan gives (more would make "used" negative), as long as something changes.
 */
export function assertCreditAdjustment(input: {
  creditCount: number | null;
  creditsRemaining: number | null;
  newCredits: number;
}) {
  const { creditCount, creditsRemaining, newCredits } = input;
  if (creditCount === null || creditsRemaining === null) {
    throw new InvalidCreditAdjustmentError("unlimited");
  }
  if (!Number.isInteger(newCredits) || newCredits < 0 || newCredits > creditCount) {
    throw new InvalidCreditAdjustmentError("range");
  }
  if (newCredits === creditsRemaining) throw new InvalidCreditAdjustmentError("unchanged");
}
