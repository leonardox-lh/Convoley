import type { Metadata } from "next";
import { ArrowLeft, CalendarDays, CheckCircle2, XCircle } from "lucide-react";
import { PageHeadingLoading } from "@/components/page-heading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormMessage } from "@/components/form";
import { formatDateInLima, formatTimeInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { listEventSummaries } from "@/modules/events";
import { clubLogoPath, findClubBySlug, getClubProfile, serviceFeeFor } from "@/modules/clubs";
import { HERO_TILE_CLASS, HERO_TITLE_CLASS, PanelHero } from "../../admin/[club]/panel-hero";
import { currentUserId, isGoogleSignInEnabled } from "@/modules/identity";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  findLastVoucherRejection,
  getMercadoPagoStatus,
  isMercadoPagoConfigured,
  listApprovedVoucherKeys,
  listVouchersInReview,
  MAX_VOUCHER_BYTES,
  signVoucherPath,
} from "@/modules/payments";
import { getBalance, getCreditBalance } from "@/modules/plans";
import { findRegistrationOverview } from "@/modules/registrations";
import { cancellationOutcome } from "./cancellation-outcome";
import { PaymentInstructions } from "../../[club]/convocatoria/[event]/payment-instructions";
import { loadPaymentInfo } from "../../payment-info";
import {
  REGISTRATION_STATUS_BADGE_CLASSES,
  REGISTRATION_STATUS_LABELS,
} from "../../registration-status";
import {
  payWithBalanceAction,
  payWithCreditAction,
  payWithMercadoPagoAction,
  signInToUseFundsAction,
  submitVoucherAction,
} from "./actions";
import { CancelRegistrationForm } from "./cancel-form";
import { CheckInQr } from "./check-in-qr";
import { PAYER_NOTE_MAX_LENGTH } from "./payer-note";
import { PayWithCreditForm } from "./pay-with-credit-form";
import { PlanThumb } from "../../plan-thumb";
import { MercadoPagoCheckout } from "./mercado-pago-checkout";
import { OwnVoucher } from "./own-voucher";
import { PaymentSteps } from "./payment-steps";
import { VoucherForm } from "./voucher-form";

// A private link: keep it out of search engines and link previews' indexes.
export const metadata: Metadata = {
  title: "Mi inscripción · Convoley",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/inscripcion/[registration]">;

/** The player's own sign-up (HU-14): status, waitlist place, how to pay and the voucher upload. */
export default function RegistrationPage(props: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-4 pb-8">
      <Suspense fallback={<PageHeadingLoading />}>
        <RegistrationContent {...props} />
      </Suspense>
    </main>
  );
}

