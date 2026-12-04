import { ChevronRight, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { CalendarDate } from "@/components/calendar-date";
import { formatTimeRangeInLima } from "@/lib/lima-time";
import { venueMapsUrl } from "@/lib/maps";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { EventStatus } from "@/modules/events";
import { SPOTS_BADGE_CLASS } from "../../upcoming-event-card";

type Badge = readonly [text: string, className: string];

const STATUS_BADGES: Partial<Record<EventStatus, Badge>> = {
  full: ["Llena", "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300"],
  closed: ["Cerrada", "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"],
  cancelled: ["Cancelada", "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"],
};
const PAST_BADGE: Badge = [
  "Pasada",
  "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400",
];

/** Free spots while the event is open; otherwise its status. Once played, only a cancellation beats "Pasada". */
export function eventBadge(event: {
  status: EventStatus;
  isPast: boolean;
  remainingSpots: number;
}): Badge {
  if (event.status === "cancelled") return STATUS_BADGES.cancelled!;
  if (event.isPast) return PAST_BADGE;
  return STATUS_BADGES[event.status] ?? [`${event.remainingSpots} cupos`, SPOTS_BADGE_CLASS];
}

/** The public list's event card for the panel: no club logo, since it's the organizer's own club. */
export function AdminEventCard({
  href,
  event,
  badge,
}: {
  href: string;
  event: {
    title: string;
    startsAt: Date;
    endsAt?: Date | null;
    venueName: string;
    mapsUrl?: string | null;
    priceCents: number;
  };
  badge: Badge;
}) {
  return (
    <li className="card-interactive group relative flex min-w-0 gap-3 p-3">
      <CalendarDate date={event.startsAt} small />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-start justify-between gap-2">
          {/* The title's link covers the whole card; the Maps link sits above it. */}
          <Link
            href={href}
            className="truncate font-medium after:absolute after:inset-0 after:rounded-2xl"
          >
            {event.title}
          </Link>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden />
            {formatTimeRangeInLima(event)}
          </span>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", badge[1])}>
            {badge[0]}
          </span>
        </span>
        <span className="flex items-center justify-between gap-2 text-sm">
          <a
            href={venueMapsUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 flex min-w-0 items-center gap-1 text-muted-foreground underline-offset-4 hover:underline"
          >
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{event.venueName}</span>
            <span className="sr-only">(ver en Google Maps)</span>
          </a>
          <span className="shrink-0 font-semibold">{formatSoles(event.priceCents)}</span>
        </span>
      </span>
    </li>
  );
}
