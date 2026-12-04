import Link from "next/link";
import { formatDateInLima } from "@/lib/lima-time";
import { type ClubAccess, FREE_MONTHLY_EVENT_LIMIT } from "@/modules/billing";

/** HU-35: the free plan on the admin home, or a warning in the last week of Pro. */
export function SubscriptionBanner({ clubSlug, access }: { clubSlug: string; access: ClubAccess }) {
  const href = `/admin/${clubSlug}/suscripcion`;
  // A suspended club never gets here: its organizers are sent to /club-suspendido.
  if (access.plan === "free") {
    return (
      <Link
        href={href}
        className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-primary"
      >
        Estás en el plan <strong>Gratis</strong>: {FREE_MONTHLY_EVENT_LIMIT} convocatorias por mes.
      </Link>
    );
  }
  // Pro clubs only hear about the end in its last days (EXPIRY_WARNING_DAYS). The trial is
  // just Pro: the organizer never sees "trial" or "free", only when Pro ends.
  if (!access.warn) return null;
  return (
    <Link
      href={href}
      role="status"
      className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
    >
      Tu plan <strong>Pro</strong> vence el {formatDateInLima(access.accessEndsAt)}.{" "}
      <span className="font-medium underline underline-offset-2">Renuévalo aquí</span>
    </Link>
  );
}
