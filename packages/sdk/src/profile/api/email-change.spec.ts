import type { ApiClientInterface } from "../../api/base-service";
import { type EmailChangeProof, EmailChangeService } from "./email-change";

const path = "/api/sdk/v1/profile/email_change";
const headers = { "X-ID-Token": "current-token" };
const state = { next_step: "start", credentials: ["password"], expires_at: null, resend_at: null };

function setup(token: string | null = "current-token") {
  const request = jest.fn().mockResolvedValue({ success: true, status: 200, data: state });
  const client: ApiClientInterface = {
    baseUrl: "https://example.com",
    api_key: "sdk-key",
    get: jest.fn(request),
    post: jest.fn(request),
    patch: jest.fn(request),
    delete: jest.fn(request),
  };
  const service = new EmailChangeService(client, { getIdToken: async () => token, logger: { ...console, error: jest.fn() } });
  return { client, request, service };
}

describe("EmailChangeService", () => {
  it("uses flat V1 requests and the existing SDK ID token for every operation", async () => {
    const { client, service } = setup();
    expect(await service.get()).toEqual([null, state]);
    expect(client.get).toHaveBeenCalledWith(path, headers);
    await service.start({ password: "example" });
    expect(client.post).toHaveBeenCalledWith(path, { password: "example" }, headers);
    await service.start();
    expect(client.post).toHaveBeenCalledWith(path, {}, headers);
    await service.submit("next@example.com");
    expect(client.patch).toHaveBeenCalledWith(path, { new_email: "next@example.com" }, headers);
    const proofs: EmailChangeProof[] = [{ code: "1234" }, { token: "from-the-link" }];
    for (const proof of proofs) {
      await service.verify(proof);
      expect(client.post).toHaveBeenCalledWith(`${path}/verify`, proof, headers);
    }
    await service.resend();
    expect(client.post).toHaveBeenCalledWith(`${path}/resend`, {}, headers);
    await service.cancel();
    expect(client.delete).toHaveBeenCalledWith(path, headers);
  });

  it.each([4, 6, 8])("preserves the issued %i-digit length when resuming", async (code_length) => {
    const { request, service } = setup();
    const data = { ...state, next_step: "verify_new_email", code_length };
    request.mockResolvedValueOnce({ success: true, status: 200, data });
    expect(await service.get()).toEqual([null, data]);
  });

  it("does not submit credentials when signed out", async () => {
    const { service, request } = setup(null);
    expect(await service.start({ password: "example" })).toEqual(["missing_id_token", null]);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [422, "link_expired"],
    [422, "blocked_email_domain"],
    [409, "email_in_use"],
    [429, "account_locked"],
    [401, "invalid_id_token"],
  ] as const)("preserves V1 error identifiers and details for %s", async (status, identifier) => {
    const { service, request } = setup();
    const data = { error_identifier: identifier, error_details: { field: "code" } };
    request.mockResolvedValueOnce({ success: false, status, data });
    expect(await service.verify({ code: "1234" })).toEqual([identifier, data]);
  });

  it("validates the next step and refuses passkey options without user verification", async () => {
    const { service, request } = setup();
    request.mockResolvedValueOnce({ success: true, data: { ...state, next_step: "unknown" } });
    expect(await service.get()).toEqual(["invalid_response", null]);
    const options = { challenge: "AAAA", timeout: 120000, rpId: "example.com", allowCredentials: [{ id: "AA", type: "public-key" }] };
    request.mockResolvedValueOnce({ success: true, data: { ...options, userVerification: "preferred" } });
    expect(await service.passkeyOptions()).toEqual(["invalid_response", null]);
    const record = { ...options, userVerification: "required" };
    request.mockResolvedValueOnce({ success: true, data: record });
    expect(await service.passkeyOptions()).toEqual([null, record]);
    expect(request).toHaveBeenCalledWith(`${path}/passkey_options`, {}, headers);
  });
});
