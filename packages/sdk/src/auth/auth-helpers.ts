import { jwtDecode } from "jwt-decode";
import type {
  AccountUnconfirmedResponse,
  BrandConnectionRequiredResponse,
  CreateSignInResponse,
  RequiredFieldsResponse,
  ResendDelayResponse,
  TokenResponse,
  UnidyClient,
} from "../api";
import { authState, authStore } from "../auth/store/auth-store";
import { t } from "../i18n";
import { createLogger } from "../logger";
import type { ProfileRaw } from "../profile";
import { state as profileState } from "../profile/store/profile-store";
import { captchaManager, isCaptchaError } from "../shared/captcha";
import { Flash } from "../shared/store/flash-store";
import { clearUrlParam } from "../shared/utils/url-utils";
import type { InvalidPasswordResponse } from "./api";
import type { TokenPayload } from "./auth";
import { PasskeyAuth, type PasskeyContinuationOptions, type PasskeyRegistrationContext, type PasskeySignInOptions } from "./passkey-auth";
import { completeAuthSession } from "./session";

const SIGN_IN_CONTINUATION_ERRORS: readonly string[] = ["brand_connection_required", "missing_required_fields", "account_unconfirmed"];
// An auto-login password reset returns these only after the new password is saved.
const ERRORS_AFTER_PASSWORD_RESET: readonly string[] = [
  ...SIGN_IN_CONTINUATION_ERRORS,
  "sign_in_expired",
  "sign_in_already_processed",
  "account_locked",
];

export class AuthHelpers {
  private client: UnidyClient;
  private logger = createLogger("AuthHelpers");
  private refreshTokenPromise: Promise<void> | null = null;
  private passkeys: PasskeyAuth;

  constructor(client: UnidyClient) {
    this.client = client;
    this.passkeys = new PasskeyAuth(client, (response) => this.handleAuthSuccess(response));
  }

