import { clearUrlParam, stripAuthRedirectParams } from "./url-utils";

const applyReplaceState = () =>
  jest.spyOn(window.history, "replaceState").mockImplementation((_state, _title, url) => {
    window.location.href = String(url);
  });

describe("stripAuthRedirectParams", () => {
  it("removes every occurrence of the SDK redirect parameters and keeps the rest", () => {
    const stripped = stripAuthRedirectParams(
      "https://example.com/page?a=1&sdk_login_sid=x&sid=y&auth_payload=p1&auth_payload=p2&error=e&fields=f&b=2#section",
    );

    expect(stripped).toBe("https://example.com/page?a=1&b=2#section");
  });

  it("returns a URL without those parameters unchanged", () => {
    expect(stripAuthRedirectParams("https://example.com/page?a=1")).toBe("https://example.com/page?a=1");
  });
});

describe("clearUrlParam", () => {
  afterEach(() => jest.restoreAllMocks());

  it("returns the last value of a repeated parameter and removes all of them", () => {
    applyReplaceState();
    window.location.href = "https://example.com/?token=first&token=last&keep=1";

    expect(clearUrlParam("token")).toBe("last");
    expect(window.location.href).toBe("https://example.com/?keep=1");
  });
});
