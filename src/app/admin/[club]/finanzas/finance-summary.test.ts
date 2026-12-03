import { describe, expect, it } from "vitest";
import { summarizeFinance, toFinanceRow } from "./finance-summary";

const event = (overrides: Partial<Parameters<typeof toFinanceRow>[0]["event"]> = {}) => ({
  id: "ev1",
  title: "Martes mixto",
  startsAt: new Date("2026-12-01T01:00:00Z"),
  endsAt: null,
  status: "published",
  courtCostCents: 12000,
  financeEntries: [],
  ...overrides,
});

describe("finance report", () => {
  it("adds other incomes and takes court and other expenses out of the profit", () => {
    const row = toFinanceRow({
      event: event({
        financeEntries: [
          { id: "a", kind: "expense", description: "Pelotas", amountCents: 4500 },
          { id: "b", kind: "expense", description: "Árbitro", amountCents: 3000 },
          { id: "c", kind: "income", description: "Auspicio", amountCents: 10000 },
        ],
      }),
      registrationsCents: 20000,
      storeCents: 5000,
    });

    expect(row).toMatchObject({
      collectedCents: 25000,
      otherIncomeCents: 10000,
      otherExpensesCents: 7500,
      expensesCents: 19500,
      profitCents: 15500,
    });
  });

  it("without court cost nor entries, the profit is what was collected", () => {
    const row = toFinanceRow({
      event: event({ courtCostCents: null }),
      registrationsCents: 8000,
      storeCents: 0,
    });
    expect(row.expensesCents).toBe(0);
    expect(row.profitCents).toBe(8000);
  });

  it("totals the period with plans as income", () => {
    const rows = [
      toFinanceRow({
        event: event({
          financeEntries: [{ id: "c", kind: "income", description: "Rifa", amountCents: 2000 }],
        }),
        registrationsCents: 20000,
        storeCents: 0,
      }),
      toFinanceRow({
        event: event({
          id: "ev2",
          courtCostCents: 8000,
          financeEntries: [{ id: "a", kind: "expense", description: "Agua", amountCents: 1000 }],
        }),
        registrationsCents: 10000,
        storeCents: 0,
      }),
    ];

    expect(summarizeFinance(rows, 5000)).toMatchObject({
      collectedCents: 37000,
      courtCostCents: 20000,
      otherIncomeCents: 2000,
      otherExpensesCents: 1000,
      expensesCents: 21000,
      profitCents: 16000,
    });
  });
});
