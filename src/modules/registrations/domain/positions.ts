import { PositionFullError, PositionRequiredError } from "./errors";
import type { PlayerPosition } from "./registration";

/** Spots per position in the whole event, when the organizer asks for a team line-up. */
export type PositionSlots = Partial<Record<PlayerPosition, number>>;
/** Seat-holding players per position. */
export type PositionCounts = Partial<Record<PlayerPosition, number>>;

export interface PositionAvailability {
  position: PlayerPosition;
  slots: number;
  free: number;
}

/** Every position of the line-up with its free spots (never below zero), in line-up order. */
export function positionAvailability(
  slots: PositionSlots,
  taken: PositionCounts,
): PositionAvailability[] {
  return (Object.entries(slots) as [PlayerPosition, number][]).map(([position, count]) => ({
    position,
    slots: count,
    free: Math.max(0, count - (taken[position] ?? 0)),
  }));
}

/**
 * A seat needs a free spot in its position; the waitlist only needs a position of the line-up,
 * and waits for a spot of that position to free up.
 */
export function assertPositionAllowed(input: {
  eventId: string;
  slots: PositionSlots;
  taken: PositionCounts;
  position: PlayerPosition | null | undefined;
  takesSeat: boolean;
}): void {
  const { position } = input;
  if (!position || !input.slots[position]) throw new PositionRequiredError(input.eventId);
  if (!input.takesSeat) return;
  if ((input.taken[position] ?? 0) >= input.slots[position]) {
    throw new PositionFullError(input.eventId, position);
  }
}

/**
 * Who leaves the waitlist for `seats` freed seats, by arrival. With a line-up, someone moves up
 * only if their position has a free spot, so a freed setter spot goes to the first setter waiting.
 */
export function pickPromotions(input: {
  waiting: { id: string; position: PlayerPosition | null }[];
  seats: number;
  slots: PositionSlots | null;
  taken: PositionCounts;
}): string[] {
  const { slots, seats } = input;
  if (seats <= 0) return [];
  if (!slots) return input.waiting.slice(0, seats).map((row) => row.id);
  const free = new Map(positionAvailability(slots, input.taken).map((p) => [p.position, p.free]));
  const picked: string[] = [];
  for (const row of input.waiting) {
    if (picked.length >= seats) break;
    const left = row.position ? (free.get(row.position) ?? 0) : 0;
    if (left <= 0) continue;
    free.set(row.position!, left - 1);
    picked.push(row.id);
  }
  return picked;
}
