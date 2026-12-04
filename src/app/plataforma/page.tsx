import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Field, fieldClass } from "@/components/form";
import { Button } from "@/components/ui/button";
import { formatDateInLima, limaMonthRange, parseLimaMonth } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import {
  listSubscriptions,
  MAX_TRIAL_DAYS,
  MONTHLY_PRICE_CENTS,
  TRIAL_DAYS,
  type SubscriptionStatus,
} from "@/modules/billing";
import { listAllClubs } from "@/modules/clubs";
import { listEventsStartingBetween } from "@/modules/events";
import { countConfirmedRegistrationsByEvent } from "@/modules/registrations";
import { listClubCreatorEmails } from "@/modules/identity";
import { recordPaymentAction, setSuspendedAction } from "./actions";
import { GrantClubAccess } from "./grant-club-access";
import { DemoControls } from "./demo-controls";
import { ProControls } from "./pro-controls";
import { RevokeCreatorButton } from "./revoke-creator-button";
import { requirePlatformAdmin } from "./require-platform-admin";

export const metadata: Metadata = { title: "Plataforma · Convoley", robots: { index: false } };

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trial: "Prueba",
  active: "Activo",
  free: "Gratis",
  suspended: "Suspendido · oculto",
};

export default function PlatformPage(props: PageProps<"/plataforma">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Suspense fallback={<p className="text-sm text-zinc-500">Cargando…</p>}>
        <PlatformContent {...props} />
      </Suspense>
    </main>
  );
}

/** HU-36: every club with its subscription and this month's usage, for the Convoley owner. */
async function PlatformContent({ searchParams }: PageProps<"/plataforma">) {
  await requirePlatformAdmin();
  const month = parseLimaMonth((await searchParams).mes);
  const { from, to } = limaMonthRange(month);
  const [clubs, subscriptions, events, creators] = await Promise.all([
    listAllClubs(),
    listSubscriptions(),
    listEventsStartingBetween(from, to),
    listClubCreatorEmails(),
  ]);
  const registrationsByEvent = await countConfirmedRegistrationsByEvent(events.map((e) => e.id));
  const usage = new Map<string, { events: number; registrations: number }>();
  for (const event of events) {
    const club = usage.get(event.clubId) ?? { events: 0, registrations: 0 };
    club.events += 1;
    club.registrations += registrationsByEvent.get(event.id) ?? 0;
    usage.set(event.clubId, club);
  }
  const subscriptionByClub = new Map(subscriptions.map((s) => [s.subscription.clubId, s]));

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
        <div>
          <h2 className="text-lg font-semibold">Acceso para crear club</h2>
          <p className="text-sm text-zinc-500">
            Busca a la persona (debe haber entrado con Google), elige los días de prueba y dale
            acceso. Solo estos correos pueden crear un club.
          </p>
        </div>
        <GrantClubAccess defaultTrialDays={TRIAL_DAYS} maxTrialDays={MAX_TRIAL_DAYS} />
        {creators.length > 0 && (
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {creators.map((creator) => (
              <li key={creator.email} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate text-sm">
                  {creator.email}{" "}
                  <span className="text-zinc-500">
                    · {creator.trialDays} días de prueba · desde el{" "}
                    {formatDateInLima(creator.createdAt)}
                  </span>
                </span>
                <RevokeCreatorButton email={creator.email} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Clubes en Convoley</h1>
        <form className="flex items-end gap-2">
          <Field label="Mes" float="always">
            <input type="month" name="mes" defaultValue={month} className={fieldClass} />
          </Field>
          <Button type="submit" variant="outline" className="h-11">
            Ver
          </Button>
        </form>
      </div>
      <p className="text-sm text-zinc-500">
        {clubs.length} clubes · {events.length} convocatorias y{" "}
        {[...usage.values()].reduce((sum, club) => sum + club.registrations, 0)} inscritos en{" "}
        {month}. Suspender oculta el club de Convoley y le quita el panel a sus organizadores.
      </p>
      <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
        {clubs.map((club) => {
          const entry = subscriptionByClub.get(club.id);
          const clubUsage = usage.get(club.id) ?? { events: 0, registrations: 0 };
          return (
            <li key={club.id} className="flex flex-col gap-2 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={`/admin/${club.slug}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {club.name} <span className="text-sm text-zinc-500">/{club.slug}</span>
                  {club.isDemo && (
                    <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                      Demo
                    </span>
                  )}
                </Link>
                <span className="text-sm">
                  {entry ? STATUS_LABELS[entry.access.status] : "Sin suscripción"}
                  {entry?.access.plan === "pro" &&
                    ` · Pro hasta el ${formatDateInLima(entry.access.accessEndsAt)}`}
                </span>
              </div>
              <p className="text-sm text-zinc-500">
                Creado el {formatDateInLima(club.createdAt)} · {clubUsage.events} convocatorias ·{" "}
                {clubUsage.registrations} inscritos en el mes
              </p>
              <div className="flex flex-wrap gap-2">
                <form action={recordPaymentAction}>
                  <input type="hidden" name="clubId" value={club.id} />
                  <input
                    type="hidden"
                    name="expectedPaidUntil"
                    value={entry?.subscription.paidUntil?.toISOString() ?? ""}
                  />
                  <Button type="submit" size="sm">
                    Registrar pago ({formatSoles(MONTHLY_PRICE_CENTS)})
                  </Button>
                </form>
                <form action={setSuspendedAction}>
                  <input type="hidden" name="clubId" value={club.id} />
                  <input
                    type="hidden"
                    name="suspended"
                    value={entry?.subscription.suspendedAt ? "false" : "true"}
                  />
                  <Button type="submit" size="sm" variant="outline">
                    {entry?.subscription.suspendedAt ? "Reactivar" : "Suspender"}
                  </Button>
                </form>
                <ProControls
                  clubId={club.id}
                  clubName={club.name}
                  isPro={entry?.access.plan === "pro"}
                  maxDays={MAX_TRIAL_DAYS}
                />
                <DemoControls clubId={club.id} clubName={club.name} isDemo={club.isDemo} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
