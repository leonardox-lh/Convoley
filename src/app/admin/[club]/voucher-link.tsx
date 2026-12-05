"use client";

import { ReceiptText } from "lucide-react";
import { useState } from "react";
import { FullScreenPhotos } from "@/components/photo-viewer";

/** Icon that reopens an already approved voucher full screen, to zoom or close like other photos. */
export function VoucherLink(props: {
  /** Signed, short-lived path to the private image. */
  imageUrl: string;
  playerName: string;
}) {
  const [open, setOpen] = useState(false);
  const alt = `Voucher de ${props.playerName}`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ver voucher de ${props.playerName}`}
        title="Ver voucher"
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10"
      >
        <ReceiptText className="size-5" aria-hidden />
      </button>
      {open && (
        <FullScreenPhotos photos={[{ src: props.imageUrl, alt }]} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
