"use client";

import { useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, fieldClass, FormMessage, submitKeepingValues, TextField } from "@/components/form";
import type { ClubFormState } from "./club-form-schema";
import { ToggleField } from "@/app/admin/[club]/convocatorias/event-fields";
import { LogoCropper } from "./logo-cropper";

const BYTES_PER_MB = 1024 * 1024;

export interface ClubProfileDefaults {
  name: string;
  description: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  whatsappUrl: string | null;
  contactPhone: string | null;
  isListed: boolean;
}

/** Club profile fields, shared by "create club" and "edit profile". */
export function ClubProfileForm(props: {
  action: (state: ClubFormState, formData: FormData) => Promise<ClubFormState>;
  maxLogoBytes: number;
  submitLabel: string;
  defaults?: ClubProfileDefaults;
  /** Set when editing. */
  clubSlug?: string;
  /** The stored logo, shown until a new one is picked. */
  logoUrl?: string;
}) {
  const [state, formAction, pending] = useActionState(props.action, { status: "idle" });
  const [logoError, setLogoError] = useState<string | null>(null);
  const submit = submitKeepingValues(formAction);
  const maxLogoMb = props.maxLogoBytes / BYTES_PER_MB;
  const defaults = props.defaults;

  // Checked here too so a big file fails fast instead of hitting the server's upload limit.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const logo = new FormData(event.currentTarget).get("logo");
    if (logo instanceof File && logo.size > props.maxLogoBytes) {
      event.preventDefault();
      setLogoError(`El logo debe pesar hasta ${maxLogoMb} MB.`);
      return;
    }
    setLogoError(null);
    submit(event);
  }

  const error = logoError ?? (state.status === "error" ? state.message : null);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {props.clubSlug && <input type="hidden" name="clubSlug" value={props.clubSlug} />}
      <div className="flex flex-col gap-1.5">
        <TextField
          label="Nombre del club"
          name="name"
          maxLength={60}
          defaultValue={defaults?.name}
        />
        <p className="px-1 text-xs text-muted-foreground">
          Es único: tu link sale del nombre, sin espacios ni símbolos (Vóley Club →
          convoley/voleyclub).
          {props.clubSlug && (
            <>
              {" "}
              Hoy es <span className="font-medium text-foreground">convoley/{props.clubSlug}</span>;
              si cambias el nombre, el link anterior lleva al nuevo.
            </>
          )}
        </p>
      </div>
      <Field label="Descripción (opcional)" float="always">
        <textarea
          name="description"
          rows={3}
          maxLength={500}
          defaultValue={defaults?.description ?? ""}
          className={fieldClass}
        />
      </Field>
      <LogoCropper
        currentLogoUrl={props.logoUrl}
        hint={`Cuadrado, JPG, PNG o WEBP, hasta ${maxLogoMb} MB${defaults ? ". Déjalo así para mantenerlo" : ""}.`}
      />
      <TextField
        label="Instagram (opcional)"
        name="instagramUrl"
        required={false}
        inputMode="url"
        placeholder="instagram.com/tuclub"
        defaultValue={defaults?.instagramUrl ?? ""}
      />
      <TextField
        label="TikTok (opcional)"
        name="tiktokUrl"
        required={false}
        inputMode="url"
        placeholder="tiktok.com/@tuclub"
        defaultValue={defaults?.tiktokUrl ?? ""}
      />
      <TextField
        label="Comunidad de WhatsApp (opcional)"
        name="whatsappUrl"
        required={false}
        inputMode="url"
        placeholder="chat.whatsapp.com/…"
        defaultValue={defaults?.whatsappUrl ?? ""}
      />
      <TextField
        label="WhatsApp del administrador (opcional)"
        name="contactPhone"
        required={false}
        type="tel"
        inputMode="numeric"
        placeholder="987654321"
        defaultValue={defaults?.contactPhone?.replace(/^\+51/, "") ?? ""}
      />
      <ToggleField
        name="isListed"
        title="Mostrar mi club en Convoley"
        text="Apágalo para que tu club y sus convocatorias no salgan en los listados ni en Google. Con el link, cualquiera puede entrar igual."
        defaultChecked={defaults?.isListed ?? true}
      />
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending ? "Guardando…" : props.submitLabel}
      </Button>
    </form>
  );
}
