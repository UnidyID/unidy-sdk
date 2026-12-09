import { Component, Element, Host, h, Prop } from "@stencil/core";
import { t } from "../../../i18n";
import { unidyState } from "../../../shared/store/unidy-store";
import { stripAuthRedirectParams } from "../../../shared/utils/url-utils";
import { authState, authStore } from "../../store/auth-store";

@Component({
  tag: "u-registration-button",
  shadow: false,
})
export class RegistrationButton {
  @Element() el!: HTMLElement;

  @Prop() for!: "email";
  @Prop({ attribute: "class-name" }) componentClassName = "";
  /** The URL to redirect to after registration. Defaults to the current page at the time of the click. SDK redirect parameters from earlier logins are removed. */
  @Prop() redirectUri?: string;

  private getButtonText() {
    return t("buttons.registration", { defaultValue: "Register New Account" });
  }

  private shouldRender(): boolean {
    if (authState.errors.email === "account_not_found") {
      authStore.setStep("registration");
      return this.for === "email";
    }

    return false;
  }

  private getAuthUrl(): string {
    const baseUrl = unidyState.baseUrl;
    const redirectUri = encodeURIComponent(stripAuthRedirectParams(this.redirectUri || window.location.href));
    const encodedEmail = encodeURIComponent(authState.email);

    return `${baseUrl}/logins?email=${encodedEmail}&sdk_redirect_uri=${redirectUri}`;
  }

  private handleClick = async (event: Event) => {
    event.preventDefault();

    if (authState.errors.email === "account_not_found" && authState.step === "registration") {
      window.location.href = this.getAuthUrl();
    }
  };

  render() {
    if (!this.shouldRender()) {
      return null;
    }

    return (
      <Host>
        <slot name="registration-content" />
        <button type="submit" class={this.componentClassName} onClick={this.handleClick} aria-live="polite">
          {this.getButtonText()}
        </button>
      </Host>
    );
  }
}
