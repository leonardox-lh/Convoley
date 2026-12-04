import type { PrismaClient } from "@/generated/prisma/client";
import type { ClubEventRepository, StoredClubEvent } from "../application/ports";

const CLUB_EVENT_FIELDS = {
  id: true,
  clubId: true,
  title: true,
  kind: true,
  customKind: true,
  startsAt: true,
  endsAt: true,
  venueName: true,
  mapsUrl: true,
  contactPhone: true,
  description: true,
  posterKey: true,
} as const;

export function prismaClubEventRepository(db: PrismaClient): ClubEventRepository {
  return {
    create: (clubId, event, posterKey) =>
      db.clubEvent.create({ data: { clubId, ...event, posterKey }, select: { id: true } }),

    find: (clubId, id) =>
      db.clubEvent.findFirst({ where: { id, clubId }, select: CLUB_EVENT_FIELDS }),

    async update(id, event) {
      await db.clubEvent.update({ where: { id }, data: event });
    },

    async setPoster(id, posterKey) {
      await db.clubEvent.update({ where: { id }, data: { posterKey } });
    },

    async delete(id) {
      await db.clubEvent.delete({ where: { id } });
    },
  };
}

/** The panel lists every event of the club, newest date first. */
export function listAllClubEvents(db: PrismaClient, clubId: string): Promise<StoredClubEvent[]> {
  return db.clubEvent.findMany({
    where: { clubId },
    orderBy: { startsAt: "desc" },
    select: CLUB_EVENT_FIELDS,
  });
}

/** Events not over yet, soonest first: one still running stays visible until it ends. */
export function listUpcomingClubEvents(
  db: PrismaClient,
  clubId: string,
  now: Date,
): Promise<StoredClubEvent[]> {
  return db.clubEvent.findMany({
    where: { clubId, endsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
    select: CLUB_EVENT_FIELDS,
  });
}
