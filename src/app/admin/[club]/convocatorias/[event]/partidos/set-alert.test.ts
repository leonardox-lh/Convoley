import { describe, expect, it } from "vitest";
import { setAlert } from "./set-alert";

describe("setAlert", () => {
  it("is quiet early in the set and when tied", () => {
    expect(setAlert([10, 8])).toBeNull();
    expect(setAlert([24, 24])).toBeNull();
  });

  it("marks set point for the team that would win with the next point", () => {
    expect(setAlert([24, 20])).toEqual({ kind: "setPoint", team: 0 });
    expect(setAlert([23, 24])).toEqual({ kind: "setPoint", team: 1 });
    expect(setAlert([26, 25])).toEqual({ kind: "setPoint", team: 0 });
  });

  it("marks the set won at 25 with a two-point lead, also in deuce", () => {
    expect(setAlert([25, 14])).toEqual({ kind: "setWon", team: 0 });
    expect(setAlert([24, 26])).toEqual({ kind: "setWon", team: 1 });
  });

  it("is not won at 25 with only a one-point lead", () => {
    expect(setAlert([25, 24])).toEqual({ kind: "setPoint", team: 0 });
  });
});
