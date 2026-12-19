import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

test("a visitor registers, signs out, signs back in, and cannot open the studio", async ({ page }) => {
  const email = `e2e-ui-${randomBytes(3).toString("hex")}@test.dev`;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Register Tester");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Passw0rd!");
  await page.getByLabel("Confirm password").fill("Passw0rd!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.getByRole("button", { name: /Register Tester/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Passw0rd!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/studio");
  await expect(page).toHaveURL(/\/dashboard/);
});
