import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../panel-hero";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { listClubMembers } from "@/modules/clubs";
import { CLUB_ROLE_LABELS } from "../../../club-roles";
import { requireOrganizer } from "../require-organizer";
import { InviteForm, RemoveMemberForm, RolesInfoButton } from "./member-forms";

type Props = PageProps<"/admin/[club]/organizadores">;

export default function OrganizersPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <OrganizersContent params={params} />
      </Suspense>
    </main>
  );
}

async function OrganizersContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  const members = await listClubMembers(clubSlug);

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro footer={<RolesInfoButton />}>
        Suma ayudantes a tu club para que te ayuden con la gestión.
      </PanelIntro>
      <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
        {members.map((member) => (
          <li key={member.userId} className="flex items-start justify-between gap-3 py-3">
            <div className="flex flex-col">
              <span className="flex items-center gap-2 font-medium">
                {member.name ?? member.email}
                {member.userId === organizer.userId && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    Tú
                  </span>
                )}
              </span>
              <span className="text-sm text-zinc-500">
                {member.isOwner ? "Dueño · " : ""}
                {CLUB_ROLE_LABELS[member.role]}
              </span>
            </div>
            {/* Nobody removes themselves from here: another admin does it. The owner stays. */}
            {member.userId !== organizer.userId && !member.isOwner && (
              <RemoveMemberForm
                clubSlug={clubSlug}
                userId={member.userId}
                name={member.name ?? member.email ?? "Este organizador"}
              />
            )}
          </li>
        ))}
      </ul>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Invitar</h2>
        <InviteForm clubSlug={clubSlug} />
      </section>
    </div>
  );
}
