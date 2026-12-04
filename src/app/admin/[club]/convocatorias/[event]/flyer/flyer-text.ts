import { formatTimeInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";

/** "¡Quedan 6 cupos!", or the waitlist call when it's full. */
export function spotsText(free: number) {
  if (free === 0) return "Lista llena · únete a la espera";
  return free === 1 ? "¡Queda 1 cupo!" : `¡Quedan ${free} cupos!`;
}

/** "7:00 p. m. – 8:00 p. m.", or just the start when there's no end time. */
export function timeText(event: { startsAt: Date; endsAt?: Date | null }) {
  return event.endsAt
    ? `${formatTimeInLima(event.startsAt)} – ${formatTimeInLima(event.endsAt)}`
    : formatTimeInLima(event.startsAt);
}

export function priceText(priceCents: number) {
  return priceCents === 0 ? "Gratis" : formatSoles(priceCents);
}
