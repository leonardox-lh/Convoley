import { describe, expect, test } from "vitest";
import type { ClubEventInput } from "../domain/club-event";
import { ClubEventInPastError, ClubEventNotFoundError } from "../domain/errors";
import {
  makeCreateClubEvent,
  makeDeleteClubEvent,
  makeSetClubEventPoster,
  makeUpdateClubEvent,
} from "./club-events";
import type { ClubEventRepository, StoredClubEvent } from "./ports";

const NOW = new Date("2026-12-01T15:00:00Z");
const poster = { bytes: new Uint8Array([1]), contentType: "image/jpeg" };
const event: ClubEventInput = {
  title: "Torneo",
  kind: "tournament",
  customKind: null,
  startsAt: new Date("2026-12-20T14:00:00Z"),
  endsAt: new Date("2026-12-20T22:00:00Z"),
  venueName: "Coliseo",
  mapsUrl: null,
  contactPhone: null,
  description: null,
};

function setup() {
  const rows: StoredClubEvent[] = [];
  const uploads: string[] = [];
  const clubEvents: ClubEventRepository = {
    async create(clubId, input, posterKey) {
      const row = { id: `e${rows.length + 1}`, clubId, ...input, posterKey };
      rows.push(row);
      return { id: row.id };
    },
    find: async (clubId, id) => rows.find((row) => row.id === id && row.clubId === clubId) ?? null,
    async update(id, input) {
      Object.assign(
        rows.find((candidate) => candidate.id === id)!,
        input,
      );
    },
    async setPoster(id, posterKey) {
      rows.find((candidate) => candidate.id === id)!.posterKey = posterKey;
    },
    async delete(id) {
      rows.splice(
        rows.findIndex((row) => row.id === id),
        1,
      );
    },
  };
  const posters = {
    async save(clubSlug: string) {
      uploads.push(clubSlug);
      return `poster-${uploads.length}`;
    },
  };
  const deps = { clubEvents, posters, now: () => NOW };
  return {
    rows,
    uploads,
    create: makeCreateClubEvent(deps),
    update: makeUpdateClubEvent(deps),
    setPoster: makeSetClubEventPoster(deps),
    remove: makeDeleteClubEvent(deps),
  };
}

describe("eventos del club: casos de uso", () => {
  test("crea el evento con su afiche", async () => {
    const { create, rows } = setup();
    await create({ clubId: "c1", clubSlug: "sora", event, poster });
    expect(rows[0]).toMatchObject({ clubId: "c1", title: "Torneo", posterKey: "poster-1" });
  });

  test("un evento en el pasado no sube el afiche", async () => {
    const { create, uploads } = setup();
    const past = { ...event, startsAt: new Date("2026-11-01T14:00:00Z") };
    await expect(create({ clubId: "c1", clubSlug: "sora", event: past, poster })).rejects.toThrow(
      ClubEventInPastError,
    );
    expect(uploads).toEqual([]);
  });

  test("editar sin afiche nuevo conserva el actual", async () => {
    const { create, update, rows } = setup();
    const { id } = await create({ clubId: "c1", clubSlug: "sora", event, poster });
    await update({
      clubId: "c1",
      clubEventId: id,
      event: { ...event, title: "Copa" },
    });
    expect(rows[0]).toMatchObject({ title: "Copa", posterKey: "poster-1" });
  });

  test("editar el lugar de un evento que ya empezó está permitido", async () => {
    const { rows, update } = setup();
    const started = { ...event, startsAt: new Date("2026-12-01T14:00:00Z") };
    rows.push({ id: "e1", clubId: "c1", ...started, posterKey: null });
    await update({
      clubId: "c1",
      clubEventId: "e1",
      event: { ...started, venueName: "Otro coliseo" },
    });
    expect(rows[0].venueName).toBe("Otro coliseo");
  });

  test("no edita ni elimina eventos de otro club", async () => {
    const { create, update, remove, rows } = setup();
    const { id } = await create({ clubId: "c1", clubSlug: "sora", event, poster: null });
    await expect(update({ clubId: "c2", clubEventId: id, event })).rejects.toThrow(
      ClubEventNotFoundError,
    );
    await expect(remove({ clubId: "c2", clubEventId: id })).rejects.toThrow(ClubEventNotFoundError);
    expect(rows).toHaveLength(1);
  });

  test("cambia el afiche o lo quita", async () => {
    const { create, setPoster, rows } = setup();
    const { id } = await create({ clubId: "c1", clubSlug: "sora", event, poster });
    await setPoster({ clubId: "c1", clubSlug: "sora", clubEventId: id, poster });
    expect(rows[0].posterKey).toBe("poster-2");
    await setPoster({ clubId: "c1", clubSlug: "sora", clubEventId: id, poster: null });
    expect(rows[0].posterKey).toBeNull();
  });

  test("no cambia el afiche de un evento de otro club", async () => {
    const { create, setPoster, uploads, rows } = setup();
    const { id } = await create({ clubId: "c1", clubSlug: "sora", event, poster: null });
    await expect(
      setPoster({ clubId: "c2", clubSlug: "otro", clubEventId: id, poster }),
    ).rejects.toThrow(ClubEventNotFoundError);
    expect(uploads).toEqual([]);
    expect(rows[0].posterKey).toBeNull();
  });

  test("elimina el evento", async () => {
    const { create, remove, rows } = setup();
    const { id } = await create({ clubId: "c1", clubSlug: "sora", event, poster: null });
    await remove({ clubId: "c1", clubEventId: id });
    expect(rows).toEqual([]);
  });
});
