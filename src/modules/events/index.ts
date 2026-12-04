import { db } from "@/lib/db";
import { makeCancelEvent } from "./application/cancel-event";
import { makeCreateEvent } from "./application/create-event";
import { makeGetOrganizerEvent } from "./application/get-organizer-event";
import { makeGetPublicEvent } from "./application/get-public-event";
import { makeListOpenEvents, makeListUpcomingEvents } from "./application/list-open-events";
import {
  makeCreateRecurringEvent,
  makeDeleteRecurringEvent,
  makeListRecurringEvents,
  makePublishDueOccurrences,
  makeSetRecurringEventPaused,
  makeUpdateRecurringEvent,
} from "./application/recurring-events";
import { makeSetCourtCost } from "./application/set-court-cost";
import { makeAddFinanceEntry, makeRemoveFinanceEntry } from "./application/finance-entries";
import { makeSetGroupPhoto } from "./application/set-group-photo";
import { makeUpdateEvent } from "./application/update-event";
import {
  makeFindVenuePhoto,
  makeListClubVenues,
  makeRemoveClubVenue,
  makeRemoveVenuePhoto,
  makeSetVenuePhoto,
} from "./application/venues";
import { remainingSpots } from "./domain/event";
import { prismaVenueBook } from "./infrastructure/prisma-venue-book";
import { prismaRecurringEventRepository } from "./infrastructure/prisma-recurring-event-repository";
import { isClubSuspended } from "./infrastructure/billing-adapter";
import { prismaEventQuota } from "./infrastructure/prisma-event-quota";
import {
  prismaCourtCostWriter,
  prismaFinanceEntryWriter,
} from "./infrastructure/prisma-event-summaries";
import { clubsAdapter, groupPhotosAdapter } from "./infrastructure/clubs-adapter";
import { paymentsAdapter } from "./infrastructure/payments-adapter";
import { creditsAdapter } from "./infrastructure/plans-adapter";
import { PrismaEventRepository } from "./infrastructure/prisma-event-repository";
import { prismaTransactions } from "./infrastructure/prisma-transactions";
import { registrationsAdapter } from "./infrastructure/registrations-adapter";

const events = new PrismaEventRepository(db);
const transactions = prismaTransactions(db);
const now = () => new Date();
const recurring = prismaRecurringEventRepository(db);
const venues = prismaVenueBook(db);
const quota = prismaEventQuota(db);
const publishDue = makePublishDueOccurrences({ recurring, quota, now });
// HU-36: a suspended club keeps its published dates but gets no new recurring ones.
const publishDueOccurrences = async (clubId: string) => {
  if (!(await isClubSuspended(clubId))) await publishDue(clubId);
};

export const createEvent = makeCreateEvent({ clubs: clubsAdapter, events, venues, quota, now });
/** HU-50: events created this month and the plan's limit (null = none), for the panel counter. */
export async function getMonthlyEventQuota(clubSlug: string) {
  const club = await clubsAdapter.findBySlug(clubSlug);
  return club ? quota.usage(club.id, now()) : null;
}
export const getPublicEvent = makeGetPublicEvent({ clubs: clubsAdapter, events });
export const listOpenEvents = makeListOpenEvents({
  clubs: clubsAdapter,
  events,
  registrations: registrationsAdapter,
  publishDueOccurrences,
  now,
});
/** Every event the club published, past ones included, newest first. Null if the club doesn't exist. */
export async function listClubEvents(clubSlug: string) {
  const club = await clubsAdapter.findBySlug(clubSlug);
  if (!club) return null;
  const all = await events.listInClub(club.id, {
    statuses: ["published", "full", "closed", "cancelled"],
    endingAfter: new Date(0),
  });
  const nowMs = now().getTime();
  const confirmed = await registrationsAdapter.countConfirmedByEvent(all.map((e) => e.id));
  return all.reverse().map((event) => ({
    ...event,
    isPast: (event.endsAt ?? event.startsAt).getTime() < nowMs,
    remainingSpots: remainingSpots(event.capacity, confirmed.get(event.id) ?? 0),
  }));
}
/** HU-49: one page of the club's played events, newest first; null if the club doesn't exist. */
export async function listPastClubEvents(
  clubSlug: string,
  page: { limit: number; offset: number },
) {
  const club = await clubsAdapter.findBySlug(clubSlug);
  if (!club) return null;
  return events.listPastInClub(club.id, {
    statuses: ["published", "full", "closed"],
    endedBefore: now(),
    ...page,
  });
}
// shortcut: weekly dates are published when a club page opens, so a club nobody visited yet
// shows its next recurring date late here; publish them from a cron job if that matters.
export const listUpcomingEvents = makeListUpcomingEvents({
  events,
  registrations: registrationsAdapter,
  now,
});
export const getOrganizerEvent = makeGetOrganizerEvent({
  clubs: clubsAdapter,
  events,
  registrations: registrationsAdapter,
});
export const updateEvent = makeUpdateEvent({
  clubs: clubsAdapter,
  events,
  registrations: registrationsAdapter,
  transactions,
  venues,
  now,
});
export const cancelEvent = makeCancelEvent({
  clubs: clubsAdapter,
  events,
  registrations: registrationsAdapter,
  payments: paymentsAdapter,
  credits: creditsAdapter,
  transactions,
  now,
});

