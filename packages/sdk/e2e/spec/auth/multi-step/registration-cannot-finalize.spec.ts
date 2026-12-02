import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { routes } from "../../../config";
import { randomEmail } from "../../../lib/helpers/random";

async function mockCannotFinalize(page: Page, missingFieldDetails: { field: string; label: string }[]) {
  await page.route(/\/api\/sdk\/v1\/registration\/internal_matching\/config/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ enabled: false }) }),
  );
  await page.route(/\/api\/sdk\/v1\/registration\/finalize/, (route) =>
    route.fulfill({
      status: 422,
      contentType: "application/json",
      body: JSON.stringify({
        error_identifier: "cannot_finalize",
        meta: { missing_fields: missingFieldDetails.map(({ field }) => field), missing_field_details: missingFieldDetails },
      }),
    }),
  );
}

async function registerUntilFinalize(page: Page) {
  await page.goto(routes.internalMatching);

  await page.getByRole("textbox", { name: "Email" }).fill(randomEmail());
  const signInContinue = page.locator("u-signin-step[name='email'] button[type='submit']");
  await expect(signInContinue).toBeEnabled({ timeout: 10000 });
  await signInContinue.click();

  await expect(page.getByRole("heading", { name: "Create a new account" })).toBeVisible({ timeout: 10000 });
  await page.locator("u-registration-step[name='email'] button[type='submit']").first().click();

  await expect(page.getByText("Create a password")).toBeVisible({ timeout: 10000 });
  await page.locator("u-raw-field[field='password'] input").fill("Test1234!");
  await page.locator("u-raw-field[field='password_confirmation'] input").fill("Test1234!");
  await page.locator("u-registration-step[name='password'] button[type='submit']").first().click();
}

const registrationError = (page: Page) => page.locator("u-registration-root u-error-message[for='registration']");

test.describe("Registration — cannot_finalize names the missing fields", () => {
  test("lists required fields that have no input on the page by label", async ({ page }) => {
    await mockCannotFinalize(page, [
      { field: "salutation", label: "Salutation" },
      { field: "custom_attributes.company", label: "Company name" },
    ]);

    await registerUntilFinalize(page);

    await expect(registrationError(page)).toHaveText(
      "Registration can't be completed because these required fields are missing: Salutation, Company name. Please contact support.",
    );
  });

  test("counts fields on steps that are no longer visible as missing", async ({ page }) => {
    await mockCannotFinalize(page, [
      { field: "email", label: "Email" },
      { field: "password", label: "Password" },
    ]);

    await registerUntilFinalize(page);

    await expect(registrationError(page)).toContainText("these required fields are missing: Email, Password.");
  });
});
