"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { fieldClass } from "@/components/form";
import { Button } from "@/components/ui/button";
import { endProAction, giveProDaysAction } from "./actions";

const DEFAULT_GIFT_DAYS = 30;

/** HU-50: the owner gives a club Pro days, or takes its Pro away now. */
export function ProControls(props: {
  clubId: string;
  clubName: string;
  isPro: boolean;
  maxDays: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <form action={giveProDaysAction} className="flex items-center gap-2">
        <input type="hidden" name="clubId" value={props.clubId} />
        <input
          type="number"
          name="days"
          min={1}
          max={props.maxDays}
          defaultValue={DEFAULT_GIFT_DAYS}
          aria-label={`Días Pro para ${props.clubName}`}
          className={`${fieldClass} h-9 w-20`}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="border-primary text-primary hover:bg-primary/10 hover:text-primary"
        >
          Dar días Pro
        </Button>
      </form>
      {props.isPro && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setConfirming(true)}
        >
          Quitar Pro
        </Button>
      )}
      {confirming && (
        <ConfirmDialog
          title="¿Quitar el Pro?"
          description={`${props.clubName} pasa al plan Gratis ahora. No se borra nada y los pagos registrados se quedan en el historial.`}
          confirmLabel="Quitar Pro"
          pending={pending}
          onConfirm={() =>
            startTransition(async () => {
              const formData = new FormData();
              formData.set("clubId", props.clubId);
              await endProAction(formData);
              setConfirming(false);
            })
          }
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
