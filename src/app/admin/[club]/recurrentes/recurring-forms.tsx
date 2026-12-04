"use client";

import { SelectPicker } from "@/components/date-time-pickers";
import { useActionState } from "react";
import { TimePicker } from "@/components/date-time-pickers";
import { Button } from "@/components/ui/button";
import { Field, floatingFieldClass } from "@/components/form";
import { Toast } from "@/components/toast";
import type { SavedVenue } from "@/components/location-picker";
import { EventFields, FormMessage, submitKeepingValues } from "../convocatorias/event-fields";
import { WEEKDAY_LABELS } from "./weekdays";
import { createRecurringEventAction, setPausedAction, type RecurringEventState } from "./actions";

const DEFAULT_PUBLISH_DAYS_BEFORE = 6;

export function NewRecurringEventForm(props: {
  clubSlug: string;
  communities: { id: string; name: string }[];
  savedVenues: SavedVenue[];
  maxPublishDaysBefore: number;
  hasPlans: boolean;
  venuePhotos: boolean;
}) {
  const [state, formAction, pending] = useActionState<RecurringEventState, FormData>(
    createRecurringEventAction,
    { status: "idle" },
  );
  const schedule = (
    <>
      <SelectPicker
        label="Día"
        name="weekday"
        defaultValue="2"
        options={WEEKDAY_LABELS.map((label, weekday) => ({ value: String(weekday), label }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <TimePicker label="Hora de inicio" name="time" />
        <TimePicker label="Hora de fin" name="endTime" />
      </div>
      <Field label="Publicar cuántos días antes">
        <input
          placeholder=" "
          type="number"
          name="publishDaysBefore"
          required
          min={0}
          max={props.maxPublishDaysBefore}
          defaultValue={DEFAULT_PUBLISH_DAYS_BEFORE}
          inputMode="numeric"
          className={floatingFieldClass}
        />
      </Field>
    </>
  );

  return (
    <form onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-4">
      <EventFields
        clubSlug={props.clubSlug}
        communities={props.communities}
        savedVenues={props.savedVenues}
        minDate=""
        schedule={schedule}
        hasPlans={props.hasPlans}
        venuePhotos={props.venuePhotos}
      />
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {state.status === "created" && (
        <Toast key={state.savedAt}>Listo: las fechas se publican solas.</Toast>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        Crear convocatoria recurrente
      </Button>
    </form>
  );
}

export function PauseForm(props: {
  clubSlug: string;
  recurringEventId: string;
  isPaused: boolean;
}) {
  const [state, action, pending] = useActionState<RecurringEventState, FormData>(setPausedAction, {
    status: "idle",
  });
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="recurringEventId" value={props.recurringEventId} />
      <input type="hidden" name="isPaused" value={String(!props.isPaused)} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {props.isPaused ? "Reanudar" : "Pausar"}
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
    </form>
  );
}
