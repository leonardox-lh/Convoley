import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SavedPhotos } from "@/components/saved-photos";
import { VolleyballLoader } from "@/components/volleyball";
import { formatSoles } from "@/lib/money";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { findPlan } from "@/modules/plans";
import { planTermsText } from "../../../../plan-terms";
import { addPlanPhotoAction, removePlanPhotoAction } from "../../(panel)/planes/actions";
import { TogglePlanForm } from "../../(panel)/planes/plan-forms";
import { PanelIntro } from "../../panel-hero";
import { requireOrganizer } from "../../require-organizer";

type Props = PageProps<"/admin/[club]/planes/[plan]">;

/** HU-26: a plan's photo can change; its terms stay as they were sold. */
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
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const club = await findClubBySlug(clubSlug);
  const plan = club && (await findPlan(club.id, planId));
  if (!plan) notFound();
  const communityName = new Map(club.communities.map((c) => [c.id, c.name]));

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
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Datos</h2>
        <dl className="flex flex-col gap-2 rounded-2xl border bg-card p-4 text-sm shadow-sm">
          <PlanDatum label="Precio">{formatSoles(plan.priceCents)}</PlanDatum>
          <PlanDatum label="Incluye">{planTermsText(plan)}</PlanDatum>
          <PlanDatum label="Vale para">
            {plan.communityIds
              .map((id) => communityName.get(id) ?? "comunidad eliminada")
              .join(", ")}
          </PlanDatum>
        </dl>
        <p className="px-1 text-xs text-muted-foreground">
          El precio y las fechas no se cambian para respetar a quienes ya lo compraron. Si quieres
          otras condiciones, crea un plan nuevo y deja de ofrecer este.
        </p>
      </section>
      <TogglePlanForm clubSlug={clubSlug} planId={plan.id} isActive={plan.isActive} wide />
    </div>
  );
}

function PlanDatum(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{props.label}</dt>
      <dd className="text-right font-medium">{props.children}</dd>
    </div>
  );
}
