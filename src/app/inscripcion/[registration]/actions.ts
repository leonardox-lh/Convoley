"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { listEventSummaries } from "@/modules/events";
import { currentUserId, signIn } from "@/modules/identity";
import {
  InvalidSecurityCodeError,
  MercadoPagoChargeError,
  InvalidVoucherTypeError,
  MAX_VOUCHER_BYTES,
  VoucherTooLargeError,
} from "@/modules/payments";
import {
  AccountRequiredError,
  CancellationNotAllowedError,
  cancelOwnRegistration,
  EventNotOpenError,
  findRegistrationOverview,
  MercadoPagoUnavailableError,
  NoBalanceError,
  NoCreditError,
  NothingToReviewError,
  payWithBalance,
  payWithCredit,
  PaymentNotExpectedError,
  RegistrationNotFoundError,
  replaceOwnVoucher,
  startMercadoPagoPayment,
  submitVoucher,
  withdrawOwnVoucher,
} from "@/modules/registrations";
import { rejectionMessage } from "./mercado-pago-messages";
import { PAYER_NOTE_MAX_LENGTH } from "./payer-note";

export type VoucherState = { status: "idle" } | { status: "error"; message: string };

const SECURITY_CODE_MESSAGE = "El código de seguridad son solo números (3 en Yape).";

const voucherSchema = z.object({
  registrationId: z.string().min(1),
  // Same rule as the payments module, checked first so a bad code doesn't upload the image.
  yapeSecurityCode: z
    .string()
    .trim()
    .regex(/^(\d{3,6})?$/, SECURITY_CODE_MESSAGE)
    .optional(),
  payerNote: z
    .string()
    .trim()
    .max(PAYER_NOTE_MAX_LENGTH, `El mensaje puede tener hasta ${PAYER_NOTE_MAX_LENGTH} letras.`)
    .optional(),
});

const ERROR_MESSAGES: [new (...args: never[]) => Error, string][] = [
  [InvalidVoucherTypeError, "Sube una imagen JPG, PNG o WebP (la captura de tu pago)."],
  [VoucherTooLargeError, "La imagen debe pesar hasta 5 MB."],
  [InvalidSecurityCodeError, SECURITY_CODE_MESSAGE],
  [PaymentNotExpectedError, "Esta inscripción no tiene un pago pendiente. Recarga la página."],
  [EventNotOpenError, "Esta convocatoria ya no recibe pagos."],
  [RegistrationNotFoundError, "No encontramos tu inscripción."],
  [AccountRequiredError, "Entra con la cuenta de Google con la que te inscribiste."],
  [NothingToReviewError, "El organizador ya revisó tu captura. Recarga la página."],
];

/** Validated fields and screenshot, shared by the first upload and a change. */
type VoucherForm =
  | { error: string }
  | {
      registrationId: string;
      image: { bytes: Uint8Array; contentType: string };
      yapeSecurityCode: string | null;
      payerNote: string | null;
    };

async function parseVoucherForm(formData: FormData): Promise<VoucherForm> {
  const parsed = voucherSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const file = formData.get("voucher");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Elige la captura de tu pago." };
  }
  if (file.size > MAX_VOUCHER_BYTES) return { error: "La imagen debe pesar hasta 5 MB." };
  return {
    registrationId: parsed.data.registrationId,
    image: { bytes: new Uint8Array(await file.arrayBuffer()), contentType: file.type },
    yapeSecurityCode: parsed.data.yapeSecurityCode || null,
    payerNote: parsed.data.payerNote || null,
  };
}

const knownErrorMessage = (error: unknown) =>
  ERROR_MESSAGES.find(([type]) => error instanceof type)?.[1];

export async function submitVoucherAction(
  _previous: VoucherState,
  formData: FormData,
): Promise<VoucherState> {
  const voucher = await parseVoucherForm(formData);
  if ("error" in voucher) return { status: "error", message: voucher.error };
  try {
    await submitVoucher(voucher);
  } catch (error) {
    const message = knownErrorMessage(error);
    if (message) return { status: "error", message };
    throw error;
  }
  showPaidRegistration(voucher.registrationId, "enviado");
}

/** The player sends another screenshot while the first still waits for review. */
export async function replaceVoucherAction(
  _previous: VoucherState,
  formData: FormData,
): Promise<VoucherState> {
  const voucher = await parseVoucherForm(formData);
  if ("error" in voucher) return { status: "error", message: voucher.error };
  try {
    await replaceOwnVoucher({ ...voucher, signedInUserId: await currentUserId() });
  } catch (error) {
    const message = knownErrorMessage(error);
    if (message) return { status: "error", message };
    throw error;
  }
  showPaidRegistration(voucher.registrationId, "enviado");
}

/** The player takes back a screenshot still waiting (a wrong photo); returns an error or null. */
export async function withdrawVoucherAction(registrationId: string): Promise<string | null> {
  const id = z.string().min(1).safeParse(registrationId);
  if (!id.success) return "No encontramos tu inscripción.";
  try {
    await withdrawOwnVoucher({ registrationId: id.data, signedInUserId: await currentUserId() });
  } catch (error) {
    const message = knownErrorMessage(error);
    if (message) return message;
    throw error;
  }
  revalidatePath("/", "layout");
  return null;
}

export type CreditState = { status: "idle" } | { status: "error"; message: string };

const creditSchema = z.object({ registrationId: z.string().min(1) });

