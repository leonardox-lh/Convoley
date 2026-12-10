"use client";

import { ChevronRight, History } from "lucide-react";
import Link from "next/link";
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
          ) : (
            <>
              {history.adjustments.length > 0 && (
                <ul aria-label="Ajustes manuales" className="flex flex-col gap-2">
                  {history.adjustments.map((adjustment) => (
                    <li
                      key={adjustment.id}
                      className="flex flex-col gap-1 rounded-xl border border-dashed p-3 text-sm"
                    >
                      <p className="font-semibold">
                        Ajuste manual: {adjustment.previousCredits} → {adjustment.newCredits}{" "}
                        {adjustment.newCredits === 1 ? "fecha" : "fechas"}
                      </p>
                      <p className="break-words">“{adjustment.reason}”</p>
                      <p className="text-muted-foreground">
                        <span className="first-letter:uppercase">{adjustment.day}</span> · por{" "}
                        {adjustment.adjustedBy}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <PlanEvents clubSlug={props.clubSlug} entries={history.entries} />
            </>
          )}
        </Modal>
      )}
    </>
  );
}

function PlanEvents(props: {
  clubSlug: string;
  entries: Extract<PlanHistoryResult, { status: "ok" }>["entries"];
}) {
  return props.entries.length === 0 ? (
    <p className="text-sm text-muted-foreground">Aún no usa este plan en ninguna convocatoria.</p>
  ) : (
    <ul
      aria-label="Convocatorias del jugador"
      className="-mx-1 flex max-h-[60vh] flex-col gap-2 overflow-y-auto px-1"
    >
      {props.entries.map((entry) => (
        <li key={entry.registrationId}>
          <Link
            href={`/admin/${props.clubSlug}/convocatorias/${entry.eventId}`}
            className="flex items-center gap-2 rounded-xl border p-3 text-sm hover:bg-muted"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="font-semibold first-letter:uppercase">{entry.title}</p>
              <div className="flex flex-col text-muted-foreground">
                <span className="first-letter:uppercase">{entry.day}</span>
                <span>{entry.time}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {entry.planCredits !== null && entry.status === "paid" ? (
                  // Paid with the plan, not with money: the organizer tells them apart at a glance.
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                    Pagado con plan · {entry.planCredits}{" "}
                    {entry.planCredits === 1 ? "fecha" : "fechas"}
                  </span>
                ) : (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold",
                      REGISTRATION_STATUS_BADGE_CLASSES[entry.status],
                    )}
                  >
                    {REGISTRATION_STATUS_LABELS[entry.status]}
                  </span>
                )}
                {entry.attended && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">
                    Asistió
                  </span>
                )}
              </div>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
