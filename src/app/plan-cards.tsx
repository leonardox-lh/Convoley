import { Check, ListChecks, Sparkles, X } from "lucide-react";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { type ClubPlan, MONTHLY_PRICE_CENTS, TRIAL_DAYS } from "@/modules/billing";

const PLANS = [
  {
    id: "free",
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
    id: "pro",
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
] satisfies { id: ClubPlan; [key: string]: unknown }[];

/** The Gratis and Pro plans side by side; `current` marks the club's own plan. */
export function PlanCards({ current }: { current?: ClubPlan }) {
  return (
    <div className="mt-2 grid grid-cols-2 items-stretch gap-3">
      {PLANS.map(({ icon: Icon, ...plan }) => {
        const isCurrent = plan.id === current;
        const badge = isCurrent
          ? "Tu plan actual"
          : !current && plan.highlight
            ? "Recomendado"
            : null;
        return (
          <section
            key={plan.name}
            aria-current={isCurrent || undefined}
            className={cn(
              "relative flex flex-col gap-4 rounded-3xl border p-4 shadow-sm",
              plan.highlight
                ? "border-transparent bg-gradient-to-br from-primary via-primary to-blue-900 text-primary-foreground shadow-lg shadow-primary/30"
                : "bg-card",
              isCurrent && "ring-4 ring-amber-400 ring-offset-2 ring-offset-background",
              current && !isCurrent && "opacity-70",
            )}
          >
            {badge && (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 shadow-sm">
                {badge}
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
                  {plan.highlight && !current ? `al mes · ${TRIAL_DAYS} días gratis` : plan.period}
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
        );
      })}
    </div>
  );
}
