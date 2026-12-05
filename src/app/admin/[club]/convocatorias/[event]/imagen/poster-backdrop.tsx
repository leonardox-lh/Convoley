import { Ball } from "../flyer/flyer-image";
import type { PosterLook } from "./poster-style";

const BACKDROP_BALL_PX = 520;
/** Dimmed, so the rows and scores drawn over it stay easy to read. */
const BACKDROP_BALL_OPACITY = 0.5;
const COURT_INSET_PX = 36;
const COURT_LINE = "rgba(255,255,255,0.14)";

/**
 * What sits behind an image's content in each look: a ball in the corner for Claro, the court's
 * lines for Cancha. Eléctrico images keep their own. Satori paints it first, under everything.
 */
export function PosterBackdrop(props: { look: PosterLook; primary: string; secondary: string }) {
  if (props.look.style === "balon") {
    return (
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: BACKDROP_BALL_PX,
          height: BACKDROP_BALL_PX,
          display: "flex",
          opacity: BACKDROP_BALL_OPACITY,
        }}
      >
        <Ball size={BACKDROP_BALL_PX} primary={props.primary} secondary={props.secondary} />
      </div>
    );
  }
  if (props.look.style === "cancha") return <CourtBackdrop secondary={props.secondary} />;
  return null;
}

/** The court's outline, its attack lines and the net across the middle, in faint chalk. */
function CourtBackdrop(props: { secondary: string }) {
  const line = (top: string, border: string) => (
    <div
      style={{
        position: "absolute",
        top,
        left: COURT_INSET_PX,
        right: COURT_INSET_PX,
        display: "flex",
        borderTop: border,
      }}
    />
  );
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex" }}>
      <div
        style={{
          position: "absolute",
          top: COURT_INSET_PX,
          left: COURT_INSET_PX,
          right: COURT_INSET_PX,
          bottom: COURT_INSET_PX,
          display: "flex",
          border: `5px solid ${COURT_LINE}`,
        }}
      />
      {line("33%", `4px solid ${COURT_LINE}`)}
      {line("67%", `4px solid ${COURT_LINE}`)}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          display: "flex",
          borderTop: `8px dashed ${props.secondary}`,
          opacity: 0.35,
        }}
      />
    </div>
  );
}
