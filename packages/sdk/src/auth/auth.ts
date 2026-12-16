import { jwtDecode } from "jwt-decode";
import type { UnidyClient } from "../api";
import { getUnidyClient } from "../api";
import { t } from "../i18n";
import { captureException } from "../shared/sentry";
import { waitForConfig } from "../shared/store/unidy-store";
import { AuthHelpers } from "./auth-helpers";
import { authState, authStore } from "./store/auth-store";

export const DEFAULT_TOKEN_EXPIRATION_BUFFER_SECONDS = 10;

/**
 * Decoded JWT payload for Unidy auth tokens.
 */
export interface TokenPayload {
  /** Unidy user id (subject). */
  sub: string;
  /** Sign-in session id. */
  sid: string;
  /** Expiration time (Unix seconds). */
  exp: number;
  /** Issued-at time (Unix seconds). */
  iat: number;
  /** Issuer. */
  iss: string;
  /** Audience. */
  aud: string;
  /** Nonce. */
  nonce: string;
  /** Time of authentication (Unix seconds). */
  auth_time: number;
  /** User email. */
  email: string;
  /** Whether the email has been verified. */
  email_verified: boolean;
  [key: string]: unknown;
}

/**
 * Auth-specific error with a machine-readable code and whether re-authentication is required.
 */
export type AuthError = Error & {
  code: "TOKEN_EXPIRED" | "REFRESH_FAILED" | "NO_TOKEN" | "INVALID_TOKEN" | "SIGN_IN_NOT_FOUND" | "SIGN_OUT_FAILED";
  requiresReauth: boolean;
};

/**
 * Singleton auth service: token validation, refresh, logout, and auth flow state (step, email, navigation).
 */
export class Auth {
  private static instance: Auth;
  private static initializationPromise: Promise<Auth> | null = null;

  /** Helper methods for redirects, token refresh, and sign-in step recovery. */
  readonly helpers: AuthHelpers;

  private _ready: Promise<void>;
  private _resolveReady!: () => void;

  private constructor(client: UnidyClient) {
    this.helpers = new AuthHelpers(client);
    this._ready = new Promise((resolve) => {
      this._resolveReady = resolve;
    });
  }

  /**
   * Resolves when the current auth operation has settled — either the initial session-restore
   * check-signed-in has completed, or a logout has finished. Await this before performing
   * one-shot auth state reads to avoid races with async session restore or in-flight sign-out.
   *
   * @example
   * ```js
   * const auth = await Auth.getInstance();
   * await auth.ready;
   * console.log(authState.authenticated); // reliable after restore/logout settles
   * ```
   */
  get ready(): Promise<void> {
    return this._ready;
  }

  /** @internal — called by <u-config> once checkSignedIn() completes. */
  markReady(): void {
    this._resolveReady();
  }

  private resetReady(): void {
    this._ready = new Promise((resolve) => {
      this._resolveReady = resolve;
    });
  }

  /** Known error codes for email, magic code, password, and general auth flows. */
  static Errors = {
    email: {
      NOT_FOUND: "account_not_found",
    },
    general: {
      ACCOUNT_LOCKED: "account_locked",
      SIGN_IN_ALREADY_PROCESSED: "sign_in_already_processed",
      SIGN_IN_EXPIRED: "sign_in_expired",
      SIGN_IN_NOT_FOUND: "sign_in_not_found",
    },
    magicCode: {
      EXPIRED: "magic_code_expired",
      NOT_VALID: "magic_code_not_valid",
      RECENTLY_CREATED: "magic_code_recently_created",
      USED: "magic_code_used",
    },
    password: {
      INVALID: "invalid_password",
      NOT_SET: "password_not_set",
      RESET_PASSWORD_ALREADY_SENT: "reset_password_already_sent",
    },
    passwordReset: {
      PASSWORD_TOO_WEAK: "password_too_weak",
    },
  } as const;

  /**
   * Returns the singleton Auth instance, initializing it (and waiting for config) if needed.
   * Multiple concurrent callers share the same in-flight initialization promise so that
   * initialize() — and therefore recoverSignInStep() — is never called more than once.
   */
  static getInstance(): Promise<Auth> {
    if (Auth.instance) {
      return Promise.resolve(Auth.instance);
    }
    if (!Auth.initializationPromise) {
      Auth.initializationPromise = waitForConfig()
        .then(() => Auth.initialize(getUnidyClient()))
        .catch((err) => {
          Auth.initializationPromise = null;
          throw err;
        });
    }
    return Auth.initializationPromise;
  }

  /**
   * Creates and configures the singleton Auth instance (redirect handling, reset-password, token check, step recovery).
   * Idempotent: returns existing instance if already initialized.
   *
   * @param client - Unidy API client used for auth requests.
   */
  static async initialize(client: UnidyClient): Promise<Auth> {
    if (Auth.instance) {
      return Auth.instance;
    }

    Auth.instance = new Auth(client);

    Auth.instance.helpers.handleSocialAuthRedirect();
    Auth.instance.helpers.extractSidFromUrl();
    await Auth.instance.helpers.handleResetPasswordRedirect();
    await Auth.instance.helpers.handleInvitationRedirect();

    // Don't restore an existing authenticated session if an invitation redirect was
    // just processed — the invitation flow takes precedence over a stored token.
    if (authState.step !== "invited") {
      if (Auth.instance.isTokenValid(authState.token)) {
        authStore.setAuthenticated(true);
        // Restore sid from the stored JWT so refreshToken() can use it on the first refresh.
        try {
          const decoded = jwtDecode<TokenPayload>(authState.token as string);
          if (decoded.sid) authStore.setSignInId(decoded.sid);
        } catch {
          /* ignore — token already passed isTokenValid */
        }
      } else if (authState.refreshToken) {
        await Auth.instance.helpers.refreshToken();
      }
    }

    // Resume auth flow after page reload or new tab by recovering the sign-in step
    Auth.instance.helpers.recoverSignInStep();

    Auth.initializationPromise = null;
    return Auth.instance;
  }

