import { ConvoleyWordmark } from "../imagen/convoley-wordmark";
import { heavy, NAVY, NIGHT } from "../imagen/poster-style";
import { ClubBadge, type FlyerDetails, FlyerIcon, titleSize } from "./flyer-image";

/** Where the net crosses the poster, as a share of its height; the scoreboard sits on it. */
const NET_AT = 0.5;
/** The attack lines are 3 m from the net on a 9 m half court. */
const ATTACK_LINE_SHARE = 3 / 9;
const SCOREBOARD_HEIGHT = 240;
const BADGE_ROOM = 140;
/** The title shares its half with the badge, so it runs smaller than on the other looks. */
const COURT_TITLE_SCALE = 0.8;

/** A volleyball court seen from above, in faint chalk lines, with the net across the middle. */
function CourtLines(props: { width: number; height: number; unit: number; secondary: string }) {
  const { width, height, unit } = props;
  const inset = 48 * unit;
  const netY = height * NET_AT;
  const halfCourt = netY - inset;
  const attackOffset = halfCourt * ATTACK_LINE_SHARE;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <g fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth={6 * unit}>
        <rect x={inset} y={inset} width={width - inset * 2} height={height - inset * 2} />
        <path d={`M ${inset} ${netY - attackOffset} H ${width - inset}`} />
        <path d={`M ${inset} ${netY + attackOffset} H ${width - inset}`} />
      </g>
      <path
        d={`M 0 ${netY} H ${width}`}
        stroke={props.secondary}
        strokeOpacity="0.7"
        strokeWidth={10 * unit}
        strokeDasharray={`${18 * unit} ${10 * unit}`}
      />
    </svg>
  );
}

/** "Cancha": a court from above, the title in one half and a scoreboard-style date on the net. */
export function FlyerCourtImage(props: FlyerDetails) {
  const { width, height } = props;
  const unit = width / 1080;
  const padding = 96 * unit;
  const titlePx = titleSize(props.title, width);
  const rowStyle = {
    display: "flex",
    alignItems: "center",
    gap: 14 * unit,
    fontSize: 42 * unit,
    ...heavy("white"),
  } as const;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
        color: "white",
        backgroundColor: NIGHT,
        backgroundImage: `linear-gradient(170deg, ${props.primary} 0%, ${NAVY} 75%, ${NIGHT} 100%)`,
      }}
    >
      <CourtLines width={width} height={height} unit={unit} secondary={props.secondary} />
      <ClubBadge
        clubName={props.clubName}
        logo={props.logo}
        unit={unit}
        padding={padding}
        secondary={props.secondary}
      />

      {/* Upper half: the title, centered above the net. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: height * NET_AT - SCOREBOARD_HEIGHT * unit * 0.5,
          // Leaves room for the club badge at the top.
          padding: `${padding + BADGE_ROOM * unit}px ${padding}px ${24 * unit}px`,
          textAlign: "center",
          fontSize: titlePx * COURT_TITLE_SCALE,
          lineHeight: 0.95,
          letterSpacing: -1 * unit,
          ...heavy("white", "0 8px 24px rgba(0,0,0,0.45)"),
        }}
      >
        {props.title.toUpperCase()}
      </div>

      {/* On the net: weekday, day and month like a scoreboard. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28 * unit,
          height: SCOREBOARD_HEIGHT * unit,
          padding: `0 ${44 * unit}px`,
          borderRadius: 28 * unit,
          background: NIGHT,
          border: `${6 * unit}px solid ${props.secondary}`,
        }}
      >
        <span
          style={{
            display: "flex",
            fontSize: 56 * unit,
            letterSpacing: 4 * unit,
            ...heavy(props.secondary),
          }}
        >
          {props.dateParts.weekday.slice(0, 3).toUpperCase()}
        </span>
        <span style={{ display: "flex", fontSize: 150 * unit, ...heavy("white") }}>
          {props.dateParts.day}
        </span>
        <span
          style={{
            display: "flex",
            fontSize: 56 * unit,
            letterSpacing: 4 * unit,
            ...heavy(props.secondary),
          }}
        >
          {props.dateParts.month.toUpperCase()}
        </span>
      </div>

      {/* Lower half: when, where and how much. */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          flex: 1,
          justifyContent: "center",
          gap: 22 * unit,
          padding: `0 ${padding}px`,
        }}
      >
        <span style={rowStyle}>
          <FlyerIcon kind="time" size={36 * unit} color={props.secondary} />
          {props.time}
        </span>
        <span style={rowStyle}>
          <FlyerIcon kind="venue" size={36 * unit} color={props.secondary} />
          {props.venue}
        </span>
        <div style={{ display: "flex", gap: 20 * unit, marginTop: 16 * unit }}>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              padding: `${16 * unit}px ${32 * unit}px`,
              borderRadius: 20 * unit,
              background: "white",
              fontSize: 46 * unit,
              ...heavy(NIGHT),
            }}
          >
            {props.price}
          </span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              padding: `${16 * unit}px ${32 * unit}px`,
              borderRadius: 20 * unit,
              background: props.secondary,
              fontSize: 42 * unit,
              ...heavy(NIGHT),
            }}
          >
            {props.spots}
          </span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          position: "absolute",
          right: padding,
          bottom: 60 * unit,
          opacity: 0.85,
        }}
      >
        <ConvoleyWordmark height={40 * unit} />
      </div>
    </div>
  );
}
