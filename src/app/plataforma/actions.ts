"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  endPro,
  giveProDays,
  recordSubscriptionPayment,
  setClubSuspended,
  StaleSubscriptionError,
} from "@/modules/billing";
import { MAX_TRIAL_DAYS } from "@/modules/billing";
import { setClubDemo } from "@/modules/clubs";
import { NotADemoClubError, resetDemoClub } from "@/modules/demo";
import { allowClubCreator, revokeClubCreator, searchUsersByEmail } from "@/modules/identity";
import { requirePlatformAdmin } from "./require-platform-admin";

const PLATFORM_PATH = "/plataforma";

const paymentSchema = z.object({
  clubId: z.string().min(1),
  // ISO date the page showed, or "" when the club never paid: guards against double clicks.
  expectedPaidUntil: z.union([z.literal(""), z.iso.datetime()]),
});
const suspendSchema = z.object({
  clubId: z.string().min(1),
  suspended: z.enum(["true", "false"]),
});

export async function recordPaymentAction(formData: FormData) {
  const recordedByUserId = await requirePlatformAdmin();
  const parsed = paymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { clubId, expectedPaidUntil } = parsed.data;
  try {
    await recordSubscriptionPayment({
      clubId,
      expectedPaidUntil: expectedPaidUntil ? new Date(expectedPaidUntil) : null,
      recordedByUserId,
    });
  } catch (error) {
    // Already recorded by another click or tab: the reloaded page shows the current date.
    if (!(error instanceof StaleSubscriptionError)) throw error;
  }
  revalidatePath(PLATFORM_PATH);
}

export async function setSuspendedAction(formData: FormData) {
  await requirePlatformAdmin();
  const parsed = suspendSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await setClubSuspended({
    clubId: parsed.data.clubId,
    suspended: parsed.data.suspended === "true",
  });
  revalidatePath(PLATFORM_PATH);
}

const giveProDaysSchema = z.object({
  clubId: z.string().min(1),
  days: z.coerce.number().int().min(1).max(MAX_TRIAL_DAYS),
});
const clubSchema = z.object({ clubId: z.string().min(1) });

/** HU-50: gift or longer trial, added after the Pro the club already has. */
export async function giveProDaysAction(formData: FormData) {
  await requirePlatformAdmin();
  const parsed = giveProDaysSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await giveProDays(parsed.data);
  revalidatePath(PLATFORM_PATH);
}

/** HU-50: moves the club to the free plan now. */
export async function endProAction(formData: FormData) {
  await requirePlatformAdmin();
  const parsed = clubSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await endPro(parsed.data.clubId);
  revalidatePath(PLATFORM_PATH);
}

const creatorEmailSchema = z.object({ email: z.email() });
const grantSchema = creatorEmailSchema.extend({
  trialDays: z.coerce.number().int().min(1).max(MAX_TRIAL_DAYS),
});
const SEARCH_MIN_LENGTH = 3;

export type UserMatch = Awaited<ReturnType<typeof searchUsersByEmail>>[number];

/** Admin only: accounts whose email contains the text, so the admin picks the right one. */
export async function searchUsersAction(text: string): Promise<UserMatch[]> {
  await requirePlatformAdmin();
  const query = z.string().trim().max(100).safeParse(text);
  if (!query.success || query.data.length < SEARCH_MIN_LENGTH) return [];
  return searchUsersByEmail(query.data);
}

export type GrantState = { status: "idle" } | { status: "error" | "ok"; message: string };

/** Lets this account create a club, with a free trial of the chosen days. */
export async function allowClubCreatorAction(
  _previous: GrantState,
  formData: FormData,
): Promise<GrantState> {
  await requirePlatformAdmin();
  const parsed = grantSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: `Elige un usuario y entre 1 y ${MAX_TRIAL_DAYS} días de prueba.`,
    };
  }
  await allowClubCreator(parsed.data.email, parsed.data.trialDays);
  revalidatePath(PLATFORM_PATH);
  return {
    status: "ok",
    message: `${parsed.data.email} ya puede crear su club con ${parsed.data.trialDays} días de prueba.`,
  };
}

/** Only stops new clubs: a club already created with this email keeps working. */
export async function revokeClubCreatorAction(formData: FormData) {
  await requirePlatformAdmin();
  const parsed = creatorEmailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await revokeClubCreator(parsed.data.email);
  revalidatePath(PLATFORM_PATH);
}

const demoSchema = z.object({
  clubId: z.string().min(1),
  isDemo: z.enum(["true", "false"]),
});

/** Marks the club potential customers try, so "Restaurar demo" can reset it. */
export async function setDemoAction(formData: FormData) {
  await requirePlatformAdmin();
  const parsed = demoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await setClubDemo({ clubId: parsed.data.clubId, isDemo: parsed.data.isDemo === "true" });
  revalidatePath(PLATFORM_PATH);
}

export type ResetDemoState = { status: "idle" | "done" } | { status: "error"; message: string };

/** "Restaurar demo": the demo club's content back to new. */
export async function resetDemoAction(clubId: string): Promise<ResetDemoState> {
  await requirePlatformAdmin();
  const parsed = clubSchema.safeParse({ clubId });
  if (!parsed.success) return { status: "error", message: "No encontramos el club." };
  try {
    await resetDemoClub(parsed.data.clubId);
  } catch (error) {
    if (!(error instanceof NotADemoClubError)) throw error;
    return { status: "error", message: "Solo se puede restaurar un club marcado como demo." };
  }
  revalidatePath(PLATFORM_PATH);
  return { status: "done" };
}
