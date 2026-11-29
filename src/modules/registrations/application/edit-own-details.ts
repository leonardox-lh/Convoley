import { PlayerDetailsLockedError, RegistrationNotFoundError } from "../domain/errors";
import {
  assertPositionAllowed,
  positionAvailability,
  type PositionAvailability,
} from "../domain/positions";
import { canEditPlayerDetails, holdsSeat } from "../domain/registration";
import type {
  EventSeats,
  PlayerDetails,
  RegistrationListReader,
  RegistrationRepository,
  TransactionContext,
  TransactionRunner,
} from "./ports";

export type EditablePlayerDetails = Required<
  Pick<PlayerDetails, "position" | "level" | "gender">
> & {
  /** The event's line-up with its free spots; null when any position goes. */
  positions: PositionAvailability[] | null;
  /** A seated player moves only to a position with a free spot; the waitlist to any of them. */
  holdsSeat: boolean;
};

type Deps = {
  events: EventSeats;
  registrations: RegistrationRepository;
  list: RegistrationListReader;
  transactions: TransactionRunner;
  now: () => Date;
};

async function evaluate(deps: Deps, registrationId: string, tx: TransactionContext) {
  const registration = await deps.registrations.findById(registrationId, tx);
  const event = registration && (await deps.events.lock(registration.eventId, tx));
  if (!registration || !event) throw new RegistrationNotFoundError(registrationId);
  const rows = await deps.list.listByEvent(event.id);
  const editable = canEditPlayerDetails({
    status: registration.status,
    event,
    teamsBuilt: rows.some((row) => row.teamNumber !== null && holdsSeat(row.status)),
    now: deps.now(),
  });
  const own = rows.find((row) => row.id === registration.id);
  if (!editable || !own) return null;
  return {
    details: { position: own.position, level: own.level, gender: own.gender },
    event,
    holdsSeat: holdsSeat(registration.status),
  };
}

/** The player's current details, or null once they can't change them anymore. */
export function makeGetEditableOwnDetails(deps: Deps) {
  return (registrationId: string): Promise<EditablePlayerDetails | null> =>
    deps.transactions.run(async (tx) => {
      const current = await evaluate(deps, registrationId, tx);
      if (!current) return null;
      const { positionSlots, id: eventId } = current.event;
      const positions = positionSlots
        ? positionAvailability(
            positionSlots,
            await deps.registrations.countConfirmedByPosition(eventId, tx),
          )
        : null;
      return { ...current.details, positions, holdsSeat: current.holdsSeat };
    });
}

/** From their private link, the player fixes or adds their position, level and gender. */
export function makeEditOwnDetails(deps: Deps) {
  return (input: {
    registrationId: string;
    /** Without `gender` (not a mixed event) it stays as it was. */
    details: Pick<PlayerDetails, "position" | "level" | "gender">;
  }) =>
    deps.transactions.run(async (tx) => {
      const current = await evaluate(deps, input.registrationId, tx);
      if (!current) throw new PlayerDetailsLockedError(input.registrationId);
      const { positionSlots } = current.event;
      // Keeping the same position is always fine, even one taken before the line-up was set.
      if (positionSlots && input.details.position !== current.details.position) {
        assertPositionAllowed({
          eventId: current.event.id,
          slots: positionSlots,
          taken: await deps.registrations.countConfirmedByPosition(current.event.id, tx),
          position: input.details.position,
          takesSeat: current.holdsSeat,
        });
      }
      await deps.registrations.updateDetails(input.registrationId, input.details, tx);
    });
}
