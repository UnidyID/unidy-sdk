// TODO: Add e2e test coverage for sign_in API functions (currently only partially covered via auth component tests)
import type { ApiClientInterface, Payload } from "../../api/base-service";
import {
  AccountUnconfirmedResponseSchema,
  type BrandConnectionRequiredResponse,
  BrandConnectionRequiredResponseSchema,
  type CreateSignInResponse,
  CreateSignInResponseSchema,
  type ErrorResponse,
  ErrorSchema,
  type InvalidPasswordResponse,
  InvalidPasswordResponseSchema,
  type PasskeyCredential,
  type PasskeyOptionsResponse,
  PasskeyOptionsResponseSchema,
  type RequiredFieldsResponse,
  RequiredFieldsResponseSchema,
  type ResendDelayError,
  ResendDelayErrorSchema,
  type ResendDelayResponse,
  ResendDelayResponseSchema,
  type SendMagicCodeResponse,
  SendMagicCodeResponseSchema,
  type TokenResponse,
  TokenResponseSchema,
} from "./schemas";
import type { CommonErrors, HandleResponseFn } from "./shared";

// ============================================
// Argument types
// ============================================

export type CreateSignInArgs = Payload<{
  email: string;
  password?: string;
  sendMagicCode?: boolean;
  originUrl?: string;
  captchaToken?: string;
}>;
export type ResendConfirmationArgs = Payload<{ email: string; captchaToken?: string; returnTo?: string }>;
export type ResendInvitationArgs = Payload<{ email: string; returnTo?: string }>;
export type SendMagicCodeArgs = { signInId: string };
export type AuthenticateWithPasswordArgs = { signInId: string } & Payload<{ password: string; captchaToken?: string }>;
export type AuthenticateWithMagicCodeArgs = { signInId: string } & Payload<{ code: string; captchaToken?: string }>;
// biome-ignore lint/suspicious/noExplicitAny: user fields are dynamic
export type UpdateMissingFieldsArgs = { signInId: string } & Payload<{ user: Record<string, any> }>;
export type RefreshTokenArgs = { signInId: string; refreshToken: string };
export type SendResetPasswordEmailArgs = { signInId: string } & Payload<{ returnTo: string }>;
export type ResetPasswordArgs = { signInId: string; token: string } & Payload<{
  password: string;
  passwordConfirmation: string;
  autoLogin?: boolean;
}>;
export type ValidateResetPasswordTokenArgs = { signInId: string; token: string };
/** `idToken` is sent instead of the current session's token, for callers that clear local auth state before signing out. */
export type SignOutArgs = { signInId: string; globalLogout?: boolean; idToken?: string };
export type GetPasskeyOptionsArgs = { signInId?: string };
export type AuthenticateWithPasskeyArgs = Payload<{ credential: PasskeyCredential }>;
export type ConnectBrandArgs = { signInId: string };
export type ValidateInvitationTokenArgs = { signInId: string; token: string };
export type AcceptInvitationArgs = { signInId: string; token: string } & Payload<{ password: string; passwordConfirmation: string }>;

// ============================================
// Captcha error types
// ============================================

export type CaptchaErrors =
  | ["captcha_token_missing", ErrorResponse]
  | ["captcha_verification_failed", ErrorResponse]
  | ["captcha_score_too_low", ErrorResponse];

// ============================================
// Result types
// ============================================

export type CreateSignInResult =
  | CommonErrors
  | CaptchaErrors
  | ["account_not_found", ErrorResponse]
  | [null, CreateSignInResponse]
  | AuthenticateWithPasswordResult
  | SendMagicCodeResult;

export type AuthenticateResultShared =
  | CommonErrors
  | CaptchaErrors
  | ["sign_in_not_found", ErrorResponse]
  | ["sign_in_expired", ErrorResponse]
  | ["account_locked", ErrorResponse]
  | ["account_unconfirmed", ErrorResponse]
  | ["brand_connection_required", BrandConnectionRequiredResponse]
  | ["missing_required_fields", RequiredFieldsResponse]
  | [null, TokenResponse];

