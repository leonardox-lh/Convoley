"use client";

import { useActionState } from "react";
import { FormMessage, OptionalSelect } from "@/components/form";
import { Button } from "@/components/ui/button";
// Type only: this is a client component and the module index pulls in server code.
import type { PlayerLevel, PlayerPosition, PositionAvailability } from "@/modules/registrations";
import { usePlayerCardSaved } from "../../../../player-details";
import { LEVEL_LABELS } from "../../../../player-labels";
import { PositionSelect } from "../../../../position-select";
import { editPlayerDetailsAction, type RegistrationActionState } from "./actions";

const IDLE: RegistrationActionState = { status: "idle" };

/** In the player's card: the organizer or a helper fixes their position and level. */
export function EditPlayerForm(props: {
  clubSlug: string;
  eventId: string;
  registrationId: string;
  position: PlayerPosition | null;
  level: PlayerLevel | null;
  /** The event's line-up with its free spots; null when any position goes. */
  positions: PositionAvailability[] | null;
  takesSeat: boolean;
}) {
  const onSaved = usePlayerCardSaved();
  const [state, action, pending] = useActionState(
    async (previous: RegistrationActionState, formData: FormData) => {
      const next = await editPlayerDetailsAction(previous, formData);
      if (next.status === "done") onSaved(next.message);
      return next;
    },
    IDLE,
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="eventId" value={props.eventId} />
      <input type="hidden" name="registrationId" value={props.registrationId} />
      <PositionSelect
        positions={props.positions}
        defaultValue={props.position}
        current={props.position}
        takesSeat={props.takesSeat}
      />
      <OptionalSelect
        label="Nivel"
        name="level"
        options={LEVEL_LABELS}
        defaultValue={props.level}
      />
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}
