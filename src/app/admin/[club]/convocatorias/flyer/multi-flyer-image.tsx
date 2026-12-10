import { ConvoleyWordmark } from "../[event]/imagen/convoley-wordmark";
import { PosterBackdrop } from "../[event]/imagen/poster-backdrop";
import { glowIn, heavy, type PosterLook } from "../[event]/imagen/poster-style";
import { Ball, ClubBadge, FlyerIcon, SpeedArcs } from "../[event]/flyer/flyer-image";

export interface MultiFlyerEvent {
  title: string;
  date: string;
  time: string;
  venue: string;
  price: string;
  spots: string;
}

export interface MultiFlyerDetails {
  events: MultiFlyerEvent[];
  primary: string;
  secondary: string;
  clubName: string;
  logo: string | null;
  look: PosterLook;
  width: number;
  height: number;
}

const BALL_RATIO = 0.34;
const TITLE_GLOW = "0 10px 30px rgba(0,0,0,0.6)";
// Layout at 1080px wide, so the image is exactly as tall as its cards and never leaves a gap.
const HEADER_HEIGHT = 330;
const TITLE_HEIGHT = 100;
const CARD_HEIGHT = 200;
const CARD_GAP = 20;
const BOTTOM_PADDING = 72;
const TITLE_FONT_SIZE = 40;
const TITLE_LINE_HEIGHT = 48;
// Fewer than fit at 40px Geist Bold beside the price, so word wraps never outgrow the estimate.
const TITLE_CHARS_PER_LINE = 20;
const ICON_ROW = (unit: number) =>
  ({ display: "flex", alignItems: "center", gap: 12 * unit }) as const;
const ONE_LINE = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

/** A card grows one line per extra title line, so a long event name is never cut. */
function cardHeight(title: string) {
  const titleLines = Math.max(1, Math.ceil(title.length / TITLE_CHARS_PER_LINE));
  return CARD_HEIGHT + (titleLines - 1) * TITLE_LINE_HEIGHT;
}

/** Image height at 1080px wide for these event titles: header, title and one card per event. */
export function multiFlyerHeight(titles: string[]) {
  const cards = titles.reduce((total, title) => total + cardHeight(title), 0);
  return HEADER_HEIGHT + TITLE_HEIGHT + cards + (titles.length - 1) * CARD_GAP + BOTTOM_PADDING;
}

function EventCard(props: { event: MultiFlyerEvent; unit: number; look: PosterLook }) {
  const { event, unit, look } = props;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24 * unit,
        height: cardHeight(event.title) * unit,
        padding: `0 ${28 * unit}px`,
        borderRadius: 28 * unit,
        background: look.card,
        border: `${2 * unit}px solid ${look.cardBorder}`,
      }}
    >
      <div
        style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 4 * unit }}
      >
        <span
          style={{
            display: "block",
            fontSize: TITLE_FONT_SIZE * unit,
            lineHeight: `${TITLE_LINE_HEIGHT * unit}px`,
            ...heavy(look.ink),
          }}
        >
          {event.title}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 30 * unit, ...heavy(look.ink) }}>
          <FlyerIcon kind="date" size={28 * unit} color={look.accent} />
          {event.date}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 28 * unit, color: look.softInk }}>
          <FlyerIcon kind="time" size={26 * unit} color={look.accent} />
          {event.time}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 28 * unit, color: look.softInk }}>
          <FlyerIcon kind="venue" size={26 * unit} color={look.accent} />
          <span style={{ display: "block", flex: 1, minWidth: 0, ...ONE_LINE }}>{event.venue}</span>
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 10 * unit,
          maxWidth: 300 * unit,
        }}
      >
        <span
          style={{
            display: "flex",
            padding: `${8 * unit}px ${20 * unit}px`,
            borderRadius: 18 * unit,
            background: look.chip.background,
            fontSize: 38 * unit,
            ...heavy(look.chip.color),
          }}
        >
          {event.price}
        </span>
        <span
          style={{
            display: "flex",
            textAlign: "right",
            fontSize: 26 * unit,
            ...heavy(look.accent),
          }}
        >
          {event.spots}
        </span>
      </div>
    </div>
  );
}

/** Several upcoming events of the club in one poster, same look as the single flyer (HU-37). */
export function MultiFlyerImage(props: MultiFlyerDetails) {
  const { width, look } = props;
  const unit = width / 1080;
  const padding = 64 * unit;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        color: look.ink,
        ...look.background,
      }}
    >
      {look.style === "electrico" ? (
        <>
          <SpeedArcs width={width} height={HEADER_HEIGHT * 2 * unit} primary={props.primary} />
          <Ball size={width * BALL_RATIO} primary={props.primary} secondary={props.secondary} />
        </>
      ) : (
        <PosterBackdrop look={look} primary={props.primary} secondary={props.secondary} />
      )}
      <ClubBadge
        clubName={props.clubName}
        logo={props.logo}
        unit={unit}
        padding={padding}
        secondary={props.secondary}
        {...(!look.glow && { ink: look.ink })}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: CARD_GAP * unit,
          padding: `${HEADER_HEIGHT * unit}px ${padding}px 0`,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 26 * unit,
            height: TITLE_HEIGHT * unit - CARD_GAP * unit,
            fontSize: 92 * unit,
            lineHeight: 0.95,
            transform: "skewX(-8deg)",
          }}
        >
          <span style={{ display: "flex", ...heavy(look.ink, glowIn(look, TITLE_GLOW)) }}>
            PRÓXIMAS
          </span>
          <span style={{ display: "flex", ...heavy(look.accent, glowIn(look, TITLE_GLOW)) }}>
            FECHAS
          </span>
        </div>
        {props.events.map((event, index) => (
          <EventCard key={index} event={event} unit={unit} look={look} />
        ))}
      </div>

      <div
        style={{
          display: "flex",
          position: "absolute",
          right: padding,
          bottom: 14 * unit,
          opacity: 0.85,
        }}
      >
        <ConvoleyWordmark height={40 * unit} background={look.wordmark} />
      </div>
    </div>
  );
}
