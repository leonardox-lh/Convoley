import { Plus, ReceiptText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { listPlans } from "@/modules/plans";
import { planTermsText } from "../../../../plan-terms";
import { PlanThumb } from "../../../../plan-thumb";
import { VolleyballLoader } from "@/components/volleyball";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { TogglePlanForm } from "./plan-forms";
import { BLUE_BUTTON, BLUE_OUTLINE_BUTTON } from "../panel-buttons";

type Props = PageProps<"/admin/[club]/planes">;

/** HU-26: the club's plans, with buttons to see who bought them and to add one. */
export default function PlansPage(props: Props) {
  return (
    <Suspense fallback={<VolleyballLoader />}>
      <PlansContent {...props} />
    </Suspense>
  );
}

async function PlansContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Planes para jugadores" />;
  }
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();
  const plans = await listPlans(club.id, { onlyActive: false });
  const communityName = new Map(club.communities.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/admin/${clubSlug}/planes/compras`} className={BLUE_OUTLINE_BUTTON}>
          <ReceiptText aria-hidden />
          Planes comprados
        </Link>
        <Link href={`/admin/${clubSlug}/planes/nuevo`} className={BLUE_BUTTON}>
          <Plus aria-hidden />
          Agregar plan
        </Link>
      </div>
      <ul aria-label="Planes" className="flex flex-col gap-2">
        {plans.map((plan) => (
          <li
            key={plan.id}
            className={cn(
              "flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm",
              !plan.isActive && "opacity-70",
            )}
          >
            <Link
              href={`/admin/${clubSlug}/planes/${plan.id}`}
              className="flex gap-3 p-4 transition-colors hover:bg-primary/5"
            >
              <PlanThumb url={plan.imageKey && clubLogoPath(plan.imageKey)} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-medium">
                  {plan.name}
                  {!plan.isActive && (
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      · no se ofrece
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{planTermsText(plan)}</p>
                <p className="text-sm text-muted-foreground">
                  Vale para:{" "}
                  {plan.communityIds
                    .map((id) => communityName.get(id) ?? "comunidad eliminada")
                    .join(", ")}
                </p>
              </div>
            </Link>
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-lg font-extrabold">{formatSoles(plan.priceCents)}</p>
              <TogglePlanForm clubSlug={clubSlug} planId={plan.id} isActive={plan.isActive} />
            </div>
          </li>
        ))}
        {plans.length === 0 && (
          <li className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Aún no tienes planes.
          </li>
        )}
      </ul>
    </div>
  );
}
