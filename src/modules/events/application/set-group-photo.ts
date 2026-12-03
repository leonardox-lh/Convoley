import { EventNotFoundError, EventNotStartedError } from "../domain/errors";
import type { ClubReader, EventRepository, GroupPhotos } from "./ports";
import { requireClub } from "./require-club";

/** HU-49: the photo of everyone who came; a new one replaces the last. */
export function makeSetGroupPhoto(deps: {
  clubs: ClubReader;
  events: EventRepository;
  photos: GroupPhotos;
  now: () => Date;
}) {
  return async function setGroupPhoto(input: {
    clubSlug: string;
    eventId: string;
    image: { bytes: Uint8Array; contentType: string };
  }) {
    const club = await requireClub(deps.clubs, input.clubSlug);
    const event = await deps.events.findInClub(club.id, input.eventId);
    if (!event || event.status === "draft" || event.status === "cancelled") {
      throw new EventNotFoundError(input.eventId);
    }
    // Taken at the court, so it may come before the scheduled end, never before the start.
    if (deps.now() < event.startsAt) throw new EventNotStartedError(event.startsAt);
    // shortcut: the replaced photo stays in the bucket, like the champion photo; delete it if storage grows.
    const key = await deps.photos.save(input.clubSlug, input.image);
    await deps.events.setGroupPhotoKey(event.id, key);
  };
}
