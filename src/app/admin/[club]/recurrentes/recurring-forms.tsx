"use client";

import { Trash2 } from "lucide-react";
import { SelectPicker } from "@/components/date-time-pickers";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TimePicker } from "@/components/date-time-pickers";
import { Button } from "@/components/ui/button";
import { Field, floatingFieldClass } from "@/components/form";
import { Toast } from "@/components/toast";
import type { SavedVenue } from "@/components/location-picker";
import {
  EventFields,
  type EventFieldValues,
  FormMessage,
  submitKeepingValues,
} from "../convocatorias/event-fields";
import { WEEKDAY_LABELS } from "./weekdays";
import {
  createRecurringEventAction,
  deleteRecurringEventAction,
  setPausedAction,
  updateRecurringEventAction,
  type RecurringEventState,
} from "./actions";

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
      <PublishDaysBeforeField
        max={props.maxPublishDaysBefore}
        defaultValue={DEFAULT_PUBLISH_DAYS_BEFORE}
      />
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

/** "domingos", "martes": the weekdays that don't end in s take one. */
function weekdayPlural(weekday: number) {
  const label = WEEKDAY_LABELS[weekday].toLowerCase();
  return label.endsWith("s") ? label : `${label}s`;
}

function PublishDaysBeforeField(props: { max: number; defaultValue: number }) {
  return (
    <Field label="Publicar cuántos días antes">
      <input
        placeholder=" "
        type="number"
        name="publishDaysBefore"
        required
        min={0}
        max={props.max}
        defaultValue={props.defaultValue}
        inputMode="numeric"
        className={floatingFieldClass}
      />
    </Field>
  );
}

/** Everything but the weekday and times, which stay as they are (see updateRecurringEvent). */
export function EditRecurringEventForm(props: {
  clubSlug: string;
  recurringEventId: string;
  communities: { id: string; name: string }[];
  savedVenues: SavedVenue[];
  maxPublishDaysBefore: number;
  hasPlans: boolean;
  venuePhotos: boolean;
  weekday: number;
  time: string;
  endTime: string | null;
  publishDaysBefore: number;
  defaults: EventFieldValues;
}) {
  const [state, formAction, pending] = useActionState<RecurringEventState, FormData>(
    updateRecurringEventAction,
    { status: "idle" },
  );
  const schedule = (
    <>
      <input type="hidden" name="recurringEventId" value={props.recurringEventId} />
      <input type="hidden" name="weekday" value={props.weekday} />
      <input type="hidden" name="time" value={props.time} />
      {/* Old templates have no end time; the schema still wants one, and the server ignores it. */}
      <input type="hidden" name="endTime" value={props.endTime ?? props.time} />
      <p className="rounded-xl border bg-secondary/40 p-3 text-sm">
        <span className="font-medium">
          Todos los {weekdayPlural(props.weekday)} · {props.time}
          {props.endTime && ` – ${props.endTime}`}
        </span>
        <span className="block text-xs text-muted-foreground">
          El día y la hora no se cambian: para eso, pausa esta recurrente y crea otra.
        </span>
      </p>
      <PublishDaysBeforeField
        max={props.maxPublishDaysBefore}
        defaultValue={props.publishDaysBefore}
      />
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
        defaults={props.defaults}
        hasPlans={props.hasPlans}
        venuePhotos={props.venuePhotos}
      />
      <p className="-mt-1 text-sm text-muted-foreground">
        Los cambios aplican a las próximas fechas. Las que ya se publicaron no cambian: edítalas una
        por una.
      </p>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        Guardar cambios
      </Button>
    </form>
  );
}

export function DeleteRecurringEventForm(props: {
  clubSlug: string;
  recurringEventId: string;
  title: string;
}) {
  const [state, action, pending] = useActionState<RecurringEventState, FormData>(
    deleteRecurringEventAction,
    { status: "idle" },
  );
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="recurringEventId" value={props.recurringEventId} />
      <Button
        type="button"
        variant="outline"
        className="h-11 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
        Eliminar recurrente
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {confirming && (
        <ConfirmDialog
          title="¿Eliminar esta recurrente?"
          description={`"${props.title}" dejará de publicar fechas. Las que ya se publicaron se quedan, con sus inscritos y pagos. Esto no se puede deshacer.`}
          confirmLabel="Eliminar"
          onConfirm={() => {
            setConfirming(false);
            form.current?.requestSubmit();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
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
