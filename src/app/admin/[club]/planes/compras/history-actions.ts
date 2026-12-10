"use server";

import { z } from "zod";
import { formatTimeRangeInLima, formatWeekdayDateInLima } from "@/lib/lima-time";
import { listEventSummaries } from "@/modules/events";
import { findPlanPurchase, listCreditAdjustments, listCreditUses } from "@/modules/plans";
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
      /** HU-52: dates the organizer fixed by hand, newest first. */
      adjustments: {
        id: string;
        previousCredits: number;
        newCredits: number;
        reason: string;
        day: string;
        adjustedBy: string;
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
  const [registrations, uses, adjustments] = await Promise.all([
    purchase.userId ? listPlayerRegistrations(purchase.userId) : [],
    listCreditUses(purchase.id),
    listCreditAdjustments(purchase.id),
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
    adjustments: adjustments.map(({ createdAt, adjustedBy, ...adjustment }) => ({
      ...adjustment,
      day: formatWeekdayDateInLima(createdAt),
      adjustedBy: adjusterName(adjustedBy),
    })),
  };
}

function adjusterName(
  user: { name: string | null; firstName: string | null; lastName: string | null } | null,
) {
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  return fullName || user?.name || "Un organizador";
}
