import Link from "next/link";
import { formatDateInLima } from "@/lib/lima-time";
import { type ClubAccess, FREE_MONTHLY_EVENT_LIMIT } from "@/modules/billing";

/** HU-35: the club's subscription state on the admin home, loud when it ends soon or ended. */
export function SubscriptionBanner({ clubSlug, access }: { clubSlug: string; access: ClubAccess }) {
  const href = `/admin/${clubSlug}/suscripcion`;
  // A suspended club never gets here: its organizers are sent to /club-suspendido.
  if (access.plan === "free") {
    return (
      <Link
        href={href}
        className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-primary"
      >
        Estás en el plan <strong>Gratis</strong>: hasta {FREE_MONTHLY_EVENT_LIMIT} convocatorias al
        mes, sin equipos, partidos, finanzas, tienda ni planes. <strong>Pásate a Pro</strong>.
      </Link>
    );
  }
  // Hidden for now: the free trial isn't announced until the club is about to lose access.
  if (access.status === "trial" && !access.warn) return null;
  const text =
    access.status === "trial"
      ? `Prueba gratis: te quedan ${access.daysLeft} días.`
      : `Tu suscripción vence el ${formatDateInLima(access.accessEndsAt)}.`;
  return (
    <Link
      href={href}
      className={
        access.warn
          ? "rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
          : "text-sm text-zinc-500 underline"
      }
    >
      {text}
      {access.warn && " Paga a tiempo para no pasar al plan Gratis."}
    </Link>
  );
}
