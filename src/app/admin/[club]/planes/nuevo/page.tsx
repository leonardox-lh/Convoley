import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { findClubBySlug } from "@/modules/clubs";
import { NewPlanForm } from "../../(panel)/planes/plan-forms";
import { PanelIntro } from "../../panel-hero";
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
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a planes" eyebrowHref={`/admin/${clubSlug}/planes`} />
      <NewPlanForm clubSlug={clubSlug} communities={club.communities} />
    </div>
  );
}
