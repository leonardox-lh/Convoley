import { CalendarClock, Pencil } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { VolleyballLoader } from "@/components/volleyball";
import { isClubPro } from "@/modules/billing";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SectionCard } from "@/components/page-heading";
import { PanelIntro } from "../panel-hero";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { findClubBySlug } from "@/modules/clubs";
import { listPlans } from "@/modules/plans";
import { listRecurringEvents, MAX_PUBLISH_DAYS_BEFORE, listClubVenues } from "@/modules/events";
import { requireOrganizer } from "../require-organizer";
import { NewRecurringEventForm, PauseForm } from "./recurring-forms";
import { startMinuteToTime, WEEKDAY_LABELS } from "./weekdays";

type Props = PageProps<"/admin/[club]/recurrentes">;

export default function RecurringEventsPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <RecurringEventsContent params={params} />
      </Suspense>
    </main>
  );
}

async function RecurringEventsContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const [club, templates] = await Promise.all([
    findClubBySlug(clubSlug),
    listRecurringEvents(clubSlug),
  ]);
  if (!club) notFound();
  const pro = await isClubPro(club.id);

  const active = templates.filter((template) => !template.isPaused).length;

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro>
        Cada semana se publica una fecha nueva, los días antes que elijas. Para cambiar el día o la
        hora, pausa la recurrente y crea otra.
      </PanelIntro>
      {templates.length > 0 && (
        <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b bg-secondary/40 px-4 py-3">
            <h2 className="text-sm font-semibold">Tus recurrentes</h2>
            <span className="text-xs text-muted-foreground">
              {active} activa{active === 1 ? "" : "s"} · {templates.length} en total
            </span>
          </div>
          <ul className="divide-y">
            {templates.map((template) => (
              <li key={template.id} className="flex gap-3 px-4 py-3">
                {/* Like the events' calendar tile, but weekly: the weekday on the band, then the time. */}
                <span className="flex w-14 shrink-0 flex-col items-center justify-between self-stretch overflow-hidden rounded-xl border text-center">
                  <span
                    className={cn(
                      "w-full py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                      template.isPaused
                        ? "bg-muted text-muted-foreground"
                        : "bg-primary text-primary-foreground",
                    )}
                  >
                    {WEEKDAY_LABELS[template.weekday].slice(0, 3)}
                  </span>
                  <span className="text-base leading-none font-extrabold">
                    {startMinuteToTime(template.startMinute)}
                  </span>
                  <span className="pb-1 text-[10px] font-medium text-muted-foreground">
                    semanal
                  </span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-start justify-between gap-2">
                    <span className="truncate font-medium">{template.title}</span>
                    <span className="flex shrink-0 items-start gap-1.5">
                      <Link
                        href={`/admin/${clubSlug}/recurrentes/${template.id}`}
                        aria-label={`Editar ${template.title}`}
                        className={buttonVariants({ variant: "outline", size: "icon" })}
                      >
                        <Pencil aria-hidden />
                      </Link>
                      <PauseForm
                        clubSlug={clubSlug}
                        recurringEventId={template.id}
                        isPaused={template.isPaused}
                      />
                    </span>
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {template.communityName} · {template.capacity} cupos
                  </span>
                  <span className="flex items-center justify-between gap-2 text-sm">
                    {template.isPaused ? (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        Pausada
                      </span>
                    ) : (
                      <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
                        <CalendarClock className="size-3.5 shrink-0" aria-hidden />
                        <span className="truncate">
                          Se publica {template.publishDaysBefore} día
                          {template.publishDaysBefore === 1 ? "" : "s"} antes
                        </span>
                      </span>
                    )}
                    <span className="shrink-0 font-semibold">
                      {formatSoles(template.priceCents)}
                    </span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <SectionCard title="Nueva recurrente" description="Llena los datos una vez y olvídate.">
        <NewRecurringEventForm
          venuePhotos={pro}
          clubSlug={clubSlug}
          communities={club.communities}
          savedVenues={await listClubVenues(club.slug)}
          maxPublishDaysBefore={MAX_PUBLISH_DAYS_BEFORE}
          hasPlans={
            // HU-50: player plans are Pro.
            pro && (await listPlans(club.id, { onlyActive: true })).length > 0
          }
        />
      </SectionCard>
    </div>
  );
}
