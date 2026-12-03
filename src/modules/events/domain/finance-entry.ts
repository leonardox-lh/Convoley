import { InvalidFinanceEntryError } from "./errors";

export const FINANCE_ENTRY_KINDS = ["income", "expense"] as const;
export type FinanceEntryKind = (typeof FINANCE_ENTRY_KINDS)[number];

export const MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH = 60;

export interface NewFinanceEntry {
  kind: FinanceEntryKind;
  description: string;
  amountCents: number;
}

/** An extra income or expense of an event: a positive amount and a short description. */
export function validateFinanceEntry(entry: NewFinanceEntry): NewFinanceEntry {
  const description = entry.description.trim();
  if (description === "" || description.length > MAX_FINANCE_ENTRY_DESCRIPTION_LENGTH) {
    throw new InvalidFinanceEntryError("description");
  }
  if (!Number.isInteger(entry.amountCents) || entry.amountCents <= 0) {
    throw new InvalidFinanceEntryError("amount");
  }
  return { ...entry, description };
}
