import { InvalidTeamStructureError, TeamStructureCapacityMismatchError } from "./errors";

// Same values as registrations' PlayerPosition minus "any" (domain code can't import other
// modules); keep in sync.
export const TEAM_POSITIONS = [
  "setter",
  "outside_hitter",
  "middle_blocker",
  "opposite",
  "libero",
] as const;
export type TeamPosition = (typeof TEAM_POSITIONS)[number];

/** How many players of each position one team has; positions left out have none. */
export type TeamStructure = Partial<Record<TeamPosition, number>>;

const MIN_TEAM_SIZE = 2;
const MAX_PER_POSITION = 6;

export const teamSize = (structure: TeamStructure) =>
  Object.values(structure).reduce((sum, count) => sum + (count ?? 0), 0);

/**
 * Seats are whole teams, so each position's spots are its count times the number of teams:
 * 24 seats of a 6-player team are 4 teams, so 4 setters, 8 outside hitters…
 */
export function validateTeamStructure(structure: TeamStructure, capacity: number): void {
  const counts = Object.entries(structure);
  const valid = counts.every(
    ([position, count]) =>
      (TEAM_POSITIONS as readonly string[]).includes(position) &&
      Number.isInteger(count) &&
      count! >= 0 &&
      count! <= MAX_PER_POSITION,
  );
  const size = teamSize(structure);
  if (!valid || size < MIN_TEAM_SIZE) throw new InvalidTeamStructureError();
  if (capacity % size !== 0) throw new TeamStructureCapacityMismatchError(size, capacity);
}

/**
 * Spots per position in the whole event, in TEAM_POSITIONS order (the database doesn't keep
 * the order of JSON keys); positions without spots are left out.
 */
export function positionSlots(structure: TeamStructure, capacity: number): TeamStructure {
  const teams = Math.floor(capacity / teamSize(structure));
  return Object.fromEntries(
    TEAM_POSITIONS.filter((position) => (structure[position] ?? 0) > 0).map((position) => [
      position,
      structure[position]! * teams,
    ]),
  );
}
