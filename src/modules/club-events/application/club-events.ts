import { validateClubEvent, type ClubEventInput } from "../domain/club-event";
import { ClubEventNotFoundError } from "../domain/errors";
import type { ClubEventRepository, PosterImages } from "./ports";

type Poster = { bytes: Uint8Array; contentType: string } | null;

interface Deps {
  clubEvents: ClubEventRepository;
}

interface SaveDeps extends Deps {
  posters: PosterImages;
  now: () => Date;
}

async function requireClubEvent(deps: Deps, clubId: string, clubEventId: string) {
  const event = await deps.clubEvents.find(clubId, clubEventId);
  if (!event) throw new ClubEventNotFoundError(clubEventId);
  return event;
}

/** The organizer publishes a club event (tournament, social…) with an optional poster. */
export function makeCreateClubEvent(deps: SaveDeps) {
  return async (input: {
    clubId: string;
    clubSlug: string;
    event: ClubEventInput;
    poster: Poster;
  }) => {
    // Validated before uploading so a rejected event leaves no orphan file behind.
    const event = validateClubEvent(input.event, deps.now());
    const posterKey = input.poster ? await deps.posters.save(input.clubSlug, input.poster) : null;
    return deps.clubEvents.create(input.clubId, event, posterKey);
  };
}

/** A new poster replaces the current one; without one, the current poster stays. */
export function makeUpdateClubEvent(deps: SaveDeps) {
  return async (input: {
    clubId: string;
    clubSlug: string;
    clubEventId: string;
    event: ClubEventInput;
    poster: Poster;
  }) => {
    const stored = await requireClubEvent(deps, input.clubId, input.clubEventId);
    const startMoved = stored.startsAt.getTime() !== input.event.startsAt.getTime();
    const event = validateClubEvent(input.event, startMoved ? deps.now() : null);
    const posterKey = input.poster
      ? await deps.posters.save(input.clubSlug, input.poster)
      : undefined;
    await deps.clubEvents.update(input.clubEventId, event, posterKey);
  };
}

export function makeDeleteClubEvent(deps: Deps) {
  return async (input: { clubId: string; clubEventId: string }) => {
    await requireClubEvent(deps, input.clubId, input.clubEventId);
    await deps.clubEvents.delete(input.clubEventId);
  };
}
