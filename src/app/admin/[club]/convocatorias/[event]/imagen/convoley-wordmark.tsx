import { readFileSync } from "node:fs";
import { join } from "node:path";

// Drawn once by scripts/brand-wordmark.tsx: the same crisp logo is pasted in every image.
const WORDMARK_FILES = {
  dark: "convoley-wordmark.png",
  light: "convoley-wordmark-light.png",
} as const;
const WORDMARK_RATIO = 1740 / 351;

type Background = keyof typeof WORDMARK_FILES;

const wordmarkSrc: Partial<Record<Background, string>> = {};

function readWordmark(background: Background) {
  const file = join(process.cwd(), "assets", "brand", WORDMARK_FILES[background]);
  return `data:image/png;base64,${readFileSync(file).toString("base64")}`;
}

/**
 * The Convoley wordmark for images drawn by Satori, `height` px tall (the whole logo). On a dark
 * background it's white and gold; on a light one, ink and blue as on the site.
 */
export function ConvoleyWordmark({
  height,
  background = "dark",
}: {
  height: number;
  background?: Background;
}) {
  wordmarkSrc[background] ??= readWordmark(background);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
    <img
      src={wordmarkSrc[background]}
      alt=""
      width={Math.round(height * WORDMARK_RATIO)}
      height={height}
    />
  );
}
