import { z } from "zod";

/** Image looks the organizer picks before sharing any image; the first is the default. */
export const FLYER_STYLES = [
  { id: "electrico", label: "Eléctrico" },
  { id: "balon", label: "Claro" },
  { id: "cancha", label: "Cancha" },
] as const;

export type FlyerStyle = (typeof FLYER_STYLES)[number]["id"];

/** The other shared images (lists, teams, game day) only come in these two looks. */
export const IMAGE_STYLES = FLYER_STYLES.filter((style) => style.id !== "cancha");

export const FLYER_STYLE_IDS = FLYER_STYLES.map((style) => style.id) as [
  FlyerStyle,
  ...FlyerStyle[],
];

const styleSchema = z.enum(FLYER_STYLE_IDS).catch(FLYER_STYLE_IDS[0]);

/** The look an image route was asked for with `?estilo=`, or the default. */
export function requestedFlyerStyle(request: Request): FlyerStyle {
  return styleSchema.parse(new URL(request.url).searchParams.get("estilo"));
}
