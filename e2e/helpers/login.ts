import { expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";

// Matches SEED_ORGANIZER_PASSWORD in prisma/seed.ts.
export const SEED_ORGANIZER = { email: "organizer@convoley.test", password: "convoley-dev-1234" };

/**
 * The sign-in page is Google-only now, but the email/password provider still exists: specs sign
 * in through its Auth.js endpoint, which leaves the session cookie in the page's context.
 */
export async function signInWithPassword(page: Page, email: string, password: string) {
  const { csrfToken } = await (await page.request.get("/api/auth/csrf")).json();
  const response = await page.request.post("/api/auth/callback/credentials", {
    form: { email, password, csrfToken, callbackUrl: "/admin" },
  });
  expect(response.ok()).toBeTruthy();
}

export async function signInAsOrganizer(page: Page) {
  await signInWithPassword(page, SEED_ORGANIZER.email, SEED_ORGANIZER.password);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/voleymiraflores$/);
}

const TSX_CLI = "node_modules/tsx/dist/cli.mjs";

/**
 * A brand-new account with no club, signed in. Sign-up has no form anymore, so it goes in the DB.
 * `canCreateClub` also approves the email, as the platform admin would.
 */
export async function signInAsNewUser(
  page: Page,
  name: string,
  {
    canCreateClub = false,
    suspendedClubSlug,
  }: { canCreateClub?: boolean; suspendedClubSlug?: string } = {},
) {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@convoley.test`;
  const password = "clave-e2e-1234";
  execFileSync(
    process.execPath,
    [
      TSX_CLI,
      "e2e/helpers/create-user.ts",
      email,
      password,
      name,
      ...(canCreateClub ? ["club-creator"] : []),
      ...(suspendedClubSlug ? [`suspended-club:${suspendedClubSlug}`] : []),
    ],
    {
      stdio: "inherit",
    },
  );
  await signInWithPassword(page, email, password);
}

/** Most specs start by creating an event. */
export async function signInToNewEvent(page: Page) {
  await signInAsOrganizer(page);
  await page.goto("/admin/voleymiraflores/convocatorias/nueva");
}
