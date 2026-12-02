import { isClubSuspended } from "@/modules/billing";
import { findClubBySlug } from "@/modules/clubs";

/** A suspended club disappears from the public site: its pages answer "not found". */
export async function isClubHidden(clubSlug: string): Promise<boolean> {
  const club = await findClubBySlug(clubSlug);
  return !!club && (await isClubSuspended(club.id));
}
