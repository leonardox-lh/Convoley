import { NextResponse, type NextRequest } from "next/server";
import {
  ClubSlug,
  findRenamedClubSlug,
  getClubProfile,
  InvalidClubSlugError,
  ReservedClubSlugError,
} from "@/modules/clubs";
import { isClubSuspended } from "@/modules/billing";
import { getPublicEvent } from "@/modules/events";
import { isClubHidden } from "./app/hidden-club";

// No page lives here, so rewriting to it makes Next render its not-found page with a real 404.
const NOT_FOUND_PATH = "/_not-found";

/**
 * Public club and event pages stream (Cache Components), so a `notFound()` inside them is
 * sent as 200. Checking existence here, before rendering, returns a real 404 for bad links.
 * Links from before a club's rename redirect to its current link.
 */
export async function proxy(request: NextRequest) {
  // The matcher only lets through "/<club>" and "/<club>/convocatoria/<event>".
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const isEventPage = segments.length === 3;
  const clubSegment = segments[0];
  const exists = isEventPage
    ? await publicEventExists(clubSegment, segments[2])
    : await clubPageExists(clubSegment);
  if (exists) return NextResponse.next();

  const currentSlug = await currentClubSlug(clubSegment);
  if (currentSlug) {
    const url = request.nextUrl.clone();
    url.pathname = isEventPage ? `/${currentSlug}/convocatoria/${segments[2]}` : `/${currentSlug}`;
    return NextResponse.redirect(url, { status: 308 });
  }
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
}

/** Where a link that isn't a club's current one should go: "/Sora", "/voley-sora" or an old name. */
async function currentClubSlug(segment: string): Promise<string | null> {
  const renamed = await findRenamedClubSlug(segment);
  if (renamed) return renamed;
  let normalized: string;
  try {
    normalized = ClubSlug.create(decodeURIComponent(segment)).value;
  } catch {
    return null;
  }
  if (normalized === segment) return null;
  if (await getClubProfile(normalized)) return normalized;
  return findRenamedClubSlug(normalized);
}

async function publicEventExists(clubSlug: string, eventId: string): Promise<boolean> {
  const event = await getPublicEvent({ clubSlug, eventId });
  return event !== null && !(await isClubSuspended(event.clubId));
}

async function clubPageExists(segment: string): Promise<boolean> {
  // Files (favicon.ico) and app routes (admin, registro…) are reserved, so Next routes them.
  // shortcut: reserved names without a page yet (planes, tienda) still soft-404; fine until they exist.
  if (segment.includes(".")) return true;
  try {
    // A non-normalized segment (uppercase, accents) never matches a stored slug.
    if (ClubSlug.create(segment).value !== segment) return false;
  } catch (error) {
    if (error instanceof ReservedClubSlugError) return true;
    if (error instanceof InvalidClubSlugError) return false;
    throw error;
  }
  return (await getClubProfile(segment)) !== null && !(await isClubHidden(segment));
}

export const config = { matcher: ["/:club", "/:club/convocatoria/:event"] };
