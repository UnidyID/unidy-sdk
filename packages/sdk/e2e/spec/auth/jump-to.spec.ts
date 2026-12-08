import type { Page } from "@playwright/test";
import { routes } from "../../config";
import { expect, test } from "../../fixtures";

const ONE_TIME_TOKEN = "e2e-one-time-token";

type JumpToRequest = { idToken: string | null; body: unknown };

/**
 * Answers the jump-to endpoint itself (the backend would issue a real one-time login token)
 * and records the X-ID-Token header and body of each request the SDK sends.
 */
async function stubJumpTo(page: Page, path: string, response: { status: number; body: unknown }): Promise<JumpToRequest[]> {
  const requests: JumpToRequest[] = [];
  await page.route(`**/api/sdk/v1/jump_to/${path}`, async (route) => {
    const request = route.request();
    if (request.method() !== "POST") {
      return route.fallback();
    }
    requests.push({ idToken: await request.headerValue("x-id-token"), body: request.postDataJSON() });
    await route.fulfill({ status: response.status, contentType: "application/json", body: JSON.stringify(response.body) });
  });
  return requests;
}

/** The SDK redirects to the backend's one_time_login with the token. Answer it locally so the test stays on stubs. */
async function stubOneTimeLogin(page: Page) {
  await page.route("**/one_time_login?**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>One-time login</title>" }),
  );
}

test.describe("Jump to - authenticated user", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("u-jump-to-unidy sends the ID token and redirects with the one-time token", async ({
    page,
    signedIn,
    authenticatedContext: _authenticatedContext,
  }) => {
    const requests = await stubJumpTo(page, "unidy", { status: 201, body: { token: ONE_TIME_TOKEN } });
    await stubOneTimeLogin(page);
    await page.goto(routes.profile);

    await page.getByRole("button", { name: "Jump to Tickets" }).click();

    await expect(page).toHaveURL(new RegExp(`/one_time_login\\?token=${ONE_TIME_TOKEN}$`));
    expect(requests).toEqual([{ idToken: signedIn.jwt, body: expect.objectContaining({ path: "/tickets" }) }]);
  });

  test("u-jump-to-service sends the ID token and redirects with the one-time token", async ({
    page,
    signedIn,
    authenticatedContext: _authenticatedContext,
  }) => {
    const requests = await stubJumpTo(page, "service/2", { status: 201, body: { token: ONE_TIME_TOKEN } });
    await stubOneTimeLogin(page);
    await page.goto(routes.profile);

    await page.getByRole("button", { name: "Jump to Service", exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`/one_time_login\\?token=${ONE_TIME_TOKEN}$`));
    expect(requests).toEqual([{ idToken: signedIn.jwt, body: expect.any(Object) }]);
  });

  test("u-jump-to-unidy stays on the page when the backend rejects the jump", async ({
    page,
    signedIn,
    authenticatedContext: _authenticatedContext,
  }) => {
    const requests = await stubJumpTo(page, "unidy", { status: 422, body: { error_identifier: "invalid_path" } });
    const jumpError = page.waitForEvent("console", (message) => message.text().includes("Failed to get jump token"));
    await page.goto(routes.profile);

    const button = page.getByRole("button", { name: "Jump to Tickets" });
    await button.click();

    expect((await jumpError).text()).toContain("invalid_path");
    expect(requests).toEqual([{ idToken: signedIn.jwt, body: expect.objectContaining({ path: "/tickets" }) }]);
    await expect(page).toHaveURL(new RegExp(`${routes.profile}/?$`));
    await expect(button).toBeEnabled();
  });
});
