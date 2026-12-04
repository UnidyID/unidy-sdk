import { routes } from "../../config";
import { expect, test } from "../../fixtures";

const paginatedResponse = (page: number, last: number) => ({
  results: [],
  meta: { count: last * 10, page, limit: 10, last, prev: page > 1 ? page - 1 : null, next: page < last ? page + 1 : null },
});

const EMPTY_TICKETS_RESPONSE = {
  results: [],
  meta: { count: 0, page: 1, limit: 10, last: 1, prev: null, next: null },
};

const EXPORT_FORMATS = ["pdf", "pkpass", "google_wallet"] as const;

const ticketFixture = (overrides: Record<string, unknown> = {}) => ({
  id: "11111111-1111-4111-8111-111111111111",
  title: "Concert Ticket",
  reference: "TCK-001",
  exportable_to_wallet: false,
  state: "active",
  created_at: "2026-07-01T10:00:00.000Z",
  updated_at: "2026-07-01T10:00:00.000Z",
  user_id: "22222222-2222-4222-8222-222222222222",
  metadata: {},
  wallet_export: {},
  payment_state: "paid",
  currency: "EUR",
  button_cta_url: null,
  text: null,
  info_banner: null,
  seating: null,
  venue: null,
  starts_at: "2026-08-01T18:00:00.000Z",
  ends_at: null,
  price: 49.99,
  ticket_category_id: "33333333-3333-4333-8333-333333333333",
  ...overrides,
});

const ticketsResponse = (tickets: ReturnType<typeof ticketFixture>[]) => ({
  results: tickets,
  meta: { count: tickets.length, page: 1, limit: 10, last: 1, prev: null, next: null },
});

