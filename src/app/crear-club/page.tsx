import type { Metadata } from "next";
import { Shield } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { VolleyballLoader } from "@/components/volleyball";
import { cn } from "@/lib/utils";
import { TRIAL_DAYS } from "@/modules/billing";
import { redirect } from "next/navigation";
import { auth, canCreateClub, currentUserId, SIGN_IN_PATH } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "../ingresar/sign-in-with-password";
import { PlanCards } from "../plan-cards";
import { ChristmasGift } from "./christmas-gift";
import { ConvoleyTikTokButton, ConvoleyWhatsAppButton } from "../whatsapp-button";
import { REQUEST_ACCESS_PATH } from "./request-access";

export const metadata: Metadata = { title: "Crea tu club · Convoley" };

const NEW_CLUB_PATH = "/club/nuevo";

/** Club creation is invite-only: this page explains how to ask for access. */
export default function RequestClubAccessPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <PageHeading icon={Shield} eyebrow="Convoley" title="Crea tu club">
        Para crear tu club, primero escríbenos y te damos acceso.
      </PageHeading>
      <ChristmasGift trialDays={TRIAL_DAYS} />
      <PlanCards />
      <Suspense fallback={<VolleyballLoader />}>
        <NextStep />
      </Suspense>
    </main>
  );
}

/** Already approved: straight to creating the club. Otherwise: WhatsApp, with their email filled in. */
async function NextStep() {
  const userId = await currentUserId();
  // Signed in first, so the message carries the email to approve.
  if (!userId) {
    redirect(
      `${SIGN_IN_PATH}?${new URLSearchParams({ [RETURN_PATH_PARAM]: REQUEST_ACCESS_PATH })}`,
    );
  }
  if (await canCreateClub(userId)) {
    return (
      <Link href={NEW_CLUB_PATH} className={cn(buttonVariants({ size: "lg" }), "h-11")}>
        Ya tienes acceso: crea tu club
      </Link>
    );
  }
  const email = (await auth())?.user?.email;
  const message = email
    ? `Hola, quiero crear mi club en Convoley. Mi correo es ${email}`
    : "Hola, quiero crear mi club en Convoley.";
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-center text-sm font-medium text-muted-foreground">Contáctanos por</h2>
      <div className="grid grid-cols-2 gap-2">
        <ConvoleyWhatsAppButton message={message} />
        <ConvoleyTikTokButton />
      </div>
    </section>
  );
}
