import { describe, expect, it } from "vitest";
import {
  addDays,
  datesWithoutPro,
  FREE_MONTHLY_EVENT_LIMIT,
  monthlyEventLimit,
  nextPaidUntil,
  proUntilAfterGift,
  subscriptionState,
  type SubscriptionRecord,
} from "./subscription";

const NOW = new Date("2026-12-10T12:00:00Z");
const sub = (overrides: Partial<SubscriptionRecord> = {}): SubscriptionRecord => ({
  clubId: "club-1",
  trialEndsAt: addDays(NOW, 5),
  paidUntil: null,
  suspendedAt: null,
  ...overrides,
});

describe("HU-50: plan del club según sus fechas", () => {
  it("en prueba es Pro", () => {
    expect(subscriptionState(sub(), NOW)).toMatchObject({ status: "trial", plan: "pro" });
  });

  it("con un mes pagado vigente es Pro", () => {
    const paid = sub({ trialEndsAt: addDays(NOW, -20), paidUntil: addDays(NOW, 10) });
    expect(subscriptionState(paid, NOW)).toMatchObject({ status: "active", plan: "pro" });
  });

  it("cuando vencen la prueba y el pago, cae a Gratis", () => {
    const expired = sub({ trialEndsAt: addDays(NOW, -20), paidUntil: addDays(NOW, -1) });
    expect(subscriptionState(expired, NOW)).toMatchObject({ status: "free", plan: "free" });
  });

  it("un club suspendido no tiene Pro", () => {
    expect(subscriptionState(sub({ suspendedAt: NOW }), NOW).plan).toBe("free");
  });

  it(`Gratis puede crear ${FREE_MONTHLY_EVENT_LIMIT} convocatorias al mes; Pro, sin límite`, () => {
    expect(monthlyEventLimit(subscriptionState(sub(), NOW))).toBeNull();
    const free = subscriptionState(sub({ trialEndsAt: addDays(NOW, -1) }), NOW);
    expect(monthlyEventLimit(free)).toBe(FREE_MONTHLY_EVENT_LIMIT);
  });
});

describe("HU-50: el dueño da o quita días Pro", () => {
  it("si ya venció, los días regalados cuentan desde hoy", () => {
    const expired = sub({ trialEndsAt: addDays(NOW, -3) });
    expect(proUntilAfterGift(expired, NOW, 30)).toEqual(addDays(NOW, 30));
  });

  it("si sigue en Pro, los días se suman al final de lo que ya tiene", () => {
    const paid = sub({ paidUntil: addDays(NOW, 12) });
    expect(proUntilAfterGift(paid, NOW, 30)).toEqual(addDays(NOW, 42));
  });

  it("quitar Pro lo deja en Gratis ahora", () => {
    const paid = sub({ paidUntil: addDays(NOW, 12) });
    const dates = datesWithoutPro(paid, NOW);
    expect(subscriptionState({ ...paid, ...dates }, NOW).plan).toBe("free");
  });

  it("quitar Pro no toca fechas que ya pasaron", () => {
    const old = sub({ trialEndsAt: addDays(NOW, -30), paidUntil: addDays(NOW, -2) });
    expect(datesWithoutPro(old, NOW)).toEqual({
      trialEndsAt: old.trialEndsAt,
      paidUntil: old.paidUntil,
    });
  });

  it("después de quitar Pro, el próximo pago cuenta desde hoy", () => {
    const paid = sub({ paidUntil: addDays(NOW, 12) });
    expect(nextPaidUntil({ ...paid, ...datesWithoutPro(paid, NOW) }, NOW)).toEqual(
      addDays(NOW, 30),
    );
  });
});

describe("aviso de vencimiento de Pro", () => {
  const paidUntil = (days: number) =>
    subscriptionState(sub({ trialEndsAt: addDays(NOW, -20), paidUntil: addDays(NOW, days) }), NOW);

  it("no avisa si falta más de una semana", () => {
    expect(paidUntil(8).warn).toBe(false);
  });

  it("avisa en la última semana", () => {
    expect(paidUntil(7).warn).toBe(true);
    expect(paidUntil(1).warn).toBe(true);
  });
});
