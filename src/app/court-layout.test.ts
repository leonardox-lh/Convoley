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

  it("si las seis zonas están llenas, el líbero va a la banca", () => {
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

  it("los líberos llenan las zonas vacías de atrás", () => {
    const layout = courtLayout({
      setter: 1,
      outside_hitter: 1,
      middle_blocker: 1,
      opposite: 1,
      libero: 2,
    });
    expect(zonesOf(layout)).toMatchObject({ 5: "libero", 6: "libero" });
    expect(layout.onCourt).toHaveLength(6);
    expect(layout.bench).toEqual([]);
  });

  it("5 contra 5: los cinco en cancha, con el líbero atrás", () => {
    const layout = courtLayout({
      setter: 1,
      outside_hitter: 1,
      middle_blocker: 1,
      opposite: 1,
      libero: 1,
    });
    expect(layout.onCourt).toHaveLength(5);
    expect(zonesOf(layout)).toMatchObject({ 5: "libero" });
    expect(layout.bench).toEqual([]);
  });

  it("el líbero nunca juega adelante", () => {
    const layout = courtLayout({ setter: 1, opposite: 1, outside_hitter: 1, libero: 4 });
    expect(layout.onCourt.filter((p) => p.position === "libero").map((p) => p.zone)).toEqual([
      5, 6,
    ]);
    expect(layout.bench).toEqual(["libero", "libero"]);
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
