import { NotADemoClubError } from "../domain/errors";
import type { DemoClubLookup, DemoSeeder } from "./ports";

/** "Restaurar demo": leaves the demo club as new after potential customers tried it. */
export function makeResetDemoClub(deps: { clubs: DemoClubLookup; seeder: DemoSeeder }) {
  return async function resetDemoClub(clubId: string): Promise<void> {
    const club = await deps.clubs.find(clubId);
    if (!club?.isDemo) throw new NotADemoClubError(clubId);
    await deps.seeder.reset(club.slug);
  };
}
