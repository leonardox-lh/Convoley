import { describe, expect, it } from "vitest";
import { assertCreditAdjustment } from "./credit-adjustment";
import { InvalidCreditAdjustmentError } from "./errors";

const adjust =
  (newCredits: number, creditCount: number | null = 8, creditsRemaining = 8) =>
  () =>
    assertCreditAdjustment({ creditCount, creditsRemaining, newCredits });
const reason = (work: () => void) => {
  try {
    work();
  } catch (error) {
    return (error as InvalidCreditAdjustmentError).reason;
  }
  return null;
};

describe("HU-52: ajuste manual de las fechas de un plan", () => {
  it("deja bajar las fechas restantes, de 8 a 6", () => {
    expect(adjust(6)).not.toThrow();
  });

  it("deja dejar el plan en 0 o devolver fechas hasta las que trae el plan", () => {
    expect(adjust(0)).not.toThrow();
    expect(adjust(8, 8, 5)).not.toThrow();
  });

  it("no baja de 0 ni pasa de las fechas del plan, y solo acepta enteros", () => {
    expect(reason(adjust(-1))).toBe("range");
    expect(reason(adjust(9))).toBe("range");
    expect(reason(adjust(2.5))).toBe("range");
  });

  it("no ajusta un plan de fechas ilimitadas", () => {
    expect(reason(adjust(3, null))).toBe("unlimited");
  });

  it("rechaza un ajuste que no cambia nada", () => {
    expect(reason(adjust(8))).toBe("unchanged");
  });
});
