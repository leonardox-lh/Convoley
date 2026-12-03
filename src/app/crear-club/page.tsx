import type { Metadata } from "next";
import { Check, ListChecks, Shield, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { VolleyballLoader } from "@/components/volleyball";
import { cn } from "@/lib/utils";
import { formatSoles } from "@/lib/money";
import { MONTHLY_PRICE_CENTS, TRIAL_DAYS } from "@/modules/billing";
import { redirect } from "next/navigation";
import { auth, canCreateClub, currentUserId, SIGN_IN_PATH } from "@/modules/identity";
import { RETURN_PATH_PARAM } from "../ingresar/sign-in-with-password";
import { ChristmasGift } from "./christmas-gift";
import { ConvoleyTikTokButton, ConvoleyWhatsAppButton } from "../whatsapp-button";
import { REQUEST_ACCESS_PATH } from "./request-access";

export const metadata: Metadata = { title: "Crea tu club · Convoley" };

const NEW_CLUB_PATH = "/club/nuevo";

// shortcut: plan features are display-only for now; nothing enforces them yet.
const PLANS = [
  {
    name: "Gratis",
    icon: ListChecks,
    price: "S/ 0",
    period: "siempre",
    included: ["4 convocatorias al mes", "Arma tu lista de inscritos"],
    excluded: [
      "Armar equipos y partidos",
      "Finanzas y descargas",
      "Tienda del club",
      "Planes para jugadores",
    ],
  },
  {
    name: "Pro",
    icon: Sparkles,
    price: formatSoles(MONTHLY_PRICE_CENTS),
    period: "al mes",
    included: [
      "Convocatorias ilimitadas",
      "Arma tu lista de inscritos",
      "Armar equipos y partidos",
      "Finanzas y descargas",
      "Tienda del club",
      "Planes para jugadores",
    ],
    excluded: [],
    highlight: true,
  },
];

/** Club creation is invite-only: this page explains how to ask for access. */
export default function RequestClubAccessPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <PageHeading icon={Shield} eyebrow="Convoley" title="Crea tu club">
        Para crear tu club, primero escríbenos y te damos acceso.
      </PageHeading>
      <ChristmasGift trialDays={TRIAL_DAYS} />
      <div className="mt-2 grid grid-cols-2 items-stretch gap-3">
        {PLANS.map(({ icon: Icon, ...plan }) => (
          <section
            key={plan.name}
            className={cn(
              "relative flex flex-col gap-4 rounded-3xl border p-4 shadow-sm",
              plan.highlight
                ? "border-transparent bg-gradient-to-br from-primary via-primary to-blue-900 text-primary-foreground shadow-lg shadow-primary/30"
                : "bg-card",
            )}
          >
            {plan.highlight && (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 shadow-sm">
                Recomendado
              </span>
            )}
            <div className="flex flex-col gap-2">
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-xl",
                  plan.highlight ? "bg-white/15" : "bg-secondary text-secondary-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <h2 className="font-semibold">{plan.name}</h2>
              <p className="flex flex-col leading-tight">
                <span className="text-2xl font-bold tracking-tight">{plan.price}</span>
                <span
                  className={cn(
                    "text-xs",
                    plan.highlight ? "text-primary-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {plan.highlight ? `al mes · ${TRIAL_DAYS} días gratis` : plan.period}
                </span>
              </p>
            </div>
            <ul
              className={cn(
                "flex flex-col gap-2.5 border-t pt-3 text-sm",
                plan.highlight && "border-white/20",
              )}
            >
              {plan.included.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
                      plan.highlight ? "bg-white text-primary" : "bg-emerald-100 text-emerald-700",
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                  </span>
                  {feature}
                </li>
              ))}
              {plan.excluded.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-muted-foreground">
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted">
                    <X className="size-3" strokeWidth={3} aria-hidden />
                  </span>
                  <span className="line-through decoration-muted-foreground/40">
                    <span className="sr-only">No incluye: </span>
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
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
