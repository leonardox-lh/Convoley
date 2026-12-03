import { describe, expect, it } from "vitest";
import { lastExportDay, parseExportRange } from "./export-range";

describe("export date range", () => {
  it("accepts up to 3 months, whole days in Lima", () => {
    const range = parseExportRange("2026-09-01", "2026-12-01");
    expect(range).toEqual({
      ok: true,
      from: new Date("2026-09-01T05:00:00Z"),
      to: new Date("2026-12-02T05:00:00Z"),
    });
  });

  it("refuses more than 3 months", () => {
    expect(parseExportRange("2026-09-01", "2026-12-02")).toMatchObject({ ok: false });
  });

  it("refuses an end before the start and missing dates", () => {
    expect(parseExportRange("2026-12-10", "2026-12-01")).toMatchObject({ ok: false });
    expect(parseExportRange("", "2026-12-01")).toMatchObject({ ok: false });
    expect(parseExportRange(null, null)).toMatchObject({ ok: false });
  });

  it("clamps the 3-month limit to the end of shorter months", () => {
    expect(lastExportDay("2026-11-30")).toBe("2027-02-28");
  });
});
