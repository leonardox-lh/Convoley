import {
  CalendarDays,
  ChartColumn,
  type LucideIcon,
  Package,
  Plus,
  Repeat,
  Store,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { appUrl } from "@/lib/app-url";
import { cn } from "@/lib/utils";
import { getClubSubscription } from "@/modules/billing";
import { can, getClubProfile } from "@/modules/clubs";
import { listOpenEvents } from "@/modules/events";
import { VolleyballLoader } from "@/components/volleyball";
import { AdminEventCard, eventBadge } from "../admin-event-card";
import { requireOrganizer } from "../require-organizer";
import { SubscriptionBanner } from "../subscription-banner";
import { ShareImageSection } from "../convocatorias/[event]/share-image-section";

type Props = PageProps<"/admin/[club]">;

/** HU-33: the club's admin home; the menu shows only what the member's role can open. */
export default function ClubAdminHomePage({ params }: Props) {
  return (
    <Suspense fallback={<VolleyballLoader />}>
      <ClubAdminHome params={params} />
    </Suspense>
  );
}

const ADMIN_LINKS: [string, string, LucideIcon][] = [
  ["perfil", "Perfil del club", Store],
  ["finanzas", "Finanzas", ChartColumn],
  ["comunidades", "Comunidades", Users],
  ["pagos", "Cobros", Wallet],
  ["organizadores", "Organizadores", UserCog],
  ["recurrentes", "Recurrentes", Repeat],
];

async function ClubAdminHome({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "run_game_day");
  if (!organizer) notFound();
  const [club, events, { access }, origin] = await Promise.all([
    getClubProfile(clubSlug),
    listOpenEvents(clubSlug),
    getClubSubscription(organizer.clubId),
    appUrl(),
  ]);
  if (!club || !events) notFound();
  const canManage = can(organizer.role, "manage_club");
  const links: [string, string, LucideIcon][] = [
    // Every organizer runs game days, so every organizer can find past events.
    ["convocatorias", "Mis convocatorias", CalendarDays],
    ...(canManage ? ADMIN_LINKS : []),
    ["pedidos", "Pedidos", Package],
  ];

  return (
    <div className="flex flex-col gap-6">
      <SubscriptionBanner clubSlug={clubSlug} access={access} />
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Próximas convocatorias</h2>
          {canManage && (
            <Link
              href={`/admin/${clubSlug}/convocatorias/nueva`}
              aria-label="Nueva convocatoria"
              // cn merges the classes, so the blue border wins over the variant's (buttonVariants only joins them).
              className={cn(
                buttonVariants({ variant: "outline" }),
                "gap-1.5 border-primary bg-transparent text-primary hover:bg-primary/10 hover:text-primary",
              )}
            >
              <Plus aria-hidden />
              {/* Trimmed to the letters' height so flex centers what you see, not Geist's line box. */}
              <span className="[text-box:trim-both_cap_alphabetic]">Nueva</span>
            </Link>
          )}
        </div>
        {events.length > 1 && (
          <ShareImageSection
            id="multi-flyer-title"
            title="Flyer con todas las fechas"
            imagePath={`/admin/${clubSlug}/convocatorias/flyer`}
            fileName={`flyer-${clubSlug}.png`}
            // Several dates: the club page lists them all, so players pick theirs there.
            text={`${origin}/${clubSlug}`}
          />
        )}
        {events.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No hay convocatorias publicadas. Crea una y compártela por WhatsApp.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {events.map((event) => (
              <AdminEventCard
                key={event.id}
                href={`/admin/${clubSlug}/convocatorias/${event.id}`}
                event={event}
                badge={eventBadge({ ...event, isPast: false })}
              />
            ))}
          </ul>
        )}
      </section>
      <nav aria-label="Menú del club" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Gestiona tu club</h2>
        <ul className="grid grid-cols-3 gap-2">
          {links.map(([path, label, Icon]) => (
            <li key={path}>
              <Link
                href={`/admin/${clubSlug}/${path}`}
                className="card-interactive group flex h-full flex-col items-center gap-2 px-2 py-4 text-center text-xs font-medium"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
