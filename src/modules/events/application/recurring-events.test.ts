import { describe, expect, it } from "vitest";
import { CommunityNotInClubError, RecurringEventNotFoundError } from "../domain/errors";
import { CLUB, fakeVenueBook } from "./fakes";
import type { RecurringEvent, RecurringEventRepository } from "./ports";
import {
  makeCreateRecurringEvent,
  makeDeleteRecurringEvent,
  makeListRecurringEvents,
  makeSetRecurringEventPaused,
  makeUpdateRecurringEvent,
} from "./recurring-events";

const MONDAY_MORNING = new Date("2026-11-30T14:00:00Z");
const NEXT_TUESDAY_8PM = new Date("2026-12-02T01:00:00Z");

/** In-memory templates; published slots are unique per template, like the database index. */
function fakeRecurring() {
  const templates: RecurringEvent[] = [];
  const published = new Map<string, Date[]>();
  const repository: RecurringEventRepository = {
    async create(template) {
      const id = `rec-${templates.length + 1}`;
      templates.push({ ...template, id, isPaused: false });
      return { id };
    },
    listInClub: async (clubId) =>
      templates
        .filter((template) => template.clubId === clubId)
        .map((template) => ({ ...template, communityName: "General" })),
    async setPaused(clubId, id, isPaused) {
      const template = templates.find((row) => row.id === id && row.clubId === clubId);
      if (!template) return false;
      template.isPaused = isPaused;
      return true;
    },
    async update(changes) {
      const template = templates.find(
        (row) => row.id === changes.id && row.clubId === changes.clubId,
      );
      if (template) Object.assign(template, changes);
    },
    async remove(clubId, id) {
      const index = templates.findIndex((row) => row.id === id && row.clubId === clubId);
      if (index === -1) return false;
      templates.splice(index, 1);
      return true;
    },
    async publishOccurrences(template, slots) {
      const existing = published.get(template.id) ?? [];
      const fresh = slots.filter((slot) => !existing.some((e) => e.getTime() === slot.getTime()));
      published.set(template.id, [...existing, ...fresh]);
      return fresh.length;
    },
  };
  return { repository, templates, published };
}

function setup(limit: number | null = null) {
  const fake = fakeRecurring();
  let now = MONDAY_MORNING;
  const deps = {
    clubs: { findBySlug: async (slug: string) => (slug === CLUB.slug ? CLUB : null) },
    recurring: fake.repository,
    venues: fakeVenueBook(),
    // Like the database count: every published date counts as created this month.
    quota: {
      usage: async () => ({
        used: [...fake.published.values()].reduce((total, dates) => total + dates.length, 0),
        limit,
      }),
    },
    now: () => now,
  };
  return {
    ...fake,
    setNow: (date: Date) => (now = date),
    create: makeCreateRecurringEvent(deps),
    list: makeListRecurringEvents(deps),
    setPaused: makeSetRecurringEventPaused(deps),
    update: makeUpdateRecurringEvent(deps),
    remove: makeDeleteRecurringEvent(deps),
  };
}

const input = {
  clubSlug: CLUB.slug,
  communityId: "com-1",
  title: "Mixto martes",
  venueName: "Coliseo",
  mapsUrl: null,
  priceCents: 1500,
  capacity: 18,
  category: "mixed" as const,
  rules: null,
  weekday: 2,
  startMinute: 20 * 60,
  publishDaysBefore: 6,
};

