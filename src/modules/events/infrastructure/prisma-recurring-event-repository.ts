import type { PrismaClient } from "@/generated/prisma/client";
import type { RecurringEventRepository } from "../application/ports";
import { occurrenceEndsAt } from "../domain/recurrence";
import { fromTeamStructureColumn, toTeamStructureColumn } from "./team-structure-column";

export function prismaRecurringEventRepository(db: PrismaClient): RecurringEventRepository {
  return {
    create: (template) =>
      db.recurringEvent.create({
        data: { ...template, teamStructure: toTeamStructureColumn(template.teamStructure) },
        select: { id: true },
      }),

    async listInClub(clubId) {
      const rows = await db.recurringEvent.findMany({
        where: { clubId },
        orderBy: { createdAt: "desc" },
        omit: { createdAt: true, updatedAt: true },
        include: { community: { select: { name: true } } },
      });
      return rows.map(({ community, ...template }) => ({
        ...template,
        teamStructure: fromTeamStructureColumn(template.teamStructure),
        communityName: community.name,
      }));
    },

    async setPaused(clubId, recurringEventId, isPaused) {
      const { count } = await db.recurringEvent.updateMany({
        where: { id: recurringEventId, clubId },
        data: { isPaused },
      });
      return count > 0;
    },

    async update({ id, clubId, ...template }) {
      await db.recurringEvent.updateMany({
        where: { id, clubId },
        data: { ...template, teamStructure: toTeamStructureColumn(template.teamStructure) },
      });
    },

    async remove(clubId, recurringEventId) {
      // Events point at their template with onDelete: Restrict; unlinking them first keeps every
      // published date, with its sign-ups and payments, as a normal event.
      return db.$transaction(async (tx) => {
        await tx.event.updateMany({
          where: { recurringEventId, clubId },
          data: { recurringEventId: null, recurringSlot: null },
        });
        const { count } = await tx.recurringEvent.deleteMany({
          where: { id: recurringEventId, clubId },
        });
        return count > 0;
      });
    },

    async publishOccurrences(template, slots) {
      // ON CONFLICT DO NOTHING on (recurringEventId, recurringSlot): concurrent page views and
      // dates the organizer cancelled or moved are never created again. A date skipped because its
      // random short id clashed still has no row for its slot, so the next visit publishes it.
      const { count } = await db.event.createMany({
        data: slots.map((slot) => ({
          clubId: template.clubId,
          communityId: template.communityId,
          title: template.title,
          venueName: template.venueName,
          mapsUrl: template.mapsUrl,
          priceCents: template.priceCents,
          capacity: template.capacity,
          category: template.category,
          showRoster: template.showRoster,
          planCreditCost: template.planCreditCost,
          rules: template.rules,
          teamStructure: toTeamStructureColumn(template.teamStructure),
          startsAt: slot,
          endsAt: occurrenceEndsAt(template, slot),
          status: "published" as const,
          recurringEventId: template.id,
          recurringSlot: slot,
        })),
        skipDuplicates: true,
      });
      return count;
    },
  };
}
