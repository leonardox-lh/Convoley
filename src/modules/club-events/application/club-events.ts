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

/** The poster is changed on its own (setClubEventPoster), so editing keeps it. */
export function makeUpdateClubEvent(deps: SaveDeps) {
  return async (input: { clubId: string; clubEventId: string; event: ClubEventInput }) => {
    const stored = await requireClubEvent(deps, input.clubId, input.clubEventId);
    const startMoved = stored.startsAt.getTime() !== input.event.startsAt.getTime();
    const event = validateClubEvent(input.event, startMoved ? deps.now() : null);
    await deps.clubEvents.update(input.clubEventId, event);
  };
}

/** Uploads a new poster in place of the current one, or takes it away when `poster` is null. */
export function makeSetClubEventPoster(deps: Deps & { posters: PosterImages }) {
  return async (input: {
    clubId: string;
    clubSlug: string;
    clubEventId: string;
    poster: Poster;
  }) => {
    await requireClubEvent(deps, input.clubId, input.clubEventId);
    const posterKey = input.poster ? await deps.posters.save(input.clubSlug, input.poster) : null;
    await deps.clubEvents.setPoster(input.clubEventId, posterKey);
  };
}

export function makeDeleteClubEvent(deps: Deps) {
  return async (input: { clubId: string; clubEventId: string }) => {
    await requireClubEvent(deps, input.clubId, input.clubEventId);
    await deps.clubEvents.delete(input.clubEventId);
  };
}