/** HU-27: the player uses one date of their plan instead of paying. */
export async function payWithCreditAction(
  _previous: CreditState,
  formData: FormData,
): Promise<CreditState> {
  const parsed = creditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos tu inscripción." };
  try {
    await payWithCredit({
      registrationId: parsed.data.registrationId,
      signedInUserId: await currentUserId(),
    });
  } catch (error) {
    if (error instanceof NoCreditError) {
      return {
        status: "error",
        message: "Ya no tienes fechas disponibles para esta convocatoria.",
      };
    }
    const known = ERROR_MESSAGES.find(([type]) => error instanceof type);
    if (known) return { status: "error", message: known[1] };
    throw error;
  }
  showPaidRegistration(parsed.data.registrationId, "pagado");
}

/** HU-30: the player's balance in favor pays the whole price. */
export async function payWithBalanceAction(
  _previous: CreditState,
  formData: FormData,
): Promise<CreditState> {
  const parsed = creditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos tu inscripción." };
  try {
    await payWithBalance({
      registrationId: parsed.data.registrationId,
      signedInUserId: await currentUserId(),
    });
  } catch (error) {
    if (error instanceof NoBalanceError) {
      return { status: "error", message: "Tu saldo a favor ya no alcanza para esta convocatoria." };
    }
    const known = ERROR_MESSAGES.find(([type]) => error instanceof type);
    if (known) return { status: "error", message: known[1] };
    throw error;
  }
  showPaidRegistration(parsed.data.registrationId, "pagado");
}

export type MercadoPagoPayState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "pending" }
  | { status: "refunded"; message: string };

const mercadoPagoSchema = z.object({
  registrationId: z.string().min(1),
  token: z.string().min(1, "No se pudo leer tu medio de pago. Inténtalo de nuevo."),
  paymentMethodId: z.string().min(1).max(40),
  installments: z.coerce.number().int().min(1).max(36).default(1),
  issuerId: z.string().max(40).optional(),
  payerEmail: z.email("Escribe un correo válido: Mercado Pago te envía ahí el comprobante."),
});

const MERCADO_PAGO_ERRORS: [new (...args: never[]) => Error, string][] = [
  [PaymentNotExpectedError, "Esta inscripción no tiene un pago pendiente. Recarga la página."],
  [EventNotOpenError, "Esta convocatoria ya no recibe pagos."],
  [RegistrationNotFoundError, "No encontramos tu inscripción."],
  [MercadoPagoUnavailableError, "Este club no recibe pagos con Mercado Pago. Sube tu captura."],
  [MercadoPagoChargeError, "No pudimos comunicarnos con Mercado Pago. Inténtalo en un momento."],
];

/** HU-19: charge the Yape or card token on the organizer's Mercado Pago account. */
export async function payWithMercadoPagoAction(
  _previous: MercadoPagoPayState,
  formData: FormData,
): Promise<MercadoPagoPayState> {
  const parsed = mercadoPagoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { registrationId, issuerId, ...payment } = parsed.data;

  let outcome: Awaited<ReturnType<typeof startMercadoPagoPayment>>;
  try {
    outcome = await startMercadoPagoPayment({
      registrationId,
      ...payment,
      issuerId: issuerId || null,
    });
  } catch (error) {
    const known = MERCADO_PAGO_ERRORS.find(([type]) => error instanceof type);
    if (known) return { status: "error", message: known[1] };
    throw error;
  }

  if (outcome.result === "rejected") {
    return { status: "error", message: rejectionMessage(outcome.statusDetail) };
  }
  if (outcome.result === "pending") return { status: "pending" };
  if (outcome.settlement === "refund_to_waitlist") {
    return {
      status: "refunded",
      message:
        "Pagaste justo cuando se llenó el último cupo: te devolvimos el dinero y quedaste en la lista de espera.",
    };
  }
  if (outcome.settlement === "refund") {
    return {
      status: "refunded",
      message: "Este pago no se pudo usar y te lo devolvimos automáticamente.",
    };
  }
  showPaidRegistration(registrationId, "pagado");
}

export type CancelState = { status: "idle" } | { status: "error"; message: string };

const CANCEL_ERRORS: [new (...args: never[]) => Error, string][] = [
  [CancellationNotAllowedError, "Ya no puedes cancelar esta inscripción."],
  [EventNotOpenError, "Esta convocatoria ya no acepta cambios."],
  [RegistrationNotFoundError, "No encontramos tu inscripción."],
];

/** HU-29: the player frees their seat from their private link. */
export async function cancelOwnRegistrationAction(
  _previous: CancelState,
  formData: FormData,
): Promise<CancelState> {
  const parsed = creditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "No encontramos tu inscripción." };
  let result: string;
  try {
    result = await cancelOwnRegistration(parsed.data.registrationId);
  } catch (error) {
    const known = CANCEL_ERRORS.find(([type]) => error instanceof type);
    if (known) return { status: "error", message: known[1] };
    throw error;
  }
  // Back to the event they left, where the toast says what happened to their payment.
  const registration = await findRegistrationOverview(parsed.data.registrationId);
  const [event] = registration ? await listEventSummaries([registration.eventId]) : [];
  if (!event) redirect(`/inscripcion/${encodeURIComponent(parsed.data.registrationId)}`);
  redirect(`/${event.clubSlug}/convocatoria/${event.id}?cancelado=${result}`);
}

/** HU-27/HU-30: plan and balance need the sign-up's Google account; come back here after. */
export async function signInToUseFundsAction(formData: FormData): Promise<void> {
  const { registrationId } = creditSchema.parse(Object.fromEntries(formData));
  await signIn("google", { redirectTo: `/inscripcion/${encodeURIComponent(registrationId)}` });
}

/**
 * After paying, the sign-up page replaces the payment form in the history (back goes to the
 * event, not to "sube tu captura" again) and every cached page drops the old "Pendiente de pago".
 */
function showPaidRegistration(registrationId: string, flag: "enviado" | "pagado"): never {
  revalidatePath("/", "layout");
  redirect(`/inscripcion/${encodeURIComponent(registrationId)}?${flag}=1`, RedirectType.replace);
}
