"use client";

import { RotateCcw } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PhotoUploadButton } from "@/components/photo-upload-button";
import { FormMessage } from "@/components/form";
import { Button } from "@/components/ui/button";
import {
  recordScoreAction,
  startGameDayAction,
  uploadChampionPhotoAction,
  type GameDayState,
} from "./actions";

const IDLE: GameDayState = { status: "idle" };

export type Target = { clubSlug: string; eventId: string };

export function TargetFields(props: Target) {
  return (
    <>
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="eventId" value={props.eventId} />
    </>
  );
}

/** Builds the fixture; starting again asks first because it wipes every score. */
export function StartGameDayForm(props: Target & { hasMatches: boolean }) {
  const [state, action, pending] = useActionState(startGameDayAction, IDLE);
  const form = useRef<HTMLFormElement>(null);
  const [confirmingRestart, setConfirmingRestart] = useState(false);
  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <TargetFields {...props} />
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {props.hasMatches ? (
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="h-11 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={pending}
          onClick={() => setConfirmingRestart(true)}
        >
          <RotateCcw aria-hidden />
          Reiniciar partidos
        </Button>
      ) : (
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          Empezar partidos
        </Button>
      )}
      {confirmingRestart && (
        <ConfirmDialog
          title="¿Reiniciar los partidos?"
          description="Se borrará toda la información de los partidos: el fixture y todos los resultados. Esto no se puede deshacer."
          confirmLabel="Reiniciar"
          onConfirm={() => {
            setConfirmingRestart(false);
            form.current?.requestSubmit();
          }}
          onCancel={() => setConfirmingRestart(false)}
        />
      )}
    </form>
  );
}

const scoreClass =
  "w-14 rounded-md border border-zinc-300 bg-white px-1 py-1.5 text-center text-lg font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-900";

/** One match: both scores and a save button. */
export function MatchScoreForm(
  props: Target & {
    matchId: string;
    label: string;
    homeName: string;
    awayName: string;
    homeScore: number | null;
    awayScore: number | null;
    maxScore: number;
    /** Order, teams and delete controls, shown next to the label. */
    actions?: React.ReactNode;
  },
) {
  const [state, action, pending] = useActionState(recordScoreAction, IDLE);
  const played = props.homeScore !== null && props.awayScore !== null;
  const scoreInput = (name: string, value: number | null, team: string) => (
    <input
      type="number"
      name={name}
      min={0}
      max={props.maxScore}
      inputMode="numeric"
      defaultValue={value ?? ""}
      required
      aria-label={`Puntos de ${team} · ${props.label}`}
      className={scoreClass}
    />
  );
  return (
    // The controls hold forms of their own, so they sit outside the score form.
    <div className="flex flex-col gap-2 py-3">
      <div className="flex items-start justify-between gap-2 text-xs text-zinc-500">
        <span className="flex items-center gap-2 pt-2 font-medium uppercase">
          {props.label}
          {played && <span className="rounded-full bg-muted px-2 py-0.5 normal-case">Jugado</span>}
        </span>
        {props.actions}
      </div>
      <form action={action} className="flex flex-col gap-2">
        <TargetFields {...props} />
        <input type="hidden" name="matchId" value={props.matchId} />
        <div className="grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2">
          <span className="truncate text-right text-sm font-medium">{props.homeName}</span>
          {scoreInput("homeScore", props.homeScore, props.homeName)}
          <span className="text-zinc-400">–</span>
          {scoreInput("awayScore", props.awayScore, props.awayName)}
          <span className="truncate text-sm font-medium">{props.awayName}</span>
        </div>
        {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
        <Button
          type="submit"
          variant={played ? "outline" : "default"}
          className={
            played
              ? "border-primary text-primary hover:bg-primary/10 hover:text-primary"
              : undefined
          }
          disabled={pending}
        >
          {played ? "Corregir resultado" : "Guardar resultado"}
        </Button>
      </form>
    </div>
  );
}

/** Take or pick the champion team's photo; the page's banner shows it. */
export function ChampionPhotoForm(props: Target & { hasPhoto: boolean }) {
  return (
    <PhotoUploadButton
      {...props}
      action={uploadChampionPhotoAction}
      fileName="campeon.jpg"
      inputLabel="Foto del equipo campeón"
      addLabel="Agregar foto del equipo"
      changeLabel="Cambiar foto del equipo"
    />
  );
}
