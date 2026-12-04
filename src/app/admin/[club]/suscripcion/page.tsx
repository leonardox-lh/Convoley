import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../panel-hero";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDateInLima } from "@/lib/lima-time";
import { getClubSubscription, TRIAL_DAYS } from "@/modules/billing";
import { getClubProfile } from "@/modules/clubs";
import { ChristmasGift } from "../../../crear-club/christmas-gift";
import { PlanCards } from "../../../plan-cards";
import { ConvoleyTikTokButton, ConvoleyWhatsAppButton } from "../../../whatsapp-button";
import { requireOrganizer } from "../require-organizer";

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

/** HU-35/50: until when the club has Pro, the plans (as on Crea tu club), and how to pay us. */
async function SubscriptionContent({ params }: Props) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  const [{ access }, club] = await Promise.all([
    getClubSubscription(organizer.clubId),
    getClubProfile(clubSlug),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro />
      <p className="text-sm">
        {access.plan === "pro" ? (
          <>
            Tienes Pro hasta el <strong>{formatDateInLima(access.accessEndsAt)}</strong>. Sin pago,
            tu club pasa al plan Gratis.
          </>
        ) : (
          <>
            Tu club está en el plan <strong>Gratis</strong>.
          </>
        )}
      </p>
      <ChristmasGift trialDays={TRIAL_DAYS} />
      <PlanCards />
      <section className="flex flex-col gap-2">
        <h2 className="text-center text-sm font-medium text-muted-foreground">Contáctanos por</h2>
        <div className="grid grid-cols-2 gap-2">
          <ConvoleyWhatsAppButton
            message={`Hola, quiero pagar el plan Pro de mi club ${club?.name ?? clubSlug} en Convoley.`}
          />
          <ConvoleyTikTokButton />
        </div>
      </section>
    </div>
  );
}
