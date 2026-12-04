import { isClubSuspended, listSuspendedClubIds } from "@/modules/billing";
import { findClubBySlug, listUnlistedClubIds } from "@/modules/clubs";

/** A suspended club disappears from the public site: its pages answer "not found". */
export async function isClubHidden(clubSlug: string): Promise<boolean> {
  const club = await findClubBySlug(clubSlug);
  return !!club && (await isClubSuspended(club.id));
}

/** Clubs left out of public lists: suspended ones and those set to "solo con link". */
export async function listUnlistedOrSuspendedClubIds(): Promise<string[]> {
  const [suspended, unlisted] = await Promise.all([listSuspendedClubIds(), listUnlistedClubIds()]);
  return [...suspended, ...unlisted];
}
