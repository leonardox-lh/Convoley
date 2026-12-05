import { ConvoleyWordmark } from "../imagen/convoley-wordmark";
import { heavy, NAVY, NIGHT, posterBackground, SOFT_BLUE } from "../imagen/poster-style";

export interface FlyerDetails {
  title: string;
  /** "Viernes 27 de noviembre de 2026". */
  date: string;
  /** The same date in pieces, for calendar tiles: { weekday: "martes", day: "08", month: "dic" }. */
  dateParts: { weekday: string; day: string; month: string };
  /** "7:00 p. m. – 8:00 p. m.". */
  time: string;
  venue: string;
  price: string;
  /** "¡Quedan 6 cupos!", or the waitlist call when it's full. */
  spots: string;
  /** Club colors: electric accent and highlight. */
  primary: string;
  secondary: string;
  clubName: string;
  /** Data URL of the club logo (PNG/JPEG), or null to show only the name. */
  logo: string | null;
  width: number;
  height: number;
}

const BALL_RATIO = 0.62;
// Stories (9:16) have room for a bigger ball; anything taller than 4:5 counts as one.
const TALL_RATIO = 1.4;
const STORY_BALL_RATIO = 0.95;
const TITLE_GLOW = "0 10px 30px rgba(0,0,0,0.6)";

/** Title size by length, so short titles shout and long ones still fit in three lines. */
export function titleSize(title: string, width: number) {
  const scale = width / 1080;
  const length = title.length;
  const base = length <= 12 ? 150 : length <= 20 ? 128 : length <= 30 ? 104 : 84;
  return Math.round(base * scale);
}

/** The hero: a lit volleyball with its seams, a glow behind and speed arcs trailing it. */
export function Ball(props: {
  size: number;
  primary: string;
  secondary: string;
  /** Where it sits; by default it bursts out of the top-right corner. */
  placement?: { top?: number; right?: number; bottom?: number; left?: number };
}) {
  const { size } = props;
  return (
    <div
      style={{
        position: "absolute",
        ...(props.placement ?? { top: -size * 0.12, right: -size * 0.24 }),
        width: size,
        height: size,
        display: "flex",
        borderRadius: 9999,
        boxShadow: `0 0 ${size * 0.3}px ${props.primary}, 0 ${size * 0.06}px ${size * 0.12}px rgba(0,0,0,0.55)`,
      }}
    >
      <svg width={size} height={size} viewBox="2.25 2.25 19.5 19.5">
        <defs>
          <radialGradient id="shine" cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#e6ecff" />
            <stop offset="1" stopColor="#8ea6e8" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="9.75" fill="url(#shine)" />
        <path
          d="M12 12a8 8 0 0 0 8 4 9.75 9.75 0 0 1-4 4 12 12 0 0 1-8.5-6.5z"
          fill={props.secondary}
          opacity="0.9"
        />
        <path
          d="M12 12a8 8 0 0 0-.536-8.928 9.75 9.75 0 0 1 5.465 1.464 12 12 0 0 1-1.38 10.611z"
          fill={props.primary}
          opacity="0.85"
        />
        <g fill="none" stroke={NAVY} strokeWidth="0.55" strokeLinecap="round" opacity="0.8">
          <path d="M12 12a8 8 0 0 0 8 4" />
          <path d="M7.5 13.5a12 12 0 0 0 8.5 6.5" />
          <path d="M12 12a8 8 0 0 0-7.464 4.928" />
          <path d="M12.951 7.353a12 12 0 0 0-9.88 4.111" />
          <path d="M12 12a8 8 0 0 0-.536-8.928" />
          <path d="M15.549 15.147a12 12 0 0 0 1.38-10.611" />
        </g>
      </svg>
    </div>
  );
}

export function SpeedArcs(props: { width: number; height: number; primary: string }) {
  const { width, height } = props;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <g fill="none" strokeLinecap="round">
        <path
          d={`M ${width * 0.02} ${height * 0.5} Q ${width * 0.3} ${height * 0.12} ${width * 0.62} ${height * 0.17}`}
          stroke="#ffffff"
          strokeOpacity="0.16"
          strokeWidth={width * 0.012}
        />
        <path
          d={`M ${width * 0.1} ${height * 0.56} Q ${width * 0.36} ${height * 0.24} ${width * 0.6} ${height * 0.3}`}
          stroke={props.primary}
          strokeOpacity="0.55"
          strokeWidth={width * 0.008}
        />
      </g>
    </svg>
  );
}

