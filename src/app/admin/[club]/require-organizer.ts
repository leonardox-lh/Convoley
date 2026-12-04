import { redirect } from "next/navigation";
import { isClubPro, isClubSuspended } from "@/modules/billing";
import {
  can,
  type ClubPermission,
  type ClubRole,
  findClubBySlug,
  findClubMembership,
} from "@/modules/clubs";
import { currentUserId, isPlatformAdmin, SIGN_IN_PATH } from "@/modules/identity";
import { SUSPENDED_CLUB_PATH } from "../../club-suspendido/suspended-club";

/**
 * Checks that the signed-in user is a member of the club with the given permission (HU-33).
 * Without a session it redirects to the sign-in page; otherwise it returns null when not allowed,
 * so pages answer 404 and server actions an error message. Members of a suspended club are sent
 * to a page that explains it: they can no longer open the panel.
 * Platform admins open any club as its admin, suspended ones too, to help organizers fix things.
 * Reads cookies: in pages, call it inside <Suspense>.
 */
export async function requireOrganizer(clubSlug: string, permission: ClubPermission) {
  const userId = await currentUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  const membership = await findClubMembership({ clubSlug, userId });
  if (membership && can(membership.role, permission)) {
    if (await isClubSuspended(membership.clubId)) redirect(SUSPENDED_CLUB_PATH);
    return { userId, role: membership.role, clubId: membership.clubId };
  }
  if (!(await isPlatformAdmin(userId))) return null;
  const club = await findClubBySlug(clubSlug);
  if (!club) return null;
  const role: ClubRole = "admin";
  return { userId, role, clubId: club.id };
}

/**
 * HU-50: like `requireOrganizer`, but also null while the club is on the free plan. Server
 * actions and routes of Pro features (teams, matches, finances, store, player plans) use this one.
 */
export async function requireProOrganizer(clubSlug: string, permission: ClubPermission) {
  const organizer = await requireOrganizer(clubSlug, permission);
  if (!organizer || !(await isClubPro(organizer.clubId))) return null;
  return organizer;
}
