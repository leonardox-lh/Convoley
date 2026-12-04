import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SectionCard } from "@/components/page-heading";
import { VolleyballLoader } from "@/components/volleyball";
import { centsToSolesText } from "@/lib/money";
import { isClubPro } from "@/modules/billing";
import { findClubBySlug } from "@/modules/clubs";
import { listClubVenues, listRecurringEvents, MAX_PUBLISH_DAYS_BEFORE } from "@/modules/events";
import { listPlans } from "@/modules/plans";
import { PanelIntro } from "../../panel-hero";
import { requireOrganizer } from "../../require-organizer";
import { DeleteRecurringEventForm, EditRecurringEventForm } from "../recurring-forms";
import { startMinuteToTime } from "../weekdays";

type Props = PageProps<"/admin/[club]/recurrentes/[recurring]">;

export default function EditRecurringEventPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <EditRecurringEventContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditRecurringEventContent({ params }: Pick<Props, "params">) {
  const { club: clubSlug, recurring: recurringEventId } = await params;
  if (!(await requireOrganizer(clubSlug, "manage_club"))) notFound();
  const [club, templates, savedVenues] = await Promise.all([
    findClubBySlug(clubSlug),
    listRecurringEvents(clubSlug),
    listClubVenues(clubSlug),
  ]);
  const template = templates.find((row) => row.id === recurringEventId);
  if (!club || !template) notFound();
  // HU-50: player plans are Pro.
  const pro = await isClubPro(club.id);
  const hasPlans = pro && (await listPlans(club.id, { onlyActive: true })).length > 0;
  const time = startMinuteToTime(template.startMinute);

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro />
      <SectionCard title="Editar recurrente" description={template.title}>
        <EditRecurringEventForm
          clubSlug={clubSlug}
          recurringEventId={template.id}
          communities={club.communities}
          savedVenues={savedVenues}
          maxPublishDaysBefore={MAX_PUBLISH_DAYS_BEFORE}
          hasPlans={hasPlans}
          venuePhotos={pro}
          weekday={template.weekday}
          time={time}
          endTime={template.endMinute == null ? null : startMinuteToTime(template.endMinute)}
          publishDaysBefore={template.publishDaysBefore}
          defaults={{
            communityId: template.communityId,
            title: template.title,
            date: "",
            time,
            endTime: "",
            venueName: template.venueName,
            mapsUrl: template.mapsUrl ?? "",
            price: centsToSolesText(template.priceCents),
            capacity: String(template.capacity),
            category: template.category,
            showRoster: template.showRoster ?? false,
            planCreditCost: String(template.planCreditCost ?? 1),
            rules: template.rules ?? "",
            teamStructure: template.teamStructure ?? null,
          }}
        />
      </SectionCard>
      <DeleteRecurringEventForm
        clubSlug={clubSlug}
        recurringEventId={template.id}
        title={template.title}
      />
    </div>
  );
}
