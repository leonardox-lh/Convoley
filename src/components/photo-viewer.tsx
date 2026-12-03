"use client";

import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_ZOOM = 2;
const DOUBLE_TAP_MS = 300;

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
const fingerDistance = (touches: React.TouchList) =>
  Math.hypot(touches[0]!.clientX - touches[1]!.clientX, touches[0]!.clientY - touches[1]!.clientY);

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
      {open && <FullScreenPhoto {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function FullScreenPhoto(props: { src: string; alt: string; onClose: () => void }) {
  const { onClose } = props;
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    // The page behind must not scroll while the photo is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  function onTouchStart(event: React.TouchEvent) {
    if (event.touches.length === 2) {
      pinch.current = { distance: fingerDistance(event.touches), zoom };
      return;
    }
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

  const roundButton =
    "flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={props.alt}
      className="fixed inset-0 z-50 flex flex-col bg-black animate-in fade-in duration-150"
    >
      <div className="flex justify-end p-3">
        <button type="button" onClick={onClose} aria-label="Cerrar" className={roundButton}>
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {/* Our own pinch zoom; the page itself must not zoom. Scrolling pans the zoomed photo. */}
      <div
        className="flex min-h-0 flex-1 overflow-auto [touch-action:pan-x_pan-y]"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => (pinch.current = null)}
        onDoubleClick={() =>
          setZoom((current) => (current > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM))
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- stored club image, already sized */}
        <img
          src={props.src}
          alt={props.alt}
          style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
          className="m-auto h-auto shrink-0 select-none"
          draggable={false}
        />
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
        <span className="w-12 text-center text-sm text-white tabular-nums" aria-live="polite">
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
