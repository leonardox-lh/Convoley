import type { PositionSlots, Roster } from "@/modules/registrations";
import { POSITION_LABELS } from "../../../../../player-labels";
import { ImageFooter, ImageHeader, type ImageBrand } from "./image-header";
import type { listImageLayout } from "./image-layout";
import { PosterBackdrop } from "./poster-backdrop";
import { heavy, NIGHT, type PosterLook } from "./poster-style";

const PAID_GREEN = "#22c55e";
const ROW_GAP_PX = 8;
const MAX_ROW_STRETCH = 1.25;

interface Line {
  label: string;
  name: string;
  paid: boolean;
  waitlist: boolean;
  /** An open seat: drawn dimmed so players see how many are left. */
  free?: boolean;
  heading?: boolean;
  /** Only with a line-up: the player's position, or the position of an open seat. */
  position?: string;
}

type RosterPlayer = Roster["players"][number] | Roster["waitlist"][number];
const positionOf = (player: RosterPlayer) =>
  player.position ? POSITION_LABELS[player.position] : "—";

/**
 * The rows of the list image. With the organizer's line-up they're grouped by position, each
 * position followed by its open seats; players outside the line-up (signed up before it was
 * set) go last. Without one, players in sign-up order and then the open seats.
 */
export function rosterLines(roster: Roster, capacity: number, slots?: PositionSlots | null) {
  const withPositions = Boolean(slots);
  const seated: Omit<Line, "label">[] = [];
  if (slots) {
    const lineUp = Object.entries(slots) as [keyof PositionSlots, number][];
    for (const [position, count] of lineUp) {
      const label = POSITION_LABELS[position];
      const players = roster.players.filter((p) => p.position === position);
      seated.push(
        ...players.map((p) => ({ name: p.name, paid: p.paid, waitlist: false, position: label })),
        ...Array.from({ length: Math.max(0, count - players.length) }, () => ({
          name: "Cupo libre",
          paid: false,
          waitlist: false,
          free: true,
          position: label,
        })),
      );
    }
    const outside = roster.players.filter((p) => !p.position || !slots[p.position]);
    seated.push(
      ...outside.map((p) => ({
        name: p.name,
        paid: p.paid,
        waitlist: false,
        position: positionOf(p),
      })),
    );
  } else {
    seated.push(...roster.players.map((p) => ({ name: p.name, paid: p.paid, waitlist: false })));
    seated.push(
      ...Array.from({ length: Math.max(0, capacity - roster.players.length) }, () => ({
        name: "Cupo libre",
        paid: false,
        waitlist: false,
        free: true,
      })),
    );
  }
  const lines: Line[] = [
    // Grouped rows are counted in the order shown; otherwise the number is the sign-up order.
    ...seated.map((line, index) => ({ ...line, label: String(index + 1) })),
    ...(roster.waitlist.length > 0
      ? [{ label: "", name: "EN ESPERA", paid: false, waitlist: true, heading: true }]
      : []),
    ...roster.waitlist.map((p) => ({
      label: `E${p.number}`,
      name: p.name,
      paid: false,
      waitlist: true,
      ...(withPositions && { position: positionOf(p) }),
    })),
  ];
  return lines;
}

type Layout = ReturnType<typeof listImageLayout>;

/**
 * The list image in the flyer's style, drawn by Satori (next/og): every element with children
 * uses display flex, and columns are explicit, since Satori has no grid.
 */
export function ListImage(
  props: ImageBrand & {
    roster: Roster;
    capacity: number;
    layout: Layout;
    /** The organizer's line-up: rows grouped by position, with a position column. */
    positionSlots?: PositionSlots | null;
  },
) {
  const { layout, roster } = props;
  const lines = rosterLines(roster, props.capacity, props.positionSlots);
  const perColumn = Math.ceil(lines.length / layout.columns) || 1;
  const columns = Array.from({ length: layout.columns }, (_, index) =>
    lines.slice(index * perColumn, (index + 1) * perColumn),
  );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        color: props.look.ink,
        ...props.look.background,
      }}
    >
      <PosterBackdrop look={props.look} primary={props.primary} secondary={props.secondary} />
      <ImageHeader
        {...props}
        badge={{ value: String(roster.players.length), label: "INSCRITOS" }}
      />
      <div style={{ display: "flex", flex: 1, padding: "8px 56px", gap: 20 }}>
        {columns.map((column, index) => (
          <div key={index} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            {column.map((line) => (
              <ListLine
                key={`${line.label}-${line.name}`}
                line={line}
                layout={layout}
                look={props.look}
                primary={props.primary}
                secondary={props.secondary}
              />
            ))}
          </div>
        ))}
      </div>
      <ImageFooter look={props.look} />
    </div>
  );
}

function ListLine(props: {
  line: Line;
  layout: Layout;
  look: PosterLook;
  primary: string;
  secondary: string;
}) {
  const { line, layout, look } = props;
  if (line.heading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          height: layout.rowPx,
          paddingBottom: ROW_GAP_PX + 4,
          fontSize: Math.round(layout.fontPx * 0.85),
          letterSpacing: 4,
          ...heavy(look.accent),
        }}
      >
        {line.name}
      </div>
    );
  }
  const badgePx = Math.round((layout.rowPx - ROW_GAP_PX) * 0.7);
  return (
    // Rows stretch a little into space the header estimate left over, so no empty band remains.
    <div
      style={{
        display: "flex",
        flexGrow: 1,
        minHeight: layout.rowPx,
        maxHeight: Math.round(layout.rowPx * MAX_ROW_STRETCH),
        paddingBottom: ROW_GAP_PX,
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          alignItems: "center",
          gap: 14,
          padding: "0 14px 0 10px",
          borderRadius: 14,
          background: line.free ? "transparent" : look.card,
          border: line.free ? `2px dashed ${look.cardBorder}` : `1px solid ${look.cardBorder}`,
          color: line.free ? look.faint : look.ink,
          fontSize: layout.fontPx,
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: badgePx,
            height: badgePx,
            padding: "0 6px",
            borderRadius: 999,
            background: line.free ? look.card : line.waitlist ? props.secondary : props.primary,
            color: line.waitlist ? NIGHT : line.free ? look.faint : "white",
            fontSize: Math.round(badgePx * 0.5),
          }}
        >
          {line.label}
        </span>
        <span
          style={{
            display: "block",
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {line.name}
        </span>
        {line.position && (
          <span
            style={{
              display: "flex",
              width: Math.round(layout.fontPx * 3.9),
              flexShrink: 0,
              fontSize: Math.round(layout.fontPx * 0.55),
              letterSpacing: 1.5,
              color: line.free ? look.faint : look.accent,
            }}
          >
            {line.position.toUpperCase()}
          </span>
        )}
        {/* With positions, the PAGÓ slot is kept on every row so the position column lines up. */}
        {(line.paid || line.position) && (
          <span
            style={{
              display: "flex",
              justifyContent: "flex-end",
              flexShrink: 0,
              // Satori breaks on undefined style values, so the width is only set when needed.
              ...(line.position && { width: Math.round(layout.fontPx * 2.8) }),
            }}
          >
            {line.paid && (
              <span
                style={{
                  display: "flex",
                  padding: "2px 12px",
                  borderRadius: 999,
                  background: PAID_GREEN,
                  color: NIGHT,
                  fontSize: Math.round(layout.fontPx * 0.55),
                  letterSpacing: 2,
                }}
              >
                PAGÓ
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
