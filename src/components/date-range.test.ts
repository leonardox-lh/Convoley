import { describe, expect, it } from "vitest";
import { nextRange } from "./date-time-pickers";

describe("range calendar taps", () => {
  it("the first tap starts the range and the second ends it", () => {
    const started = nextRange({ from: "", to: "" }, "2026-12-03");
    expect(started).toEqual({ from: "2026-12-03", to: "" });
    expect(nextRange(started, "2026-12-20")).toEqual({ from: "2026-12-03", to: "2026-12-20" });
  });

  it("the same day twice is a one-day range", () => {
    expect(nextRange({ from: "2026-12-03", to: "" }, "2026-12-03")).toEqual({
      from: "2026-12-03",
      to: "2026-12-03",
    });
  });

  it("a tap before the start, or on a finished range, starts again", () => {
    expect(nextRange({ from: "2026-12-03", to: "" }, "2026-12-01")).toEqual({
      from: "2026-12-01",
      to: "",
    });
    expect(nextRange({ from: "2026-12-01", to: "2026-12-31" }, "2026-12-10")).toEqual({
      from: "2026-12-10",
      to: "",
    });
  });
});
