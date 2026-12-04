import { describe, expect, it } from "vitest";
import { priceText, spotsText } from "./flyer-text";

describe("textos del flyer", () => {
  it("dice los cupos en singular, plural o lista llena", () => {
    expect(spotsText(1)).toBe("¡Queda 1 cupo!");
    expect(spotsText(6)).toBe("¡Quedan 6 cupos!");
    expect(spotsText(0)).toBe("Lista llena · únete a la espera");
  });

  it("muestra Gratis cuando el precio es cero", () => {
    expect(priceText(0)).toBe("Gratis");
  });
});
