import { describe, expect, it } from "vitest";
import { buildPlanHistory } from "./plan-history";

const event = (id: string, day: string, clubId = "club-1") => ({
  id,
  clubId,
  title: `Convocatoria ${id}`,
  startsAt: new Date(`2026-12-${day}T00:00:00Z`),
  endsAt: null,
});

describe("HU-51: historial del jugador con plan", () => {
  it("lista sus convocatorias del club, de la más nueva a la más antigua", () => {
    const history = buildPlanHistory({
      clubId: "club-1",
      registrations: [
        { id: "r1", eventId: "e1", status: "paid", checkedInAt: null },
        { id: "r2", eventId: "e2", status: "pending_payment", checkedInAt: null },
        { id: "r3", eventId: "other-club", status: "paid", checkedInAt: null },
      ],
      events: [event("e1", "05"), event("e2", "12"), event("other-club", "20", "club-2")],
      uses: [],
    });
    expect(history.map((entry) => entry.registrationId)).toEqual(["r2", "r1"]);
  });

  it("marca las pagadas con este plan, con sus fechas, y las que tienen check-in", () => {
    const [longOne, normal] = buildPlanHistory({
      clubId: "club-1",
      registrations: [
        { id: "r1", eventId: "e1", status: "paid", checkedInAt: null },
        {
          id: "r2",
          eventId: "e2",
          status: "paid",
          checkedInAt: new Date("2026-12-12T00:10:00Z"),
        },
      ],
      events: [event("e1", "05"), event("e2", "12")],
      uses: [{ registrationId: "r2", credits: 2 }],
    });
    expect(longOne).toMatchObject({
      registrationId: "r2",
      eventId: "e2",
      planCredits: 2,
      attended: true,
    });
    expect(normal).toMatchObject({ registrationId: "r1", planCredits: null, attended: false });
  });
});
