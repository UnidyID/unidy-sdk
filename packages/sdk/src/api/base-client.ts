import { SDK_VERSION } from "../version";

/**
 * Base API client with shared functionality for both browser and standalone environments.
 */

export interface ApiResponse<T> {
  data?: T;
  success: boolean;
  status: number;
  headers: Headers;
  error?: Error | string;
  connectionError?: boolean;
}

export interface ApiClientConfig {
  baseUrl: string;
  apiKey: string;
  onConnectionChange?: (isConnected: boolean) => void;
}

/** A read older than this may hang on a lost connection, so a new one is sent instead of joining it. */
const JOIN_READS_FOR_MS = 5_000;

/** Writes of all clients on the page. On `globalThis`, because the web components and `sdk-react` each bundle their own copy of this file. */
const pageWrites = globalThis as unknown as Record<symbol, number | undefined>;
const WRITES = Symbol.for("@unidy.io/sdk:writes");
const writeCount = () => pageWrites[WRITES] ?? 0;
const countWrite = () => {
  pageWrites[WRITES] = writeCount() + 1;
};

/** Query parameters that can be passed to GET requests */
export type QueryParams = Record<string, string | number | boolean | undefined | null>;

/**
 * Abstract base class for API clients.
 * Provides shared functionality for making HTTP requests.
 */
export abstract class BaseApiClient {
  /**
   * Error messages that indicate a connection failure rather than a server error.
   * Grouped by source/environment.
   */
  protected static readonly CONNECTION_ERROR_MESSAGES = [
    // Browser fetch API errors
    "Failed to fetch", // Generic browser fetch failure (Chrome)
    "NetworkError", // Firefox network error
    "Load failed", // Safari network error
    "The network connection was lost", // Safari connection lost

    // Chromium/V8 error codes (used by Node.js and Chrome)
    "ERR_CONNECTION_REFUSED", // Server not accepting connections
    "ERR_NETWORK", // General network error
    "ERR_INTERNET_DISCONNECTED", // No internet connection

    // Node.js system error codes
    "ECONNREFUSED", // Connection refused by server
    "ENOTFOUND", // DNS lookup failed
    "EAI_AGAIN", // Temporary DNS failure
  ];

  protected onConnectionChange?: (isConnected: boolean) => void;

  public baseUrl: string;
  public api_key: string;

  private readonly runningReads = new Map<string, { startedAt: number; response: Promise<ApiResponse<unknown>> }>();

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl;
    this.api_key = config.apiKey;
    this.onConnectionChange = config.onConnectionChange;
  }

  protected isConnectionError(error: unknown): boolean {
    if (error instanceof Error) {
      return BaseApiClient.CONNECTION_ERROR_MESSAGES.some((msg) => error.message.includes(msg));
    }
    return false;
  }

  protected setConnectionStatus(isConnected: boolean): void {
    this.onConnectionChange?.(isConnected);
  }

  protected baseHeaders(): Headers {
    const h = new Headers();
    h.set("Content-Type", "application/json");
    h.set("Accept", "application/json");
    h.set("Authorization", `Bearer ${this.api_key}`);
    h.set("SDK-Version", SDK_VERSION);
    const locale = this.getLocale();
    if (locale) {
      h.set("Accept-Language", locale);
    }
    return h;
  }

  /** Override in subclasses to provide the active UI locale for the Accept-Language header. */
  protected getLocale(): string | undefined {
    return undefined;
  }

  protected mergeHeaders(base: Headers, extra?: HeadersInit): Headers {
    const out = new Headers(base);
    if (extra) {
      new Headers(extra).forEach((v, k) => {
        out.set(k, v);
      });
    }
    return out;
  }

  /**
   * Builds a query string from params, filtering out undefined/null values.
   */
  protected buildQueryString(params?: QueryParams): string {
    if (!params) return "";

    const filtered = Object.entries(params)
      .filter(([_, v]) => v !== undefined && v !== null)
      .map(([k, v]) => [k, String(v)]);

    if (filtered.length === 0) return "";

    return `?${new URLSearchParams(Object.fromEntries(filtered)).toString()}`;
  }

  /**
   * Override this in subclasses to add environment-specific request options.
   */
  protected abstract getRequestOptions(): RequestInit;

  /**
   * Override this in subclasses to handle connection errors (e.g., Sentry reporting).
   */
  protected abstract handleConnectionError(error: unknown, endpoint: string, method: string): void;

  protected async request<T>(method: string, endpoint: string, body?: object, headers?: HeadersInit): Promise<ApiResponse<T>> {
    let res: Response | null = null;
    try {
      res = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        ...this.getRequestOptions(),
        headers: this.mergeHeaders(this.baseHeaders(), headers),
        body: body ? JSON.stringify(body) : undefined,
      });

      let data: T | undefined;
      try {
        data = await res.json();
      } catch {
        data = undefined;
      }

      this.setConnectionStatus(true);

      return {
        data,
        status: res.status,
        headers: res.headers,
        success: res.ok,
        connectionError: false,
      };
    } catch (error) {
      const connectionFailed = this.isConnectionError(error);

      if (connectionFailed) {
        this.setConnectionStatus(false);
        this.handleConnectionError(error, endpoint, method);
      }

      return {
        status: res?.status ?? (connectionFailed ? 0 : 500),
        error: error instanceof Error ? error.message : String(error),
        headers: res?.headers ?? new Headers(),
        success: false,
        data: undefined,
        connectionError: connectionFailed,
      };
    }
  }

  /**
   * Reads of the signed-in user that are identical and still running share one request, e.g. two `useProfile()` hooks on a page.
   * Other GETs may create something (a passkey challenge, a session), so each of them is sent.
   */
  async get<T>(endpoint: string, headers?: HeadersInit, params?: QueryParams): Promise<ApiResponse<T>> {
    const path = `${endpoint}${this.buildQueryString(params)}`;
    const allHeaders = this.mergeHeaders(this.baseHeaders(), headers);
    if (!allHeaders.has("X-ID-Token")) return this.request<T>("GET", path, undefined, headers);

    const key = JSON.stringify([writeCount(), this.baseUrl, path, Array.from(allHeaders)]);
    const running = this.runningReads.get(key);
    if (running && Date.now() - running.startedAt < JOIN_READS_FOR_MS) {
      const response = (await running.response) as ApiResponse<T>;
      // Its own copy, so callers can't change each other's data.
      return { ...response, data: response.data && JSON.parse(JSON.stringify(response.data)) };
    }

    const response = this.request<T>("GET", path, undefined, headers);
    const read = { startedAt: Date.now(), response };
    this.runningReads.set(key, read);
    try {
      return await response;
    } finally {
      if (this.runningReads.get(key) === read) this.runningReads.delete(key);
    }
  }

  async post<T>(endpoint: string, body: object, headers?: HeadersInit): Promise<ApiResponse<T>> {
    return this.write<T>("POST", endpoint, body, headers);
  }

  async patch<T>(endpoint: string, body: object, headers?: HeadersInit): Promise<ApiResponse<T>> {
    return this.write<T>("PATCH", endpoint, body, headers);
  }

  async delete<T>(endpoint: string, headers?: HeadersInit): Promise<ApiResponse<T>> {
    return this.write<T>("DELETE", endpoint, undefined, headers);
  }

  /** A read that started before or during a write may miss its change, so later reads must not join it. */
  private async write<T>(method: string, endpoint: string, body?: object, headers?: HeadersInit): Promise<ApiResponse<T>> {
    countWrite();
    try {
      return await this.request<T>(method, endpoint, body, headers);
    } finally {
      countWrite();
    }
  }
}
