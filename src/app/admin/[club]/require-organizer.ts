import { redirect } from "next/navigation";
import { isClubSuspended, isClubWritable } from "@/modules/billing";
import { can, type ClubPermission, findClubMembership } from "@/modules/clubs";
import { currentUserId, SIGN_IN_PATH } from "@/modules/identity";
import { SUSPENDED_CLUB_PATH } from "../../club-suspendido/suspended-club";

/**
 * Checks that the signed-in user is a member of the club with the given permission (HU-33).
 * Without a session it redirects to the sign-in page; otherwise it returns null when not allowed,
 * so pages answer 404 and server actions an error message. Members of a suspended club are sent
 * to a page that explains it: they can no longer open the panel.
 * Reads cookies: in pages, call it inside <Suspense>.
 */
export async function requireOrganizer(clubSlug: string, permission: ClubPermission) {
  const userId = await currentUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  const membership = await findClubMembership({ clubSlug, userId });
  if (!membership || !can(membership.role, permission)) return null;
  if (await isClubSuspended(membership.clubId)) redirect(SUSPENDED_CLUB_PATH);
  return { userId, role: membership.role, clubId: membership.clubId };
}

/**
 * HU-35: like `requireOrganizer`, but also null while the club is read-only (trial over and
 * unpaid, or suspended). Every admin server action that writes uses this one.
 */
export async function requireOrganizerToEdit(clubSlug: string, permission: ClubPermission) {
  const organizer = await requireOrganizer(clubSlug, permission);
  if (!organizer || !(await isClubWritable(organizer.clubId))) return null;
  return organizer;
}
