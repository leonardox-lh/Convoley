import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { EventDetails, EventRepository, TransactionContext } from "../application/ports";
import type {
  CancellationOutcome,
  EventDetailsProps,
  EventStatus,
  NewEvent,
} from "../domain/event";
import { toPrismaTx } from "./prisma-transactions";
import { fromTeamStructureColumn, toTeamStructureColumn } from "./team-structure-column";

// A manual event has no recurring slot, so its only unique column that can clash is the id.
const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
const MAX_ID_ATTEMPTS = 5;

// Older events may have no end time: then their start counts as the end.
const endingAfter = (moment: Date) => ({
  OR: [{ endsAt: { gte: moment } }, { endsAt: null, startsAt: { gte: moment } }],
});

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(event: NewEvent): Promise<{ id: string }> {
    // The id is a short random nanoid(5): on the rare collision, try again with a fresh one.
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.db.event.create({
          data: { ...event, teamStructure: toTeamStructureColumn(event.teamStructure) },
          select: { id: true },
        });
      } catch (error) {
        if (!isUniqueViolation(error) || attempt === MAX_ID_ATTEMPTS) throw error;
      }
    }
  }

  async findInClub(clubId: string, eventId: string): Promise<EventDetails | null> {
    return findInClub(this.db, clubId, eventId);
  }

  async listInClub(
    clubId: string,
    filter: { statuses: readonly EventStatus[]; endingAfter: Date },
  ): Promise<EventDetails[]> {
    const rows = await this.db.event.findMany({
      where: { clubId, status: { in: [...filter.statuses] }, ...endingAfter(filter.endingAfter) },
      include: EVENT_INCLUDE,
      orderBy: { startsAt: "asc" },
    });
    return rows.map(toEventDetails);
  }

  async listUpcoming(filter: {
    statuses: readonly EventStatus[];
    endingAfter: Date;
    limit: number;
    offset: number;
    excludeClubIds?: readonly string[];
  }): Promise<EventDetails[]> {
    const rows = await this.db.event.findMany({
      where: {
        status: { in: [...filter.statuses] },
        ...endingAfter(filter.endingAfter),
        ...(filter.excludeClubIds?.length && { clubId: { notIn: [...filter.excludeClubIds] } }),
      },
      include: EVENT_INCLUDE,
      // The id breaks ties so pages never repeat or skip events that start at the same time.
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: filter.offset,
      take: filter.limit,
    });
    return rows.map(toEventDetails);
  }

  async lockInClub(
    clubId: string,
    eventId: string,
    tx: TransactionContext,
  ): Promise<EventDetails | null> {
    const client = toPrismaTx(tx);
    await client.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} AND "clubId" = ${clubId} FOR UPDATE`;
    return findInClub(client, clubId, eventId);
  }

  async update(
    eventId: string,
    changes: EventDetailsProps & { status: EventStatus },
    tx: TransactionContext,
  ): Promise<void> {
    await toPrismaTx(tx).event.update({
      where: { id: eventId },
      data: { ...changes, teamStructure: toTeamStructureColumn(changes.teamStructure) },
    });
  }

  async markCancelled(
    eventId: string,
    cancellation: { at: Date; outcome: CancellationOutcome },
    tx: TransactionContext,
  ): Promise<void> {
    await toPrismaTx(tx).event.update({
      where: { id: eventId },
      data: {
        status: "cancelled",
        cancelledAt: cancellation.at,
        cancellationOutcome: cancellation.outcome,
      },
    });
  }

  async listPastInClub(
    clubId: string,
    filter: { statuses: readonly EventStatus[]; endedBefore: Date; limit: number; offset: number },
  ): Promise<EventDetails[]> {
    const rows = await this.db.event.findMany({
      where: {
        clubId,
        status: { in: [...filter.statuses] },
        // Older events may have no end time: then their start counts as the end.
        OR: [
          { endsAt: { lt: filter.endedBefore } },
          { endsAt: null, startsAt: { lt: filter.endedBefore } },
        ],
      },
      include: EVENT_INCLUDE,
      // The id breaks ties so pages never repeat or skip events that start at the same time.
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      skip: filter.offset,
      take: filter.limit,
    });
    return rows.map(toEventDetails);
  }

  async setGroupPhotoKey(eventId: string, key: string): Promise<void> {
    await this.db.event.update({ where: { id: eventId }, data: { groupPhotoKey: key } });
  }
}

async function findInClub(
  client: Prisma.TransactionClient,
  clubId: string,
  eventId: string,
): Promise<EventDetails | null> {
  const row = await client.event.findFirst({
    where: { id: eventId, clubId },
    include: EVENT_INCLUDE,
  });
  return row ? toEventDetails(row) : null;
}

const EVENT_INCLUDE = { community: { select: { name: true } } } as const;

function toEventDetails(
  row: Prisma.EventGetPayload<{ include: typeof EVENT_INCLUDE }>,
): EventDetails {
  return {
    id: row.id,
    clubId: row.clubId,
    communityId: row.communityId,
    communityName: row.community.name,
    title: row.title,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    venueName: row.venueName,
    mapsUrl: row.mapsUrl,
    priceCents: row.priceCents,
    capacity: row.capacity,
    category: row.category,
    showRoster: row.showRoster,
    planCreditCost: row.planCreditCost,
    rules: row.rules,
    teamStructure: fromTeamStructureColumn(row.teamStructure),
    status: row.status,
    cancellationOutcome: row.cancellationOutcome,
    groupPhotoKey: row.groupPhotoKey,
  };
}
