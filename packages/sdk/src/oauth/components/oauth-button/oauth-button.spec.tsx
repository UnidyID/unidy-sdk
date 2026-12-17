import { newSpecPage } from "@stencil/core/testing";
import { authState } from "../../../auth/store/auth-store";
import { OAuthHelper } from "../../helpers";
import { OAuthProvider } from "../oauth-provider/oauth-provider";
import { OAuthButton } from "./oauth-button";

describe("u-oauth-button inside u-oauth-provider", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    authState.authenticated = false;
  });

  it("starts the connect flow when the button is nested several levels deep", async () => {
    const connect = jest.spyOn(OAuthHelper.prototype, "connect").mockResolvedValue();
    authState.authenticated = true;
    const page = await newSpecPage({
      components: [OAuthProvider, OAuthButton],
      html: `
        <u-oauth-provider client-id="1">
          <div class="layout"><section class="locked"><div class="cta"><u-oauth-button action="connect">Connect</u-oauth-button></div></section></div>
        </u-oauth-provider>
      `,
    });

    (page.body.querySelector("u-oauth-button button") as HTMLButtonElement).click();
    await page.waitForChanges();

    expect(connect).toHaveBeenCalledTimes(1);
  });
});
