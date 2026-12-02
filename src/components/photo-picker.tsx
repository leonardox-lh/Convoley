"use client";

import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
const CAMERA_PHOTO_QUALITY = 0.85;
const PHONE_USER_AGENT = /Android|iPhone|iPad|iPod/i;

export const PHOTO_GRID_CLASS = "grid grid-cols-3 gap-2";
const TILE_CLASS = "relative aspect-square overflow-hidden rounded-xl";

/** A photo in the grid; the first one is the cover the store shows on the product card. */
export function PhotoTile(props: { src: string; isCover: boolean; children?: React.ReactNode }) {
  return (
    <li className={cn(TILE_CLASS, "border bg-muted")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local preview or our own route */}
      <img src={props.src} alt="" className="size-full object-cover" />
      {props.isCover && (
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
          Portada
        </span>
      )}
      {props.children}
    </li>
  );
}

/** A tile that shows a photo is uploading. */
export function UploadingTile() {
  return (
    <li
      className={cn(
        TILE_CLASS,
        "flex flex-col items-center justify-center gap-1 border bg-muted text-xs text-muted-foreground",
      )}
    >
      <Loader2 className="size-5 animate-spin" aria-hidden />
      Subiendo…
    </li>
  );
}

/** Red outline trash on a photo's corner. */
export function RemovePhotoCorner(props: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn(
        "absolute top-1.5 right-1.5 size-8 border-destructive bg-card text-destructive hover:bg-destructive/10 hover:text-destructive",
        props.className,
      )}
      disabled={props.disabled}
      aria-label={props.label ?? "Quitar esta foto"}
      onClick={props.onClick}
    >
      <Trash2 aria-hidden />
    </Button>
  );
}

/** The "Galería" and "Cámara" tiles that close the grid while there is room for more photos. */
export function AddPhotoTiles(props: { remaining: number; onPick: (files: File[]) => void }) {
  const [cameraOpen, setCameraOpen] = useState(false);
  if (props.remaining <= 0) return null;

  function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])].filter((file) => file.type.startsWith("image/"));
    event.target.value = "";
    if (files.length > 0) props.onPick(files.slice(0, props.remaining));
  }

  // Phones open their own camera from the file input; computers ignore `capture`, so they get ours.
  function openCamera(event: React.MouseEvent) {
    if (PHONE_USER_AGENT.test(navigator.userAgent)) return;
    event.preventDefault();
    setCameraOpen(true);
  }

  return (
    <>
      <AddTile icon={<ImagePlus className="size-5" aria-hidden />} label="Galería">
        <input
          type="file"
          accept={PHOTO_TYPES}
          multiple={props.remaining > 1}
          onChange={pick}
          className="sr-only"
        />
      </AddTile>
      <AddTile icon={<Camera className="size-5" aria-hidden />} label="Cámara" onClick={openCamera}>
        {/* image/*, not the list: Android only opens the camera straight away for it. */}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={pick}
          className="sr-only"
        />
      </AddTile>
      {cameraOpen && (
        <CameraDialog
          onTake={(file) => {
            setCameraOpen(false);
            props.onPick([file]);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </>
  );
}

function AddTile(props: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  onClick?: (event: React.MouseEvent) => void;
}) {
  return (
    <li className={TILE_CLASS}>
      <label
        onClick={props.onClick}
        className="flex size-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-input bg-card text-sm font-semibold text-primary transition-colors hover:border-primary/50 hover:bg-primary/5 has-[:focus-visible]:border-primary"
      >
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
          {props.icon}
        </span>
        {props.label}
        {props.children}
      </label>
    </li>
  );
}

/**
 * Photos chosen for a form that is not saved yet, up to `max`. Each pick adds to the list; the
 * hidden `name` input carries them all when the form is sent.
 */
export function PhotoPicker(props: { name: string; max: number }) {
  const [files, setFiles] = useState<File[]>([]);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  const carrier = useRef<HTMLInputElement>(null);

  // The form reads files from a real input, so mirror the list into it.
  useEffect(() => {
    if (!carrier.current) return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    carrier.current.files = transfer.files;
  }, [files]);

  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview)), [previews]);

  return (
    <>
      <input ref={carrier} type="file" name={props.name} multiple hidden />
      <ul className={PHOTO_GRID_CLASS}>
        {previews.map((preview, index) => (
          <PhotoTile key={preview} src={preview} isCover={index === 0}>
            {/* Not saved yet, so nothing is lost: no confirmation needed. */}
            <RemovePhotoCorner
              onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
            />
          </PhotoTile>
        ))}
        <AddPhotoTiles
          remaining={props.max - files.length}
          onPick={(picked) => setFiles((current) => [...current, ...picked].slice(0, props.max))}
        />
      </ul>
    </>
  );
}

/** Why the camera did not open, in words the organizer can act on. */
function cameraErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError")
    return "No diste permiso para usar la cámara. Actívalo en el candado junto a la dirección de la página y vuelve a intentar.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "No encontramos una cámara en este equipo.";
  if (name === "NotReadableError")
    return "La cámara está en uso por otra aplicación. Ciérrala y vuelve a intentar.";
  return "No pudimos abrir la cámara en este navegador.";
}

/** Live camera preview with a shutter; asks the browser for camera permission when it opens. */
function CameraDialog(props: { onTake: (file: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  // The camera only works on https or localhost; without it there is no mediaDevices at all.
  const [error, setError] = useState<string | null>(() =>
    "mediaDevices" in navigator ? null : "La cámara solo funciona si la página se abre con https.",
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!("mediaDevices" in navigator)) return;
    let stream: MediaStream | null = null;
    let closed = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
      .then((opened) => {
        stream = opened;
        if (closed) return opened.getTracks().forEach((track) => track.stop());
        if (video.current) video.current.srcObject = opened;
      })
      .catch((failure: unknown) => setError(cameraErrorMessage(failure)));
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function take() {
    const frame = video.current;
    if (!frame?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = frame.videoWidth;
    canvas.height = frame.videoHeight;
    canvas.getContext("2d")?.drawImage(frame, 0, 0);
    canvas.toBlob(
      (blob) =>
        blob && props.onTake(new File([blob], `foto-${Date.now()}.jpg`, { type: "image/jpeg" })),
      "image/jpeg",
      CAMERA_PHOTO_QUALITY,
    );
  }

  return (
    <Modal title="Tomar foto" onClose={props.onClose} className="max-w-md">
      {error ? (
        <p className="text-sm text-muted-foreground">{error}</p>
      ) : (
        <div className="relative">
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            onLoadedData={() => setReady(true)}
            className="aspect-[4/3] w-full rounded-xl bg-black object-cover"
          />
          {!ready && (
            <span className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Abriendo la cámara…
            </span>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-11" onClick={props.onClose}>
          Cancelar
        </Button>
        <Button type="button" className="h-11 gap-1.5" onClick={take} disabled={!ready}>
          <Camera aria-hidden />
          Tomar foto
        </Button>
      </div>
    </Modal>
  );
}
