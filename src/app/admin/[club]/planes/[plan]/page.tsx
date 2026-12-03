import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SavedPhotos } from "@/components/saved-photos";
import { VolleyballLoader } from "@/components/volleyball";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { findPlan } from "@/modules/plans";
import { addPlanPhotoAction, removePlanPhotoAction } from "../../(panel)/planes/actions";
import { PlanForm, TogglePlanForm } from "../../(panel)/planes/plan-forms";
import { PanelIntro } from "../../panel-hero";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";

type Props = PageProps<"/admin/[club]/planes/[plan]">;

/** HU-26: the organizer edits a plan's photo, terms and communities. */
export default function EditPlanPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <EditPlanContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditPlanContent({ params }: Pick<Props, "params">) {
  const { club: clubSlug, plan: planId } = await params;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Planes para jugadores" />;
  }
  const club = await findClubBySlug(clubSlug);
  const plan = club && (await findPlan(club.id, planId));
  if (!plan) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro
        eyebrow="Volver a planes"
        eyebrowHref={`/admin/${clubSlug}/planes`}
        title={plan.name}
      />
      <SavedPhotos
        fields={{ clubSlug, planId: plan.id }}
        photos={plan.imageKey ? [{ key: plan.imageKey, url: clubLogoPath(plan.imageKey) }] : []}
        max={1}
        add={addPlanPhotoAction}
        remove={removePlanPhotoAction}
        hint="Opcional. Hasta 2 MB, en JPG, PNG o WebP."
      />
      <PlanForm clubSlug={clubSlug} communities={club.communities} plan={plan} />
      <TogglePlanForm clubSlug={clubSlug} planId={plan.id} isActive={plan.isActive} wide />
    </div>
  );
}
