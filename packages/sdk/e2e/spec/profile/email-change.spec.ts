import { expect, type Page, test } from "@playwright/test";
import { routes } from "../../config";

const path = "/api/v2/me/email_change";
const state = (next_step: string, credentials: string[] = []) => ({
  record: { next_step, credentials, expires_at: null, resend_at: null },
});

async function signIn(page: Page) {
  const claims = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  const token = `header.${claims}.signature`;
  await page.addInitScript((jwt) => sessionStorage.setItem("unidy_token", jwt), token);
  return token;
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/sdk/v1/**", (route) => route.fulfill({ status: 404, json: { error_identifier: "not_found" } }));
});

test("signed-out visitors cannot enter credentials", async ({ page }) => {
  await page.goto(routes.emailChange);
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Current password")).toBeHidden();
});

test("submits a password and a new address, resends, then verifies a code by keyboard", async ({ page }) => {
  const token = await signIn(page);
  const calls: string[] = [];
  await page.route(`**${path}**`, async (route) => {
    const request = route.request();
    expect(request.headers()["x-id-token"]).toBe(token);
    expect(request.headers().authorization).toMatch(/^Bearer /);
    const action = `${request.method()} ${new URL(request.url()).pathname.slice(path.length)}`.trim();
    calls.push(action);
    if (action === "GET") return route.fulfill({ json: state("start", ["password"]) });
    if (action === "POST") {
      expect(request.postDataJSON()).toEqual({ payload: { data: { password: "example" } } });
      return route.fulfill({ status: 201, json: state("submit_new_email") });
    }
    if (action === "PATCH") {
      expect(request.postDataJSON()).toEqual({ payload: { data: { new_email: "next@example.com" } } });
      return route.fulfill({ json: state("verify_new_email") });
    }
    if (action === "POST /resend") return route.fulfill({ json: state("verify_new_email") });
    const { code } = request.postDataJSON().payload.data;
    if (code !== "1234")
      return route.fulfill({ status: 422, json: { identifier: "unprocessable_content", details: [{ code: "invalid_code" }] } });
    return route.fulfill({ json: state("complete") });
  });

  await page.goto(routes.emailChange);
  await page.getByLabel("Current password").fill("example");
  await page.keyboard.press("Enter");
  await page.getByLabel("New email").fill("next@example.com");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Resend code" }).click();
  await page.getByLabel("Verification code").fill("1111");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText("Check the four digits");
  await page.getByLabel("Verification code").fill("1234");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Sign in again");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("unidy_token"))).toBeNull();
  expect(calls).toEqual(["GET", "POST", "PATCH", "POST /resend", "POST /verify", "POST /verify"]);
});

test("starts with the current mailbox, resumes after a link on another device and cancels", async ({ page }) => {
  await signIn(page);
  let started = false;
  await page.route(`**${path}`, async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      expect(request.postDataJSON()).toEqual({ payload: { data: {} } });
      started = true;
      return route.fulfill({ status: 201, json: state("verify_current_email") });
    }
    if (request.method() === "DELETE") started = false;
    return route.fulfill({ json: state(started ? "submit_new_email" : "start") });
  });
  await page.goto(routes.emailChange);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByRole("status")).toContainText("your current email");
  await page.getByRole("button", { name: "Check progress" }).click();
  await expect(page.getByLabel("New email")).toBeVisible();
  await page.getByRole("button", { name: "Cancel change" }).click();
  await expect(page.getByRole("button", { name: "Send code" })).toBeVisible();
  expect(started).toBe(false);
});

test("requests a verified passkey and sends the browser assertion", async ({ page }) => {
  await signIn(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator.credentials, "get", {
      value: async ({ publicKey }: CredentialRequestOptions) => {
        if (publicKey?.userVerification !== "required" || !(publicKey?.challenge instanceof ArrayBuffer)) return null;
        const bytes = new Uint8Array([255, 254]).buffer;
        return {
          id: "__4",
          type: "public-key",
          rawId: bytes,
          response: { authenticatorData: bytes, signature: bytes, clientDataJSON: bytes },
        };
      },
    });
  });
  await page.route(`**${path}**`, async (route) => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ json: state("start", ["passkey"]) });
    if (request.url().endsWith("/passkey_options")) {
      return route.fulfill({
        json: {
          record: {
            challenge: "AAAA",
            timeout: 120000,
            rpId: "localhost",
            userVerification: "required",
            allowCredentials: [{ id: "__4", type: "public-key" }],
          },
        },
      });
    }
    expect(request.postDataJSON().payload.data.credential).toMatchObject({ id: "__4", rawId: "__4", response: { signature: "__4" } });
    return route.fulfill({ status: 201, json: state("submit_new_email") });
  });
  await page.goto(routes.emailChange);
  await page.getByRole("button", { name: "Use a passkey" }).click();
  await expect(page.getByLabel("New email")).toBeVisible();
});

test("recovers from an initial error and asks for a fresh sign-in after a link revokes the session", async ({ page }) => {
  await signIn(page);
  let count = 0;
  await page.route(`**${path}`, async (route) => {
    count++;
    if (count === 1) return route.fulfill({ status: 500, json: { identifier: "internal_error", details: [] } });
    if (count === 2) {
      const record = { ...state("verify_new_email").record, resend_at: new Date(Date.now() + 60_000).toISOString() };
      return route.fulfill({ json: { record } });
    }
    return route.fulfill({ status: 401, json: { identifier: "unauthorized", details: [] } });
  });
  await page.goto(routes.emailChange);
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Verification code")).toBeVisible();
  await expect(page.getByRole("button", { name: /Resend after/ })).toBeDisabled();
  await page.getByRole("button", { name: "Check progress" }).click();
  await expect(page.getByRole("status")).toContainText("Sign in to check");
  await expect(page.getByLabel("Verification code")).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem("unidy_token"))).toBeNull();
});

test("handles expired proof and unavailable address on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(page);
  let resent = false;
  await page.route(`**${path}**`, async (route) => {
    if (route.request().method() === "DELETE") return route.fulfill({ json: state("start", ["password"]) });
    if (route.request().url().endsWith("/resend")) resent = true;
    if (route.request().url().endsWith("/verify")) {
      return route.fulfill(
        resent
          ? { status: 409, json: { identifier: "conflict", details: [{ code: "email_in_use" }] } }
          : { status: 422, json: { identifier: "unprocessable_content", details: [{ code: "link_expired" }] } },
      );
    }
    return route.fulfill({ json: state("verify_new_email") });
  });
  await page.goto(routes.emailChange);
  const code = page.getByLabel("Verification code");
  await expect(page.getByRole("status")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(code).toBeFocused();
  await page.keyboard.type("0001");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText("expired");
  await expect(code).toBeFocused();
  await page.getByRole("button", { name: "Resend code" }).click();
  await code.fill("0002");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText("unavailable");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Cancel change" }).click();
  await expect(page.getByLabel("Current password")).toBeVisible();
});
