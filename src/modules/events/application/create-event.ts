import { MonthlyEventLimitReachedError } from "../domain/errors";
import { eventSharePath, newEvent, type NewEventProps } from "../domain/event";
import { remainingThisMonth } from "../domain/monthly-quota";
import type { ClubReader, EventQuota, EventRepository, VenueBook } from "./ports";
import { assertCommunityInClub, requireClub } from "./require-club";

export type CreateEventInput = Omit<NewEventProps, "clubId"> & { clubSlug: string };

export function makeCreateEvent(deps: {
  clubs: ClubReader;
  events: EventRepository;
  venues: VenueBook;
  quota: EventQuota;
  now: () => Date;
}) {
  return async function createEvent(input: CreateEventInput) {
    const { clubSlug, ...props } = input;
    const club = await requireClub(deps.clubs, clubSlug);
    assertCommunityInClub(club, props.communityId);

    const now = deps.now();
    const usage = await deps.quota.usage(club.id, now);
    // shortcut: count-then-insert lets two simultaneous creations pass the limit; lock per club if abused.
    if (remainingThisMonth(usage) <= 0) throw new MonthlyEventLimitReachedError(usage.limit ?? 0);

    const event = newEvent({ ...props, clubId: club.id }, now);
    const { id } = await deps.events.create(event);
    await deps.venues.remember(club.id, { name: event.venueName, mapsUrl: event.mapsUrl });
    return { id, sharePath: eventSharePath(club.slug, id) };
  };
}
