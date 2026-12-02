import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./helpers/login";

test("plataforma: un club suspendido se oculta y su organizador pierde el panel", async ({
  page,
}) => {
  const slug = `e2e-susp-${Date.now()}`;
  await signInAsNewUser(page, "Dueño Suspendido", { suspendedClubSlug: slug });

  await page.goto(`/admin/${slug}`);
  await expect(page).toHaveURL(/\/club-suspendido$/);
  await expect(page.getByRole("heading", { name: "Tu club está suspendido" })).toBeVisible();
  await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/51931498217\?text=/,
  );

  expect((await page.goto(`/${slug}`))?.status()).toBe(404);
  await page.goto("/clubes");
  await expect(page.getByRole("heading", { name: "Todos los clubes" })).toBeVisible();
  await expect(page.getByText(`Club ${slug}`)).toHaveCount(0);
});
