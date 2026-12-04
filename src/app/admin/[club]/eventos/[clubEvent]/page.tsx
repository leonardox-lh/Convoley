import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { limaDateAndTime, todayInLima } from "@/lib/lima-time";
import { isClubPro } from "@/modules/billing";
import { findClubEvent } from "@/modules/club-events";
import { listClubVenues } from "@/modules/events";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { PanelIntro } from "../../panel-hero";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { SavedPhotos } from "@/components/saved-photos";
import { removePosterAction, setPosterAction } from "../actions";
import { ClubEventForm, DeleteClubEventButton, POSTER_HINT } from "../club-event-forms";

type Props = PageProps<"/admin/[club]/eventos/[clubEvent]">;

export default function ClubEventPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <ClubEventContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClubEventContent({ params }: Pick<Props, "params">) {
  const { club: clubSlug, clubEvent: clubEventId } = await params;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Eventos" />;
  }
  const club = await findClubBySlug(clubSlug);
  const event = club && (await findClubEvent(club.id, clubEventId));
  if (!event) notFound();
  const start = limaDateAndTime(event.startsAt);

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a eventos" eyebrowHref={`/admin/${clubSlug}/eventos`} />
      <SavedPhotos
        title="Afiche (opcional)"
        fields={{ clubSlug, clubEventId: event.id }}
        photos={
          event.posterKey ? [{ key: event.posterKey, url: clubLogoPath(event.posterKey) }] : []
        }
        max={1}
        add={setPosterAction}
        remove={removePosterAction}
        hint={POSTER_HINT}
      />
      <ClubEventForm
        clubSlug={clubSlug}
        minDate={todayInLima()}
        savedVenues={await listClubVenues(clubSlug)}
        values={{
          clubEventId: event.id,
          title: event.title,
          kind: event.kind,
          customKind: event.customKind ?? "",
          date: start.date,
          time: start.time,
          endTime: limaDateAndTime(event.endsAt).time,
          venueName: event.venueName ?? "",
          mapsUrl: event.mapsUrl ?? "",
          contactPhone: event.contactPhone?.replace(/^\+51/, "") ?? "",
          description: event.description ?? "",
        }}
      />
      <DeleteClubEventButton clubSlug={clubSlug} clubEventId={event.id} title={event.title} />
    </div>
  );
}