export type SendMagicCodeResult =
  | CommonErrors
  | ["magic_code_recently_created", ResendDelayError]
  | ["sign_in_not_found", ErrorResponse]
  | ["sign_in_expired", ErrorResponse]
  | ["account_locked", ErrorResponse]
  | [null, SendMagicCodeResponse];

export type AuthenticateWithPasswordResult = ["invalid_password", ErrorResponse] | AuthenticateResultShared;

export type AuthenticateWithMagicCodeResult =
  | ["not_valid", ErrorResponse]
  | ["used", ErrorResponse]
  | ["expired", ErrorResponse]
  | AuthenticateResultShared;

export type RefreshTokenResult =
  | CommonErrors
  | ["invalid_refresh_token", ErrorResponse]
  | ["refresh_token_revoked", ErrorResponse]
  | ["sign_in_not_found", ErrorResponse]
  | [null, TokenResponse];

export type SendResetPasswordEmailResult =
  | CommonErrors
  | ["password_not_set", ErrorResponse]
  | ["reset_password_already_sent", ErrorResponse]
  | ["sign_in_not_found", ErrorResponse]
  | ["invalid_return_to", ErrorResponse]
  | ["return_to_required", ErrorResponse]
  | [null, null];

export type ResetPasswordResult =
  | CommonErrors
  | ["reset_token_missing", ErrorResponse]
  | ["invalid_reset_token", ErrorResponse]
  | ["reset_token_expired", ErrorResponse]
  | ["invalid_password", InvalidPasswordResponse]
  | ["sign_in_expired", ErrorResponse]
  | ["sign_in_already_processed", ErrorResponse]
  | ["account_locked", ErrorResponse]
  | ["account_unconfirmed", ErrorResponse]
  | ["brand_connection_required", BrandConnectionRequiredResponse]
  | ["missing_required_fields", RequiredFieldsResponse]
  | [null, TokenResponse | null];

export type ValidateResetPasswordTokenResult =
  | CommonErrors
  | ["reset_token_missing", ErrorResponse]
  | ["invalid_reset_token", ErrorResponse]
  | ["reset_token_expired", ErrorResponse]
  | [null, null];

export type ValidateInvitationTokenResult =
  | CommonErrors
  | ["sign_in_not_found", ErrorResponse]
  | ["invitation_token_missing", ErrorResponse]
  | ["invalid_invitation_token", ErrorResponse]
  | ["invitation_token_expired", ErrorResponse]
  | ["invitation_already_accepted", ErrorResponse]
  | [null, null];

export type AcceptInvitationResult =
  | CommonErrors
  | ["sign_in_not_found", ErrorResponse]
  | ["sign_in_already_processed", ErrorResponse]
  | ["invitation_token_missing", ErrorResponse]
  | ["invalid_invitation_token", ErrorResponse]
  | ["invitation_token_expired", ErrorResponse]
  | ["invitation_already_accepted", ErrorResponse]
  | ["password_too_weak", InvalidPasswordResponse]
  | ["missing_required_fields", RequiredFieldsResponse]
  | ["brand_connection_required", BrandConnectionRequiredResponse]
  | [null, TokenResponse];

export type SignOutResult =
  | CommonErrors
  | ["sign_in_not_found", ErrorResponse]
  | ["missing_id_token", ErrorResponse]
  | ["invalid_id_token", ErrorResponse]
  | [null, null];

export type SignedInResult = CommonErrors | ["not_found", ErrorResponse] | [null, TokenResponse];

export type ResendConfirmationResult =
  | CommonErrors
  | CaptchaErrors
  | ["account_not_found", ErrorResponse]
  | ["account_already_confirmed", ErrorResponse]
  | ["confirmation_recently_sent", ResendDelayError]
  | [null, ResendDelayResponse];

export type ResendInvitationResult =
  | CommonErrors
  | ["account_not_found", ErrorResponse]
  | ["account_already_confirmed", ErrorResponse]
  | ["account_not_invited", ErrorResponse]
  | ["invitation_recently_sent", ResendDelayError]
  | [null, ResendDelayResponse];

