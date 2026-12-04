"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
// Types only: this is a client component and the module index pulls in server code.
import type { TeamPosition, TeamStructure } from "@/modules/events";
import { POSITION_LABELS } from "../../../player-labels";
import { ToggleField } from "./event-fields";

const POSITIONS: TeamPosition[] = [
  "setter",
  "outside_hitter",
  "middle_blocker",
  "opposite",
  "libero",
];
const MAX_PER_POSITION = 6;

/** The usual line-ups, as a starting point the organizer can still change. */
const PRESETS: { name: string; text: string; structure: TeamStructure }[] = [
  {
    name: "Clásico",
    text: "1 armador, 2 puntas, 2 centrales, 1 opuesto",
    structure: { setter: 1, outside_hitter: 2, middle_blocker: 2, opposite: 1 },
  },
  {
    name: "Con líbero",
    text: "1 armador, 2 puntas, 2 centrales, 1 opuesto, 1 líbero",
    structure: { setter: 1, outside_hitter: 2, middle_blocker: 2, opposite: 1, libero: 1 },
  },
  {
    name: "6-2",
    text: "2 armadores, 2 puntas, 2 centrales",
    structure: { setter: 2, outside_hitter: 2, middle_blocker: 2 },
  },
];

const sizeOf = (structure: TeamStructure) =>
  POSITIONS.reduce((sum, position) => sum + (structure[position] ?? 0), 0);
const sameStructure = (a: TeamStructure, b: TeamStructure) =>
  POSITIONS.every((position) => (a[position] ?? 0) === (b[position] ?? 0));

/** "Cumplir posiciones": the line-up of one team; sign-ups then fill it position by position. */
export function TeamStructureField(props: {
  defaultValue: TeamStructure | null;
  /** The seats typed in the form, to tell how many teams they make. */
  capacity: number;
}) {
  const [enabled, setEnabled] = useState(props.defaultValue !== null);
  const [structure, setStructure] = useState<TeamStructure>(
    props.defaultValue ?? PRESETS[0].structure,
  );
  const size = sizeOf(structure);
  const setCount = (position: TeamPosition, count: number) =>
    setStructure({ ...structure, [position]: Math.min(MAX_PER_POSITION, Math.max(0, count)) });

  return (
    <div className="flex flex-col gap-3">
      <ToggleField
        name="enforcePositions"
        title="Cumplir posiciones"
        text="Cada jugador elige una posición con cupo libre, según la estructura de tus equipos."
        defaultChecked={enabled}
        onChange={setEnabled}
      />
      {enabled && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
          {/* Organizers typed the whole event's totals here; the spots per position come from one team. */}
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold">Arma la estructura de un solo equipo</p>
            <p className="text-xs text-muted-foreground">
              Pon cuántos jugadores de cada posición tiene un equipo, no el total de la
              convocatoria. Los equipos salen de tus cupos.
            </p>
          </div>
          <div className="flex flex-col gap-2" role="group" aria-label="Estructuras típicas">
            {PRESETS.map((preset) => {
              const selected = sameStructure(preset.structure, structure);
              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setStructure(preset.structure)}
                  className={cn(
                    "flex flex-col rounded-xl border px-3 py-2 text-left transition-colors hover:border-primary/40",
                    selected && "border-primary/50 bg-secondary/50",
                  )}
                >
                  <span className="text-sm font-medium">
                    {preset.name} · {sizeOf(preset.structure)} por equipo
                  </span>
                  <span className="text-xs text-muted-foreground">{preset.text}</span>
                </button>
              );
            })}
          </div>
          <ul className="flex flex-col gap-1.5" aria-label="Jugadores por equipo">
            {POSITIONS.map((position) => {
              const count = structure[position] ?? 0;
              const label = POSITION_LABELS[position];
              return (
                <li key={position} className="flex items-center justify-between gap-3">
                  <span className="text-sm">{label}</span>
                  <span className="flex items-center gap-2">
                    <StepButton
                      label={`Un ${label.toLowerCase()} menos`}
                      disabled={count === 0}
                      onClick={() => setCount(position, count - 1)}
                    >
                      <Minus className="size-4" aria-hidden />
                    </StepButton>
                    <span className="w-5 text-center text-sm font-semibold" aria-live="polite">
                      {count}
                    </span>
                    <StepButton
                      label={`Un ${label.toLowerCase()} más`}
                      disabled={count === MAX_PER_POSITION}
                      onClick={() => setCount(position, count + 1)}
                    >
                      <Plus className="size-4" aria-hidden />
                    </StepButton>
                  </span>
                  <input type="hidden" name={`structure_${position}`} value={count} />
                </li>
              );
            })}
          </ul>
          <TeamsSummary size={size} capacity={props.capacity} />
        </div>
      )}
    </div>
  );
}

function TeamsSummary({ size, capacity }: { size: number; capacity: number }) {
  if (size < 2) {
    return <p className="text-xs text-destructive">Un equipo necesita al menos 2 jugadores.</p>;
  }
  if (!capacity) {
    return <p className="text-xs text-muted-foreground">Equipos de {size} jugadores.</p>;
  }
  if (capacity % size !== 0) {
    return (
      <p className="text-xs text-destructive">
        Equipos de {size}: los cupos deben ser múltiplo de {size} (por ejemplo,{" "}
        {Math.max(1, Math.round(capacity / size)) * size}).
      </p>
    );
  }
  const teams = capacity / size;
  return (
    <p className="text-xs text-muted-foreground">
      Equipos de {size} · con {capacity} cupos salen {teams} {teams === 1 ? "equipo" : "equipos"}.
    </p>
  );
}

function StepButton(props: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="flex size-8 items-center justify-center rounded-full border text-primary transition-colors hover:bg-secondary disabled:opacity-40"
    >
      {props.children}
    </button>
  );
}
