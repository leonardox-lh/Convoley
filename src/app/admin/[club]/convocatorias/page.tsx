import { ChevronRight, Clock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { formatTimeRangeInLima, formatWeekdayDateInLima } from "@/lib/lima-time";
import { cn } from "@/lib/utils";
import { listClubEvents, type EventStatus } from "@/modules/events";
import { PanelIntro } from "../panel-hero";
import { MonthlyEventQuotaNote } from "../pro-upsell";
import { requireOrganizer } from "../require-organizer";

type Props = PageProps<"/admin/[club]/convocatorias">;

const STATUS_BADGES: Partial<Record<EventStatus, [string, string]>> = {
  full: ["Llena", "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300"],
  closed: ["Cerrada", "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"],
  cancelled: ["Cancelada", "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"],
};

const PAST_BADGE = ["Pasada", "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"];
const OPEN_BADGE = [
  "Abierta",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
];

/** Every event of the club, past ones included, so the organizer can go back to any of them. */
export default function ClubEventsPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <ClubEvents params={params} />
      </Suspense>
    </main>
  );
}

async function ClubEvents({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  if (!(await requireOrganizer(clubSlug, "run_game_day"))) notFound();
  const events = await listClubEvents(clubSlug);
  if (!events) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Mis convocatorias">
        Todas las del club, de la más nueva a la más antigua.
      </PanelIntro>
      <MonthlyEventQuotaNote clubSlug={clubSlug} />
      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Todavía no publicaste ninguna convocatoria.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {events.map((event) => {
            // Once played, "Pasada" beats "Llena" or "Cerrada"; only a cancellation still shows.
            const badge =
              event.status === "cancelled"
                ? STATUS_BADGES.cancelled!
                : event.isPast
                  ? PAST_BADGE
                  : (STATUS_BADGES[event.status] ?? OPEN_BADGE);
            return (
              <li key={event.id}>
                <Link
                  href={`/admin/${clubSlug}/convocatorias/${event.id}`}
                  className="card-interactive group flex items-center gap-3 p-4"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{event.title}</span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          badge[1],
                        )}
                      >
                        {badge[0]}
                      </span>
                    </span>
                    <span className="text-sm text-muted-foreground first-letter:uppercase">
                      {formatWeekdayDateInLima(event.startsAt)}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="size-3.5 shrink-0" aria-hidden />
                      {formatTimeRangeInLima(event)}
                    </span>
                  </span>
                  <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
