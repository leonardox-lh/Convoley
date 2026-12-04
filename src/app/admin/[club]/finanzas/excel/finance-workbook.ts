import ExcelJS from "exceljs";
import { formatTimeInLima, limaDateAndTime } from "@/lib/lima-time";
import type { FinanceReport } from "../finance-summary";
import {
  addReportSheet,
  addReportTitle,
  addSummary,
  addTable,
  addTotalRow,
  excelDate,
  type ReportColumn,
  soles,
} from "../report-excel";

const EVENT_COLUMNS: ReportColumn[] = [
  { header: "Fecha", width: 12, kind: "date" },
  { header: "Hora", width: 11, kind: "text" },
  { header: "Convocatoria", width: 34, kind: "text" },
  { header: "Estado", width: 14, kind: "text" },
  { header: "Inscripciones", width: 15, kind: "money" },
  { header: "Tienda", width: 13, kind: "money" },
  { header: "Otros ingresos", width: 15, kind: "money" },
  { header: "Cancha", width: 13, kind: "money" },
  { header: "Otros gastos", width: 14, kind: "money" },
  { header: "Ganancia", width: 14, kind: "money" },
];

const ENTRY_COLUMNS: ReportColumn[] = [
  { header: "Fecha", width: 12, kind: "date" },
  { header: "Convocatoria", width: 34, kind: "text" },
  { header: "Tipo", width: 14, kind: "text" },
  { header: "Descripción", width: 34, kind: "text" },
  { header: "Monto", width: 14, kind: "money" },
];

// The summary's labels span Fecha, Hora and Convocatoria; amounts go under Estado.
const SUMMARY_LABEL_COLUMNS = 3;
const ENTRIES_SUMMARY_LABEL_COLUMNS = 2;
// One empty row between a table and its summary.
const GAP_ROWS = 2;

export interface FinanceWorkbookInput {
  report: FinanceReport;
  clubName: string;
  /** "YYYY-MM" */
  month: string;
}

/** The month's finances as an Excel report: one sheet by event, one with the extra entries. */
export async function buildFinanceWorkbook(input: FinanceWorkbookInput): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  addEventsSheet(workbook, input);
  addEntriesSheet(workbook, input);
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}

function addEventsSheet(workbook: ExcelJS.Workbook, input: FinanceWorkbookInput) {
  const { report } = input;
  const sheet = addReportSheet(workbook, "Finanzas", EVENT_COLUMNS);
  const tableRow = addReportTitle(sheet, { ...input, title: "Reporte de finanzas" });
  const totalRow = addTable(
    sheet,
    tableRow,
    EVENT_COLUMNS,
    report.rows.map((row) => [
      excelDate(limaDateAndTime(row.startsAt).date),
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
  );
  const sum = (pick: (row: FinanceReport["rows"][number]) => number) =>
    soles(report.rows.reduce((total, row) => total + pick(row), 0));
  const registrations = sum((row) => row.registrationsCents);
  const store = sum((row) => row.storeCents);
  addTotalRow(sheet, totalRow, EVENT_COLUMNS, [
    "Total",
    null,
    `${report.rows.length} convocatorias`,
    null,
    registrations,
    store,
    soles(report.otherIncomeCents),
    soles(report.courtCostCents),
    soles(report.otherExpensesCents),
    sum((row) => row.profitCents),
  ]);

  addSummary(sheet, {
    startRow: totalRow + GAP_ROWS,
    title: "Resumen del mes",
    labelColumns: SUMMARY_LABEL_COLUMNS,
    lines: [
      { kind: "section", label: "Ingresos" },
      { kind: "item", label: "Inscripciones", value: registrations },
      { kind: "item", label: "Tienda", value: store },
      { kind: "item", label: "Otros ingresos", value: soles(report.otherIncomeCents) },
      { kind: "item", label: "Planes vendidos", value: soles(report.plansCents) },
      { kind: "subtotal", label: "Total ingresos", value: soles(report.collectedCents) },
      { kind: "section", label: "Gastos" },
      { kind: "item", label: "Cancha", value: soles(report.courtCostCents) },
      { kind: "item", label: "Otros gastos", value: soles(report.otherExpensesCents) },
      { kind: "subtotal", label: "Total gastos", value: soles(report.expensesCents) },
      { kind: "grand", label: "Ganancia neta", value: soles(report.profitCents) },
    ],
  });
}

function addEntriesSheet(workbook: ExcelJS.Workbook, input: FinanceWorkbookInput) {
  const sheet = addReportSheet(workbook, "Otros gastos e ingresos", ENTRY_COLUMNS);
  const tableRow = addReportTitle(sheet, { ...input, title: "Otros gastos e ingresos" });
  const entries = input.report.rows.flatMap((row) =>
    row.entries.map((entry) => ({ row, entry, isIncome: entry.kind === "income" })),
  );
  const endRow = addTable(
    sheet,
    tableRow,
    ENTRY_COLUMNS,
    entries.map(({ row, entry, isIncome }) => [
      excelDate(limaDateAndTime(row.startsAt).date),
      row.title,
      isIncome ? "Ingreso" : "Gasto",
      entry.description,
      // Expenses as negatives, so the column adds up to the net.
      soles(isIncome ? entry.amountCents : -entry.amountCents),
    ]),
  );
  addSummary(sheet, {
    startRow: endRow + 1,
    title: "Totales",
    labelColumns: ENTRIES_SUMMARY_LABEL_COLUMNS,
    lines: [
      { kind: "item", label: "Otros ingresos", value: soles(input.report.otherIncomeCents) },
      { kind: "item", label: "Otros gastos", value: -soles(input.report.otherExpensesCents) },
      {
        kind: "grand",
        label: "Neto",
        value: soles(input.report.otherIncomeCents - input.report.otherExpensesCents),
      },
    ],
  });
}
