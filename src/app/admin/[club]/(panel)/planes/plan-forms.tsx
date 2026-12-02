"use client";

import { useActionState } from "react";
import { FormMessage, submitKeepingValues, TextField } from "@/components/form";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { centsToSolesText } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Plan } from "@/modules/plans";
import {
  createPlanAction,
  togglePlanAction,
  updatePlanAction,
  type PlanActionState,
} from "./actions";

const IDLE: PlanActionState = { status: "idle" };

/**
 * HU-26: number of dates and/or validity in days, price and the communities it covers.
 * With `plan` it edits that plan; its photo is changed apart, on the plan's page.
 */
export function PlanForm(props: {
  clubSlug: string;
  communities: { id: string; name: string }[];
  plan?: Plan;
}) {
  const { plan } = props;
  const [state, action, pending] = useActionState(plan ? updatePlanAction : createPlanAction, IDLE);
  return (
    <form onSubmit={submitKeepingValues(action)} className="flex flex-col gap-4">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      {plan ? (
        <input type="hidden" name="planId" value={plan.id} />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Foto</h2>
          <PhotoPicker name="photo" max={1} />
          <p className="px-1 text-xs text-muted-foreground">
            Opcional. Hasta 2 MB, en JPG, PNG o WebP.
          </p>
        </section>
      )}
      <h2 className="text-lg font-semibold">Datos</h2>
      <TextField
        label="Nombre"
        name="name"
        placeholder="4 fechas, Mensualidad…"
        defaultValue={plan?.name}
      />
      <TextField
        label="Precio (S/)"
        name="price"
        inputMode="decimal"
        placeholder="50.00"
        defaultValue={plan && centsToSolesText(plan.priceCents)}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Número de fechas"
          name="creditCount"
          inputMode="numeric"
          required={false}
          placeholder="4"
          defaultValue={plan?.creditCount ?? undefined}
        />
        <TextField
          label="Vigencia (días)"
          name="validityDays"
          inputMode="numeric"
          required={false}
          placeholder="30"
          defaultValue={plan?.validityDays ?? undefined}
        />
      </div>
      <p className="text-xs text-zinc-500">
        Llena uno o ambos. Sin número de fechas, el jugador juega todas las que quiera mientras esté
        vigente (mensualidad). La vigencia cuenta desde que paga.
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Vale para</legend>
        {props.communities.map((community) => (
          <label key={community.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="communityIds"
              value={community.id}
              defaultChecked={plan?.communityIds.includes(community.id)}
              className="size-5"
            />
            {community.name}
          </label>
        ))}
      </fieldset>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {plan && (
        <p className="px-1 text-xs text-muted-foreground">
          Quienes ya lo tienen activo conservan sus fechas y vigencia; las comunidades cambian para
          todos.
        </p>
      )}
      {plan ? (
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className={cn("h-11", BLUE_OUTLINE)}
          disabled={pending}
        >
          {pending ? "Guardando…" : "Guardar"}
        </Button>
      ) : (
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          Crear plan
        </Button>
      )}
    </form>
  );
}

const RED_OUTLINE =
  "border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive";
const BLUE_OUTLINE = "border-primary text-primary hover:bg-primary/10 hover:text-primary";

/** `wide`: the full-width button of the plan's own page; withdrawing reads red there. */
export function TogglePlanForm(props: {
  clubSlug: string;
  planId: string;
  isActive: boolean;
  wide?: boolean;
}) {
  const [state, action, pending] = useActionState(togglePlanAction, IDLE);
  return (
    <form action={action} className={cn(props.wide && "flex flex-col gap-2")}>
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="planId" value={props.planId} />
      <input type="hidden" name="isActive" value={String(!props.isActive)} />
      <Button
        type="submit"
        variant="outline"
        size={props.wide ? "lg" : "sm"}
        className={cn(
          props.wide && "h-11",
          props.wide && (props.isActive ? RED_OUTLINE : BLUE_OUTLINE),
        )}
        disabled={pending}
      >
        {props.isActive ? "Dejar de ofrecer" : "Volver a ofrecer"}
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
    </form>
  );
}
