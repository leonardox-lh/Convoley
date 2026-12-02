import {
  DuplicatePlayerNameError,
  DuplicateRegistrationError,
  EventNotOpenError,
} from "../domain/errors";
import { formatPlayerName, isNameTaken } from "../domain/player-name";
import { PhoneNumber } from "../domain/phone-number";
import { assertPositionAllowed } from "../domain/positions";
import {
  assertSpotAvailable,
  reservationDeadline,
  signUpStatus,
  type PlayerGender,
  type PlayerLevel,
  type PlayerPosition,
  type SignUpStatus,
} from "../domain/registration";
import type {
  EventSeats,
  RegistrationRepository,
  TransactionContext,
  TransactionRunner,
} from "./ports";
import { releaseExpiredReservations } from "./seats";

export interface RegisterGuestInput {
  eventId: string;
  firstName: string;
  lastName: string;
  /** Optional: a first name is enough to sign up. */
  phone?: string | null;
  userId: string | null;
  position?: PlayerPosition | null;
  level?: PlayerLevel | null;
  /** HU-31: asked only in mixed events. */
  gender?: PlayerGender | null;
}

interface RegisterPlayerDeps {
  events: EventSeats;
  registrations: RegistrationRepository;
  now: () => Date;
}

/**
 * The sign-up rules, inside the caller's transaction: shared by guests and manual adds.
 * Players join the waitlist of a full event; the organizer's manual add needs a free seat.
 */
export async function registerPlayer(
  deps: RegisterPlayerDeps,
  input: RegisterGuestInput & { allowWaitlist: boolean },
  tx: TransactionContext,
) {
  const phone = input.phone ? PhoneNumber.parse(input.phone).value : null;
  const player = {
    // Players type their names any which way; the list shows them all alike.
    firstName: formatPlayerName(input.firstName),
    lastName: formatPlayerName(input.lastName),
    phone,
    userId: input.userId,
    position: input.position ?? null,
    level: input.level ?? null,
    gender: input.gender ?? null,
  };

  // The lock serializes sign-ups to this event: the count below can't go stale.
  const locked = await deps.events.lock(input.eventId, tx);
  if (!locked) throw new EventNotOpenError(input.eventId);
  const event = await releaseExpiredReservations(deps, locked, deps.now(), tx);

  const existing = await findExisting(deps.registrations, event.id, player, tx);
  if (existing && existing.status !== "cancelled") throw new DuplicateRegistrationError(event.id);
  // Two players with the same name can't be told apart in the list or on the court.
  if (isNameTaken(player, await deps.registrations.listActiveNames(event.id, tx))) {
    throw new DuplicatePlayerNameError(event.id);
  }

  const confirmed = await deps.registrations.countConfirmed(event.id, tx);
  let status: SignUpStatus = "pending_payment";
  if (input.allowWaitlist) status = signUpStatus(event, confirmed, deps.now());
  else assertSpotAvailable(event, confirmed, deps.now());
  if (event.positionSlots) {
    assertPositionAllowed({
      eventId: event.id,
      slots: event.positionSlots,
      taken: await deps.registrations.countConfirmedByPosition(event.id, tx),
      position: player.position,
      takesSeat: status === "pending_payment",
    });
  }

  let id: string;
  if (existing) {
    await deps.registrations.reactivate(existing.id, player, status, tx);
    id = existing.id;
  } else {
    ({ id } = await deps.registrations.create(event.id, player, status, tx));
  }
  const tookLastSeat = status === "pending_payment" && confirmed + 1 >= event.capacity;
  if (tookLastSeat) await deps.events.markFull(event.id, tx);

  return { id, event, status };
}

export function makeRegisterGuest(
  deps: RegisterPlayerDeps & {
    transactions: TransactionRunner;
    /** Clubs that charge through Mercado Pago hold the seat only while the player pays. */
    mercadoPago: { isEnabled(clubId: string): Promise<boolean> };
  },
) {
  return async function registerGuest(input: RegisterGuestInput) {
    return deps.transactions.run(async (tx) => {
      const { id, event, status } = await registerPlayer(
        deps,
        { ...input, allowWaitlist: true },
        tx,
      );
      const waitlistPosition =
        status === "waitlisted" ? await deps.registrations.waitlistPosition(id, tx) : null;
      let reservedUntil: Date | null = null;
      if (status === "pending_payment" && (await deps.mercadoPago.isEnabled(event.clubId))) {
        reservedUntil = reservationDeadline(deps.now());
        await deps.registrations.reserve(id, reservedUntil, tx);
      }
      return { id, status, waitlistPosition, reservedUntil };
    });
  };
}

/**
 * The same player's earlier sign-up, by phone or by Google account. An active one wins, so a
 * signed-in player can't sign up twice by typing another phone; else a cancelled one to reuse.
 */
async function findExisting(
  registrations: RegistrationRepository,
  eventId: string,
  player: { phone: string | null; userId: string | null },
  tx: TransactionContext,
) {
  const byPhone = player.phone ? await registrations.findByPhone(eventId, player.phone, tx) : null;
  const byUser = player.userId ? await registrations.findByUser(eventId, player.userId, tx) : null;
  const active = [byPhone, byUser].find((found) => found && found.status !== "cancelled");
  return active ?? byPhone ?? byUser;
}
