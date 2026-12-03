import ExcelJS from "exceljs";
import { formatTimeInLima, limaDateAndTime } from "@/lib/lima-time";
import type { FinanceReport } from "../finance-summary";

const INCOME_COLOR = "FF047857";
const EXPENSE_COLOR = "FFDC2626";
const SOLES_FORMAT = '"S/" #,##0.00';
const CENTS_PER_SOL = 100;

type Tone = "income" | "expense" | "profit";

const COLUMNS: { header: string; width: number; tone?: Tone }[] = [
  { header: "Fecha", width: 12 },
  { header: "Hora", width: 10 },
  { header: "Convocatoria", width: 32 },
  { header: "Estado", width: 11 },
  { header: "Inscripciones", width: 15, tone: "income" },
  { header: "Tienda", width: 12, tone: "income" },
  { header: "Otros ingresos", width: 15, tone: "income" },
  { header: "Cancha", width: 12, tone: "expense" },
  { header: "Otros gastos", width: 14, tone: "expense" },
  { header: "Ganancia", width: 14, tone: "profit" },
];

const soles = (cents: number) => cents / CENTS_PER_SOL;

function colorFor(tone: Tone, value: number) {
  return tone === "income" || (tone === "profit" && value >= 0) ? INCOME_COLOR : EXPENSE_COLOR;
}

/** Paints money cells: incomes green, expenses red, profit by its sign; empty money is 0. */
function styleMoney(row: ExcelJS.Row, tones: (Tone | undefined)[]) {
  tones.forEach((tone, index) => {
    if (!tone) return;
    const cell = row.getCell(index + 1);
    const value = typeof cell.value === "number" ? cell.value : 0;
    cell.value = value;
    cell.numFmt = SOLES_FORMAT;
    cell.font = { ...cell.font, color: { argb: colorFor(tone, value) } };
  });
}

/** The finance report of a period as an Excel workbook: a summary sheet and an entries sheet. */
export async function buildFinanceWorkbook(report: FinanceReport): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Finanzas");
  sheet.columns = COLUMNS.map(({ header, width }) => ({ header, width }));
  sheet.getRow(1).font = { bold: true };
  const tones = COLUMNS.map((column) => column.tone);

  for (const row of report.rows) {
    const { date } = limaDateAndTime(row.startsAt);
    const added = sheet.addRow([
      date,
      formatTimeInLima(row.startsAt),
      row.title,
      row.cancelled ? "Cancelada" : "Activa",
      soles(row.registrationsCents),
      soles(row.storeCents),
      soles(row.otherIncomeCents),
      soles(row.courtCostCents ?? 0),
      soles(row.otherExpensesCents),
      soles(row.profitCents),
    ]);
    styleMoney(added, tones);
  }
  const plans = sheet.addRow([
    "",
    "",
    "Planes vendidos",
    "",
    0,
    0,
    soles(report.plansCents),
    0,
    0,
    soles(report.plansCents),
  ]);
  styleMoney(plans, tones);
  const totals = sheet.addRow([
    "",
    "",
    "Total",
    "",
    soles(report.rows.reduce((sum, row) => sum + row.registrationsCents, 0)),
    soles(report.rows.reduce((sum, row) => sum + row.storeCents, 0)),
    soles(report.otherIncomeCents + report.plansCents),
    soles(report.courtCostCents),
    soles(report.otherExpensesCents),
    soles(report.profitCents),
  ]);
  totals.font = { bold: true };
  styleMoney(totals, tones);

  const entries = workbook.addWorksheet("Otros gastos e ingresos");
  entries.columns = [
    { header: "Fecha", width: 12 },
    { header: "Convocatoria", width: 32 },
    { header: "Tipo", width: 10 },
    { header: "Descripción", width: 32 },
    { header: "Monto", width: 14 },
  ];
  entries.getRow(1).font = { bold: true };
  for (const row of report.rows) {
    for (const entry of row.entries) {
      const isIncome = entry.kind === "income";
      const added = entries.addRow([
        limaDateAndTime(row.startsAt).date,
        row.title,
        isIncome ? "Ingreso" : "Gasto",
        entry.description,
        soles(entry.amountCents),
      ]);
      styleMoney(added, [
        undefined,
        undefined,
        undefined,
        undefined,
        isIncome ? "income" : "expense",
      ]);
    }
  }

  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
