import { CalendarDays, Clock, MapPin, Pencil } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ClubLogo } from "@/components/club-logo";
import { heroBackground } from "@/components/page-heading";
import { PhotoViewer } from "@/components/photo-viewer";
import { VolleyballIcon } from "@/components/volleyball";
import { cn } from "@/lib/utils";
import { HERO_TILE_CLASS } from "./admin/[club]/panel-hero";
import { formatTimeInLima, limaDateParts } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import type { EventCategory } from "@/modules/events";
import { EVENT_CATEGORY_LABELS, EventCategoryIcon } from "./event-category";

/** Icon over a short label, no box: the hero's small actions (copy link, edit). */
export const STACKED_ACTION_CLASS =
  "flex h-auto shrink-0 flex-col items-center gap-0.5 border-0 p-0 text-[11px] leading-tight font-medium text-primary hover:bg-transparent [&>span]:w-min [&>span]:text-center";

const venuePin = (
  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
    <MapPin className="size-5" aria-hidden />
  </span>
);

export interface EventHeroData {
  clubName: string;
  /** Public logo URL, or null for the initial. */
  logoSrc: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  title: string;
  communityName: string;
  category: EventCategory;
  startsAt: Date;
  endsAt?: Date | null;
  venueName: string;
  mapsUrl: string | null;
  /** Photo of the court, from the club's saved places; tap to enlarge. */
  venuePhotoUrl?: string | null;
  priceCents: number;
  capacity: number;
  /** Seats taken; drives the bar. */
  taken: number;
}

/**
 * The event's hero (club, title, chips) and the details card under it (date, place, price,
 * seats), shared by the public page and the organizer's view so both look the same.
 */
export function EventHero(props: {
  event: EventHeroData;
  /** Where the club line goes; plain text when absent. */
  clubHref?: string;
  /** The tile under the title, e.g. "Convocatoria" on the public page. */
  clubSuffix?: string;
  /** E.g. the "Link convocatoria" button: under the title on the card, right of the date on the hero. */
  action?: ReactNode;
  /** The seats badge or text on the right of the price. */
  seats: ReactNode;
  showSeatsBar: boolean;
  /** Organizer's view: a pencil to edit the event, at the right of its date and time. */
  editHref?: string;
  /**
   * "card": no colored hero (the club panel's header sits above); the title, chips and action
   * open the details card instead.
   */
  variant?: "hero" | "card";
}) {
  const { event } = props;
  const date = limaDateParts(event.startsAt);
  const time = event.endsAt
    ? `${formatTimeInLima(event.startsAt)} – ${formatTimeInLima(event.endsAt)}`
    : formatTimeInLima(event.startsAt);

  const logo = (
    <ClubLogo
      name={event.clubName}
      src={event.logoSrc}
      className="size-20 shrink-0 ring-4 ring-white/30"
    />
  );

  const isCard = props.variant === "card";
  // Level and category: one row under the time, wrapping when a long community name needs room.
  const chips = (
    <span className="mt-1 flex flex-wrap gap-x-1.5 gap-y-1 text-xs font-medium whitespace-nowrap text-primary">
      <span className="rounded-full bg-primary/10 px-2.5 py-0.5">{event.communityName}</span>
      <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5">
        <EventCategoryIcon category={event.category} />
        {EVENT_CATEGORY_LABELS[event.category]}
      </span>
    </span>
  );

  return (
    <>
      {!isCard && (
        /* data-club-hero: on phones the color runs up under the see-through top bar (globals.css). */
        <header
          data-club-hero
          className="relative -mx-4 overflow-hidden rounded-b-[2rem] px-5 pt-6 pb-14 text-white max-sm:pt-17"
          style={heroBackground(event.primaryColor)}
        >
          <VolleyballIcon className="pointer-events-none absolute -top-10 -right-12 size-48 opacity-15" />
          <div className="relative flex items-start gap-4">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <h1 className="line-clamp-2 text-2xl leading-tight font-extrabold tracking-tight first-letter:uppercase">
                {event.title}
              </h1>
              {props.clubSuffix && (
                <span className={cn(HERO_TILE_CLASS, "w-full items-center gap-2")}>
                  <CalendarDays className="size-5 shrink-0" aria-hidden />
                  <span className="text-sm font-bold">{props.clubSuffix}</span>
                </span>
              )}
            </div>
            {props.clubHref ? (
              <Link href={props.clubHref} aria-label={`Ver ${event.clubName}`} className="shrink-0">
                {logo}
              </Link>
            ) : (
              logo
            )}
          </div>
        </header>
      )}

      <section
        aria-label="Detalles de la convocatoria"
        className={cn(
          "relative flex flex-col gap-4 rounded-3xl border bg-card p-4 shadow-lg shadow-black/5",
          !isCard && "-mt-12",
        )}
      >
        {isCard && (
          <div className="flex items-center gap-3 border-b pb-4">
            <h2 className="min-w-0 flex-1 text-2xl leading-tight font-extrabold tracking-tight text-balance first-letter:uppercase">
              {event.title}
            </h2>
            {props.action}
          </div>
        )}
        <div className="flex items-center gap-3">
          {/* Stretches to the time and chips when they wrap, so both columns stay level. */}
          <div className="flex w-16 shrink-0 flex-col items-center justify-between self-stretch overflow-hidden rounded-2xl border text-center">
            <span className="w-full bg-primary py-0.5 text-[11px] font-semibold tracking-wide text-primary-foreground uppercase">
              {date.month}
            </span>
            <span className="pt-1.5 text-2xl leading-none font-extrabold">{date.day}</span>
            <span className="pb-1 text-[11px] font-medium text-muted-foreground capitalize">
              {date.weekday}
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap">
              <Clock className="size-4 text-muted-foreground" aria-hidden />
              {time}
            </span>
            {chips}
          </div>
          {/* On the public hero the action sits right of the date, where there is room. */}
          {!isCard && props.action}
          {props.editHref && (
            <Link href={props.editHref} className={STACKED_ACTION_CLASS}>
              <Pencil className="size-4" aria-hidden />
              <span>Editar</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {event.mapsUrl ? (
            // The pin and its label open the map, leaving the row's width to the venue's name.
            <a
              href={event.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 flex-col items-center gap-1 text-[11px] leading-tight font-medium text-primary"
            >
              {venuePin}
              <span className="w-min text-center">Ver</span>
            </a>
          ) : (
            venuePin
          )}
          <span className="min-w-0 flex-1 font-medium first-letter:uppercase">
            {event.venueName}
          </span>
          {event.venuePhotoUrl && (
            <div className="w-16 shrink-0">
              <PhotoViewer
                src={event.venuePhotoUrl}
                alt={`Foto de ${event.venueName}`}
                className="aspect-square w-16 rounded-lg object-cover"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t pt-4">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Precio</span>
            <span className="text-2xl font-extrabold tracking-tight">
              {event.priceCents === 0 ? "Gratis" : formatSoles(event.priceCents)}
            </span>
          </div>
          <div className="flex flex-col items-end text-right">
            <span className="text-xs text-muted-foreground">Cupos</span>
            {props.seats}
          </div>
        </div>
        {props.showSeatsBar && (
          <div
            role="progressbar"
            aria-label="Cupos ocupados"
            aria-valuemin={0}
            aria-valuemax={event.capacity}
            aria-valuenow={event.taken}
            className="-mt-1 h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${Math.min(100, (event.taken / Math.max(event.capacity, 1)) * 100)}%`,
              }}
            />
          </div>
        )}
      </section>
    </>
  );
}