async function RegistrationContent({ params, searchParams }: Props) {
  const registration = await findRegistrationOverview((await params).registration);
  if (!registration) notFound();
  const [event] = await listEventSummaries([registration.eventId]);
  if (!event) notFound();
  const { enviado, pagado } = await searchParams;
  // HU-21: an ended reservation no longer holds the seat, even before a sign-up releases it.
  const reservationEnded =
    registration.status === "pending_payment" &&
    registration.reservedUntil !== null &&
    registration.reservedUntil <= new Date();
  const awaitingPayment =
    registration.status === "pending_payment" && event.status !== "cancelled" && !reservationEnded;
  const mercadoPago = awaitingPayment
    ? await mercadoPagoCheckout(event.clubSlug, event.priceCents)
    : null;
  // HU-27/HU-30: plan and balance belong to a Google account, so only that signed-in account
  // sees and spends them; guests and other sessions don't.
  const ownerId =
    registration.userId !== null && registration.userId === (await currentUserId())
      ? registration.userId
      : null;
  const credits =
    awaitingPayment && ownerId
      ? await getCreditBalance({ player: { clubId: event.clubId, userId: ownerId }, event })
      : { remaining: 0, enough: false, plan: null };
  // HU-30: balance kept from a cancellation pays only the whole price.
  const balanceCents =
    awaitingPayment && ownerId && event.priceCents > 0
      ? await getBalance({ clubId: event.clubId, userId: ownerId })
      : 0;
  const club = await getClubProfile(event.clubSlug);
  // Only the registration's own account sees its screenshot: the link travels through WhatsApp.
  const ownVoucherUrl = ownerId ? await findOwnVoucherUrl(registration) : null;
  const canSignInForFunds =
    awaitingPayment && registration.userId !== null && !ownerId && isGoogleSignInEnabled;

  return (
    <>
      {/* The event's hero layout: title and "Convocatoria" tile on the left, the club logo on the right. */}
      <PanelHero
        club={{
          name: event.clubName,
          logoSrc: club?.logoKey ? clubLogoPath(club.logoKey) : null,
          primaryColor: club?.primaryColor ?? null,
        }}
        className="-mx-4 -mt-4 sm:mx-0 sm:mt-0"
      >
        <h1 className={cn(HERO_TITLE_CLASS, "first-letter:uppercase")}>
          <Link href={`/${event.clubSlug}/convocatoria/${event.id}`} className="hover:underline">
            {event.title}
          </Link>
        </h1>
        <div className={cn(HERO_TILE_CLASS, "items-center gap-2")}>
          <CalendarDays className="size-5 shrink-0" aria-hidden />
          <span className="text-sm font-bold">Convocatoria</span>
        </div>
      </PanelHero>
      <div className="flex items-center justify-between gap-3 text-sm">
        <p>
          Nombre:{" "}
          <span className="font-medium">
            {registration.firstName} {registration.lastName}
          </span>
        </p>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
            REGISTRATION_STATUS_BADGE_CLASSES[registration.status],
          )}
        >
          {REGISTRATION_STATUS_LABELS[registration.status]}
        </span>
      </div>
      {/* Free events and the waitlist have no payment to follow. */}
      {event.priceCents > 0 &&
        !reservationEnded &&
        (registration.status === "pending_payment" ||
          registration.status === "in_review" ||
          registration.status === "paid") && <PaymentSteps status={registration.status} />}
      {pagado && registration.status === "paid" && (
        <FormMessage tone="ok">¡Pago confirmado! Ya estás en la lista.</FormMessage>
      )}
      {enviado && (
        <FormMessage tone="ok">
          ¡Recibimos tu captura! El organizador la revisará pronto.
        </FormMessage>
      )}
      {registration.waitlistPosition !== null && (
        <p className="text-sm">
          Estás en el puesto <span className="font-semibold">{registration.waitlistPosition}</span>{" "}
          de la lista de espera. Si se libera un cupo, pasas automáticamente y te toca pagar.
        </p>
      )}
      {reservationEnded && (
        <FormMessage tone="error">
          Se venció tu reserva de 10 minutos y el cupo se liberó.{" "}
          <Link href={`/${event.clubSlug}/convocatoria/${event.id}`} className="underline">
            Vuelve a inscribirte
          </Link>{" "}
          si aún hay cupo.
        </FormMessage>
      )}
      {registration.status === "in_review" && (
        <p className="text-sm text-zinc-500">El organizador está revisando tu pago.</p>
      )}
      {ownVoucherUrl && (
        <OwnVoucher
          registrationId={registration.id}
          imageUrl={ownVoucherUrl}
          editable={registration.status === "in_review"}
          maxBytes={MAX_VOUCHER_BYTES}
          noteMaxLength={PAYER_NOTE_MAX_LENGTH}
        />
      )}
      {registration.status !== "waitlisted" &&
        registration.status !== "cancelled" &&
        !reservationEnded &&
        event.status !== "cancelled" && (
          <CheckInQr
            clubSlug={event.clubSlug}
            eventId={event.id}
            registrationId={registration.id}
          />
        )}
      {canSignInForFunds && (
        <form action={signInToUseFundsAction} className="flex flex-col gap-2 text-sm">
          <input type="hidden" name="registrationId" value={registration.id} />
          <p className="text-zinc-500">
            ¿Tienes un plan o saldo a favor? Entra con Google para usarlo.
          </p>
          <Button type="submit" variant="outline">
            Entrar con Google
          </Button>
        </form>
      )}
      {credits.plan ? (
        // The plan that pays this event, as the player knows it: photo, dates left and expiry.
        <section
          aria-label="Mi plan"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 p-4 dark:border-emerald-900"
        >
          <div className="flex gap-3">
            <PlanThumb url={credits.plan.imageKey && clubLogoPath(credits.plan.imageKey)} />
            <div className="flex min-w-0 flex-col gap-1 text-sm">
              <p className="font-semibold">{credits.plan.name}</p>
              <p>
                {credits.plan.creditsRemaining === null
                  ? "Fechas ilimitadas"
                  : `Te ${credits.plan.creditsRemaining === 1 ? "queda" : "quedan"} ${datesText(credits.plan.creditsRemaining)}`}
              </p>
              <p className="text-muted-foreground">
                {credits.plan.expiresAt
                  ? `Vence el ${formatDateInLima(credits.plan.expiresAt)}`
                  : "Sin vencimiento"}
              </p>
            </div>
          </div>
          <PayWithCreditForm
            registrationId={registration.id}
            action={payWithCreditAction}
            label={`Usar ${datesText(event.planCreditCost)} de mi plan`}
          />
        </section>
      ) : (
        credits.remaining !== 0 && (
          <p className="rounded-2xl border border-emerald-200 p-4 text-sm text-muted-foreground dark:border-emerald-900">
            Tienes {credits.remaining === null ? "fechas" : datesText(credits.remaining)} de tu
            plan, pero esta convocatoria descuenta {datesText(event.planCreditCost)} y no te
            alcanzan, así que págala abajo como siempre.
          </p>
        )
      )}
      {balanceCents >= event.priceCents && balanceCents > 0 && (
        <section className="flex flex-col gap-3 rounded-lg border border-emerald-200 p-4 dark:border-emerald-900">
          <p className="text-sm">
            Tienes {formatSoles(balanceCents)} de saldo a favor en este club.
          </p>
          <PayWithCreditForm
            registrationId={registration.id}
            action={payWithBalanceAction}
            label={`Pagar ${formatSoles(event.priceCents)} con mi saldo`}
          />
        </section>
      )}
      {awaitingPayment && mercadoPago && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Paga con Yape o tarjeta</h2>
          {registration.reservedUntil && (
            <p className="text-sm">
              Tu cupo está reservado hasta las{" "}
              <span className="font-semibold">{formatTimeInLima(registration.reservedUntil)}</span>.
              Si no pagas antes, se libera para otro jugador.
            </p>
          )}
          {mercadoPago.serviceFeeCents > 0 && (
            <dl className="grid grid-cols-2 gap-1 text-sm">
              <dt>Precio</dt>
              <dd className="text-right">{formatSoles(event.priceCents)}</dd>
              <dt>Cargo por servicio</dt>
              <dd className="text-right">{formatSoles(mercadoPago.serviceFeeCents)}</dd>
              <dt className="font-semibold">Total</dt>
              <dd className="text-right font-semibold">
                {formatSoles(event.priceCents + mercadoPago.serviceFeeCents)}
              </dd>
            </dl>
          )}
          <MercadoPagoCheckout
            action={payWithMercadoPagoAction}
            hidden={{ registrationId: registration.id }}
            publicKey={mercadoPago.publicKey}
            amountCents={event.priceCents + mercadoPago.serviceFeeCents}
          />
          <details className="text-sm">
            <summary className="cursor-pointer text-zinc-500">
              ¿Ya le pagaste al organizador por fuera? Sube tu captura
            </summary>
            <div className="mt-3 flex flex-col gap-4">
              <RejectionNotice registrationId={registration.id} />
              <PaymentInstructions info={await loadPaymentInfo(event.clubSlug, event.priceCents)} />
              <VoucherForm
                action={submitVoucherAction}
                hidden={{ registrationId: registration.id }}
                maxBytes={MAX_VOUCHER_BYTES}
                noteMaxLength={PAYER_NOTE_MAX_LENGTH}
              />
            </div>
          </details>
        </section>
      )}
      {awaitingPayment && !mercadoPago && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Paga y sube tu captura</h2>
          <RejectionNotice registrationId={registration.id} />
          <PaymentInstructions info={await loadPaymentInfo(event.clubSlug, event.priceCents)} />
          <VoucherForm
            action={submitVoucherAction}
            hidden={{ registrationId: registration.id }}
            maxBytes={MAX_VOUCHER_BYTES}
            noteMaxLength={PAYER_NOTE_MAX_LENGTH}
          />
        </section>
      )}
      {/* Paid or cancelled: the outcome, big and centered, so nothing is left to wonder. */}
      {registration.status === "paid" && (
        <p className="flex items-center justify-center gap-2 py-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-8" aria-hidden />
          Pagado
        </p>
      )}
      {registration.status === "cancelled" && (
        <p className="flex items-center justify-center gap-2 py-2 text-2xl font-bold text-muted-foreground">
          <XCircle className="size-8" aria-hidden />
          Cancelado
        </p>
      )}
      {event.status !== "cancelled" && (
        <CancelSection registrationId={registration.id} priceCents={event.priceCents} />
      )}
      {/* Nothing left to do here once paid or sent: a clear way back to the event. */}
      {!awaitingPayment && (
        <Link
          href={`/${event.clubSlug}/convocatoria/${event.id}`}
          className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 gap-1.5" })}
        >
          <ArrowLeft aria-hidden />
          Volver a la convocatoria
        </Link>
      )}
    </>
  );
}

