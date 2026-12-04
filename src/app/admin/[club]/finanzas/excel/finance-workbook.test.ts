import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { summarizeFinance, toFinanceRow } from "../finance-summary";
import { buildFinanceWorkbook } from "./finance-workbook";

const TABLE_HEADER_ROW = 5;
const PLANS_CENTS = 3000;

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
  await workbook.xlsx.load(
    await buildFinanceWorkbook({
      report: summarizeFinance([row], PLANS_CENTS),
      clubName: "Vóley Miraflores",
      month: "2026-12",
    }),
  );
  return workbook;
}

/** Label → amount of the summary block (labels trimmed). */
function summary(sheet: ExcelJS.Worksheet, valueColumn: number) {
  const lines = new Map<string, unknown>();
  sheet.eachRow((row) => {
    const label = row.getCell(1).value;
    if (typeof label === "string") lines.set(label.trim(), row.getCell(valueColumn).value);
  });
  return lines;
}

describe("finance Excel", () => {
  it("opens with the report's title, the club and the month", async () => {
    const sheet = (await readBack()).getWorksheet("Finanzas")!;
    expect(sheet.getCell("A1").value).toBe("Reporte de finanzas");
    expect(sheet.getCell("A2").value).toBe("Vóley Miraflores · diciembre de 2026");
  });

  it("is a table with a header, its date as a date in Lima and money in soles, without colors", async () => {
    const sheet = (await readBack()).getWorksheet("Finanzas")!;
    expect(sheet.getRow(TABLE_HEADER_ROW).getCell(3).value).toBe("Convocatoria");
    expect(sheet.getRow(TABLE_HEADER_ROW).getCell(1).font.bold).toBe(true);
    const row = sheet.getRow(TABLE_HEADER_ROW + 1);

    // 8 p. m. of the 2nd in Lima is already the 3rd in UTC: the day shown is Lima's.
    expect(row.getCell(1).value).toEqual(new Date("2026-12-02T00:00:00Z"));
    expect(row.getCell(3).value).toBe("Martes mixto");
    expect(row.getCell(5).value).toBe(200);
    expect(row.getCell(5).numFmt).toContain('"S/"');
    expect(row.getCell(6).value).toBe(0);
    expect(row.getCell(9).value).toBe(45);
    expect(row.getCell(10).value).toBe(155);
    // Default text color: no green or red.
    expect(row.getCell(10).font?.color?.argb).toBeUndefined();
  });

  it("puts the total under the table and a summary apart, with plans in the income", async () => {
    const sheet = (await readBack()).getWorksheet("Finanzas")!;
    const total = sheet.getRow(TABLE_HEADER_ROW + 2);
    expect(total.getCell(1).value).toBe("Total");
    expect(total.getCell(5).value).toBe(200);
    expect(total.getCell(5).font.bold).toBe(true);

    const lines = summary(sheet, 4);
    expect(lines.get("Planes vendidos")).toBe(30);
    expect(lines.get("Total ingresos")).toBe(230);
    expect(lines.get("Total gastos")).toBe(45);
    expect(lines.get("Ganancia neta")).toBe(185);
  });

  it("lists every extra entry in its own sheet, expenses as negatives", async () => {
    const sheet = (await readBack()).getWorksheet("Otros gastos e ingresos")!;
    expect(sheet.getRow(TABLE_HEADER_ROW + 1).values).toEqual([
      undefined,
      new Date("2026-12-02T00:00:00Z"),
      "Martes mixto",
      "Gasto",
      "Pelotas",
      -45,
    ]);
    expect(summary(sheet, 3).get("Neto")).toBe(-45);
  });
});
