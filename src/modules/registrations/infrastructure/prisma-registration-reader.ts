import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { pickPromotions, type PositionCounts, type PositionSlots } from "../domain/positions";
import { SEAT_HOLDING_STATUSES } from "../domain/registration";
import type {
  CheckIns,
  PlayerRegistrations,
  RegistrationListReader,
  TeamAssignments,
} from "../application/ports";

type Client = Prisma.TransactionClient;

/** Holding a seat; an expired reservation (HU-21) doesn't, even before a write releases it. */
const holdingSeat = (): Prisma.RegistrationWhereInput => ({
  status: { in: [...SEAT_HOLDING_STATUSES] },
  OR: [{ reservedUntil: null }, { reservedUntil: { gt: new Date() } }],
});

/** Confirmed registrations (the ones holding a spot) of an event. */
export async function countConfirmedRegistrations(eventId: string, tx: Client = db) {
  return tx.registration.count({ where: { eventId, ...holdingSeat() } });
}

/** Confirmed registrations of many events in a single query, keyed by event id. */
export async function countConfirmedRegistrationsByEvent(eventIds: string[]) {
  const groups = await db.registration.groupBy({
    by: ["eventId"],
    where: { eventId: { in: eventIds }, ...holdingSeat() },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.eventId, group._count._all]));
}

/** Seat-holding registrations of many events, for the registrants report. */
export function listEventRegistrants(eventIds: string[]) {
  return db.registration.findMany({
    where: { eventId: { in: eventIds }, ...holdingSeat() },
    select: { userId: true, firstName: true, lastName: true, phone: true },
  });
}

export async function listEventRegistrationIds(eventId: string, tx: Client = db) {
  const rows = await tx.registration.findMany({ where: { eventId }, select: { id: true } });
  return rows.map((row) => row.id);
}

export const prismaRegistrationListReader: RegistrationListReader = {
  listByEvent: (eventId) =>
    db.registration.findMany({
      where: { eventId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        position: true,
        level: true,
        gender: true,
        teamNumber: true,
        status: true,
        checkedInAt: true,
        createdAt: true,
      },
    }),
};

export const prismaCheckIns: CheckIns = {
  async set(eventId, registrationId, checkedInAt) {
    const { count } = await db.registration.updateMany({
      where: { id: registrationId, eventId, status: { in: [...SEAT_HOLDING_STATUSES] } },
      data: { checkedInAt },
    });
    return count > 0;
  },
};

export const prismaTeamAssignments: TeamAssignments = {
  replaceAll: (eventId, teams) =>
    db.$transaction(async (tx) => {
      await tx.registration.updateMany({ where: { eventId }, data: { teamNumber: null } });
      // One UPDATE per team, not per player.
      const byTeam = new Map<number, string[]>();
      for (const [id, team] of teams) byTeam.set(team, [...(byTeam.get(team) ?? []), id]);
      for (const [teamNumber, ids] of byTeam) {
        await tx.registration.updateMany({
          where: { eventId, id: { in: ids } },
          data: { teamNumber },
        });
      }
    }),

  async setTeam(eventId, registrationId, teamNumber) {
    const { count } = await db.registration.updateMany({
      where: { id: registrationId, eventId },
      data: { teamNumber },
    });
    return count > 0;
  },
};

export const prismaPlayerRegistrations: PlayerRegistrations = {
  async listByUser(userId) {
    const rows = await db.registration.findMany({
      where: { userId },
      select: { id: true, eventId: true, status: true, createdAt: true, checkedInAt: true },
    });
    return Promise.all(
      rows.map(async (row) => ({ ...row, waitlistPosition: await waitlistPosition(row.id) })),
    );
  },
  async linkGuestsToUser(phone, userId) {
    const { count } = await db.registration.updateMany({
      where: { phone, userId: null },
      data: { userId },
    });
    return count;
  },
};

/** Seat-holding registrations of the event per position; players without one are left out. */
export async function countConfirmedByPosition(
  eventId: string,
  tx: Client = db,
): Promise<PositionCounts> {
  const groups = await tx.registration.groupBy({
    by: ["position"],
    where: { eventId, ...holdingSeat(), position: { not: null } },
    _count: { _all: true },
  });
  return Object.fromEntries(groups.map((group) => [group.position, group._count._all]));
}

/** Up to `seats` waitlisted registrations, by arrival, move to pending payment (pickPromotions). */
export async function promoteWaitlisted(
  eventId: string,
  seats: number,
  tx: Client = db,
  slots: PositionSlots | null = null,
) {
  if (seats <= 0) return 0;
  const waiting = await tx.registration.findMany({
    where: { eventId, status: "waitlisted" },
    orderBy: { createdAt: "asc" },
    // Without a line-up only the first ones can move up; with one, anyone might.
    take: slots ? undefined : seats,
    select: { id: true, position: true },
  });
  const taken = slots ? await countConfirmedByPosition(eventId, tx) : {};
  const ids = pickPromotions({ waiting, seats, slots, taken });
  if (ids.length === 0) return 0;
  const { count } = await tx.registration.updateMany({
    where: { id: { in: ids }, status: "waitlisted" },
    data: { status: "pending_payment" },
  });
  return count;
}

/** 1-based place in the waitlist by arrival; null when the registration isn't waiting. */
export async function waitlistPosition(registrationId: string, tx: Client = db) {
  const registration = await tx.registration.findUnique({
    where: { id: registrationId },
    select: { eventId: true, status: true, createdAt: true },
  });
  if (registration?.status !== "waitlisted") return null;
  const ahead = await tx.registration.count({
    where: {
      eventId: registration.eventId,
      status: "waitlisted",
      createdAt: { lt: registration.createdAt },
    },
  });
  return ahead + 1;
}

/** One registration as its owner sees it from their private link (HU-14). */
export async function findRegistrationOverview(registrationId: string) {
  const registration = await db.registration.findUnique({
    where: { id: registrationId },
    select: {
      id: true,
      eventId: true,
      firstName: true,
      lastName: true,
      status: true,
      reservedUntil: true,
      phone: true,
      userId: true,
    },
  });
  if (!registration) return null;
  return { ...registration, waitlistPosition: await waitlistPosition(registration.id) };
}

/** HU-34: which event each registration belongs to, for the finance panel. */
export function listRegistrationEventIds(eventIds: string[]) {
  return db.registration.findMany({
    where: { eventId: { in: eventIds } },
    select: { id: true, eventId: true },
  });
}

/** Position and level the player gave last time, to prefill their next sign-up. */
export async function findLastPlayerChoices(userId: string) {
  return db.registration.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { position: true, level: true, gender: true },
  });
}
