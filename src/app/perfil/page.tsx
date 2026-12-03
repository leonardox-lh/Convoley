import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { PageHeading, SectionCard } from "@/components/page-heading";
import { VolleyballLoader } from "@/components/volleyball";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatDateInLima } from "@/lib/lima-time";
import { getClubSubscription } from "@/modules/billing";
import { findClubBySlug, findFirstClubSlugForMember } from "@/modules/clubs";
import { currentUserId, getPlayerProfile, SIGN_IN_PATH, signOut } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "../ingresar/sign-in-with-password";
import { PlanCards } from "../plan-cards";
import { ProfileLinks } from "../profile-links";
import { ProfileForm } from "./profile-form";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Mi perfil · Convoley" };

const PROFILE_PATH = "/perfil";

export default function ProfilePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <PageHeading icon={UserRound} eyebrow="Convoley" title="Mi perfil" />
      <Suspense fallback={<VolleyballLoader />}>
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  const userId = await currentUserId();
  if (!userId) {
    redirect(`${SIGN_IN_PATH}?${new URLSearchParams({ [RETURN_PATH_PARAM]: PROFILE_PATH })}`);
  }
  const profile = await getPlayerProfile(userId);
  if (!profile) redirect(SIGN_IN_PATH);
  return (
    <>
      <SectionCard
        title="Mis datos"
        description="Con estos datos te inscribes a las convocatorias."
      >
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <ProfileForm profile={profile} />
        </div>
      </SectionCard>
      {/* The same shortcuts as the home's "Mi perfil", minus this page. */}
      <SectionCard title="Mi actividad">
        <ProfileLinks exclude={PROFILE_PATH} />
      </SectionCard>
      <MyPlan userId={userId} />
      <SignOutButton
        signOutAction={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      />
    </>
  );
}

/** Organizers see their club's plan, the same cards as "Crea tu club" with theirs marked. */
async function MyPlan({ userId }: { userId: string }) {
  const clubSlug = await findFirstClubSlugForMember(userId);
  const club = clubSlug ? await findClubBySlug(clubSlug) : null;
  if (!club) return null;
  const { access } = await getClubSubscription(club.id);
  const description =
    access.plan === "pro"
      ? `${club.name} está en el plan Pro hasta el ${formatDateInLima(access.accessEndsAt)}.`
      : `${club.name} está en el plan Gratis.`;
  return (
    <SectionCard title="Mi plan" description={description}>
      <PlanCards current={access.plan} />
    </SectionCard>
  );
}
