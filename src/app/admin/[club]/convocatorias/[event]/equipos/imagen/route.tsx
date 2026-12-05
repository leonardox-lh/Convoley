import { ImageResponse } from "next/og";
import { getOrganizerEvent } from "@/modules/events";
import { listEventTeams } from "@/modules/registrations";
import { requireProOrganizer } from "../../../../require-organizer";
import { requestedFlyerStyle } from "../../flyer/flyer-styles";
import { loadImageBrand } from "../../imagen/image-assets";
import { TeamsImage, teamsImageLayout } from "./teams-image";
import { loadImageFonts } from "../../imagen/image-fonts";

/** HU-32: PNG of the teams, in the same style as the list image, to send to the group. */
export async function GET(
  request: Request,
  context: RouteContext<"/admin/[club]/convocatorias/[event]/equipos/imagen">,
) {
  const { club: clubSlug, event: eventId } = await context.params;
  if (!(await requireProOrganizer(clubSlug, "run_game_day"))) {
    return new Response(null, { status: 404 });
  }
  const event = await getOrganizerEvent({ clubSlug, eventId });
  const brand = event && (await loadImageBrand(clubSlug, event, requestedFlyerStyle(request)));
  if (!event || !brand) return new Response(null, { status: 404 });

  const { teams } = await listEventTeams(event.id);
  const layout = teamsImageLayout(teams, brand);
  const image = new ImageResponse(<TeamsImage {...brand} teams={teams} layout={layout} />, {
    fonts: await loadImageFonts(),
    width: layout.width,
    height: layout.height,
  });
  // Teams change with every manual move: never serve a stale copy.
  image.headers.set("Cache-Control", "private, no-store");
  return image;
}
