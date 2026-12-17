import { unidyState } from "../shared/store/unidy-store";
import { OAuthHelper } from "./helpers";
import { oauthState, resetOAuthState, setOAuthConsentData } from "./store/oauth-store";

const application = { id: 1, name: "Partner", description: "", logo_url: null, scopes: [] } as never;

const makeHelper = () => {
  const callbacks = { onSuccess: jest.fn(), onError: jest.fn(), onCancel: jest.fn() };
  const helper = new OAuthHelper({ clientId: "client-1", autoRedirect: false }, callbacks);
  helper.initialize();
  const succeed = (token: string) => (helper as unknown as { handleSuccess(token: string): Promise<void> }).handleSuccess(token);
  return { callbacks, succeed };
};

describe("OAuthHelper success", () => {
  beforeEach(() => {
    resetOAuthState();
    unidyState.baseUrl = "https://id.example.com";
  });

  it("emits success without an application when the user was already connected", async () => {
    const { callbacks, succeed } = makeHelper();

    await succeed("tok-1");

    expect(callbacks.onSuccess).toHaveBeenCalledTimes(1);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({
      token: "tok-1",
      application: null,
      redirectUrl: "https://id.example.com/one_time_login?token=tok-1",
    });
  });

  it("keeps the application in the event when a consent step has loaded it", async () => {
    const { callbacks, succeed } = makeHelper();
    setOAuthConsentData({ hasConsent: true, application, requiredFields: [], missingFields: [] });
    expect(oauthState.application).toBe(application);

    await succeed("tok-2");

    expect(callbacks.onSuccess).toHaveBeenCalledWith(expect.objectContaining({ token: "tok-2", application }));
  });
});
