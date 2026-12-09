import { Component, Host, h, Prop } from "@stencil/core";
import { t } from "../../../i18n";
import { UnidyComponent } from "../../../shared/base/component";
import { unidyState } from "../../../shared/store/unidy-store";
import { stripAuthRedirectParams } from "../../../shared/utils/url-utils";
import { Auth } from "../../auth";
import { authState } from "../../store/auth-store";
import { AppleLogo } from "./logos/apple";
import { DiscordLogo } from "./logos/discord";
import { FacebookLogo } from "./logos/facebook";
import { GoogleLogo } from "./logos/google";
import { LinkedInLogo } from "./logos/linkedin";

const SHARED_ICON_CLASSNAME = "u:w-5 u:h-5 u:block";

const ICON_MAP = {
  google: () => <GoogleLogo className={SHARED_ICON_CLASSNAME} />,
  linkedin: () => <LinkedInLogo className={SHARED_ICON_CLASSNAME} />,
  apple: () => <AppleLogo className={`${SHARED_ICON_CLASSNAME} u:fill-current`} />,
  discord: () => <DiscordLogo className={`${SHARED_ICON_CLASSNAME} u:fill-current`} />,
  facebook: () => <FacebookLogo className="u:w-6 u:h-6 u:block" />,
} as const;

type SocialLoginProvider = keyof typeof ICON_MAP | "unidy" | `oidc_${string}`;

@Component({
  tag: "u-social-login-button",
  styleUrl: "social-login-button.css",
  shadow: false,
})
export class SocialLoginButton extends UnidyComponent() {
  /** The OAuth provider (google, linkedin, apple, discord, facebook, unidy, or oidc_<slug> for OpenID Connect providers). */
  @Prop() provider: SocialLoginProvider = "google";
  /** The URL to redirect to after authentication. Defaults to the current page at the time of the click. SDK redirect parameters from earlier logins are removed. */
  @Prop() redirectUri?: string;
  /** If true, shows only the provider icon without text. */
  @Prop() iconOnly = false;
  /** Button theme: 'light' (white background) or 'dark' (dark background). */
  @Prop() theme: "light" | "dark" = "light";

  componentWillLoad() {
    if (this.isUnsupportedProvider) {
      this.logger.warn(`Unsupported provider "${this.provider}".`);
      return;
    }
  }

  private get isUnsupportedProvider(): boolean {
    return !Object.hasOwn(ICON_MAP, this.provider) && this.provider !== "unidy" && !this.provider.startsWith("oidc_");
  }

  private get isProviderEnabled(): boolean {
    if (authState.step !== "verification") {
      return true; // TODO: for now we show all providers on the email step since we don't have registration flow in place yet
    }

    if (!authState.availableLoginOptions?.social_logins) {
      return false;
    }

    return authState.availableLoginOptions.social_logins.includes(this.provider);
  }

  private isInsideRegistrationRoot(): boolean {
    return !!this.element.closest("u-registration-root");
  }

  private getAuthUrl(): string {
    const baseUrl = unidyState.baseUrl;
    const redirectUri = encodeURIComponent(stripAuthRedirectParams(this.redirectUri || window.location.href));

    // Use registration OAuth endpoint when inside registration root
    if (this.isInsideRegistrationRoot()) {
      return `${baseUrl}/api/sdk/v1/registration/auth/omniauth/${this.provider}?sdk_redirect_uri=${redirectUri}`;
    }

    return `${baseUrl}/api/sdk/v1/sign_ins/auth/omniauth/${this.provider}?sdk_redirect_uri=${redirectUri}`;
  }

  private onClick = async () => {
    if (!unidyState.baseUrl) {
      this.logger.error("baseUrl is not set. Make sure <u-config> is rendered with a valid base-url.");
      return;
    }

    const auth = await Auth.getInstance();
    await auth.helpers.cancelPasskeyAuthentication();
    window.location.href = this.getAuthUrl();
  };

  private renderIcon() {
    if (this.isUnsupportedProvider || this.provider === "unidy") {
      return null;
    }

    const iconUrl = authState.availableLoginOptions?.social_login_icons?.[this.provider];
    if (iconUrl) {
      return <img src={iconUrl} alt="" class={SHARED_ICON_CLASSNAME} />;
    }

    if (this.provider.startsWith("oidc_")) {
      if (this.iconOnly) {
        const customLabel = authState.availableLoginOptions?.social_login_labels?.[this.provider];
        const slug = this.provider.slice(5);
        const abbreviation = (customLabel ?? slug).slice(0, 2).toUpperCase();
        return <span class="u:text-xs u:font-bold">{abbreviation}</span>;
      }
      return null;
    }

    return ICON_MAP[this.provider]();
  }

  private getButtonClasses(): string {
    const baseClasses = "u:w-full u:h-10 u:border u:border-solid u:rounded-md u:text-base u:font-medium";
    const cursorClass = this.isUnsupportedProvider ? "u:cursor-not-allowed" : "u:cursor-pointer";
    const themeClasses =
      this.theme === "dark"
        ? "u:bg-[#131314] u:text-white u:border-gray-600 u:hover:bg-[#1f1f20]"
        : "u:bg-white u:text-[#1f1f1f] u:border-gray-300 u:hover:bg-gray-100";

    return `${baseClasses} ${cursorClass} ${themeClasses}`;
  }

  render() {
    if (!this.isProviderEnabled) {
      return null;
    }

    const customLabel = authState.availableLoginOptions?.social_login_labels?.[this.provider];
    const providerName = customLabel ?? this.provider.charAt(0).toUpperCase() + this.provider.slice(1);
    const text = t("auth.socialLogin.button_text", {
      defaultValue: "Continue with {{provider}}",
      provider: providerName,
    });

    // TODO: allow users to customize already used providers with custom text and icon
    return (
      <Host class="u:block">
        <button type="button" class={this.getButtonClasses()} onClick={this.onClick} part="social-login-button">
          <div class="u:flex u:items-center u:justify-center" part="social-login-button-content">
            <slot name="icon">
              <span aria-hidden="true">{this.renderIcon()}</span>
            </slot>

            {this.iconOnly ? (
              // Render the hidden text for accessibility.
              <span class="u:sr-only">{text}</span>
            ) : (
              <span class={!this.isUnsupportedProvider ? "u:ml-4" : ""} part="social-login-button-text">
                {text}
              </span>
            )}
          </div>
        </button>
      </Host>
    );
  }
}
