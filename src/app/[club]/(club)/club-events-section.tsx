import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatDayInLima, formatTimeRangeInLima } from "@/lib/lima-time";
import { venueMapsUrl } from "@/lib/maps";
import { isClubPro } from "@/modules/billing";
import { listUpcomingClubEvents } from "@/modules/club-events";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { clubEventKindLabel } from "../../club-event-kind";

/** The club's upcoming events (tournaments, socials…); nothing when there are none or it isn't Pro. */
export async function ClubEventsSection({ slug }: { slug: string }) {
  const club = await findClubBySlug(slug);
  if (!club) return null;
  const clubId = club.id;
  if (!(await isClubPro(clubId))) return null;
  const events = await listUpcomingClubEvents(clubId);
  if (events.length === 0) return null;

  return (
    <section aria-labelledby="club-events-heading" className="flex flex-col gap-3">
      <h2 id="club-events-heading" className="text-lg font-semibold">
        Eventos
      </h2>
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
              <h3 className="text-base font-semibold">{event.title}</h3>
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
    </section>
  );
}
