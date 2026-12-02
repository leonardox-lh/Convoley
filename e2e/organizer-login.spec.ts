import { expect, test } from "@playwright/test";
import { signInAsNewUser, signInAsOrganizer, signInWithPassword } from "./helpers/login";

const NEW_EVENT_PATH = "/admin/voleymiraflores/convocatorias/nueva";
const PASSWORD = "clave-e2e-1234";

test("HU-01: /registro lleva a /ingresar, que ofrece entrar o seguir como invitado", async ({
  page,
}) => {
  await page.goto("/registro");
  await expect(page).toHaveURL(/\/ingresar/);
  await expect(page.getByRole("heading", { name: "Ingresa a Convoley" })).toBeVisible();
  await page.getByRole("link", { name: "Continuar como invitado" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("HU-01: login con correo y contraseña lleva al inicio de su club", async ({ page }) => {
  await signInAsOrganizer(page);
  // The panel shows it twice: in the quick tabs and as its main button.
  await expect(page.getByRole("link", { name: "Nueva convocatoria" }).first()).toBeVisible();
});

test("con sesión iniciada, /ingresar lleva directo al panel", async ({ page }) => {
  await signInAsOrganizer(page);
  await page.goto("/ingresar");
  await expect(page).toHaveURL(/\/admin\/voleymiraflores$/);
});

test("HU-01: contraseña errada no inicia sesión", async ({ page }) => {
  // Another email than the seed's: the in-memory limiter (5 tries per email) would otherwise lock the seed organizer for the other specs.
  await signInWithPassword(page, "nadie-login-e2e@convoley.test", "clave-equivocada-1");
  await page.goto(NEW_EVENT_PATH);
  await expect(page).toHaveURL(/\/ingresar/);
});

test("HU-01: sin sesión, Nueva convocatoria redirige a /ingresar", async ({ page }) => {
  await page.goto(NEW_EVENT_PATH);
  await expect(page).toHaveURL(/\/ingresar/);
});

test("HU-01: un usuario sin membresía en el club recibe 404", async ({ page }) => {
  await signInAsNewUser(page, "Ana E2E");
  await page.goto(NEW_EVENT_PATH);
  // The page streams inside Suspense, so the status is already 200 when notFound() fires.
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nueva convocatoria" })).toHaveCount(0);
});

test("HU-01: recuperar contraseña muestra el mensaje genérico", async ({ page }) => {
  await page.goto("/recuperar");
  await page.getByLabel("Correo").fill("nadie-e2e@convoley.test");
  await page.getByRole("button", { name: "Enviarme el link" }).click();
  await expect(page.getByText(/Si ese correo tiene cuenta/)).toBeVisible();
});

test("HU-01: un link de recuperación falso dice que no es válido", async ({ page }) => {
  await page.goto("/recuperar/token-falso");
  await page.getByLabel("Nueva contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText(/ya se usó o no es válido/)).toBeVisible();
});

test("crear club es por invitación: sin acceso, /club/nuevo lleva a pedirlo por WhatsApp", async ({
  page,
}) => {
  await signInAsNewUser(page, "Sin Acceso E2E");
  await page.goto("/club/nuevo");
  await expect(page).toHaveURL(/\/crear-club$/);
  await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/51931498217\?text=.*e2e-.*%40convoley\.test/,
  );
});
