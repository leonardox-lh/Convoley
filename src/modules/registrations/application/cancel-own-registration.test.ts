import { describe, expect, it } from "vitest";
import { makeCancelOwnRegistration } from "./cancel-own-registration";
import {
  fakeCredits,
  fakeEventSeats,
  fakeRegistrationRepository,
  fakeTransactions,
  seatInfo,
  type StoredRegistration,
} from "./fakes";

// Event on Dec 5 at 00:00 UTC; with a 24-hour policy the deadline is Dec 4 at 00:00.
const DEADLINE_HOURS = 24;
const BEFORE_DEADLINE = new Date("2026-12-03T12:00:00Z");
const AFTER_DEADLINE = new Date("2026-12-04T12:00:00Z");

const paidWithPlan = {
  id: "reg-1",
  eventId: "evt-1",
  status: "paid",
  firstName: "Ana",
  lastName: "Perez",
  phone: null,
  userId: "user-1",
} as StoredRegistration;

function setup(now: Date) {
  const { seats } = fakeEventSeats(seatInfo());
  const { repository, rows } = fakeRegistrationRepository([{ ...paidWithPlan }]);
  const fake = fakeCredits();
  fake.used.push(paidWithPlan.id);
  const cancelOwnRegistration = makeCancelOwnRegistration({
    events: seats,
    registrations: repository,
    credits: fake.credits,
    policies: { deadlineHours: async () => DEADLINE_HOURS },
    transactions: fakeTransactions,
    now: () => now,
  });
  return { cancel: () => cancelOwnRegistration(paidWithPlan.id), rows, ...fake };
}

describe("cancelar una inscripción pagada con plan", () => {
  it("a tiempo: la fecha vuelve al plan", async () => {
    const { cancel, returned, forfeited } = setup(BEFORE_DEADLINE);
    expect(await cancel()).toBe("returned");
    expect(returned).toEqual(["reg-1"]);
    expect(forfeited).toEqual([]);
  });

  // Signing up again reuses this registration: a leftover use would block paying it again.
  it("tarde: la fecha se pierde y su uso se olvida, para poder pagar de nuevo al reinscribirse", async () => {
    const { cancel, returned, forfeited, rows } = setup(AFTER_DEADLINE);
    expect(await cancel()).toBe("forfeited");
    expect(returned).toEqual([]);
    expect(forfeited).toEqual(["reg-1"]);
    expect(rows[0]?.status).toBe("cancelled");
  });
});
