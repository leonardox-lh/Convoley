import { z } from "zod";
import {
  ClubAlreadyOwnedError,
  ClubNotFoundError,
  ClubSlugTakenError,
  InvalidClubSlugError,
  InvalidColorError,
  InvalidContactPhoneError,
  InvalidLogoTypeError,
  InvalidSocialLinkError,
  LogoTooLargeError,
  ReservedClubSlugError,
} from "@/modules/clubs";
import { PhoneNumber } from "@/modules/registrations";

const NAME_MAX_LENGTH = 60;
const DESCRIPTION_MAX_LENGTH = 500;
const LINK_MAX_LENGTH = 200;
// "#rrggbb"; the domain checks the format.
const COLOR_MAX_LENGTH = 7;
const PHONE_MESSAGE = "Escribe el WhatsApp del administrador: 9 dígitos que empiezan con 9.";

/** Empty inputs arrive as "": store them as null. */
const optionalText = (maxLength: number, tooLongMessage: string) =>
  z
    .string()
    .trim()
    .max(maxLength, tooLongMessage)
    .transform((value) => value || null)
    .default(null);

export const clubProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre de tu club.")
    .max(NAME_MAX_LENGTH, `El nombre puede tener hasta ${NAME_MAX_LENGTH} caracteres.`),
  description: optionalText(
    DESCRIPTION_MAX_LENGTH,
    `La descripción puede tener hasta ${DESCRIPTION_MAX_LENGTH} caracteres.`,
  ),
  primaryColor: optionalText(COLOR_MAX_LENGTH, "Elige un color válido."),
  secondaryColor: optionalText(COLOR_MAX_LENGTH, "Elige un color válido."),
  instagramUrl: optionalText(LINK_MAX_LENGTH, "El link de Instagram es demasiado largo."),
  tiktokUrl: optionalText(LINK_MAX_LENGTH, "El link de TikTok es demasiado largo."),
  whatsappUrl: optionalText(LINK_MAX_LENGTH, "El link de WhatsApp es demasiado largo."),
  contactPhone: z
    .string()
    .trim()
    .default("")
    .transform((value, ctx) => {
      if (!value) return null;
      try {
        return PhoneNumber.parse(value).value;
      } catch {
        ctx.addIssue({ code: "custom", message: PHONE_MESSAGE });
        return z.NEVER;
      }
    }),
  // A checkbox: sent as "on" when checked, missing when not.
  isListed: z
    .string()
    .optional()
    .transform((value) => value === "on"),
});

export const newClubSchema = clubProfileSchema;

export const editClubSchema = clubProfileSchema.extend({ clubSlug: z.string().min(1) });

export type ClubFormState = { status: "idle" } | { status: "error"; message: string };

/** The uploaded logo, or null when the file input was left empty. */
export async function logoFromForm(formData: FormData) {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return null;
  return { bytes: new Uint8Array(await file.arrayBuffer()), contentType: file.type };
}

const DOMAIN_ERROR_MESSAGES: [new (...args: never[]) => Error, string][] = [
  [InvalidClubSlugError, "El nombre debe tener entre 3 y 40 letras o números."],
  [ReservedClubSlugError, "Ese nombre no está disponible. Prueba con otro."],
  [ClubSlugTakenError, "Ya existe un club con ese nombre. Prueba con otro."],
  [InvalidColorError, "Elige un color válido."],
  [InvalidContactPhoneError, PHONE_MESSAGE],
  [
    InvalidSocialLinkError,
    "Revisa tus links: Instagram (instagram.com/tuclub), TikTok (tiktok.com/@tuclub) o WhatsApp (chat.whatsapp.com/…).",
  ],
  [LogoTooLargeError, "El logo debe pesar hasta 2 MB."],
  [InvalidLogoTypeError, "El logo debe ser una imagen JPG, PNG o WEBP."],
  [ClubAlreadyOwnedError, "Ya tienes un club. Cada cuenta puede crear solo uno."],
  [ClubNotFoundError, "No encontramos el club."],
];

/** The message to show for a business rule error, or null if the error is unexpected. */
export function domainErrorMessage(error: unknown): string | null {
  return DOMAIN_ERROR_MESSAGES.find(([type]) => error instanceof type)?.[1] ?? null;
}
