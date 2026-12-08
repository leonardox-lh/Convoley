import { describe, expect, it } from "vitest";
import { buildPlanHistory } from "./plan-history";

const event = (id: string, day: string, clubId = "club-1") => ({
  id,
  clubId,
  title: `Convocatoria ${id}`,
  startsAt: new Date(`2026-12-${day}T00:00:00Z`),
  endsAt: null,
});

describe("HU-51: historial del plan", () => {
  it("lista solo las convocatorias del club pagadas con este plan, de la más nueva a la más antigua", () => {
    const history = buildPlanHistory({
      clubId: "club-1",
      registrations: [
        { id: "r1", eventId: "e1", status: "paid", checkedInAt: null },
        { id: "r2", eventId: "e2", status: "paid", checkedInAt: null },
        { id: "r3", eventId: "e3", status: "paid", checkedInAt: null },
        { id: "r4", eventId: "other-club", status: "paid", checkedInAt: null },
      ],
      events: [
        event("e1", "05"),
        event("e2", "12"),
        event("e3", "19"),
        event("other-club", "20", "club-2"),
      ],
      // r2 was paid with money: it isn't part of the plan's history.
      uses: [
        { registrationId: "r1", credits: 1 },
        { registrationId: "r3", credits: 1 },
        { registrationId: "r4", credits: 1 },
      ],
    });
    expect(history.map((entry) => entry.registrationId)).toEqual(["r3", "r1"]);
  });

  it("dice cuántas fechas usó cada una y si asistió", () => {
    const [entry] = buildPlanHistory({
      clubId: "club-1",
      registrations: [
        {
          id: "r1",
          eventId: "e1",
          status: "paid",
          checkedInAt: new Date("2026-12-05T00:10:00Z"),
        },
      ],
      events: [event("e1", "05")],
      uses: [{ registrationId: "r1", credits: 2 }],
    });
    expect(entry).toMatchObject({ eventId: "e1", planCredits: 2, attended: true });
  });
});
