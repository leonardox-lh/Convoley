import { describe, expect, it } from "vitest";
import { courtLayout } from "./court-layout";

const zonesOf = (layout: ReturnType<typeof courtLayout>) =>
  Object.fromEntries(layout.onCourt.map(({ zone, position }) => [zone, position]));

describe("posiciones en la cancha", () => {
  it("clásico: puntas a la izquierda, centrales al medio, armador y opuesto a la derecha", () => {
    const layout = courtLayout({ setter: 1, outside_hitter: 2, middle_blocker: 2, opposite: 1 });
    expect(zonesOf(layout)).toEqual({
      1: "setter",
      2: "opposite",
      3: "middle_blocker",
      4: "outside_hitter",
      5: "outside_hitter",
      6: "middle_blocker",
    });
    expect(layout.bench).toEqual([]);
  });

  it("el líbero va a la banca", () => {
    const layout = courtLayout({
      setter: 1,
      outside_hitter: 2,
      middle_blocker: 2,
      opposite: 1,
      libero: 1,
    });
    expect(layout.onCourt).toHaveLength(6);
    expect(layout.bench).toEqual(["libero"]);
  });

  it("6-2: los dos armadores a la derecha (1 y 2)", () => {
    const layout = courtLayout({ setter: 2, outside_hitter: 2, middle_blocker: 2 });
    expect(zonesOf(layout)).toMatchObject({ 1: "setter", 2: "setter" });
  });

  it("lo que no cabe en sus zonas ocupa una libre, y si no hay, la banca", () => {
    const layout = courtLayout({ middle_blocker: 3, setter: 1, opposite: 1, outside_hitter: 3 });
    expect(layout.onCourt).toHaveLength(6);
    expect(layout.bench).toHaveLength(2);
  });
});
