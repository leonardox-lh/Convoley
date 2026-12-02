"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { revokeClubCreatorAction } from "./actions";

export function RevokeCreatorButton({ email }: { email: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Quitar el acceso de ${email}`}
        className="size-9 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      {confirming && (
        <ConfirmDialog
          title="¿Quitar el acceso?"
          description={`${email} ya no podrá crear un club. Si ya creó uno, ese club sigue funcionando.`}
          confirmLabel="Quitar"
          pending={pending}
          onConfirm={() =>
            startTransition(async () => {
              const formData = new FormData();
              formData.set("email", email);
              await revokeClubCreatorAction(formData);
              setConfirming(false);
            })
          }
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
