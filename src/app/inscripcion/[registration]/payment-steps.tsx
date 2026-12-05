import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Pendiente", "En revisión", "Pagado"] as const;
const STEP_BY_STATUS = { pending_payment: 0, in_review: 1, paid: 2 } as const;

export type PaymentStepStatus = keyof typeof STEP_BY_STATUS;

/**
 * Where the player's payment stands, in the same look as the event steps: sending a screenshot
 * moves it to "En revisión", deleting it goes back to "Pendiente", approval reaches "Pagado".
 */
export function PaymentSteps(props: { status: PaymentStepStatus }) {
  const active = STEP_BY_STATUS[props.status];
  const paid = props.status === "paid";
  return (
    <nav aria-label="Estado de tu pago">
      <ol className="relative grid grid-cols-3">
        <span
          aria-hidden
          className="absolute top-4 right-[16.667%] left-[16.667%] h-1 -translate-y-1/2 overflow-hidden rounded-full bg-border"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${(active / (STEPS.length - 1)) * 100}%` }}
          />
        </span>
        {STEPS.map((label, index) => {
          const isDone = index < active || paid;
          const isActive = index === active;
          return (
            <li
              key={label}
              aria-current={isActive ? "step" : undefined}
              className="relative z-10 flex flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold ring-4 ring-background",
                  isActive
                    ? "scale-110 border-primary bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : isDone
                      ? "border-primary bg-background text-primary"
                      : "border-border bg-background text-muted-foreground",
                )}
              >
                {isDone ? <Check className="size-4" strokeWidth={3} aria-hidden /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-xs font-semibold",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
