import { db } from "@/lib/db";
import {
  makeCreateClubEvent,
  makeDeleteClubEvent,
  makeSetClubEventPoster,
  makeUpdateClubEvent,
} from "./application/club-events";
import { posterImagesAdapter } from "./infrastructure/clubs-adapter";
import {
  listAllClubEvents,
  listUpcomingClubEvents as listUpcoming,
  prismaClubEventRepository,
} from "./infrastructure/prisma-club-event-repository";

const clubEvents = prismaClubEventRepository(db);
const saveDeps = { clubEvents, posters: posterImagesAdapter, now: () => new Date() };

export const createClubEvent = makeCreateClubEvent(saveDeps);
export const updateClubEvent = makeUpdateClubEvent(saveDeps);
export const setClubEventPoster = makeSetClubEventPoster(saveDeps);
export const deleteClubEvent = makeDeleteClubEvent({ clubEvents });
export const findClubEvent = (clubId: string, clubEventId: string) =>
  clubEvents.find(clubId, clubEventId);
export const listClubEvents = (clubId: string) => listAllClubEvents(db, clubId);
export const listUpcomingClubEvents = (clubId: string) => listUpcoming(db, clubId, new Date());
export type { StoredClubEvent as ClubEvent } from "./application/ports";
export {
  CLUB_EVENT_CUSTOM_KIND_MAX_LENGTH,
  CLUB_EVENT_DESCRIPTION_MAX_LENGTH,
  CLUB_EVENT_KINDS,
  CLUB_EVENT_MAPS_URL_MAX_LENGTH,
  CLUB_EVENT_TITLE_MAX_LENGTH,
  CLUB_EVENT_VENUE_MAX_LENGTH,
  type ClubEventKind,
} from "./domain/club-event";
export {
  ClubEventEndsBeforeStartError,
  ClubEventInPastError,
  ClubEventNotFoundError,
  InvalidClubEventError,
  type InvalidClubEventReason,
} from "./domain/errors";