/** HU-29: "¿No puedes ir?", with what the player keeps under the club's policy (HU-30). */
async function CancelSection(props: { registrationId: string; priceCents: number }) {
  const outcome = await cancellationOutcome(props.registrationId, props.priceCents);
  if (!outcome) return null;
  return (
    <section className="flex flex-col gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
      <h2 className="text-lg font-semibold">¿No puedes ir?</h2>
      <CancelRegistrationForm registrationId={props.registrationId} outcome={outcome} />
    </section>
  );
}

/** The club's Mercado Pago public key, when it takes Yape or card payments (HU-19). */
async function mercadoPagoCheckout(clubSlug: string, priceCents: number) {
  if (!isMercadoPagoConfigured()) return null;
  const club = await findClubBySlug(clubSlug);
  const status = club && (await getMercadoPagoStatus(club.id));
  if (!club || !status) return null;
  // HU-22: the same fee the charge adds, shown before paying.
  return { ...status, serviceFeeCents: await serviceFeeFor(club.id, priceCents) };
}

/** The player's screenshot waiting for review or already approved, as a signed path. */
async function findOwnVoucherUrl(registration: { id: string; status: string }) {
  const key =
    registration.status === "in_review"
      ? (await listVouchersInReview([registration.id])).get(registration.id)?.proofFileKey
      : registration.status === "paid"
        ? (await listApprovedVoucherKeys([registration.id])).get(registration.id)
        : null;
  return key ? signVoucherPath(key) : null;
}

/** After a rejection the player is back to "pending payment": tell them why (HU-15). */
async function RejectionNotice({ registrationId }: { registrationId: string }) {
  const reason = await findLastVoucherRejection({ registrationId });
  if (!reason) return null;
  return <FormMessage tone="error">{`Tu captura anterior fue rechazada: ${reason}`}</FormMessage>;
}

const datesText = (count: number) => `${count} ${count === 1 ? "fecha" : "fechas"}`;
