import { expect, type Page, test } from "@playwright/test";
import { routes } from "../../config";

const path = "/api/sdk/v1/profile/email_change";
const state = (next_step: string, credentials: string[] = []) => ({
  next_step,
  credentials,
  expires_at: null,
  resend_at: null,
});

function accessToken(sid?: string, exp = Math.floor(Date.now() / 1000) + 3600) {
  const claims = Buffer.from(JSON.stringify({ sid, exp })).toString("base64url");
  return `header.${claims}.signature`;
}

async function signIn(page: Page, sid?: string) {
  const token = accessToken(sid);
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
      expect(request.postDataJSON()).toEqual({ password: "example" });
      return route.fulfill({ status: 201, json: state("submit_new_email") });
    }
    if (action === "PATCH") {
      expect(request.postDataJSON()).toEqual({ new_email: "next@example.com" });
      return route.fulfill({ json: { ...state("verify_new_email"), code_length: 6 } });
    }
    if (action === "POST /resend") return route.fulfill({ json: { ...state("verify_new_email"), code_length: 8 } });
    const { code } = request.postDataJSON();
    if (code !== "01234567") return route.fulfill({ status: 422, json: { error_identifier: "invalid_code" } });
    return route.fulfill({ json: state("complete") });
  });

  await page.goto(routes.emailChange);
  await page.getByLabel("Current password").fill("example");
  await page.keyboard.press("Enter");
  await page.getByLabel("New email").fill("next@example.com");
  await page.keyboard.press("Enter");
  const input = page.getByLabel("Verification code");
  await expect(input).toHaveAttribute("maxlength", "6");
  await expect(input).toHaveAccessibleDescription(/6-digit code/);
  await page.getByRole("button", { name: "Resend code" }).click();
  await expect(input).toHaveAttribute("maxlength", "8");
  await expect(input).toHaveAccessibleDescription(/8-digit code/);
  await input.fill("111111");
  await page.keyboard.press("Enter");
  expect(await input.evaluate((field: HTMLInputElement) => field.validity.patternMismatch)).toBe(true);
  await input.fill("11111111");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText("Check the verification code");
  await input.fill("01234567");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Sign in again");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("unidy_token"))).toBeNull();
  expect(calls).toEqual(["GET", "POST", "PATCH", "POST /resend", "POST /verify", "POST /verify"]);
});

test("a blocked domain can be corrected without restarting the change", async ({ page }) => {
  await signIn(page);
  await page.route(`**${path}`, (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: state("submit_new_email") });
    if (route.request().postDataJSON().new_email === "next@blocked.test") {
      return route.fulfill({ status: 422, json: { error_identifier: "blocked_email_domain" } });
    }
    return route.fulfill({ json: state("verify_new_email") });
  });
  await page.goto(routes.emailChange);
  const field = page.getByLabel("New email");
  await field.fill("next@blocked.test");
  await field.press("Enter");
  await expect(page.getByRole("alert")).toContainText("domain is blocked");
  await expect(field).toBeFocused();
  await field.fill("next@example.com");
  await field.press("Enter");
  await expect(page.getByLabel("Verification code")).toBeVisible();
});

test("clears the completed sign-in even when verification refreshes the token", async ({ page }) => {
  await signIn(page, "original");
  const refreshed = accessToken("original", Math.floor(Date.now() / 1000) + 7200);
  await page.route("**/api/sdk/v1/sign_ins/original/refresh_token", (route) =>
    route.fulfill({ json: { jwt: refreshed, refresh_token: "rotated" } }),
  );
  await page.route(`**${path}`, (route) => route.fulfill({ json: state("verify_new_email") }));
  await page.route(`**${path}/verify`, (route) => {
    expect(route.request().headers()["x-id-token"]).toBe(refreshed);
    return route.fulfill({ json: state("complete") });
  });
  await page.goto(routes.emailChange);
  await page.getByLabel("Verification code").fill("1234");
  await page.evaluate(
    async (expired) => {
      const { authStore } = await import(new URL("/build/index.esm.js", location.origin).href);
      authStore.setRefreshToken("refresh");
      authStore.setToken(expired);
    },
    accessToken("original", 0),
  );
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.getByRole("status")).toContainText("Sign in again");
  const session = await page.evaluate(async () => {
    const { authState } = await import(new URL("/build/index.esm.js", location.origin).href);
    return [authState.authenticated, sessionStorage.getItem("unidy_token"), localStorage.getItem("unidy_refresh_token")];
  });
  expect(session).toEqual([false, null, null]);
});

test("a late verification response leaves a newer sign-in intact", async ({ page }) => {
  await signIn(page, "original");
  await page.route(`**${path}`, (route) => route.fulfill({ json: state("verify_new_email") }));
  await page.route(`**${path}/verify`, async (route) => {
    await page.evaluate(async () => {
      const { authStore } = await import(new URL("/build/index.esm.js", location.origin).href);
      authStore.setSignInId("newer");
      authStore.setToken("newer-token");
      authStore.setRefreshToken("newer-refresh");
    });
    await route.fulfill({ json: state("complete") });
  });
  await page.goto(routes.emailChange);
  await page.getByLabel("Verification code").fill("1234");
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.getByRole("status")).toContainText("Sign in again");
  expect(await page.evaluate(() => [sessionStorage.getItem("unidy_token"), localStorage.getItem("unidy_refresh_token")])).toEqual([
    "newer-token",
    "newer-refresh",
  ]);
});

test("starts with the current mailbox, resumes after a link on another device and cancels", async ({ page }) => {
  await signIn(page);
  let started = false;
  await page.route(`**${path}`, async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      expect(request.postDataJSON()).toEqual({});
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
          challenge: "AAAA",
          timeout: 120000,
          rpId: "localhost",
          userVerification: "required",
          allowCredentials: [{ id: "__4", type: "public-key" }],
        },
      });
    }
    expect(request.postDataJSON().credential).toMatchObject({ id: "__4", rawId: "__4", response: { signature: "__4" } });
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
    if (count === 1) return route.fulfill({ status: 500, json: { error_identifier: "internal_server_error" } });
    if (count === 2) {
      const record = { ...state("verify_new_email"), resend_at: new Date(Date.now() + 60_000).toISOString() };
      return route.fulfill({ json: record });
    }
    return route.fulfill({ status: 401, json: { error_identifier: "invalid_id_token" } });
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
        resent ? { status: 409, json: { error_identifier: "email_in_use" } } : { status: 422, json: { error_identifier: "link_expired" } },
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
