import { describe, expect, it } from "vitest";
import { InvalidTeamStructureError, TeamStructureCapacityMismatchError } from "./errors";
import { validateEventDetails } from "./event";
import { positionSlots, teamSize, validateTeamStructure } from "./team-structure";

const CLASSIC = { setter: 1, outside_hitter: 2, middle_blocker: 2, opposite: 1 };
const WITH_LIBERO = { ...CLASSIC, libero: 1 };

describe("estructura de equipos", () => {
  it("cuenta los jugadores por equipo", () => {
    expect(teamSize(CLASSIC)).toBe(6);
    expect(teamSize(WITH_LIBERO)).toBe(7);
  });

  it("acepta cupos que forman equipos completos", () => {
    expect(() => validateTeamStructure(CLASSIC, 24)).not.toThrow();
    expect(() => validateTeamStructure(WITH_LIBERO, 28)).not.toThrow();
  });

  it("rechaza cupos que dejan un equipo incompleto", () => {
    expect(() => validateTeamStructure(CLASSIC, 20)).toThrow(TeamStructureCapacityMismatchError);
  });

  it("rechaza equipos de menos de 2, cantidades no enteras o posiciones desconocidas", () => {
    expect(() => validateTeamStructure({ setter: 1 }, 6)).toThrow(InvalidTeamStructureError);
    expect(() => validateTeamStructure({ setter: 1.5, opposite: 1 }, 6)).toThrow(
      InvalidTeamStructureError,
    );
    expect(() => validateTeamStructure({ setter: 7, opposite: 1 }, 8)).toThrow(
      InvalidTeamStructureError,
    );
    expect(() =>
      validateTeamStructure({ setter: 1, any: 2 } as unknown as typeof CLASSIC, 3),
    ).toThrow(InvalidTeamStructureError);
  });

  it("multiplica cada posición por el número de equipos y omite las vacías", () => {
    expect(positionSlots({ ...CLASSIC, libero: 0 }, 24)).toEqual({
      setter: 4,
      outside_hitter: 8,
      middle_blocker: 8,
      opposite: 4,
    });
  });

  it("ordena las posiciones como en la cancha, sin importar cómo vino guardada", () => {
    const stored = { opposite: 1, middle_blocker: 2, setter: 1, outside_hitter: 2 };
    expect(Object.keys(positionSlots(stored, 6))).toEqual([
      "setter",
      "outside_hitter",
      "middle_blocker",
      "opposite",
    ]);
  });

  it("la convocatoria valida su estructura con sus cupos", () => {
    const details = {
      communityId: "c",
      title: "Martes",
      startsAt: new Date("2026-12-01T01:00:00Z"),
      venueName: "Coliseo",
      mapsUrl: null,
      priceCents: 1500,
      capacity: 20,
      category: "mixed" as const,
      rules: null,
    };
    const now = new Date("2026-11-28T12:00:00Z");
    expect(() => validateEventDetails({ ...details, teamStructure: CLASSIC }, now)).toThrow(
      TeamStructureCapacityMismatchError,
    );
    expect(() => validateEventDetails({ ...details, teamStructure: null }, now)).not.toThrow();
  });
});
