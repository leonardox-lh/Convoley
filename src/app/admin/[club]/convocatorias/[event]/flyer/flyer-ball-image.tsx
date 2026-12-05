import { ConvoleyWordmark } from "../imagen/convoley-wordmark";
import { heavy, NIGHT } from "../imagen/poster-style";
import { Ball, type FlyerDetails, FlyerIcon, titleSize } from "./flyer-image";

const PAPER = "#f4f6fb";
const MUTED_INK = "#52607f";
/** The ball's size against the width; it is cropped by the bottom-right corner. */
const BALL_RATIO = 0.72;
/** Stories (9:16) have empty room below the text, so the ball grows into it. */
const STORY_BALL_RATIO = 1.1;
const TALL_RATIO = 1.4;
/** The text column stops before the ball. */
const TEXT_COLUMN_RATIO = 0.62;

/** "Claro": a light, clean poster with a big ball coming in from the bottom-right corner. */
export function FlyerBallImage(props: FlyerDetails) {
  const { width, height } = props;
  const unit = width / 1080;
  const padding = 72 * unit;
  const words = props.title.toUpperCase().split(/\s+/).filter(Boolean);
  const lastWord = words.pop() ?? "";
  const titlePx = titleSize(props.title, width);
  const ballPx = width * (height > width * TALL_RATIO ? STORY_BALL_RATIO : BALL_RATIO);
  const logoPx = 112 * unit;
  const rowStyle = {
    display: "flex",
    alignItems: "center",
    gap: 16 * unit,
    fontSize: 40 * unit,
    color: MUTED_INK,
  } as const;
  const pill = {
    display: "flex",
    alignSelf: "flex-start",
    alignItems: "center",
    padding: `${16 * unit}px ${34 * unit}px`,
    borderRadius: 9999,
  } as const;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 40 * unit,
        padding,
        position: "relative",
        overflow: "hidden",
        background: PAPER,
        color: NIGHT,
      }}
    >
      <Ball
        size={ballPx}
        primary={props.primary}
        secondary={props.secondary}
        placement={{ bottom: -ballPx * 0.2, right: -ballPx * 0.35 }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 20 * unit }}>
        {props.logo && (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
          <img
            src={props.logo}
            alt=""
            width={logoPx}
            height={logoPx}
            style={{ borderRadius: 9999, border: `${4 * unit}px solid ${props.primary}` }}
          />
        )}
        <span
          style={{
            display: "flex",
            maxWidth: 560 * unit,
            fontSize: 44 * unit,
            letterSpacing: 2 * unit,
            ...heavy(NIGHT),
          }}
        >
          {props.clubName.toUpperCase()}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          gap: 32 * unit,
          maxWidth: width * TEXT_COLUMN_RATIO + padding,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: titlePx * 0.22,
            marginTop: 40 * unit,
            fontSize: titlePx,
            lineHeight: 0.95,
            letterSpacing: -1 * unit,
          }}
        >
          {words.map((word, index) => (
            <span key={index} style={{ display: "flex", ...heavy(NIGHT) }}>
              {word}
            </span>
          ))}
          <span style={{ display: "flex", ...heavy(props.primary) }}>{lastWord}</span>
        </div>
        <div
          style={{
            display: "flex",
            width: 140 * unit,
            height: 12 * unit,
            background: props.secondary,
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 14 * unit }}>
          <span style={{ ...rowStyle, fontSize: 42 * unit, ...heavy(NIGHT) }}>
            <FlyerIcon kind="date" size={38 * unit} color={props.primary} />
            {props.date}
          </span>
          <span style={rowStyle}>
            <FlyerIcon kind="time" size={36 * unit} color={props.primary} />
            {props.time}
          </span>
          <span style={rowStyle}>
            <FlyerIcon kind="venue" size={36 * unit} color={props.primary} />
            {props.venue}
          </span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 * unit }}>
        <span style={{ ...pill, background: NIGHT, fontSize: 48 * unit, ...heavy("white") }}>
          {props.price}
        </span>
        <span
          style={{ ...pill, background: props.secondary, fontSize: 42 * unit, ...heavy(NIGHT) }}
        >
          {props.spots}
        </span>
      </div>

      {/* Top-right, away from the ball, in the light-background version of the logo. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: padding + 30 * unit,
          right: padding,
        }}
      >
        <ConvoleyWordmark height={44 * unit} background="light" />
      </div>
    </div>
  );
}
