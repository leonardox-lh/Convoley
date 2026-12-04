import type { ClubEventInput } from "../domain/club-event";

export interface StoredClubEvent extends ClubEventInput {
  id: string;
  clubId: string;
  posterKey: string | null;
}

export interface ClubEventRepository {
  create(clubId: string, event: ClubEventInput, posterKey: string | null): Promise<{ id: string }>;
  find(clubId: string, clubEventId: string): Promise<StoredClubEvent | null>;
  update(clubEventId: string, event: ClubEventInput): Promise<void>;
  /** Null takes the poster away. */
  setPoster(clubEventId: string, posterKey: string | null): Promise<void>;
  delete(clubEventId: string): Promise<void>;
}

/** Public posters, stored like the club's logo (owned by `clubs`). */
export interface PosterImages {
  save(clubSlug: string, image: { bytes: Uint8Array; contentType: string }): Promise<string>;
}
