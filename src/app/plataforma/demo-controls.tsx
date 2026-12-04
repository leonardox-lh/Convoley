"use client";

import { RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { resetDemoAction, type ResetDemoState, setDemoAction } from "./actions";

/** The club potential customers try: mark it as demo, then reset it after each trial. */
export function DemoControls(props: { clubId: string; clubName: string; isDemo: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState<ResetDemoState>({ status: "idle" });
  const [pending, startTransition] = useTransition();

  return (
    <>
      <form action={setDemoAction}>
        <input type="hidden" name="clubId" value={props.clubId} />
        <input type="hidden" name="isDemo" value={props.isDemo ? "false" : "true"} />
        <Button type="submit" size="sm" variant="outline">
          {props.isDemo ? "Quitar demo" : "Usar como demo"}
        </Button>
      </form>
      {props.isDemo && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1.5 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            setState({ status: "idle" });
            setConfirming(true);
          }}
        >
          <RotateCcw aria-hidden />
          Restaurar demo
        </Button>
      )}
      {state.status === "done" && (
        <p role="status" className="basis-full text-sm text-emerald-700">
          Demo restaurado: {props.clubName} quedó como nuevo.
        </p>
      )}
      {confirming && (
        <ConfirmDialog
          title="¿Restaurar el demo?"
          description={`Se borra todo lo que hicieron en ${props.clubName} (convocatorias, inscritos, pagos, tienda, planes, eventos y finanzas) y vuelve a quedar armado con los datos de ejemplo. Sus organizadores se mantienen. No se puede deshacer.`}
          confirmLabel={pending ? "Restaurando…" : "Restaurar demo"}
          pending={pending}
          error={state.status === "error" ? state.message : null}
          onConfirm={() =>
            startTransition(async () => {
              const result = await resetDemoAction(props.clubId);
              setState(result);
              if (result.status === "done") setConfirming(false);
            })
          }
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
