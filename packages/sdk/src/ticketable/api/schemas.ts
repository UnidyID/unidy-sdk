import * as z from "zod";
import { PaginationMetaSchema } from "../../api/shared";

// Export format and link response schemas
export const ExportFormat = z.enum(["pdf", "pkpass", "google_wallet"]);
export type ExportFormat = z.infer<typeof ExportFormat>;

export const ExportLinkResponseSchema = z.object({
  url: z.string().url(),
  expires_in: z.number(),
});
export type ExportLinkResponse = z.infer<typeof ExportLinkResponseSchema>;

// Input validation schemas for ticketable list parameters
export const TicketableListParamsSchema = z.object({
  page: z.number().int().positive().optional(),
  perPage: z.number().int().positive().max(250).optional(),
  state: z.string().nullish(),
  paymentState: z.string().nullish(),
  orderBy: z.enum(["starts_at", "ends_at", "reference", "created_at"]).optional(),
  orderDirection: z.enum(["asc", "desc"]).optional(),
  serviceId: z.number().int().positive().optional(),
});

// Date transformer for ISO8601 strings
const dateTransformer = z.coerce.date();
const nullableDateTransformer = z.coerce.date().nullable();

// `metadata` and `wallet_export` are Postgres `jsonb` columns. The column type
// permits any JSON value (object, array, primitive, null) and Alba forwards it
// verbatim, so the schema has to match — `z.record(string, unknown)` rejected
// the non-object shapes legacy records carry (`[]`, `false`, plain strings).
// `z.json()` already includes `null` per the JSON spec; no `.nullable()` needed.
const jsonbValue = z.json();

export const TicketableSchema = z.object({
  id: z.uuid(), // unidy_id
  title: z.string(),
  reference: z.string(),
  exportable_to_wallet: z.boolean(),
  // Absent on backends that do not send it yet.
  export_formats: z.array(z.string()).optional(),
  state: z.string(),
  created_at: dateTransformer, // ISO8601(3) -> Date
  updated_at: dateTransformer, // ISO8601(3) -> Date
  user_id: z.uuid(),
  metadata: jsonbValue,
  wallet_export: jsonbValue,
  payment_state: z.string().nullable(),
  currency: z.string().nullable(),
  button_cta_url: z.string().nullable(),
});

// Ticket schema based on TicketSerializer
export const TicketSchema = TicketableSchema.extend({
  text: z.string().nullable(),
  info_banner: z.string().nullable(),
  seating: z.string().nullable(),
  venue: z.string().nullable(),
  starts_at: dateTransformer, // ISO8601(3) -> Date
  ends_at: nullableDateTransformer, // ISO8601(3) -> Date | null
  price: z.number().nullable(), // decimal(8, 2) -> float
  ticket_category_id: z.uuid(),
  // Non-null when the ticket has been transferred to another user (holder_id ≠ user_id).
  // wallet_export / metadata are null and exportable_to_wallet is false in that state.
  holder_id: z.uuid().nullable().optional(),
});

// Tickets list response schema
export const TicketsListResponseSchema = z.object({
  // `transfers_enabled` reflects the brand's ticket transfer setting; absent on backends that do not send it yet.
  meta: PaginationMetaSchema.extend({ transfers_enabled: z.boolean().optional() }),
  results: z.array(TicketSchema),
});

// Subscription schema based on SubscriptionSerializer
export const SubscriptionSchema = TicketableSchema.extend({
  text: z.string(),
  payment_frequency: z.string().nullable(),
  starts_at: nullableDateTransformer, // ISO8601(3) -> Date | null
  ends_at: nullableDateTransformer, // ISO8601(3) -> Date | null
  next_payment_at: nullableDateTransformer, // ISO8601(3) -> Date | null
  price: z.number().nullable(), // decimal(8, 2) -> float
  subscription_category_id: z.uuid(),
});

// Subscriptions list response schema
export const SubscriptionsListResponseSchema = z.object({
  meta: PaginationMetaSchema,
  results: z.array(SubscriptionSchema),
});

// Ticket transfer schemas based on Sdk::TicketTransferSerializer
export const TicketTransferStatusSchema = z.enum(["pending", "accepted", "canceled", "declined", "expired"]);

export const TicketTransferSchema = z.object({
  token: z.string(),
  status: TicketTransferStatusSchema,
  recipient_email: z.string(),
  sender_email: z.string(),
  expires_at: dateTransformer, // ISO8601(3) -> Date
  created_at: dateTransformer, // ISO8601(3) -> Date
  ticket: TicketSchema,
});

// Ticket transfers list response schema. Not paginated — the API returns the
// user's pending, unexpired offers split into incoming and outgoing.
export const TicketTransfersListResponseSchema = z.object({
  incoming: z.array(TicketTransferSchema),
  outgoing: z.array(TicketTransferSchema),
});

// Export types
export type Ticket = z.infer<typeof TicketSchema>;
export type TicketsListResponse = z.infer<typeof TicketsListResponseSchema>;

export type Subscription = z.infer<typeof SubscriptionSchema>;
export type SubscriptionsListResponse = z.infer<typeof SubscriptionsListResponseSchema>;

export type TicketTransfer = z.infer<typeof TicketTransferSchema>;
export type TicketTransferStatus = z.infer<typeof TicketTransferStatusSchema>;
export type TicketTransfersListResponse = z.infer<typeof TicketTransfersListResponseSchema>;

export type TicketableListParams = z.infer<typeof TicketableListParamsSchema>;