export type GetPasskeyOptionsResult = CommonErrors | [string, ErrorResponse] | [null, PasskeyOptionsResponse];

export type AuthenticateWithPasskeyResult =
  | CommonErrors
  | ["invalid_passkey", ErrorResponse]
  | ["verification_failed", ErrorResponse]
  | ["authentication_failed", ErrorResponse]
  | ["bad_request", ErrorResponse]
  | [null, TokenResponse];

export type ConnectBrandResult =
  | CommonErrors
  | ["sign_in_not_found", ErrorResponse]
  | ["sign_in_not_authenticated", ErrorResponse]
  | ["missing_required_fields", RequiredFieldsResponse]
  | [null, TokenResponse];

// ============================================
// Helpers
// ============================================

/** Safely parse error response, returning a fallback if parsing fails */
function parseErrorResponse(data: unknown): ErrorResponse {
  const parsed = ErrorSchema.safeParse(data);
  return parsed.success ? parsed.data : { error_identifier: "unknown_error" };
}

// ============================================
// Sign-in API functions
// ============================================

export async function createSignIn(
  client: ApiClientInterface,
  args: CreateSignInArgs,
  handleResponse: HandleResponseFn,
): Promise<CreateSignInResult> {
  const { email, password, sendMagicCode, originUrl, captchaToken } = args.payload;
  const response = await client.post<CreateSignInResponse>("/api/sdk/v1/sign_ins", {
    email,
    password,
    sendMagicCode,
    originUrl,
    captcha_token: captchaToken,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const missing_fields_check = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missing_fields_check.success) {
        return ["missing_required_fields", missing_fields_check.data];
      }
      const accountUnconfirmedParsed = AccountUnconfirmedResponseSchema.safeParse(response.data);
      if (accountUnconfirmedParsed.success) {
        return ["account_unconfirmed", accountUnconfirmedParsed.data];
      }
      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "account_not_found"
          | "sign_in_not_found"
          | "sign_in_expired"
          | "account_locked"
          | "invalid_password",
        error_response,
      ];
    }

    if (password) {
      return [null, TokenResponseSchema.parse(response.data)];
    }

    if (sendMagicCode) {
      return [null, SendMagicCodeResponseSchema.parse(response.data)];
    }

    return [null, CreateSignInResponseSchema.parse(response.data)];
  });
}

export async function sendMagicCode(
  client: ApiClientInterface,
  args: SendMagicCodeArgs,
  handleResponse: HandleResponseFn,
): Promise<SendMagicCodeResult> {
  const { signInId } = args;
  const response = await client.post<SendMagicCodeResponse>(`/api/sdk/v1/sign_ins/${signInId}/send_magic_code`, {});

  return handleResponse(response, () => {
    if (!response.success) {
      const magicCodeError = ResendDelayErrorSchema.safeParse(response.data);
      if (magicCodeError.success) {
        return ["magic_code_recently_created", magicCodeError.data];
      }
      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "sign_in_not_found" | "sign_in_expired" | "account_locked", error_response];
    }

    return [null, SendMagicCodeResponseSchema.parse(response.data)];
  });
}