  async createSignIn(email: string, password?: string, sendMagicCode?: boolean) {
    if (!email) {
      throw new Error(t("errors.required_field", { field: "Email" }));
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();
    // Whatever this lookup returns, the previous one's brands no longer describe it
    authStore.setBrands([]);

    // Execute captcha if enabled for login
    let captchaToken: string | undefined;
    try {
      const captchaResult = await captchaManager.execute("login");
      captchaToken = captchaResult?.token;
    } catch (captchaError) {
      this.logger.error("Captcha execution failed:", captchaError);
      authStore.setGlobalError("captcha", "captcha_execution_failed");
      authStore.setLoading(false);
      return;
    }

    const [error, response] = await this.client.auth.createSignIn({
      payload: { email, password, sendMagicCode, originUrl: window.location.href, captchaToken },
    });

    if (error) {
      if (error === "magic_code_recently_created") {
        authStore.setMagicCodeStep("sent");
        authStore.setStep("magic-code");
        authStore.setLoading(false);
        authStore.setFieldError("magicCode", error);
        return [error, response] as const;
      }

      // Preserve email for registration flow when account is not found
      if (error === "account_not_found") {
        authStore.setEmail(email);
      }
      this.handleAuthError(error, response, password ? "password" : "email");
      return;
    }

    if (password) {
      const token = jwtDecode<TokenPayload>((response as TokenResponse).jwt);
      authStore.setSignInId(token.sid);
      authStore.setToken((response as TokenResponse).jwt);
      authStore.setRefreshToken((response as TokenResponse).refresh_token);
      authStore.setLoading(false);
      authStore.getRootComponentRef()?.onAuth(response as TokenResponse);
      return;
    }

    if (sendMagicCode) {
      authStore.setSignInId((response as CreateSignInResponse).sid);
      authStore.setLoginOptions((response as CreateSignInResponse).login_options);
      authStore.setBrands((response as CreateSignInResponse).brands ?? []);

      if ((response as CreateSignInResponse).login_options?.magic_link === false) {
        authStore.setGlobalError("auth", "magic_link_not_enabled");
        authStore.setLoading(false);

        return ["magic_link_not_enabled", response] as const;
      }

      authStore.setMagicCodeStep("sent");
      authStore.setStep("magic-code");
      authStore.setLoading(false);
      return [error, response] as const;
    }
    const signInResponse = response as CreateSignInResponse;
    authStore.setStep("verification");
    authStore.setEmail(email);
    authStore.setSignInId(signInResponse.sid);
    authStore.setLoginOptions(signInResponse.login_options);
    authStore.setBrands(signInResponse.brands ?? []);
    authStore.setLoading(false);
  }

  async authenticateWithPassword(password: string) {
    if (!authState.sid) {
      throw new Error(t("errors.no_sign_in_id"));
    }

    if (!password) {
      throw new Error(t("errors.required_field", { field: "Password" }));
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    // Execute captcha if enabled for login
    let captchaToken: string | undefined;
    try {
      const captchaResult = await captchaManager.execute("login");
      captchaToken = captchaResult?.token;
    } catch (captchaError) {
      this.logger.error("Captcha execution failed:", captchaError);
      authStore.setGlobalError("captcha", "captcha_execution_failed");
      authStore.setLoading(false);
      return;
    }

    const [error, response] = await this.client.auth.authenticateWithPassword({
      signInId: authState.sid,
      payload: { password, captchaToken },
    });

    if (error) {
      this.handleAuthError(error, response, "password");
    } else {
      authStore.setLoading(false);
      this.handleAuthSuccess(response as TokenResponse);
      return;
    }
  }

  async authenticateWithMagicCode(code: string) {
    if (!authState.sid) {
      throw new Error(t("errors.no_sign_in_id"));
    }

    if (!code) {
      throw new Error(t("errors.magic_code_is_missing"));
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    // Execute captcha if enabled for login
    let captchaToken: string | undefined;
    try {
      const captchaResult = await captchaManager.execute("login");
      captchaToken = captchaResult?.token;
    } catch (captchaError) {
      this.logger.error("Captcha execution failed:", captchaError);
      authStore.setGlobalError("captcha", "captcha_execution_failed");
      authStore.setLoading(false);
      return;
    }

    const [error, response] = await this.client.auth.authenticateWithMagicCode({
      signInId: authState.sid,
      payload: { code, captchaToken },
    });

    if (error) {
      this.handleAuthError(error, response, "magicCode");
      return;
    }

    this.handleAuthSuccess(response as TokenResponse);
  }

  /** Prefetch fresh discoverable options before a user gesture. Returns false if immediate UI is unavailable. */
  prepareImmediatePasskey(): Promise<boolean> {
    return this.passkeys.prepareImmediate();
  }

  /** Authenticate with standard UI (default), opt-in immediate UI, or background conditional autofill. */
  authenticateWithPasskey(options: PasskeySignInOptions = {}) {
    return this.passkeys.authenticate(options);
  }

  /** Continue a typed email with account-scoped passkey login, or create a new registration flow with passkey intent. */
  continueWithPasskey(email: string, options?: PasskeyContinuationOptions) {
    return this.passkeys.continueWithEmail(email, options, (error, response) =>
      this.handleAuthError(error, response, authState.step === "verification" ? undefined : "email"),
    );
  }

  /** @internal Coordinate registration WebAuthn with the browser auth singleton's existing ceremonies. */
  coordinatePasskeyRegistration(run: (context: PasskeyRegistrationContext) => Promise<boolean>): Promise<boolean> {
    return this.passkeys.register(run);
  }

  /** Cancel listening and invalidate pending results; await before another flow replaces the challenge cookie. */
  cancelPasskeyAuthentication(): Promise<void> {
    return this.passkeys.cancel();
  }

  async logout(globalLogout?: boolean, signInId?: string | null, backendSignedIn?: boolean, idToken?: string | null) {
    await this.cancelPasskeyAuthentication();
    // No global auth error on failure: local state is already cleared, so it would only surface
    // in the next visitor's sign-in flow. Callers get the error from the return value instead.
    return this.client.auth.signOut({
      signInId: (signInId ?? authState.sid) as string,
      globalLogout: globalLogout ?? backendSignedIn ?? authState.backendSignedIn,
      idToken: idToken ?? undefined,
    });
  }

  // Single-flight: refresh tokens rotate server-side, so concurrent refreshes with the same
  // token produce one success and spurious permanent failures. All callers share one request.
  refreshToken(): Promise<void> {
    this.refreshTokenPromise ??= this.doRefreshToken().finally(() => {
      this.refreshTokenPromise = null;
    });
    return this.refreshTokenPromise;
  }

  // Each stale retry is triggered by another tab/copy having successfully rotated the token,
  // so 3 covers even a burst of tabs restoring at once without risking an open-ended loop.
  private static readonly MAX_STALE_REFRESH_RETRIES = 3;

  private async doRefreshToken(staleRetriesLeft = AuthHelpers.MAX_STALE_REFRESH_RETRIES): Promise<void> {
    if (!authState.sid && authState.token) {
      // Fallback: decode the stored token to recover the sid
      try {
        const decoded = jwtDecode<TokenPayload>(authState.token);
        if (decoded.sid) authStore.setSignInId(decoded.sid);
      } catch {
        /* ignore */
      }
    }
    if (!authState.sid) {
      this.logger.warn("No sign-in ID in the session");
      return;
    }

    if (!authState.refreshToken) {
      this.logger.warn("No refresh token in the session");
      return;
    }

    const refreshTokenUsed = authState.refreshToken;
    const [error, response] = await this.client.auth.refreshToken({
      signInId: authState.sid,
      refreshToken: refreshTokenUsed,
    });

    if (error) {
      // Only wipe local auth state for permanent backend rejections.
      const isPermanent = error === "invalid_refresh_token" || error === "refresh_token_revoked" || error === "sign_in_not_found";
      if (isPermanent) {
        if (authStore.getPersistedRefreshToken() !== refreshTokenUsed) {
          // Another SDK copy or tab already rotated the token while this request was in
          // flight — adopt its session instead of destroying it with a stale failure.
          this.logger.warn("Ignoring stale refresh failure; a newer refresh token exists");
          const adoptedValidToken = authStore.syncPersistedTokens();
          // A cross-tab rotation can't hand us its access token (sessionStorage is per-tab),
          // so refresh again with the adopted refresh token.
          if (!adoptedValidToken && staleRetriesLeft > 0 && authState.refreshToken) {
            await this.doRefreshToken(staleRetriesLeft - 1);
          }
          return;
        }
        authStore.reset();
      }
      authStore.setGlobalError("auth", error);
    } else {
      authStore.setToken((response as TokenResponse).jwt);
      authStore.setRefreshToken((response as TokenResponse).refresh_token);
    }
  }

  extractSidFromUrl() {
    const sid = this.clearRedirectSignInId();
    if (sid) {
      authStore.setSignInId(sid);
    }
  }

  // Note: This does not validate the SID with an API call to avoid side effects. We assume here that
  // the SID is valid and that the next action won't fail because of it.
  recoverSignInStep(): boolean {
    const pendingStep = authStore.getPendingRecoveryStep();

    if (!pendingStep || !authState.sid) {
      authStore.clearPendingRecovery();
      return false;
    }

    this.logger.info("Recovering sign-in step:", pendingStep);

    const recovered = authStore.applyRecoveryStep();
    if (recovered) {
      this.logger.info("Sign-in step recovered successfully:", pendingStep);
    }

    return recovered;
  }

  async checkSignedIn() {
    if (authState.authenticated) return;

    const [error, response] = await this.client.auth.signedIn();

    if (error) {
      // Silent fail
      return;
    }

    // we only assume that "sso" was used when there isn't an existing sid in the session as setting the sid is the
    // first step in any login flow, and we should not log out users unintentionally
    if (!authState.sid) {
      const token = jwtDecode<TokenPayload>((response as TokenResponse).jwt);
      authStore.setSignInId(token.sid);
      authStore.setBackendSignedIn(true);
    }
    this.handleAuthSuccess(response as TokenResponse);
  }

  async sendMagicCode() {
    if (!authState.sid && authState.step !== "single-login") {
      throw new Error(t("errors.no_sign_in_id"));
    }

    authStore.setMagicCodeStep("requested");
    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    if (authState.step === "single-login") {
      const [error, response] = await this.createSignIn(authState.email, undefined, true);
      authStore.setLoading(false);
      return [error, response] as const;
    }

    const [error, response] = await this.client.auth.sendMagicCode({ signInId: authState.sid });

    authStore.setLoading(false);

    authStore.setStep("magic-code");

    if (!error) {
      authStore.setMagicCodeStep("sent");

      return [null, response] as const;
    }

    authStore.setFieldError("magicCode", error);

    if (error === "magic_code_recently_created") {
      authStore.setMagicCodeStep("sent");
    }

    return [error, response] as const;
  }

  async resendConfirmationEmail(): Promise<boolean> {
    if (!authState.email) {
      authStore.setGlobalError("auth", "email_required");
      return false;
    }

    if (authState.loading) return false;

    authStore.setLoading(true);
    authStore.clearErrors();

    let captchaToken: string | undefined;
    try {
      const captchaResult = await captchaManager.execute("login");
      captchaToken = captchaResult?.token;
    } catch (captchaError) {
      this.logger.error("Captcha execution failed:", captchaError);
      authStore.setGlobalError("captcha", "captcha_execution_failed");
      authStore.setLoading(false);
      return false;
    }

    const [error, response] = await this.client.auth.resendConfirmation({
      payload: { email: authState.email, captchaToken, returnTo: window.location.href },
    });

    authStore.setLoading(false);

    if (error) {
      if (error === "confirmation_recently_sent" && response && "enable_resend_after" in response) {
        authStore.setEnableResendAfter(response.enable_resend_after);
        return false;
      }

      if (isCaptchaError(error)) {
        captchaManager.reset();
        authStore.setGlobalError("captcha", error);
        return false;
      }

      authStore.setGlobalError("auth", error);
      return false;
    }

    const successResponse = response as ResendDelayResponse;
    authStore.setEnableResendAfter(successResponse?.enable_resend_after ?? 0);
    return true;
  }

  async resendInvitationEmail(): Promise<boolean> {
    if (!authState.email) {
      authStore.setGlobalError("auth", "email_required");
      return false;
    }

    if (authState.loading) return false;

    authStore.setLoading(true);
    authStore.clearErrors();

    const [error, response] = await this.client.auth.resendInvitation({
      payload: { email: authState.email, returnTo: window.location.href },
    });

    authStore.setLoading(false);

    if (error) {
      if (error === "invitation_recently_sent" && response && "enable_resend_after" in response) {
        authStore.setEnableResendAfter(response.enable_resend_after);
        return false;
      }

      authStore.setGlobalError("auth", error);
      return false;
    }

    const successResponse = response as ResendDelayResponse;
    authStore.setEnableResendAfter(successResponse?.enable_resend_after ?? 0);
    return true;
  }

  async sendResetPasswordEmail() {
    if (!authState.sid) {
      throw new Error(t("errors.no_sign_in_id"));
    }

    authStore.setLoading(true);
    authStore.setResetPasswordStep("requested");

    const [error, _] = await this.client.auth.sendResetPasswordEmail({
      signInId: authState.sid,
      payload: { returnTo: window.location.href },
    });

    if (error) {
      authStore.setFieldError("resetPassword", error);
    } else {
      authStore.setResetPasswordStep("sent");
      authStore.clearErrors();
    }

    authStore.setLoading(false);
  }

  async resetPassword(autoLogin = false) {
    if (!authState.resetPassword.token) {
      throw new Error("No reset token available");
    }

    if (!authState.resetPassword.newPassword) {
      authStore.setFieldError("resetPassword", "password_required");
      return;
    }

    if (
      authState.resetPassword.passwordConfirmation &&
      authState.resetPassword.newPassword !== authState.resetPassword.passwordConfirmation
    ) {
      authStore.setFieldError("resetPassword", "passwords_do_not_match");
      return;
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    const [error, response] = await this.client.auth.resetPassword({
      signInId: authState.sid as string,
      token: authState.resetPassword.token,
      payload: {
        password: authState.resetPassword.newPassword,
        passwordConfirmation: authState.resetPassword.passwordConfirmation,
        autoLogin,
      },
    });

    if (error && !ERRORS_AFTER_PASSWORD_RESET.includes(error)) {
      authStore.setFieldError("resetPassword", error);

      // TODO: add proper password requirements handling --> for now this is fine
      if (error === "invalid_password") {
        authStore.setFieldError(
          "password",
          (response as InvalidPasswordResponse).error_details?.password?.map((p) => t(`errors.password_requirements.${p}`)).join("\n"),
        );
      }

      authStore.setLoading(false);
    } else {
      authStore.updateResetPassword({
        step: "completed",
        token: null,
        newPassword: "",
        passwordConfirmation: "",
      });

      clearUrlParam("reset_password_token");

      if (error && SIGN_IN_CONTINUATION_ERRORS.includes(error)) {
        this.handleAuthError(error, response);
      } else if (!error && autoLogin && response) {
        this.handleAuthSuccess(response as TokenResponse);
      } else {
        authStore.setStep(authState.initialStep);
        authStore.setLoading(false);
        Flash.success.addMessage(t("auth.resetPassword.reset_success_message", { defaultValue: "Password reset successfully" }));
      }
    }
  }

  async handleInvitationRedirect() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const invitationToken = params.get("invitation_token");
    const signInId = params.get("sign_in_id");

    if (!invitationToken || !signInId) {
      return;
    }

    authStore.clearPendingRecovery();
    authStore.setSignInId(signInId);

    authStore.setLoading(true);

    const [error] = await this.client.auth.validateInvitationToken({ signInId, token: invitationToken });

    if (error) {
      authStore.setFieldError("invitation", error);
      authStore.setStep("invited");
      authStore.setLoading(false);
      return;
    }

    authStore.setInvitationToken(invitationToken);
    authStore.setStep("invited");
    authStore.setLoading(false);
  }

  async handleResetPasswordRedirect() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const resetToken = params.get("reset_password_token");

    if (!resetToken) {
      return;
    }

    authStore.clearPendingRecovery();

    if (authState.sid) {
      authStore.setLoading(true);

      const [error] = await this.client.auth.validateResetPasswordToken({
        signInId: authState.sid,
        token: resetToken,
      });

      if (error) {
        authStore.setFieldError("resetPassword", error);
        authStore.setStep("reset-password");
        authStore.setLoading(false);
        return;
      }
    }

    authStore.setResetToken(resetToken);
    authStore.setStep("reset-password");
    authStore.setLoading(false);
  }

  async acceptInvitation() {
    if (!authState.invitation.token) {
      authStore.setFieldError("invitation", "invalid_invitation_token");
      return;
    }

    if (!authState.sid) {
      authStore.setFieldError("invitation", "sign_in_not_found");
      return;
    }

    if (!authState.invitation.newPassword) {
      authStore.setFieldError("invitation", "password_required");
      return;
    }

    if (authState.invitation.newPassword !== authState.invitation.passwordConfirmation) {
      authStore.setFieldError("invitation", "passwords_do_not_match");
      return;
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    const [error, response] = await this.client.auth.acceptInvitation({
      signInId: authState.sid,
      token: authState.invitation.token,
      payload: {
        password: authState.invitation.newPassword,
        passwordConfirmation: authState.invitation.passwordConfirmation,
      },
    });

    if (error) {
      if (error === "brand_connection_required") {
        const { sid } = response as BrandConnectionRequiredResponse;
        if (sid) authStore.setSignInId(sid);
        authStore.setStep("connect-brand");
        authStore.setLoading(false);
        return;
      }

      if (error === "missing_required_fields") {
        const { fields } = response as RequiredFieldsResponse;
        this.handleMissingFields(fields);
        return;
      }

      authStore.setFieldError("invitation", error);
      authStore.setLoading(false);
      return;
    }

    clearUrlParam("invitation_token");
    clearUrlParam("sign_in_id");
    this.handleAuthSuccess(response as TokenResponse);
  }

  handleSocialAuthRedirect(): void {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const hasRedirectSid = params.has("sdk_login_sid") || params.has("sid");
    const paramNames = Array.from(params.keys());
    const payloadIsNewest = hasRedirectSid && paramNames.lastIndexOf("auth_payload") > paramNames.lastIndexOf("error");
    const error = payloadIsNewest ? null : (params.getAll("error").pop() ?? null);

    // Not a social auth redirect (normal page load)
    if (!error && !hasRedirectSid) {
      return;
    }

    // Handle successful social auth redirect with encoded auth_payload
    if (payloadIsNewest) {
      const signInId = this.clearRedirectSignInId();
      if (signInId) {
        authStore.setSignInId(signInId);
      }
      clearUrlParam("error");
      clearUrlParam("fields");

      const authPayload = clearUrlParam("auth_payload");

      if (authPayload) {
        try {
          const decoded = JSON.parse(atob(authPayload));
          const idToken = decoded.id_token;
          const refreshToken = decoded.refresh_token;

          if (idToken) {
            this.handleAuthSuccess({ jwt: idToken, refresh_token: refreshToken } as TokenResponse);
          } else {
            this.logger.error("No ID token found in auth_payload on social auth redirect");
          }
        } catch (e) {
          this.logger.error("Failed to decode auth_payload on social auth redirect:", e);
        }
      } else {
        this.logger.error("No auth_payload found in the URL on social auth redirect");
      }

      return;
    }

    clearUrlParam("auth_payload");

    // Handle brand connection required
    if (error === "brand_connection_required") {
      const sid = this.clearRedirectSignInId();
      clearUrlParam("error");

      if (sid) {
        authStore.setSignInId(sid);
        authStore.setStep("connect-brand");
      }
      return;
    }

    // Handle missing required fields
    if (error !== "missing_required_fields") {
      this.logger.error("Social auth redirect error:", error);
      return;
    }

    const fieldsFromUrl = clearUrlParam("fields");
    const sid = this.clearRedirectSignInId();
    clearUrlParam("error");

    if (!fieldsFromUrl || !sid) {
      return;
    }

    try {
      const fields = JSON.parse(fieldsFromUrl);
      authStore.setSignInId(sid);

      this.handleMissingFields(fields);
    } catch (e) {
      this.logger.error("Failed to parse missing fields payload:", e);
      authStore.setGlobalError("auth", "invalid_required_fields_payload");
    }
  }

  private clearRedirectSignInId(): string | null {
    const sdkLoginSid = clearUrlParam("sdk_login_sid");
    const sid = clearUrlParam("sid");
    return sdkLoginSid || sid;
  }

  async connectBrand() {
    if (!authState.sid) {
      throw new Error(t("errors.no_sign_in_id"));
    }

    const passkeyCancellation = this.cancelPasskeyAuthentication();
    authStore.setLoading(true);
    await passkeyCancellation;
    authStore.clearErrors();

    const [error, response] = await this.client.auth.connectBrand({ signInId: authState.sid });

    if (error) {
      this.handleAuthError(error, response);
      return;
    }

    this.handleAuthSuccess(response as TokenResponse);
  }

  async cancelBrandConnect() {
    // Sign out to clear cookies and session
    if (authState.sid) {
      await this.client.auth.signOut({ signInId: authState.sid });
    }

    // Remember the initial step before resetting
    const initialStep = authState.initialStep;

    // Reset to initial state
    authStore.reset();
    authStore.setStep(initialStep);
  }

  private handleAuthError(error: string, response: unknown, fallbackField?: "email" | "password" | "magicCode") {
    // Handle captcha errors - reset the captcha for retry
    if (isCaptchaError(error)) {
      captchaManager.reset();
      authStore.setGlobalError("captcha", error);
      authStore.setLoading(false);
      return;
    }

    switch (error) {
      case "account_not_found":
        authStore.setFieldError("email", error);
        authStore.setStep("registration");
        break;

      case "brand_connection_required": {
        authStore.setStep("connect-brand");
        break;
      }

      case "missing_required_fields": {
        const { fields, sid } = response as RequiredFieldsResponse;
        this.handleMissingFields(fields);
        if (sid) {
          authStore.setSignInId(sid);
        }
        break;
      }

      case "account_locked":
        authStore.setGlobalError("auth", error);
        break;

      case "account_unconfirmed": {
        const loginType = (response as AccountUnconfirmedResponse)?.login_type;
        authStore.setStep(loginType === "invited" ? "invited" : "unconfirmed");
        break;
      }

      default:
        if (fallbackField === "password") {
          authStore.setFieldError("password", error);
        } else if (fallbackField === "magicCode") {
          authStore.setFieldError("magicCode", error);
        } else if (fallbackField === "email") {
          authStore.setFieldError("email", error);
        } else {
          authStore.setGlobalError("auth", error);
        }
        break;
    }

    authStore.setLoading(false);
  }

  private handleMissingFields(fields: RequiredFieldsResponse["fields"]) {
    authStore.setMissingFields(fields);
    profileState.data = fields as ProfileRaw;
    authStore.setStep("missing-fields");
    authStore.setLoading(false);
  }

  private handleAuthSuccess(response: TokenResponse) {
    completeAuthSession(response);
  }
}
