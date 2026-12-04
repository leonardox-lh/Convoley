"use client";

import { CalendarDays, CalendarHeart, LayoutGrid, ShoppingBag, Ticket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const MAX_TABS_WITH_NAMES_ON_PHONES = 3;

/**
 * Folder tabs whose active one joins the panel below. Phones have no panel box, so a line under
 * the tabs stands in for its top edge and the active tab opens into the content.
 */
export function ClubTabs({
  slug,
  admin = false,
  proTabs = true,
  eventsTab = false,
}: {
  slug: string;
  /** The club panel's tabs. */ admin?: boolean;
  /** HU-50: Tienda and Planes, which only Pro clubs offer to players. */
  proTabs?: boolean;
  /** Public pages: only a Pro club with upcoming club events. The panel always has it. */
  eventsTab?: boolean;
}) {
  const pathname = usePathname();
  // The tapped tab lights up at once, before the new section finishes loading.
  const [tapped, setTapped] = useState<{ from: string; href: string } | null>(null);
  // Forget the tap once we've left the page it came from, or going back there would show it again.
  if (tapped && tapped.from !== pathname) setTapped(null);
  const activeHref = tapped && tapped.from === pathname ? tapped.href : pathname;
  const base = admin ? `/admin/${slug}` : `/${slug}`;
  const tabs = [
    admin
      ? { href: base, label: "Mi club", icon: LayoutGrid }
      : { href: base, label: "Convocatorias", icon: CalendarDays },
    ...(proTabs
      ? [
          { href: `${base}/tienda`, label: "Tienda", icon: ShoppingBag },
          { href: `${base}/planes`, label: "Planes", icon: Ticket },
        ]
      : []),
    ...((admin ? proTabs : eventsTab)
      ? [{ href: `${base}/eventos`, label: "Eventos", icon: CalendarHeart }]
      : []),
  ];

  const compact = tabs.length > MAX_TABS_WITH_NAMES_ON_PHONES;

  return (
    <nav
      aria-label="Secciones del club"
      className="relative z-[1] -mb-px flex gap-1 max-sm:mb-0 max-sm:border-b"
    >
      {tabs.map(({ href, label, icon: Icon }) => {
        // Past events belong to the Convocatorias tab.
        const active =
          activeHref === href || (!admin && href === base && activeHref === `${base}/pasadas`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={() => href !== pathname && setTapped({ from: pathname, href })}
            className={cn(
              "flex items-center gap-1.5 rounded-t-2xl border border-b-0 px-3.5 py-2.5 text-sm font-medium transition-colors max-sm:flex-1 max-sm:justify-center max-sm:px-2",
              // The open tab keeps its name and the rest share what's left, edge to edge.
              compact && active && "max-sm:flex-[2]",
              active
                ? "border-border bg-card text-primary max-sm:-mb-px max-sm:bg-background"
                : "border-transparent bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {/* Four names don't fit a phone: only the open tab shows its own. */}
            <span className={cn(compact && !active && "max-sm:sr-only")}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
