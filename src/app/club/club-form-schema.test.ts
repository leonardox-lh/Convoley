import { describe, expect, it, vi } from "vitest";
import { editClubSchema } from "./club-form-schema";

// The modules' index files open the database; the schema only needs their errors and phone rule.
vi.mock("@/modules/clubs", () => import("@/modules/clubs/domain/errors"));
vi.mock("@/modules/registrations", async () => ({
  PhoneNumber: (await import("@/modules/registrations/domain/phone-number")).PhoneNumber,
}));

describe("Mostrar mi club en Convoley", () => {
  const form = { clubSlug: "voleyclub", name: "Vóley Club" };

  it("con el interruptor encendido el club se muestra en los listados", () => {
    expect(editClubSchema.parse({ ...form, isListed: "on" }).isListed).toBe(true);
  });

  it("con el interruptor apagado (el navegador no envía el campo) queda solo con link", () => {
    expect(editClubSchema.parse(form).isListed).toBe(false);
  });
});
