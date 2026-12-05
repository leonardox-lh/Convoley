import { ImageResponse } from "next/og";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { buildRoster } from "@/modules/registrations/domain/roster";
import { listImageLayout, type ListImageFormat } from "./image-layout";
import type { FlyerStyle } from "../flyer/flyer-styles";
import { ListImage, rosterLines } from "./list-image";
import { posterLook } from "./poster-style";

const PNG_SIGNATURE = [137, 80, 78, 71];

const registrations = Array.from({ length: 22 }, (_, index) => ({
  firstName: `Jugadora${index + 1}`,
  lastName: "Pérez",
  status:
    index < 18
      ? index % 3 === 0
        ? ("paid" as const)
        : ("pending_payment" as const)
      : ("waitlisted" as const),
  createdAt: new Date(Date.UTC(2026, 11, 1, 10, index)),
}));

async function render(format: ListImageFormat, style: FlyerStyle = "electrico") {
  const roster = buildRoster(registrations);
  const layout = listImageLayout(format, 18 + roster.waitlist.length + 1);
  const response = new ImageResponse(
    createElement(ListImage, {
      clubName: "Vóley Miraflores",
      title: "Martes mixto",
      when: "Martes, 1 de diciembre de 2026, 8:00 p. m.",
      primary: "#1d4ed8",
      secondary: "#facc15",
      logo: null,
      look: posterLook(style, "#1d4ed8", "#facc15"),
      roster,
      capacity: 18,
      layout,
    }),
    { width: layout.width, height: layout.height },
  );
  return new Uint8Array(await response.arrayBuffer());
}

describe("HU-16: la imagen de la lista se genera como PNG", () => {
  it.each(["cuadrado", "historia"] as const)("HU-16: formato %s", async (format) => {
    const png = await render(format);
    expect([...png.slice(0, 4)]).toEqual(PNG_SIGNATURE);
  });

  it.each(["balon", "cancha"] as const)("en el estilo %s", async (style) => {
    const png = await render("historia", style);
    expect([...png.slice(0, 4)]).toEqual(PNG_SIGNATURE);
  });
});

describe("Cumplir posiciones: la lista agrupa por posición", () => {
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute));
  const roster = buildRoster([
    {
      firstName: "Ana",
      lastName: "",
      status: "paid",
      createdAt: at(1),
      position: "outside_hitter",
    },
    {
      firstName: "Bea",
      lastName: "",
      status: "pending_payment",
      createdAt: at(2),
      position: "setter",
    },
    {
      firstName: "Cris",
      lastName: "",
      status: "pending_payment",
      createdAt: at(3),
      position: null,
    },
    { firstName: "Dani", lastName: "", status: "waitlisted", createdAt: at(4), position: "setter" },
  ]);

  it("ordena por posición, deja los cupos libres de cada una y los de fuera al final", () => {
    const lines = rosterLines(roster, 4, { setter: 1, outside_hitter: 2 });
    expect(lines.map((l) => [l.label, l.position, l.name])).toEqual([
      ["1", "Armador", "Bea"],
      ["2", "Punta", "Ana"],
      ["3", "Punta", "Cupo libre"],
      ["4", "—", "Cris"],
      ["", undefined, "EN ESPERA"],
      ["E1", "Armador", "Dani"],
    ]);
  });

  it("sin estructura, sin columna de posición", () => {
    const lines = rosterLines(roster, 4);
    expect(lines.every((l) => l.position === undefined)).toBe(true);
    expect(lines.map((l) => l.name).slice(0, 4)).toEqual(["Ana", "Bea", "Cris", "Cupo libre"]);
  });

  it("se genera como PNG con la columna de posición", async () => {
    const layout = listImageLayout("historia", 6);
    const response = new ImageResponse(
      createElement(ListImage, {
        clubName: "Vóley Miraflores",
        title: "Martes mixto",
        when: "Martes, 1 de diciembre de 2026, 8:00 p. m.",
        primary: "#1d4ed8",
        secondary: "#facc15",
        logo: null,
        look: posterLook("electrico", "#1d4ed8", "#facc15"),
        roster,
        capacity: 4,
        layout,
        positionSlots: { setter: 1, outside_hitter: 2 },
      }),
      { width: layout.width, height: layout.height },
    );
    const png = new Uint8Array(await response.arrayBuffer());
    expect([...png.slice(0, 4)]).toEqual(PNG_SIGNATURE);
  });
});
