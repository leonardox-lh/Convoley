import { VolleyballLoader } from "@/components/volleyball";
import { isClubPro } from "@/modules/billing";
import { Link2, Users } from "lucide-react";
import { BLUE_OUTLINE_BUTTON } from "../../../(panel)/panel-buttons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { limaDateAndTime, todayInLima } from "@/lib/lima-time";
import { centsToSolesText } from "@/lib/money";
import { getOrganizerEvent, listClubVenues, type CancellationOutcome } from "@/modules/events";
import { listPlans } from "@/modules/plans";
import { requireOrganizer } from "../../../require-organizer";
import { CancelEventForm } from "./cancel-event-form";
import { EditEventForm } from "./edit-event-form";

type Props = PageProps<"/admin/[club]/convocatorias/[event]/editar">;

const OUTCOME_LABELS: Record<CancellationOutcome, string> = {
  refund: "los pagos quedaron marcados para devolución",
  balance: "los pagos quedaron como saldo a favor",
};

export default function EditEventPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <EditEventContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditEventContent({ params }: { params: Props["params"] }) {
  const { club: clubSlug, event: eventId } = await params;
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const [event, savedVenues] = await Promise.all([
    getOrganizerEvent({ clubSlug, eventId }),
    listClubVenues(clubSlug),
  ]);
  if (!event) notFound();
  const pro = await isClubPro(event.clubId);
  const { date, time } = limaDateAndTime(event.startsAt);
  const endTime = event.endsAt ? limaDateAndTime(event.endsAt).time : "";

  return (
    <div className="flex flex-col gap-6">
      <div className={event.status === "draft" ? "grid" : "grid grid-cols-2 gap-2"}>
        <Link href={`/admin/${clubSlug}/convocatorias/${event.id}`} className={BLUE_OUTLINE_BUTTON}>
          <Users aria-hidden />
          Ver inscritos
        </Link>
        {event.status !== "draft" && (
          <Link href={event.sharePath} className={BLUE_OUTLINE_BUTTON}>
            <Link2 aria-hidden />
            Ver link público
          </Link>
        )}
      </div>

      {event.status === "cancelled" && (
        <p
          role="status"
          className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300"
        >
          Esta convocatoria está cancelada
          {event.cancellationOutcome && `: ${OUTCOME_LABELS[event.cancellationOutcome]}`}.
        </p>
      )}
      {event.status === "closed" && (
        <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900">
          Las inscripciones están cerradas: ya no se puede editar.
        </p>
      )}

      {(event.status === "draft" || event.status === "published" || event.status === "full") && (
        <EditEventForm
          clubSlug={clubSlug}
          eventId={event.id}
          eventStatus={event.status}
          communities={event.club.communities}
          minDate={todayInLima()}
          confirmedCount={event.confirmedCount}
          savedVenues={savedVenues}
          hasPlans={
            // HU-50: player plans are Pro.
            pro && (await listPlans(event.clubId, { onlyActive: true })).length > 0
          }
          venuePhotos={pro}
          defaults={{
            communityId: event.communityId,
            title: event.title,
            date,
            time,
            endTime,
            venueName: event.venueName,
            mapsUrl: event.mapsUrl ?? "",
            price: centsToSolesText(event.priceCents),
            capacity: String(event.capacity),
            category: event.category,
            showRoster: event.showRoster ?? false,
            planCreditCost: String(event.planCreditCost ?? 1),
            rules: event.rules ?? "",
            teamStructure: event.teamStructure ?? null,
          }}
        />
      )}
      {event.status !== "cancelled" && <CancelEventForm clubSlug={clubSlug} eventId={event.id} />}
    </div>
  );
}
