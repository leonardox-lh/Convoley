import { formatDateInLima } from "@/lib/lima-time";
import { clubLogoPath } from "@/modules/clubs";
import { listEventSummaries } from "@/modules/events";
import { getCreditBalance } from "@/modules/plans";

/** HU-50: what the reminder shows of the player's plan that would pay this event. */
export interface PlanOffer {
  name: string;
  photoUrl: string | null;
  /** Already in Lima's date; null = no expiry. */
  expiresOn: string | null;
  /** null = unlimited dates. */
  creditsRemaining: number | null;
}

/** The player's plan that would pay this event; null for free events or without one. */
export async function findPlanOffer(eventId: string, userId: string): Promise<PlanOffer | null> {
  const [event] = await listEventSummaries([eventId]);
  if (!event || event.priceCents === 0) return null;
  const { plan } = await getCreditBalance({ player: { clubId: event.clubId, userId }, event });
  if (!plan) return null;
  return {
    name: plan.name,
    photoUrl: plan.imageKey && clubLogoPath(plan.imageKey),
    expiresOn: plan.expiresAt && formatDateInLima(plan.expiresAt),
    creditsRemaining: plan.creditsRemaining,
  };
}
