import { describe, expect, it } from "vitest";
import { PositionFullError, PositionRequiredError } from "./errors";
import { assertPositionAllowed, pickPromotions, positionAvailability } from "./positions";

const SLOTS = { setter: 2, outside_hitter: 4 };

describe("cupos por posición", () => {
  it("dice cuántos cupos quedan en cada posición, sin bajar de cero", () => {
    expect(positionAvailability(SLOTS, { setter: 3, outside_hitter: 1 })).toEqual([
      { position: "setter", slots: 2, free: 0 },
      { position: "outside_hitter", slots: 4, free: 3 },
    ]);
  });

  it("deja inscribirse en una posición con cupo libre", () => {
    expect(() =>
      assertPositionAllowed({
        eventId: "e",
        slots: SLOTS,
        taken: { setter: 1 },
        position: "setter",
        takesSeat: true,
      }),
    ).not.toThrow();
  });

  it("no deja inscribirse en una posición ya copada", () => {
    expect(() =>
      assertPositionAllowed({
        eventId: "e",
        slots: SLOTS,
        taken: { setter: 2 },
        position: "setter",
        takesSeat: true,
      }),
    ).toThrow(PositionFullError);
  });

  it("pide una posición de la estructura: ni vacía, ni Cualquiera, ni otra", () => {
    for (const position of [null, "any", "libero"] as const) {
      expect(() =>
        assertPositionAllowed({ eventId: "e", slots: SLOTS, taken: {}, position, takesSeat: true }),
      ).toThrow(PositionRequiredError);
    }
  });

  it("en la lista de espera basta una posición de la estructura, aunque esté copada", () => {
    expect(() =>
      assertPositionAllowed({
        eventId: "e",
        slots: SLOTS,
        taken: { setter: 2 },
        position: "setter",
        takesSeat: false,
      }),
    ).not.toThrow();
  });
});

describe("quién sale de la lista de espera", () => {
  const waiting = [
    { id: "punta-1", position: "outside_hitter" as const },
    { id: "armador-1", position: "setter" as const },
    { id: "armador-2", position: "setter" as const },
  ];

  it("sin estructura, los primeros en llegar", () => {
    expect(pickPromotions({ waiting, seats: 2, slots: null, taken: {} })).toEqual([
      "punta-1",
      "armador-1",
    ]);
  });

  it("con estructura, el primero que espera la posición que se liberó", () => {
    const taken = { setter: 1, outside_hitter: 4 };
    expect(pickPromotions({ waiting, seats: 1, slots: SLOTS, taken })).toEqual(["armador-1"]);
  });

  it("no promueve a nadie si su posición sigue copada", () => {
    const taken = { setter: 2, outside_hitter: 4 };
    expect(pickPromotions({ waiting, seats: 1, slots: SLOTS, taken })).toEqual([]);
  });
});
