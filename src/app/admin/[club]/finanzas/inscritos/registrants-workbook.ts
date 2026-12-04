import ExcelJS from "exceljs";
import type { RankedRegistrant } from "@/modules/registrations";
import {
  addReportSheet,
  addReportTitle,
  addSummary,
  addTable,
  type ReportColumn,
} from "../report-excel";

const COLUMNS: ReportColumn[] = [
  { header: "N.°", width: 6, kind: "number" },
  { header: "Jugador", width: 34, kind: "text" },
  { header: "Celular", width: 16, kind: "text" },
  { header: "Veces inscrito", width: 15, kind: "number" },
];
// The summary's labels span N.° and Jugador; amounts go under Celular.
const SUMMARY_LABEL_COLUMNS = 2;
const PERU_PREFIX = "+51";

/** "+51987654321" → "987 654 321", how players write their number. */
const displayPhone = (phone: string | null) =>
  phone ? phone.replace(PERU_PREFIX, "").replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : "";

/** Who registered in the month and how many times, as an Excel report. */
export async function buildRegistrantsWorkbook(input: {
  ranking: RankedRegistrant[];
  eventCount: number;
  clubName: string;
  month: string;
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = addReportSheet(workbook, "Inscritos", COLUMNS);
  const tableRow = addReportTitle(sheet, { ...input, title: "Reporte de inscritos" });
  const endRow = addTable(
    sheet,
    tableRow,
    COLUMNS,
    input.ranking.map((person, index) => [
      index + 1,
      person.name,
      displayPhone(person.phone),
      person.timesRegistered,
    ]),
  );
  const total = input.ranking.reduce((sum, person) => sum + person.timesRegistered, 0);
  addSummary(sheet, {
    startRow: endRow + 1,
    title: "Resumen del mes",
    labelColumns: SUMMARY_LABEL_COLUMNS,
    lines: [
      { kind: "item", label: "Convocatorias", value: input.eventCount, format: "number" },
      { kind: "item", label: "Jugadores distintos", value: input.ranking.length, format: "number" },
      { kind: "grand", label: "Total de inscripciones", value: total, format: "number" },
    ],
  });
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
