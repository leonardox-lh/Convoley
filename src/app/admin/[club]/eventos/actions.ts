"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { limaDateTimeToUtc } from "@/lib/lima-time";
import {
  findClubBySlug,
  InvalidLogoTypeError,
  LogoTooLargeError,
  MAX_LOGO_BYTES,
} from "@/modules/clubs";
import {
  CLUB_EVENT_CUSTOM_KIND_MAX_LENGTH,
  CLUB_EVENT_DESCRIPTION_MAX_LENGTH,
  CLUB_EVENT_KINDS,
  CLUB_EVENT_MAPS_URL_MAX_LENGTH,
  CLUB_EVENT_TITLE_MAX_LENGTH,
  CLUB_EVENT_VENUE_MAX_LENGTH,
  ClubEventEndsBeforeStartError,
  ClubEventInPastError,
  ClubEventNotFoundError,
  createClubEvent,
  deleteClubEvent,
  InvalidClubEventError,
  setClubEventPoster,
  updateClubEvent,
  type InvalidClubEventReason,
} from "@/modules/club-events";
import { PhoneNumber } from "@/modules/registrations";
import { NOT_ALLOWED_MESSAGE } from "../convocatorias/event-form-schema";
import { requireProOrganizer } from "../require-organizer";

export type ClubEventActionState = { status: "idle" } | { status: "error"; message: string };

const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;
const POSTER_TOO_LARGE_MESSAGE = "El afiche puede pesar hasta 2 MB.";

const clubEventSchema = z
  .object({
    clubSlug: z.string().min(1),
    clubEventId: z.string().optional(),
    title: z
      .string()
      .trim()
      .min(1, "Escribe el nombre del evento.")
      .max(CLUB_EVENT_TITLE_MAX_LENGTH, "Ese nombre es muy largo."),
    kind: z.enum(CLUB_EVENT_KINDS, "Elige el tipo de evento."),
    customKind: z
      .string()
      .trim()
      .max(CLUB_EVENT_CUSTOM_KIND_MAX_LENGTH, "El tipo puede tener hasta 40 letras.")
      .optional(),
    date: z.iso.date("Elige la fecha."),
    time: z.string().regex(TIME_FORMAT, "Elige la hora de inicio."),
    endTime: z.string().regex(TIME_FORMAT, "Elige la hora de fin."),
    venueName: z
      .string()
      .trim()
      .max(CLUB_EVENT_VENUE_MAX_LENGTH, "El lugar es muy largo.")
      .optional(),
    mapsUrl: z
      .string()
      .trim()
      .max(CLUB_EVENT_MAPS_URL_MAX_LENGTH, "El link de Google Maps es muy largo.")
      .optional(),
    contactPhone: z
      .string()
      .trim()
      .default("")
      .transform((value, ctx) => {
        if (!value) return null;
        try {
          return PhoneNumber.parse(value).value;
        } catch {
          ctx.addIssue({
            code: "custom",
            message: "Escribe un celular de 9 dígitos que empiece con 9.",
          });
          return z.NEVER;
        }
      }),
    description: z
      .string()
      .trim()
      .max(CLUB_EVENT_DESCRIPTION_MAX_LENGTH, "La descripción es muy larga.")
      .optional(),
  })
  .transform(({ date, time, endTime, customKind, venueName, mapsUrl, description, ...rest }) => ({
    ...rest,
    customKind: customKind || null,
    startsAt: limaDateTimeToUtc(date, time),
    endsAt: limaDateTimeToUtc(date, endTime),
    venueName: venueName || null,
    mapsUrl: mapsUrl || null,
    description: description || null,
  }));

const REASON_MESSAGES: Record<InvalidClubEventReason, string> = {
  title: "Escribe un nombre de hasta 80 letras.",
  kind: "Elige el tipo de evento.",
  custom_kind: "Escribe qué tipo de evento es, en hasta 40 letras.",
  venue: "El lugar puede tener hasta 120 letras.",
  maps_url: "El link de Google Maps es muy largo.",
  description: "La descripción puede tener hasta 1000 letras.",
};

const ERROR_MESSAGES: [new (...args: never[]) => Error, string][] = [
  [ClubEventEndsBeforeStartError, "La hora de fin debe ser después de la de inicio."],
  [ClubEventInPastError, "Elige una fecha y hora que aún no hayan pasado."],
  [ClubEventNotFoundError, "No encontramos ese evento. Recarga la página."],
  [InvalidLogoTypeError, "Sube el afiche en JPG, PNG o WebP."],
  [LogoTooLargeError, POSTER_TOO_LARGE_MESSAGE],
];

