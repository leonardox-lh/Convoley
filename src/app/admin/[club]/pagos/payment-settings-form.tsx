"use client";

import { useActionState, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SelectPicker } from "@/components/date-time-pickers";
import { FormMessage, submitKeepingValues, TextField } from "@/components/form";
import { FileField } from "@/components/file-field";
import { Button } from "@/components/ui/button";
// Type only: this is a client component and the module index pulls in server code.
import type { PaymentApp } from "@/modules/clubs";
import { PAYMENT_APP_LABELS } from "../../../[club]/convocatoria/[event]/payment-instructions";
import {
  removePaymentQrAction,
  updatePaymentSettingsAction,
  type PaymentSettingsState,
} from "./actions";

export function PaymentSettingsForm(props: {
  clubSlug: string;
  defaults: {
    paymentApp: PaymentApp | null;
    paymentPhone: string | null;
    paymentHolderName: string | null;
  };
  /** The saved QR, shown inside its field until another image is chosen. */
  qrUrl: string | null;
}) {
  const [confirmingRemoveQr, setConfirmingRemoveQr] = useState(false);
  const [state, formAction, pending] = useActionState<PaymentSettingsState, FormData>(
    updatePaymentSettingsAction,
    { status: "idle" },
  );

  return (
    <form onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <SelectPicker
        label="Cobras con"
        name="paymentApp"
        defaultValue={props.defaults.paymentApp ?? "yape"}
        options={Object.entries(PAYMENT_APP_LABELS).map(([value, label]) => ({
          value,
          label: (
            <span className="inline-flex items-center gap-2 align-middle">
              {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static icon */}
              <img src={`/payment-apps/${value}.png`} alt="" className="size-5 rounded-md" />
              {label}
            </span>
          ),
        }))}
      />
      <TextField
        label="Número de celular"
        name="paymentPhone"
        type="tel"
        inputMode="numeric"
        placeholder="987654321"
        defaultValue={props.defaults.paymentPhone?.replace(/^\+51/, "") ?? ""}
      />
      <TextField
        label="Nombre del titular"
        name="paymentHolderName"
        placeholder="Como aparece en tu Yape o Plin"
        defaultValue={props.defaults.paymentHolderName ?? ""}
      />
      <FileField
        label="Imagen del QR (opcional)"
        currentImage={props.qrUrl}
        onRemoveCurrent={() => setConfirmingRemoveQr(true)}
        name="qr"
        accept="image/jpeg,image/png,image/webp"
        hint="Captura del QR de tu Yape o Plin. JPG, PNG o WebP de hasta 2 MB."
      />
      {confirmingRemoveQr && (
        <RemoveQrDialog clubSlug={props.clubSlug} onCancel={() => setConfirmingRemoveQr(false)} />
      )}
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}

function RemoveQrDialog(props: { clubSlug: string; onCancel: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <ConfirmDialog
      title="¿Quitar el QR?"
      description="Tus jugadores ya no verán el QR al pagar. Puedes subir otro cuando quieras."
      confirmLabel="Quitar"
      pending={pending}
      onConfirm={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("clubSlug", props.clubSlug);
          await removePaymentQrAction(formData);
        })
      }
      onCancel={props.onCancel}
    />
  );
}
