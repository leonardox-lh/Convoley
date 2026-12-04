import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { listClubEvents } from "@/modules/events";
import { AdminEventCard, eventBadge } from "../admin-event-card";
import { PanelIntro } from "../panel-hero";
import { MonthlyEventQuotaNote } from "../pro-upsell";
import { requireOrganizer } from "../require-organizer";

type Props = PageProps<"/admin/[club]/convocatorias">;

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
          {events.map((event) => (
            <AdminEventCard
              key={event.id}
              href={`/admin/${clubSlug}/convocatorias/${event.id}`}
              event={event}
              badge={eventBadge(event)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
