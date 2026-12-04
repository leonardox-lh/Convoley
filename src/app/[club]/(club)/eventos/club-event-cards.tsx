"use client";

import { CalendarDays, Clock, MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";

/** A club event as the public tab shows it, already formatted on the server. */
export interface ClubEventCard {
  id: string;
  title: string;
  kindLabel: string;
  day: string;
  timeRange: string;
  venueName: string | null;
  venueUrl: string | null;
  posterUrl: string | null;
  /** "987 654 321". */
  phone: string | null;
  whatsappUrl: string | null;
  description: string | null;
}

const ROW_CLASS = "flex items-center gap-2 text-sm text-muted-foreground";

/** The card leaves the description out (it can be long); tapping it opens everything in a modal. */
export function ClubEventCards({ events }: { events: ClubEventCard[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = events.find((event) => event.id === openId);
  return (
    <>
      <ul className="grid gap-3">
        {events.map((event) => (
          <li key={event.id}>
            <button
              type="button"
              onClick={() => setOpenId(event.id)}
              className="card-interactive w-full overflow-hidden text-left"
            >
              <Poster event={event} />
              <div className="flex flex-col gap-1.5 p-4">
                <Summary event={event} />
                {event.venueName && (
                  <p className={ROW_CLASS}>
                    <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                    {event.venueName}
                  </p>
                )}
                {event.phone && (
                  <p className={ROW_CLASS}>
                    <MessageCircle className="size-4 shrink-0 text-primary" aria-hidden />
                    {event.phone}
                  </p>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <Modal
          title={open.title}
          onClose={() => setOpenId(null)}
          className="max-h-[90svh] max-w-md overflow-y-auto"
        >
          <Poster event={open} rounded />
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            {open.kindLabel}
          </span>
          <Schedule event={open} />
          {open.venueName && open.venueUrl && (
            <a
              href={open.venueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary underline-offset-2 hover:underline"
            >
              <MapPin className="size-4 shrink-0" aria-hidden />
              {open.venueName}
            </a>
          )}
          {open.phone && open.whatsappUrl && (
            <a
              href={open.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary underline-offset-2 hover:underline"
            >
              <MessageCircle className="size-4 shrink-0" aria-hidden />
              {open.phone}
            </a>
          )}
          {open.description && (
            <p className="pt-1 text-sm whitespace-pre-line">{open.description}</p>
          )}
        </Modal>
      )}
    </>
  );
}

function Poster({ event, rounded = false }: { event: ClubEventCard; rounded?: boolean }) {
  if (!event.posterUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served by our own route
    <img
      src={event.posterUrl}
      alt={`Afiche de ${event.title}`}
      className={rounded ? "w-full rounded-2xl object-cover" : "w-full object-cover"}
    />
  );
}

function Summary({ event }: { event: ClubEventCard }) {
  return (
    <>
      <span className="text-xs font-semibold tracking-wide text-primary uppercase">
        {event.kindLabel}
      </span>
      <h2 className="text-base font-semibold">{event.title}</h2>
      <Schedule event={event} />
    </>
  );
}

/** Day and date on one row, start to end time on the next. */
function Schedule({ event }: { event: ClubEventCard }) {
  return (
    <>
      <p className={ROW_CLASS}>
        <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="first-letter:uppercase">{event.day}</span>
      </p>
      <p className={ROW_CLASS}>
        <Clock className="size-4 shrink-0 text-primary" aria-hidden />
        {event.timeRange}
      </p>
    </>
  );
}
