"use client";

import { ChevronDown, UserPlus } from "lucide-react";
import { useActionState } from "react";
import { FormMessage, OptionalSelect, submitKeepingValues, TextField } from "@/components/form";
import { Toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import type { PositionAvailability } from "@/modules/registrations";
import { GenderSelect } from "../../../../gender-select";
import { LEVEL_LABELS } from "../../../../player-labels";
import { PositionSelect } from "../../../../position-select";
import { ToggleField } from "../event-fields";
import { addPlayerAction, type RegistrationActionState } from "./actions";

export function AddPlayerForm(props: {
  clubSlug: string;
  eventId: string;
  isMixed: boolean;
  /** The event's line-up (required free spot), or null for an optional position. */
  positions: PositionAvailability[] | null;
}) {
  const [state, formAction, pending] = useActionState<RegistrationActionState, FormData>(
    addPlayerAction,
    { status: "idle" },
  );

  return (
    <details className="group rounded-2xl border bg-card p-4 shadow-xs">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
        <UserPlus className="size-4 text-primary" aria-hidden />
        Agregar jugador
        <ChevronDown
          className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <form
        // Remount after each add so the fields clear for the next player.
        key={state.status === "done" ? state.message : "form"}
        onSubmit={submitKeepingValues(formAction)}
        className="mt-4 flex flex-col gap-3"
      >
        <input type="hidden" name="clubSlug" value={props.clubSlug} />
        <input type="hidden" name="eventId" value={props.eventId} />
        <TextField label="Nombre" name="firstName" autoComplete="off" />
        <TextField
          label="Apellido (opcional)"
          required={false}
          name="lastName"
          autoComplete="off"
        />
        <TextField
          label="Celular (opcional)"
          required={false}
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          placeholder="987654321"
        />
        {/* Required with the event's line-up; without it both are optional, side by side. */}
        <div className={props.positions ? "flex flex-col gap-3" : "grid grid-cols-2 gap-3"}>
          <PositionSelect positions={props.positions} takesSeat />
          <OptionalSelect label="Nivel" name="level" options={LEVEL_LABELS} />
        </div>
        {props.isMixed && <GenderSelect />}
        <ToggleField
          name="markPaid"
          title="Pago manual"
          text="Ya te pagó en efectivo o por transferencia."
        />
        {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
        {state.status === "done" && <Toast key={state.savedAt}>{state.message}</Toast>}
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          Agregar
        </Button>
      </form>
    </details>
  );
}
