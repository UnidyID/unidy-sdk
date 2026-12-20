import type * as AuthStoreModule from "./auth-store";

// The store reads storage once when its module loads, so each test seeds storage first and then
// loads a fresh copy — that is a page that loaded with a session already stored.
const loadStoreWithStoredSession = (): typeof AuthStoreModule => {
  sessionStorage.setItem("unidy_token", "page-load-token");
  localStorage.setItem("unidy_refresh_token", "page-load-refresh-token");
  localStorage.setItem("unidy_signin_id", "page-load-sid");
  localStorage.setItem("unidy_email", "user@example.com");
  localStorage.setItem("unidy_step", "magic-code");
  localStorage.setItem("unidy_magic_code_step", "sent");

  let storeModule: typeof AuthStoreModule | undefined;
  jest.isolateModules(() => {
    storeModule = require("./auth-store");
  });
  return storeModule as typeof AuthStoreModule;
};

describe("authStore", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("restores the stored session on load", () => {
    const { authState } = loadStoreWithStoredSession();

    expect(authState).toMatchObject({
      token: "page-load-token",
      refreshToken: "page-load-refresh-token",
      sid: "page-load-sid",
      email: "user@example.com",
      magicCodeStep: "sent",
      _pendingRecoveryStep: "magic-code",
    });
  });

  it("reset() clears a session that was stored when the page loaded", () => {
    const { authStore, authState } = loadStoreWithStoredSession();
    authStore.setToken("live-token");

    authStore.reset();

    expect(authState).toMatchObject({
      token: null,
      refreshToken: null,
      sid: null,
      email: "",
      authenticated: false,
      magicCodeStep: null,
      _pendingRecoveryStep: null,
    });
    expect(sessionStorage.getItem("unidy_token")).toBeNull();
    expect(localStorage.getItem("unidy_refresh_token")).toBeNull();
  });

  it("restart() keeps the email but clears a session that was stored when the page loaded", () => {
    const { authStore, authState } = loadStoreWithStoredSession();

    authStore.restart();

    expect(authState).toMatchObject({
      token: null,
      refreshToken: null,
      sid: null,
      email: "user@example.com",
      step: "email",
      magicCodeStep: null,
    });
    expect(localStorage.getItem("unidy_email")).toBe("user@example.com");
  });
});
