import type { ClubEventKind } from "@/modules/club-events";

export const CLUB_EVENT_KIND_LABELS: Record<ClubEventKind, string> = {
  tournament: "Torneo",
  championship: "Campeonato",
  social: "Actividad social",
  other: "Otro",
};

/** "Otro" shows what the organizer typed instead. */
export function clubEventKindLabel(event: { kind: ClubEventKind; customKind: string | null }) {
  return (event.kind === "other" && event.customKind) || CLUB_EVENT_KIND_LABELS[event.kind];
}
