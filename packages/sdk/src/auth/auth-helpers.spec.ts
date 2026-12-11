import type { UnidyClient } from "../api";
import { Flash, flashState } from "../shared/store/flash-store";
import { Auth } from "./auth";
import { AuthHelpers } from "./auth-helpers";
import { authState, authStore } from "./store/auth-store";

const encodeSegment = (payload: object) => Buffer.from(JSON.stringify(payload)).toString("base64url");

const makeJwt = (expiresInSeconds: number, sid = "sid-1") =>
  `${encodeSegment({ alg: "none" })}.${encodeSegment({ sid, sub: "user-1", exp: Math.floor(Date.now() / 1000) + expiresInSeconds })}.sig`;

const tokenResponse = (jwt: string, refreshToken: string) => [null, { jwt, refresh_token: refreshToken }] as const;

const makeClient = (refreshTokenMock: jest.Mock) => ({ auth: { refreshToken: refreshTokenMock } }) as unknown as UnidyClient;

describe("AuthHelpers.refreshToken", () => {
  beforeEach(() => {
    authStore.reset();
    authStore.setGlobalError("auth", null);
    authStore.setSignInId("sid-1");
    authStore.setRefreshToken("rt-old");
  });

  it("shares a single in-flight request between concurrent callers", async () => {
    const refreshMock = jest
      .fn()
      .mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(tokenResponse(makeJwt(3600), "rt-new")), 10)));
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await Promise.all([helpers.refreshToken(), helpers.refreshToken(), helpers.refreshToken()]);

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(authState.refreshToken).toBe("rt-new");
    expect(authState.authenticated).toBe(true);
  });

  it("issues a new request once the previous refresh has settled", async () => {
    const refreshMock = jest
      .fn()
      .mockResolvedValueOnce(tokenResponse(makeJwt(3600), "rt-new"))
      .mockResolvedValueOnce(tokenResponse(makeJwt(3600), "rt-newer"));
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();
    await helpers.refreshToken();

    expect(refreshMock).toHaveBeenCalledTimes(2);
    expect(refreshMock).toHaveBeenNthCalledWith(2, { signInId: "sid-1", refreshToken: "rt-new" });
    expect(authState.refreshToken).toBe("rt-newer");
  });

  it("does not reset the store when a stale refresh fails after a concurrent refresh rotated the token", async () => {
    const adoptedJwt = makeJwt(3600);
    const refreshMock = jest.fn().mockImplementation(() => {
      // Simulate another SDK copy/tab completing its refresh while this request is in flight.
      localStorage.setItem("unidy_refresh_token", "rt-new");
      sessionStorage.setItem("unidy_token", adoptedJwt);
      return Promise.resolve(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
    });
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    expect(authState.refreshToken).toBe("rt-new");
    expect(authState.token).toBe(adoptedJwt);
    expect(authState.authenticated).toBe(true);
    expect(authState.sid).toBe("sid-1");
    expect(authState.globalErrors.auth).toBeFalsy();
    expect(localStorage.getItem("unidy_refresh_token")).toBe("rt-new");
  });

  it("retries once with the adopted refresh token when the concurrent refresh came from another tab", async () => {
    const freshJwt = makeJwt(3600);
    const refreshMock = jest
      .fn()
      .mockImplementationOnce(() => {
        // Another tab rotates the shared refresh token; its access token stays in that tab's sessionStorage.
        localStorage.setItem("unidy_refresh_token", "rt-new");
        return Promise.resolve(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
      })
      .mockResolvedValueOnce(tokenResponse(freshJwt, "rt-newer"));
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    expect(refreshMock).toHaveBeenCalledTimes(2);
    expect(refreshMock).toHaveBeenNthCalledWith(2, { signInId: "sid-1", refreshToken: "rt-new" });
    expect(authState.token).toBe(freshJwt);
    expect(authState.refreshToken).toBe("rt-newer");
    expect(authState.authenticated).toBe(true);
    expect(authState.globalErrors.auth).toBeFalsy();
  });

  it("keeps retrying while other tabs rotate the token, up to the retry budget", async () => {
    const freshJwt = makeJwt(3600);
    let rotation = 0;
    const staleRejection = () => {
      rotation += 1;
      localStorage.setItem("unidy_refresh_token", `rt-rotated-${rotation}`);
      return Promise.resolve(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
    };
    const refreshMock = jest
      .fn()
      .mockImplementationOnce(staleRejection)
      .mockImplementationOnce(staleRejection)
      .mockResolvedValueOnce(tokenResponse(freshJwt, "rt-final"));
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    expect(refreshMock).toHaveBeenCalledTimes(3);
    expect(refreshMock).toHaveBeenNthCalledWith(3, { signInId: "sid-1", refreshToken: "rt-rotated-2" });
    expect(authState.token).toBe(freshJwt);
    expect(authState.refreshToken).toBe("rt-final");
    expect(authState.authenticated).toBe(true);
  });

  it("stops retrying after the budget is exhausted but keeps the newest persisted token", async () => {
    let rotation = 0;
    const refreshMock = jest.fn().mockImplementation(() => {
      rotation += 1;
      localStorage.setItem("unidy_refresh_token", `rt-rotated-${rotation}`);
      return Promise.resolve(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
    });
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    // 1 initial attempt + MAX_STALE_REFRESH_RETRIES
    expect(refreshMock).toHaveBeenCalledTimes(4);
    expect(authState.refreshToken).toBe("rt-rotated-4");
    expect(localStorage.getItem("unidy_refresh_token")).toBe("rt-rotated-4");
    expect(authState.globalErrors.auth).toBeFalsy();
  });

  it("does not adopt an expired access token from storage and refreshes instead", async () => {
    const freshJwt = makeJwt(3600);
    const refreshMock = jest
      .fn()
      .mockImplementationOnce(() => {
        localStorage.setItem("unidy_refresh_token", "rt-new");
        sessionStorage.setItem("unidy_token", makeJwt(-60));
        return Promise.resolve(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
      })
      .mockResolvedValueOnce(tokenResponse(freshJwt, "rt-newer"));
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    expect(refreshMock).toHaveBeenCalledTimes(2);
    expect(authState.token).toBe(freshJwt);
    expect(authState.refreshToken).toBe("rt-newer");
    expect(authState.authenticated).toBe(true);
  });

  it("resets the store when the rejected refresh token is still the current one", async () => {
    const refreshMock = jest.fn().mockResolvedValue(["invalid_refresh_token", { error_identifier: "invalid_refresh_token" }]);
    const helpers = new AuthHelpers(makeClient(refreshMock));

    await helpers.refreshToken();

    expect(authState.refreshToken).toBeNull();
    expect(authState.authenticated).toBe(false);
    expect(authState.globalErrors.auth).toBe("invalid_refresh_token");
    expect(localStorage.getItem("unidy_refresh_token")).toBeNull();
  });
});

describe("Auth.getToken", () => {
  it("issues exactly one refresh request for concurrent callers without a valid access token", async () => {
    authStore.reset();
    authStore.setGlobalError("auth", null);
    authStore.setSignInId("sid-1");
    authStore.setRefreshToken("rt-old");

    const freshJwt = makeJwt(3600);
    const refreshMock = jest
      .fn()
      .mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(tokenResponse(freshJwt, "rt-new")), 10)));
    const auth = await Auth.initialize(makeClient(refreshMock));
    refreshMock.mockClear();

    // Expired access token, as after a browser restore where sessionStorage is gone.
    authStore.setToken(makeJwt(-60));

    const tokens = await Promise.all([auth.getToken(), auth.getToken(), auth.getToken()]);

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(tokens).toEqual([freshJwt, freshJwt, freshJwt]);
    expect(authState.refreshToken).toBe("rt-new");
  });
});

