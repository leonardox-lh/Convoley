"use client";

import { OptionalSelect } from "@/components/form";
import { SelectPicker } from "@/components/date-time-pickers";
// Type only: this is a client component and the module index pulls in server code.
import type { PlayerPosition, PositionAvailability } from "@/modules/registrations";
import { POSITION_LABELS } from "./player-labels";

const freeText = (free: number) => (free === 1 ? "1 libre" : `${free} libres`);

/**
 * Position of a sign-up. With the organizer's line-up it's required: full positions show as
 * "Completo" and can't be picked (on the waitlist any of them can); `current` stays pickable.
 */
export function PositionSelect(props: {
  positions: PositionAvailability[] | null;
  defaultValue?: string | null;
  /** False on the waitlist: there the player picks the position they wait for. */
  takesSeat: boolean;
  current?: PlayerPosition | null;
}) {
  if (!props.positions) {
    return (
      <OptionalSelect
        label="Posición"
        name="position"
        options={POSITION_LABELS}
        defaultValue={props.defaultValue}
      />
    );
  }
  // A seated player can't take a full position (except the one they already hold).
  const isFull = (p: PositionAvailability) =>
    props.takesSeat && p.free === 0 && p.position !== props.current;
  if (props.positions.every(isFull)) {
    return <p className="text-sm text-destructive">Ya no quedan posiciones libres.</p>;
  }
  const options = props.positions.map((p) => ({
    value: p.position,
    disabled: isFull(p),
    label: props.takesSeat ? (
      // One element: the option row spreads its children apart (label left, check right).
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className={isFull(p) ? "line-through" : undefined}>
          {POSITION_LABELS[p.position]}
        </span>
        <span className="text-xs font-normal text-muted-foreground">
          {isFull(p) ? "Completo" : freeText(p.free)}
        </span>
      </span>
    ) : (
      POSITION_LABELS[p.position]
    ),
  }));
  const preselected = options.some((o) => o.value === props.defaultValue && !o.disabled)
    ? props.defaultValue!
    : "";
  return (
    <div className="flex flex-col gap-1.5">
      <SelectPicker label="Posición" name="position" options={options} defaultValue={preselected} />
      {!props.takesSeat && (
        <p className="text-xs text-muted-foreground">
          Elige la posición en la que esperas un cupo.
        </p>
      )}
    </div>
  );
}
