"use client";

import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

type ScoreValue = number | "";

/** One match: both scores and a save button, plus a full-screen board to keep score during play. */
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
  const formId = useId();
  const [home, setHome] = useState<ScoreValue>(props.homeScore ?? "");
  const [away, setAway] = useState<ScoreValue>(props.awayScore ?? "");
  const [boardOpen, setBoardOpen] = useState(false);
  const played = props.homeScore !== null && props.awayScore !== null;
  const scoreInput = (
    name: string,
    value: ScoreValue,
    setValue: (value: ScoreValue) => void,
    team: string,
  ) => (
    <input
      type="number"
      name={name}
      min={0}
      max={props.maxScore}
      inputMode="numeric"
      value={value}
      onChange={(event) =>
        setValue(event.target.value === "" ? "" : Number(event.target.value))
      }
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
        <div className="flex items-start gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-primary text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => {
              // The board starts an unplayed match at 0–0 so the form can be saved from it.
              setHome((score) => (score === "" ? 0 : score));
              setAway((score) => (score === "" ? 0 : score));
              setBoardOpen(true);
            }}
          >
            <Maximize2 aria-hidden />
            Tablero
          </Button>
          {props.actions}
        </div>
      </div>
      <form id={formId} action={action} className="flex flex-col gap-2">
        <TargetFields {...props} />
        <input type="hidden" name="matchId" value={props.matchId} />
        <div className="grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2">
          <span className="truncate text-right text-sm font-medium">{props.homeName}</span>
          {scoreInput("homeScore", home, setHome, props.homeName)}
          <span className="text-zinc-400">–</span>
          {scoreInput("awayScore", away, setAway, props.awayName)}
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
      {boardOpen && (
        <ScoreBoard
          formId={formId}
          label={props.label}
          maxScore={props.maxScore}
          pending={pending}
          teams={[
            { name: props.homeName, score: Number(home), setScore: setHome },
            { name: props.awayName, score: Number(away), setScore: setAway },
          ]}
          onClose={() => setBoardOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * Full-screen scoreboard: big numbers and big +/- buttons for keeping score courtside.
 * It edits the same state as the match's inputs and saves through the match's form.
 */
function ScoreBoard(props: {
  formId: string;
  label: string;
  maxScore: number;
  pending: boolean;
  teams: { name: string; score: number; setScore: (score: number) => void }[];
  onClose: () => void;
}) {
  const { onClose } = props;
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  // In <body>, like Modal: "fixed" inside a blurred ancestor would not cover the screen.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tablero · ${props.label}`}
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-white"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-medium uppercase text-zinc-400">{props.label}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar tablero"
          className="rounded-full p-2 text-zinc-300 hover:bg-white/10"
        >
          <X className="size-6" aria-hidden />
        </button>
      </div>
      <div className="grid flex-1 grid-rows-2 gap-px bg-zinc-800 landscape:grid-cols-2 landscape:grid-rows-1">
        {props.teams.map((team, index) => (
          <div
            key={index}
            className="flex flex-col items-center justify-center gap-2 bg-zinc-950 px-4"
          >
            <span className="max-w-full truncate text-xl font-semibold">{team.name}</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => team.setScore(Math.max(0, team.score - 1))}
                disabled={team.score <= 0}
                aria-label={`Restar un punto a ${team.name}`}
                className="flex size-16 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30"
              >
                <Minus className="size-8" aria-hidden />
              </button>
              <span
                aria-live="polite"
                className="min-w-[2ch] text-center text-8xl font-bold tabular-nums"
              >
                {team.score}
              </span>
              <button
                type="button"
                onClick={() => team.setScore(Math.min(props.maxScore, team.score + 1))}
                disabled={team.score >= props.maxScore}
                aria-label={`Sumar un punto a ${team.name}`}
                className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-30"
              >
                <Plus className="size-8" aria-hidden />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="p-4">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full text-base"
          disabled={props.pending}
          onClick={() => {
            // Submit before closing: the board unmounts on close.
            (document.getElementById(props.formId) as HTMLFormElement | null)?.requestSubmit();
            onClose();
          }}
        >
          Guardar resultado
        </Button>
      </div>
    </div>,
    document.body,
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
