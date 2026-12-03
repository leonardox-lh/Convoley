"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Christmas promo: a wrapped, wobbling gift that opens on tap to reveal the Pro trial. */
export function ChristmasGift({ trialDays }: { trialDays: number }) {
  const [opened, setOpened] = useState(false);
  // The router keeps visited pages alive while hidden; wrap the gift again when leaving.
  useEffect(() => () => setOpened(false), []);
  const content = (
    <>
      <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md">
        <GiftBox opened={opened} className={cn("size-11", !opened && "gift-wiggle")} />
      </span>
      <span className={cn("flex min-w-0 flex-1 flex-col text-left text-sm", !opened && "pr-8")}>
        <span className="text-xs font-bold tracking-wide text-red-700 uppercase">
          Regalo de Navidad
        </span>
        {opened ? (
          <span key="open" className="gift-reveal">
            Solicita tu plan <strong>Pro gratis por {trialDays} días</strong>.
            <span className="block text-xs text-red-800/80">
              Válido por todo el mes de diciembre.
            </span>
          </span>
        ) : (
          <span className="font-medium">Tócalo para abrirlo</span>
        )}
      </span>
      {opened && <Confetti />}
      {/* The wrapping ribbon: slips off once the gift is open. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 right-6 w-3 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-300 shadow-sm",
          opened && "gift-ribbon-off",
        )}
      />
    </>
  );
  const className =
    "relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-red-300 bg-gradient-to-r from-red-600 via-red-200 to-red-50 p-3 text-red-950 shadow-sm";
  if (opened) {
    return (
      <aside aria-live="polite" className={className}>
        {content}
      </aside>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setOpened(true)}
      className={cn(className, "cursor-pointer transition-transform active:scale-[0.98]")}
    >
      {content}
    </button>
  );
}

// A fixed burst (no randomness), so every opening looks the same and nothing shifts on render.
const CONFETTI = [
  { dx: 40, dy: -34, rot: 220, color: "#facc15", delay: 0 },
  { dx: 70, dy: -10, rot: -160, color: "#fde047", delay: 40 },
  { dx: 95, dy: -28, rot: 300, color: "#eab308", delay: 80 },
  { dx: 120, dy: 4, rot: -240, color: "#facc15", delay: 20 },
  { dx: 150, dy: -22, rot: 180, color: "#fde047", delay: 100 },
  { dx: 180, dy: -6, rot: -300, color: "#eab308", delay: 60 },
  { dx: 30, dy: 24, rot: 260, color: "#fde047", delay: 120 },
  { dx: 60, dy: 30, rot: -200, color: "#facc15", delay: 30 },
  { dx: 110, dy: 26, rot: 140, color: "#eab308", delay: 90 },
  { dx: 160, dy: 22, rot: -180, color: "#facc15", delay: 50 },
  { dx: 210, dy: -18, rot: 240, color: "#fde047", delay: 140 },
  { dx: 230, dy: 16, rot: -260, color: "#facc15", delay: 110 },
];

function Confetti() {
  return (
    <span aria-hidden className="pointer-events-none absolute top-1/2 left-10">
      {CONFETTI.map((piece, index) => (
        <span
          key={index}
          className="gift-confetti absolute h-2.5 w-1.5 rounded-[1px]"
          style={
            {
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}ms`,
              "--dx": `${piece.dx}px`,
              "--dy": `${piece.dy}px`,
              "--rot": `${piece.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

/** Drawn inline so there's no image file to host; the lid flies off when `opened`. */
function GiftBox({ opened, className }: { opened: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("overflow-visible", className)}>
      <g className={cn(opened && "gift-pop")}>
        <rect x="10" y="28" width="44" height="30" rx="3" fill="#dc2626" />
        <rect x="10" y="28" width="44" height="6" fill="#b91c1c" />
        <rect x="28" y="28" width="8" height="30" fill="#facc15" />
      </g>
      {opened && (
        <g fill="#facc15">
          <circle className="gift-sparkle" cx="22" cy="22" r="2.5" />
          <circle className="gift-sparkle [animation-delay:80ms]" cx="32" cy="16" r="3" />
          <circle className="gift-sparkle [animation-delay:160ms]" cx="42" cy="22" r="2.5" />
        </g>
      )}
      <g className={cn(opened && "gift-lid-open")}>
        <rect x="6" y="20" width="52" height="10" rx="2.5" fill="#ef4444" />
        <rect x="28" y="20" width="8" height="10" fill="#facc15" />
        <path
          d="M32 20c-4-9-15-12-16-5-.8 5 8 6 16 5Z"
          fill="#facc15"
          stroke="#eab308"
          strokeWidth="1.2"
        />
        <path
          d="M32 20c4-9 15-12 16-5 .8 5-8 6-16 5Z"
          fill="#facc15"
          stroke="#eab308"
          strokeWidth="1.2"
        />
        <circle cx="32" cy="20" r="3.5" fill="#eab308" />
      </g>
    </svg>
  );
}
