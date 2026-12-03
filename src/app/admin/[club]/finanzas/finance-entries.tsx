"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, floatingFieldClass, FormMessage, submitKeepingValues } from "@/components/form";
import { Toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { addFinanceEntryAction, type FinanceEntryState, removeFinanceEntryAction } from "./actions";
import type { FinanceEntry } from "./finance-summary";

export const INCOME_TEXT_CLASS = "text-emerald-700 dark:text-emerald-400";
export const EXPENSE_TEXT_CLASS = "text-red-600 dark:text-red-400";

/** The event's extra incomes and expenses, each removable, plus a form to add one. */
export function FinanceEntries(props: {
  clubSlug: string;
  eventId: string;
  entries: FinanceEntry[];
}) {
  return (
    <div className="flex flex-col gap-3">
      {props.entries.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {props.entries.map((entry) => (
            <EntryItem key={entry.id} clubSlug={props.clubSlug} entry={entry} />
          ))}
        </ul>
      )}
      <AddEntryForm clubSlug={props.clubSlug} eventId={props.eventId} />
    </div>
  );
}

function EntryItem({ clubSlug, entry }: { clubSlug: string; entry: FinanceEntry }) {
  const [state, remove, pending] = useActionState<FinanceEntryState, FormData>(
    removeFinanceEntryAction,
    { status: "idle" },
  );
  const [confirming, setConfirming] = useState(false);
  const deleteForm = useRef<HTMLFormElement>(null);
  const isIncome = entry.kind === "income";

  return (
    <li className="flex items-center gap-2 px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-medium">{entry.description}</p>
        <p className="text-xs text-muted-foreground">{isIncome ? "Ingreso" : "Gasto"}</p>
      </div>
      <p
        className={cn(
          "shrink-0 text-sm font-semibold",
          isIncome ? INCOME_TEXT_CLASS : EXPENSE_TEXT_CLASS,
        )}
      >
        {isIncome ? "+" : "−"} {formatSoles(entry.amountCents)}
      </p>
      <form ref={deleteForm} action={remove}>
        <input type="hidden" name="clubSlug" value={clubSlug} />
        <input type="hidden" name="entryId" value={entry.id} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={pending}
          aria-label={`Eliminar ${entry.description}`}
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </form>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {confirming && (
        <ConfirmDialog
          title={isIncome ? "¿Eliminar este ingreso?" : "¿Eliminar este gasto?"}
          description={`"${entry.description}" (${formatSoles(entry.amountCents)}) dejará de contar en la ganancia. Esto no se puede deshacer.`}
          confirmLabel="Eliminar"
          onConfirm={() => {
            setConfirming(false);
            deleteForm.current?.requestSubmit();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </li>
  );
}

function AddEntryForm(props: { clubSlug: string; eventId: string }) {
  const [state, action, pending] = useActionState<FinanceEntryState, FormData>(
    addFinanceEntryAction,
    { status: "idle" },
  );
  // A new key after each save empties the fields; on errors they keep what was typed.
  const savedAt = state.status === "saved" ? state.savedAt : 0;

  return (
    <form key={savedAt} onSubmit={submitKeepingValues(action)} className="flex flex-col gap-2">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="eventId" value={props.eventId} />
      <div className="flex gap-2">
        <Field label="Otro gasto o ingreso" className="min-w-0 flex-1">
          <input
            name="description"
            required
            maxLength={60}
            placeholder="Pelotas, árbitro, auspicio…"
            className={floatingFieldClass}
          />
        </Field>
        <Field label="Monto (S/)" className="w-28 shrink-0">
          <input
            name="amount"
            required
            inputMode="decimal"
            placeholder="0.00"
            className={floatingFieldClass}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="submit"
          name="kind"
          value="expense"
          variant="outline"
          className="h-11 gap-1.5 border-red-600 bg-transparent text-red-600 hover:bg-red-600/10 hover:text-red-600"
          disabled={pending}
        >
          <Minus aria-hidden />
          Agregar gasto
        </Button>
        <Button
          type="submit"
          name="kind"
          value="income"
          variant="outline"
          className="h-11 gap-1.5 border-emerald-700 bg-transparent text-emerald-700 hover:bg-emerald-700/10 hover:text-emerald-700"
          disabled={pending}
        >
          <Plus aria-hidden />
          Agregar ingreso
        </Button>
      </div>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {state.status === "saved" && <Toast key={state.savedAt}>Guardado.</Toast>}
    </form>
  );
}
