import type {
  CancellationOutcome,
  EventDetailsProps,
  EventStatus,
  NewEvent,
} from "../domain/event";
import type { NewFinanceEntry } from "../domain/finance-entry";
import type { RecurrenceProps } from "../domain/recurrence";
import type { TeamStructure } from "../domain/team-structure";
import type { MonthlyEventUsage } from "../domain/monthly-quota";

export interface ClubSummary {
  id: string;
  slug: string;
  name: string;
  communities: { id: string; name: string }[];
}

/** HU-50: the club's monthly event allowance under its plan (free clubs have a limit). */
export interface EventQuota {
  usage(clubId: string, at: Date): Promise<MonthlyEventUsage>;
}

/** Club data owned by the `clubs` module, read through its public API. */
export interface ClubReader {
  findBySlug(slug: string): Promise<ClubSummary | null>;
}

export type EventDetails = Omit<NewEvent, "status"> & {
  id: string;
  status: EventStatus;
  communityName: string;
  cancellationOutcome: CancellationOutcome | null;
  /** HU-49: stored image key of the photo of everyone who played. */
  groupPhotoKey: string | null;
};

declare const transactionBrand: unique symbol;
/** Handle of a running database transaction; only infrastructure looks inside it. */
export type TransactionContext = { readonly [transactionBrand]: true };

export interface TransactionRunner {
  run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}

export interface EventRepository {
  create(event: NewEvent): Promise<{ id: string }>;
  findInClub(clubId: string, eventId: string): Promise<EventDetails | null>;
  /** Events of the club in these statuses ending (or, with no end, starting) at or after `endingAfter`, soonest first. */
  listInClub(
    clubId: string,
    filter: { statuses: readonly EventStatus[]; endingAfter: Date },
  ): Promise<EventDetails[]>;
  /** Like listInClub but for every club; `offset` skips the first ones (paging). */
  listUpcoming(filter: {
    statuses: readonly EventStatus[];
    endingAfter: Date;
    limit: number;
    offset: number;
    excludeClubIds?: readonly string[];
  }): Promise<EventDetails[]>;
  /** Reads the event and locks its row until the transaction ends. */
  lockInClub(clubId: string, eventId: string, tx: TransactionContext): Promise<EventDetails | null>;
  update(
    eventId: string,
    changes: EventDetailsProps & { status: EventStatus },
    tx: TransactionContext,
  ): Promise<void>;
  markCancelled(
    eventId: string,
    cancellation: { at: Date; outcome: CancellationOutcome },
    tx: TransactionContext,
  ): Promise<void>;
  setGroupPhotoKey(eventId: string, key: string): Promise<void>;
  /** HU-49: the club's events already over in these statuses, newest first; `offset` skips (paging). */
  listPastInClub(
    clubId: string,
    filter: { statuses: readonly EventStatus[]; endedBefore: Date; limit: number; offset: number },
  ): Promise<EventDetails[]>;
}

/** Public photos, stored like the club's logo (owned by `clubs`); returns the stored key. */
export interface GroupPhotos {
  save(clubSlug: string, image: { bytes: Uint8Array; contentType: string }): Promise<string>;
}

export interface SavedVenue {
  id: string;
  name: string;
  mapsUrl: string | null;
  /** Public URL of the court's photo. */
  photoUrl: string | null;
}

/** The club's own list of courts: every saved event adds its place, organizers delete. */
export interface VenueBook {
  /** Adds the place, or marks it as just used (and takes its link when it brings one). */
  remember(clubId: string, venue: { name: string; mapsUrl: string | null }): Promise<void>;
  /** Most recently used first. */
  listInClub(clubId: string): Promise<SavedVenue[]>;
  /** Only within that club: an id from another club deletes nothing. */
  remove(clubId: string, venueId: string): Promise<void>;
  /** Null takes the photo off. False when the place isn't in that club's list. */
  setPhotoKey(clubId: string, venueId: string, photoKey: string | null): Promise<boolean>;
  /** The photo of the club's place with that name, if it has one. */
  findPhotoUrl(clubId: string, name: string): Promise<string | null>;
}

/** Registrations owned by the `registrations` module. */
export interface RegistrationsReader {
  countConfirmed(eventId: string, tx?: TransactionContext): Promise<number>;
  listIds(eventId: string, tx: TransactionContext): Promise<string[]>;
  /**
   * Gives up to `seats` new seats to the waitlist, first come first served (HU-12); with
   * `slots`, only to players whose position still has a free spot.
   */
  promoteWaitlisted(
    eventId: string,
    seats: number,
    tx: TransactionContext,
    slots?: TeamStructure | null,
  ): Promise<number>;
}

/** Confirmed counts of many events in one read, keyed by event id (missing = 0). */
export interface ConfirmedCountsReader {
  countConfirmedByEvent(eventIds: string[]): Promise<Map<string, number>>;
}

/** Payments owned by the `payments` module. */
/** HU-27: plan credits used by the event's registrations go back (owned by `plans`). */
export interface CreditsReturner {
  giveBack(registrationIds: string[], tx: TransactionContext): Promise<void>;
}

export interface PaymentsMarker {
  markForCancellation(
    input: { registrationIds: string[]; outcome: CancellationOutcome },
    tx: TransactionContext,
  ): Promise<void>;
}

/** HU-28: a weekly template and the dates published from it. */
export interface RecurringEvent extends RecurrenceProps {
  id: string;
  clubId: string;
  isPaused: boolean;
}

export interface RecurringEventRepository {
  create(template: Omit<RecurringEvent, "id" | "isPaused">): Promise<{ id: string }>;
  /** Newest first, with the community name for the list. */
  listInClub(clubId: string): Promise<(RecurringEvent & { communityName: string })[]>;
  /** False if the template isn't in this club. */
  setPaused(clubId: string, recurringEventId: string, isPaused: boolean): Promise<boolean>;
  /** Replaces the template's details; dates already published keep theirs. */
  update(template: Omit<RecurringEvent, "isPaused">): Promise<void>;
  /** Deletes the template; its published dates stay as standalone events. False if not in this club. */
  remove(clubId: string, recurringEventId: string): Promise<boolean>;
  /**
   * Creates the published events for these slots; a slot that already has one (even cancelled
   * or rescheduled) is skipped, so concurrent calls never duplicate a date.
   */
  publishOccurrences(template: RecurringEvent, slots: Date[]): Promise<number>;
}

/** HU-34: stores the court cost of one of the club's events; false if it isn't the club's. */
export interface CourtCostWriter {
  set(clubId: string, eventId: string, courtCostCents: number | null): Promise<boolean>;
}

/** Extra incomes and expenses of the club's events; false if the event or entry isn't the club's. */
export interface FinanceEntryWriter {
  add(clubId: string, eventId: string, entry: NewFinanceEntry): Promise<boolean>;
  remove(clubId: string, entryId: string): Promise<boolean>;
}
