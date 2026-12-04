import { RecurringEventNotFoundError } from "../domain/errors";
import { remainingThisMonth } from "../domain/monthly-quota";
import { dueOccurrences, type RecurrenceProps, validateRecurrence } from "../domain/recurrence";
import type { ClubReader, EventQuota, RecurringEventRepository, VenueBook } from "./ports";
import { assertCommunityInClub, requireClub } from "./require-club";

type Deps = {
  clubs: ClubReader;
  recurring: RecurringEventRepository;
  venues: VenueBook;
  quota: EventQuota;
  now: () => Date;
};

/**
 * HU-28: publishes the dates of the club's active templates whose window has opened. Runs when
 * the club's pages are opened instead of on a cron: a date nobody looks at can wait to exist.
 */
export function makePublishDueOccurrences(deps: Pick<Deps, "recurring" | "quota" | "now">) {
  return async function publishDueOccurrences(clubId: string): Promise<void> {
    const now = deps.now();
    const templates = await deps.recurring.listInClub(clubId);
    const due = templates.flatMap((template) =>
      dueOccurrences(template, now).map((slot) => ({ template, slot })),
    );
    if (due.length === 0) return;
    let remaining = remainingThisMonth(await deps.quota.usage(clubId, now));
    if (remaining === Infinity) {
      for (const template of templates) {
        const slots = dueOccurrences(template, now);
        if (slots.length > 0) await deps.recurring.publishOccurrences(template, slots);
      }
      return;
    }
    // HU-50: a free club publishes its soonest dates first, one by one, until its monthly limit;
    // slots already published create nothing and spend nothing. The rest wait for a later visit.
    due.sort(
      (a, b) => a.slot.getTime() - b.slot.getTime() || a.template.id.localeCompare(b.template.id),
    );
    for (const { template, slot } of due) {
      if (remaining <= 0) return;
      remaining -= await deps.recurring.publishOccurrences(template, [slot]);
    }
  };
}

export type CreateRecurringEventInput = RecurrenceProps & { clubSlug: string };

export function makeCreateRecurringEvent(deps: Deps) {
  const publishDue = makePublishDueOccurrences(deps);
  return async function createRecurringEvent(input: CreateRecurringEventInput) {
    const { clubSlug, ...props } = input;
    const club = await requireClub(deps.clubs, clubSlug);
    assertCommunityInClub(club, props.communityId);
    validateRecurrence(props, deps.now());
    const { id } = await deps.recurring.create({ ...props, clubId: club.id });
    await deps.venues.remember(club.id, { name: props.venueName, mapsUrl: props.mapsUrl });
    await publishDue(club.id);
    return { id };
  };
}

export function makeListRecurringEvents(deps: Deps) {
  return async function listRecurringEvents(clubSlug: string) {
    const club = await requireClub(deps.clubs, clubSlug);
    return deps.recurring.listInClub(club.id);
  };
}

export type UpdateRecurringEventInput = Omit<
  RecurrenceProps,
  "weekday" | "startMinute" | "endMinute"
> & { clubSlug: string; recurringEventId: string };

/**
 * Changes what the next dates will be like. The weekday and times stay: a new start time would
 * be a new slot, and the week already published would get a second date.
 */
export function makeUpdateRecurringEvent(deps: Deps) {
  const publishDue = makePublishDueOccurrences(deps);
  return async function updateRecurringEvent(input: UpdateRecurringEventInput) {
    const { clubSlug, recurringEventId, ...details } = input;
    const club = await requireClub(deps.clubs, clubSlug);
    const current = (await deps.recurring.listInClub(club.id)).find(
      (template) => template.id === recurringEventId,
    );
    if (!current) throw new RecurringEventNotFoundError(recurringEventId);
    assertCommunityInClub(club, details.communityId);
    const { weekday, startMinute, endMinute } = current;
    const props = { ...details, weekday, startMinute, endMinute };
    validateRecurrence(props, deps.now());
    await deps.recurring.update({ ...props, id: current.id, clubId: club.id });
    await deps.venues.remember(club.id, { name: details.venueName, mapsUrl: details.mapsUrl });
    // More days before can open this week's window now.
    await publishDue(club.id);
  };
}

/** No more dates from this template; the ones already published stay, sign-ups included. */
export function makeDeleteRecurringEvent(deps: Pick<Deps, "clubs" | "recurring">) {
  return async function deleteRecurringEvent(input: {
    clubSlug: string;
    recurringEventId: string;
  }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    const found = await deps.recurring.remove(club.id, input.recurringEventId);
    if (!found) throw new RecurringEventNotFoundError(input.recurringEventId);
  };
}

/** Pausing keeps the dates already published; resuming never creates past ones. */
export function makeSetRecurringEventPaused(deps: Deps) {
  const publishDue = makePublishDueOccurrences(deps);
  return async function setRecurringEventPaused(input: {
    clubSlug: string;
    recurringEventId: string;
    isPaused: boolean;
  }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    const found = await deps.recurring.setPaused(club.id, input.recurringEventId, input.isPaused);
    if (!found) throw new RecurringEventNotFoundError(input.recurringEventId);
    if (!input.isPaused) await publishDue(club.id);
  };
}
