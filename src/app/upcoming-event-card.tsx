import { MapPin } from "lucide-react";
import Link from "next/link";
import { ClubLogo } from "@/components/club-logo";
import { formatTimeRangeInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";

/** What one upcoming-event card needs; plain data so the browser can render more pages too. */
export interface UpcomingEventCardData {
  id: string;
  href: string;
  title: string;
  clubName: string;
  clubLogoUrl: string | null;
  startsAt: Date;
  endsAt: Date | null;
  remainingSpots: number;
  venueName: string;
  priceCents: number;
  /** Replaces the free-spots badge; past events say Jugada. */
  badge?: { text: string; className: string };
}

export const EVENT_LIST_CLASS = "grid grid-cols-1 gap-3 md:grid-cols-2";

const LIMA = "America/Lima";
const limaDay = new Intl.DateTimeFormat("es-PE", { timeZone: LIMA, day: "2-digit" });
const limaMonth = new Intl.DateTimeFormat("es-PE", { timeZone: LIMA, month: "short" });

const limaWeekday = new Intl.DateTimeFormat("es-PE", { timeZone: LIMA, weekday: "long" });

const FULL_BADGE_CLASS = "bg-muted text-muted-foreground";
export const SPOTS_BADGE_CLASS = "bg-emerald-50 text-emerald-700";

/** The day over the month, in a small tile. */
function EventDateBlock({ startsAt }: { startsAt: Date }) {
  return (
    <span className="flex w-full flex-col items-center rounded-lg bg-secondary py-1 text-secondary-foreground">
      <span className="text-base leading-none font-semibold">{limaDay.format(startsAt)}</span>
      <span className="text-xs font-medium uppercase">
        {limaMonth.format(startsAt).replace(".", "")}
      </span>
    </span>
  );
}

export function UpcomingEventCard({ event }: { event: UpcomingEventCardData }) {
  const isFull = event.remainingSpots === 0;
  const badge = event.badge ?? {
    text: isFull ? "Llena" : `${event.remainingSpots} cupos`,
    className: isFull ? FULL_BADGE_CLASS : SPOTS_BADGE_CLASS,
  };
  return (
    <li className="min-w-0">
      <Link href={event.href} className="card-interactive flex gap-3 p-3">
        <span className="flex w-12 shrink-0 flex-col items-center gap-1.5">
          <ClubLogo
            name={event.clubName}
            src={event.clubLogoUrl}
            className="size-12 rounded-full bg-primary text-lg shadow-sm ring-0"
          />
          <EventDateBlock startsAt={event.startsAt} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-start justify-between gap-2">
            <span className="truncate font-medium">{event.title}</span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${badge.className}`}
            >
              {badge.text}
            </span>
          </span>
          <span className="truncate text-sm font-medium text-primary">{event.clubName}</span>
          <span className="text-sm text-muted-foreground first-letter:uppercase">
            {limaWeekday.format(event.startsAt)} · {formatTimeRangeInLima(event)}
          </span>
          <span className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{event.venueName}</span>
            </span>
            <span className="shrink-0 font-semibold">{formatSoles(event.priceCents)}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}
