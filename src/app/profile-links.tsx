import {
  ChevronRight,
  type LucideIcon,
  Package,
  ShieldCheck,
  Ticket,
  Trophy,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { findFirstClubSlugForMember } from "@/modules/clubs";
import { currentUserId, isPlatformAdmin } from "@/modules/identity";

type ProfileLink = { href: string; title: string; text: string; icon: LucideIcon };

const SIGNED_IN_LINKS: ProfileLink[] = [
  { href: "/perfil", title: "Mis datos", text: "Tu nombre y tu celular.", icon: UserRound },
  {
    href: "/mis-inscripciones",
    title: "Mis inscripciones",
    text: "Tus partidos y el estado de tus pagos.",
    icon: Ticket,
  },
  {
    href: "/mis-pedidos",
    title: "Mis pedidos",
    text: "Lo que compraste en la tienda y lo que falta pagar.",
    icon: Package,
  },
];
const SIGNED_OUT_LINKS: ProfileLink[] = [
  {
    href: "/mis-inscripciones",
    title: "Soy jugador",
    text: "Ingresa con Google y mira tus inscripciones.",
    icon: Ticket,
  },
  {
    href: "/ingresar",
    title: "Soy organizador",
    text: "Ingresa al panel de tu club.",
    icon: Trophy,
  },
];

/** The player's own pages, plus their club's panel if they organize one. `exclude` hides the page you're on. */
export async function ProfileLinks({ exclude }: { exclude?: string }) {
  const userId = await currentUserId();
  const [clubSlug, isAdmin] = userId
    ? await Promise.all([findFirstClubSlugForMember(userId), isPlatformAdmin(userId)])
    : [null, false];
  const links = (
    userId
      ? [
          ...SIGNED_IN_LINKS,
          ...(clubSlug
            ? [
                {
                  href: `/admin/${clubSlug}`,
                  title: "Panel de mi club",
                  text: "Convocatorias, cobros y jugadores.",
                  icon: Trophy,
                },
              ]
            : []),
          // Only the Convoley owners: clubs, subscriptions and who may create a club.
          ...(isAdmin
            ? [
                {
                  href: "/plataforma",
                  title: "Plataforma",
                  text: "Clubes de Convoley y accesos para crear club.",
                  icon: ShieldCheck,
                },
              ]
            : []),
        ]
      : SIGNED_OUT_LINKS
  ).filter((link) => link.href !== exclude);
  // Columns follow the list's own width: /perfil is a narrow column even on a wide screen.
  return (
    <div className="@container">
      <ul className="grid gap-3 @xl:grid-cols-2">
        {links.map(({ href, title, text, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="card-interactive group flex items-center gap-4 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chevron() {
  return (
    <ChevronRight
      className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
      aria-hidden
    />
  );
}