/** Top-left corner, opposite the ball: the club's logo in a white ring and its name. */
export function ClubBadge(props: {
  clubName: string;
  logo: string | null;
  unit: number;
  padding: number;
  secondary: string;
  /** Name and logo ring on light backgrounds; white with a shadow by default. */
  ink?: string;
}) {
  const { unit } = props;
  const logoPx = 132 * unit;
  return (
    <div
      style={{
        position: "absolute",
        top: props.padding,
        left: props.padding,
        display: "flex",
        alignItems: "center",
        gap: 22 * unit,
      }}
    >
      {props.logo && (
        // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
        <img
          src={props.logo}
          alt=""
          width={logoPx}
          height={logoPx}
          style={{
            borderRadius: 9999,
            border: `${5 * unit}px solid ${props.ink ?? "white"}`,
            ...(!props.ink && { boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }),
          }}
        />
      )}
      <span
        style={{
          display: "flex",
          // Long names wrap before reaching the ball on the right.
          maxWidth: 640 * unit,
          fontSize: 54 * unit,
          lineHeight: 1.05,
          letterSpacing: 3 * unit,
          ...heavy(props.ink ?? "white", props.ink ? undefined : "0 4px 14px rgba(0,0,0,0.6)"),
        }}
      >
        {props.clubName.toUpperCase()}
      </span>
    </div>
  );
}

export type FlyerIconKind = "date" | "time" | "venue";

/** Date, time and venue markers drawn by Satori, in the club's highlight color. */
export function FlyerIcon(props: { kind: FlyerIconKind; size: number; color: string }) {
  const stroke = {
    fill: "none",
    stroke: props.color,
    strokeWidth: 2.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <svg width={props.size} height={props.size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      {props.kind === "date" && (
        <g {...stroke}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </g>
      )}
      {props.kind === "time" && (
        <g {...stroke}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </g>
      )}
      {props.kind === "venue" && (
        <path
          d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"
          fill={props.color}
        />
      )}
    </svg>
  );
}

/** HU-37: the event flyer, a sports-campaign poster drawn by Satori (next/og). */
export function FlyerImage(props: FlyerDetails) {
  const { width, height } = props;
  const unit = width / 1080;
  const words = props.title.toUpperCase().split(/\s+/).filter(Boolean);
  const lastWord = words.pop() ?? "";
  const titlePx = titleSize(props.title, width);
  const padding = 72 * unit;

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
      <SpeedArcs width={width} height={height} primary={props.primary} />
      <Ball
        size={width * (height > width * TALL_RATIO ? STORY_BALL_RATIO : BALL_RATIO)}
        primary={props.primary}
        secondary={props.secondary}
      />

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
          flex: 1,
          justifyContent: "flex-end",
          gap: 40 * unit,
          padding,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: titlePx * 0.22,
            fontSize: titlePx,
            lineHeight: 0.95,
            letterSpacing: -1 * unit,
            transform: "skewX(-8deg)",
          }}
        >
          {words.map((word, index) => (
            <span key={index} style={{ display: "flex", ...heavy("white", TITLE_GLOW) }}>
              {word}
            </span>
          ))}
          <span style={{ display: "flex", ...heavy(props.secondary, TITLE_GLOW) }}>{lastWord}</span>
        </div>

        <div
          style={{
            display: "flex",
            width: 140 * unit,
            height: 10 * unit,
            background: props.secondary,
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 12 * unit }}>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16 * unit,
              fontSize: 50 * unit,
              ...heavy("white"),
            }}
          >
            <FlyerIcon kind="date" size={38 * unit} color={props.secondary} />
            {props.date}
          </span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16 * unit,
              fontSize: 40 * unit,
              color: SOFT_BLUE,
            }}
          >
            <FlyerIcon kind="time" size={34 * unit} color={props.secondary} />
            {props.time}
          </span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16 * unit,
              fontSize: 44 * unit,
              ...heavy("white"),
            }}
          >
            <FlyerIcon kind="venue" size={34 * unit} color={props.secondary} />
            {props.venue}
          </span>
        </div>

        <div style={{ display: "flex", gap: 20 * unit, alignItems: "stretch" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: `${18 * unit}px ${32 * unit}px`,
              borderRadius: 24 * unit,
              background: "white",
              color: NIGHT,
            }}
          >
            <span
              style={{
                display: "flex",
                fontSize: 22 * unit,
                letterSpacing: 4 * unit,
                color: "#52607f",
              }}
            >
              PRECIO
            </span>
            <span style={{ display: "flex", fontSize: 54 * unit, ...heavy(NIGHT) }}>
              {props.price}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              padding: `${18 * unit}px ${28 * unit}px`,
              borderRadius: 24 * unit,
              background: props.secondary,
              fontSize: 46 * unit,
              ...heavy(NIGHT),
            }}
          >
            {props.spots}
          </div>
        </div>
      </div>

      {/* In the bottom padding, under the price row: the flyer travels, so it carries the brand. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: padding,
          bottom: 16 * unit,
          opacity: 0.85,
        }}
      >
        <ConvoleyWordmark height={44 * unit} />
      </div>
    </div>
  );
}
