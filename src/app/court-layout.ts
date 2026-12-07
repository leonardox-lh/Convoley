// Type only: used by client components; the module index pulls in server code.
import type { TeamPosition } from "@/modules/events";

/** Volleyball zones as seen from behind the court: 4-3-2 at the net, 5-6-1 at the back. */
export type CourtZone = 1 | 2 | 3 | 4 | 5 | 6;
const ZONES: CourtZone[] = [1, 2, 3, 4, 5, 6];
const BACK_ROW: CourtZone[] = [5, 6, 1];

// Where each one plays once the rally starts (not the starting rotation): outsides on the left
// (4 and 5), middles in the middle (3 and 6), setter and opposite on the right (1 and 2).
// The libero only plays the back row: it fills an empty zone there, otherwise it goes on the bench.
const ZONE_PREFERENCES: Record<TeamPosition, CourtZone[]> = {
  setter: [1, 2],
  opposite: [2, 1],
  outside_hitter: [4, 5, 2, 1],
  middle_blocker: [3, 6],
  libero: [],
};
const PLACEMENT_ORDER: TeamPosition[] = [
  "setter",
  "opposite",
  "outside_hitter",
  "middle_blocker",
  "libero",
];

export interface CourtLayout {
  onCourt: { zone: CourtZone; position: TeamPosition }[];
  /** Players that don't fit: a line-up of more than six, or a libero with the back row full. */
  bench: TeamPosition[];
}

/** Where each player of one team stands: preferred zones first, then any free one. */
export function courtLayout(perTeam: Partial<Record<TeamPosition, number>>): CourtLayout {
  const taken = new Map<CourtZone, TeamPosition>();
  const unplaced: TeamPosition[] = [];
  for (const position of PLACEMENT_ORDER) {
    for (let player = 0; player < (perTeam[position] ?? 0); player++) {
      const zone = ZONE_PREFERENCES[position].find((candidate) => !taken.has(candidate));
      if (zone) taken.set(zone, position);
      else unplaced.push(position);
    }
  }
  const bench: TeamPosition[] = [];
  for (const position of unplaced) {
    const zone = (position === "libero" ? BACK_ROW : ZONES).find((z) => !taken.has(z));
    if (zone) taken.set(zone, position);
    else bench.push(position);
  }
  const onCourt = [...taken]
    .map(([zone, position]) => ({ zone, position }))
    .sort((a, b) => a.zone - b.zone);
  return { onCourt, bench };
}
