"use server";

import { z } from "zod";
import { formatTimeRangeInLima, formatWeekdayDateInLima } from "@/lib/lima-time";
import { listEventSummaries } from "@/modules/events";
import { findPlanPurchase, listCreditUses } from "@/modules/plans";
import { listPlayerRegistrations, type RegistrationStatus } from "@/modules/registrations";
import { requireOrganizer } from "../../require-organizer";
import { buildPlanHistory } from "./plan-history";

export type PlanHistoryResult =
  | { status: "error"; message: string }
  | {
      status: "ok";
      entries: {
        registrationId: string;
        eventId: string;
        title: string;
        /** Already in Lima: weekday and date, then the time range. */
        day: string;
        time: string;
        status: RegistrationStatus;
        planCredits: number | null;
        attended: boolean;
      }[];
    };

const inputSchema = z.object({ clubSlug: z.string().min(1), purchaseId: z.string().min(1) });

/** HU-51: the player's events in the club and what this plan paid, for the organizer. */
export async function loadPlanHistoryAction(input: {
  clubSlug: string;
  purchaseId: string;
}): Promise<PlanHistoryResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "No encontramos esta compra." };
  const organizer = await requireOrganizer(parsed.data.clubSlug, "manage_club");
  if (!organizer) return { status: "error", message: "No tienes permiso para ver esto." };
  const purchase = await findPlanPurchase(parsed.data.purchaseId);
  // Another club's purchase looks the same as a missing one.
  if (!purchase || purchase.clubId !== organizer.clubId) {
    return { status: "error", message: "No encontramos esta compra." };
  }
  if (!purchase.userId) return { status: "ok", entries: [] };

  const [registrations, uses] = await Promise.all([
    listPlayerRegistrations(purchase.userId),
    listCreditUses(purchase.id),
  ]);
  const events = await listEventSummaries([...new Set(registrations.map((row) => row.eventId))]);
  const entries = buildPlanHistory({ clubId: organizer.clubId, registrations, events, uses });
  return {
    status: "ok",
    entries: entries.map(({ startsAt, endsAt, ...entry }) => ({
      ...entry,
      day: formatWeekdayDateInLima(startsAt),
      time: formatTimeRangeInLima({ startsAt, endsAt }),
    })),
  };
}
