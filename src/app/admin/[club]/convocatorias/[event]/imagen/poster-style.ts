import type { FlyerStyle } from "../flyer/flyer-styles";

/** Shared look of the flyer (HU-37) and the list image: night background lit by the club color. */
export const NIGHT = "#050b24";
export const NAVY = "#0a1a4a";
export const SOFT_BLUE = "#a5c0ff";
export const PAPER = "#f4f6fb";
export const MUTED_INK = "#52607f";

export function posterBackground(primary: string) {
  return {
    backgroundColor: NIGHT,
    backgroundImage: `radial-gradient(circle at 85% 18%, ${primary} 0%, rgba(5,11,36,0) 52%), linear-gradient(165deg, ${NAVY} 0%, ${NIGHT} 70%)`,
  };
}

/** The court look's background: the club color fading into the night. */
export function courtBackground(primary: string) {
  return {
    backgroundColor: NIGHT,
    backgroundImage: `linear-gradient(170deg, ${primary} 0%, ${NAVY} 75%, ${NIGHT} 100%)`,
  };
}

/**
 * The images' bold text: Geist Bold, loaded by every image route (image-fonts.ts). `glow` adds a
 * drop shadow.
 */
export function heavy(color: string, glow?: string) {
  return { color, fontWeight: 700, ...(glow ? { textShadow: glow } : {}) } as const;
}

/** Colors an image draws with in one of the looks (Eléctrico, Claro, Cancha). */
export interface PosterLook {
  style: FlyerStyle;
  background: { backgroundColor: string; backgroundImage?: string };
  /** Main text. */
  ink: string;
  /** Dates, labels and other secondary text. */
  softInk: string;
  /** Highlighted text, like the title's last word: yellow can't be read on paper, so blue there. */
  accent: string;
  /** Rows and cards over the background, their border, and dimmed text such as open seats. */
  card: string;
  cardBorder: string;
  faint: string;
  /** Text shadows only help on dark backgrounds. */
  glow: boolean;
  /** Ring around the club logo. */
  logoRing: string;
  /** The price chip. */
  chip: { background: string; color: string };
  wordmark: "dark" | "light";
}

const DARK_INKS = {
  ink: "white",
  softInk: SOFT_BLUE,
  card: "rgba(255,255,255,0.08)",
  cardBorder: "rgba(255,255,255,0.12)",
  faint: "rgba(255,255,255,0.45)",
  glow: true,
  logoRing: "white",
  chip: { background: "white", color: NIGHT },
  wordmark: "dark",
} as const;

export function posterLook(style: FlyerStyle, primary: string, secondary: string): PosterLook {
  if (style === "balon") {
    return {
      style,
      background: { backgroundColor: PAPER },
      ink: NIGHT,
      softInk: MUTED_INK,
      accent: primary,
      // Near-opaque white, so the backdrop ball never shows through the text.
      card: "rgba(255,255,255,0.9)",
      cardBorder: "rgba(10,26,74,0.12)",
      faint: "rgba(10,26,74,0.4)",
      glow: false,
      logoRing: primary,
      chip: { background: NIGHT, color: "white" },
      wordmark: "light",
    };
  }
  const background = style === "cancha" ? courtBackground(primary) : posterBackground(primary);
  return { style, background, accent: secondary, ...DARK_INKS };
}

/** A text shadow, only in looks with a dark background. */
export function glowIn(look: PosterLook, shadow: string) {
  return look.glow ? shadow : undefined;
}
