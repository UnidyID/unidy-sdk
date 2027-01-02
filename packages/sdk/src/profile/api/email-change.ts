import * as z from "zod";
import { type ApiClientInterface, BaseService, type CommonErrors, type ServiceDependencies } from "../../api/base-service";
import { type PasskeyCredential, PasskeyOptionsResponseSchema } from "../../auth/api/schemas";
import {
  buildPublicKeyOptions,
  encodeToBase64Url,
  isWebAuthnSupported,
  PASSKEY_ERRORS,
  type PasskeyError,
} from "../../shared/passkey-utils";

const PATH = "/api/sdk/v1/profile/email_change";
const ErrorSchema = z.object({
  error_identifier: z.string(),
  error_details: z.record(z.string(), z.unknown()).optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});
const ErrorIdentifier = z.enum([
  "already_started",
  "credential_required",
  "invalid_password",
  "invalid_passkey",
  "passkey_unavailable",
  "link_expired",
  "link_already_used",
  "invalid_code",
  "no_pending_verification",
  "magic_code_recently_created",
  "invalid_email",
  "blocked_email_domain",
  "error_same_email",
  "error_blank_email",
  "email_in_use",
  "invalid_subscription",
  "account_locked",
  "feature_disabled",
  "missing_api_key",
  "invalid_api_key",
  "missing_id_token",
  "expired_id_token",
  "invalid_id_token",
  "not_found",
  "real_email_required",
  "origin_not_allowed",
  "unprocessable_content",
  "rate_limit_exceeded",
  "internal_server_error",
]);

export type EmailChangeError =
  | CommonErrors
  | ["missing_id_token" | "invalid_response", null]
  | [z.infer<typeof ErrorIdentifier> | "api_error", z.infer<typeof ErrorSchema>];

type Result<T> = EmailChangeError | [null, T];

const StateSchema = z.object({
  next_step: z.enum(["start", "verify_current_email", "submit_new_email", "verify_new_email", "restart", "complete"]),
  credentials: z.array(z.enum(["password", "passkey"])),
  expires_at: z.string().nullable(),
  resend_at: z.string().nullable(),
  code_length: z.union([z.literal(4), z.literal(6), z.literal(8)]).nullish(),
});

const OptionsSchema = PasskeyOptionsResponseSchema.extend({
  userVerification: z.literal("required"),
  allowCredentials: z.array(z.object({ type: z.literal("public-key"), id: z.string() })).min(1),
});

export type EmailChangeState = z.infer<typeof StateSchema>;
export type EmailChangePasskeyOptions = z.infer<typeof OptionsSchema>;
export type EmailChangeCredential = { password: string; credential?: never } | { credential: PasskeyCredential; password?: never };
export type EmailChangeProof = { code: string; token?: never } | { token: string; code?: never };
export type EmailChangeResult = Result<EmailChangeState>;
export type EmailChangePasskeyResult = EmailChangeResult | [PasskeyError, null];

/** The signed-in user's email change. Follow next_step after every request, including after switching devices. */
export class EmailChangeService extends BaseService {
  constructor(client: ApiClientInterface, deps?: ServiceDependencies) {
    super(client, "EmailChangeService", deps);
  }

  private async request<T>(
    method: "get" | "post" | "patch" | "delete",
    path: string,
    schema: z.ZodType<T>,
    body: object = {},
  ): Promise<Result<T>> {
    const idToken = await this.getIdToken().catch(() => null);
    if (!idToken) return ["missing_id_token", null];

    const headers = this.buildAuthHeaders({ "X-ID-Token": idToken });
    const response =
      method === "get" || method === "delete"
        ? await this.client[method]<unknown>(path, headers)
        : await this.client[method]<unknown>(path, body, headers);

    return this.handleResponse(response, (): Result<T> => {
      if (!response.success) {
        const error = ErrorSchema.safeParse(response.data);
        if (!error.success) return ["invalid_response", null];
        const identifier = ErrorIdentifier.safeParse(error.data.error_identifier);
        return [identifier.success ? identifier.data : "api_error", error.data];
      }
      const result = schema.safeParse(response.data);
      if (!result.success) {
        this.reportSchemaFailure(result.error, { endpoint: path });
        return ["invalid_response", null];
      }
      return [null, result.data];
    });
  }

  /** Read the current step without sending mail. An empty credentials list at start means use the current mailbox. */
  get(): Promise<EmailChangeResult> {
    return this.request("get", PATH, StateSchema);
  }

  /** Supply a listed credential, or omit it to start current-mailbox verification. */
  start(credential?: EmailChangeCredential): Promise<EmailChangeResult> {
    return this.request("post", PATH, StateSchema, credential);
  }

  /** Obtain a fresh, session-bound challenge for a native passkey prompt. */
  passkeyOptions(): Promise<Result<EmailChangePasskeyOptions>> {
    return this.request("post", `${PATH}/passkey_options`, OptionsSchema);
  }

  /** Request a browser passkey from a user gesture and submit its assertion. */
  async startWithPasskey(): Promise<EmailChangePasskeyResult> {
    if (!isWebAuthnSupported()) return ["passkey_not_supported", null];
    const result = await this.passkeyOptions();
    const options = result[1];
    if (!options || !("challenge" in options)) return result as EmailChangeError;

    try {
      const credential = (await navigator.credentials.get({ publicKey: buildPublicKeyOptions(options) })) as PublicKeyCredential | null;
      if (!credential) return ["passkey_cancelled", null];

      const response = credential.response as AuthenticatorAssertionResponse;
      return this.start({
        credential: {
          id: credential.id,
          type: credential.type,
          rawId: encodeToBase64Url(credential.rawId),
          response: {
            authenticatorData: encodeToBase64Url(response.authenticatorData),
            clientDataJSON: encodeToBase64Url(response.clientDataJSON),
            signature: encodeToBase64Url(response.signature),
          },
        },
      });
    } catch (error) {
      return [(error instanceof DOMException && PASSKEY_ERRORS[error.name]) || "passkey_error", null];
    }
  }

  /** Send a code and link to the new address. The current address stays active. */
  submit(newEmail: string): Promise<EmailChangeResult> {
    return this.request("patch", PATH, StateSchema, { new_email: newEmail });
  }

  /** Verify either mailbox using the current step’s code_length or a link token. Complete means the address changed and a fresh sign-in is required. */
  verify(proof: EmailChangeProof): Promise<EmailChangeResult> {
    return this.request("post", `${PATH}/verify`, StateSchema, proof);
  }

  /** Replace the current step's code and link after resend_at. */
  resend(): Promise<EmailChangeResult> {
    return this.request("post", `${PATH}/resend`, StateSchema);
  }

  /** Invalidate pending proofs. Cancel before starting again when next_step is restart. */
  cancel(): Promise<EmailChangeResult> {
    return this.request("delete", PATH, StateSchema);
  }
}
