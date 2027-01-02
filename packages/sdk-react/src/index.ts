// Provider

// Re-export commonly needed SDK types
export type {
  AttributeBrand,
  BrandConnection,
  BrandConnectionArgs,
  BrandConnectionCreateResult,
  BrandConnectionDestroyResult,
  BrandConnectionError,
  BrandConnectionErrorIdentifier,
  BrandConnectionErrorResponse,
  BrandConnectionsListResult,
  CheckConsentResponse,
  ConnectRequest,
  CreateSignInResponse,
  CreateSubscriptionsPayload,
  CreateSubscriptionsResponse,
  DisconnectServiceResult,
  EmailChangeCredential,
  EmailChangeError,
  EmailChangePasskeyOptions,
  EmailChangePasskeyResult,
  EmailChangeProof,
  EmailChangeResult,
  EmailChangeState,
  GrantConsentRequest,
  InternalMatchingConfig,
  InternalMatchResult,
  JumpToServiceRequest,
  JumpToUnidyRequest,
  ListServicesResult,
  Newsletter,
  NewsletterSubscription,
  OAuthApplication,
  OAuthScope,
  OAuthTokenResponse,
  PaginationMeta,
  PasskeyCredential,
  PasskeyOptionsResponse,
  Preference,
  PreferenceGroup,
  Service,
  StandaloneUnidyClientConfig,
  Subscription,
  Ticket,
  TicketTransfer,
  TicketTransferStatus,
  TicketTransfersListResponse,
  TicketTransferTicketActionResult,
  TicketTransferTicketArgs,
  TokenResponse,
  Transaction,
  TransactionLineItem,
  UpdateConsentRequest,
  UserProfileData,
  UserProfileFormError,
} from "@unidy.io/sdk/standalone";
// Re-export the base client class
export { StandaloneUnidyClient } from "@unidy.io/sdk/standalone";
// Auth utilities
export { authStorage } from "./auth/auth-storage";
// Auth hooks
export { useLogin } from "./auth/hooks/use-login";
export { useSession } from "./auth/hooks/use-session";
export { getSocialAuthUrl } from "./auth/social-auth";
export type {
  AuthErrors,
  AuthStep,
  LoginOptions,
  UseLoginOptions,
  UseLoginReturn,
  UseSessionOptions,
  UseSessionReturn,
} from "./auth/types";
// Enhanced client (auto-wires getIdToken to auth storage)
export { createStandaloneClient } from "./client";
// Jump-to hooks
export type { UseJumpToOptions, UseJumpToReturn } from "./hooks/jump-to/use-jump-to";
export { useJumpTo } from "./hooks/jump-to/use-jump-to";
// Newsletter hooks
export type { UseNewsletterLoginReturn } from "./hooks/newsletter/use-newsletter-login";
export { useNewsletterLogin } from "./hooks/newsletter/use-newsletter-login";
export type {
  ExistingSubscription,
  UseNewsletterPreferenceCenterArgs,
  UseNewsletterPreferenceCenterReturn,
} from "./hooks/newsletter/use-newsletter-preference-center";
export { useNewsletterPreferenceCenter } from "./hooks/newsletter/use-newsletter-preference-center";
export type { UseNewsletterResendConfirmationReturn } from "./hooks/newsletter/use-newsletter-resend-confirmation";
export { useNewsletterResendConfirmation } from "./hooks/newsletter/use-newsletter-resend-confirmation";
export type { SubscribeArgs, UseNewsletterSubscribeReturn } from "./hooks/newsletter/use-newsletter-subscribe";
export { useNewsletterSubscribe } from "./hooks/newsletter/use-newsletter-subscribe";
// OAuth hooks
export type { UseOAuthOptions, UseOAuthReturn } from "./hooks/oauth/use-oauth";
export { useOAuth } from "./hooks/oauth/use-oauth";
export type { UseProfileOptions, UseProfileReturn } from "./hooks/profile/use-profile";
// Profile hook
export { useProfile } from "./hooks/profile/use-profile";
// Internal matching hooks
export type {
  CheckMatchOutcome,
  ConfirmMatchOutcome,
  SkipMatchOutcome,
  UseInternalMatchingOptions,
  UseInternalMatchingReturn,
} from "./hooks/registration/use-internal-matching";
export { useInternalMatching } from "./hooks/registration/use-internal-matching";
// Registration hooks
export type {
  CreateAndRegisterPasskeyArgs,
  RegisterPasskeyArgs,
  UseRegistrationArgs,
  UseRegistrationReturn,
} from "./hooks/registration/use-registration";
export { useRegistration } from "./hooks/registration/use-registration";
export type { UsePaginationOptions, UsePaginationReturn } from "./hooks/ticketable/use-pagination";
// Ticketable hooks
export { usePagination } from "./hooks/ticketable/use-pagination";
export type { UseTicketTransfersOptions, UseTicketTransfersReturn } from "./hooks/ticketable/use-ticket-transfers";
export { useTicketTransfers } from "./hooks/ticketable/use-ticket-transfers";
export type {
  ExportFormat,
  ExportLinkResponse,
  TicketableFilter,
  TicketableType,
  UseTicketablesOptions,
  UseTicketablesReturn,
} from "./hooks/ticketable/use-ticketables";
export { useTicketables } from "./hooks/ticketable/use-ticketables";
// Transaction hooks
export type { TransactionFilter, UseTransactionsOptions, UseTransactionsReturn } from "./hooks/transaction/use-transactions";
export { useTransactions } from "./hooks/transaction/use-transactions";
export type { UnidyProviderProps } from "./provider";
export { UnidyProvider, useUnidyClient } from "./provider";

// Types
export type { HookCallbacks } from "./types";

// Utility
export { isSuccess } from "./utils";
