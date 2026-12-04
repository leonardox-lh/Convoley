"use client";

import { Camera, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { SavedVenue } from "@/components/location-picker";
import { Modal } from "@/components/modal";
import { PhotoUploadButton } from "@/components/photo-upload-button";
import { PhotoViewer } from "@/components/photo-viewer";
import { Button } from "@/components/ui/button";
import { removeVenuePhotoAction, uploadVenuePhotoAction } from "./venue-actions";

/** On each saved place: its photo, to add, change or delete, so players see what the court is like. */
export function VenuePhotoButton(props: { clubSlug: string; venue: SavedVenue }) {
  const { venue } = props;
  const [step, setStep] = useState<"closed" | "photo" | "confirm">("closed");
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();
  const target = { clubSlug: props.clubSlug, venueId: venue.id };

  const confirmRemove = () =>
    startRemoving(async () => {
      const error = await removeVenuePhotoAction(target);
      if (error) return setRemoveError(error);
      setStep("photo");
    });

  return (
    <>
      <button
        type="button"
        aria-label={`Foto de ${venue.name}`}
        onClick={() => setStep("photo")}
        className="flex size-10 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
      >
        {venue.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- stored club image, already sized
          <img src={venue.photoUrl} alt="" className="size-7 rounded-md object-cover" />
        ) : (
          <Camera className="size-4" aria-hidden />
        )}
      </button>
      {step === "photo" && (
        <Modal title={`Foto de ${venue.name}`} onClose={() => setStep("closed")}>
          {venue.photoUrl ? (
            <PhotoViewer
              src={venue.photoUrl}
              alt={`Foto de ${venue.name}`}
              className="max-h-72 w-full rounded-xl object-cover"
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Sube una foto de la cancha. Los jugadores la verán en las convocatorias de este lugar.
            </p>
          )}
          <div className="flex gap-2">
            <div className="flex-1">
              <PhotoUploadButton
                fields={target}
                hasPhoto={venue.photoUrl !== null}
                action={uploadVenuePhotoAction}
                fileName="cancha.jpg"
                inputLabel={`Foto de ${venue.name}`}
                addLabel="Tomar o subir foto"
                changeLabel="Cambiar foto"
              />
            </div>
            {venue.photoUrl && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11 border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label="Eliminar foto"
                onClick={() => {
                  setRemoveError(null);
                  setStep("confirm");
                }}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
          </div>
        </Modal>
      )}
      {step === "confirm" && (
        <ConfirmDialog
          title="¿Eliminar la foto?"
          description={`Los jugadores ya no verán la foto de "${venue.name}" en las convocatorias.`}
          confirmLabel="Eliminar"
          pending={removing}
          error={removeError}
          onConfirm={confirmRemove}
          onCancel={() => setStep("photo")}
        />
      )}
    </>
  );
}
