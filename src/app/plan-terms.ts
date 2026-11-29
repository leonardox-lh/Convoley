import type { PlanPurchaseStatus, PurchaseStanding } from "@/modules/plans";

/** A plan's terms as players read them, e.g. "4 fechas · 30 días" or "Fechas ilimitadas · 30 días". */
export function planTermsText(plan: { creditCount: number | null; validityDays: number | null }) {
  const dates =
    plan.creditCount === null
      ? "Fechas ilimitadas"
      : `${plan.creditCount} ${plan.creditCount === 1 ? "fecha" : "fechas"}`;
  const validity = plan.validityDays === null ? "sin vencimiento" : `${plan.validityDays} días`;
  return `${dates} · ${validity}`;
}

export const PLAN_PURCHASE_STATUS_LABELS: Record<PlanPurchaseStatus, string> = {
  pending_payment: "Pendiente de pago",
  in_review: "Pago en revisión",
  active: "Activo",
};

export const PURCHASE_STANDING_LABELS: Record<PurchaseStanding, string> = {
  ...PLAN_PURCHASE_STATUS_LABELS,
  active: "Pagado",
  expired: "Vencido",
  used_up: "Completado",
};

export const PURCHASE_STANDING_BADGE_CLASSES: Record<PurchaseStanding, string> = {
  pending_payment: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  in_review: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  expired: "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400",
  used_up: "bg-primary/10 text-primary",
};
