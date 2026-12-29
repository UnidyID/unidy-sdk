import type { ApiClientInterface } from "../../api/base-service";
import { type EmailChangeProof, EmailChangeService } from "./email-change";

const path = "/api/v2/me/email_change";
const headers = { "X-ID-Token": "current-token" };
const state = { next_step: "start", credentials: ["password"], expires_at: null, resend_at: null };

function setup(token: string | null = "current-token") {
  const request = jest.fn().mockResolvedValue({ success: true, status: 200, data: { record: state } });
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
  it("only calls the dedicated resource, wrapping credentials and proofs in payload.data", async () => {
    const { client, service } = setup();
    expect(await service.get()).toEqual([null, state]);
    expect(client.get).toHaveBeenCalledWith(path, headers, undefined);
    await service.start({ password: "example" });
    expect(client.post).toHaveBeenCalledWith(path, { payload: { data: { password: "example" } } }, headers);
    await service.start();
    expect(client.post).toHaveBeenCalledWith(path, { payload: { data: {} } }, headers);
    await service.submit("next@example.com");
    expect(client.patch).toHaveBeenCalledWith(path, { payload: { data: { new_email: "next@example.com" } } }, headers);
    const proofs: EmailChangeProof[] = [{ code: "1234" }, { token: "from-the-link" }];
    for (const proof of proofs) {
      await service.verify(proof);
      expect(client.post).toHaveBeenCalledWith(`${path}/verify`, { payload: { data: proof } }, headers);
    }
    await service.resend();
    expect(client.post).toHaveBeenCalledWith(`${path}/resend`, {}, headers);
    await service.cancel();
    expect(client.delete).toHaveBeenCalledWith(path, headers);
  });

  it("does not submit credentials when signed out", async () => {
    const { service, request } = setup(null);
    expect(await service.start({ password: "example" })).toEqual(["missing_id_token", null]);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [422, "unprocessable_content", "link_expired"],
    [409, "conflict", "email_in_use"],
    [429, "rate_limited", "account_locked"],
  ] as const)("preserves %s error details for callers", async (status, identifier, code) => {
    const { service, request } = setup();
    const data = { identifier, details: [{ code }] };
    request.mockResolvedValueOnce({ success: false, status, data });
    expect(await service.verify({ code: "1234" })).toEqual([identifier, data]);
  });

  it("validates the next step and refuses passkey options without user verification", async () => {
    const { service, request } = setup();
    request.mockResolvedValueOnce({ success: true, data: { record: { ...state, next_step: "unknown" } } });
    expect(await service.get()).toEqual(["invalid_response", null]);
    const options = { challenge: "AAAA", timeout: 120000, rpId: "example.com", allowCredentials: [{ id: "AA", type: "public-key" }] };
    request.mockResolvedValueOnce({ success: true, data: { record: { ...options, userVerification: "preferred" } } });
    expect(await service.passkeyOptions()).toEqual(["invalid_response", null]);
    const record = { ...options, userVerification: "required" };
    request.mockResolvedValueOnce({ success: true, data: { record } });
    expect(await service.passkeyOptions()).toEqual([null, record]);
    expect(request).toHaveBeenCalledWith(`${path}/passkey_options`, {}, headers);
  });
});
