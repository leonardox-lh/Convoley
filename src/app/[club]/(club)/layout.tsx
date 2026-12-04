import { MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BackButton } from "@/components/back-button";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { VolleyballIcon } from "@/components/volleyball";
import { heroBackground } from "@/components/page-heading";
import { isClubPro } from "@/modules/billing";
import { listUpcomingClubEvents } from "@/modules/club-events";
import { clubLogoPath, findClubBySlug, getClubProfile } from "@/modules/clubs";
import { isClubHidden } from "../../hidden-club";
import { TIKTOK_PATH } from "../../player-details";
import { ProfileButton } from "../../profile-button";
import { ClubDescription } from "./club-description";
import { ClubTabs } from "./club-tabs";

const LOGO_PX = 96;

/** Public club pages: the club's header, then folder tabs whose panel holds each page. */
export default function PublicClubLayout({ children, params }: LayoutProps<"/[club]">) {
  return (
    <div className="flex flex-1 flex-col">
      <header data-site-header data-has-back className="border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-xl items-center gap-1 py-3 pr-4 pl-2">
          <BackButton />
          <Link href="/" aria-label="Convoley, inicio">
            <Logo />
          </Link>
          <div className="ml-auto">
            <Suspense>
              <ProfileButton />
            </Suspense>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6">
        <Suspense fallback={<div className="mb-5 h-44 animate-pulse rounded-3xl bg-secondary" />}>
          <ClubHeader params={params} />
        </Suspense>
        <Suspense>
          <ClubTabsFor params={params} />
        </Suspense>
        {/* Phones: the section runs edge to edge with no card around it; wider screens keep the folder. */}
        <div className="flex-1 max-sm:-mx-4 sm:rounded-2xl sm:rounded-tl-none sm:border sm:bg-card sm:shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}

async function ClubTabsFor({ params }: Pick<LayoutProps<"/[club]">, "params">) {
  const slug = (await params).club;
  const club = await findClubBySlug(slug);
  const isPro = !!club && (await isClubPro(club.id));
  const hasEvents = isPro && (await listUpcomingClubEvents(club.id)).length > 0;
  return <ClubTabs slug={slug} proTabs={isPro} eventsTab={hasEvents} />;
}

async function ClubHeader({ params }: Pick<LayoutProps<"/[club]">, "params">) {
  const slug = (await params).club;
  const club = await getClubProfile(slug);
  if (!club || (await isClubHidden(slug))) notFound();
  const links = [
    club.whatsappUrl && {
      href: club.whatsappUrl,
      label: "Comunidad",
      icon: <BrandIcon path={WHATSAPP_PATH} />,
    },
    club.contactPhone && {
      href: `https://wa.me/${club.contactPhone.replace("+", "")}`,
      label: "Organizador",
      icon: <MessageCircle className="size-4" aria-hidden />,
    },
    club.instagramUrl && {
      href: club.instagramUrl,
      label: "Instagram",
      icon: <BrandIcon path={INSTAGRAM_PATH} />,
    },
    club.tiktokUrl && {
      href: club.tiktokUrl,
      label: "TikTok",
      icon: <BrandIcon path={TIKTOK_PATH} />,
    },
  ].filter((link) => !!link);

  return (
    <section
      data-club-hero
      className="relative -mx-4 -mt-6 mb-5 flex flex-col gap-3 overflow-hidden rounded-b-[2rem] px-5 pt-17 pb-5 text-white shadow-lg sm:mx-0 sm:mt-0 sm:rounded-3xl sm:p-5"
      style={heroBackground(club.primaryColor)}
    >
      <VolleyballIcon className="pointer-events-none absolute -top-12 -right-12 size-44 opacity-15" />
      <div className="relative flex items-start gap-4">
        <div className="flex min-h-20 min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight first-letter:uppercase">
            {club.name}
          </h1>
          {club.description && (
            <ClubDescription
              clubName={club.name}
              primaryColor={club.primaryColor}
              text={club.description}
            />
          )}
        </div>
        {club.logoKey ? (
          <Image
            src={clubLogoPath(club.logoKey)}
            alt={`Logo de ${club.name}`}
            width={LOGO_PX}
            height={LOGO_PX}
            unoptimized
            className="size-20 shrink-0 rounded-2xl bg-white object-cover shadow-md ring-4 ring-white/30"
          />
        ) : (
          <span
            aria-hidden
            className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-4xl font-semibold ring-4 ring-white/20"
          >
            {club.name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      {links.length > 0 && (
        <div className="relative flex gap-2">
          {links.map((link) => (
            <LinkButton key={link.label} {...link} />
          ))}
        </div>
      )}
    </section>
  );
}

const INSTAGRAM_PATH =
  "M12 2.2c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16Zm0 4.9a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8Zm0 8.08a3.18 3.18 0 1 1 0-6.36 3.18 3.18 0 0 1 0 6.36Zm5.1-9.4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z";
const WHATSAPP_PATH =
  "M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5.1 5.2-1.37A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.09.81.83-3.01-.2-.31a8.22 8.22 0 1 1 6.94 3.84Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.63.8-.78.97-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3 2.74 2.74 0 0 0-.86 2.04 4.76 4.76 0 0 0 1 2.53 10.9 10.9 0 0 0 4.18 3.69c1.55.67 2.16.73 2.94.61.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.16-.47-.28Z";

function BrandIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-current">
      <path d={path} />
    </svg>
  );
}

function LinkButton({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      // Same glass style for every network: the icon and its name tell them apart.
      className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2 py-1.5 text-xs font-medium text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors hover:bg-white/25 [&_svg]:size-4"
    >
      {icon}
      <span className="max-w-full truncate">{label}</span>
    </a>
  );
}
