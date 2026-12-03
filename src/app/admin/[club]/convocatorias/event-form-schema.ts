import { z } from "zod";
import { limaDateTimeToUtc } from "@/lib/lima-time";
import { solesToCents } from "@/lib/money";
import {
  EVENT_CATEGORIES,
  MAX_PLAN_CREDIT_COST,
  CapacityBelowConfirmedError,
  ClubNotFoundError,
  CommunityNotInClubError,
  EventAlreadyCancelledError,
  EventEndsBeforeStartError,
  EventInPastError,
  EventNotEditableError,
  EventNotFoundError,
  InvalidCapacityError,
  InvalidMapsUrlError,
  InvalidPlanCreditCostError,
  InvalidPriceError,
  InvalidRecurrenceError,
  InvalidTeamStructureError,
  MonthlyEventLimitReachedError,
  MAX_PUBLISH_DAYS_BEFORE,
  RecurringEventNotFoundError,
  TEAM_POSITIONS,
  TeamStructureCapacityMismatchError,
  type TeamStructure,
} from "@/modules/events";

const TITLE_MAX_LENGTH = 80;
const VENUE_MAX_LENGTH = 120;
const URL_MAX_LENGTH = 500;
const RULES_MAX_LENGTH = 500;
// Far above any real court; keeps the value inside a Postgres Int.
const MAX_CAPACITY = 1000;
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;
const PLAN_CREDIT_COST_MESSAGE = `Las fechas del plan van de 1 a ${MAX_PLAN_CREDIT_COST}.`;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

// One "structure_<position>" number per position, read only when the switch is on.
const MAX_PER_POSITION = 6;
const structureCount = z.coerce
  .number()
  .int("Escribe cuántos jugadores van en cada posición.")
  .min(0)
  .max(MAX_PER_POSITION, `Hasta ${MAX_PER_POSITION} jugadores por posición.`)
  .default(0);
const structureFields = Object.fromEntries(
  TEAM_POSITIONS.map((position) => [`structure_${position}`, structureCount]),
) as Record<`structure_${(typeof TEAM_POSITIONS)[number]}`, typeof structureCount>;

const eventFieldsObject = z.object({
  clubSlug: z.string().min(1),
  communityId: z.string().min(1, "Elige el nivel."),
  title: z.string().trim().min(1, "Ponle un nombre a la convocatoria.").max(TITLE_MAX_LENGTH),
  date: z.iso.date("Elige la fecha."),
  time: z.string().regex(TIME_FORMAT, "Elige la hora de inicio."),
  endTime: z.string().regex(TIME_FORMAT, "Elige la hora de fin."),
  venueName: z.string().trim().min(1, "Indica el lugar.").max(VENUE_MAX_LENGTH),
  mapsUrl: optionalText(URL_MAX_LENGTH),
  price: z.string().transform((value, ctx) => {
    const cents = solesToCents(value);
    if (cents === null) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe el precio en soles, por ejemplo 15 o 12.50.",
      });
      return z.NEVER;
    }
    return cents;
  }),
  capacity: z.coerce
    .number("Escribe cuántos cupos hay.")
    .max(MAX_CAPACITY, `Puedes abrir hasta ${MAX_CAPACITY} cupos.`),
  category: z.enum(EVENT_CATEGORIES, "Elige la categoría."),
  showRoster: z
    .literal("on")
    .optional()
    .transform((value) => value === "on"),
  planCreditCost: z.coerce
    .number()
    .int(PLAN_CREDIT_COST_MESSAGE)
    .min(1, PLAN_CREDIT_COST_MESSAGE)
    .max(MAX_PLAN_CREDIT_COST, PLAN_CREDIT_COST_MESSAGE)
    .default(1),
  rules: optionalText(RULES_MAX_LENGTH),
  enforcePositions: z.literal("on").optional(),
  ...structureFields,
});

type StructureInput = Pick<
  z.infer<typeof eventFieldsObject>,
  keyof typeof structureFields | "enforcePositions"
>;

