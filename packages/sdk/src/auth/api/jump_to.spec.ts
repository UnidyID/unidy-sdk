import type { ApiClientInterface } from "../../api/base-service";
import { AuthService } from "./index";

const clientReturning = (status: number, data: unknown) => {
  const post = jest.fn().mockResolvedValue({ success: status < 400, status, data, headers: new Headers() });
  return { client: { post } as unknown as ApiClientInterface, post };
};

const signedIn = { getIdToken: async () => "id-token" };
const signedOut = { getIdToken: async () => null };

describe("AuthService.jumpToUnidy", () => {
  it("sends the ID token as X-ID-Token and returns the one-time token", async () => {
    const { client, post } = clientReturning(201, { token: "one-time-token" });
    const service = new AuthService(client, signedIn);

    const result = await service.jumpToUnidy({ email: "user@example.com", path: "/tickets" });

    expect(result).toEqual([null, "one-time-token"]);
    expect(post).toHaveBeenCalledWith(
      "/api/sdk/v1/jump_to/unidy",
      { email: "user@example.com", path: "/tickets" },
      { "X-ID-Token": "id-token" },
    );
  });

  it("returns missing_id_token without a request when there is no ID token", async () => {
    const { client, post } = clientReturning(201, { token: "one-time-token" });
    const service = new AuthService(client, signedOut);

    const result = await service.jumpToUnidy({ email: "user@example.com", path: "/tickets" });

    expect(result).toEqual(["missing_id_token", { error_identifier: "missing_id_token" }]);
    expect(post).not.toHaveBeenCalled();
  });

  it("passes on an invalid_id_token rejection from the backend", async () => {
    const { client } = clientReturning(401, { error_identifier: "invalid_id_token" });
    const service = new AuthService(client, signedIn);

    const [error] = await service.jumpToUnidy({ email: "user@example.com", path: "/tickets" });

    expect(error).toBe("invalid_id_token");
  });
});

describe("AuthService.jumpToService", () => {
  it("sends the ID token as X-ID-Token and returns the one-time token", async () => {
    const { client, post } = clientReturning(201, { token: "one-time-token" });
    const service = new AuthService(client, signedIn);

    const result = await service.jumpToService("service-id", { email: "user@example.com", scopes: ["openid"] });

    expect(result).toEqual([null, "one-time-token"]);
    expect(post).toHaveBeenCalledWith(
      "/api/sdk/v1/jump_to/service/service-id",
      { email: "user@example.com", scopes: ["openid"] },
      { "X-ID-Token": "id-token" },
    );
  });

  it("returns missing_id_token without a request when there is no ID token", async () => {
    const { client, post } = clientReturning(201, { token: "one-time-token" });
    const service = new AuthService(client, signedOut);

    const result = await service.jumpToService("service-id", { email: "user@example.com" });

    expect(result).toEqual(["missing_id_token", { error_identifier: "missing_id_token" }]);
    expect(post).not.toHaveBeenCalled();
  });
});
