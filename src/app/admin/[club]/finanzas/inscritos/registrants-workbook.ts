import ExcelJS from "exceljs";
import type { RankedRegistrant } from "@/modules/registrations";
import { addReportSheet, monthSheetName, type ReportColumn } from "../report-excel";

const COLUMNS: ReportColumn[] = [
  { header: "N.°", width: 6, kind: "number" },
  { header: "Jugador", width: 34, kind: "text" },
  { header: "Celular", width: 16, kind: "text" },
  { header: "Veces inscrito", width: 15, kind: "number" },
];
const PERU_PREFIX = "+51";

/** "+51987654321" → "987 654 321", how players write their number. */
const displayPhone = (phone: string | null) =>
  phone ? phone.replace(PERU_PREFIX, "").replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : "";

/** Who registered in the month and how many times, as Excel. */
export async function buildRegistrantsWorkbook(input: {
  ranking: RankedRegistrant[];
  clubName: string;
  month: string;
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  addReportSheet(workbook, {
    ...input,
    name: monthSheetName(input.month),
    title: "Reporte de inscritos",
    columns: COLUMNS,
    rows: input.ranking.map((person, index) => [
      index + 1,
      person.name,
      displayPhone(person.phone),
      person.timesRegistered,
    ]),
    total: [
      "Total",
      null,
      null,
      input.ranking.reduce((sum, person) => sum + person.timesRegistered, 0),
    ],
  });
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
