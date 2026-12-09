import type { UnidyClient } from "../api";
import { AuthHelpers } from "./auth-helpers";
import { authState, authStore } from "./store/auth-store";

const encodeSegment = (payload: object) => Buffer.from(JSON.stringify(payload)).toString("base64url");
const makeJwt = (sub: string) =>
  `${encodeSegment({ alg: "none" })}.${encodeSegment({ sid: "sid", sub, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const authPayload = (user: string) =>
  Buffer.from(JSON.stringify({ id_token: makeJwt(user), refresh_token: `rt-${user}` })).toString("base64");

const applyReplaceState = () =>
  jest.spyOn(window.history, "replaceState").mockImplementation((_state, _title, url) => {
    window.location.href = String(url);
  });

const visit = (search: string) => {
  window.location.href = `https://example.com/login${search}`;
};

describe("AuthHelpers.handleSocialAuthRedirect", () => {
  afterEach(() => jest.restoreAllMocks());

  let helpers: AuthHelpers;

  beforeEach(() => {
    applyReplaceState();
    authStore.reset();
    helpers = new AuthHelpers({} as unknown as UnidyClient);
  });

  it("signs in with the newest auth_payload when stale ones are stacked before it", () => {
    visit(
      `?sdk_login_sid=old&auth_payload=${encodeURIComponent(authPayload("A"))}&sdk_login_sid=new&auth_payload=${encodeURIComponent(authPayload("B"))}`,
    );

    helpers.handleSocialAuthRedirect();

    expect(authState.refreshToken).toBe("rt-B");
    expect(window.location.href).not.toContain("auth_payload");
    expect(window.location.href).not.toContain("sdk_login_sid");
  });

  it("is not masked by an older error parameter", () => {
    visit(`?error=access_denied&sdk_login_sid=sid&auth_payload=${encodeURIComponent(authPayload("B"))}`);

    helpers.handleSocialAuthRedirect();

    expect(authState.refreshToken).toBe("rt-B");
    expect(window.location.href).not.toContain("error=");
  });

  it("does not sign in with a stale auth_payload when a newer error follows it", () => {
    visit(`?sdk_login_sid=sid&auth_payload=${encodeURIComponent(authPayload("A"))}&error=access_denied`);

    helpers.handleSocialAuthRedirect();

    expect(authState.refreshToken).toBeFalsy();
    expect(window.location.href).not.toContain("auth_payload");
  });

  it("leaves a normal page load alone", () => {
    visit("?utm_source=newsletter");

    helpers.handleSocialAuthRedirect();

    expect(authState.refreshToken).toBeFalsy();
    expect(window.location.href).toContain("utm_source=newsletter");
  });
});
