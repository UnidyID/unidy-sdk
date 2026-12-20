import { routes, userLogin } from "../../config";
import { expect, test } from "../../fixtures";

test.describe("Logout", () => {
  // Set auth token once without addInitScript (which would restore auth on reload)
  const setAuthToken = async (page: import("@playwright/test").Page, jwt: string) => {
    await page.evaluate((token: string) => {
      sessionStorage.setItem("unidy_token", token);
    }, jwt);
  };

  test("logout works correctly", async ({ page, signedIn }) => {
    await page.goto(routes.profile);
    await setAuthToken(page, signedIn.jwt);
    await page.reload();

    const logoutButton = page.getByRole("button", { name: "Logout" });
    await expect(logoutButton).toBeVisible();
    await logoutButton.click();

    await expect(page.getByText("You need to sign in to view your profile")).toBeVisible();
    await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  });

  test("logout sends X-ID-Token header", async ({ page, signedIn }) => {
    await page.goto(routes.profile);
    await setAuthToken(page, signedIn.jwt);
    await page.reload();

    const signOutRequestPromise = page.waitForRequest((request) => request.url().includes("/sign_out") && request.method() === "POST");

    const logoutButton = page.getByRole("button", { name: "Logout" });
    await logoutButton.click();

    const signOutRequest = await signOutRequestPromise;
    const headers = signOutRequest.headers();

    expect(headers["x-id-token"]).toBeDefined();
    expect(headers["x-id-token"]).not.toBe("");
  });

  // Signing in on the page means no token was stored at page load — the case where the
  // session used to be cleared before the sign-out request could read its ID token.
  test("signs out on the backend after signing in without a page reload", async ({ page }) => {
    await page.goto(routes.auth);
    await page.getByRole("textbox", { name: "Email" }).fill(userLogin.email);
    await page.getByRole("textbox", { name: "Email" }).press("Enter");
    await page.getByRole("textbox", { name: "Password" }).fill(userLogin.password);
    await page.getByRole("textbox", { name: "Password" }).press("Enter");
    await expect(page.getByTestId("signed.in.view")).toBeVisible();

    const signOutResponsePromise = page.waitForResponse(
      (response) => response.url().includes("/sign_out") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Logout" }).click();
    const signOutResponse = await signOutResponsePromise;

    expect(signOutResponse.request().headers()["x-id-token"]).toBeTruthy();
    expect(signOutResponse.status()).toBe(204);

    await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
    await expect(page.getByText(/Missing ID token|Failed to sign out/)).toHaveCount(0);
  });

  test("dispatches unidySignOut DOM event on document after logout", async ({ page, signedIn }) => {
    await page.goto(routes.profile);
    await setAuthToken(page, signedIn.jwt);
    await page.reload();

    await page.waitForSelector("[data-testid='logout-button'], button:has-text('Logout')", { state: "visible" });

    const eventFired = page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          document.addEventListener("unidySignOut", () => resolve(true), { once: true });
          setTimeout(() => resolve(false), 5000);
        }),
    );

    const logoutButton = page.getByRole("button", { name: "Logout" });
    await logoutButton.click();

    expect(await eventFired).toBe(true);
  });
});