  /** Whether the Auth singleton has been initialized. */
  static isInitialized(): boolean {
    return !!Auth.instance;
  }

  /**
   * Checks whether a JWT token is valid and not expired.
   *
   * @param token - The JWT token to validate. Can be a raw JWT string, a decoded TokenPayload, or null.
   * @param expirationBuffer - Number of seconds before actual expiration to consider the token invalid, used to prevent race conditions with preemptive token refresh. Defaults to 10 seconds.
   * @returns `true` if the token is valid and won't expire within the buffer period, `false` otherwise.
   * @throws Error if expirationBuffer is not positive number
   */
  isTokenValid(token: string | TokenPayload | null, expirationBuffer = DEFAULT_TOKEN_EXPIRATION_BUFFER_SECONDS): boolean {
    if (!Number.isFinite(expirationBuffer) || expirationBuffer <= 0) {
      throw new Error("expirationBuffer must be a positive finite number");
    }

    try {
      let decoded: TokenPayload | null;

      if (typeof token === "string") {
        decoded = jwtDecode<TokenPayload>(token);
      } else {
        decoded = token;
      }

      if (!decoded) return false;

      if (typeof decoded.exp !== "number" || !Number.isFinite(decoded.exp)) {
        return false;
      }

      const currentTime = Date.now() / 1000;
      return decoded.exp > currentTime + expirationBuffer;
    } catch (error) {
      captureException(error);
      return false;
    }
  }

  /** Returns whether the user has a valid token (after refresh if needed). */
  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return typeof token === "string";
  }

  /**
   * Returns a valid access token, refreshing it if expired. Use this for authenticated API calls.
   *
   * @returns The JWT string, or an AuthError if refresh fails or no token is available.
   */
  async getToken(): Promise<string | AuthError> {
    const currentToken = authState.token;

    if (currentToken && this.isTokenValid(currentToken)) {
      return currentToken;
    }

    // Clear a stale auth error so a successful refresh isn't blocked by a previous failure.
    authStore.setGlobalError("auth", null);
    await this.helpers.refreshToken();

    if (authState.globalErrors.auth || !authState.token || !this.isTokenValid(authState.token)) {
      return this.createAuthError(t("errors.refresh_failed"), "REFRESH_FAILED", true);
    }

    return authState.token as string;
  }

  /**
   * Returns the decoded JWT payload for the current user, or null if not authenticated or decode fails.
   */
  async userTokenPayload(): Promise<TokenPayload | null> {
    const token = await this.getToken();

    if (typeof token !== "string") {
      return null;
    }

    if (!token) {
      return null;
    }

    try {
      return jwtDecode<TokenPayload>(token);
    } catch (error) {
      captureException(error);
      return null;
    }
  }

  /**
   * Logs the user out (backend call when possible) and clears local auth state. Local state is always cleared even if backend fails.
   *
   * @param globalLogout - When `true`, requests termination of all sessions on the server (global logout). Defaults to `true` only when the session was detected server-side (SSO); `false` for SDK-initiated logins. Pass `true` explicitly to force a full session termination regardless of how the user authenticated.
   * @returns `true` on success, or an AuthError if backend logout failed.
   */
  async logout(globalLogout?: boolean): Promise<boolean | AuthError> {
    // With no access token at all (e.g. a fresh tab whose session-restore refresh is still in
    // flight), get one first — the backend rejects a sign-out without X-ID-Token.
    if (!authState.token && authState.refreshToken) {
      await this.getToken();
    }

    // Capture sign-in context before reset — helpers.logout() needs it to call the sign-out
    // endpoint, but authStore.reset() drops the live session (in-memory state reverts to the
    // values read from storage at page load). The backend accepts expired ID tokens for
    // sign-out (it only matches the sid claim), so the stored token is sent as-is.
    const idToken = authState.token;
    const signInId = authState.sid;
    const backendSignedIn = authState.backendSignedIn;

    // Clear local state immediately so any navigation during the sign-out network
    // call finds no tokens to restore (prevents session-restore race on the next page).
    authStore.reset();
    // Re-arm ready so SPA routes that await auth.ready wait for sign-out to settle.
    this.resetReady();

    const [error, _] = await this.helpers.logout(globalLogout, signInId, backendSignedIn, idToken);

    // Mark settled regardless of outcome — local state is already cleared.
    this.markReady();

    document.dispatchEvent(new CustomEvent("unidySignOut", { bubbles: false }));

    if (error) {
      return this.createAuthError(t("errors.sign_out_failed", { reason: error }), "SIGN_OUT_FAILED", false);
    }

    return true;
  }

  /** Email from the current auth flow or session, if available. */
  getEmail(): string | null {
    return authState.email;
  }

  /** Whether the auth flow can navigate back to the previous step. */
  canGoBack(): boolean {
    return authStore.canGoBack();
  }

  /** Navigates the auth flow back one step. Returns whether the navigation was performed. */
  goBack(): boolean {
    return authStore.goBack();
  }

  /** Resets the auth flow to the initial step. */
  restart(): void {
    authStore.restart();
  }

  /** Current step identifier of the auth flow (e.g. "email", "magic_code"). */
  getCurrentStep(): string | undefined {
    return authState.step;
  }

  /** Builds an AuthError with the given message, code, and requiresReauth flag. */
  private createAuthError(message: string, code: AuthError["code"], requiresReauth = false): AuthError {
    const error = new Error(message) as AuthError;
    error.code = code;
    error.requiresReauth = requiresReauth;

    return error;
  }
}
