"use client";

import { Check, Search } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Field, fieldClass, FormMessage } from "@/components/form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  allowClubCreatorAction,
  searchUsersAction,
  type GrantState,
  type UserMatch,
} from "./actions";

const SEARCH_DELAY_MS = 300;

/** Search an account by email, pick it, choose the trial days and grant club creation. */
export function GrantClubAccess(props: { defaultTrialDays: number; maxTrialDays: number }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<UserMatch[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [state, formAction, granting] = useActionState<GrantState, FormData>(
    allowClubCreatorAction,
    { status: "idle" },
  );

  // Searches as the admin types, once they pause.
  useEffect(() => {
    const timer = setTimeout(
      () => startSearch(async () => setMatches(await searchUsersAction(query))),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Field label="Buscar usuario por correo" icon={Search}>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(null);
          }}
          placeholder="Escribe al menos 3 letras"
          autoComplete="off"
          className={fieldClass}
        />
      </Field>
      {query.trim().length >= 3 && !searching && matches.length === 0 && (
        <p className="text-sm text-zinc-500">
          Nadie con ese correo. La persona debe entrar a Convoley con Google primero.
        </p>
      )}
      {matches.length > 0 && (
        <ul aria-label="Coincidencias" className="flex flex-col gap-1.5">
          {matches.map((match) => {
            const isSelected = selected === match.email;
            return (
              <li key={match.email}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(match.email)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors hover:border-primary/50",
                    isSelected && "border-primary bg-primary/5",
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{match.email}</span>
                    {match.name && <span className="truncate text-zinc-500">{match.name}</span>}
                  </span>
                  {match.hasAccess && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Ya tiene acceso
                    </span>
                  )}
                  {isSelected && <Check className="size-4 shrink-0 text-primary" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <input type="hidden" name="email" value={selected ?? ""} />
      <div className="flex items-end gap-2">
        <Field label="Días de prueba gratis" float="always" className="w-40">
          <input
            type="number"
            name="trialDays"
            min={1}
            max={props.maxTrialDays}
            defaultValue={props.defaultTrialDays}
            required
            className={fieldClass}
          />
        </Field>
        <Button type="submit" className="h-11 flex-1" disabled={!selected || granting}>
          {granting ? "Dando acceso…" : "Dar acceso"}
        </Button>
      </div>
      {state.status !== "idle" && (
        <FormMessage tone={state.status === "ok" ? "ok" : "error"}>{state.message}</FormMessage>
      )}
    </form>
  );
}
