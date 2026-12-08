import type { RegistrationStatus } from "@/modules/registrations";

export interface PlanHistoryEntry {
  registrationId: string;
  eventId: string;
  title: string;
  startsAt: Date;
  endsAt: Date | null;
  status: RegistrationStatus;
  /** Plan dates this sign-up used; null when it wasn't paid with this plan. */
  planCredits: number | null;
  attended: boolean;
}

/**
 * HU-51: the events this plan paid, newest first, with the dates each one used and whether the
 * player showed up.
 */
export function buildPlanHistory(input: {
  clubId: string;
  registrations: {
    id: string;
    eventId: string;
    status: RegistrationStatus;
    checkedInAt: Date | null;
  }[];
  events: { id: string; clubId: string; title: string; startsAt: Date; endsAt: Date | null }[];
  uses: { registrationId: string; credits: number }[];
}): PlanHistoryEntry[] {
  const events = new Map(
    input.events.filter((event) => event.clubId === input.clubId).map((event) => [event.id, event]),
  );
  const credits = new Map(input.uses.map((use) => [use.registrationId, use.credits]));
  return input.registrations
    .flatMap((registration) => {
      const event = events.get(registration.eventId);
      if (!event || !credits.has(registration.id)) return [];
      return [
        {
          registrationId: registration.id,
          eventId: event.id,
          title: event.title,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          status: registration.status,
          planCredits: credits.get(registration.id) ?? null,
          attended: registration.checkedInAt !== null,
        },
      ];
    })
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
}