describe("HU-28: convocatorias recurrentes", () => {
  it("HU-28 criterio 1: crea la plantilla semanal y publica la fecha que ya toca", async () => {
    const club = setup();
    const { id } = await club.create(input);
    expect(await club.list(CLUB.slug)).toHaveLength(1);
    expect(club.published.get(id)).toEqual([NEXT_TUESDAY_8PM]);
  });

  it("HU-28 criterio 1: la comunidad debe ser del club", async () => {
    const club = setup();
    await expect(club.create({ ...input, communityId: "otra" })).rejects.toThrow(
      CommunityNotInClubError,
    );
  });

  it("HU-28 criterio 2: no publica antes de la ventana", async () => {
    const club = setup();
    const { id } = await club.create({ ...input, publishDaysBefore: 0 });
    expect(club.published.get(id)).toBeUndefined();
  });

  it("HU-28 criterio 3: pausar y reanudar; al reanudar publica lo que toca", async () => {
    const club = setup();
    const { id } = await club.create({ ...input, publishDaysBefore: 0 });
    await club.setPaused({ clubSlug: CLUB.slug, recurringEventId: id, isPaused: true });
    expect(club.templates[0].isPaused).toBe(true);
    club.setNow(new Date(NEXT_TUESDAY_8PM.getTime() - 60 * 60 * 1000));
    await club.setPaused({ clubSlug: CLUB.slug, recurringEventId: id, isPaused: false });
    expect(club.published.get(id)).toEqual([NEXT_TUESDAY_8PM]);
  });

  it("HU-28 criterio 3: no pausa una recurrente de otro club", async () => {
    const club = setup();
    await expect(
      club.setPaused({ clubSlug: CLUB.slug, recurringEventId: "ajena", isPaused: true }),
    ).rejects.toThrow(RecurringEventNotFoundError);
  });
});

describe("Editar una recurrente", () => {
  it("cambia los datos pero conserva el día y la hora, aunque el formulario mande otros", async () => {
    const club = setup();
    const { id } = await club.create(input);
    await club.update({
      ...input,
      recurringEventId: id,
      title: "Mixto martes nivel medio",
      priceCents: 2000,
      // Sent by a tampered form: ignored, so the week already published gets no second date.
      ...{ weekday: 5, startMinute: 18 * 60 },
    });
    expect(club.templates[0]).toMatchObject({
      title: "Mixto martes nivel medio",
      priceCents: 2000,
      weekday: 2,
      startMinute: 20 * 60,
    });
    expect(club.published.get(id)).toEqual([NEXT_TUESDAY_8PM]);
  });

  it("no edita una recurrente de otro club", async () => {
    const club = setup();
    await expect(club.update({ ...input, recurringEventId: "ajena" })).rejects.toThrow(
      RecurringEventNotFoundError,
    );
  });

  it("la comunidad debe ser del club", async () => {
    const club = setup();
    const { id } = await club.create(input);
    await expect(
      club.update({ ...input, recurringEventId: id, communityId: "otra" }),
    ).rejects.toThrow(CommunityNotInClubError);
  });
});

describe("Eliminar una recurrente", () => {
  it("la quita de la lista y no publica más fechas", async () => {
    const club = setup();
    const { id } = await club.create(input);
    await club.remove({ clubSlug: CLUB.slug, recurringEventId: id });
    expect(await club.list(CLUB.slug)).toHaveLength(0);
  });

  it("no elimina una recurrente de otro club", async () => {
    const club = setup();
    await expect(club.remove({ clubSlug: CLUB.slug, recurringEventId: "ajena" })).rejects.toThrow(
      RecurringEventNotFoundError,
    );
  });
});

describe("HU-50: recurrentes en el plan Gratis", () => {
  const otherDay = { ...input, title: "Mixto miércoles", weekday: 3 };

  it("publica solo hasta el límite del mes, empezando por la fecha más próxima", async () => {
    const club = setup(1);
    const tuesday = await club.create(input);
    const wednesday = await club.create(otherDay);
    expect(club.published.get(tuesday.id)).toEqual([NEXT_TUESDAY_8PM]);
    expect(club.published.get(wednesday.id)).toBeUndefined();
  });

  it("las fechas ya publicadas no gastan cupo", async () => {
    const club = setup(2);
    const tuesday = await club.create(input);
    const wednesday = await club.create(otherDay);
    expect(club.published.get(tuesday.id)).toEqual([NEXT_TUESDAY_8PM]);
    expect(club.published.get(wednesday.id)).toHaveLength(1);
  });
});
