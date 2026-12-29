import * as z from "zod";
import type { ApiClientInterface, ServiceDependencies } from "../../api/base-service";
import { type MeResult, MeService } from "../../api/me-service";
import { type PasskeyCredential, PasskeyOptionsResponseSchema } from "../../auth/api/schemas";
import {
  buildPublicKeyOptions,
  encodeToBase64Url,
  isWebAuthnSupported,
  PASSKEY_ERRORS,
  type PasskeyError,
} from "../../shared/passkey-utils";

const PATH = "/email_change";

const StateSchema = z.object({
  next_step: z.enum(["start", "verify_current_email", "submit_new_email", "verify_new_email", "restart", "complete"]),
  credentials: z.array(z.enum(["password", "passkey"])),
  expires_at: z.string().nullable(),
  resend_at: z.string().nullable(),
});

const OptionsSchema = PasskeyOptionsResponseSchema.extend({
  userVerification: z.literal("required"),
  allowCredentials: z.array(z.object({ type: z.literal("public-key"), id: z.string() })).min(1),
});

export type EmailChangeState = z.infer<typeof StateSchema>;
export type EmailChangePasskeyOptions = z.infer<typeof OptionsSchema>;
export type EmailChangeCredential = { password: string; credential?: never } | { credential: PasskeyCredential; password?: never };
export type EmailChangeProof = { code: string; token?: never } | { token: string; code?: never };
export type EmailChangeResult = MeResult<EmailChangeState>;
export type EmailChangePasskeyResult = EmailChangeResult | [PasskeyError, null];

/** The signed-in user's email change. Follow next_step after every request, including after switching devices. */
export class EmailChangeService extends MeService {
  constructor(client: ApiClientInterface, deps?: ServiceDependencies) {
    super(client, "EmailChangeService", deps);
  }

  /** Read the current step without sending mail. An empty credentials list at start means use the current mailbox. */
  get(): Promise<EmailChangeResult> {
    return this.fetchRecord(PATH, StateSchema);
  }

  /** Supply a listed credential, or omit it to start current-mailbox verification. */
  start(credential?: EmailChangeCredential): Promise<EmailChangeResult> {
    return this.write("POST", PATH, StateSchema, { data: credential ?? {} });
  }

  /** Obtain a fresh, session-bound challenge for a native passkey prompt. */
  passkeyOptions(): Promise<MeResult<EmailChangePasskeyOptions>> {
    return this.write("POST", `${PATH}/passkey_options`, OptionsSchema);
  }

  /** Request a browser passkey from a user gesture and submit its assertion. */
  async startWithPasskey(): Promise<EmailChangePasskeyResult> {
    if (!isWebAuthnSupported()) return ["passkey_not_supported", null];
    const result = await this.passkeyOptions();
    const options = result[1];
    if (!options || !("challenge" in options)) return result as EmailChangeResult;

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
    return this.write("PATCH", PATH, StateSchema, { data: { new_email: newEmail } });
  }

  /** Verify either mailbox. Complete means the address changed and a fresh sign-in is required. */
  verify(proof: EmailChangeProof): Promise<EmailChangeResult> {
    return this.write("POST", `${PATH}/verify`, StateSchema, { data: proof });
  }

  /** Replace the current step's code and link after resend_at. */
  resend(): Promise<EmailChangeResult> {
    return this.write("POST", `${PATH}/resend`, StateSchema);
  }

  /** Invalidate pending proofs. Cancel before starting again when next_step is restart. */
  cancel(): Promise<EmailChangeResult> {
    return this.write("DELETE", PATH, StateSchema);
  }
}
