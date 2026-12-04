import ExcelJS from "exceljs";
import { formatTimeInLima, limaDateAndTime } from "@/lib/lima-time";
import type { FinanceReport } from "../finance-summary";
import {
  addReportSheet,
  excelDate,
  monthSheetName,
  type ReportColumn,
  soles,
} from "../report-excel";

const EVENT_COLUMNS: ReportColumn[] = [
  { header: "Fecha", width: 12, kind: "date" },
  { header: "Hora", width: 11, kind: "text" },
  { header: "Convocatoria", width: 34, kind: "text" },
  { header: "Estado", width: 11, kind: "text" },
  { header: "Inscripciones (S/)", width: 18, kind: "money" },
  { header: "Tienda (S/)", width: 12, kind: "money" },
  { header: "Otros ingresos (S/)", width: 19, kind: "money" },
  { header: "Cancha (S/)", width: 12, kind: "money" },
  { header: "Otros gastos (S/)", width: 17, kind: "money" },
  { header: "Ganancia (S/)", width: 14, kind: "money" },
];

const ENTRY_COLUMNS: ReportColumn[] = [
  { header: "Fecha", width: 12, kind: "date" },
  { header: "Convocatoria", width: 34, kind: "text" },
  { header: "Tipo", width: 10, kind: "text" },
  { header: "Descripción", width: 34, kind: "text" },
  { header: "Monto (S/)", width: 12, kind: "money" },
];

export interface FinanceWorkbookInput {
  report: FinanceReport;
  clubName: string;
  /** "YYYY-MM" */
  month: string;
}

/** The month's finances as Excel: a sheet named after the month by event, one with the extra entries. */
export async function buildFinanceWorkbook(input: FinanceWorkbookInput): Promise<ArrayBuffer> {
  const { report } = input;
  const workbook = new ExcelJS.Workbook();
  const day = (startsAt: Date) => excelDate(limaDateAndTime(startsAt).date);
  const sum = (pick: (row: FinanceReport["rows"][number]) => number) =>
    soles(report.rows.reduce((total, row) => total + pick(row), 0));

  addReportSheet(workbook, {
    ...input,
    name: monthSheetName(input.month),
    title: "Reporte de finanzas",
    columns: EVENT_COLUMNS,
    rows: [
      ...report.rows.map((row) => [
        day(row.startsAt),
        formatTimeInLima(row.startsAt),
        row.title,
        row.cancelled ? "Cancelada" : "Activa",
        soles(row.registrationsCents),
        soles(row.storeCents),
        soles(row.otherIncomeCents),
        soles(row.courtCostCents ?? 0),
        soles(row.otherExpensesCents),
        soles(row.profitCents),
      ]),
      // Plans aren't sold for one event, so they count apart.
      [
        null,
        null,
        "Planes vendidos",
        null,
        0,
        0,
        soles(report.plansCents),
        0,
        0,
        soles(report.plansCents),
      ],
    ],
    total: [
      "Total",
      null,
      null,
      null,
      sum((row) => row.registrationsCents),
      sum((row) => row.storeCents),
      soles(report.otherIncomeCents + report.plansCents),
      soles(report.courtCostCents),
      soles(report.otherExpensesCents),
      soles(report.profitCents),
    ],
  });

  addReportSheet(workbook, {
    ...input,
    name: "Otros gastos e ingresos",
    title: "Otros gastos e ingresos",
    columns: ENTRY_COLUMNS,
    rows: report.rows.flatMap((row) =>
      row.entries.map((entry) => [
        day(row.startsAt),
        row.title,
        entry.kind === "income" ? "Ingreso" : "Gasto",
        entry.description,
        soles(entry.amountCents),
      ]),
    ),
  });

  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