export async function authenticateWithPassword(
  client: ApiClientInterface,
  args: AuthenticateWithPasswordArgs,
  handleResponse: HandleResponseFn,
): Promise<AuthenticateWithPasswordResult> {
  const { signInId, payload } = args;
  const response = await client.post<{ password: string }>(`/api/sdk/v1/sign_ins/${signInId}/authenticate`, {
    password: payload.password,
    captcha_token: payload.captchaToken,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const brand_connection_check = BrandConnectionRequiredResponseSchema.safeParse(response.data);
      if (brand_connection_check.success) {
        return ["brand_connection_required", brand_connection_check.data];
      }

      const missing_fields_check = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missing_fields_check.success) {
        return ["missing_required_fields", missing_fields_check.data];
      }

      const account_unconfirmed_check = AccountUnconfirmedResponseSchema.safeParse(response.data);
      if (account_unconfirmed_check.success) {
        return ["account_unconfirmed", account_unconfirmed_check.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "sign_in_not_found"
          | "sign_in_expired"
          | "account_locked"
          | "account_unconfirmed"
          | "invalid_password",
        error_response,
      ];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

export async function authenticateWithMagicCode(
  client: ApiClientInterface,
  args: AuthenticateWithMagicCodeArgs,
  handleResponse: HandleResponseFn,
): Promise<AuthenticateWithMagicCodeResult> {
  const { signInId, payload } = args;
  const response = await client.post<{ code: string }>(`/api/sdk/v1/sign_ins/${signInId}/authenticate`, {
    code: payload.code,
    captcha_token: payload.captchaToken,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const brand_connection_check = BrandConnectionRequiredResponseSchema.safeParse(response.data);
      if (brand_connection_check.success) {
        return ["brand_connection_required", brand_connection_check.data];
      }

      const missing_fields_check = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missing_fields_check.success) {
        return ["missing_required_fields", missing_fields_check.data];
      }

      const account_unconfirmed_check = AccountUnconfirmedResponseSchema.safeParse(response.data);
      if (account_unconfirmed_check.success) {
        return ["account_unconfirmed", account_unconfirmed_check.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "sign_in_not_found"
          | "sign_in_expired"
          | "account_locked"
          | "account_unconfirmed"
          | "not_valid"
          | "used"
          | "expired",
        error_response,
      ];
    }
    return [null, TokenResponseSchema.parse(response.data)];
  });
}

export async function updateMissingFields(
  client: ApiClientInterface,
  args: UpdateMissingFieldsArgs,
  handleResponse: HandleResponseFn,
): Promise<AuthenticateResultShared> {
  const { signInId, payload } = args;
  const response = await client.patch<unknown>(`/api/sdk/v1/sign_ins/${signInId}/update_required_fields`, {
    user: payload.user,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const missing_fields_check = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missing_fields_check.success) {
        return ["missing_required_fields", missing_fields_check.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as "sign_in_not_found" | "sign_in_expired" | "account_locked" | "account_unconfirmed",
        error_response,
      ];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

export async function refreshToken(
  client: ApiClientInterface,
  args: RefreshTokenArgs,
  handleResponse: HandleResponseFn,
): Promise<RefreshTokenResult> {
  const { signInId, refreshToken } = args;
  const response = await client.post<Record<string, never>>(`/api/sdk/v1/sign_ins/${signInId}/refresh_token`, {
    refresh_token: refreshToken,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "invalid_refresh_token" | "refresh_token_revoked" | "sign_in_not_found", error_response];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

export async function sendResetPasswordEmail(
  client: ApiClientInterface,
  args: SendResetPasswordEmailArgs,
  handleResponse: HandleResponseFn,
): Promise<SendResetPasswordEmailResult> {
  const { signInId, payload } = args;
  const response = await client.post<null>(`/api/sdk/v1/sign_ins/${signInId}/password_reset/send`, {
    return_to: payload.returnTo,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "password_not_set"
          | "reset_password_already_sent"
          | "sign_in_not_found"
          | "invalid_return_to"
          | "return_to_required",
        error_response,
      ];
    }

    return [null, null];
  });
}

export async function resetPassword(
  client: ApiClientInterface,
  args: ResetPasswordArgs,
  handleResponse: HandleResponseFn,
): Promise<ResetPasswordResult> {
  const { signInId, token, payload } = args;
  const response = await client.patch<null>(`/api/sdk/v1/sign_ins/${signInId}/password_reset`, {
    token,
    password: payload.password,
    password_confirmation: payload.passwordConfirmation,
    auto_login: payload.autoLogin,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const invalidPasswordParsed = InvalidPasswordResponseSchema.safeParse(response.data);
      if (invalidPasswordParsed.success) {
        return ["invalid_password", invalidPasswordParsed.data];
      }

      const brandConnectionParsed = BrandConnectionRequiredResponseSchema.safeParse(response.data);
      if (brandConnectionParsed.success) {
        return ["brand_connection_required", brandConnectionParsed.data];
      }

      const missingFieldsParsed = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missingFieldsParsed.success) {
        return ["missing_required_fields", missingFieldsParsed.data];
      }

      const accountUnconfirmedParsed = AccountUnconfirmedResponseSchema.safeParse(response.data);
      if (accountUnconfirmedParsed.success) {
        return ["account_unconfirmed", accountUnconfirmedParsed.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "reset_token_missing"
          | "invalid_reset_token"
          | "reset_token_expired"
          | "sign_in_expired"
          | "sign_in_already_processed"
          | "account_locked",
        error_response,
      ];
    }

    return [null, TokenResponseSchema.safeParse(response.data).data ?? null];
  });
}

export async function validateResetPasswordToken(
  client: ApiClientInterface,
  args: ValidateResetPasswordTokenArgs,
  handleResponse: HandleResponseFn,
): Promise<ValidateResetPasswordTokenResult> {
  const { signInId, token } = args;
  const response = await client.get<{ valid: boolean }>(
    `/api/sdk/v1/sign_ins/${signInId}/password_reset?token=${encodeURIComponent(token)}`,
  );

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "reset_token_missing" | "invalid_reset_token" | "reset_token_expired", error_response];
    }

    return [null, null];
  });
}

