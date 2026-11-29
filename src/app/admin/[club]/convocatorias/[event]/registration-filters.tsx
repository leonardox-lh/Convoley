"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { cn } from "@/lib/utils";

/**
 * Payment-status tabs over the registrations. Each tab reloads the page from the server, so the
 * list (children) gives way to the ball until it arrives, and the page keeps its scroll.
 */
export function RegistrationFilters(props: {
  tabs: { href: string; label: string; active: boolean }[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <>
      <nav
        aria-label="Filtrar por estado de pago"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
      >
        {props.tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            scroll={false}
            aria-current={tab.active ? "page" : undefined}
            onClick={(event) => {
              // A plain click goes through the transition; ctrl/cmd-click still opens a new tab.
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              startTransition(() => router.push(tab.href, { scroll: false }));
            }}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              tab.active
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-primary/15",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {pending ? <VolleyballLoader /> : props.children}
    </>
  );
}
