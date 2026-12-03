import { FinanceEntryNotFoundError, EventNotFoundError } from "../domain/errors";
import { type NewFinanceEntry, validateFinanceEntry } from "../domain/finance-entry";
import type { ClubReader, FinanceEntryWriter } from "./ports";
import { requireClub } from "./require-club";

type Deps = { clubs: ClubReader; entries: FinanceEntryWriter };

/** The organizer records an extra income or expense of an event, to see its real profit. */
export function makeAddFinanceEntry(deps: Deps) {
  return async function addFinanceEntry(input: {
    clubSlug: string;
    eventId: string;
    entry: NewFinanceEntry;
  }) {
    const entry = validateFinanceEntry(input.entry);
    const club = await requireClub(deps.clubs, input.clubSlug);
    if (!(await deps.entries.add(club.id, input.eventId, entry))) {
      throw new EventNotFoundError(input.eventId);
    }
  };
}

export function makeRemoveFinanceEntry(deps: Deps) {
  return async function removeFinanceEntry(input: { clubSlug: string; entryId: string }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    if (!(await deps.entries.remove(club.id, input.entryId))) {
      throw new FinanceEntryNotFoundError(input.entryId);
    }
  };
}
