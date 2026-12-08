import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DollarSign, Info } from "lucide-react";
import { PhotoViewer } from "@/components/photo-viewer";
import { VolleyballLoader } from "@/components/volleyball";

import { clubLogoPath } from "@/modules/clubs";
import {
  listEventSummaries,
  teamSize,
  type CancellationOutcome,
  type EventStatus,
} from "@/modules/events";
import { currentUserId, getPlayerProfile, SIGN_IN_PATH } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "../../../ingresar/sign-in-with-password";
import {
  acceptsWaitlist,
  buildRoster,
  findLastPlayerChoices,
  getEditableOwnDetails,
  isOpenForRegistration,
  listEventRegistrations,
  listPlayerRegistrations,
} from "@/modules/registrations";
import { loadEventPreview, shareDescription } from "./event-preview";
import { loadPaymentInfo } from "../../../payment-info";
import { MyRegistration } from "./my-registration";
import { cancellationOutcome } from "../../../inscripcion/[registration]/cancellation-outcome";
import { RegistrationForm } from "./registration-form";
import { PlayerDetailsTrigger, type PlayerDetails } from "../../../player-details";
import { CANCELLED_MESSAGES, isCancellationResult } from "./cancellation-messages";
import { CancelledToast } from "./cancelled-toast";
import { JUST_REGISTERED_PARAM } from "./just-registered";
import { findPlanOffer } from "./plan-offer";
import { getCreditBalance } from "@/modules/plans";
import { PlanOfferModal } from "./plan-offer-modal";
import { loadPositionAvailability } from "../../../position-availability";
import { PositionSummary } from "../../../position-summary";

// No notice for "full": the seats badge already says so.
const STATUS_NOTICES: Partial<Record<EventStatus, string>> = {
  closed: "Inscripciones cerradas",
  cancelled: "Convocatoria cancelada",
};

const CANCELLATION_NOTES: Record<CancellationOutcome, string> = {
  refund: "Si ya pagaste, el organizador te devolverá tu dinero.",
  balance: "Si ya pagaste, tu pago queda como saldo a favor para otra convocatoria del club.",
};

type Params = PageProps<"/[club]/convocatoria/[event]">["params"];

// Title and description WhatsApp shows with the link (HU-11); the image is opengraph-image.tsx.
export async function generateMetadata({
  params,
}: PageProps<"/[club]/convocatoria/[event]">): Promise<Metadata> {
  const { club, event: eventId } = await params;
  const event = await loadEventPreview(club, eventId);
  if (!event) return {};
  const title = `${event.title} · ${event.clubName}`;
  const description = shareDescription(event);
  return {
    title: `${title} · Vóley en Lima`,
    description,
    alternates: { canonical: `/${club}/convocatoria/${eventId}` },
    openGraph: { title, description, type: "website" },
  };
}

