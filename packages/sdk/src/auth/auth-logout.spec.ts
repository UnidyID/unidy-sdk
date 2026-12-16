import type { ApiClientInterface, UnidyClient } from "../api";
import type { ApiResponse } from "../api/base-client";
import { AuthService } from "./api";
import { Auth, type AuthError } from "./auth";
import { authState, authStore } from "./store/auth-store";

const encodeSegment = (payload: object) => Buffer.from(JSON.stringify(payload)).toString("base64url");

const makeJwt = (expiresInSeconds: number, sid = "sid-1") =>
  `${encodeSegment({ alg: "none" })}.${encodeSegment({ sid, sub: "user-1", exp: Math.floor(Date.now() / 1000) + expiresInSeconds })}.sig`;

type SignOutRequest = {
  endpoint: string;
  body: object;
  idTokenHeader: string | undefined;
  tokenAtRequest: string | null;
  persistedRefreshTokenAtRequest: string | null;
};

const signOutRequests: SignOutRequest[] = [];
let signOutResponse: ApiResponse<unknown>;

const apiClient: ApiClientInterface = {
  baseUrl: "https://unidy.test",
  api_key: "api-key",
  get: () => Promise.reject(new Error("unexpected GET")),
  patch: () => Promise.reject(new Error("unexpected PATCH")),
  delete: () => Promise.reject(new Error("unexpected DELETE")),
  post: <T>(endpoint: string, body: object, headers?: HeadersInit) => {
    signOutRequests.push({
      endpoint,
      body,
      idTokenHeader: (headers as Record<string, string> | undefined)?.["X-ID-Token"],
      tokenAtRequest: authState.token,
      persistedRefreshTokenAtRequest: localStorage.getItem("unidy_refresh_token"),
    });
    return Promise.resolve(signOutResponse as ApiResponse<T>);
  },
};

// Mirrors the browser dependency, which reads the token from the current session — after
// authStore.reset() there is none left, which is what made the sign-out go out without one.
const authService = new AuthService(apiClient, { getIdToken: async () => authState.token });

describe("Auth.logout", () => {
  let auth: Auth;

  beforeEach(async () => {
    jest.restoreAllMocks();
    signOutRequests.length = 0;
    signOutResponse = { success: true, status: 204, headers: new Headers() };
    authStore.reset();
    // Idempotent: the first call creates the singleton, later calls return it.
    auth = await Auth.initialize({ auth: authService } as unknown as UnidyClient);
    authStore.setSignInId("sid-1");
    authStore.setRefreshToken("rt-1");
  });

  it("sends the ID token captured before local state is cleared", async () => {
    const token = makeJwt(3600);
    authStore.setToken(token);

    const result = await auth.logout(true);

    expect(result).toBe(true);
    expect(signOutRequests).toEqual([
      {
        endpoint: "/api/sdk/v1/sign_ins/sid-1/sign_out",
        body: { globalLogout: true },
        idTokenHeader: token,
        // Local state is still cleared before the request goes out (UD-3072).
        tokenAtRequest: null,
        persistedRefreshTokenAtRequest: null,
      },
    ]);
  });

  it("sends an expired ID token as-is instead of refreshing it", async () => {
    const expiredToken = makeJwt(-60);
    authStore.setToken(expiredToken);
    const refreshSpy = jest.spyOn(authService, "refreshToken");

    const result = await auth.logout();

    expect(result).toBe(true);
    expect(refreshSpy).not.toHaveBeenCalled();
    expect(signOutRequests[0].idTokenHeader).toBe(expiredToken);
  });

  it("refreshes first when the session only has a refresh token", async () => {
    const freshToken = makeJwt(3600);
    const refreshSpy = jest
      .spyOn(authService, "refreshToken")
      .mockResolvedValue([null, { jwt: freshToken, refresh_token: "rt-2" }] as never);

    const result = await auth.logout();

    expect(result).toBe(true);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(signOutRequests[0].idTokenHeader).toBe(freshToken);
    expect(authState.refreshToken).toBeNull();
  });

  it("returns the backend error without leaving it in the sign-in flow's global errors", async () => {
    authStore.setToken(makeJwt(3600));
    signOutResponse = { success: false, status: 401, headers: new Headers(), data: { error_identifier: "missing_id_token" } };

    const result = await auth.logout();

    expect((result as AuthError).code).toBe("SIGN_OUT_FAILED");
    expect(authState.globalErrors.auth).toBeUndefined();
    expect(authState.token).toBeNull();
    expect(authState.sid).toBeNull();
  });
});
