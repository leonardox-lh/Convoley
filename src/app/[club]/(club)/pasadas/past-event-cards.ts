import { clubLogoPath, getClubProfile } from "@/modules/clubs";
import { listPastClubEvents } from "@/modules/events";
import type { UpcomingEventCardData } from "../../../upcoming-event-card";

/** Events per page; the next page loads as the player scrolls near the end. */
export const PAST_PAGE_SIZE = 12;
const PLAYED_BADGE = { text: "Jugada", className: "bg-muted text-muted-foreground" };

/**
 * One page of the club's played events as cards, newest first. Asks for one extra to know
 * whether another page follows. Null if the club doesn't exist.
 */
export async function loadPastEventCards(
  clubSlug: string,
  offset: number,
): Promise<{ cards: UpcomingEventCardData[]; hasMore: boolean } | null> {
  const [club, fetched] = await Promise.all([
    getClubProfile(clubSlug),
    listPastClubEvents(clubSlug, { limit: PAST_PAGE_SIZE + 1, offset }),
  ]);
  if (!club || !fetched) return null;
  const cards = fetched.slice(0, PAST_PAGE_SIZE).map((event) => ({
    id: event.id,
    href: `/${clubSlug}/convocatoria/${event.id}`,
    title: event.title,
    clubName: club.name,
    clubLogoUrl: club.logoKey ? clubLogoPath(club.logoKey) : null,
    startsAt: event.startsAt,
    endsAt: event.endsAt ?? null,
    remainingSpots: 0,
    badge: PLAYED_BADGE,
    venueName: event.venueName,
    priceCents: event.priceCents,
  }));
  return { cards, hasMore: fetched.length > PAST_PAGE_SIZE };
}
