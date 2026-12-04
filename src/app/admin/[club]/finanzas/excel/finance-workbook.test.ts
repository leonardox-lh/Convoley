import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { summarizeFinance, toFinanceRow } from "../finance-summary";
import { TABLE_START_ROW } from "../report-excel";
import { buildFinanceWorkbook } from "./finance-workbook";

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

describe("finance Excel", () => {
  it("opens with the title, then the club and the month", async () => {
    const sheet = (await readBack()).getWorksheet("Diciembre")!;
    expect(sheet.getCell("A1").value).toBe("Reporte de finanzas");
    expect(sheet.getCell("A2").value).toBe("Vóley Miraflores · diciembre de 2026");
  });

  it("is a plain table: bold header, the day in Lima and plain amounts without colors", async () => {
    const sheet = (await readBack()).getWorksheet("Diciembre")!;
    const header = sheet.getRow(TABLE_START_ROW);
    expect(header.getCell(3).value).toBe("Convocatoria");
    expect(header.getCell(5).value).toBe("Inscripciones (S/)");
    expect(header.getCell(1).font).toMatchObject({ bold: true, color: { argb: "FF072869" } });
    expect(header.getCell(1).fill).toMatchObject({ fgColor: { argb: "FFE7EFFC" } });
    const row = sheet.getRow(TABLE_START_ROW + 1);

    // 8 p. m. of the 2nd in Lima is already the 3rd in UTC: the day shown is Lima's.
    expect(row.getCell(1).value).toEqual(new Date("2026-12-02T00:00:00Z"));
    expect(row.getCell(3).value).toBe("Martes mixto");
    expect(row.getCell(5).value).toBe(200);
    expect(row.getCell(5).numFmt).toBe("#,##0.00");
    expect(row.getCell(6).value).toBe(0);
    expect(row.getCell(9).value).toBe(45);
    expect(row.getCell(10).value).toBe(155);
    expect(row.getCell(10).font?.color?.argb).toBeUndefined();
  });

  it("ends with the plans sold and a bold total, with nothing below", async () => {
    const sheet = (await readBack()).getWorksheet("Diciembre")!;
    const plans = sheet.getRow(TABLE_START_ROW + 2);
    expect(plans.getCell(3).value).toBe("Planes vendidos");
    expect(plans.getCell(10).value).toBe(30);
    const total = sheet.getRow(TABLE_START_ROW + 3);
    expect(total.getCell(1).value).toBe("Total");
    expect(total.getCell(7).value).toBe(30);
    expect(total.getCell(10).value).toBe(185);
    expect(total.getCell(10).font.bold).toBe(true);
    expect(sheet.lastRow?.number).toBe(TABLE_START_ROW + 3);
  });

  it("lists every extra entry in its own sheet, with the same look", async () => {
    const sheet = (await readBack()).getWorksheet("Otros gastos e ingresos")!;
    expect(sheet.getCell("A1").value).toBe("Otros gastos e ingresos");
    expect(sheet.getRow(TABLE_START_ROW + 1).values).toEqual([
      undefined,
      new Date("2026-12-02T00:00:00Z"),
      "Martes mixto",
      "Gasto",
      "Pelotas",
      45,
    ]);
  });
});
