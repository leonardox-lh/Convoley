"use client";

import { PhotoUploadButton } from "@/components/photo-upload-button";
import { uploadGroupPhotoAction } from "./group-photo-actions";

/** HU-49: the organizer adds or replaces the photo of everyone who came. */
export function GroupPhotoSection(props: {
  clubSlug: string;
  eventId: string;
  photoUrl: string | null;
}) {
  return (
    <section aria-labelledby="group-photo-title" className="flex flex-col gap-3">
      <h2 id="group-photo-title" className="text-lg font-semibold">
        Foto del grupo
      </h2>
      {props.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- stored image of any size, like the champion photo
        <img
          src={props.photoUrl}
          alt="Foto de todos los que jugaron"
          className="w-full rounded-2xl object-cover"
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Sube una foto de todos los que vinieron. Los jugadores la verán en la convocatoria.
        </p>
      )}
      <PhotoUploadButton
        clubSlug={props.clubSlug}
        eventId={props.eventId}
        hasPhoto={props.photoUrl !== null}
        action={uploadGroupPhotoAction}
        fileName="grupo.jpg"
        inputLabel="Foto del grupo"
        addLabel="Tomar o subir foto"
        changeLabel="Cambiar foto"
      />
    </section>
  );
}
