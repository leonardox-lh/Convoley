import { CalendarDays, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { ClubEventsSection } from "./club-events-section";
import { EmptyTab } from "./empty-tab";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { clubLogoPath, getClubProfile as readClubProfile } from "@/modules/clubs";
import { listOpenEvents } from "@/modules/events";
import { UpcomingEventCard } from "../../upcoming-event-card";

type Params = PageProps<"/[club]">["params"];

// Metadata and page read the same profile in one request.
const getClubProfile = cache(readClubProfile);

// Shown when the link is shared on WhatsApp or Instagram; the OG image comes with HU-17.
export async function generateMetadata({ params }: PageProps<"/[club]">): Promise<Metadata> {
  const club = await getClubProfile((await params).club);
  if (!club) return {};
  const description =
    club.description ??
    `Convocatorias de vóley de ${club.name} en Lima: inscríbete a sus partidos y paga desde tu celular.`;
  return {
    title: `${club.name} · Vóley en Lima · Convoley`,
    description,
    alternates: { canonical: `/${club.slug}` },
    openGraph: { title: club.name, description, type: "website" },
  };
}

/** convoley.pe/<club>: the club's profile and its open events; no account needed. */
export default function PublicClubPage({ params }: PageProps<"/[club]">) {
  return (
    <main className="p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <PublicClubContent params={params} />
      </Suspense>
      <Suspense>
        <RequestTimeMetadata />
      </Suspense>
    </main>
  );
}

// The metadata reads the club from the database on every request, so the page says so too.
async function RequestTimeMetadata() {
  await connection();
  return null;
}

async function PublicClubContent({ params }: { params: Params }) {
  const slug = (await params).club;
  const [club, events] = await Promise.all([getClubProfile(slug), listOpenEvents(slug)]);
  if (!club || !events) notFound();

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="events-heading" className="flex flex-col gap-3">
        <h2 id="events-heading" className="sr-only">
          Convocatorias
        </h2>
        {events.length === 0 ? (
          <EmptyTab icon={CalendarDays}>
            Este club no tiene convocatorias abiertas por ahora.
          </EmptyTab>
        ) : (
          // The same card as the home page's upcoming events.
          <ul className="grid gap-3">
            {events.map((event) => (
              <UpcomingEventCard
                key={event.id}
                event={{
                  ...event,
                  endsAt: event.endsAt ?? null,
                  href: `/${slug}/convocatoria/${event.id}`,
                  clubName: club.name,
                  clubLogoUrl: club.logoKey ? clubLogoPath(club.logoKey) : null,
                }}
              />
            ))}
          </ul>
        )}
        <Link
          href={`/${slug}/pasadas`}
          className="flex items-center justify-center gap-1 self-center rounded-full px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary/10"
        >
          Ver convocatorias pasadas
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </section>
      <ClubEventsSection slug={slug} />
    </div>
  );
}
