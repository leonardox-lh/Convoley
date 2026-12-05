"use client";

import { Share2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { FormMessage } from "@/components/form";
import { Ball } from "@/components/logo";
import { Modal } from "@/components/modal";
import { FullScreenPhotos } from "@/components/photo-viewer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { shareImage, usePreviewImage } from "./share-image";

export interface ImageStyleOption {
  id: string;
  label: string;
}

interface ShareImageProps {
  id: string;
  title: string;
  imagePath: string;
  fileName: string;
  /** Sent with the image, e.g. a link: chats show it as the caption. */
  text?: string;
  /** Looks to pick from, sent as `?estilo=`; the first is the default. */
  styles?: readonly ImageStyleOption[];
}

const PREVIEW_CLASS = "max-h-[50vh] w-full rounded-xl bg-muted";

/** Two share cards per row, so every image the organizer can send sits together. */
export function ShareImageGrid(props: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{props.children}</div>;
}

/** One button named after the image, with the share icon, that opens the preview before sharing. */
export function ShareImageSection(props: ShareImageProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <Button
        id={props.id}
        type="button"
        variant="outline"
        className="h-full min-h-11 w-full gap-1.5 border-primary px-2 py-2 leading-tight whitespace-normal text-primary hover:bg-primary/10 hover:text-primary"
        onClick={() => setOpen(true)}
      >
        <Share2 aria-hidden />
        {props.title}
      </Button>
      {open && <ShareImageModal {...props} onClose={() => setOpen(false)} />}
    </div>
  );
}

function withStyle(path: string, style: string) {
  return `${path}${path.includes("?") ? "&" : "?"}estilo=${style}`;
}

/** Builds the image, lets the organizer change its look and zoom in, then shares that same file. */
function ShareImageModal(props: ShareImageProps & { onClose: () => void }) {
  const [style, setStyle] = useState(props.styles?.[0]?.id);
  const url = style ? withStyle(props.imagePath, style) : props.imagePath;
  const { image, failed } = usePreviewImage(url, props.fileName);
  const [zoomed, setZoomed] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);

  async function share() {
    if (!image) return;
    setShareFailed(false);
    const outcome = await shareImage(image.file, props.text);
    if (outcome === "shared") props.onClose();
    if (outcome === "failed") setShareFailed(true);
  }

  return (
    <Modal title={props.title} onClose={props.onClose} className="max-w-sm">
      {image ? (
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="cursor-zoom-in"
          aria-label={`Ver en grande: ${props.title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a blob of the generated image */}
          <img src={image.objectUrl} alt="" className={cn(PREVIEW_CLASS, "object-contain")} />
        </button>
      ) : (
        <div
          role="status"
          className={cn(
            PREVIEW_CLASS,
            "flex aspect-[4/5] flex-col items-center justify-center gap-2 text-sm text-muted-foreground",
          )}
        >
          {failed ? (
            <FormMessage tone="error">
              No pudimos generar la imagen. Inténtalo otra vez.
            </FormMessage>
          ) : (
            <>
              <Ball className="size-8 animate-spin [animation-duration:1.2s] motion-reduce:animate-none" />
              Generando…
            </>
          )}
        </div>
      )}

      {props.styles && props.styles.length > 1 && (
        <div
          role="group"
          aria-label="Estilo"
          className="grid gap-1.5"
          // One column per look, so two or three fill the row alike.
          style={{ gridTemplateColumns: `repeat(${props.styles.length}, minmax(0, 1fr))` }}
        >
          {props.styles.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === style}
              onClick={() => setStyle(option.id)}
              className={cn(
                "h-9 rounded-full border px-1 text-[13px] font-medium",
                option.id === style
                  ? "border-primary bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <Button type="button" className="h-11 w-full gap-1.5" disabled={!image} onClick={share}>
        <Share2 aria-hidden />
        Compartir
      </Button>
      {shareFailed && (
        <FormMessage tone="error">No pudimos compartir la imagen. Inténtalo otra vez.</FormMessage>
      )}

      {zoomed && image && (
        <FullScreenPhotos
          photos={[{ src: image.objectUrl, alt: props.title }]}
          onClose={() => setZoomed(false)}
        />
      )}
    </Modal>
  );
}
