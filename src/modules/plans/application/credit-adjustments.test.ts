import { describe, expect, it } from "vitest";
import {
  CreditsChangedError,
  InvalidCreditAdjustmentError,
  PlanPurchaseNotFoundError,
  PlanPurchaseStatusError,
} from "../domain/errors";
import { makeAdjustPlanCredits } from "./credit-adjustments";
import type { AdjustablePurchase, CreditAdjustmentRepository, TransactionContext } from "./ports";

const TX = {} as TransactionContext;
const NOW = new Date("2026-12-10T15:00:00Z");

function setup(overrides: Partial<AdjustablePurchase> = {}) {
  const purchase: AdjustablePurchase = {
    id: "pur-1",
    clubId: "club-1",
    status: "active",
    creditsRemaining: 8,
    creditCount: 8,
    ...overrides,
  };
  const records: Parameters<CreditAdjustmentRepository["record"]>[0][] = [];
  const adjustments: CreditAdjustmentRepository = {
    lock: async (id) => (id === purchase.id ? purchase : null),
    record: async (adjustment) => {
      purchase.creditsRemaining = adjustment.newCredits;
      records.push(adjustment);
    },
  };
  const adjust = makeAdjustPlanCredits({
    adjustments,
    transactions: { run: (work) => work(TX) },
    now: () => NOW,
  });
  return { purchase, records, adjust };
}

const input = {
  clubId: "club-1",
  purchaseId: "pur-1",
  expectedCredits: 8,
  newCredits: 6,
  reason: "No se descontó el sábado 5",
  adjustedByUserId: "organizer-1",
};

describe("HU-52: el organizador ajusta las fechas de un plan", () => {
  it("deja el plan con 6 fechas y registra quién, cuándo, por qué y de cuánto a cuánto", async () => {
    const { purchase, records, adjust } = setup();
    await adjust(input);
    expect(purchase.creditsRemaining).toBe(6);
    expect(records).toEqual([
      {
        purchaseId: "pur-1",
        previousCredits: 8,
        newCredits: 6,
        reason: "No se descontó el sábado 5",
        adjustedByUserId: "organizer-1",
        at: NOW,
      },
    ]);
  });

  it("no toca el plan de otro club", async () => {
    const { records, adjust } = setup({ clubId: "club-2" });
    await expect(adjust(input)).rejects.toBeInstanceOf(PlanPurchaseNotFoundError);
    expect(records).toEqual([]);
  });

  it("solo ajusta compras pagadas", async () => {
    const { adjust } = setup({ status: "in_review" });
    await expect(adjust(input)).rejects.toBeInstanceOf(PlanPurchaseStatusError);
  });

  it("no baja de 0", async () => {
    const { adjust } = setup();
    await expect(adjust({ ...input, newCredits: -1 })).rejects.toBeInstanceOf(
      InvalidCreditAdjustmentError,
    );
  });

  it("no pisa una fecha que el jugador usó mientras el organizador editaba", async () => {
    const { records, adjust } = setup({ creditsRemaining: 7 });
    await expect(adjust(input)).rejects.toBeInstanceOf(CreditsChangedError);
    expect(records).toEqual([]);
  });
});
