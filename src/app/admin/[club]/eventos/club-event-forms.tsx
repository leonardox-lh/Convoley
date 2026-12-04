"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DatePicker, SelectPicker, TimePicker } from "@/components/date-time-pickers";
import { Field, fieldClass, FormMessage, submitKeepingValues, TextField } from "@/components/form";
import { LocationPicker, type SavedVenue } from "@/components/location-picker";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { CLUB_EVENT_KIND_LABELS } from "../../../club-event-kind";
import { BLUE_OUTLINE_BUTTON } from "../(panel)/panel-buttons";
import { suggestedEndTime } from "../convocatorias/event-time";
import { removeVenueAction } from "../convocatorias/venue-actions";
import { deleteClubEventAction, saveClubEventAction, type ClubEventActionState } from "./actions";

const IDLE: ClubEventActionState = { status: "idle" };
const KIND_OPTIONS = Object.entries(CLUB_EVENT_KIND_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export interface ClubEventFormValues {
  clubEventId: string;
  title: string;
  kind: string;
  customKind: string;
  date: string;
  time: string;
  endTime: string;
  venueName: string;
  mapsUrl: string;
  /** The 9 digits, without +51. */
  contactPhone: string;
  description: string;
  posterUrl: string | null;
}

/** Without `values` it creates an event; with them it edits it. */
export function ClubEventForm(props: {
  clubSlug: string;
  minDate: string;
  savedVenues: SavedVenue[];
  values?: ClubEventFormValues;
}) {
  const [state, action, pending] = useActionState(saveClubEventAction, IDLE);
  const values = props.values;
  const [endTime, setEndTime] = useState(values?.endTime ?? "");
  const [kind, setKind] = useState(values?.kind ?? KIND_OPTIONS[0].value);
  return (
    <form onSubmit={submitKeepingValues(action)} className="flex flex-col gap-4">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      {values && <input type="hidden" name="clubEventId" value={values.clubEventId} />}
      <TextField
        label="Nombre del evento"
        name="title"
        defaultValue={values?.title}
        placeholder="Torneo de Navidad"
      />
      <SelectPicker
        label="Tipo"
        name="kind"
        options={KIND_OPTIONS}
        defaultValue={values?.kind}
        onChange={setKind}
      />
      {kind === "other" && (
        <TextField
          label="¿Qué tipo de evento es?"
          name="customKind"
          defaultValue={values?.customKind}
          maxLength={40}
          placeholder="Parrillada, clínica, aniversario…"
        />
      )}
      <DatePicker
        label="Fecha"
        name="date"
        min={values?.date && values.date < props.minDate ? values.date : props.minDate}
        defaultValue={values?.date}
      />
      <div className="grid grid-cols-2 gap-3">
        <TimePicker
          label="Hora de inicio"
          name="time"
          defaultValue={values?.time}
          onChange={(start) => setEndTime(suggestedEndTime(start) ?? endTime)}
        />
        {/* Keyed by the suggestion so a new start time refills the end. */}
        <TimePicker key={endTime} label="Hora de fin" name="endTime" defaultValue={endTime} />
      </div>
      <LocationPicker
        optional
        venueName={values?.venueName}
        mapsUrl={values?.mapsUrl}
        savedVenues={props.savedVenues}
        onRemoveVenue={(saved) =>
          removeVenueAction({ clubSlug: props.clubSlug, venueId: saved.id })
        }
      />
      <TextField
        label="Celular de contacto (opcional)"
        name="contactPhone"
        required={false}
        type="tel"
        inputMode="numeric"
        placeholder="987654321"
        defaultValue={values?.contactPhone}
      />
      <Field label="Descripción (opcional)" float="always">
        <textarea
          name="description"
          rows={4}
          defaultValue={values?.description}
          className={fieldClass}
        />
      </Field>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          {values?.posterUrl ? "Afiche" : "Afiche (opcional)"}
        </h2>
        {values?.posterUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- served by our own route
          <img
            src={values.posterUrl}
            alt="Afiche actual"
            className="w-full rounded-2xl border object-cover"
          />
        )}
        <PhotoPicker name="poster" max={1} />
        <p className="px-1 text-xs text-muted-foreground">
          {values?.posterUrl ? "Elige otro para reemplazarlo. " : ""}Hasta 2 MB, en JPG, PNG o WebP.
        </p>
      </section>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Button type="submit" variant="outline" className={BLUE_OUTLINE_BUTTON} disabled={pending}>
        {values ? "Guardar" : "Crear evento"}
      </Button>
    </form>
  );
}

export function DeleteClubEventButton(props: {
  clubSlug: string;
  clubEventId: string;
  title: string;
}) {
  const [state, action, pending] = useActionState(deleteClubEventAction, IDLE);
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="clubEventId" value={props.clubEventId} />
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-11 gap-1.5 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
        Eliminar evento
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {confirming && (
        <ConfirmDialog
          title="¿Eliminar este evento?"
          description={`"${props.title}" dejará de aparecer en tu club. Esto no se puede deshacer.`}
          confirmLabel="Eliminar"
          pending={pending}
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
