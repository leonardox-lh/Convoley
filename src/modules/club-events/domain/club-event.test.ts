import { describe, expect, test } from "vitest";
import { validateClubEvent, type ClubEventInput } from "./club-event";
import {
  ClubEventEndsBeforeStartError,
  ClubEventInPastError,
  InvalidClubEventError,
} from "./errors";

const NOW = new Date("2026-12-01T15:00:00Z");

const event = (overrides: Partial<ClubEventInput> = {}): ClubEventInput => ({
  title: "  Torneo de Navidad ",
  kind: "tournament",
  customKind: null,
  startsAt: new Date("2026-12-20T14:00:00Z"),
  endsAt: new Date("2026-12-20T22:00:00Z"),
  venueName: " Coliseo Manuel Bonilla ",
  mapsUrl: null,
  contactPhone: null,
  description: "  ",
  ...overrides,
});

const reasonOf = (input: ClubEventInput) => {
  try {
    validateClubEvent(input, NOW);
    return null;
  } catch (error) {
    return error instanceof InvalidClubEventError ? error.reason : error;
  }
};

describe("eventos del club: reglas", () => {
  test("acepta un evento válido y limpia los textos", () => {
    expect(validateClubEvent(event(), NOW)).toMatchObject({
      title: "Torneo de Navidad",
      venueName: "Coliseo Manuel Bonilla",
      description: null,
    });
  });

  test("pide un título de hasta 80 letras", () => {
    expect(reasonOf(event({ title: " " }))).toBe("title");
    expect(reasonOf(event({ title: "a".repeat(81) }))).toBe("title");
  });

  test("pide un tipo conocido", () => {
    expect(reasonOf(event({ kind: "party" as ClubEventInput["kind"] }))).toBe("kind");
  });

  test("el tipo Otro pide escribir cuál, y los demás tipos no lo guardan", () => {
    expect(reasonOf(event({ kind: "other", customKind: "  " }))).toBe("custom_kind");
    expect(reasonOf(event({ kind: "other", customKind: "a".repeat(41) }))).toBe("custom_kind");
    expect(
      validateClubEvent(event({ kind: "other", customKind: " Parrillada " }), NOW).customKind,
    ).toBe("Parrillada");
    expect(validateClubEvent(event({ customKind: "Parrillada" }), NOW).customKind).toBeNull();
  });

  test("el lugar es opcional, y sin lugar no se guarda el link del mapa", () => {
    expect(
      validateClubEvent(event({ venueName: " ", mapsUrl: "https://maps.app.goo.gl/x" }), NOW),
    ).toMatchObject({ venueName: null, mapsUrl: null });
    expect(reasonOf(event({ venueName: "a".repeat(121) }))).toBe("venue");
  });

  test("guarda el link de Google Maps del lugar", () => {
    const url = "https://maps.app.goo.gl/abc";
    expect(validateClubEvent(event({ mapsUrl: url }), NOW).mapsUrl).toBe(url);
    expect(reasonOf(event({ mapsUrl: "h".repeat(501) }))).toBe("maps_url");
  });

  test("limita la descripción a 1000 letras", () => {
    expect(reasonOf(event({ description: "a".repeat(1001) }))).toBe("description");
  });

  test("el fin va después del inicio", () => {
    const startsAt = event().startsAt;
    expect(() => validateClubEvent(event({ endsAt: startsAt }), NOW)).toThrow(
      ClubEventEndsBeforeStartError,
    );
  });

  test("no empieza en el pasado, salvo que no se pida revisarlo", () => {
    const past = event({
      startsAt: new Date("2026-11-30T14:00:00Z"),
      endsAt: new Date("2026-11-30T16:00:00Z"),
    });
    expect(() => validateClubEvent(past, NOW)).toThrow(ClubEventInPastError);
    expect(validateClubEvent(past, null).title).toBe("Torneo de Navidad");
  });
});
