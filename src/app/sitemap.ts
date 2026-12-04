import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";
import { listAllClubs } from "@/modules/clubs";
import { listUnlistedOrSuspendedClubIds } from "./hidden-club";
import { loadUpcomingEventCards } from "./convocatorias/upcoming-event-cards";

// Open events change every week; Google only needs the ones still taking sign-ups.
const SITEMAP_EVENTS_LIMIT = 500;

/** The public pages Google should know about: home, every visible club and its upcoming events. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await appUrl();
  const [allClubs, hidden, { cards }] = await Promise.all([
    listAllClubs(),
    listUnlistedOrSuspendedClubIds(),
    loadUpcomingEventCards(SITEMAP_EVENTS_LIMIT),
  ]);
  const clubs = allClubs.filter((club) => !hidden.includes(club.id));
  return [
    { url: origin, changeFrequency: "daily", priority: 1 },
    { url: `${origin}/clubes`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/convocatorias`, changeFrequency: "daily", priority: 0.8 },
    ...clubs.map((club) => ({
      url: `${origin}/${club.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...cards.map((card) => ({
      url: `${origin}${card.href}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
