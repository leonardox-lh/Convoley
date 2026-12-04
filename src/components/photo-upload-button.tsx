"use client";

import { Camera } from "lucide-react";
import { startTransition, useActionState, useRef, useState } from "react";
import { FormMessage } from "@/components/form";
import { Button } from "@/components/ui/button";

type UploadState = { status: "idle" } | { status: "error"; message: string };

// Phone photos run 3-6 MB; shrunk here they fit the 2 MB image limit and still look sharp on a banner.
const PHOTO_MAX_SIDE_PX = 1600;
const PHOTO_QUALITY = 0.85;

async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the photo"))),
      "image/jpeg",
      PHOTO_QUALITY,
    ),
  );
}

/** Takes or picks a photo with the phone, shrinks it and sends it, with `fields`, to a photo action. */
export function PhotoUploadButton(props: {
  /** Sent along with the photo, e.g. the club and event it belongs to. */
  fields: Record<string, string>;
  hasPhoto: boolean;
  action: (previous: UploadState, formData: FormData) => Promise<UploadState>;
  fileName: string;
  inputLabel: string;
  addLabel: string;
  changeLabel: string;
}) {
  const [state, action, pending] = useActionState(props.action, { status: "idle" });
  const [shrinkFailed, setShrinkFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setShrinkFailed(false);
    try {
      const formData = new FormData();
      for (const [name, value] of Object.entries(props.fields)) formData.set(name, value);
      formData.set(
        "photo",
        new File([await shrinkPhoto(file)], props.fileName, { type: "image/jpeg" }),
      );
      startTransition(() => action(formData));
    } catch {
      setShrinkFailed(true);
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={props.inputLabel}
        onChange={(event) => onPick(event.target.files?.[0])}
      />
      <Button
        type="button"
        variant="outline"
        className="h-11 border-primary text-primary hover:bg-primary/10 hover:text-primary"
        disabled={pending}
        onClick={() => input.current?.click()}
      >
        <Camera aria-hidden />
        {pending ? "Subiendo…" : props.hasPhoto ? props.changeLabel : props.addLabel}
      </Button>
      {shrinkFailed && (
        <FormMessage tone="error">No pudimos leer esa foto. Prueba con otra.</FormMessage>
      )}
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
    </div>
  );
}
