"use client";

import { SelectPicker } from "@/components/date-time-pickers";
import { Check, Info, Trash2, X } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Modal } from "@/components/modal";
import { fieldClass, FormMessage } from "@/components/form";
import { Button } from "@/components/ui/button";
import {
  createInvitationAction,
  removeMemberAction,
  type InviteState,
  type RemoveMemberState,
} from "./actions";

// Mirrors can() in modules/clubs: helpers get `run_game_day`, admins also `manage_club`.
const ROLE_DETAILS = [
  {
    role: "Ayudante",
    summary: "Maneja el día de juego, sin tocar la plata del club.",
    can: [
      "Ver las convocatorias y sus inscritos",
      "Agregar jugadores y editar sus datos",
      "Aprobar o rechazar vouchers y marcar pagos en efectivo",
      "Tomar asistencia en la cancha",
      "Armar equipos y partidos, y anotar resultados",
      "Descargar la imagen de la lista y los flyers",
      "Subir la foto grupal",
      "Aprobar los pedidos de la tienda y marcarlos entregados",
    ],
    cannot: [
      "Crear, editar ni cancelar convocatorias",
      "Cobros, finanzas, tienda, planes ni suscripción",
      "Perfil del club, niveles ni organizadores",
    ],
  },
  {
    role: "Administrador",
    summary: "Todo lo del ayudante, y además maneja el club.",
    can: [
      "Crear, editar y cancelar convocatorias y recurrentes",
      "Conectar Mercado Pago y configurar los cobros",
      "Ver las finanzas y descargarlas",
      "Manejar la tienda y los planes para jugadores",
      "Editar el perfil del club y sus niveles",
      "Invitar y quitar organizadores",
      "Ver y pagar la suscripción",
    ],
    cannot: [],
  },
];

/** "¿Qué hace cada rol?": what each role includes, before choosing one. */
export function RolesInfoButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <Info className="size-4" aria-hidden />
        ¿Qué hace cada rol?
      </button>
      {open && (
        <Modal
          title="¿Qué hace cada rol?"
          onClose={() => setOpen(false)}
          className="max-h-[90svh] overflow-y-auto"
        >
          <div className="flex flex-col gap-4">
            {ROLE_DETAILS.map((detail) => (
              <section key={detail.role} className="flex flex-col gap-1.5 rounded-xl border p-3">
                <h3 className="font-semibold">{detail.role}</h3>
                <p className="text-sm text-muted-foreground">{detail.summary}</p>
                <ul className="flex flex-col gap-1 text-sm">
                  {detail.can.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                      {item}
                    </li>
                  ))}
                  {detail.cannot.map((item) => (
                    <li key={item} className="flex gap-2 text-muted-foreground">
                      <X className="mt-0.5 size-4 shrink-0 text-red-500" aria-label="No puede:" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <Button type="button" className="h-11" onClick={() => setOpen(false)}>
              Entendido
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function InviteForm({ clubSlug }: { clubSlug: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(createInvitationAction, {
    status: "idle",
  });
  const [copied, setCopied] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="clubSlug" value={clubSlug} />
      <SelectPicker
        label="Rol"
        name="role"
        defaultValue="helper"
        options={[
          { value: "helper", label: "Ayudante" },
          { value: "admin", label: "Administrador" },
        ]}
      />
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        Crear link de invitación
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {state.status === "done" && (
        <div className="flex flex-col gap-2">
          <input
            readOnly
            value={state.link}
            aria-label="Link de invitación"
            className={fieldClass}
          />
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(state.link);
              setCopied(true);
            }}
          >
            {copied ? "Copiado" : "Copiar link"}
          </Button>
          <p className="text-xs text-zinc-500">
            Mándalo por WhatsApp. Sirve una sola vez y vence en 7 días.
          </p>
        </div>
      )}
    </form>
  );
}

export function RemoveMemberForm(props: { clubSlug: string; userId: string; name: string }) {
  const [state, action, pending] = useActionState<RemoveMemberState, FormData>(removeMemberAction, {
    status: "idle",
  });
  const form = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState(false);
  return (
    <form ref={form} action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="userId" value={props.userId} />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={pending}
        aria-label={`Quitar a ${props.name} del club`}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {confirming && (
        <ConfirmDialog
          title="¿Quitar a este organizador?"
          description={`${props.name} ya no podrá entrar al panel del club. Puedes volver a invitarlo cuando quieras.`}
          confirmLabel="Quitar"
          onConfirm={() => {
            setConfirming(false);
            form.current?.requestSubmit();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </form>
  );
}
