"use client";

import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_ZOOM = 2;
const DOUBLE_TAP_MS = 300;
/** Horizontal finger travel that turns to the next or previous photo. */
const SWIPE_PX = 50;

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
const fingerDistance = (touches: React.TouchList) =>
  Math.hypot(touches[0]!.clientX - touches[1]!.clientX, touches[0]!.clientY - touches[1]!.clientY);

export interface ViewerPhoto {
  src: string;
  alt: string;
}

/** A photo that opens full screen on tap, to zoom with two fingers, a double tap or the buttons. */
export function PhotoViewer(props: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full cursor-zoom-in"
        aria-label={`Ver en grande: ${props.alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- stored club image, already sized */}
        <img src={props.src} alt={props.alt} className={props.className} />
      </button>
      {open && <FullScreenPhotos photos={[props]} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Full screen over everything: zoom, and with several photos, arrows or a swipe to change. */
export function FullScreenPhotos(props: {
  photos: ViewerPhoto[];
  startIndex?: number;
  onClose: () => void;
}) {
  const { photos, onClose } = props;
  const [index, setIndex] = useState(props.startIndex ?? 0);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const swipeStartX = useRef<number | null>(null);
  const lastTap = useRef(0);
  const several = photos.length > 1;
  const photo = photos[index]!;

  const show = (next: number) => {
    if (next < 0 || next >= photos.length) return;
    setIndex(next);
    setZoom(MIN_ZOOM);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft") show(index - 1);
      else if (event.key === "ArrowRight") show(index + 1);
      else return;
      // Captured before a Modal underneath hears it, so Escape closes only the photo.
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  useEffect(() => {
    // The page behind must not scroll while the photo is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  function onTouchStart(event: React.TouchEvent) {
    if (event.touches.length === 2) {
      pinch.current = { distance: fingerDistance(event.touches), zoom };
      swipeStartX.current = null;
      return;
    }
    swipeStartX.current = event.touches[0]!.clientX;
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      setZoom((current) => (current > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM));
    }
    lastTap.current = now;
  }

  function onTouchMove(event: React.TouchEvent) {
    if (!pinch.current || event.touches.length !== 2) return;
    setZoom(
      clampZoom((pinch.current.zoom * fingerDistance(event.touches)) / pinch.current.distance),
    );
  }

  function onTouchEnd(event: React.TouchEvent) {
    pinch.current = null;
    const startX = swipeStartX.current;
    swipeStartX.current = null;
    // A zoomed photo pans with the finger instead of changing.
    if (startX === null || zoom > MIN_ZOOM || !several) return;
    const travel = event.changedTouches[0]!.clientX - startX;
    if (travel <= -SWIPE_PX) show(index + 1);
    else if (travel >= SWIPE_PX) show(index - 1);
  }

  const roundButton =
    "flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40";
  const arrowButton = `${roundButton} absolute top-1/2 -translate-y-1/2`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt}
      className="fixed inset-0 z-50 flex flex-col bg-black animate-in fade-in duration-150"
    >
      <div className="flex items-center justify-between p-3">
        <span className="pl-2 text-sm text-white tabular-nums" aria-live="polite">
          {several && `${index + 1} / ${photos.length}`}
        </span>
        <button type="button" onClick={onClose} aria-label="Cerrar" className={roundButton}>
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1">
        {/* Our own pinch zoom; the page itself must not zoom. Scrolling pans the zoomed photo. */}
        <div
          className="flex min-h-0 flex-1 overflow-auto [touch-action:pan-x_pan-y]"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onDoubleClick={() =>
            setZoom((current) => (current > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM))
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- stored club image, already sized */}
          <img
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
            className="m-auto h-auto shrink-0 select-none"
            draggable={false}
          />
        </div>
        {several && index > 0 && (
          <button
            type="button"
            onClick={() => show(index - 1)}
            aria-label="Foto anterior"
            className={`${arrowButton} left-3`}
          >
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        )}
        {several && index < photos.length - 1 && (
          <button
            type="button"
            onClick={() => show(index + 1)}
            aria-label="Foto siguiente"
            className={`${arrowButton} right-3`}
          >
            <ChevronRight className="size-6" aria-hidden />
          </button>
        )}
      </div>
      <div className="flex items-center justify-center gap-4 p-4">
        <button
          type="button"
          onClick={() => setZoom((current) => clampZoom(current - ZOOM_STEP))}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Alejar"
          className={roundButton}
        >
          <Minus className="size-5" aria-hidden />
        </button>
        <span className="w-12 text-center text-sm text-white tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((current) => clampZoom(current + ZOOM_STEP))}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Acercar"
          className={roundButton}
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
