import { describe, expect, it } from "vitest";
import { rankRegistrants, type RegistrantRow } from "./registrant-ranking";

const row = (overrides: Partial<RegistrantRow>): RegistrantRow => ({
  userId: null,
  firstName: "Ana",
  lastName: "Paz",
  phone: null,
  ...overrides,
});

describe("rankRegistrants", () => {
  it("counts each person once per registration, most frequent first", () => {
    const ranking = rankRegistrants([
      row({ userId: "u1", firstName: "Leo", lastName: "Ruiz" }),
      row({ userId: "u2", firstName: "Ana" }),
      row({ userId: "u1", firstName: "Leo", lastName: "Ruiz" }),
      row({ userId: "u1", firstName: "Leo", lastName: "Ruiz" }),
    ]);
    expect(ranking).toEqual([
      { name: "Leo Ruiz", phone: null, timesRegistered: 3 },
      { name: "Ana Paz", phone: null, timesRegistered: 1 },
    ]);
  });

  it("groups players without an account by phone, then by name", () => {
    const ranking = rankRegistrants([
      row({ firstName: "Ana", phone: "+51987654321" }),
      row({ firstName: "Anita", phone: "+51987654321" }),
      row({ firstName: "Rosa", lastName: "Paz" }),
      row({ firstName: "rosa", lastName: "paz" }),
    ]);
    expect(ranking.map((person) => person.timesRegistered)).toEqual([2, 2]);
    expect(ranking[0]).toMatchObject({ name: "Ana Paz", phone: "+51987654321" });
  });

  it("breaks ties by name", () => {
    const ranking = rankRegistrants([row({ firstName: "Zoe" }), row({ firstName: "Bea" })]);
    expect(ranking.map((person) => person.name)).toEqual(["Bea Paz", "Zoe Paz"]);
  });
});
