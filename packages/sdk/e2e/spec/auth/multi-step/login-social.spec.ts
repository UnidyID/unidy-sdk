import { expect, test } from "@playwright/test";
import { routes } from "../../../config";

test.describe("Auth - Social login", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(routes.auth);
  });

  test("shows social login button", async ({ page }) => {
    await expect(page.getByRole("button", { name: /Continue with Google/i })).toBeVisible();
  });

  test("sends a clean return URL when the address bar carries results of an earlier login", async ({ page }) => {
    await page.evaluate(() => {
      window.history.pushState(
        null,
        "",
        `${window.location.pathname}?keep=1&sdk_login_sid=old&sid=old&auth_payload=stale&error=denied&fields=%5B%5D`,
      );
    });

    const omniauthRequest = page.waitForRequest(/\/api\/sdk\/v1\/sign_ins\/auth\/omniauth\/google/);
    await page.route(/\/api\/sdk\/v1\/sign_ins\/auth\/omniauth\/google/, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "" }),
    );
    await page.getByRole("button", { name: /Continue with Google/i }).click();

    const redirectUri = new URL((await omniauthRequest).url()).searchParams.get("sdk_redirect_uri");
    expect(new URL(redirectUri as string).search).toBe("?keep=1");
  });

  // TODO: Find a way to test social login flow in e2e tests, since google blocks automated logins.
});
