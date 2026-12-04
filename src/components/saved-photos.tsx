"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormMessage } from "@/components/form";
import {
  AddPhotoTiles,
  PHOTO_GRID_CLASS,
  PhotoTile,
  RemovePhotoCorner,
  UploadingTile,
} from "@/components/photo-picker";

type PhotoActionState = { status: "idle" } | { status: "error"; message: string };
/** A server action that gets `fields`, plus the picked files as "photo" or the photo's "key". */
type PhotoAction = (previous: PhotoActionState, formData: FormData) => Promise<PhotoActionState>;

const IDLE: PhotoActionState = { status: "idle" };

/**
 * Photos already saved, in one grid: picking from the gallery or the camera uploads right away,
 * and each photo has its own trash on the corner, confirmed before it goes.
 */
export function SavedPhotos(props: {
  /** Hidden values the actions need, such as clubSlug and productId. */
  fields: Record<string, string>;
  photos: { key: string; url: string }[];
  max: number;
  add: PhotoAction;
  remove: PhotoAction;
  hint: string;
  /** Heading; "Foto" or "Fotos" by default. */
  title?: string;
}) {
  const [addState, addAction, adding] = useActionState(props.add, IDLE);
  const [removeState, removeAction, removing] = useActionState(props.remove, IDLE);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);
  const error =
    (addState.status === "error" && addState.message) ||
    (removeState.status === "error" && removeState.message);
  const single = props.max === 1;

  function formData() {
    const data = new FormData();
    for (const [name, value] of Object.entries(props.fields)) data.set(name, value);
    return data;
  }

  function upload(files: File[]) {
    const data = formData();
    for (const file of files) data.append("photo", file);
    setUploadingCount(files.length);
    startTransition(() => addAction(data));
  }

  function remove(key: string) {
    const data = formData();
    data.set("key", key);
    startTransition(() => removeAction(data));
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{props.title ?? (single ? "Foto" : "Fotos")}</h2>
        {!single && (
          <span className="text-sm text-muted-foreground">
            {props.photos.length}/{props.max}
          </span>
        )}
      </div>
      <ul className={PHOTO_GRID_CLASS}>
        {props.photos.map((photo, index) => (
          <PhotoTile key={photo.key} src={photo.url} isCover={!single && index === 0}>
            <RemovePhotoCorner disabled={removing} onClick={() => setConfirmingKey(photo.key)} />
          </PhotoTile>
        ))}
        {adding ? (
          Array.from({ length: uploadingCount }, (_, index) => <UploadingTile key={index} />)
        ) : (
          <AddPhotoTiles remaining={props.max - props.photos.length} onPick={upload} />
        )}
      </ul>
      <p className="px-1 text-xs text-muted-foreground">{props.hint}</p>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      {confirmingKey && (
        <ConfirmDialog
          title="¿Quitar esta foto?"
          description="La foto dejará de verse. Esto no se puede deshacer."
          confirmLabel="Quitar"
          onConfirm={() => {
            remove(confirmingKey);
            setConfirmingKey(null);
          }}
          onCancel={() => setConfirmingKey(null)}
        />
      )}
    </section>
  );
}
