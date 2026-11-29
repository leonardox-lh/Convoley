import { describe, expect, it } from "vitest";
import { EventNotOpenError, PositionFullError, RegistrationNotFoundError } from "../domain/errors";
import type { EventSeatInfo } from "../domain/registration";
import { makeEditPlayerDetails } from "./edit-player-details";
import {
  fakeEventSeats,
  fakeRegistrationRepository,
  fakeTransactions,
  seatInfo,
  type StoredRegistration,
} from "./fakes";

function stored(id: string, overrides: Partial<StoredRegistration> = {}) {
  return {
    id,
    eventId: "evt-1",
    status: "paid",
    firstName: "Ana",
    lastName: id,
    phone: null,
    userId: null,
    position: "setter",
    level: "beginner",
    gender: "female",
    ...overrides,
  } as StoredRegistration;
}

function setup(rowsIn: StoredRegistration[], event: EventSeatInfo = seatInfo()) {
  const { repository, rows } = fakeRegistrationRepository(rowsIn);
  const edit = makeEditPlayerDetails({
    events: fakeEventSeats(event).seats,
    registrations: repository,
    transactions: fakeTransactions,
  });
  return { rows, edit };
}

// Two setters and two middle blockers in the whole event.
const LINE_UP = seatInfo({ positionSlots: { setter: 2, middle_blocker: 2 } });

describe("el organizador edita la posición y el nivel de un inscrito", () => {
  it("cambia posición y nivel, y deja su género y su lugar en la lista", async () => {
    const { rows, edit } = setup([stored("a"), stored("b")]);
    await edit({
      eventId: "evt-1",
      registrationId: "a",
      details: { position: "middle_blocker", level: "advanced" },
    });
    expect(rows[0]).toMatchObject({
      position: "middle_blocker",
      level: "advanced",
      gender: "female",
      status: "paid",
    });
    expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
  });

  it("con cupo, no lo pasa a una posición completa; en espera, sí", async () => {
    const { rows, edit } = setup(
      [
        stored("a", { position: "middle_blocker" }),
        stored("b"),
        stored("c"),
        stored("d", { position: "middle_blocker", status: "waitlisted" }),
      ],
      LINE_UP,
    );
    await expect(
      edit({ eventId: "evt-1", registrationId: "a", details: { position: "setter", level: null } }),
    ).rejects.toBeInstanceOf(PositionFullError);
    await edit({
      eventId: "evt-1",
      registrationId: "d",
      details: { position: "setter", level: null },
    });
    expect(rows[3]!.position).toBe("setter");
  });

  it("deja mantener su posición aunque esa posición tenga más inscritos que cupos", async () => {
    const { rows, edit } = setup([stored("a"), stored("b"), stored("c")], LINE_UP);
    await edit({
      eventId: "evt-1",
      registrationId: "c",
      details: { position: "setter", level: "advanced" },
    });
    expect(rows[2]!.level).toBe("advanced");
  });

  it("no edita inscripciones de otra convocatoria, quitadas o de una convocatoria cancelada", async () => {
    const { edit } = setup([
      stored("a", { eventId: "otra" }),
      stored("b", { status: "cancelled" }),
    ]);
    const details = { position: null, level: null };
    await expect(edit({ eventId: "evt-1", registrationId: "a", details })).rejects.toBeInstanceOf(
      RegistrationNotFoundError,
    );
    await expect(edit({ eventId: "evt-1", registrationId: "b", details })).rejects.toBeInstanceOf(
      RegistrationNotFoundError,
    );
    const cancelled = setup([stored("a")], seatInfo({ status: "cancelled" }));
    await expect(
      cancelled.edit({ eventId: "evt-1", registrationId: "a", details }),
    ).rejects.toBeInstanceOf(EventNotOpenError);
  });
});
