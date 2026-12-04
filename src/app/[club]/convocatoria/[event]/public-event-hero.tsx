import { clubLogoPath, getClubProfile } from "@/modules/clubs";
import { isClubPro } from "@/modules/billing";
import { findVenuePhoto } from "@/modules/events";
import { listEventTeams, MIN_TEAMS_TO_PLAY } from "@/modules/registrations";
import { EventHero } from "../../../event-hero";
import { EventSteps } from "../../../event-steps";
import { SpotsBadge } from "../../../spots-badge";
import { type loadEventPreview, seatsText } from "./event-preview";

type EventPreview = NonNullable<Awaited<ReturnType<typeof loadEventPreview>>>;

/** The event's colored header, the same on its three steps. */
export async function PublicEventHero(props: {
  club: string;
  event: EventPreview;
  action?: React.ReactNode;
}) {
  const { club, event } = props;
  const [clubProfile, venuePhotoUrl] = await Promise.all([
    getClubProfile(club),
    // Court photos are Pro: a club back on the free plan stops showing them.
    isClubPro(event.clubId).then((pro) =>
      pro ? findVenuePhoto({ clubId: event.clubId, venueName: event.venueName }) : null,
    ),
  ]);
  const seatsAreOpen = event.status === "published" || event.status === "full";
  return (
    <EventHero
      clubHref={`/${club}`}
      clubSuffix="Convocatoria"
      action={props.action}
      event={{
        ...event,
        venuePhotoUrl,
        logoSrc: clubProfile?.logoKey ? clubLogoPath(clubProfile.logoKey) : null,
        primaryColor: clubProfile?.primaryColor ?? null,
        secondaryColor: clubProfile?.secondaryColor ?? null,
        taken: event.capacity - event.freeSeats,
      }}
      showSeatsBar={seatsAreOpen}
      seats={
        seatsAreOpen ? (
          <SpotsBadge free={event.freeSeats} capacity={event.capacity} className="mt-1.5" />
        ) : (
          <span className="mt-1 text-sm font-medium">{seatsText(event)}</span>
        )
      }
    />
  );
}

/** Convocatoria · Equipos · Partidos for players: the organizer's same steps, only to look. */
export async function PublicEventSteps(props: { club: string; clubId: string; eventId: string }) {
  const { club, eventId } = props;
  // HU-50: teams and matches are Pro; a free club's event is only its list.
  if (!(await isClubPro(props.clubId))) return null;
  const { teams } = await listEventTeams(eventId);
  return (
    <EventSteps
      basePath={`/${club}/convocatoria/${eventId}`}
      teamsReady={teams.length >= MIN_TEAMS_TO_PLAY}
      lockedHint="El organizador aún no arma los equipos."
      className="px-0 pt-0"
    />
  );
}
