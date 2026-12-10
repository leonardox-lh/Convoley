"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { fieldClass, FormMessage } from "@/components/form";
import { Modal } from "@/components/modal";
import { BLUE_OUTLINE_BUTTON } from "../../(panel)/panel-buttons";
import { adjustPlanCreditsAction } from "./adjust-actions";

const dates = (count: number) => (count === 1 ? "1 fecha" : `${count} fechas`);

/** HU-52: the organizer fixes by hand the dates left on a player's plan, saying why. */
export function AdjustCreditsButton(props: {
  clubSlug: string;
  purchaseId: string;
  playerName: string;
  creditsRemaining: number;
  creditCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [newCredits, setNewCredits] = useState(String(props.creditsRemaining));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const show = () => {
    setNewCredits(String(props.creditsRemaining));
    setReason("");
    setError(null);
    setOpen(true);
  };
  const save = () =>
    startTransition(async () => {
      const result = await adjustPlanCreditsAction({
        clubSlug: props.clubSlug,
        purchaseId: props.purchaseId,
        expectedCredits: props.creditsRemaining,
        newCredits: Number(newCredits),
        reason,
      });
      setConfirming(false);
      if (result.status === "error") return setError(result.message);
      setOpen(false);
    });

  return (
    <>
      <button type="button" onClick={show} className={BLUE_OUTLINE_BUTTON}>
        <SlidersHorizontal aria-hidden />
        Ajustar fechas
      </button>
      {open && !confirming && (
        <Modal
          title={`Ajustar fechas de ${props.playerName}`}
          onClose={() => setOpen(false)}
          className="max-w-sm"
        >
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              setConfirming(true);
            }}
          >
            <p className="text-sm text-muted-foreground">
              Hoy le quedan {dates(props.creditsRemaining)} de {props.creditCount}. Úsalo si una
              convocatoria no se descontó del plan.
            </p>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Fechas que le quedan
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={props.creditCount}
                step={1}
                required
                value={newCredits}
                onChange={(event) => setNewCredits(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Motivo
              <input
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="No se descontó el sábado 5"
                className={fieldClass}
              />
            </label>
            {error && <FormMessage tone="error">{error}</FormMessage>}
            <button type="submit" className={BLUE_OUTLINE_BUTTON}>
              Guardar
            </button>
          </form>
        </Modal>
      )}
      {open && confirming && (
        <ConfirmDialog
          title="¿Ajustar las fechas?"
          description={`A ${props.playerName} le quedarán ${dates(Number(newCredits))} (antes ${props.creditsRemaining}). El ajuste queda en su historial.`}
          confirmLabel="Sí, ajustar"
          pending={pending}
          onConfirm={save}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