describe("AuthHelpers.extractSidFromUrl", () => {
  const helpers = new AuthHelpers({} as UnidyClient);
  let replaceState: jest.SpyInstance;
  let lastUrl: string;

  const setUrl = (url: string) => {
    lastUrl = url;
    jest.spyOn(window, "location", "get").mockReturnValue({ href: url } as Location);
  };

  beforeEach(() => {
    authStore.reset();
    replaceState = jest.spyOn(window.history, "replaceState").mockImplementation((_state, _title, url) => {
      lastUrl = String(url);
      jest.spyOn(window, "location", "get").mockReturnValue({ href: lastUrl } as Location);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["sdk_login_sid only", "?sdk_login_sid=abc"],
    ["sid only", "?sid=abc"],
    ["both", "?sdk_login_sid=abc&sid=abc"],
  ])("stores the sign-in id and clears both params with %s", (_name, search) => {
    setUrl(`https://shop.example.com/login${search}&returnTo=%2F`);

    helpers.extractSidFromUrl();

    expect(authState.sid).toBe("abc");
    expect(new URL(lastUrl).search).toBe("?returnTo=%2F");
  });

  it("prefers sdk_login_sid over a colliding sid", () => {
    setUrl("https://shop.example.com/login?sdk_login_sid=ours&sid=customer");

    helpers.extractSidFromUrl();

    expect(authState.sid).toBe("ours");
    expect(new URL(lastUrl).search).toBe("");
  });

  it("does nothing without a sign-in id", () => {
    setUrl("https://shop.example.com/login?returnTo=%2F");

    helpers.extractSidFromUrl();

    expect(authState.sid).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("AuthHelpers.resetPassword", () => {
  const makeResetClient = (resetPasswordMock: jest.Mock) => ({ auth: { resetPassword: resetPasswordMock } }) as unknown as UnidyClient;

  beforeEach(() => {
    authStore.reset();
    Flash.clear();
    authStore.setSignInId("sid-1");
    authStore.setStep("reset-password");
    authStore.setResetToken("reset-token");
    authStore.updateResetPassword({ newPassword: "NewPassword1!", passwordConfirmation: "NewPassword1!" });
  });

  it("continues on the missing-fields step when auto-login needs required fields", async () => {
    const resetPasswordMock = jest
      .fn()
      .mockResolvedValue([
        "missing_required_fields",
        { error_identifier: "missing_required_fields", fields: { first_name: null }, sid: "sid-1" },
      ]);
    const helpers = new AuthHelpers(makeResetClient(resetPasswordMock));

    await helpers.resetPassword(true);

    expect(authState.step).toBe("missing-fields");
    expect(authState.resetPassword.token).toBeNull();
    expect(authState.errors.resetPassword).toBeFalsy();
    expect(authState.loading).toBe(false);
  });

  it("finishes like a reset without auto-login when the sign-in has expired", async () => {
    const resetPasswordMock = jest.fn().mockResolvedValue(["sign_in_expired", { error_identifier: "sign_in_expired" }]);
    const helpers = new AuthHelpers(makeResetClient(resetPasswordMock));

    await helpers.resetPassword(true);

    expect(authState.step).toBe("email");
    expect(authState.resetPassword.token).toBeNull();
    expect(authState.errors.resetPassword).toBeFalsy();
    expect(authState.authenticated).toBe(false);
    expect(flashState.messages.some((message) => message.variant === "success")).toBe(true);
  });

  it("stays on the reset step when the password was not saved", async () => {
    const resetPasswordMock = jest.fn().mockResolvedValue(["invalid_reset_token", { error_identifier: "invalid_reset_token" }]);
    const helpers = new AuthHelpers(makeResetClient(resetPasswordMock));

    await helpers.resetPassword(true);

    expect(authState.step).toBe("reset-password");
    expect(authState.resetPassword.token).toBe("reset-token");
    expect(authState.errors.resetPassword).toBe("invalid_reset_token");
  });

  it("returns to the single-login step on a single-step sign-in", async () => {
    authStore.setInitialStep("single-login");
    const resetPasswordMock = jest.fn().mockResolvedValue([null, null]);
    const helpers = new AuthHelpers(makeResetClient(resetPasswordMock));

    await helpers.resetPassword();

    expect(authState.step).toBe("single-login");
    expect(flashState.messages.some((message) => message.variant === "success")).toBe(true);
  });
});
