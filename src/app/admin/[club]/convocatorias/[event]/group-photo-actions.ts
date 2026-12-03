"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { InvalidLogoTypeError, LogoTooLargeError, MAX_LOGO_BYTES } from "@/modules/clubs";
import { EventNotFoundError, EventNotStartedError, setGroupPhoto } from "@/modules/events";
import { NOT_ALLOWED_MESSAGE } from "../event-form-schema";
import { requireOrganizerToEdit } from "../../require-organizer";

type GroupPhotoState = { status: "idle" } | { status: "error"; message: string };

const groupPhotoSchema = z.object({
  clubSlug: z.string().min(1),
  eventId: z.string().min(1),
  photo: z
    .instanceof(File, { message: "Elige una foto." })
    .refine((file) => file.size > 0, "Elige una foto.")
    .refine((file) => file.size <= MAX_LOGO_BYTES, "La foto puede pesar hasta 2 MB."),
});

/** HU-49: the photo of everyone who came, shown on the public event page. */
export async function uploadGroupPhotoAction(
  _previous: GroupPhotoState,
  formData: FormData,
): Promise<GroupPhotoState> {
  const parsed = groupPhotoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Elige una foto." };
  }
  const { photo, ...target } = parsed.data;
  if (!(await requireOrganizerToEdit(target.clubSlug, "run_game_day"))) {
    return { status: "error", message: NOT_ALLOWED_MESSAGE };
  }
  try {
    await setGroupPhoto({
      ...target,
      image: { bytes: new Uint8Array(await photo.arrayBuffer()), contentType: photo.type },
    });
  } catch (error) {
    if (error instanceof EventNotStartedError) {
      return { status: "error", message: "Podrás subir la foto cuando empiece la convocatoria." };
    }
    if (error instanceof EventNotFoundError)
      return { status: "error", message: NOT_ALLOWED_MESSAGE };
    if (error instanceof InvalidLogoTypeError) {
      return { status: "error", message: "Sube una foto JPG, PNG o WebP." };
    }
    if (error instanceof LogoTooLargeError) {
      return { status: "error", message: "La foto puede pesar hasta 2 MB." };
    }
    throw error;
  }
  revalidatePath(`/admin/${target.clubSlug}/convocatorias/${target.eventId}`);
  revalidatePath(`/${target.clubSlug}/convocatoria/${target.eventId}`);
  return { status: "idle" };
}
