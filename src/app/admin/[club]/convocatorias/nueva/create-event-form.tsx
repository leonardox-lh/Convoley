"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { SavedVenue } from "@/components/location-picker";
import { EventFields, FormMessage, submitKeepingValues } from "../event-fields";
import { createEventAction, type CreateEventState } from "./actions";

export function CreateEventForm(props: {
  clubSlug: string;
  communities: { id: string; name: string }[];
  minDate: string;
  defaultDate: string;
  savedVenues: SavedVenue[];
  hasPlans: boolean;
  venuePhotos: boolean;
}) {
  const [state, formAction, pending] = useActionState<CreateEventState, FormData>(
    createEventAction,
    { status: "idle" },
  );

  return (
    <form onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-4">
      <EventFields {...props} />
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          name="intent"
          value="published"
          size="lg"
          className="h-11"
          disabled={pending}
        >
          Publicar convocatoria
        </Button>
        <Button
          type="submit"
          name="intent"
          value="draft"
          variant="outline"
          size="lg"
          className="h-11"
          disabled={pending}
        >
          Guardar borrador
        </Button>
      </div>
    </form>
  );
}
