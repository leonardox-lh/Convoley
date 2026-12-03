import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { findClubBySlug } from "@/modules/clubs";
import { PlanForm } from "../../(panel)/planes/plan-forms";
import { PanelIntro } from "../../panel-hero";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";

type Props = PageProps<"/admin/[club]/planes/nuevo">;

/** HU-26: add a plan on its own page. */
export default function NewPlanPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <NewPlanContent params={params} />
      </Suspense>
    </main>
  );
}

async function NewPlanContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Planes para jugadores" />;
  }
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a planes" eyebrowHref={`/admin/${clubSlug}/planes`} />
      <PlanForm clubSlug={clubSlug} communities={club.communities} />
    </div>
  );
}
