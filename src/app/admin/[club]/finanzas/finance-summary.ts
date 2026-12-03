import type { FinanceEntryKind } from "@/modules/events";

export interface FinanceRow {
  eventId: string;
  title: string;
  startsAt: Date;
  endsAt: Date | null;
  cancelled: boolean;
  registrationsCents: number;
  storeCents: number;
  collectedCents: number;
  /** Null while the organizer hasn't recorded it. */
  courtCostCents: number | null;
  entries: FinanceEntry[];
  otherIncomeCents: number;
  otherExpensesCents: number;
  /** Court cost plus other expenses. */
  expensesCents: number;
  /** Collected plus other incomes, minus every expense. */
  profitCents: number;
}

export interface FinanceEntry {
  id: string;
  kind: FinanceEntryKind;
  description: string;
  amountCents: number;
}

export interface FinanceReport {
  rows: FinanceRow[];
  plansCents: number;
  /** Sign-ups, store, other incomes and plans. */
  collectedCents: number;
  courtCostCents: number;
  otherIncomeCents: number;
  otherExpensesCents: number;
  expensesCents: number;
  profitCents: number;
}

const sumKind = (entries: readonly FinanceEntry[], kind: FinanceEntryKind) =>
  entries.filter((entry) => entry.kind === kind).reduce((sum, entry) => sum + entry.amountCents, 0);

/** One event's money: what came in (sign-ups, store, other incomes) minus what went out. */
export function toFinanceRow(input: {
  event: {
    id: string;
    title: string;
    startsAt: Date;
    endsAt: Date | null;
    status: string;
    courtCostCents: number | null;
    financeEntries: FinanceEntry[];
  };
  registrationsCents: number;
  storeCents: number;
}): FinanceRow {
  const { event, registrationsCents, storeCents } = input;
  const collectedCents = registrationsCents + storeCents;
  const otherIncomeCents = sumKind(event.financeEntries, "income");
  const otherExpensesCents = sumKind(event.financeEntries, "expense");
  const expensesCents = (event.courtCostCents ?? 0) + otherExpensesCents;
  return {
    eventId: event.id,
    title: event.title,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    cancelled: event.status === "cancelled",
    registrationsCents,
    storeCents,
    collectedCents,
    courtCostCents: event.courtCostCents,
    entries: event.financeEntries,
    otherIncomeCents,
    otherExpensesCents,
    expensesCents,
    profitCents: collectedCents + otherIncomeCents - expensesCents,
  };
}

/** Totals of the period; plans sold count as income apart from any event. */
export function summarizeFinance(rows: FinanceRow[], plansCents: number): FinanceReport {
  const total = (pick: (row: FinanceRow) => number) =>
    rows.reduce((sum, row) => sum + pick(row), 0);
  const otherIncomeCents = total((row) => row.otherIncomeCents);
  const collectedCents = total((row) => row.collectedCents) + otherIncomeCents + plansCents;
  const expensesCents = total((row) => row.expensesCents);
  return {
    rows,
    plansCents,
    collectedCents,
    courtCostCents: total((row) => row.courtCostCents ?? 0),
    otherIncomeCents,
    otherExpensesCents: total((row) => row.otherExpensesCents),
    expensesCents,
    profitCents: collectedCents - expensesCents,
  };
}
