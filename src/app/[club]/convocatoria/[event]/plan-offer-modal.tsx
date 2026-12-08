"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { payWithCreditAction } from "../../../inscripcion/[registration]/actions";
import { PayWithCreditForm } from "../../../inscripcion/[registration]/pay-with-credit-form";
import { PlanThumb } from "../../../plan-thumb";
import { JUST_REGISTERED_PARAM } from "./just-registered";
import type { PlanOffer } from "./plan-offer";

/** HU-50: right after signing up, the player's plan that pays this event, one tap away. */
export function PlanOfferModal({
  registrationId,
  offer,
}: {
  registrationId: string;
  offer: PlanOffer;
}) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const close = () => {
    setOpen(false);
    // A reload or a shared link shouldn't offer the plan again.
    const url = new URL(window.location.href);
    url.searchParams.delete(JUST_REGISTERED_PARAM);
    window.history.replaceState(null, "", url);
  };
  return (
    <Modal title="Tienes un plan para esta convocatoria" onClose={close}>
      <div className="flex gap-3">
        <PlanThumb url={offer.photoUrl} />
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-semibold">{offer.name}</p>
          <p>{offer.expiresOn ? `Vence el ${offer.expiresOn}` : "Sin vencimiento"}</p>
          <p>
            {offer.creditsRemaining === null
              ? "Fechas ilimitadas"
              : `Te ${offer.creditsRemaining === 1 ? "queda 1 fecha" : `quedan ${offer.creditsRemaining} fechas`}`}
          </p>
        </div>
      </div>
      <PayWithCreditForm
        registrationId={registrationId}
        action={payWithCreditAction}
        label="Usar plan"
      />
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-11 border-primary text-primary"
        onClick={close}
      >
        No, pagaré normal
      </Button>
    </Modal>
  );
}
