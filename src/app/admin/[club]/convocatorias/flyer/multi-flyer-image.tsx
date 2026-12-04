import { ConvoleyWordmark } from "../[event]/imagen/convoley-wordmark";
import { heavy, NIGHT, posterBackground, SOFT_BLUE } from "../[event]/imagen/poster-style";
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
const ICON_ROW = (unit: number) =>
  ({ display: "flex", alignItems: "center", gap: 12 * unit }) as const;
const ONE_LINE = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

/** Image height for this many events at 1080px wide: header, title and one card per event. */
export function multiFlyerHeight(eventCount: number) {
  return (
    HEADER_HEIGHT +
    TITLE_HEIGHT +
    eventCount * CARD_HEIGHT +
    (eventCount - 1) * CARD_GAP +
    BOTTOM_PADDING
  );
}

function EventCard(props: { event: MultiFlyerEvent; unit: number; secondary: string }) {
  const { event, unit } = props;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24 * unit,
        height: CARD_HEIGHT * unit,
        padding: `0 ${28 * unit}px`,
        borderRadius: 28 * unit,
        background: "rgba(255,255,255,0.08)",
        border: `${2 * unit}px solid rgba(255,255,255,0.18)`,
      }}
    >
      <div
        style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 4 * unit }}
      >
        <span style={{ display: "block", fontSize: 40 * unit, ...ONE_LINE, ...heavy("white") }}>
          {event.title}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 30 * unit, ...heavy("white") }}>
          <FlyerIcon kind="date" size={28 * unit} color={props.secondary} />
          {event.date}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 28 * unit, color: SOFT_BLUE }}>
          <FlyerIcon kind="time" size={26 * unit} color={props.secondary} />
          {event.time}
        </span>
        <span style={{ ...ICON_ROW(unit), fontSize: 28 * unit, color: SOFT_BLUE }}>
          <FlyerIcon kind="venue" size={26 * unit} color={props.secondary} />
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
            background: "white",
            fontSize: 38 * unit,
            ...heavy(NIGHT),
          }}
        >
          {event.price}
        </span>
        <span
          style={{
            display: "flex",
            textAlign: "right",
            fontSize: 26 * unit,
            ...heavy(props.secondary),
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
  const { width } = props;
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
        color: "white",
        ...posterBackground(props.primary),
      }}
    >
      <SpeedArcs width={width} height={HEADER_HEIGHT * 2 * unit} primary={props.primary} />
      <Ball size={width * BALL_RATIO} primary={props.primary} secondary={props.secondary} />
      <ClubBadge
        clubName={props.clubName}
        logo={props.logo}
        unit={unit}
        padding={padding}
        secondary={props.secondary}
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
          <span style={{ display: "flex", ...heavy("white", TITLE_GLOW) }}>PRÓXIMAS</span>
          <span style={{ display: "flex", ...heavy(props.secondary, TITLE_GLOW) }}>FECHAS</span>
        </div>
        {props.events.map((event, index) => (
          <EventCard key={index} event={event} unit={unit} secondary={props.secondary} />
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
        <ConvoleyWordmark height={40 * unit} />
      </div>
    </div>
  );
}
