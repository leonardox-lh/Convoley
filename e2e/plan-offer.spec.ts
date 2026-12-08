import { expect, test, type Browser, type Page } from "@playwright/test";
import { config } from "dotenv";
import { Client } from "pg";

import { signInAsNewUser, signInToNewEvent } from "./helpers/login";
import { createdEventShareUrl, fillEventSchedule } from "./helpers/event-form";

const MOBILE_WIDTH = 375;
const CLUB_SLUG = "voleymiraflores";
const PLAN_NAME = "E2E plan recordatorio";
const PLAN_CREDITS = 3;
const VALIDITY_DAYS = 30;

test.use({ viewport: { width: MOBILE_WIDTH, height: 812 } });
// Three players sign up one after another on the dev server.
test.setTimeout(90_000);

// Buying a plan needs a voucher and its approval; this spec is about the reminder, so each
// player's active purchase is written straight to the dev database.
config({ path: ".env.local" });
const db = new Client({ connectionString: process.env["DATABASE_URL"] });
const one = async (sql: string, values: unknown[]) => (await db.query(sql, values)).rows[0];

let clubId: string;
let planId: string;

test.beforeAll(async () => {
  await db.connect();
  clubId = (await one(`SELECT id FROM "Club" WHERE slug = $1`, [CLUB_SLUG])).id;
  planId = `e2e-plan-offer-${Date.now()}`;
  await db.query(
    `INSERT INTO "Plan" (id, "clubId", name, "priceCents", "creditCount", "validityDays",
       "communityIds", "updatedAt")
     SELECT $1, $2, $3, 5000, $4, $5, array_agg(id), now() FROM "Community" WHERE "clubId" = $2`,
    [planId, clubId, PLAN_NAME, PLAN_CREDITS, VALIDITY_DAYS],
  );
});

test.afterAll(async () => {
  // Other specs shouldn't see a plan in the seed club.
  await db.query(`UPDATE "Plan" SET "isActive" = false WHERE id = $1`, [planId]);
  await db.end();
});

/** A new player, signed in on their own phone, with or without an active plan; returns the page. */
async function newPlayer(browser: Browser, name: string, withPlan: boolean) {
  const context = await browser.newContext({ viewport: { width: MOBILE_WIDTH, height: 812 } });
  const page = await context.newPage();
  await signInAsNewUser(page, name);
  const { user } = await (await page.request.get("/api/auth/session")).json();
  const { id: userId } = await one(`SELECT id FROM "User" WHERE email = $1`, [user.email]);
  const purchaseId = `e2e-purchase-offer-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  if (withPlan) {
    await db.query(
      `INSERT INTO "PlanPurchase" (id, "clubId", "planId", "userId", "firstName", "lastName",
         status, "creditsRemaining", "paidAt", "expiresAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, '', 'active', $6, now(), now() + make_interval(days => $7), now())`,
      [purchaseId, clubId, planId, userId, name, PLAN_CREDITS, VALIDITY_DAYS],
    );
  }
  return { page, purchaseId };
}

async function signUp(page: Page, shareUrl: string, name: string) {
  await page.goto(shareUrl);
  const firstName = page.getByLabel("Nombre");
  if (await firstName.isVisible()) await firstName.fill(name);
  await page.getByRole("button", { name: "Inscribirme" }).click();
  await expect(page.getByText("Pendiente de pago")).toBeVisible();
}

/** The seed organizer publishes a paid event; returns the link players get. */
async function createPricedEvent(page: Page, title: string) {
  await signInToNewEvent(page);
  await page.getByLabel("Nombre").fill(title);
  await fillEventSchedule(page);
  await page.getByRole("textbox", { name: "Lugar" }).fill("Coliseo E2E");
  await page.getByLabel("Precio (S/)").fill("15");
  await page.getByLabel("Cupos").fill("10");
  await page.getByRole("button", { name: "Publicar convocatoria" }).click();
  return createdEventShareUrl(page);
}

