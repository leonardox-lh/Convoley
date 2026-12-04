import { describe, expect, it } from "vitest";
import { NotADemoClubError } from "../domain/errors";
import type { DemoClubLookup, DemoSeeder } from "./ports";
import { makeResetDemoClub } from "./reset-demo-club";

function setUp(clubs: Record<string, { slug: string; isDemo: boolean }>) {
  const resets: string[] = [];
  const lookup: DemoClubLookup = { find: async (clubId) => clubs[clubId] ?? null };
  const seeder: DemoSeeder = { reset: async (slug) => void resets.push(slug) };
  return { resets, resetDemoClub: makeResetDemoClub({ clubs: lookup, seeder }) };
}

describe("Restaurar demo", () => {
  it("resets the club marked as demo", async () => {
    const { resets, resetDemoClub } = setUp({ c1: { slug: "clubdemo", isDemo: true } });
    await resetDemoClub("c1");
    expect(resets).toEqual(["clubdemo"]);
  });

  it("refuses a club that isn't marked as demo and leaves it untouched", async () => {
    const { resets, resetDemoClub } = setUp({ c1: { slug: "miclub", isDemo: false } });
    await expect(resetDemoClub("c1")).rejects.toThrow(NotADemoClubError);
    expect(resets).toEqual([]);
  });

  it("refuses a club that doesn't exist", async () => {
    const { resetDemoClub } = setUp({});
    await expect(resetDemoClub("missing")).rejects.toThrow(NotADemoClubError);
  });
});
