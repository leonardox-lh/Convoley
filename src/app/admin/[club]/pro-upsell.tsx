import { Lock } from "lucide-react";
import Link from "next/link";
import { formatSoles } from "@/lib/money";
import { MONTHLY_PRICE_CENTS } from "@/modules/billing";
import { getMonthlyEventQuota } from "@/modules/events";

/** HU-50: shown instead of a Pro feature while the club is on the free plan. */
export function ProUpsell({ clubSlug, feature }: { clubSlug: string; feature: string }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-3xl border border-primary/30 bg-primary/5 p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Lock className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{feature} está disponible en Pro</h2>
      <p className="text-sm text-muted-foreground">
        Tu club está en el plan Gratis. Con Pro ({formatSoles(MONTHLY_PRICE_CENTS)} al mes) tienes
        equipos, partidos, finanzas, tienda, planes y convocatorias sin límite. Nada de lo que
        creaste se borra.
      </p>
      <Link
        href={`/admin/${clubSlug}/suscripcion`}
        className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Pásate a Pro
      </Link>
    </section>
  );
}

/** HU-50: "2 de 4 convocatorias creadas este mes" for free clubs; nothing for Pro ones. */
export async function MonthlyEventQuotaNote({ clubSlug }: { clubSlug: string }) {
  const quota = await getMonthlyEventQuota(clubSlug);
  if (!quota || quota.limit === null) return null;
  const reached = quota.used >= quota.limit;
  return (
    <Link
      href={`/admin/${clubSlug}/suscripcion`}
      className={
        reached
          ? "rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
          : "text-sm text-muted-foreground"
      }
    >
      Plan Gratis: {Math.min(quota.used, quota.limit)} de {quota.limit} convocatorias creadas este
      mes.{reached && " Pásate a Pro para crear sin límite."}
    </Link>
  );
}
