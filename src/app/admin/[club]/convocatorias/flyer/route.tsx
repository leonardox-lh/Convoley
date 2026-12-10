import { ImageResponse } from "next/og";
import { formatWeekdayDateInLima } from "@/lib/lima-time";
import { listOpenEvents } from "@/modules/events";
import { requireOrganizer } from "../../require-organizer";
import { loadImageBrand } from "../[event]/imagen/image-assets";
import { loadImageFonts } from "../[event]/imagen/image-fonts";
import { requestedFlyerStyle } from "../[event]/flyer/flyer-styles";
import { priceText, spotsText, timeText } from "../[event]/flyer/flyer-text";
import { MultiFlyerImage, multiFlyerHeight } from "./multi-flyer-image";

/** More than four cards no longer fit a 4:5 post. */
const MAX_FLYER_EVENTS = 4;
const WIDTH = 1080;

/** One PNG flyer with the club's next open events (up to four), soonest first. */
export async function GET(
  request: Request,
  context: RouteContext<"/admin/[club]/convocatorias/flyer">,
) {
  const { club: clubSlug } = await context.params;
  if (!(await requireOrganizer(clubSlug, "run_game_day"))) {
    return new Response(null, { status: 404 });
  }
  const events = (await listOpenEvents(clubSlug))?.slice(0, MAX_FLYER_EVENTS);
  const brand =
    events?.[0] && (await loadImageBrand(clubSlug, events[0], requestedFlyerStyle(request)));
  if (!events || !brand) return new Response(null, { status: 404 });

  // As tall as the cards it holds; long titles can push it past the 4:5 feed maximum.
  const size = { width: WIDTH, height: multiFlyerHeight(events.map((event) => event.title)) };
  const image = new ImageResponse(
    <MultiFlyerImage
      {...size}
      events={events.map((event) => ({
        title: event.title,
        date: capitalize(formatWeekdayDateInLima(event.startsAt)),
        time: timeText(event),
        venue: event.venueName,
        price: priceText(event.priceCents),
        spots: spotsText(event.remainingSpots),
      }))}
      primary={brand.primary}
      secondary={brand.secondary}
      clubName={brand.clubName}
      logo={brand.logo}
      look={brand.look}
    />,
    { ...size, fonts: await loadImageFonts() },
  );
  // Spots change with every sign-up: never serve a stale copy.
  image.headers.set("Cache-Control", "private, no-store");
  return image;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