test.describe("u-ticketable-list - authenticated user", () => {
  test.use({ storageState: "playwright/.auth/user.json" });

  test("renders ticketable list when signed in", async ({ page, authenticatedContext: _authenticatedContext }) => {
    await page.goto(routes.ticketable);
    await expect(page.getByRole("heading", { name: "My Tickets", exact: true })).toBeVisible();
    const listHost = page.locator("u-ticketable-list").first();
    await expect(listHost).toBeVisible();
    // On schema-parse failure the component renders only an <h1> with the error
    // prefix — make sure that never reaches the DOM (regression guard for UD-2531).
    await expect(listHost.locator("h1")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
  });

  test("pagination controls mount inside the ticketable list", async ({ page, authenticatedContext: _authenticatedContext }) => {
    await page.goto(routes.ticketable);
    await expect(page.locator("u-pagination-button[direction='prev']")).toBeAttached();
    await expect(page.locator("u-pagination-button[direction='next']")).toBeAttached();
    await expect(page.locator("u-pagination-page")).toBeAttached();
  });

  test("pagination controls render and reflect pagination meta without a manually wired store", async ({
    page,
    authenticatedContext: _authenticatedContext,
  }) => {
    await page.route("**/api/sdk/v1/tickets**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(paginatedResponse(1, 3)) }),
    );

    // Track both ticket API responses (one per u-ticketable-list on the demo page).
    // The pagination controls live in the second list, so we must wait for that
    // list's loadData() to complete before asserting on the store state.
    let responseCount = 0;
    const bothResponsesReceived = new Promise<void>((resolve) => {
      page.on("response", (resp) => {
        if (resp.url().includes("/api/sdk/v1/tickets") && resp.status() === 200 && ++responseCount >= 2) {
          resolve();
        }
      });
    });

    await page.goto(routes.ticketable);
    await bothResponsesReceived;

    // prev disabled on first page, next enabled — store must have been created automatically
    await expect(page.locator("u-pagination-button[direction='prev'] button")).toBeVisible();
    await expect(page.locator("u-pagination-button[direction='prev'] button")).toBeDisabled();
    await expect(page.locator("u-pagination-button[direction='next'] button")).toBeVisible();
    await expect(page.locator("u-pagination-button[direction='next'] button")).toBeEnabled();
    await expect(page.locator("u-pagination-page")).toContainText("Page 1 of 3");
  });

  test('shows slot="empty" content when the list returns zero items', async ({ page, authenticatedContext: _authenticatedContext }) => {
    await page.route("**/api/sdk/v1/tickets**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_TICKETS_RESPONSE) }),
    );

    await page.goto(routes.ticketable);

    await expect(page.locator("#empty-message")).toBeVisible();
    await expect(page.locator("#empty-message")).toHaveText("No tickets found.");
  });

  test('does not show slot="empty" content while loading', async ({ page, authenticatedContext: _authenticatedContext }) => {
    let releaseRoute!: () => void;
    const routeHeld = new Promise<void>((resolve) => {
      releaseRoute = resolve;
    });

    await page.route("**/api/sdk/v1/tickets**", async (route) => {
      await routeHeld;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_TICKETS_RESPONSE) });
    });

    await Promise.all([page.waitForRequest((req) => req.url().includes("/api/sdk/v1/tickets")), page.goto(routes.ticketable)]);

    // Component has made the request but response is held — still in loading state
    await expect(page.locator("#empty-message")).not.toBeVisible();
    releaseRoute();
  });

  test("enables each export button only for a format in export_formats", async ({ page, authenticatedContext: _authenticatedContext }) => {
    const tickets = [ticketFixture({ exportable_to_wallet: true, export_formats: ["pdf", "google_wallet"] })];
    await page.route("**/api/sdk/v1/tickets**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ticketsResponse(tickets)) }),
    );

    await page.goto(routes.ticketable);

    const row = page.locator("#tickets-table-body tr", { hasText: "Concert Ticket" });
    await expect(row.locator('u-ticketable-export[format="pdf"] button')).toBeEnabled();
    await expect(row.locator('u-ticketable-export[format="google_wallet"] button')).toBeEnabled();
    await expect(row.locator('u-ticketable-export[format="pkpass"] button')).toBeVisible();
    await expect(row.locator('u-ticketable-export[format="pkpass"] button')).toBeDisabled();
  });

  test("falls back to exportable_to_wallet for every format without export_formats", async ({
    page,
    authenticatedContext: _authenticatedContext,
  }) => {
    const tickets = [
      ticketFixture({ title: "Exportable Ticket", exportable_to_wallet: true }),
      ticketFixture({ id: "44444444-4444-4444-8444-444444444444", title: "Locked Ticket" }),
      ticketFixture({
        id: "55555555-5555-4555-8555-555555555555",
        title: "Transferred Ticket",
        exportable_to_wallet: true,
        holder_id: "66666666-6666-4666-8666-666666666666",
      }),
    ];
    await page.route("**/api/sdk/v1/tickets**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ticketsResponse(tickets)) }),
    );

    await page.goto(routes.ticketable);

    const exportableRow = page.locator("#tickets-table-body tr", { hasText: "Exportable Ticket" });
    const lockedRow = page.locator("#tickets-table-body tr", { hasText: "Locked Ticket" });
    const transferredRow = page.locator("#tickets-table-body tr", { hasText: "Transferred Ticket" });
    for (const format of EXPORT_FORMATS) {
      await expect(exportableRow.locator(`u-ticketable-export[format="${format}"] button`)).toBeEnabled();
      await expect(lockedRow.locator(`u-ticketable-export[format="${format}"] button`)).toBeDisabled();
      await expect(transferredRow.locator(`u-ticketable-export[format="${format}"] button`)).toBeDisabled();
    }
  });
});

test.describe("u-ticketable-list - unauthenticated user", () => {
  test("shows signed-out copy and login link", async ({ page }) => {
    await page.goto(routes.ticketable);
    await expect(page.getByText("You need to sign in to view your tickets")).toBeVisible();
    await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  });
});
