import {
  ClubEventEndsBeforeStartError,
  ClubEventInPastError,
  InvalidClubEventError,
} from "./errors";

export const CLUB_EVENT_KINDS = ["tournament", "championship", "social", "other"] as const;
export type ClubEventKind = (typeof CLUB_EVENT_KINDS)[number];

export const CLUB_EVENT_TITLE_MAX_LENGTH = 80;
export const CLUB_EVENT_VENUE_MAX_LENGTH = 120;
export const CLUB_EVENT_DESCRIPTION_MAX_LENGTH = 1000;

export interface ClubEventInput {
  title: string;
  kind: ClubEventKind;
  startsAt: Date;
  endsAt: Date;
  venueName: string;
  description: string | null;
}

/**
 * The club event with its texts trimmed. `now` is given when the start must be in the future:
 * always on create, and on edit only when the start moves (so a running event can still be fixed).
 */
export function validateClubEvent(input: ClubEventInput, now: Date | null): ClubEventInput {
  const title = input.title.trim();
  if (!title || title.length > CLUB_EVENT_TITLE_MAX_LENGTH)
    throw new InvalidClubEventError("title");
  if (!CLUB_EVENT_KINDS.includes(input.kind)) throw new InvalidClubEventError("kind");
  const venueName = input.venueName.trim();
  if (!venueName || venueName.length > CLUB_EVENT_VENUE_MAX_LENGTH) {
    throw new InvalidClubEventError("venue");
  }
  const description = input.description?.trim() || null;
  if (description && description.length > CLUB_EVENT_DESCRIPTION_MAX_LENGTH) {
    throw new InvalidClubEventError("description");
  }
  if (input.endsAt <= input.startsAt) throw new ClubEventEndsBeforeStartError();
  if (now && input.startsAt <= now) throw new ClubEventInPastError();
  return { ...input, title, venueName, description };
}
