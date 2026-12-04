import { CalendarHeart } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { formatDayInLima, formatTimeRangeInLima } from "@/lib/lima-time";
import { venueMapsUrl } from "@/lib/maps";
import { isClubPro } from "@/modules/billing";
import { listUpcomingClubEvents } from "@/modules/club-events";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { clubEventKindLabel } from "../../../club-event-kind";
import { EmptyTab } from "../empty-tab";
import { ClubEventCards } from "./club-event-cards";

type Props = PageProps<"/[club]/eventos">;

export const metadata: Metadata = { title: "Eventos · Convoley" };

/** The club's upcoming events (tournaments, socials…); a Pro feature, like the store. */
export default function PublicClubEventsPage({ params }: Props) {
  return (
    <main className="flex flex-col gap-4 p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <ClubEventsContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClubEventsContent({ params }: Pick<Props, "params">) {
  const slug = (await params).club;
  const club = await findClubBySlug(slug);
  if (!club || !(await isClubPro(club.id))) notFound();
  const events = await listUpcomingClubEvents(club.id);
  // The tab only shows while there are events; a stale link lands here after the last one ends.
  if (events.length === 0) {
    return <EmptyTab icon={CalendarHeart}>Este club no tiene eventos próximos.</EmptyTab>;
  }

  return (
    <>
      <h1 className="sr-only">Eventos</h1>
      <ClubEventCards
        events={events.map((event) => ({
          id: event.id,
          title: event.title,
          kindLabel: clubEventKindLabel(event),
          day: formatDayInLima(event.startsAt),
          timeRange: formatTimeRangeInLima(event),
          venueName: event.venueName,
          venueUrl:
            event.venueName && venueMapsUrl({ venueName: event.venueName, mapsUrl: event.mapsUrl }),
          posterUrl: event.posterKey && clubLogoPath(event.posterKey),
          phone: event.contactPhone && phoneText(event.contactPhone),
          whatsappUrl: event.contactPhone && `https://wa.me/${event.contactPhone.replace("+", "")}`,
          description: event.description,
        }))}
      />
    </>
  );
}

/** "+51987654321" → "987 654 321". */
function phoneText(phone: string) {
  return phone.replace(/^\+51(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");
}
