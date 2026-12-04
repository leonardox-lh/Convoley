"use client";

import { ArrowLeftRight, Maximize2, Minus, RotateCcw, X } from "lucide-react";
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
import { setAlert } from "./set-alert";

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
      onChange={(event) => setValue(event.target.value === "" ? "" : Number(event.target.value))}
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
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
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
          <Button
            type="submit"
            variant={played ? "outline" : "default"}
            className={
              played
                ? "flex-1 border-primary text-primary hover:bg-primary/10 hover:text-primary"
                : "flex-1"
            }
            disabled={pending}
          >
            {played ? "Corregir resultado" : "Guardar resultado"}
          </Button>
        </div>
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

// Each side keeps its colour when the teams swap ends, so it is easy to follow who is who.
const SIDE_ACCENTS = ["bg-primary", "bg-amber-500"];
const POINT_VIBRATION = 40;
const SET_WON_VIBRATION = [120, 80, 120];
/** How long "Restaurar" waits for the confirming second tap. */
const RESET_CONFIRM_MS = 3000;

/**
 * Full-screen scoreboard for keeping score courtside: always landscape (rotated when the phone is
 * upright), tap a team's half to add a point. It edits the same state as the match's inputs and
 * saves through the match's form.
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
  const [swapped, setSwapped] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), RESET_CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirmingReset]);
  // Two taps instead of ConfirmDialog: the dialog would not turn with the rotated board.
  const reset = () => {
    if (!confirmingReset) return setConfirmingReset(true);
    props.teams.forEach((team) => team.setScore(0));
    setConfirmingReset(false);
  };
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  // A match lasts longer than the phone's screen timeout; unsupported browsers just skip it.
  useEffect(() => {
    const lock = navigator.wakeLock?.request("screen").catch(() => undefined);
    return () => void lock?.then((sentinel) => sentinel?.release());
  }, []);

  const scores: [number, number] = [props.teams[0]!.score, props.teams[1]!.score];
  const alert = setAlert(scores);
  const sides = props.teams.map((team, index) => ({
    ...team,
    index,
    accent: SIDE_ACCENTS[index],
  }));
  if (swapped) sides.reverse();

  const addPoint = (index: number) => {
    const next: [number, number] = [...scores];
    next[index] = Math.min(props.maxScore, next[index] + 1);
    props.teams[index]!.setScore(next[index]);
    // Feedback without looking at the screen; a longer buzz when the set is won (no-op on iPhone).
    navigator.vibrate?.(setAlert(next)?.kind === "setWon" ? SET_WON_VIBRATION : POINT_VIBRATION);
  };

  // In <body>, like Modal: "fixed" inside a blurred ancestor would not cover the screen.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tablero · ${props.label}`}
      className="fixed top-0 left-0 z-50 flex h-dvh w-screen flex-col bg-white text-zinc-950 portrait:left-[100vw] portrait:h-[100vw] portrait:w-[100dvh] portrait:origin-top-left portrait:rotate-90"
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2">
        <span className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {props.label}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={reset}
            className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium ${
              confirmingReset ? "bg-destructive text-white" : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            <RotateCcw className="size-4" aria-hidden />
            {confirmingReset ? "¿Restaurar a 0–0?" : "Restaurar"}
          </button>
          <button
            type="button"
            onClick={() => setSwapped((value) => !value)}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            <ArrowLeftRight className="size-4" aria-hidden />
            Cambiar lados
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tablero"
            className="rounded-full p-2 text-zinc-600 hover:bg-zinc-100"
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 divide-x divide-zinc-200">
        {sides.map((team) => (
          <div key={team.accent} className="relative flex flex-col">
            <div className={`h-2 ${team.accent}`} />
            <button
              type="button"
              onClick={() => addPoint(team.index)}
              disabled={team.score >= props.maxScore}
              aria-label={`Sumar un punto a ${team.name}`}
              className="flex flex-1 flex-col items-center justify-center gap-1 px-4 active:bg-zinc-100"
            >
              <span className="max-w-full truncate text-[6vmin] font-semibold">{team.name}</span>
              <span
                aria-live="polite"
                className="text-[38vmin] leading-none font-black tabular-nums tracking-tighter"
              >
                {team.score}
              </span>
              {alert?.team === team.index ? (
                <span
                  role="status"
                  className={`rounded-full px-4 py-1 text-sm font-bold whitespace-nowrap text-white uppercase ${
                    alert.kind === "setWon" ? "bg-emerald-600" : "animate-pulse bg-amber-500"
                  }`}
                >
                  {alert.kind === "setWon" ? "¡Ganó el set!" : "Punto de set"}
                </span>
              ) : (
                <span className="py-1 text-xs text-zinc-400">Toca para sumar</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => team.setScore(Math.max(0, team.score - 1))}
              disabled={team.score <= 0}
              aria-label={`Restar un punto a ${team.name}`}
              className="absolute bottom-3 left-3 flex size-12 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-700 shadow-sm hover:bg-zinc-100 disabled:opacity-30"
            >
              <Minus className="size-6" aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-200 px-4 py-2">
        <Button
          type="button"
          size="lg"
          className="h-11 w-full text-base"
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
export function ChampionPhotoForm({ hasPhoto, ...target }: Target & { hasPhoto: boolean }) {
  return (
    <PhotoUploadButton
      fields={target}
      hasPhoto={hasPhoto}
      action={uploadChampionPhotoAction}
      fileName="campeon.jpg"
      inputLabel="Foto del equipo campeón"
      addLabel="Agregar foto del equipo"
      changeLabel="Cambiar foto del equipo"
    />
  );
}
