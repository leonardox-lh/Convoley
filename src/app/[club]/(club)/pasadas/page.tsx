import { History } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { clubLogoPath, getClubProfile } from "@/modules/clubs";
import { listClubEvents } from "@/modules/events";
import { EVENT_LIST_CLASS, UpcomingEventCard } from "../../../upcoming-event-card";
import { EmptyTab } from "../empty-tab";

type Params = PageProps<"/[club]/pasadas">["params"];

// shortcut: only the latest ones, no paging; add "Ver más" if a club needs older dates.
const MAX_PAST_EVENTS = 60;
const PHOTO_BADGE = { text: "Con foto", className: "bg-emerald-50 text-emerald-700" };
const PLAYED_BADGE = { text: "Jugada", className: "bg-muted text-muted-foreground" };

export const metadata: Metadata = { title: "Convocatorias pasadas · Convoley" };

/** convoley.pe/<club>/pasadas: the dates already played, newest first, each with its photo. */
export default function PastEventsPage({ params }: PageProps<"/[club]/pasadas">) {
  return (
    <main className="p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <PastEvents params={params} />
      </Suspense>
    </main>
  );
}

async function PastEvents({ params }: { params: Params }) {
  const slug = (await params).club;
  const [club, events] = await Promise.all([getClubProfile(slug), listClubEvents(slug)]);
  if (!club || !events) notFound();
  const past = events
    .filter((event) => event.isPast && event.status !== "cancelled")
    .slice(0, MAX_PAST_EVENTS);

  return (
    <section aria-labelledby="past-heading" className="flex flex-col gap-3">
      <h2 id="past-heading" className="text-lg font-semibold">
        Convocatorias pasadas
      </h2>
      {past.length === 0 ? (
        <EmptyTab icon={History}>Este club todavía no tiene convocatorias jugadas.</EmptyTab>
      ) : (
        <ul className={EVENT_LIST_CLASS}>
          {past.map((event) => (
            <UpcomingEventCard
              key={event.id}
              event={{
                ...event,
                endsAt: event.endsAt ?? null,
                remainingSpots: 0,
                badge: event.groupPhotoKey ? PHOTO_BADGE : PLAYED_BADGE,
                href: `/${slug}/convocatoria/${event.id}`,
                clubName: club.name,
                clubLogoUrl: club.logoKey ? clubLogoPath(club.logoKey) : null,
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
