"use client";

import { History } from "lucide-react";
import { useState, useTransition } from "react";
import { FormMessage } from "@/components/form";
import { Modal } from "@/components/modal";
import { cn } from "@/lib/utils";
import {
  REGISTRATION_STATUS_BADGE_CLASSES,
  REGISTRATION_STATUS_LABELS,
} from "../../../../registration-status";
import { loadPlanHistoryAction, type PlanHistoryResult } from "./history-actions";

/** HU-51: icon that opens a player's plan history, loaded only when the organizer asks for it. */
export function PlanHistoryButton(props: {
  clubSlug: string;
  purchaseId: string;
  playerName: string;
  /** Dates used and expiry, already written for the organizer. */
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<PlanHistoryResult | null>(null);
  const [pending, startTransition] = useTransition();
  const show = () => {
    setOpen(true);
    setHistory(null);
    startTransition(async () =>
      setHistory(
        await loadPlanHistoryAction({ clubSlug: props.clubSlug, purchaseId: props.purchaseId }),
      ),
    );
  };
  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={`Ver historial de ${props.playerName}`}
        title="Ver historial"
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10"
      >
        <History className="size-5" aria-hidden />
      </button>
      {open && (
        <Modal
          title={`Historial de ${props.playerName}`}
          onClose={() => setOpen(false)}
          className="max-w-sm"
        >
          <p className="text-sm text-muted-foreground">{props.summary}</p>
          {pending || !history ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : history.status === "error" ? (
            <FormMessage tone="error">{history.message}</FormMessage>
          ) : history.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no se inscribe a convocatorias.</p>
          ) : (
            <ul
              aria-label="Convocatorias del jugador"
              className="-mx-1 flex max-h-[60vh] flex-col gap-2 overflow-y-auto px-1"
            >
              {history.entries.map((entry) => (
                <li
                  key={entry.registrationId}
                  className="flex flex-col gap-1.5 rounded-xl border p-3 text-sm"
                >
                  <p className="font-semibold first-letter:uppercase">{entry.title}</p>
                  <div className="flex flex-col text-muted-foreground">
                    <span className="first-letter:uppercase">{entry.day}</span>
                    <span>{entry.time}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        REGISTRATION_STATUS_BADGE_CLASSES[entry.status],
                      )}
                    >
                      {REGISTRATION_STATUS_LABELS[entry.status]}
                    </span>
                    {entry.planCredits !== null && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        Con el plan · {entry.planCredits}{" "}
                        {entry.planCredits === 1 ? "fecha" : "fechas"}
                      </span>
                    )}
                    {entry.attended && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">
                        Asistió
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </>
  );
}
