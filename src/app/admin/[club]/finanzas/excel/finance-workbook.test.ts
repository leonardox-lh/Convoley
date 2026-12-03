import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { summarizeFinance, toFinanceRow } from "../finance-summary";
import { buildFinanceWorkbook } from "./finance-workbook";

const GREEN = "FF047857";
const RED = "FFDC2626";

async function readBack() {
  const row = toFinanceRow({
    event: {
      id: "ev1",
      title: "Martes mixto",
      startsAt: new Date("2026-12-03T01:00:00Z"),
      endsAt: null,
      status: "published",
      courtCostCents: null,
      financeEntries: [{ id: "a", kind: "expense", description: "Pelotas", amountCents: 4500 }],
    },
    registrationsCents: 20000,
    storeCents: 0,
  });
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildFinanceWorkbook(summarizeFinance([row], 0)));
  return workbook;
}

describe("finance Excel", () => {
  it("paints incomes green and expenses red, filling empty money with 0", async () => {
    const sheet = (await readBack()).getWorksheet("Finanzas")!;
    const row = sheet.getRow(2);

    expect(row.getCell(3).value).toBe("Martes mixto");
    expect(row.getCell(5).value).toBe(200);
    expect(row.getCell(5).font.color?.argb).toBe(GREEN);
    expect(row.getCell(6).value).toBe(0);
    expect(row.getCell(8).value).toBe(0);
    expect(row.getCell(8).font.color?.argb).toBe(RED);
    expect(row.getCell(9).value).toBe(45);
    expect(row.getCell(9).font.color?.argb).toBe(RED);
    expect(row.getCell(10).value).toBe(155);
    expect(row.getCell(10).font.color?.argb).toBe(GREEN);
  });

  it("lists every extra entry in its own sheet", async () => {
    const sheet = (await readBack()).getWorksheet("Otros gastos e ingresos")!;
    expect(sheet.getRow(2).values).toEqual([
      undefined,
      "2026-12-02",
      "Martes mixto",
      "Gasto",
      "Pelotas",
      45,
    ]);
  });
});
