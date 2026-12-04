import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./helpers/login";

// Mobile-first: the club owner may edit from the phone too.
test.use({ viewport: { width: 375, height: 812 } });

test("un club en 'solo con link' sale de los listados pero se abre con su link", async ({
  page,
}) => {
  await signInAsNewUser(page, "Ana Visibilidad E2E", { canCreateClub: true });
  await page.goto("/club/nuevo");
  const clubName = `Club ${Date.now().toString(36)}`;
  const slug = clubName.toLowerCase().replace(/\s+/g, "");
  const toggle = page.getByRole("checkbox", { name: /Mostrar mi club en Convoley/ });

  // A new club shows in Convoley unless the organizer turns it off.
  await page.getByLabel("Nombre del club").fill(clubName);
  await expect(toggle).toBeChecked();
  await page.getByRole("button", { name: "Crear club" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/${slug}/perfil`));
  await page.goto("/clubes");
  await expect(page.getByText(clubName)).toBeVisible();

  await page.goto(`/admin/${slug}/perfil`);
  await page.getByText("Mostrar mi club en Convoley").click();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await page.screenshot({ path: "test-results/club-visibility-profile.png", fullPage: true });

  await page.goto("/clubes");
  await expect(page.getByText(clubName)).toHaveCount(0);
  expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain(`/${slug}<`);

  // The link still works; search engines are told to skip it.
  await page.goto(`/${slug}`);
  await expect(page.getByRole("heading", { name: clubName })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
