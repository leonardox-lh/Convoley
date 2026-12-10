"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  adjustPlanCredits,
  CREDIT_ADJUSTMENT_REASON_MAX_LENGTH,
  CreditsChangedError,
  InvalidCreditAdjustmentError,
  PlanPurchaseNotFoundError,
  PlanPurchaseStatusError,
} from "@/modules/plans";
import { NOT_ALLOWED_MESSAGE } from "../../convocatorias/event-form-schema";
import { requireOrganizer } from "../../require-organizer";

export type AdjustCreditsResult = { status: "ok" } | { status: "error"; message: string };

const credits = z.coerce.number().int("Escribe un número entero de fechas.").min(0);
const inputSchema = z.object({
  clubSlug: z.string().min(1),
  purchaseId: z.string().min(1),
  expectedCredits: credits,
  newCredits: credits,
  reason: z
    .string()
    .trim()
    .min(1, "Escribe el motivo del ajuste.")
    .max(CREDIT_ADJUSTMENT_REASON_MAX_LENGTH, "El motivo es muy largo."),
});

const INVALID_MESSAGES = {
  unlimited: "Este plan tiene fechas ilimitadas: no hay nada que ajustar.",
  range: "Las fechas deben ir de 0 a las que trae el plan.",
  unchanged: "Ya le quedan esas fechas.",
} as const;

/** HU-52: only admins fix a purchase's dates left, as only they manage plans (HU-26). */
export async function adjustPlanCreditsAction(input: {
  clubSlug: string;
  purchaseId: string;
  expectedCredits: number;
  newCredits: number;
  reason: string;
}): Promise<AdjustCreditsResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { clubSlug, ...adjustment } = parsed.data;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  try {
    await adjustPlanCredits({
      ...adjustment,
      clubId: organizer.clubId,
      adjustedByUserId: organizer.userId,
    });
  } catch (error) {
    if (error instanceof InvalidCreditAdjustmentError) {
      return { status: "error", message: INVALID_MESSAGES[error.reason] };
    }
    if (error instanceof CreditsChangedError) {
      // Refreshes the dates the form compares against, so the next try uses the new ones.
      revalidatePath(`/admin/${clubSlug}/planes/compras`);
      return {
        status: "error",
        message: "El plan cambió mientras lo editabas. Revisa las fechas y vuelve a guardar.",
      };
    }
    if (error instanceof PlanPurchaseNotFoundError || error instanceof PlanPurchaseStatusError) {
      return { status: "error", message: "No encontramos este plan pagado." };
    }
    throw error;
  }
  revalidatePath(`/admin/${clubSlug}/planes/compras`);
  return { status: "ok" };
}