export default function PublicEventPage({
  params,
  searchParams,
}: PageProps<"/[club]/convocatoria/[event]">) {
  return (
    <main className="flex flex-col gap-5">
      <Suspense fallback={<VolleyballLoader />}>
        <PublicEventContent params={params} />
        <CancelledNotice searchParams={searchParams} />
        <PlanReminder params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** HU-29: after the player cancels from their sign-up page, they land back here. */
async function CancelledNotice({
  searchParams,
}: {
  searchParams: PageProps<"/[club]/convocatoria/[event]">["searchParams"];
}) {
  const { cancelado } = await searchParams;
  // Always rendered, so the toast keeps its message when a refresh drops the param.
  return (
    <CancelledToast
      message={isCancellationResult(cancelado) ? CANCELLED_MESSAGES[cancelado] : null}
    />
  );
}

/** Whether the player has dates of a plan valid for this event, used or not by its cost. */
async function hasPlanFor(eventId: string, userId: string) {
  const [event] = await listEventSummaries([eventId]);
  if (!event) return false;
  const { remaining } = await getCreditBalance({ player: { clubId: event.clubId, userId }, event });
  return remaining !== 0;
}

/** HU-50: right after signing up, the player's plan that pays this event, if they have one. */
async function PlanReminder({
  params,
  searchParams,
}: Pick<PageProps<"/[club]/convocatoria/[event]">, "params" | "searchParams">) {
  if (!(await searchParams)[JUST_REGISTERED_PARAM]) return null;
  const userId = await currentUserId();
  if (!userId) return null;
  const { event: eventId } = await params;
  const registration = (await listPlayerRegistrations(userId)).find(
    (row) => row.eventId === eventId && row.status === "pending_payment",
  );
  const offer = registration && (await findPlanOffer(eventId, userId));
  if (!registration || !offer) return null;
  return <PlanOfferModal registrationId={registration.id} offer={offer} />;
}

async function PublicEventContent({ params }: { params: Params }) {
  const { club, event: eventId } = await params;
  const event = await loadEventPreview(club, eventId);
  if (!event) notFound();
  const now = new Date();
  const waitlistOnly = acceptsWaitlist(event, now);
  const userId = await currentUserId();
  const [profile, lastSignUp, ownRegistrations] = userId
    ? await Promise.all([
        getPlayerProfile(userId),
        findLastPlayerChoices(userId),
        listPlayerRegistrations(userId),
      ])
    : [null, null, []];
  // Cancelled sign-ups are already left out: those players may sign up again.
  const myRegistration = ownRegistrations.find((row) => row.eventId === event.id) ?? null;
  const positions = event.status === "cancelled" ? null : await loadPositionAvailability(event);
  // Mi perfil wins; the last sign-up fills what the profile leaves empty.
  const lastChoices = profile
    ? {
        position: profile.position ?? lastSignUp?.position ?? null,
        level: profile.level ?? lastSignUp?.level ?? null,
        gender: profile.gender ?? lastSignUp?.gender ?? null,
      }
    : lastSignUp;
  const notice = STATUS_NOTICES[event.status];
  const cancellationNote =
    event.status === "cancelled" && event.cancellationOutcome
      ? CANCELLATION_NOTES[event.cancellationOutcome]
      : null;

  return (
    <>
      {event.groupPhotoKey && (
        <figure className="flex flex-col gap-2">
          <PhotoViewer
            src={clubLogoPath(event.groupPhotoKey)}
            alt="Foto de todos los que jugaron"
            className="w-full rounded-2xl object-cover"
          />
          <figcaption className="text-center text-sm text-muted-foreground">
            ¡Gracias a todos los que vinieron!
          </figcaption>
        </figure>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300"
        >
          <p className="font-medium">{notice}</p>
          {cancellationNote && <p>{cancellationNote}</p>}
        </div>
      )}
      {userId && (event.planCreditCost ?? 1) > 1 && (await hasPlanFor(event.id, userId)) && (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          Si pagas con tu plan, esta convocatoria descuenta{" "}
          <span className="font-semibold">{event.planCreditCost} fechas</span>.
        </p>
      )}
      {event.rules && (
        <section className="flex gap-3 rounded-2xl bg-primary/5 p-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">Del organizador</span>
            <p className="whitespace-pre-line text-muted-foreground">{event.rules}</p>
          </div>
        </section>
      )}
      {positions && event.teamStructure && (
        <PositionSummary
          positions={positions}
          teams={event.capacity / teamSize(event.teamStructure)}
        />
      )}
      {event.showRoster && event.status !== "cancelled" && (
        <PublicRoster eventId={event.id} capacity={event.capacity} />
      )}
      {myRegistration ? (
        <MyRegistration
          registration={myRegistration}
          paymentInfo={await loadPaymentInfo(club, event.priceCents)}
          editableDetails={await getEditableOwnDetails(myRegistration.id)}
          isMixed={event.category === "mixed"}
          cancellationOutcome={
            event.status === "cancelled"
              ? null
              : await cancellationOutcome(myRegistration.id, event.priceCents)
          }
        />
      ) : (
        (isOpenForRegistration(event, now) || waitlistOnly) && (
          <RegistrationForm
            waitlistOnly={waitlistOnly}
            paymentInfo={await loadPaymentInfo(club, event.priceCents)}
            eventId={event.id}
            profile={profile}
            lastChoices={lastChoices}
            signInHref={`${SIGN_IN_PATH}?${new URLSearchParams({ [RETURN_PATH_PARAM]: `/${club}/convocatoria/${event.id}` })}`}
            isMixed={event.category === "mixed"}
            positions={positions}
          />
        )
      )}
    </>
  );
}

/** Who signed up, when the organizer made the list public: full names, cut with … only if too long. */
async function PublicRoster({ eventId, capacity }: { eventId: string; capacity: number }) {
  const roster = buildRoster(await listEventRegistrations({ eventId }));
  return (
    <section aria-labelledby="roster-heading" className="flex flex-col gap-2">
      <h2 id="roster-heading" className="flex items-center justify-between text-lg font-semibold">
        Inscritos
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-semibold text-primary">
          {roster.players.length}/{capacity}
        </span>
      </h2>
      {roster.players.length === 0 ? (
        <p className="text-sm text-zinc-500">Todavía no hay inscritos. ¡Sé el primero!</p>
      ) : (
        <RosterGrid players={roster.players} />
      )}
      {roster.waitlist.length > 0 && (
        <>
          <h3
            id="waitlist-heading"
            className="mt-2 flex items-center justify-between text-lg font-semibold"
          >
            En espera
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {roster.waitlist.length}
            </span>
          </h3>
          <RosterGrid players={roster.waitlist} waitlist aria-labelledby="waitlist-heading" />
        </>
      )}
    </section>
  );
}

// The number's color tells chico from chica, so the name keeps the whole tile.
const NUMBER_COLOR = {
  male: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  female: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
  none: "bg-primary/10 text-primary",
} as const;
const GENDER_LABEL = { male: "chico", female: "chica" } as const;

/** Two-column tiles: number badge colored by gender and the name in one line. The waitlist is E1, E2… */
function RosterGrid(props: {
  players: (PlayerDetails & { number: number; paid?: boolean })[];
  waitlist?: boolean;
  "aria-labelledby"?: string;
}) {
  const males = props.players.filter((player) => player.gender === "male").length;
  const females = props.players.filter((player) => player.gender === "female").length;
  return (
    <>
      {!props.waitlist && males + females > 0 && (
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span aria-hidden className="size-2.5 rounded-full bg-sky-500" />
            {males} {males === 1 ? "chico" : "chicos"}
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden className="size-2.5 rounded-full bg-pink-500" />
            {females} {females === 1 ? "chica" : "chicas"}
          </span>
        </p>
      )}
      <ol aria-labelledby={props["aria-labelledby"]} className="grid grid-cols-2 gap-1.5">
        {props.players.map((player) => {
          const gender =
            player.gender === "male" || player.gender === "female" ? player.gender : null;
          const number = props.waitlist ? `E${player.number}` : String(player.number);
          return (
            <li key={player.number} className="min-w-0">
              <PlayerDetailsTrigger
                player={player}
                className="relative flex w-full min-w-0 items-center gap-1.5 rounded-lg border bg-card py-1.5 pr-2 pl-1.5 text-sm transition-colors hover:border-primary/40"
              >
                <span
                  aria-label={gender ? `${number}, ${GENDER_LABEL[gender]}` : number}
                  className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums ${NUMBER_COLOR[gender ?? "none"]}`}
                >
                  {number}
                </span>
                <span className="min-w-0 flex-1 truncate text-left" title={player.name}>
                  {player.name}
                </span>
                {player.paid && <PaidMark label={`${player.name} pagó`} />}
              </PlayerDetailsTrigger>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/**
 * Green seal on the tile's top-right corner for players who paid; unpaid ones show nothing.
 * Out of the row, so the name keeps the whole width.
 */
function PaidMark(props: { label: string }) {
  return (
    <span
      role="img"
      aria-label={props.label}
      className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border-[1.5px] border-emerald-600 bg-card text-emerald-600"
    >
      <DollarSign className="size-2.5" strokeWidth={3.5} aria-hidden />
    </span>
  );
}