export async function validateInvitationToken(
  client: ApiClientInterface,
  args: ValidateInvitationTokenArgs,
  handleResponse: HandleResponseFn,
): Promise<ValidateInvitationTokenResult> {
  const { signInId, token } = args;
  const response = await client.get<{ valid: boolean }>(
    `/api/sdk/v1/sign_ins/${signInId}/invitation?invitation_token=${encodeURIComponent(token)}`,
  );

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "sign_in_not_found"
          | "invitation_token_missing"
          | "invalid_invitation_token"
          | "invitation_token_expired"
          | "invitation_already_accepted",
        error_response,
      ];
    }

    return [null, null];
  });
}

export async function acceptInvitation(
  client: ApiClientInterface,
  args: AcceptInvitationArgs,
  handleResponse: HandleResponseFn,
): Promise<AcceptInvitationResult> {
  const { signInId, token, payload } = args;
  const response = await client.patch<TokenResponse>(`/api/sdk/v1/sign_ins/${signInId}/invitation`, {
    invitation_token: token,
    password: payload.password,
    password_confirmation: payload.passwordConfirmation,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const invalidPasswordParsed = InvalidPasswordResponseSchema.safeParse(response.data);
      if (invalidPasswordParsed.success) {
        return ["password_too_weak", invalidPasswordParsed.data];
      }

      const requiredFieldsParsed = RequiredFieldsResponseSchema.safeParse(response.data);
      if (requiredFieldsParsed.success) {
        return ["missing_required_fields", requiredFieldsParsed.data];
      }

      const brandConnectionParsed = BrandConnectionRequiredResponseSchema.safeParse(response.data);
      if (brandConnectionParsed.success) {
        return ["brand_connection_required", brandConnectionParsed.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as
          | "sign_in_not_found"
          | "sign_in_already_processed"
          | "invitation_token_missing"
          | "invalid_invitation_token"
          | "invitation_token_expired"
          | "invitation_already_accepted",
        error_response,
      ];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

export async function signOut(
  client: ApiClientInterface,
  args: SignOutArgs,
  handleResponse: HandleResponseFn,
  headers?: HeadersInit,
): Promise<SignOutResult> {
  const { signInId, globalLogout = false } = args;
  const response = await client.post<null>(`/api/sdk/v1/sign_ins/${signInId}/sign_out`, { globalLogout }, headers);

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "sign_in_not_found" | "missing_id_token" | "invalid_id_token", error_response];
    }

    return [null, null];
  });
}