/** Swaps the switch and counts for the line-up the organizer asks for (null = any position). */
function withTeamStructure<T extends StructureInput>(fields: T) {
  const rest: Record<string, unknown> = { ...fields };
  const teamStructure: TeamStructure = {};
  for (const position of TEAM_POSITIONS) {
    const count = fields[`structure_${position}`];
    delete rest[`structure_${position}`];
    if (count > 0) teamStructure[position] = count;
  }
  delete rest.enforcePositions;
  return {
    ...(rest as Omit<T, keyof StructureInput>),
    teamStructure: fields.enforcePositions === "on" ? teamStructure : null,
  };
}

/** The event fields shared by the create and edit forms, already turned into domain values. */
export const eventDetailsSchema = eventFieldsObject.transform(
  ({ date, time, endTime, price, ...fields }) => ({
    ...withTeamStructure(fields),
    startsAt: limaDateTimeToUtc(date, time),
    endsAt: limaDateTimeToUtc(date, endTime),
    priceCents: price,
  }),
);

const MINUTES_PER_HOUR = 60;
const minuteOfDay = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
};

/** HU-28: the same fields with a weekday instead of a date. */
export const recurringEventSchema = eventFieldsObject
  .omit({ date: true })
  .extend({
    weekday: z.coerce.number().int().min(0).max(6, "Elige el día."),
    publishDaysBefore: z.coerce
      .number("Indica cuántos días antes se publica.")
      .int("Indica cuántos días antes se publica.")
      .min(0, `Publica entre 0 y ${MAX_PUBLISH_DAYS_BEFORE} días antes.`)
      .max(MAX_PUBLISH_DAYS_BEFORE, `Publica entre 0 y ${MAX_PUBLISH_DAYS_BEFORE} días antes.`),
  })
  .transform(({ time, endTime, price, ...fields }) => ({
    ...withTeamStructure(fields),
    startMinute: minuteOfDay(time),
    endMinute: minuteOfDay(endTime),
    priceCents: price,
  }));

const DOMAIN_ERROR_MESSAGES: [new (...args: never[]) => Error, string][] = [
  [EventInPastError, "La fecha y hora deben ser futuras."],
  [EventEndsBeforeStartError, "La hora de fin debe ser después de la hora de inicio."],
  [InvalidCapacityError, "Los cupos deben ser un número entero mayor que 0."],
  [CapacityBelowConfirmedError, "No puedes dejar menos cupos que jugadores inscritos."],
  [InvalidPriceError, "El precio no puede ser negativo."],
  [InvalidPlanCreditCostError, PLAN_CREDIT_COST_MESSAGE],
  [InvalidMapsUrlError, "Pega un link de Google Maps (por ejemplo, https://maps.app.goo.gl/...)."],
  [CommunityNotInClubError, "Elige un nivel de tu club."],
  [ClubNotFoundError, "No encontramos el club."],
  [EventNotFoundError, "No encontramos la convocatoria."],
  [EventNotEditableError, "Esta convocatoria ya no se puede editar."],
  [EventAlreadyCancelledError, "Esta convocatoria ya está cancelada."],
  [InvalidRecurrenceError, "Revisa el día, la hora y los días de anticipación."],
  [RecurringEventNotFoundError, "No encontramos esa convocatoria recurrente."],
  [
    MonthlyEventLimitReachedError,
    "Ya creaste las convocatorias de este mes del plan Gratis. Pásate a Pro para crear sin límite.",
  ],
  [InvalidTeamStructureError, "Cada equipo necesita al menos 2 jugadores en sus posiciones."],
  [
    TeamStructureCapacityMismatchError,
    "Los cupos deben alcanzar para equipos completos: usa un múltiplo de los jugadores por equipo.",
  ],
];

/** The message to show for a business rule error, or null if the error is unexpected. */
export function domainErrorMessage(error: unknown): string | null {
  return DOMAIN_ERROR_MESSAGES.find(([type]) => error instanceof type)?.[1] ?? null;
}

export const NOT_ALLOWED_MESSAGE = "No tienes permiso para administrar este club.";
