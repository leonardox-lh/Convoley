import type ExcelJS from "exceljs";

/** Shared look of the Excel reports: a title, the club and month, and a plain bordered table. */

const AMOUNT_FORMAT = "#,##0.00";
const DATE_FORMAT = "dd/mm/yyyy";
const CENTS_PER_SOL = 100;
// Convoley's light blue and dark blue (--secondary and --secondary-foreground).
const HEADER_FILL = "FFE7EFFC";
const HEADER_TEXT = "FF072869";
const LINE = "FFBFBFBF";
const TITLE_SIZE = 14;
/** Title, club and month, then one empty row before the table's header. */
export const TABLE_START_ROW = 4;

export type CellKind = "text" | "date" | "money" | "number";

export interface ReportColumn {
  header: string;
  width: number;
  kind: CellKind;
}

export type CellValue = string | number | Date | null;

export const soles = (cents: number) => cents / CENTS_PER_SOL;

/** "YYYY-MM-DD" (a day in Lima) as a date cell that Excel shows as that same day. */
export function excelDate(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date));
}

/** "2026-12" → "diciembre de 2026". */
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(excelDate(`${month}-01`));
}

/** "2026-12" → "Diciembre": the name of the month's sheet tab. */
export function monthSheetName(month: string): string {
  const name = new Intl.DateTimeFormat("es-PE", { timeZone: "UTC", month: "long" }).format(
    excelDate(`${month}-01`),
  );
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const thin: Partial<ExcelJS.Border> = { style: "thin", color: { argb: LINE } };
const allBorders = { top: thin, left: thin, bottom: thin, right: thin };

function styleCell(cell: ExcelJS.Cell, kind: CellKind) {
  cell.border = allBorders;
  if (kind === "money") cell.numFmt = AMOUNT_FORMAT;
  if (kind === "date") cell.numFmt = DATE_FORMAT;
}

/**
 * A sheet with the report's title and "club · month" on top and a table below: a bold gray
 * header, and an optional bold total row at the end.
 */
export function addReportSheet(
  workbook: ExcelJS.Workbook,
  input: {
    name: string;
    title: string;
    clubName: string;
    month: string;
    columns: ReportColumn[];
    rows: CellValue[][];
    total?: CellValue[];
  },
) {
  const sheet = workbook.addWorksheet(input.name);
  sheet.columns = input.columns.map((column) => ({ width: column.width }));
  sheet.getCell("A1").value = input.title;
  sheet.getCell("A1").font = { bold: true, size: TITLE_SIZE };
  sheet.getCell("A2").value = `${input.clubName} · ${monthLabel(input.month)}`;

  const header = sheet.getRow(TABLE_START_ROW);
  input.columns.forEach((column, index) => {
    const cell = header.getCell(index + 1);
    cell.value = column.header;
    cell.font = { bold: true, color: { argb: HEADER_TEXT } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    styleCell(cell, "text");
  });

  const rows = input.total ? [...input.rows, input.total] : input.rows;
  rows.forEach((values, rowIndex) => {
    const row = sheet.getRow(TABLE_START_ROW + 1 + rowIndex);
    input.columns.forEach((column, index) => {
      const cell = row.getCell(index + 1);
      cell.value = values[index] ?? null;
      styleCell(cell, column.kind);
    });
    if (input.total && rowIndex === rows.length - 1) row.font = { bold: true };
  });
  return sheet;
}
