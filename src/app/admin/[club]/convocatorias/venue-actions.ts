"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { InvalidLogoTypeError, LogoTooLargeError, MAX_LOGO_BYTES } from "@/modules/clubs";
import {
  removeClubVenue,
  removeVenuePhoto,
  setVenuePhoto,
  VenueNotFoundError,
} from "@/modules/events";
import { requireOrganizer, requireProOrganizer } from "../require-organizer";
import { NOT_ALLOWED_MESSAGE } from "./event-form-schema";

const removeVenueSchema = z.object({
  clubSlug: z.string().min(1),
  venueId: z.string().min(1),
});

/** Takes a place off the club's list. Returns an error message, or null when it's gone. */
export async function removeVenueAction(input: {
  clubSlug: string;
  venueId: string;
}): Promise<string | null> {
  const parsed = removeVenueSchema.safeParse(input);
  if (!parsed.success) return "No se pudo eliminar el lugar.";
  if (!(await requireOrganizer(parsed.data.clubSlug, "manage_club"))) {
    return NOT_ALLOWED_MESSAGE;
  }
  await removeClubVenue(parsed.data);
  return null;
}

type VenuePhotoState = { status: "idle" } | { status: "error"; message: string };

const COULD_NOT_SAVE_PHOTO = "No se pudo guardar la foto.";

const venuePhotoSchema = removeVenueSchema.extend({
  photo: z
    .instanceof(File, { message: "Elige una foto." })
    .refine((file) => file.size > 0, "Elige una foto.")
    .refine((file) => file.size <= MAX_LOGO_BYTES, "La foto puede pesar hasta 2 MB."),
});

// The photo shows in every admin form with "Tus lugares" and on the club's public events.
function revalidateVenuePhoto(clubSlug: string) {
  revalidatePath(`/admin/${clubSlug}`, "layout");
  revalidatePath(`/${clubSlug}`, "layout");
}

/** A photo of the court, shown to players on the events held there. */
export async function uploadVenuePhotoAction(
  _previous: VenuePhotoState,
  formData: FormData,
): Promise<VenuePhotoState> {
  const parsed = venuePhotoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Elige una foto." };
  }
  const { photo, ...target } = parsed.data;
  // Court photos are Pro.
  if (!(await requireProOrganizer(target.clubSlug, "manage_club"))) {
    return { status: "error", message: NOT_ALLOWED_MESSAGE };
  }
  try {
    await setVenuePhoto({
      ...target,
      image: { bytes: new Uint8Array(await photo.arrayBuffer()), contentType: photo.type },
    });
  } catch (error) {
    if (error instanceof VenueNotFoundError)
      return { status: "error", message: COULD_NOT_SAVE_PHOTO };
    if (error instanceof InvalidLogoTypeError) {
      return { status: "error", message: "Sube una foto JPG, PNG o WebP." };
    }
    if (error instanceof LogoTooLargeError) {
      return { status: "error", message: "La foto puede pesar hasta 2 MB." };
    }
    throw error;
  }
  revalidateVenuePhoto(target.clubSlug);
  return { status: "idle" };
}

/** Takes the court's photo off. Returns an error message, or null when it's gone. */
export async function removeVenuePhotoAction(input: {
  clubSlug: string;
  venueId: string;
}): Promise<string | null> {
  const parsed = removeVenueSchema.safeParse(input);
  if (!parsed.success) return "No se pudo eliminar la foto.";
  if (!(await requireOrganizer(parsed.data.clubSlug, "manage_club"))) {
    return NOT_ALLOWED_MESSAGE;
  }
  try {
    await removeVenuePhoto(parsed.data);
  } catch (error) {
    if (error instanceof VenueNotFoundError) return "No se pudo eliminar la foto.";
    throw error;
  }
  revalidateVenuePhoto(parsed.data.clubSlug);
  return null;
}
