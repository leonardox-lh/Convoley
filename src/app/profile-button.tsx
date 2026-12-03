import { LayoutGrid, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { SantaHat } from "@/components/santa-hat";
import { cn } from "@/lib/utils";
import { type ClubPlan, isClubPro } from "@/modules/billing";
import { findClubBySlug, findFirstClubSlugForMember } from "@/modules/clubs";
import { currentUserId, SIGN_IN_PATH } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "./ingresar/sign-in-with-password";
import { PROFILE_BUTTON_CLASS, SignInPrompt } from "./sign-in-prompt";

/**
 * Right side of every top bar: "Mi club" for club members (owner or helper) and the person icon,
 * which opens the profile when signed in and otherwise nudges to sign in.
 * The club panel has its own "Mi club", so it passes myClub={false}.
 */
export async function ProfileButton({ myClub = true }: { myClub?: boolean }) {
  const userId = await currentUserId();
  if (!userId) {
    return <SignInPrompt signInPath={SIGN_IN_PATH} returnPathParam={RETURN_PATH_PARAM} />;
  }
  const clubSlug = await findFirstClubSlugForMember(userId);
  const plan = clubSlug ? await clubPlan(clubSlug) : null;
  return (
    <div className="flex items-center gap-2">
      {myClub && clubSlug && (
        <Link
          href={`/admin/${clubSlug}`}
          data-header-pill
          className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          <LayoutGrid className="size-4" aria-hidden />
          Mi club
        </Link>
      )}
      <Link
        href="/perfil"
        aria-label={plan ? `Mi perfil · ${PLAN_BADGES[plan].label}` : "Mi perfil"}
        className={PROFILE_BUTTON_CLASS}
      >
        <UserRound className="size-5" aria-hidden />
        <SantaHat className="absolute -top-3.5 left-3 w-9 max-w-none rotate-[12deg]" />
        {plan && <PlanBadge plan={plan} />}
      </Link>
    </div>
  );
}

const PLAN_BADGES: Record<ClubPlan, { label: string; text: string; className: string }> = {
  pro: {
    label: "plan Pro",
    text: "PRO",
    className: "bg-gradient-to-r from-amber-300 to-amber-400 text-amber-950",
  },
  free: { label: "plan Gratis", text: "GRATIS", className: "bg-emerald-500 text-white" },
};

async function clubPlan(clubSlug: string): Promise<ClubPlan | null> {
  const club = await findClubBySlug(clubSlug);
  if (!club) return null;
  return (await isClubPro(club.id)) ? "pro" : "free";
}

/** HU-50: organizers see their club's plan under the profile icon. */
function PlanBadge({ plan }: { plan: ClubPlan }) {
  const badge = PLAN_BADGES[plan];
  return (
    <span
      aria-hidden
      className={cn(
        "absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full px-1.5 py-px text-[9px] leading-tight font-bold tracking-wide whitespace-nowrap shadow-sm ring-2 ring-background",
        badge.className,
      )}
    >
      {plan === "pro" && <Sparkles className="size-2.5" aria-hidden />}
      {badge.text}
    </span>
  );
}
