import { ExportFormat, SubscriptionSchema, TicketSchema } from "./schemas";

const ticketablePayload = (extra: Record<string, unknown> = {}) => ({
  id: "6f1c2b9e-3a4d-4e5f-8a6b-7c8d9e0f1a2b",
  title: "Season Ticket",
  reference: "REF-0001",
  exportable_to_wallet: true,
  state: "active",
  created_at: "2026-01-01T10:00:00.000Z",
  updated_at: "2026-01-01T10:00:00.000Z",
  user_id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  metadata: null,
  wallet_export: null,
  payment_state: null,
  currency: null,
  button_cta_url: null,
  text: "Example text",
  price: null,
  ...extra,
});

const ticketPayload = (extra: Record<string, unknown> = {}) =>
  ticketablePayload({
    info_banner: null,
    seating: null,
    venue: null,
    starts_at: "2026-02-01T18:00:00.000Z",
    ends_at: null,
    ticket_category_id: "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
    ...extra,
  });

const subscriptionPayload = (extra: Record<string, unknown> = {}) =>
  ticketablePayload({
    payment_frequency: null,
    starts_at: null,
    ends_at: null,
    next_payment_at: null,
    subscription_category_id: "3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e7f",
    ...extra,
  });

describe("ExportFormat", () => {
  it("accepts google_wallet", () => {
    expect(ExportFormat.parse("google_wallet")).toBe("google_wallet");
  });
});

describe("TicketSchema", () => {
  it("accepts the export formats", () => {
    const parsed = TicketSchema.parse(ticketPayload({ export_formats: ["pdf", "google_wallet"] }));

    expect(parsed.export_formats).toEqual(["pdf", "google_wallet"]);
  });

  it("accepts tickets without export formats from backends that do not send them", () => {
    const parsed = TicketSchema.parse(ticketPayload());

    expect(parsed.export_formats).toBeUndefined();
  });

  it("accepts export formats added by newer backends", () => {
    const parsed = TicketSchema.parse(ticketPayload({ export_formats: ["pdf", "samsung_wallet"] }));

    expect(parsed.export_formats).toEqual(["pdf", "samsung_wallet"]);
  });
});

describe("SubscriptionSchema", () => {
  it("accepts the export formats", () => {
    const parsed = SubscriptionSchema.parse(subscriptionPayload({ export_formats: ["pdf", "pkpass"] }));

    expect(parsed.export_formats).toEqual(["pdf", "pkpass"]);
  });
});
