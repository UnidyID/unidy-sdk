import type { ApiClientInterface } from "../../api/base-service";
import {
  type ErrorResponse,
  JumpToServiceErrorSchema,
  type JumpToServiceRequest,
  JumpToServiceRequestSchema,
  JumpToServiceResponseSchema,
  JumpToUnidyErrorSchema,
  type JumpToUnidyRequest,
  JumpToUnidyRequestSchema,
  JumpToUnidyResponseSchema,
} from "./schemas";
import type { CommonErrors, HandleResponseFn } from "./shared";

// ============================================
// Result types
// ============================================

type IdTokenErrors = ["missing_id_token", ErrorResponse] | ["invalid_id_token", ErrorResponse];

export type JumpToServiceResult =
  | CommonErrors
  | IdTokenErrors
  | ["user_not_found", ErrorResponse]
  | ["application_not_found", ErrorResponse]
  | ["invalid_redirect_uri", ErrorResponse]
  | ["invalid_scope", ErrorResponse]
  | [null, string];

export type JumpToUnidyResult =
  | CommonErrors
  | IdTokenErrors
  | ["user_not_found", ErrorResponse]
  | ["invalid_path", ErrorResponse]
  | [null, string];

// The backend authenticates jump-to requests by the X-ID-Token header alone, so a request
// without a token can only fail with 401 missing_id_token. Return that error without sending it.
const missingIdToken = (): ["missing_id_token", ErrorResponse] => ["missing_id_token", { error_identifier: "missing_id_token" }];

// ============================================
// Jump-to API functions
// ============================================

/**
 * Create a one-time login token for jumping to an external OAuth service.
 * Sends the user's ID token as `X-ID-Token`; returns `missing_id_token` without a request when there is none.
 */
export async function jumpToService(
  client: ApiClientInterface,
  serviceId: string,
  request: JumpToServiceRequest,
  handleResponse: HandleResponseFn,
  idToken: string | null,
): Promise<JumpToServiceResult> {
  const validatedRequest = JumpToServiceRequestSchema.parse(request);
  if (!idToken) {
    return missingIdToken();
  }

  const response = await client.post<unknown>(`/api/sdk/v1/jump_to/service/${serviceId}`, validatedRequest, { "X-ID-Token": idToken });

  return handleResponse(response, () => {
    if (!response.success) {
      const errorParse = JumpToServiceErrorSchema.safeParse(response.data);
      if (errorParse.success) {
        const errorIdentifier = errorParse.data.error_identifier;
        return [
          errorIdentifier as
            | "missing_id_token"
            | "invalid_id_token"
            | "user_not_found"
            | "application_not_found"
            | "invalid_redirect_uri"
            | "invalid_scope",
          { error_identifier: errorIdentifier },
        ];
      }

      return ["user_not_found", { error_identifier: "unknown_error" }];
    }

    const parsed = JumpToServiceResponseSchema.safeParse(response.data);
    if (!parsed.success) {
      return ["schema_validation_error", { error_identifier: "schema_validation_error", errors: [] }];
    }

    return [null, parsed.data.token];
  });
}

/**
 * Create a one-time login token for jumping to an internal Unidy path.
 * Sends the user's ID token as `X-ID-Token`; returns `missing_id_token` without a request when there is none.
 */
export async function jumpToUnidy(
  client: ApiClientInterface,
  request: JumpToUnidyRequest,
  handleResponse: HandleResponseFn,
  idToken: string | null,
): Promise<JumpToUnidyResult> {
  const validatedRequest = JumpToUnidyRequestSchema.parse(request);
  if (!idToken) {
    return missingIdToken();
  }

  const response = await client.post<unknown>("/api/sdk/v1/jump_to/unidy", validatedRequest, { "X-ID-Token": idToken });

  return handleResponse(response, () => {
    if (!response.success) {
      const errorParse = JumpToUnidyErrorSchema.safeParse(response.data);
      if (errorParse.success) {
        const errorIdentifier = errorParse.data.error_identifier;
        return [
          errorIdentifier as "missing_id_token" | "invalid_id_token" | "user_not_found" | "invalid_path",
          { error_identifier: errorIdentifier },
        ];
      }

      return ["user_not_found", { error_identifier: "unknown_error" }];
    }

    const parsed = JumpToUnidyResponseSchema.safeParse(response.data);
    if (!parsed.success) {
      return ["schema_validation_error", { error_identifier: "schema_validation_error", errors: [] }];
    }

    return [null, parsed.data.token];
  });
}
