// A display hint for the scoreboard only; the saved result is still validated by the domain.
// shortcut: assumes a 25-point set won by 2, the usual format; make it a club setting if clubs play to other scores.
const SET_POINTS = 25;
const MIN_WINNING_LEAD = 2;

export type SetAlert = { kind: "setPoint" | "setWon"; team: number } | null;

/** Which team (0 or 1) is one point from winning the set, or has already won it. */
export function setAlert(scores: [number, number]): SetAlert {
  const [first, second] = scores;
  if (first === second) return null;
  const team = first > second ? 0 : 1;
  const leader = Math.max(first, second);
  const lead = Math.abs(first - second);
  if (leader >= SET_POINTS && lead >= MIN_WINNING_LEAD) return { kind: "setWon", team };
  if (leader + 1 >= SET_POINTS && lead + 1 >= MIN_WINNING_LEAD) return { kind: "setPoint", team };
  return null;
}
