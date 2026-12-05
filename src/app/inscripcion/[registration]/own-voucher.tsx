"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PhotoViewer } from "@/components/photo-viewer";
import { Button } from "@/components/ui/button";
import { replaceVoucherAction, withdrawVoucherAction } from "./actions";
import { VoucherForm } from "./voucher-form";

const BLUE_OUTLINE = "border-primary text-primary hover:bg-primary/10 hover:text-primary";

/** The screenshot the player sent: to see it again and, while it waits, change or delete it. */
export function OwnVoucher(props: {
  registrationId: string;
  /** Signed, short-lived path to the private image. */
  imageUrl: string;
  /** Only while the organizer hasn't reviewed it yet. */
  editable: boolean;
  maxBytes: number;
  noteMaxLength: number;
}) {
  const [step, setStep] = useState<"view" | "change" | "confirm">("view");
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();

  const confirmRemove = () =>
    startRemoving(async () => {
      const error = await withdrawVoucherAction(props.registrationId);
      if (error) return setRemoveError(error);
      setStep("view");
    });

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="font-semibold">Tu captura</h2>
      <PhotoViewer
        src={props.imageUrl}
        alt="Captura de tu pago"
        className="mx-auto max-h-60 w-auto rounded-lg border object-contain"
      />
      {props.editable && step !== "change" && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className={`h-11 flex-1 ${BLUE_OUTLINE}`}
            onClick={() => setStep("change")}
          >
            Cambiar captura
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label="Eliminar captura"
            onClick={() => {
              setRemoveError(null);
              setStep("confirm");
            }}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
      {step === "change" && (
        <>
          <VoucherForm
            action={replaceVoucherAction}
            hidden={{ registrationId: props.registrationId }}
            maxBytes={props.maxBytes}
            noteMaxLength={props.noteMaxLength}
          />
          <Button type="button" variant="ghost" onClick={() => setStep("view")}>
            Cancelar
          </Button>
        </>
      )}
      {step === "confirm" && (
        <ConfirmDialog
          title="¿Eliminar tu captura?"
          description="El organizador ya no la verá y tu inscripción vuelve a pendiente de pago. Mantienes tu cupo."
          confirmLabel="Eliminar"
          pending={removing}
          error={removeError}
          onConfirm={confirmRemove}
          onCancel={() => setStep("view")}
        />
      )}
    </section>
  );
}
