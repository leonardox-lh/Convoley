"use client";

import { LandPlot } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
// Types only: this is a client component and the module indexes pull in server code.
import type { TeamPosition } from "@/modules/events";
import type { PositionAvailability } from "@/modules/registrations";
import { courtLayout, type CourtZone } from "./court-layout";
import { POSITION_LABELS } from "./player-labels";

const COMPLETE_CLASS = "text-emerald-700 dark:text-emerald-300";

/**
 * How the line-up is filling up, one row per position with a dot per spot (filled = taken),
 * and a button that draws one team on a court. Shared by the organizer and the players.
 */
export function PositionSummary(props: { positions: PositionAvailability[]; teams: number }) {
  const [showCourt, setShowCourt] = useState(false);
  return (
    <section
      aria-labelledby="positions-heading"
      className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="positions-heading" className="font-semibold">
          Posiciones{" "}
          <span className="text-sm font-normal text-muted-foreground">
            · {props.teams} {props.teams === 1 ? "equipo" : "equipos"}
          </span>
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5 border-primary text-primary hover:bg-primary/10 hover:text-primary"
          onClick={() => setShowCourt(true)}
        >
          <LandPlot aria-hidden />
          Ver en la cancha
        </Button>
      </div>
      <PositionDots positions={props.positions} />
      {showCourt && (
        <Modal
          title="Así juega cada equipo"
          onClose={() => setShowCourt(false)}
          className="max-w-sm"
        >
          <Court positions={props.positions} teams={props.teams} />
          <Button type="button" variant="outline" onClick={() => setShowCourt(false)}>
            Cerrar
          </Button>
        </Modal>
      )}
    </section>
  );
}

function PositionDots({ positions }: { positions: PositionAvailability[] }) {
  return (
    <ul aria-label="Cupos por posición" className="flex flex-col gap-2.5">
      {positions.map((p) => {
        const taken = p.slots - p.free;
        const label = POSITION_LABELS[p.position];
        return (
          <li
            key={p.position}
            aria-label={`${label}: ${taken} de ${p.slots}`}
            className="flex items-center gap-3 text-sm"
          >
            <span className="w-16 shrink-0">{label}</span>
            <span aria-hidden className="flex flex-1 flex-wrap gap-1">
              {Array.from({ length: p.slots }, (_, index) => (
                <span
                  key={index}
                  className={
                    index < taken
                      ? "size-3 rounded-full bg-primary"
                      : "size-3 rounded-full border-[1.5px] border-muted-foreground/40"
                  }
                />
              ))}
            </span>
            <span
              className={
                p.free === 0 ? `text-xs ${COMPLETE_CLASS}` : "text-xs text-muted-foreground"
              }
            >
              {p.free === 0 ? "Completo" : `${taken}/${p.slots}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const SHORT_LABELS: Record<TeamPosition, string> = {
  setter: "A",
  outside_hitter: "P",
  middle_blocker: "C",
  opposite: "O",
  libero: "L",
};

// Court of 9 x 9 m drawn 180 x 180, net on top, attack line 3 m from the net.
const COURT = { x: 10, y: 24, size: 180 };
const ATTACK_LINE_Y = COURT.y + COURT.size / 3;
const FRONT_Y = COURT.y + 32;
const BACK_Y = COURT.y + 128;
const LEFT_X = 45;
const CENTER_X = 100;
const RIGHT_X = 155;
const ZONE_POINTS: Record<CourtZone, { x: number; y: number }> = {
  4: { x: LEFT_X, y: FRONT_Y },
  3: { x: CENTER_X, y: FRONT_Y },
  2: { x: RIGHT_X, y: FRONT_Y },
  5: { x: LEFT_X, y: BACK_Y },
  6: { x: CENTER_X, y: BACK_Y },
  1: { x: RIGHT_X, y: BACK_Y },
};
const BENCH_Y = COURT.y + COURT.size + 36;
const BENCH_GAP = 50;

/** One team's half court; a position is green when its spots are all taken. */
function Court(props: { positions: PositionAvailability[]; teams: number }) {
  const free = new Map(props.positions.map((p) => [p.position, p.free]));
  const perTeam = Object.fromEntries(
    props.positions.map((p) => [p.position, Math.round(p.slots / props.teams)]),
  ) as Partial<Record<TeamPosition, number>>;
  const layout = courtLayout(perTeam);
  const bench = layout.bench.map((position, index) => ({
    position,
    x: CENTER_X + (index - (layout.bench.length - 1) / 2) * BENCH_GAP,
    y: BENCH_Y,
  }));
  const players = [
    ...layout.onCourt.map(({ zone, position }) => ({ position, ...ZONE_POINTS[zone] })),
    ...bench,
  ];
  const height = bench.length > 0 ? BENCH_Y + 34 : COURT.y + COURT.size + 6;
  const description = players.map((p) => POSITION_LABELS[p.position]).join(", ");

  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 200 ${height}`} role="img" aria-label={`Cancha: ${description}`}>
        <text x={CENTER_X} y={12} textAnchor="middle" className="fill-muted-foreground text-[9px]">
          Red
        </text>
        <line
          x1={COURT.x - 6}
          x2={COURT.x + COURT.size + 6}
          y1={COURT.y}
          y2={COURT.y}
          strokeWidth={3}
          className="stroke-foreground/70"
        />
        <rect
          x={COURT.x}
          y={COURT.y}
          width={COURT.size}
          height={COURT.size}
          rx={3}
          strokeWidth={1.5}
          className="fill-amber-100/70 stroke-amber-700/50 dark:fill-amber-950/40"
        />
        <line
          x1={COURT.x}
          x2={COURT.x + COURT.size}
          y1={ATTACK_LINE_Y}
          y2={ATTACK_LINE_Y}
          strokeDasharray="4 3"
          className="stroke-amber-700/50"
        />
        {bench.length > 0 && (
          <text x={COURT.x} y={BENCH_Y - 22} className="fill-muted-foreground text-[9px]">
            Fuera de la cancha
          </text>
        )}
        {players.map((player, index) => {
          const complete = free.get(player.position) === 0;
          return (
            <g key={index}>
              <circle
                cx={player.x}
                cy={player.y}
                r={14}
                className={complete ? "fill-emerald-600" : "fill-primary"}
              />
              <text
                x={player.x}
                y={player.y + 4}
                textAnchor="middle"
                className="fill-white text-[12px] font-semibold"
              >
                {SHORT_LABELS[player.position]}
              </text>
              <text
                x={player.x}
                y={player.y + 26}
                textAnchor="middle"
                className="fill-foreground text-[9px]"
              >
                {POSITION_LABELS[player.position]}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span aria-hidden className="size-2.5 rounded-full bg-primary" />
          Aún hay cupo
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden className="size-2.5 rounded-full bg-emerald-600" />
          Completo
        </span>
      </p>
    </div>
  );
}
