import { expect, test } from "@playwright/test";
import { config } from "dotenv";
import { Client } from "pg";

import { SEED_ORGANIZER, signInToNewEvent } from "./helpers/login";
import { fillEventSchedule, createdEventShareUrl } from "./helpers/event-form";

const MOBILE_WIDTH = 375;
const CLUB_SLUG = "voleymiraflores";
const PLAN_NAME = "E2E plan fechas";

test.use({ viewport: { width: MOBILE_WIDTH, height: 812 } });

// Buying a plan needs a voucher and its approval; this spec is about spending it, so the
// active purchase is written straight to the dev database.
config({ path: ".env.local" });
const db = new Client({ connectionString: process.env["DATABASE_URL"] });
const one = async (sql: string, values: unknown[]) => (await db.query(sql, values)).rows[0];
const setCredits = (credits: number) =>
  db.query(`UPDATE "PlanPurchase" SET "creditsRemaining" = $1 WHERE id = $2`, [
    credits,
    purchaseId,
  ]);

let planId: string;
let purchaseId: string;

test.beforeAll(async () => {
  await db.connect();
  const club = await one(`SELECT id FROM "Club" WHERE slug = $1`, [CLUB_SLUG]);
  const user = await one(`SELECT id FROM "User" WHERE email = $1`, [SEED_ORGANIZER.email]);
  // Leftovers of earlier runs must not add dates to this one.
  await db.query(
    `UPDATE "PlanPurchase" SET "creditsRemaining" = 0
     WHERE "planId" IN (SELECT id FROM "Plan" WHERE name = $1)`,
    [PLAN_NAME],
  );
  planId = `e2e-plan-${Date.now()}`;
  await db.query(
    `INSERT INTO "Plan" (id, "clubId", name, "priceCents", "creditCount", "communityIds", "updatedAt")
     SELECT $1, $2, $3, 5000, 2, array_agg(id), now() FROM "Community" WHERE "clubId" = $2`,
    [planId, club.id, PLAN_NAME],
  );
  purchaseId = `e2e-purchase-${Date.now()}`;
  await db.query(
    `INSERT INTO "PlanPurchase" (id, "clubId", "planId", "userId", "firstName", "lastName", phone,
       status, "creditsRemaining", "paidAt", "updatedAt")
     VALUES ($1, $2, $3, $4, 'Org', 'E2E', '+51999999999', 'active', 2, now(), now())`,
    [purchaseId, club.id, planId, user.id],
  );
});

test.afterAll(async () => {
  // Other specs shouldn't see a plan in the seed club.
  await db.query(`UPDATE "Plan" SET "isActive" = false WHERE id = $1`, [planId]);
  // HU-50: a date left on the organizer's plan would pop the plan reminder in their sign-ups.
  await db.query(`UPDATE "PlanPurchase" SET "creditsRemaining" = 0 WHERE id = $1`, [purchaseId]);
  await db.end();
});

test("una convocatoria larga descuenta más fechas del plan, y si no alcanzan se paga normal", async ({
  page,
}) => {
  await signInToNewEvent(page);
  await page.getByLabel("Nombre").fill(`E2E fechas del plan ${Date.now()}`);
  await fillEventSchedule(page);
  await page.getByRole("textbox", { name: "Lugar" }).fill("Coliseo E2E");
  await page.getByLabel("Precio (S/)").fill("15");
  await page.getByLabel("Cupos").fill("10");
  const cost = page.getByLabel("Fechas del plan que descuenta");
  await expect(cost).toHaveValue("1");
  await cost.fill("3");
  await page.getByRole("button", { name: "Publicar convocatoria" }).click();
  const shareUrl = await createdEventShareUrl(page);
  const eventId = new URL(shareUrl).pathname.split("/").pop()!;

  await page.goto(shareUrl);
  await expect(page.getByText("Si pagas con tu plan, esta convocatoria descuenta")).toContainText(
    "3 fechas",
  );
  await page.getByRole("button", { name: "Inscribirme" }).click();
  await expect(page.getByText("Pendiente de pago")).toBeVisible();

  const registration = await one(
    `SELECT id FROM "Registration" WHERE "eventId" = $1 AND "userId" IS NOT NULL`,
    [eventId],
  );
  await page.goto(`/inscripcion/${registration.id}`);
  await expect(page.getByText("Tienes 2 fechas de tu plan")).toBeVisible();
  await expect(page.getByText("descuenta 3 fechas y no te alcanzan")).toBeVisible();
  await expect(page.getByRole("button", { name: /de mi plan/ })).toHaveCount(0);

  await setCredits(4);
  await page.reload();
  const myPlan = page.getByRole("region", { name: "Mi plan" });
  await expect(myPlan.getByText(PLAN_NAME)).toBeVisible();
  await expect(myPlan.getByText("Te quedan 4 fechas")).toBeVisible();
  await myPlan.getByRole("button", { name: "Usar 3 fechas de mi plan" }).click();
  await expect(page.getByText("¡Pago confirmado! Ya estás en la lista.")).toBeVisible();
  const purchase = await one(`SELECT "creditsRemaining" FROM "PlanPurchase" WHERE id = $1`, [
    purchaseId,
  ]);
  expect(purchase.creditsRemaining).toBe(1);
});
