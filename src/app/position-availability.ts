import { positionSlots, type TeamStructure } from "@/modules/events";
import { countConfirmedByPosition, positionAvailability } from "@/modules/registrations";

/** Free spots per position of the event's line-up; null when any position goes. */
export async function loadPositionAvailability(event: {
  id: string;
  capacity: number;
  teamStructure?: TeamStructure | null;
}) {
  if (!event.teamStructure) return null;
  const slots = positionSlots(event.teamStructure, event.capacity);
  return positionAvailability(slots, await countConfirmedByPosition(event.id));
}
