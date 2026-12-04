import type ExcelJS from "exceljs";
import { todayInLima } from "@/lib/lima-time";

/**
 * Shared look of the Excel reports: a title block, a bordered table with a gray header and a
 * summary below it. Black and grays only, like an accountant's report.
 */

// Negatives in parentheses and zero as a dash: the usual accounting format.
const SOLES_FORMAT = '"S/" #,##0.00;("S/" #,##0.00);"S/" -';
const DATE_FORMAT = "dd/mm/yyyy";
const CENTS_PER_SOL = 100;
const HEADER_FILL = "FFF2F2F2";
const MUTED_TEXT = "FF6B7280";
const LINE = "FFBFBFBF";
const STRONG_LINE = "FF404040";
const TITLE_SIZE = 16;
const SUBTITLE_SIZE = 11;
const SUMMARY_TITLE_SIZE = 12;
const ITEM_INDENT = 2;

export type CellKind = "text" | "date" | "money" | "number";

export interface ReportColumn {
  header: string;
  width: number;
  kind: CellKind;
}

export type CellValue = string | number | Date;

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

const thin = (argb: string): Partial<ExcelJS.Border> => ({ style: "thin", color: { argb } });

function format(cell: ExcelJS.Cell, kind: CellKind) {
  if (kind === "money") cell.numFmt = SOLES_FORMAT;
  if (kind === "date") cell.numFmt = DATE_FORMAT;
  if (kind !== "text") cell.alignment = { horizontal: "right" };
}

/** A clean report sheet: no gridlines, landscape and one page wide when printed. */
export function addReportSheet(workbook: ExcelJS.Workbook, name: string, columns: ReportColumn[]) {
  const sheet = workbook.addWorksheet(name, {
    views: [{ showGridLines: false }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  sheet.columns = columns.map((column) => ({ width: column.width }));
  return sheet;
}

/** Title, club and month, and when it was made. Returns the next free row. */
export function addReportTitle(
  sheet: ExcelJS.Worksheet,
  input: { title: string; clubName: string; month: string },
): number {
  sheet.getCell("A1").value = input.title;
  sheet.getCell("A1").font = { bold: true, size: TITLE_SIZE };
  sheet.getCell("A2").value = `${input.clubName} · ${monthLabel(input.month)}`;
  sheet.getCell("A2").font = { size: SUBTITLE_SIZE };
  const [year, month, day] = todayInLima().split("-");
  sheet.getCell("A3").value = `Generado el ${day}/${month}/${year} con Convoley`;
  sheet.getCell("A3").font = { italic: true, size: 9, color: { argb: MUTED_TEXT } };
  return 5;
}

/**
 * The table: gray bold header with filters, thin lines between rows, and the header frozen so it
 * stays visible while scrolling. Returns the row after the last one written.
 */
export function addTable(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  columns: ReportColumn[],
  rows: CellValue[][],
): number {
  const header = sheet.getRow(startRow);
  columns.forEach((column, index) => {
    const cell = header.getCell(index + 1);
    cell.value = column.header;
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    cell.border = { top: thin(STRONG_LINE), bottom: thin(STRONG_LINE) };
    cell.alignment = { horizontal: column.kind === "text" ? "left" : "right", wrapText: true };
  });
  sheet.views = [{ showGridLines: false, state: "frozen", ySplit: startRow }];
  sheet.autoFilter = {
    from: { row: startRow, column: 1 },
    to: { row: startRow, column: columns.length },
  };

  rows.forEach((values, rowIndex) => {
    const row = sheet.getRow(startRow + 1 + rowIndex);
    columns.forEach((column, index) => {
      const cell = row.getCell(index + 1);
      cell.value = values[index];
      cell.border = { bottom: thin(LINE) };
      format(cell, column.kind);
    });
  });
  return startRow + 1 + rows.length;
}

/** The table's total row: bold, a line above and a double line below. */
export function addTotalRow(
  sheet: ExcelJS.Worksheet,
  rowNumber: number,
  columns: ReportColumn[],
  values: (CellValue | null)[],
) {
  const row = sheet.getRow(rowNumber);
  columns.forEach((column, index) => {
    const cell = row.getCell(index + 1);
    const value = values[index];
    if (value !== null) cell.value = value;
    cell.font = { bold: true };
    cell.border = {
      top: thin(STRONG_LINE),
      bottom: { style: "double", color: { argb: STRONG_LINE } },
    };
    format(cell, column.kind);
  });
}

export type SummaryLine =
  | { kind: "section"; label: string }
  | { kind: "item" | "subtotal" | "grand"; label: string; value: number; format?: CellKind };

/**
 * A block of label + amount under the table, apart from it: label merged over the first
 * `labelColumns` columns and the amount in the next one.
 */
export function addSummary(
  sheet: ExcelJS.Worksheet,
  input: { startRow: number; title: string; labelColumns: number; lines: SummaryLine[] },
) {
  const valueColumn = input.labelColumns + 1;
  const title = sheet.getCell(input.startRow, 1);
  title.value = input.title;
  title.font = { bold: true, size: SUMMARY_TITLE_SIZE };

  input.lines.forEach((line, index) => {
    const rowNumber = input.startRow + 1 + index;
    sheet.mergeCells(rowNumber, 1, rowNumber, input.labelColumns);
    const label = sheet.getCell(rowNumber, 1);
    if (line.kind === "section") {
      label.value = line.label;
      label.font = { bold: true };
      return;
    }
    label.value = line.label;
    if (line.kind === "item") label.alignment = { indent: ITEM_INDENT };
    const value = sheet.getCell(rowNumber, valueColumn);
    value.value = line.value;
    format(value, line.format ?? "money");
    if (line.kind === "item") return;
    label.font = { bold: true, size: line.kind === "grand" ? SUMMARY_TITLE_SIZE : undefined };
    value.font = label.font;
    const bottom: Partial<ExcelJS.Border> | undefined =
      line.kind === "grand" ? { style: "double", color: { argb: STRONG_LINE } } : undefined;
    value.border = { top: thin(STRONG_LINE), bottom };
  });
}