// HU-49: the group photo.
export const setGroupPhoto = makeSetGroupPhoto({
  clubs: clubsAdapter,
  events,
  photos: groupPhotosAdapter,
  now,
});

// HU-28: weekly events.
const recurringDeps = { clubs: clubsAdapter, recurring, venues, quota, now };
export const createRecurringEvent = makeCreateRecurringEvent(recurringDeps);
export const listRecurringEvents = makeListRecurringEvents(recurringDeps);
export const setRecurringEventPaused = makeSetRecurringEventPaused(recurringDeps);
export const updateRecurringEvent = makeUpdateRecurringEvent(recurringDeps);
export const deleteRecurringEvent = makeDeleteRecurringEvent(recurringDeps);
export type {
  CreateRecurringEventInput,
  UpdateRecurringEventInput,
} from "./application/recurring-events";
export { MAX_PUBLISH_DAYS_BEFORE } from "./domain/recurrence";

export {
  lockEventForRegistration,
  markEventFull,
  reopenEvent,
} from "./infrastructure/prisma-event-seats";
export {
  listClubEventsForFinance,
  listEventSummaries,
  listEventsStartingBetween,
} from "./infrastructure/prisma-event-summaries";
// HU-34: finance.
export const setCourtCost = makeSetCourtCost({
  clubs: clubsAdapter,
  courtCosts: prismaCourtCostWriter,
});
const financeEntryDeps = { clubs: clubsAdapter, entries: prismaFinanceEntryWriter };
export const addFinanceEntry = makeAddFinanceEntry(financeEntryDeps);
export const removeFinanceEntry = makeRemoveFinanceEntry(financeEntryDeps);
export {
  FINANCE_ENTRY_KINDS,
  type FinanceEntryKind,
  MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH,
} from "./domain/finance-entry";
export type { CreateEventInput } from "./application/create-event";
export type { UpdateEventInput } from "./application/update-event";
export type { CancelEventInput } from "./application/cancel-event";
export {
  CANCELLATION_OUTCOMES,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  type CancellationOutcome,
  type EventCategory,
  type EventStatus,
  type InitialEventStatus,
  MAX_PLAN_CREDIT_COST,
  spotsLevel,
  type SpotsLevel,
} from "./domain/event";
export {
  CapacityBelowConfirmedError,
  ClubNotFoundError,
  CommunityNotInClubError,
  EventAlreadyCancelledError,
  EventEndsBeforeStartError,
  MonthlyEventLimitReachedError,
  EventInPastError,
  EventNotEditableError,
  EventNotFoundError,
  EventNotStartedError,
  VenueNotFoundError,
  InvalidCapacityError,
  InvalidMapsUrlError,
  InvalidPlanCreditCostError,
  InvalidCourtCostError,
  InvalidFinanceEntryError,
  FinanceEntryNotFoundError,
  InvalidPriceError,
  InvalidRecurrenceError,
  InvalidTeamStructureError,
  RecurringEventNotFoundError,
  TeamStructureCapacityMismatchError,
} from "./domain/errors";
export {
  TEAM_POSITIONS,
  positionSlots,
  teamSize,
  type TeamPosition,
  type TeamStructure,
} from "./domain/team-structure";

// The club's own list of courts.
export const listClubVenues = makeListClubVenues({ clubs: clubsAdapter, venues });
export const removeClubVenue = makeRemoveClubVenue({ clubs: clubsAdapter, venues });
export const setVenuePhoto = makeSetVenuePhoto({
  clubs: clubsAdapter,
  venues,
  photos: groupPhotosAdapter,
});
export const removeVenuePhoto = makeRemoveVenuePhoto({ clubs: clubsAdapter, venues });
export const findVenuePhoto = makeFindVenuePhoto({ venues });
export type { SavedVenue } from "./application/ports";
