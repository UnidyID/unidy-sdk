import { expect, type Page, test } from "@playwright/test";
import { routes } from "../../../config";

const SIGN_IN_ID = "test-sign-in-id";
const EMAIL = "reset@example.com";
const RESET_TOKEN = "valid-reset-token";
const JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTEiLCJzaWQiOiJ0ZXN0LXNpZ24taW4taWQiLCJlbWFpbCI6InJlc2V0QGV4YW1wbGUuY29tIiwiZXhwIjo5OTk5OTk5OTk5fQ.signature";

const resetUrl = `${routes.auth}?reset_password_token=${RESET_TOKEN}`;

type ResetReply = { status: number; body?: unknown };

async function openResetLink(page: Page, reply: ResetReply) {
  const resetRequests: unknown[] = [];

  await page.addInitScript(
    ({ sid, email }) => {
      localStorage.setItem("unidy_signin_id", sid);
      localStorage.setItem("unidy_email", email);
    },
    { sid: SIGN_IN_ID, email: EMAIL },
  );

  await page.route(/\/api\/sdk\/v1\/sign_ins\/[^/]+\/password_reset(\?.*)?$/, (route) => {
    const request = route.request();

    if (request.method() === "GET") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ valid: true }) });
    }

    if (request.method() === "PATCH") {
      resetRequests.push(request.postDataJSON());
      return route.fulfill({
        status: reply.status,
        contentType: "application/json",
        body: reply.body === undefined ? "" : JSON.stringify(reply.body),
      });
    }

    return route.fallback();
  });

  await page.goto(resetUrl);
  await expect(page.getByRole("heading", { name: "Reset Your Password" })).toBeVisible();

  return resetRequests;
}

async function submitNewPassword(page: Page) {
  await page.getByRole("textbox", { name: "New Password" }).fill("NewPassword1!");
  await page.getByRole("textbox", { name: "Password Confirmation" }).fill("NewPassword1!");
  await page.locator("u-submit-button[for='resetPassword']").getByRole("button").click();
}

test.describe("Auth - Password reset with auto-login", () => {
  test("signs the user in and keeps them signed in after a reload", async ({ page }) => {
    const resetRequests = await openResetLink(page, { status: 201, body: { jwt: JWT, refresh_token: "refresh-token" } });

    await submitNewPassword(page);

    await expect(page.getByTestId("signed.in.view")).toBeVisible();
    expect(resetRequests).toEqual([expect.objectContaining({ token: RESET_TOKEN, auto_login: true })]);

    await page.reload();
    await expect(page.getByTestId("signed.in.view")).toBeVisible();
  });

  test("continues on the missing-fields step when required fields are missing", async ({ page }) => {
    await openResetLink(page, {
      status: 424,
      body: {
        error_identifier: "missing_required_fields",
        meta: {
          fields: { first_name: { value: null, type: "text", required: true, label: "First name", attr_name: "first_name" } },
          sid: SIGN_IN_ID,
        },
      },
    });

    await submitNewPassword(page);

    await expect(page.getByRole("heading", { name: "Complete Your Profile" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Reset Your Password" })).toBeHidden();
  });

  test("returns to the email step with a success message when the sign-in has expired", async ({ page }) => {
    await openResetLink(page, { status: 422, body: { error_identifier: "sign_in_expired" } });

    await submitNewPassword(page);

    await expect(page.getByText("Password reset successfully")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
    await expect(page.getByTestId("signed.in.view")).toBeHidden();
  });

  test("stays on the reset step with an error when the password is rejected", async ({ page }) => {
    await openResetLink(page, {
      status: 422,
      body: { error_identifier: "invalid_password", error_details: { password: ["too_short"] } },
    });

    await submitNewPassword(page);

    const resetStep = page.locator("u-signin-step[name='reset-password']");
    await expect(resetStep.getByRole("heading", { name: "Reset Your Password" })).toBeVisible();
    await expect(resetStep.locator("u-error-message[for='resetPassword']")).toHaveText("Invalid password");
    await expect(page.getByText("Password reset successfully")).toBeHidden();
  });
});
