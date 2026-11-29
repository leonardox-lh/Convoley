import type { Prisma } from "@/generated/prisma/client";
import { positionSlots } from "../domain/team-structure";
import { fromTeamStructureColumn } from "./team-structure-column";

/**
 * Seat access for the `registrations` module, inside its transaction. Locks the same row
 * as update/cancel, so a sign-up never races a capacity change or a cancellation.
 */
export async function lockEventForRegistration(eventId: string, tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
  const event = await tx.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      clubId: true,
      communityId: true,
      status: true,
      capacity: true,
      priceCents: true,
      planCreditCost: true,
      startsAt: true,
      teamStructure: true,
    },
  });
  if (!event) return null;
  const { teamStructure, ...seatInfo } = event;
  const structure = fromTeamStructureColumn(teamStructure);
  return {
    ...seatInfo,
    positionSlots: structure ? positionSlots(structure, event.capacity) : null,
  };
}

export async function markEventFull(eventId: string, tx: Prisma.TransactionClient) {
  await tx.event.update({ where: { id: eventId }, data: { status: "full" } });
}

/** Back to published after a spot frees up; only touches events that are still full. */
export async function reopenEvent(eventId: string, tx: Prisma.TransactionClient) {
  await tx.event.updateMany({
    where: { id: eventId, status: "full" },
    data: { status: "published" },
  });
}