export async function resendConfirmation(
  client: ApiClientInterface,
  args: ResendConfirmationArgs,
  handleResponse: HandleResponseFn,
): Promise<ResendConfirmationResult> {
  const { email, captchaToken, returnTo } = args.payload;
  const response = await client.post<ResendDelayResponse>("/api/sdk/v1/sign_ins/resend_confirmation", {
    email,
    captcha_token: captchaToken,
    return_to: returnTo,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const rateLimitParsed = ResendDelayErrorSchema.safeParse(response.data);
      if (rateLimitParsed.success && rateLimitParsed.data.error_identifier === "confirmation_recently_sent") {
        return ["confirmation_recently_sent", rateLimitParsed.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "account_not_found" | "account_already_confirmed", error_response];
    }

    return [null, ResendDelayResponseSchema.parse(response.data)];
  });
}

export async function resendInvitation(
  client: ApiClientInterface,
  args: ResendInvitationArgs,
  handleResponse: HandleResponseFn,
): Promise<ResendInvitationResult> {
  const { email, returnTo } = args.payload;
  const response = await client.post<ResendDelayResponse>("/api/sdk/v1/sign_ins/resend_invitation", {
    email,
    return_to: returnTo,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const rateLimitParsed = ResendDelayErrorSchema.safeParse(response.data);
      if (rateLimitParsed.success && rateLimitParsed.data.error_identifier === "invitation_recently_sent") {
        return ["invitation_recently_sent", rateLimitParsed.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "account_not_found" | "account_already_confirmed" | "account_not_invited", error_response];
    }

    return [null, ResendDelayResponseSchema.parse(response.data)];
  });
}

export async function signedIn(client: ApiClientInterface, handleResponse: HandleResponseFn): Promise<SignedInResult> {
  const response = await client.get<TokenResponse>("/api/sdk/v1/sign_ins/signed_in");

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return ["not_found", error_response];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

// ============================================
// Passkey API functions
// ============================================

export async function getPasskeyOptions(
  client: ApiClientInterface,
  args: GetPasskeyOptionsArgs | undefined,
  handleResponse: HandleResponseFn,
): Promise<GetPasskeyOptionsResult> {
  const signInId = args?.signInId;
  const endpoint = signInId ? `/api/sdk/v1/passkeys/new?sid=${encodeURIComponent(signInId)}` : "/api/sdk/v1/passkeys/new";
  const response = await client.get<PasskeyOptionsResponse>(endpoint);

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier, error_response];
    }

    return [null, PasskeyOptionsResponseSchema.parse(response.data)];
  });
}

export async function authenticateWithPasskey(
  client: ApiClientInterface,
  args: AuthenticateWithPasskeyArgs,
  handleResponse: HandleResponseFn,
): Promise<AuthenticateWithPasskeyResult> {
  const { payload } = args;
  const response = await client.post<{ publicKeyCredential: PasskeyCredential }>("/api/sdk/v1/passkeys", {
    publicKeyCredential: payload.credential,
  });

  return handleResponse(response, () => {
    if (!response.success) {
      const error_response = parseErrorResponse(response.data);
      return [
        error_response.error_identifier as "invalid_passkey" | "verification_failed" | "authentication_failed" | "bad_request",
        error_response,
      ];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}

// ============================================
// Brand connect API functions
// ============================================

export async function connectBrand(
  client: ApiClientInterface,
  args: ConnectBrandArgs,
  handleResponse: HandleResponseFn,
): Promise<ConnectBrandResult> {
  const { signInId } = args;
  const response = await client.post<TokenResponse>(`/api/sdk/v1/sign_ins/${signInId}/brand_connect`, {});

  return handleResponse(response, () => {
    if (!response.success) {
      const missing_fields_check = RequiredFieldsResponseSchema.safeParse(response.data);
      if (missing_fields_check.success) {
        return ["missing_required_fields", missing_fields_check.data];
      }

      const error_response = parseErrorResponse(response.data);
      return [error_response.error_identifier as "sign_in_not_found" | "sign_in_not_authenticated", error_response];
    }

    return [null, TokenResponseSchema.parse(response.data)];
  });
}
