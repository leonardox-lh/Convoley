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
import { WHATSAPP_PATH } from "../player-details";
import { REQUEST_ACCESS_PATH } from "./request-access";

export const metadata: Metadata = { title: "Crea tu club · Convoley" };

// Convoley's WhatsApp: whoever wants a club writes here and the platform admin grants access.
const WHATSAPP_NUMBER = "51931498217";
const NEW_CLUB_PATH = "/club/nuevo";

const STEPS = [
  "Escríbenos por WhatsApp: el mensaje ya lleva tu correo.",
  "Te damos acceso a ese correo.",
  `Entras con Google y creas tu club, con ${TRIAL_DAYS} días de prueba gratis.`,
];

/** Club creation is invite-only: this page explains how to ask for access. */
export default function RequestClubAccessPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <PageHeading icon={Shield} eyebrow="Convoley" title="Crea tu club">
        Por ahora los clubes entran por invitación.
      </PageHeading>
      <ol className="flex flex-col gap-3">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {index + 1}
            </span>
            <span className="text-sm">{step}</span>
          </li>
        ))}
      </ol>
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
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ size: "lg" }),
        "h-11 gap-2 bg-[#25D366] text-white hover:bg-[#1ebe5a]",
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
        <path d={WHATSAPP_PATH} />
      </svg>
      WhatsApp
    </a>
  );
}
