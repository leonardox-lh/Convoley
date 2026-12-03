"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { solesToCents } from "@/lib/money";
import {
  addFinanceEntry,
  EventNotFoundError,
  FINANCE_ENTRY_KINDS,
  FinanceEntryNotFoundError,
  InvalidCourtCostError,
  InvalidFinanceEntryError,
  MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH,
  removeFinanceEntry,
  setCourtCost,
} from "@/modules/events";
import { NOT_ALLOWED_MESSAGE } from "../convocatorias/event-form-schema";
import { requireProOrganizer } from "../require-organizer";

export type CourtCostState =
  { status: "idle" } | { status: "saved"; savedAt: number } | { status: "error"; message: string };

const INVALID_COST_MESSAGE = "Escribe el costo en soles, por ejemplo 120 o 120.50.";

const courtCostSchema = z.object({
  clubSlug: z.string().min(1),
  eventId: z.string().min(1),
  // Empty clears the cost.
  courtCost: z
    .string()
    .trim()
    .transform((raw, context) => {
      if (raw === "") return null;
      const cents = solesToCents(raw);
      if (cents === null) {
        context.addIssue({ code: "custom", message: INVALID_COST_MESSAGE });
        return z.NEVER;
      }
      return cents;
    }),
});

/** HU-34: records what the court of an event cost. */
export async function setCourtCostAction(
  _previous: CourtCostState,
  formData: FormData,
): Promise<CourtCostState> {
  const parsed = courtCostSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { clubSlug, eventId, courtCost } = parsed.data;
  if (!(await requireProOrganizer(clubSlug, "manage_club"))) {
    return { status: "error", message: NOT_ALLOWED_MESSAGE };
  }
  try {
    await setCourtCost({ clubSlug, eventId, courtCostCents: courtCost });
  } catch (error) {
    if (error instanceof InvalidCourtCostError) {
      return { status: "error", message: INVALID_COST_MESSAGE };
    }
    if (error instanceof EventNotFoundError) {
      return { status: "error", message: "Esa convocatoria ya no existe." };
    }
    throw error;
  }
  revalidatePath(`/admin/${clubSlug}/finanzas`);
  return { status: "saved", savedAt: Date.now() };
}

export type FinanceEntryState =
  { status: "idle" } | { status: "saved"; savedAt: number } | { status: "error"; message: string };

const INVALID_AMOUNT_MESSAGE = "Escribe un monto mayor que 0, por ejemplo 25 o 25.50.";
const DESCRIPTION_MESSAGE = `Escribe qué fue, en ${MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH} caracteres como máximo.`;

const financeEntrySchema = z.object({
  clubSlug: z.string().min(1),
  eventId: z.string().min(1),
  kind: z.enum(FINANCE_ENTRY_KINDS, { message: "Elige si es un gasto o un ingreso." }),
  description: z
    .string()
    .trim()
    .min(1, DESCRIPTION_MESSAGE)
    .max(MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH, DESCRIPTION_MESSAGE),
  amount: z
    .string()
    .trim()
    .transform((raw, context) => {
      const cents = solesToCents(raw);
      if (cents === null || cents <= 0) {
        context.addIssue({ code: "custom", message: INVALID_AMOUNT_MESSAGE });
        return z.NEVER;
      }
      return cents;
    }),
});

/** Records an extra income or expense of an event. */
export async function addFinanceEntryAction(
  _previous: FinanceEntryState,
  formData: FormData,
): Promise<FinanceEntryState> {
  const parsed = financeEntrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { clubSlug, eventId, kind, description, amount } = parsed.data;
  if (!(await requireProOrganizer(clubSlug, "manage_club"))) {
    return { status: "error", message: NOT_ALLOWED_MESSAGE };
  }
  try {
    await addFinanceEntry({ clubSlug, eventId, entry: { kind, description, amountCents: amount } });
  } catch (error) {
    if (error instanceof InvalidFinanceEntryError) {
      return {
        status: "error",
        message: error.reason === "amount" ? INVALID_AMOUNT_MESSAGE : DESCRIPTION_MESSAGE,
      };
    }
    if (error instanceof EventNotFoundError) {
      return { status: "error", message: "Esa convocatoria ya no existe." };
    }
    throw error;
  }
  revalidatePath(`/admin/${clubSlug}/finanzas`);
  return { status: "saved", savedAt: Date.now() };
}

const removeFinanceEntrySchema = z.object({
  clubSlug: z.string().min(1),
  entryId: z.string().min(1),
});

export async function removeFinanceEntryAction(
  _previous: FinanceEntryState,
  formData: FormData,
): Promise<FinanceEntryState> {
  const parsed = removeFinanceEntrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No pudimos eliminarlo." };
  const { clubSlug, entryId } = parsed.data;
  if (!(await requireProOrganizer(clubSlug, "manage_club"))) {
    return { status: "error", message: NOT_ALLOWED_MESSAGE };
  }
  try {
    await removeFinanceEntry({ clubSlug, entryId });
  } catch (error) {
    if (!(error instanceof FinanceEntryNotFoundError)) throw error;
  }
  revalidatePath(`/admin/${clubSlug}/finanzas`);
  return { status: "saved", savedAt: Date.now() };
}
