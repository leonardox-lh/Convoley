import { CalendarDays, CalendarHeart, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { formatDayInLima, formatTimeRangeInLima } from "@/lib/lima-time";
import { venueMapsUrl } from "@/lib/maps";
import { isClubPro } from "@/modules/billing";
import { listUpcomingClubEvents } from "@/modules/club-events";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { clubEventKindLabel } from "../../../club-event-kind";
import { EmptyTab } from "../empty-tab";

type Props = PageProps<"/[club]/eventos">;

export const metadata: Metadata = { title: "Eventos · Convoley" };

/** The club's upcoming events (tournaments, socials…); a Pro feature, like the store. */
export default function PublicClubEventsPage({ params }: Props) {
  return (
    <main className="flex flex-col gap-4 p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <ClubEventsContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClubEventsContent({ params }: Pick<Props, "params">) {
  const slug = (await params).club;
  const club = await findClubBySlug(slug);
  if (!club || !(await isClubPro(club.id))) notFound();
  const events = await listUpcomingClubEvents(club.id);
  // The tab only shows while there are events; a stale link lands here after the last one ends.
  if (events.length === 0) {
    return <EmptyTab icon={CalendarHeart}>Este club no tiene eventos próximos.</EmptyTab>;
  }

  return (
    <>
      <h1 className="sr-only">Eventos</h1>
      <ul className="grid gap-3">
        {events.map((event) => (
          <li key={event.id} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            {event.posterKey && (
              // eslint-disable-next-line @next/next/no-img-element -- served by our own route
              <img
                src={clubLogoPath(event.posterKey)}
                alt={`Afiche de ${event.title}`}
                className="w-full object-cover"
              />
            )}
            <div className="flex flex-col gap-1.5 p-4">
              <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                {clubEventKindLabel(event)}
              </span>
              <h2 className="text-base font-semibold">{event.title}</h2>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="first-letter:uppercase">{formatDayInLima(event.startsAt)}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0 text-primary" aria-hidden />
                {formatTimeRangeInLima(event)}
              </p>
              {event.venueName && (
                <a
                  href={venueMapsUrl({ venueName: event.venueName, mapsUrl: event.mapsUrl })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-primary underline-offset-2 hover:underline"
                >
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {event.venueName}
                </a>
              )}
              {event.description && (
                <p className="pt-1 text-sm whitespace-pre-line">{event.description}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