test("al inscribirse, el plan vigente se ofrece en un modal y se puede usar o no", async ({
  page,
  browser,
}) => {
  const shareUrl = await createPricedEvent(page, `E2E recordatorio del plan ${Date.now()}`);

  // With a plan: the modal shows it, and "Usar plan" pays the sign-up and spends one date.
  const user = await newPlayer(browser, "Ana Plan", true);
  await signUp(user.page, shareUrl, "Ana Plan");
  const modal = user.page.getByRole("dialog", { name: "Tienes un plan para esta convocatoria" });
  await expect(modal).toBeVisible();
  await expect(modal.getByText(PLAN_NAME)).toBeVisible();
  await expect(modal.getByText(/^Vence el \d{2} de \w+ de \d{4}$/)).toBeVisible();
  await expect(modal.getByText(`Te quedan ${PLAN_CREDITS} fechas`)).toBeVisible();
  await modal.getByRole("button", { name: "Usar plan" }).click();
  await expect(user.page).toHaveURL(/\/inscripcion\/.+\?pagado=1/);
  await expect(user.page.getByText("¡Pago confirmado! Ya estás en la lista.")).toBeVisible();
  const purchase = await one(`SELECT "creditsRemaining" FROM "PlanPurchase" WHERE id = $1`, [
    user.purchaseId,
  ]);
  expect(purchase.creditsRemaining).toBe(PLAN_CREDITS - 1);

  // "No, pagaré normal" closes it and leaves the usual payment steps.
  const declines = await newPlayer(browser, "Beto Plan", true);
  await signUp(declines.page, shareUrl, "Beto Plan");
  const declineModal = declines.page.getByRole("dialog");
  await declineModal.getByRole("button", { name: "No, pagaré normal" }).click();
  await expect(declineModal).toBeHidden();
  await expect(declines.page.getByRole("link", { name: "Pagar" })).toBeVisible();
  const kept = await one(`SELECT "creditsRemaining" FROM "PlanPurchase" WHERE id = $1`, [
    declines.purchaseId,
  ]);
  expect(kept.creditsRemaining).toBe(PLAN_CREDITS);

  // Without a plan, nothing pops up.
  const noPlan = await newPlayer(browser, "Caro Sinplan", false);
  await signUp(noPlan.page, shareUrl, "Caro Sinplan");
  await expect(noPlan.page.getByRole("link", { name: "Pagar" })).toBeVisible();
  await expect(noPlan.page.getByRole("dialog")).toHaveCount(0);
});

test("HU-51: el organizador ve el historial del jugador y en qué gastó su plan", async ({
  page,
  browser,
}) => {
  const title = `E2E historial del plan ${Date.now()}`;
  const shareUrl = await createPricedEvent(page, title);
  const name = `Dani Historial ${Date.now()}`;
  const player = await newPlayer(browser, name, true);
  await signUp(player.page, shareUrl, name);
  await player.page.getByRole("dialog").getByRole("button", { name: "Usar plan" }).click();
  await expect(player.page.getByText("¡Pago confirmado! Ya estás en la lista.")).toBeVisible();
  // Check-in is the organizer's scanner; this spec is about the history.
  await db.query(
    `UPDATE "Registration" SET "checkedInAt" = now()
     WHERE "userId" = (SELECT "userId" FROM "PlanPurchase" WHERE id = $1)`,
    [player.purchaseId],
  );

  await page.goto(`/admin/${CLUB_SLUG}/planes/compras`);
  await page.getByRole("button", { name: `Ver historial de ${name}` }).click();
  const history = page.getByRole("dialog", { name: `Historial de ${name}` });
  await expect(history.getByText(`Usó 1 de ${PLAN_CREDITS} fechas`)).toBeVisible();
  const entry = history.getByRole("listitem").filter({ hasText: title });
  await expect(entry.getByText("Pagado con plan · 1 fecha")).toBeVisible();
  await expect(entry.getByText("Asistió")).toBeVisible();
  // Each event opens in the panel, to check it.
  await entry.getByRole("link").click();
  await expect(page).toHaveURL(/\/admin\/voleymiraflores\/convocatorias\/[^/?]+$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  // The event's list keeps "Pagado" and a "Plan" chip that tells which plan paid.
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row.getByText("Pagado", { exact: true })).toBeVisible();
  await row.getByRole("button", { name: `Ver el plan que usó ${name}` }).click();
  await expect(page.getByRole("dialog", { name: "Pagó con su plan" })).toContainText(
    `${PLAN_NAME} · se descontó 1 fecha`,
  );
});
