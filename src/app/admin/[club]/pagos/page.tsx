import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../panel-hero";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Toast } from "@/components/toast";
import { clubLogoPath, findClubBySlug, getPaymentSettings } from "@/modules/clubs";
import { requireOrganizer } from "../require-organizer";
import { CancellationPolicyForm } from "./cancellation-policy-form";
import { MercadoPagoSection } from "./mercado-pago-section";
import { PaymentSettingsForm } from "./payment-settings-form";

type Props = PageProps<"/admin/[club]/pagos">;

export default function PaymentSettingsPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <PaymentSettingsContent {...props} />
      </Suspense>
    </main>
  );
}

async function PaymentSettingsContent({ params, searchParams }: Props) {
  const clubSlug = (await params).club;
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const [settings, club] = await Promise.all([
    getPaymentSettings(clubSlug),
    findClubBySlug(clubSlug),
  ]);
  if (!settings || !club) notFound();
  const { guardado, mp } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro>
        Los jugadores te pagan directo a ti y suben su captura. Convoley nunca toca tu dinero.
      </PanelIntro>
      <MercadoPagoSection
        clubSlug={clubSlug}
        clubId={club.id}
        result={typeof mp === "string" ? mp : undefined}
        serviceFee={{
          fixedCents: settings.serviceFeeFixedCents,
          percentBps: settings.serviceFeePercentBps,
        }}
      />
      {typeof guardado === "string" && <Toast key={guardado}>Cambios guardados.</Toast>}
      <PaymentSettingsForm
        clubSlug={clubSlug}
        defaults={settings}
        qrUrl={settings.paymentQrKey ? clubLogoPath(settings.paymentQrKey) : null}
      />
      <CancellationPolicyForm
        clubSlug={clubSlug}
        deadlineHours={settings.cancellationDeadlineHours}
      />
    </div>
  );
}
