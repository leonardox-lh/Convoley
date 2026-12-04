import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { TABLE_START_ROW } from "../report-excel";
import { buildRegistrantsWorkbook } from "./registrants-workbook";

async function readBack() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(
    await buildRegistrantsWorkbook({
      ranking: [
        { name: "Ana Paz", phone: "+51987654321", timesRegistered: 3 },
        { name: "Luis Rojas", phone: null, timesRegistered: 1 },
      ],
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
    expect(sheet.getCell("A2").value).toBe("Vóley Miraflores · diciembre de 2026");
    expect(sheet.getRow(TABLE_START_ROW).getCell(2).value).toBe("Jugador");
    expect(sheet.getRow(TABLE_START_ROW + 1).values).toEqual([
      undefined,
      1,
      "Ana Paz",
      "987 654 321",
      3,
    ]);
    expect(sheet.getRow(TABLE_START_ROW + 2).getCell(3).value).toBe("");
  });

  it("ends with a bold total of sign-ups", async () => {
    const total = (await readBack()).getRow(TABLE_START_ROW + 3);
    expect(total.getCell(1).value).toBe("Total");
    expect(total.getCell(4).value).toBe(4);
    expect(total.getCell(4).font.bold).toBe(true);
  });
});
