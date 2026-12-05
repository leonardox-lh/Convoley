import { ImageResponse } from "next/og";
import { z } from "zod";
import { formatWeekdayDateInLima, limaDateParts } from "@/lib/lima-time";
import { getOrganizerEvent } from "@/modules/events";
import { seatSummary } from "@/modules/registrations";
import { requireOrganizer } from "../../../require-organizer";
import { loadImageBrand } from "../imagen/image-assets";
import { FlyerBallImage } from "./flyer-ball-image";
import { FlyerCourtImage } from "./flyer-court-image";
import { type FlyerDetails, FlyerImage } from "./flyer-image";
import { type FlyerStyle, requestedFlyerStyle } from "./flyer-styles";
import { priceText, spotsText, timeText } from "./flyer-text";
import { loadImageFonts } from "../imagen/image-fonts";

const FLYER_FORMATS = {
  // 9:10: no call-to-action pill at the bottom (an image can't be tapped), so it's shorter than
  // the 4:5 feed maximum; Instagram and WhatsApp show it whole.
  post: { width: 1080, height: 1200 },
  // 9:16 for stories and TikTok (HU-37).
  historia: { width: 1080, height: 1920 },
} as const;

const formatSchema = z.enum(["post", "historia"]).catch("post");

const FLYER_COMPONENTS: Record<FlyerStyle, (props: FlyerDetails) => React.JSX.Element> = {
  electrico: FlyerImage,
  balon: FlyerBallImage,
  cancha: FlyerCourtImage,
};

/** HU-37: PNG flyer, in the look `?estilo=` picks, with date, time, venue, price and the spots left right now. */
export async function GET(
  request: Request,
  context: RouteContext<"/admin/[club]/convocatorias/[event]/flyer">,
) {
  const { club: clubSlug, event: eventId } = await context.params;
  if (!(await requireOrganizer(clubSlug, "run_game_day"))) {
    return new Response(null, { status: 404 });
  }
  const event = await getOrganizerEvent({ clubSlug, eventId });
  const brand = event && (await loadImageBrand(clubSlug, event));
  if (!event || !brand) return new Response(null, { status: 404 });

  const { free } = seatSummary(event.capacity, event.confirmedCount);
  const query = new URL(request.url).searchParams;
  const size = FLYER_FORMATS[formatSchema.parse(query.get("formato"))];
  const Flyer = FLYER_COMPONENTS[requestedFlyerStyle(request)];

  const image = new ImageResponse(
    <Flyer
      {...size}
      title={event.title}
      date={formatWeekdayDateInLima(event.startsAt)}
      dateParts={limaDateParts(event.startsAt)}
      time={timeText(event)}
      venue={event.venueName}
      price={priceText(event.priceCents)}
      spots={spotsText(free)}
      primary={brand.primary}
      secondary={brand.secondary}
      clubName={brand.clubName}
      logo={brand.logo}
    />,
    { ...size, fonts: await loadImageFonts() },
  );
  // Spots change with every sign-up: never serve a stale copy.
  image.headers.set("Cache-Control", "private, no-store");
  return image;
}
