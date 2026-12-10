import { Phone, Ticket } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { VolleyballLoader } from "@/components/volleyball";
import { formatWeekdayDateInLima } from "@/lib/lima-time";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { findClubBySlug } from "@/modules/clubs";
import { listApprovedVoucherKeys, listVouchersInReview, signVoucherPath } from "@/modules/payments";
import { listPlanPurchases, purchaseStanding, type PurchaseStanding } from "@/modules/plans";
import { PURCHASE_STANDING_BADGE_CLASSES, PURCHASE_STANDING_LABELS } from "../../../../plan-terms";
import { PlanVoucherReview } from "../../(panel)/planes/voucher-review";
import { BLUE_OUTLINE_BUTTON } from "../../(panel)/panel-buttons";
import { StatusFilter } from "../../pedidos/status-filter";
import { requireOrganizer } from "../../require-organizer";
import { VoucherLink } from "../../voucher-link";
import { AdjustCreditsButton } from "./adjust-credits-button";
import { PlanHistoryButton } from "./plan-history-button";

type Props = PageProps<"/admin/[club]/planes/compras">;

// The URL speaks Spanish (?estado=pagado); the module speaks English.
const FILTERS: Record<string, PurchaseStanding> = {
  pendiente: "pending_payment",
  "en-revision": "in_review",
  pagado: "active",
  vencido: "expired",
  completado: "used_up",
};
const filterSchema = z
  .enum(Object.keys(FILTERS) as [string, ...string[]])
  .optional()
  .catch(undefined);

/** HU-27: who bought the club's plans, where each purchase stands, and voucher review. */
export default function PlanPurchasesPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <PlanPurchasesContent {...props} />
      </Suspense>
    </main>
  );
}

async function PlanPurchasesContent({ params, searchParams }: Props) {
  const clubSlug = (await params).club;
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();
  const estado = filterSchema.parse((await searchParams).estado);
  const now = new Date();
  // Standing is computed (expiry, credits), so the filter runs here, not in the query.
  const purchases = (await listPlanPurchases(club.id)).filter(
    (purchase) => !estado || purchaseStanding(purchase, now) === FILTERS[estado],
  );
  const [vouchers, approvedVouchers] = await Promise.all([
    listVouchersInReview(
      purchases
        .filter((purchase) => purchase.status === "in_review")
        .map((purchase) => purchase.id),
      "planPurchaseId",
    ),
    listApprovedVoucherKeys(
      purchases.filter((purchase) => purchase.status === "active").map((purchase) => purchase.id),
      "planPurchaseId",
    ),
  ]);
  const basePath = `/admin/${clubSlug}/planes/compras`;

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/admin/${clubSlug}/planes`} className={BLUE_OUTLINE_BUTTON}>
        <Ticket aria-hidden />
        Ver planes
      </Link>
      <StatusFilter
        basePath={basePath}
        value={estado}
        options={Object.entries(FILTERS).map(([value, standing]) => ({
          value,
          label: PURCHASE_STANDING_LABELS[standing],
        }))}
      />
      {purchases.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          <Ticket className="size-8 opacity-60" aria-hidden />
          {estado ? "No hay compras con este estado." : "Aún nadie compró un plan."}
        </div>
      ) : (
        <ul aria-label="Compras de planes" className="flex flex-col gap-3">
          {purchases.map((purchase) => {
            const voucher = vouchers.get(purchase.id);
            const standing = purchaseStanding(purchase, now);
            return (
              <li
                key={purchase.id}
                className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="truncate font-semibold first-letter:uppercase">
                      {purchase.firstName} {purchase.lastName}
                    </p>
                    {purchase.phone && (
                      <a
                        href={`tel:${purchase.phone}`}
                        className="flex w-fit items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
                      >
                        <Phone className="size-3.5 shrink-0" aria-hidden />
                        {purchase.phone.replace(/^\+51/, "")}
                      </a>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {purchase.status === "active" && (
                      <PlanHistoryButton
                        clubSlug={clubSlug}
                        purchaseId={purchase.id}
                        playerName={`${purchase.firstName} ${purchase.lastName}`.trim()}
                        summary={historySummary(purchase, standing)}
                      />
                    )}
                    {approvedVouchers.has(purchase.id) && (
                      <VoucherLink
                        imageUrl={signVoucherPath(approvedVouchers.get(purchase.id)!)}
                        playerName={purchase.firstName}
                      />
                    )}
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        PURCHASE_STANDING_BADGE_CLASSES[standing],
                      )}
                    >
                      {PURCHASE_STANDING_LABELS[standing]}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-secondary/60 px-3 py-2.5 text-sm">
                  <Ticket className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="font-medium">{purchase.plan.name}</p>
                    {purchase.status === "active" && (
                      <p className="text-muted-foreground">
                        {purchase.creditsRemaining === null
                          ? "Fechas ilimitadas"
                          : purchase.creditsRemaining === 1
                            ? "Le queda 1 fecha"
                            : `Le quedan ${purchase.creditsRemaining} fechas`}
                        {purchase.expiresAt &&
                          ` · ${standing === "expired" ? "venció" : "vence"} el ${formatWeekdayDateInLima(purchase.expiresAt)}`}
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 font-extrabold">{formatSoles(purchase.plan.priceCents)}</p>
                </div>
                {purchase.status === "active" &&
                  purchase.creditsRemaining !== null &&
                  purchase.plan.creditCount !== null && (
                    <AdjustCreditsButton
                      clubSlug={clubSlug}
                      purchaseId={purchase.id}
                      playerName={`${purchase.firstName} ${purchase.lastName}`.trim()}
                      creditsRemaining={purchase.creditsRemaining}
                      creditCount={purchase.plan.creditCount}
                    />
                  )}
                {voucher && (
                  <div className="border-t pt-3">
                    <PlanVoucherReview
                      clubSlug={clubSlug}
                      purchaseId={purchase.id}
                      imageUrl={voucher.proofFileKey ? signVoucherPath(voucher.proofFileKey) : null}
                      securityCode={voucher.yapeSecurityCode}
                      note={voucher.payerNote}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** HU-51: dates used out of the plan's, and when it ends, atop the player's history. */
function historySummary(
  purchase: {
    creditsRemaining: number | null;
    expiresAt: Date | null;
    plan: { name: string; creditCount: number | null };
  },
  standing: PurchaseStanding,
) {
  const { creditCount } = purchase.plan;
  const used =
    creditCount === null || purchase.creditsRemaining === null
      ? "Fechas ilimitadas"
      : `Usó ${creditCount - purchase.creditsRemaining} de ${creditCount} fechas`;
  const ends = purchase.expiresAt
    ? ` · ${standing === "expired" ? "venció" : "vence"} el ${formatWeekdayDateInLima(purchase.expiresAt)}`
    : "";
  return `${purchase.plan.name}: ${used}${ends}`;
}
