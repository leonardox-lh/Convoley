"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { solesToCents } from "@/lib/money";
import {
  findClubBySlug,
  InvalidLogoTypeError,
  LogoTooLargeError,
  MAX_LOGO_BYTES,
} from "@/modules/clubs";
import {
  createPlan,
  InvalidPlanError,
  MAX_PLAN_CREDITS,
  MAX_PLAN_VALIDITY_DAYS,
  PLAN_NAME_MAX_LENGTH,
  PlanNotFoundError,
  setPlanActive,
  setPlanImage,
  updatePlan,
  type InvalidPlanReason,
} from "@/modules/plans";
import { NOT_ALLOWED_MESSAGE } from "../../convocatorias/event-form-schema";
import { requireOrganizerToEdit } from "../../require-organizer";

export type PlanActionState = { status: "idle" } | { status: "error"; message: string };

const TERMS_MESSAGE = `Pon el número de fechas (hasta ${MAX_PLAN_CREDITS}), la vigencia en días (hasta ${MAX_PLAN_VALIDITY_DAYS}) o ambos.`;
// An empty optional number field means "not set".
const optionalCount = (max: number) =>
  z.preprocess(
    (raw) => (raw === "" || raw === undefined ? null : raw),
    z.coerce.number().int(TERMS_MESSAGE).min(1, TERMS_MESSAGE).max(max, TERMS_MESSAGE).nullable(),
  );

const planSchema = z.object({
  clubSlug: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(PLAN_NAME_MAX_LENGTH, "Ese nombre es muy largo."),
  price: z
    .string()
    .transform((raw) => solesToCents(raw))
    .refine((cents) => cents !== null && cents > 0, "Escribe un precio válido, como 50 o 49.90."),
  creditCount: optionalCount(MAX_PLAN_CREDITS),
  validityDays: optionalCount(MAX_PLAN_VALIDITY_DAYS),
});

const PLAN_MESSAGES: Record<InvalidPlanReason, string> = {
  name: "Escribe un nombre de hasta 60 letras.",
  price: "Escribe un precio mayor que 0.",
  terms: TERMS_MESSAGE,
  communities: "Elige al menos una comunidad donde vale el plan.",
};

const PHOTO_TOO_LARGE = "La foto puede pesar hasta 2 MB.";

/** Errors any plan action can end in, as the organizer reads them. */
const ERROR_MESSAGES: [new (...args: never[]) => Error, string][] = [
  [PlanNotFoundError, "No encontramos ese plan. Recarga la página."],
  [InvalidLogoTypeError, "Sube una foto JPG, PNG o WebP."],
  [LogoTooLargeError, PHOTO_TOO_LARGE],
];

function errorState(error: unknown): PlanActionState {
  if (error instanceof InvalidPlanError) {
    return { status: "error", message: PLAN_MESSAGES[error.reason] };
  }
  const known = ERROR_MESSAGES.find(([type]) => error instanceof type);
  if (known) return { status: "error", message: known[1] };
  throw error;
}

/** The picked photo, leaving out the empty file browsers send when none was chosen. */
function chosenPhoto(formData: FormData): File | null {
  const file = formData.get("photo");
  return file instanceof File && file.size > 0 ? file : null;
}

const toImage = async (file: File) => ({
  bytes: new Uint8Array(await file.arrayBuffer()),
  contentType: file.type,
});

/** Plans are part of the club's prices, so only its admin manages them. */
async function adminClub(clubSlug: string) {
  if (!(await requireOrganizerToEdit(clubSlug, "manage_club"))) return null;
  return findClubBySlug(clubSlug);
}

type AdminClub = NonNullable<Awaited<ReturnType<typeof adminClub>>>;
type PlanInput = Parameters<typeof createPlan>[0]["plan"];

/** The plan's club (when the organizer administers it) and its fields, or the error to show. */
async function parsePlanForm(
  formData: FormData,
): Promise<{ error: string } | { club: AdminClub; plan: PlanInput }> {
  const parsed = planSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const club = await adminClub(parsed.data.clubSlug);
  if (!club) return { error: NOT_ALLOWED_MESSAGE };
  const communityIds = z.array(z.string().min(1)).parse(formData.getAll("communityIds"));
  const plan = {
    name: parsed.data.name,
    priceCents: parsed.data.price!,
    creditCount: parsed.data.creditCount,
    validityDays: parsed.data.validityDays,
    communityIds,
  };
  return { club, plan };
}

export async function createPlanAction(
  _previous: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  const form = await parsePlanForm(formData);
  if ("error" in form) return { status: "error", message: form.error };
  const { club, plan } = form;
  const photo = chosenPhoto(formData);
  if (photo && photo.size > MAX_LOGO_BYTES) return { status: "error", message: PHOTO_TOO_LARGE };

  try {
    await createPlan({ club, plan, image: photo ? await toImage(photo) : undefined });
  } catch (error) {
    return errorState(error);
  }
  revalidatePath(`/admin/${club.slug}/planes`);
  redirect(`/admin/${club.slug}/planes`);
}

export async function updatePlanAction(
  _previous: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  const planId = z.string().min(1).safeParse(formData.get("planId"));
  if (!planId.success) return { status: "error", message: "No encontramos ese plan." };
  const form = await parsePlanForm(formData);
  if ("error" in form) return { status: "error", message: form.error };
  const { club, plan } = form;

  try {
    await updatePlan({ club, planId: planId.data, plan });
  } catch (error) {
    return errorState(error);
  }
  revalidatePath(`/admin/${club.slug}/planes`);
  revalidatePath(`/${club.slug}/planes`);
  redirect(`/admin/${club.slug}/planes`);
}

const toggleSchema = z.object({
  clubSlug: z.string().min(1),
  planId: z.string().min(1),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export async function togglePlanAction(
  _previous: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  const parsed = toggleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos ese plan." };
  const club = await adminClub(parsed.data.clubSlug);
  if (!club) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  try {
    await setPlanActive({
      clubId: club.id,
      planId: parsed.data.planId,
      isActive: parsed.data.isActive,
    });
  } catch (error) {
    return errorState(error);
  }
  revalidatePath(`/admin/${club.slug}/planes`);
  revalidatePath(`/admin/${club.slug}/planes/${parsed.data.planId}`);
  return { status: "idle" };
}

const planRefSchema = z.object({ clubSlug: z.string().min(1), planId: z.string().min(1) });

/** Replaces the plan's photo with the picked one, or removes it when `photo` is null. */
async function changePlanPhoto(formData: FormData, photo: File | null): Promise<PlanActionState> {
  const parsed = planRefSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos ese plan." };
  if (photo && photo.size > MAX_LOGO_BYTES) return { status: "error", message: PHOTO_TOO_LARGE };
  const club = await adminClub(parsed.data.clubSlug);
  if (!club) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  try {
    await setPlanImage({
      club,
      planId: parsed.data.planId,
      image: photo ? await toImage(photo) : null,
    });
  } catch (error) {
    return errorState(error);
  }
  revalidatePath(`/admin/${club.slug}/planes`);
  revalidatePath(`/admin/${club.slug}/planes/${parsed.data.planId}`);
  revalidatePath(`/${club.slug}/planes`);
  return { status: "idle" };
}

export async function addPlanPhotoAction(
  _previous: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  const photo = chosenPhoto(formData);
  if (!photo) return { status: "error", message: "Elige una foto." };
  return changePlanPhoto(formData, photo);
}

export async function removePlanPhotoAction(
  _previous: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  return changePlanPhoto(formData, null);
}
