import { describe, expect, it } from "vitest";
import {
  EventNotFoundError,
  FinanceEntryNotFoundError,
  InvalidFinanceEntryError,
} from "../domain/errors";
import type { NewFinanceEntry } from "../domain/finance-entry";
import { makeAddFinanceEntry, makeRemoveFinanceEntry } from "./finance-entries";
import type { ClubSummary, FinanceEntryWriter } from "./ports";

const CLUB: ClubSummary = { id: "club-1", slug: "sora", name: "Sora", communities: [] };
const EVENT_ID = "ev123";

function setup() {
  const stored: { id: string; clubId: string; eventId: string; entry: NewFinanceEntry }[] = [];
  const entries: FinanceEntryWriter = {
    async add(clubId, eventId, entry) {
      if (clubId !== CLUB.id || eventId !== EVENT_ID) return false;
      stored.push({ id: `e${stored.length + 1}`, clubId, eventId, entry });
      return true;
    },
    async remove(clubId, entryId) {
      const index = stored.findIndex((row) => row.id === entryId && row.clubId === clubId);
      if (index === -1) return false;
      stored.splice(index, 1);
      return true;
    },
  };
  const deps = {
    clubs: { findBySlug: async (slug: string) => (slug === CLUB.slug ? CLUB : null) },
    entries,
  };
  return {
    stored,
    add: makeAddFinanceEntry(deps),
    remove: makeRemoveFinanceEntry(deps),
  };
}

describe("extra incomes and expenses of an event", () => {
  it("adds any number of expenses and incomes, trimming the description", async () => {
    const { stored, add } = setup();
    await add({
      clubSlug: "sora",
      eventId: EVENT_ID,
      entry: { kind: "expense", description: "  Pelotas ", amountCents: 4500 },
    });
    await add({
      clubSlug: "sora",
      eventId: EVENT_ID,
      entry: { kind: "expense", description: "Árbitro", amountCents: 3000 },
    });
    await add({
      clubSlug: "sora",
      eventId: EVENT_ID,
      entry: { kind: "income", description: "Auspicio", amountCents: 10000 },
    });

    expect(stored.map((row) => row.entry)).toEqual([
      { kind: "expense", description: "Pelotas", amountCents: 4500 },
      { kind: "expense", description: "Árbitro", amountCents: 3000 },
      { kind: "income", description: "Auspicio", amountCents: 10000 },
    ]);
  });

  it.each([0, -100, 12.5])("rejects an amount of %s cents", async (amountCents) => {
    const { add } = setup();
    await expect(
      add({
        clubSlug: "sora",
        eventId: EVENT_ID,
        entry: { kind: "income", description: "Auspicio", amountCents },
      }),
    ).rejects.toBeInstanceOf(InvalidFinanceEntryError);
  });

  it.each(["", "   ", "x".repeat(61)])("rejects the description %j", async (description) => {
    const { add } = setup();
    await expect(
      add({
        clubSlug: "sora",
        eventId: EVENT_ID,
        entry: { kind: "expense", description, amountCents: 100 },
      }),
    ).rejects.toBeInstanceOf(InvalidFinanceEntryError);
  });

  it("does not add to an event of another club", async () => {
    const { add } = setup();
    await expect(
      add({
        clubSlug: "sora",
        eventId: "other",
        entry: { kind: "expense", description: "Pelotas", amountCents: 100 },
      }),
    ).rejects.toBeInstanceOf(EventNotFoundError);
  });

  it("removes an entry of the club and refuses unknown ones", async () => {
    const { stored, add, remove } = setup();
    await add({
      clubSlug: "sora",
      eventId: EVENT_ID,
      entry: { kind: "expense", description: "Pelotas", amountCents: 100 },
    });

    await remove({ clubSlug: "sora", entryId: "e1" });

    expect(stored).toEqual([]);
    await expect(remove({ clubSlug: "sora", entryId: "e1" })).rejects.toBeInstanceOf(
      FinanceEntryNotFoundError,
    );
  });
});
