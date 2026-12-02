"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const PROFILE_BUTTON_CLASS =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-md ring-1 ring-border transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/** The person icon for visitors: goes straight to sign-in, coming back to this page after. */
export function SignInPrompt(props: { signInPath: string; returnPathParam: string }) {
  const pathname = usePathname();
  return (
    <Link
      href={`${props.signInPath}?${new URLSearchParams({ [props.returnPathParam]: pathname })}`}
      aria-label="Iniciar sesión"
      className={PROFILE_BUTTON_CLASS}
    >
      <UserRound className="size-5" aria-hidden />
    </Link>
  );
}
