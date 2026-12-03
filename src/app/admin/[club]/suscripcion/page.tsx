import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../panel-hero";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { env } from "@/lib/env";
import { formatDateInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import {
  getClubSubscription,
  MONTHLY_PRICE_CENTS,
  TRIAL_DAYS,
  FREE_MONTHLY_EVENT_LIMIT,
} from "@/modules/billing";
import { requireOrganizer } from "../require-organizer";
import { SubscriptionBanner } from "../subscription-banner";

type Props = PageProps<"/admin/[club]/suscripcion">;

export default function SubscriptionPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <SubscriptionContent {...props} />
      </Suspense>
    </main>
  );
}

/** HU-35/50: what the club pays Convoley, until when it has Pro, and how to pay. */
async function SubscriptionContent({ params }: Props) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  const { access } = await getClubSubscription(organizer.clubId);

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro />
      <SubscriptionBanner clubSlug={clubSlug} access={access} />
      <p className="text-sm">
        {formatSoles(MONTHLY_PRICE_CENTS)} al mes, con {TRIAL_DAYS} días de prueba gratis.{" "}
        {access.plan === "pro" ? (
          <>
            Tienes Pro hasta el <strong>{formatDateInLima(access.accessEndsAt)}</strong>.
          </>
        ) : (
          <>
            Ahora estás en el plan <strong>Gratis</strong>.
          </>
        )}
      </p>
      <p className="text-sm text-zinc-500">
        Sin pago, tu club pasa al plan Gratis: hasta {FREE_MONTHLY_EVENT_LIMIT} convocatorias al
        mes, solo con la lista de inscritos. Equipos, partidos, finanzas, tienda y planes se
        ocultan, sin borrarse: vuelven apenas pagues.
      </p>
      <section className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
        <h2 className="font-medium">Cómo pagar</h2>
        <p className="text-sm whitespace-pre-line">
          {env.BILLING_PAYMENT_INSTRUCTIONS ||
            "Escríbenos y te enviamos los datos para pagar por Yape o transferencia."}
        </p>
      </section>
    </div>
  );
}
