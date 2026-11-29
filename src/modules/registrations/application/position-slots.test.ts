import { describe, expect, it } from "vitest";
import { PositionFullError, PositionRequiredError } from "../domain/errors";
import type { EventSeatInfo } from "../domain/registration";
import { makeAddPlayerManually } from "./add-player-manually";
import { makeEditOwnDetails, makeGetEditableOwnDetails } from "./edit-own-details";
import {
  fakeCredits,
  fakeEventSeats,
  fakeManualPayments,
  fakeRegistrationRepository,
  fakeTransactions,
  seatInfo,
  type StoredRegistration,
} from "./fakes";
import type { RegistrationListItem } from "./ports";
import { makeRegisterGuest } from "./register-guest";
import { makeRemoveRegistration } from "./remove-registration";

const NOW = new Date("2026-11-24T12:00:00Z");
// Two teams of 1 setter + 1 outside hitter: 4 seats.
const LINE_UP = seatInfo({ capacity: 4, positionSlots: { setter: 2, outside_hitter: 2 } });

const player = (name: string, position: StoredRegistration["position"]) => ({
  eventId: "evt-1",
  firstName: name,
  lastName: "Paz",
  phone: null,
  userId: null,
  position,
});

function seated(id: string, position: StoredRegistration["position"]): StoredRegistration {
  return { ...player(id, position), id, status: "pending_payment" };
}

function setup(event: EventSeatInfo, existing: StoredRegistration[] = []) {
  const { seats } = fakeEventSeats(event);
  const { repository, rows } = fakeRegistrationRepository(existing);
  const deps = {
    events: seats,
    registrations: repository,
    credits: fakeCredits().credits,
    transactions: fakeTransactions,
    now: () => NOW,
  };
  const list = {
    listByEvent: async () =>
      rows.map((row) => ({ teamNumber: null, ...row }) as unknown as RegistrationListItem),
  };
  return {
    rows,
    registerGuest: makeRegisterGuest({ ...deps, mercadoPago: { isEnabled: async () => false } }),
    addPlayerManually: makeAddPlayerManually({ ...deps, payments: fakeManualPayments().payments }),
    removeRegistration: makeRemoveRegistration(deps),
    editOwnDetails: makeEditOwnDetails({ ...deps, list }),
    getEditable: makeGetEditableOwnDetails({ ...deps, list }),
  };
}

describe("Cumplir posiciones: inscripción", () => {
  it("se inscribe en una posición con cupo libre", async () => {
    const { registerGuest } = setup(LINE_UP, [seated("a", "setter")]);
    const result = await registerGuest(player("Luz", "setter"));
    expect(result.status).toBe("pending_payment");
  });

  it("no deja inscribirse en una posición copada aunque queden cupos", async () => {
    const { registerGuest, rows } = setup(LINE_UP, [seated("a", "setter"), seated("b", "setter")]);
    await expect(registerGuest(player("Luz", "setter"))).rejects.toThrow(PositionFullError);
    expect(rows).toHaveLength(2);
  });

  it("pide elegir una posición de la estructura", async () => {
    const { registerGuest } = setup(LINE_UP);
    await expect(registerGuest(player("Luz", null))).rejects.toThrow(PositionRequiredError);
    await expect(registerGuest(player("Luz", "any"))).rejects.toThrow(PositionRequiredError);
    await expect(registerGuest(player("Luz", "libero"))).rejects.toThrow(PositionRequiredError);
  });

  it("sin estructura, cualquier posición (o ninguna) vale", async () => {
    const { registerGuest } = setup(seatInfo({ capacity: 4 }), [
      seated("a", "setter"),
      seated("b", "setter"),
    ]);
    expect((await registerGuest(player("Luz", "setter"))).status).toBe("pending_payment");
    expect((await registerGuest(player("Leo", null))).status).toBe("pending_payment");
  });

  it("el organizador también agrega solo en posiciones libres", async () => {
    const { addPlayerManually } = setup(LINE_UP, [seated("a", "setter"), seated("b", "setter")]);
    const add = (position: StoredRegistration["position"]) =>
      addPlayerManually({
        ...player("Sin cuenta", position),
        markPaid: false,
        organizerUserId: "o",
      });
    await expect(add("setter")).rejects.toThrow(PositionFullError);
    expect((await add("outside_hitter")).status).toBe("pending_payment");
  });
});

describe("Cumplir posiciones: lista de espera", () => {
  const fullLineUp = () =>
    setup({ ...LINE_UP, status: "full" }, [
      seated("s1", "setter"),
      seated("s2", "setter"),
      seated("p1", "outside_hitter"),
      seated("p2", "outside_hitter"),
    ]);

  it("al liberarse un cupo pasa el primero que espera esa posición", async () => {
    const { registerGuest, removeRegistration, rows } = fullLineUp();
    await registerGuest(player("PuntaEspera", "outside_hitter"));
    await registerGuest(player("ArmadorEspera", "setter"));

    await removeRegistration({ eventId: "evt-1", registrationId: "s1" });

    const statusOf = (name: string) => rows.find((row) => row.firstName === name)?.status;
    expect(statusOf("ArmadorEspera")).toBe("pending_payment");
    expect(statusOf("PuntaEspera")).toBe("waitlisted");
  });

  it("para esperar también hay que elegir una posición de la estructura", async () => {
    const { registerGuest } = fullLineUp();
    await expect(registerGuest(player("Luz", null))).rejects.toThrow(PositionRequiredError);
  });
});

describe("Cumplir posiciones: editar mis datos", () => {
  it("muestra las posiciones libres y no deja pasarse a una copada", async () => {
    const { editOwnDetails, getEditable } = setup(LINE_UP, [
      seated("a", "outside_hitter"),
      seated("s1", "setter"),
      seated("s2", "setter"),
    ]);
    expect((await getEditable("a"))?.positions).toEqual([
      { position: "setter", slots: 2, free: 0 },
      { position: "outside_hitter", slots: 2, free: 1 },
    ]);
    const details = { position: "setter", level: null, gender: null } as const;
    await expect(editOwnDetails({ registrationId: "a", details })).rejects.toThrow(
      PositionFullError,
    );
  });

  it("deja cambiar el nivel manteniendo su posición", async () => {
    const { editOwnDetails, rows } = setup(LINE_UP, [
      seated("s1", "setter"),
      seated("s2", "setter"),
    ]);
    await editOwnDetails({
      registrationId: "s1",
      details: { position: "setter", level: "advanced", gender: null },
    });
    expect(rows[0]!.level).toBe("advanced");
  });
});
