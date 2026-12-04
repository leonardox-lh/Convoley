import { CalendarHeart, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { formatDayInLima, formatTimeRangeInLima } from "@/lib/lima-time";
import { isClubPro } from "@/modules/billing";
import { listClubEvents } from "@/modules/club-events";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { CLUB_EVENT_KIND_LABELS } from "../../../club-event-kind";
import { BLUE_BUTTON } from "../(panel)/panel-buttons";
import { PanelIntro } from "../panel-hero";
import { ProUpsell } from "../pro-upsell";
import { requireOrganizer } from "../require-organizer";

type Props = PageProps<"/admin/[club]/eventos">;

/** The club's events (tournaments, socials…) and the button to add a new one. */
export default function ClubEventsAdminPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <ClubEventsContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClubEventsContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Eventos" />;
  }
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();
  const events = await listClubEvents(club.id);

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro>
        Publica torneos, campeonatos y actividades de tu club. Los próximos se muestran en la página
        de tu club.
      </PanelIntro>
      <Link href={`/admin/${clubSlug}/eventos/nuevo`} className={BLUE_BUTTON}>
        <Plus aria-hidden />
        Agregar evento
      </Link>
      <ul aria-label="Eventos" className="flex flex-col gap-2">
        {events.map((event) => (
          <li key={event.id}>
            <Link
              href={`/admin/${clubSlug}/eventos/${event.id}`}
              className="card-interactive flex items-center gap-3 p-3"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-medium">{event.title}</span>
                <span className="text-sm text-primary">{CLUB_EVENT_KIND_LABELS[event.kind]}</span>
                <span className="text-sm text-muted-foreground first-letter:uppercase">
                  {formatDayInLima(event.startsAt)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatTimeRangeInLima(event)}
                </span>
              </span>
              {event.posterKey ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by our own route
                <img
                  src={clubLogoPath(event.posterKey)}
                  alt=""
                  className="size-20 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarHeart className="size-8" aria-hidden />
                </span>
              )}
            </Link>
          </li>
        ))}
        {events.length === 0 && (
          <li className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Aún no tienes eventos.
          </li>
        )}
      </ul>
    </div>
  );
}
