import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { PageHeading, SectionCard } from "@/components/page-heading";
import { VolleyballLoader } from "@/components/volleyball";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUserId, getPlayerProfile, SIGN_IN_PATH, signOut } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "../ingresar/sign-in-with-password";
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
      <SignOutButton
        signOutAction={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      />
    </>
  );
}
