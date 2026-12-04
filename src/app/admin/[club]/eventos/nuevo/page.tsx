import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { todayInLima } from "@/lib/lima-time";
import { isClubPro } from "@/modules/billing";
import { listClubVenues } from "@/modules/events";
import { PanelIntro } from "../../panel-hero";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { ClubEventForm } from "../club-event-forms";

type Props = PageProps<"/admin/[club]/eventos/nuevo">;

export default function NewClubEventPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <NewClubEventContent params={params} />
      </Suspense>
    </main>
  );
}

async function NewClubEventContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Eventos" />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a eventos" eyebrowHref={`/admin/${clubSlug}/eventos`} />
      <ClubEventForm
        clubSlug={clubSlug}
        minDate={todayInLima()}
        savedVenues={await listClubVenues(clubSlug)}
      />
    </div>
  );
}
