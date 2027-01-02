import { AuthService } from "../auth/api/auth";
import { Auth } from "../auth/auth";
import { BrandConnectionsService } from "../brand-connections/api/brand-connections";
import { createLogger } from "../logger";
import { NewsletterService } from "../newsletter";
import { OAuthService } from "../oauth/api/oauth";
import { ProfileService } from "../profile";
import { EmailChangeService } from "../profile/api/email-change";
import { CaptchaService } from "../shared/captcha";
import { captureException } from "../shared/sentry";
import { unidyState } from "../shared/store/unidy-store";
import { SubscriptionsService, TicketsService, TicketTransfersService } from "../ticketable";
import { TransactionsService } from "../transaction";
import type { ServiceDependencies } from "./base-service";
import { ApiClient, ApiResponse } from "./client";

export * from "../auth/api/auth";
export * from "../brand-connections/api/brand-connections";
export * from "../newsletter/api/newsletters";
export * from "../oauth/api/oauth";
export * from "../profile/api/email-change";
export * from "../profile/api/profile";
export * from "../shared/captcha";
export * from "../ticketable/api/subscriptions";
export * from "../ticketable/api/ticket-transfers";
export * from "../ticketable/api/tickets";
export * from "../transaction/api/transactions";
export * from "./base-service";
export * from "./shared";
export type { StandaloneUnidyClientConfig } from "./standalone";
export { createStandaloneClient, StandaloneApiClient, StandaloneUnidyClient } from "./standalone";

/** Default browser dependencies using Sentry and the SDK logger */
function createBrowserDeps(serviceName: string): ServiceDependencies {
  return {
    logger: createLogger(serviceName),
    errorReporter: {
      captureException: (error, context) => captureException(error, { extra: context }),
    },
    getIdToken: async () => {
      const auth = await Auth.getInstance();
      const token = await auth.getToken();
      return typeof token === "string" ? token : null;
    },
    getLocale: () => unidyState.locale,
  };
}

export class UnidyClient {
  private apiClient: ApiClient;

  newsletters: NewsletterService;
  emailChange: EmailChangeService;
  profile: ProfileService;
  auth: AuthService;
  brandConnections: BrandConnectionsService;
  oauth: OAuthService;
  captcha: CaptchaService;
  tickets: TicketsService;
  ticketTransfers: TicketTransfersService;
  subscriptions: SubscriptionsService;
  transactions: TransactionsService;

  constructor(baseUrl: string, apiKey: string) {
    this.apiClient = new ApiClient(baseUrl, apiKey);

    // Initialize services with browser-specific dependencies
    this.newsletters = new NewsletterService(this.apiClient, createBrowserDeps("NewsletterService"));
    this.emailChange = new EmailChangeService(this.apiClient, createBrowserDeps("EmailChangeService"));
    this.profile = new ProfileService(this.apiClient, createBrowserDeps("ProfileService"));
    this.auth = new AuthService(this.apiClient, createBrowserDeps("AuthService"));
    this.brandConnections = new BrandConnectionsService(this.apiClient, createBrowserDeps("BrandConnectionsService"));
    this.oauth = new OAuthService(this.apiClient, createBrowserDeps("OAuthService"));
    this.captcha = new CaptchaService(this.apiClient, createBrowserDeps("CaptchaService"));
    this.tickets = new TicketsService(this.apiClient, createBrowserDeps("TicketsService"));
    this.ticketTransfers = new TicketTransfersService(this.apiClient, createBrowserDeps("TicketTransfersService"));
    this.subscriptions = new SubscriptionsService(this.apiClient, createBrowserDeps("SubscriptionsService"));
    this.transactions = new TransactionsService(this.apiClient, createBrowserDeps("TransactionsService"));
  }
}

let instance: UnidyClient | null = null;

function getUnidyClient(): UnidyClient {
  if (!unidyState.isConfigured) {
    throw new Error(
      "Config not initialized. Ensure <u-config> is loaded before making API calls by using waitForConfig() to wait for initialization.",
    );
  }

  if (!instance) {
    instance = new UnidyClient(unidyState.baseUrl, unidyState.apiKey);
  }

  return instance;
}

export { ApiClient, ApiResponse, getUnidyClient };
