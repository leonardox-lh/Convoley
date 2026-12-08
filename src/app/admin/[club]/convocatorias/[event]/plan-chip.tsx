"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";

/** A sign-up paid with plan dates: the chip says so, and a tap tells which plan. */
export function PlanChip(props: { playerName: string; planName: string; credits: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ver el plan que usó ${props.playerName}`}
        className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary hover:bg-primary/20"
      >
        Plan
      </button>
      {open && (
        <Modal title="Pagó con su plan" onClose={() => setOpen(false)}>
          <p className="text-sm">
            <span className="font-semibold">{props.planName}</span> · se descontó{" "}
            {props.credits === 1 ? "1 fecha" : `${props.credits} fechas`}.
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-11 rounded-lg border border-primary text-sm font-semibold text-primary hover:bg-primary/10"
          >
            Cerrar
          </button>
        </Modal>
      )}
    </>
  );
}
