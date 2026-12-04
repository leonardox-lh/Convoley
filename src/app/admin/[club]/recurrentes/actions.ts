"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createRecurringEvent,
  deleteRecurringEvent,
  setRecurringEventPaused,
  updateRecurringEvent,
} from "@/modules/events";
import {
  domainErrorMessage,
  NOT_ALLOWED_MESSAGE,
  recurringEventSchema,
} from "../convocatorias/event-form-schema";
import { requireOrganizer } from "../require-organizer";

export type RecurringEventState =
  | { status: "idle" }
  | { status: "created"; savedAt: number }
  | { status: "error"; message: string };

const pauseSchema = z.object({
  clubSlug: z.string().min(1),
  recurringEventId: z.string().min(1),
  isPaused: z.enum(["true", "false"]).transform((value) => value === "true"),
});

async function run(clubSlug: string, work: () => Promise<void>): Promise<string | null> {
  if (!(await requireOrganizer(clubSlug, "manage_club"))) return NOT_ALLOWED_MESSAGE;
  try {
    await work();
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return message;
    throw error;
  }
  revalidatePath(`/admin/${clubSlug}/recurrentes`);
  return null;
}

export async function createRecurringEventAction(
  _previous: RecurringEventState,
  formData: FormData,
): Promise<RecurringEventState> {
  const parsed = recurringEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const error = await run(parsed.data.clubSlug, async () => {
    await createRecurringEvent(parsed.data);
  });
  return error ? { status: "error", message: error } : { status: "created", savedAt: Date.now() };
}

const recurringEventIdSchema = z.object({ recurringEventId: z.string().min(1) });

/** The form also sends the weekday and times, but the use case keeps the stored ones. */
export async function updateRecurringEventAction(
  _previous: RecurringEventState,
  formData: FormData,
): Promise<RecurringEventState> {
  const fields = Object.fromEntries(formData);
  const parsed = recurringEventSchema.safeParse(fields);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const target = recurringEventIdSchema.safeParse(fields);
  if (!target.success) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  const { clubSlug } = parsed.data;
  const error = await run(clubSlug, () =>
    updateRecurringEvent({ ...parsed.data, recurringEventId: target.data.recurringEventId }),
  );
  if (error) return { status: "error", message: error };
  redirect(`/admin/${clubSlug}/recurrentes`);
}

const deleteSchema = z.object({
  clubSlug: z.string().min(1),
  recurringEventId: z.string().min(1),
});

export async function deleteRecurringEventAction(
  _previous: RecurringEventState,
  formData: FormData,
): Promise<RecurringEventState> {
  const parsed = deleteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  const error = await run(parsed.data.clubSlug, () => deleteRecurringEvent(parsed.data));
  if (error) return { status: "error", message: error };
  redirect(`/admin/${parsed.data.clubSlug}/recurrentes`);
}

export async function setPausedAction(
  _previous: RecurringEventState,
  formData: FormData,
): Promise<RecurringEventState> {
  const parsed = pauseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  const error = await run(parsed.data.clubSlug, () => setRecurringEventPaused(parsed.data));
  return error ? { status: "error", message: error } : { status: "idle" };
}
