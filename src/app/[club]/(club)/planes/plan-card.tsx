"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { REGISTRATION_STATUS_BADGE_CLASSES } from "../../../registration-status";
import { PlanThumb } from "../../../plan-thumb";

export interface PublicPlan {
  name: string;
  terms: string;
  communities: string;
  priceCents: number;
  photoUrl: string | null;
  inReview: boolean;
}

/**
 * A plan in the club's list: tapping it opens the plan in detail, like a store product. The
 * bottom row (`footer`) holds the price, and the purchase form when the player can buy it.
 */
export function PlanCard(props: { plan: PublicPlan; footer: React.ReactNode }) {
  const { plan } = props;
  const [open, setOpen] = useState(false);
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex gap-3 p-4 text-left transition-colors hover:bg-primary/5"
      >
        <PlanThumb url={plan.photoUrl} />
        <PlanSummary plan={plan} />
      </button>
      <div className="border-t px-4 py-3">{props.footer}</div>
      {open && (
        <Modal title={plan.name} onClose={() => setOpen(false)} className="max-w-sm">
          {plan.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- served by our own route
            <img
              src={plan.photoUrl}
              alt={plan.name}
              className="max-h-[60vh] w-full rounded-xl bg-muted object-contain"
            />
          )}
          <p className="text-2xl font-extrabold tracking-tight text-primary">
            {formatSoles(plan.priceCents)}
          </p>
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            <p>{plan.terms}</p>
            <p>Vale para: {plan.communities}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-11 rounded-lg border text-sm font-semibold transition-colors hover:bg-muted"
          >
            Cerrar
          </button>
        </Modal>
      )}
    </li>
  );
}

function PlanSummary({ plan }: { plan: PublicPlan }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="font-medium">{plan.name}</p>
      <p className="text-sm text-muted-foreground">{plan.terms}</p>
      <p className="text-sm text-muted-foreground">Vale para: {plan.communities}</p>
      {plan.inReview && (
        <span
          className={cn(
            "mt-1 w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold",
            REGISTRATION_STATUS_BADGE_CLASSES.in_review,
          )}
        >
          En revisión
        </span>
      )}
    </div>
  );
}
