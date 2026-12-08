import { CalendarDays, Ticket } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { formatDateInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isClubPro } from "@/modules/billing";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { currentUserId, getPlayerProfile, isGoogleSignInEnabled } from "@/modules/identity";
import { Toast } from "@/components/toast";
import { listPlans, listPlayerPlanPurchases, purchaseStanding } from "@/modules/plans";
import { planTermsText } from "../../../plan-terms";
import { signInToBuyPlanAction } from "./actions";
import { BuyPlanForm } from "./buy-plan-form";
import { PlanCard } from "./plan-card";
import { PlanThumb } from "../../../plan-thumb";
import { EmptyTab } from "../empty-tab";

type Props = PageProps<"/[club]/planes">;

export const metadata: Metadata = { title: "Planes · Convoley" };

/** HU-27: the club's active plans; the player buys one and pays it. */
export default function PublicPlansPage({ params, searchParams }: Props) {
  return (
    <main className="flex flex-col gap-4 p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <PlansContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function PlansContent({ params, searchParams }: Props) {
  const slug = (await params).club;
  const club = await findClubBySlug(slug);
  // HU-50: the store and player plans are Pro; a free club has neither.
  if (!club || !(await isClubPro(club.id))) notFound();
  const plans = await listPlans(club.id, { onlyActive: true });
  const communityName = new Map(club.communities.map((c) => [c.id, c.name]));
  const userId = await currentUserId();
  const signedIn = userId !== null;
  // Signed-in buyers get their name already filled in from Mi perfil.
  const profile = userId ? await getPlayerProfile(userId) : null;
  const purchases = userId ? await listPlayerPlanPurchases({ clubId: club.id, userId }) : [];
  // Plans whose screenshot the organizer still has to review: no second purchase meanwhile.
  const inReview = new Set(
    purchases.filter((purchase) => purchase.status === "in_review").map((p) => p.planId),
  );
  // What the player can still use: paid, not expired and with dates left.
  const now = new Date();
  const myPlans = purchases.filter((purchase) => purchaseStanding(purchase, now) === "active");
  const { enviado } = await searchParams;

  return (
    <>
      <h1 className="sr-only">Planes</h1>
      {enviado && <Toast>Solicitud enviada al organizador.</Toast>}
      {myPlans.length > 0 && (
        <section aria-labelledby="my-plan-title" className="flex flex-col gap-2">
          <h2 id="my-plan-title" className="font-semibold">
            Mi plan
          </h2>
          {myPlans.map((purchase, index) => (
            <div
              key={index}
              className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40"
            >
              <PlanThumb url={purchase.plan.imageKey && clubLogoPath(purchase.plan.imageKey)} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{purchase.plan.name}</p>
                  <span className="shrink-0 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Activo
                  </span>
                </div>
                <p>
                  {purchase.creditsRemaining === null
                    ? "Fechas ilimitadas"
                    : `Te ${purchase.creditsRemaining === 1 ? "queda" : "quedan"} ${purchase.creditsRemaining} ${purchase.creditsRemaining === 1 ? "fecha" : "fechas"}`}
                </p>
                {purchase.expiresAt && (
                  <p className="text-muted-foreground">
                    Vence el {formatDateInLima(purchase.expiresAt)}
                  </p>
                )}
                {/* The plan is ready to use: one tap to the events it pays. */}
                <Link
                  href={`/${slug}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-1 w-fit gap-1.5 border-primary bg-transparent text-primary hover:bg-primary/10 hover:text-primary",
                  )}
                >
                  <CalendarDays aria-hidden />
                  Ver convocatorias
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}
      {plans.length > 0 && !signedIn && (
        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-sm shadow-sm">
          <p>
            Para comprar un plan entra con tu cuenta de Google: así solo tú puedes usar tus fechas.
          </p>
          {isGoogleSignInEnabled && (
            <form action={signInToBuyPlanAction} className="flex flex-col">
              <input type="hidden" name="clubSlug" value={slug} />
              <Button type="submit" variant="outline">
                Entrar con Google
              </Button>
            </form>
          )}
        </section>
      )}
      {plans.length === 0 && <EmptyTab icon={Ticket}>Este club aún no ofrece planes.</EmptyTab>}
      <ul className="flex flex-col gap-2">
        {plans.map((plan) => {
          const price = (
            <span className="text-lg font-extrabold text-foreground">
              {formatSoles(plan.priceCents)}
            </span>
          );
          return (
            <PlanCard
              key={plan.id}
              plan={{
                name: plan.name,
                terms: planTermsText(plan),
                communities: plan.communityIds
                  .flatMap((id) => communityName.get(id) ?? [])
                  .join(", "),
                priceCents: plan.priceCents,
                photoUrl: plan.imageKey && clubLogoPath(plan.imageKey),
                inReview: inReview.has(plan.id),
              }}
              footer={
                signedIn && !inReview.has(plan.id) ? (
                  <details className="text-sm">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                      Comprar este plan
                      {price}
                    </summary>
                    <div className="mt-3">
                      <BuyPlanForm clubSlug={slug} planId={plan.id} profile={profile} />
                    </div>
                  </details>
                ) : (
                  <div className="flex justify-end">{price}</div>
                )
              }
            />
          );
        })}
      </ul>
    </>
  );
}
