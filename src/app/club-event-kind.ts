import type { ClubEventKind } from "@/modules/club-events";

export const CLUB_EVENT_KIND_LABELS: Record<ClubEventKind, string> = {
  tournament: "Torneo",
  championship: "Campeonato",
  social: "Actividad social",
  other: "Otro",
};
