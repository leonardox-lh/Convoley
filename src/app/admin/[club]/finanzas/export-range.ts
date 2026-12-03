import { limaDateTimeToUtc } from "@/lib/lima-time";

export const MAX_EXPORT_MONTHS = 3;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export type ExportRangeResult = { ok: true; from: Date; to: Date } | { ok: false; message: string };

/** The date MAX_EXPORT_MONTHS after a "YYYY-MM-DD" day, as "YYYY-MM-DD" (clamped to month end). */
export function lastExportDay(from: string): string {
  const [year, month, day] = from.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + MAX_EXPORT_MONTHS, 1));
  const monthEnd = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0));
  target.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
  return target.toISOString().slice(0, 10);
}

/** Validates the "desde"/"hasta" days of the export: in order and at most 3 months apart. */
export function parseExportRange(from: unknown, to: unknown): ExportRangeResult {
  if (
    typeof from !== "string" ||
    typeof to !== "string" ||
    !ISO_DATE.test(from) ||
    !ISO_DATE.test(to)
  ) {
    return { ok: false, message: "Elige la fecha de inicio y la de fin." };
  }
  if (to < from) return { ok: false, message: "La fecha de fin va después de la de inicio." };
  if (to > lastExportDay(from)) {
    return { ok: false, message: `El rango puede ser de ${MAX_EXPORT_MONTHS} meses como máximo.` };
  }
  // Whole days in Lima: from the start of "desde" to the end of "hasta".
  const toExclusive = new Date(limaDateTimeToUtc(to, "00:00").getTime() + 24 * 60 * 60 * 1000);
  return { ok: true, from: limaDateTimeToUtc(from, "00:00"), to: toExclusive };
}
