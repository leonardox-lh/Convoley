import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildRegistrantsWorkbook } from "./registrants-workbook";

const TABLE_HEADER_ROW = 5;

async function readBack() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(
    await buildRegistrantsWorkbook({
      ranking: [
        { name: "Ana Paz", phone: "+51987654321", timesRegistered: 3 },
        { name: "Luis Rojas", phone: null, timesRegistered: 1 },
      ],
      eventCount: 3,
      clubName: "Vóley Miraflores",
      month: "2026-12",
    }),
  );
  return workbook.getWorksheet("Inscritos")!;
}

describe("registrants Excel", () => {
  it("is a numbered table with the phone as players write it", async () => {
    const sheet = await readBack();
    expect(sheet.getCell("A1").value).toBe("Reporte de inscritos");
    expect(sheet.getRow(TABLE_HEADER_ROW).getCell(2).value).toBe("Jugador");
    expect(sheet.getRow(TABLE_HEADER_ROW + 1).values).toEqual([
      undefined,
      1,
      "Ana Paz",
      "987 654 321",
      3,
    ]);
    expect(sheet.getRow(TABLE_HEADER_ROW + 2).getCell(3).value).toBe("");
  });

  it("sums the month apart, below the table", async () => {
    const sheet = await readBack();
    const lines = new Map<string, unknown>();
    sheet.eachRow((row) => {
      const label = row.getCell(1).value;
      if (typeof label === "string") lines.set(label.trim(), row.getCell(3).value);
    });
    expect(lines.get("Convocatorias")).toBe(3);
    expect(lines.get("Jugadores distintos")).toBe(2);
    expect(lines.get("Total de inscripciones")).toBe(4);
  });
});