/** Events are a Pro feature that shapes the club's public page, so only its admin manages them. */
async function adminClub(clubSlug: string) {
  if (!(await requireProOrganizer(clubSlug, "manage_club"))) return null;
  return findClubBySlug(clubSlug);
}

function errorState(error: unknown): ClubEventActionState {
  if (error instanceof InvalidClubEventError) {
    return { status: "error", message: REASON_MESSAGES[error.reason] };
  }
  const known = ERROR_MESSAGES.find(([type]) => error instanceof type);
  if (known) return { status: "error", message: known[1] };
  throw error;
}

function revalidateClubEvents(clubSlug: string) {
  revalidatePath(`/admin/${clubSlug}/eventos`);
  // The layout too: the public Eventos tab shows only while the club has events.
  revalidatePath(`/${clubSlug}`, "layout");
}

export async function saveClubEventAction(
  _previous: ClubEventActionState,
  formData: FormData,
): Promise<ClubEventActionState> {
  const parsed = clubEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { clubSlug, clubEventId, ...event } = parsed.data;
  const club = await adminClub(clubSlug);
  if (!club) return { status: "error", message: NOT_ALLOWED_MESSAGE };

  // A new event brings its poster; an existing one changes it on its own (setPosterAction).
  const picked = clubEventId ? null : pickedPoster(formData.getAll("poster"));
  if (picked && picked.size > MAX_LOGO_BYTES) {
    return { status: "error", message: POSTER_TOO_LARGE_MESSAGE };
  }
  try {
    if (clubEventId) await updateClubEvent({ clubId: club.id, clubEventId, event });
    else {
      const poster = picked && (await posterImage(picked));
      await createClubEvent({ clubId: club.id, clubSlug: club.slug, event, poster });
    }
  } catch (error) {
    return errorState(error);
  }
  revalidateClubEvents(club.slug);
  redirect(`/admin/${club.slug}/eventos`);
}

function pickedPoster(values: FormDataEntryValue[]): File | null {
  return values.find((value): value is File => value instanceof File && value.size > 0) ?? null;
}

async function posterImage(file: File) {
  return { bytes: new Uint8Array(await file.arrayBuffer()), contentType: file.type };
}

const clubEventRefSchema = z.object({
  clubSlug: z.string().min(1),
  clubEventId: z.string().min(1),
});

export async function deleteClubEventAction(
  _previous: ClubEventActionState,
  formData: FormData,
): Promise<ClubEventActionState> {
  const parsed = clubEventRefSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos ese evento." };
  const club = await adminClub(parsed.data.clubSlug);
  if (!club) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  try {
    await deleteClubEvent({ clubId: club.id, clubEventId: parsed.data.clubEventId });
  } catch (error) {
    return errorState(error);
  }
  revalidateClubEvents(club.slug);
  redirect(`/admin/${club.slug}/eventos`);
}

/** Run on a club event of an admin's Pro club, then refresh its pages. */
async function runOnClubEvent(
  formData: FormData,
  work: (input: { clubId: string; clubSlug: string; clubEventId: string }) => Promise<void>,
): Promise<ClubEventActionState> {
  const parsed = clubEventRefSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos ese evento." };
  const club = await adminClub(parsed.data.clubSlug);
  if (!club) return { status: "error", message: NOT_ALLOWED_MESSAGE };
  try {
    await work({ clubId: club.id, clubSlug: club.slug, clubEventId: parsed.data.clubEventId });
  } catch (error) {
    return errorState(error);
  }
  revalidateClubEvents(club.slug);
  revalidatePath(`/admin/${club.slug}/eventos/${parsed.data.clubEventId}`);
  return { status: "idle" };
}

/** Uploads the poster right away, in place of the current one (SavedPhotos sends it as "photo"). */
export async function setPosterAction(
  _previous: ClubEventActionState,
  formData: FormData,
): Promise<ClubEventActionState> {
  const picked = pickedPoster(formData.getAll("photo"));
  if (!picked) return { status: "error", message: "Elige una foto." };
  if (picked.size > MAX_LOGO_BYTES) return { status: "error", message: POSTER_TOO_LARGE_MESSAGE };
  const poster = await posterImage(picked);
  return runOnClubEvent(formData, (input) => setClubEventPoster({ ...input, poster }));
}

export async function removePosterAction(
  _previous: ClubEventActionState,
  formData: FormData,
): Promise<ClubEventActionState> {
  return runOnClubEvent(formData, (input) => setClubEventPoster({ ...input, poster: null }));
}
