import { EventNotOpenError, RegistrationNotFoundError } from "../domain/errors";
import { assertPositionAllowed } from "../domain/positions";
import { holdsSeat, type PlayerLevel, type PlayerPosition } from "../domain/registration";
import type { EventSeats, RegistrationRepository, TransactionRunner } from "./ports";

export interface EditPlayerDetailsInput {
  eventId: string;
  registrationId: string;
  details: { position: PlayerPosition | null; level: PlayerLevel | null };
}

/**
 * The organizer (or a helper) fixes a signed-up player's position and level from the list.
 * Unlike the player, they can still do it once the teams are built, to correct the line-up.
 * A seated player only moves to a position with a free spot; the waitlist, to any of them.
 */
export function makeEditPlayerDetails(deps: {
  events: EventSeats;
  registrations: RegistrationRepository;
  transactions: TransactionRunner;
}) {
  return (input: EditPlayerDetailsInput) =>
    deps.transactions.run(async (tx) => {
      const event = await deps.events.lock(input.eventId, tx);
      if (!event || event.status === "cancelled") throw new EventNotOpenError(input.eventId);
      const registration = await deps.registrations.findInEvent(input.registrationId, event.id, tx);
      if (!registration || registration.status === "cancelled") {
        throw new RegistrationNotFoundError(input.registrationId);
      }
      const { position } = input.details;
      // Keeping the same position is always fine, even one over its spots.
      if (event.positionSlots && position !== (registration.position ?? null)) {
        assertPositionAllowed({
          eventId: event.id,
          slots: event.positionSlots,
          taken: await deps.registrations.countConfirmedByPosition(event.id, tx),
          position,
          takesSeat: holdsSeat(registration.status),
        });
      }
      await deps.registrations.updateDetails(registration.id, input.details, tx);
    });
}
