import { expect, test } from "@playwright/test";

import { signInToNewEvent } from "./helpers/login";
import { fillEventSchedule, createdEventShareUrl } from "./helpers/event-form";

const MOBILE_WIDTH = 375;

test.use({ viewport: { width: MOBILE_WIDTH, height: 812 } });

test("Cumplir posiciones: la estructura reparte cupos y solo se ofrecen las posiciones libres", async ({
  page,
}) => {
  await signInToNewEvent(page);
  await page.getByLabel("Nombre").fill(`E2E posiciones ${Date.now()}`);
  await fillEventSchedule(page);
  await page.getByRole("textbox", { name: "Lugar" }).fill("Coliseo E2E");
  await page.getByLabel("Precio (S/)").fill("15");
  await page.getByLabel("Cupos").fill("10");

  // Turning it on starts from the classic line-up: 6 per team, so 10 seats don't fit.
  await page.getByText("Cumplir posiciones", { exact: true }).click();
  await expect(page.getByRole("button", { name: /Clásico/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("los cupos deben ser múltiplo de 6")).toBeVisible();
  await page.getByLabel("Cupos").fill("12");
  await expect(page.getByText("con 12 cupos salen 2 equipos")).toBeVisible();

  await page.getByRole("button", { name: "Publicar convocatoria" }).click();
  const shareUrl = await createdEventShareUrl(page);
  const [, club, eventId] = new URL(shareUrl).pathname.match(/^\/([^/]+)\/convocatoria\/([^/]+)/)!;
  await page.goto(`/admin/${club}/convocatorias/${eventId}`);

  const spots = page.getByRole("list", { name: "Cupos por posición" });
  await expect(spots.getByRole("listitem", { name: "Armador: 0 de 2" })).toBeVisible();
  await expect(spots.getByRole("listitem", { name: "Punta: 0 de 4" })).toBeVisible();

  async function addSetter(firstName: string) {
    const panel = page.locator("details", { hasText: "Agregar jugador" });
    if ((await panel.getAttribute("open")) === null)
      await page.getByText("Agregar jugador").click();
    await page.getByLabel("Nombre").fill(firstName);
    await page.getByRole("button", { name: /^Posición/ }).click();
    await page.getByRole("option", { name: /^Armador/ }).click();
    await page.getByRole("button", { name: "Agregar" }).click();
    await expect(page.getByText(`${firstName} quedó inscrito.`)).toBeVisible();
  }

  await addSetter("Arma Uno");
  await addSetter("Arma Dos");
  await expect(spots.getByRole("listitem", { name: "Armador: 2 de 2" })).toContainText("Completo");

  // Armador is full: still listed but greyed out as "Completo", so it can't be picked.
  await page.getByRole("button", { name: /^Posición/ }).click();
  await expect(page.getByRole("option", { name: "Armador Completo" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await expect(page.getByRole("option", { name: "Punta 4 libres" })).toBeVisible();

  // Players see how each position is filling up on the public page.
  await page.goto(`/${club}/convocatoria/${eventId}`);
  const publicSpots = page.getByRole("list", { name: "Cupos por posición" });
  await expect(publicSpots.getByRole("listitem", { name: "Armador: 2 de 2" })).toContainText(
    "Completo",
  );

  // One team drawn on a court: classic line-up, six players on court.
  await page.getByRole("button", { name: "Ver en la cancha" }).click();
  await expect(page.getByRole("img", { name: /^Cancha:/ })).toHaveAttribute(
    "aria-label",
    "Cancha: Armador, Opuesto, Central, Punta, Punta, Central",
  );
});
