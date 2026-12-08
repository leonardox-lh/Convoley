import { describe, expect, it } from "vitest";
import { cancellationResult } from "./cancellation";

const STARTS_AT = new Date("2026-12-05T00:00:00Z");
const BEFORE_START = new Date("2026-12-04T23:00:00Z");
const paid = (input: { paidWithoutMoney: boolean; deadlineHours: number | null; now?: Date }) =>
  cancellationResult({
    status: "paid",
    hasAccount: true,
    startsAt: STARTS_AT,
    now: input.now ?? BEFORE_START,
    paidWithoutMoney: input.paidWithoutMoney,
    deadlineHours: input.deadlineHours,
  });

describe("HU-30: qué conserva el jugador al cancelar", () => {
  it("sin política, la fecha del plan vuelve si cancela antes de que empiece", () => {
    expect(paid({ paidWithoutMoney: true, deadlineHours: null })).toBe("returned");
  });

  it("sin política, lo pagado con dinero se pierde", () => {
    expect(paid({ paidWithoutMoney: false, deadlineHours: null })).toBe("forfeited");
  });

  it("con política, después del límite la fecha del plan se pierde", () => {
    expect(paid({ paidWithoutMoney: true, deadlineHours: 24 })).toBe("forfeited");
  });

  it("con política, antes del límite vuelve el plan y el dinero pasa a saldo", () => {
    const early = new Date("2026-12-03T00:00:00Z");
    expect(paid({ paidWithoutMoney: true, deadlineHours: 24, now: early })).toBe("returned");
    expect(paid({ paidWithoutMoney: false, deadlineHours: 24, now: early })).toBe("balance");
  });
});
