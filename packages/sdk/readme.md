# Unidy SDK

The Unidy SDK provides a set of framework-agnostic web components to integrate Unidy newsletters, tickets and subscriptions, authentication and profile management into your web application.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Quick Start: Examples](./quick-start-examples.md#quick-start-examples)
- [Swagger API Docs](https://demo.unidy.io/swagger/sdk/html?urls.primaryName=SDK+API+V1)
- [Components](#components)
  - [Core Components](#core-components)
  - [Login Flow Components](#login-flow-components)
  - [Registration Flow Components](#registration-flow-components)
  - [Navigation Components](#navigation-components)
  - [Profile Components](#profile-components)
  - [Newsletter Components](#newsletter-components)
  - [Ticket & Subscription Components](#ticket--subscription-components)
  - [Ticket Transfer Components](#ticket-transfer-components)
- [API Reference](#api-reference)
  - [Auth Class](#auth-class)
  - [UnidyClient](#unidyclient)
  - [ProfileService](#profileservice)
  - [NewsletterService](#newsletterservice)
  - [Ticketable API](#ticketable-api)
  - [Ticket Transfers API](#ticket-transfers-api)
  - [Flash Messages](#flash-messages)
  - [State Stores](#state-stores)
  - [Standalone Client](#standalone-client)
  - [Types](#types)
- [Styling](#styling)
- [Internationalization (i18n)](#internationalization-i18n)
- [Advanced Usage: `<u-raw-field>`](#advanced-usage-u-raw-field)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [Token Management & Session Handling](#token-management--session-handling)
- [Newsletter Preference Token Flow](#newsletter-preference-token-flow)
- [Complete State Management Reference](#complete-state-management-reference)
- [Utility Functions](#utility-functions)
- [Authentication Step Transitions](#authentication-step-transitions)
- [Registration Step Transitions](#registration-step-transitions)
- [Browser Compatibility](#browser-compatibility)
- [Accessibility (a11y)](#accessibility-a11y)
- [Security Best Practices](#security-best-practices)

## Prerequisites

Before using the SDK, you must obtain an SDK API key, which is currently available as a self-service option:
Go to the Super-Admin and select the "SDK Clients" option and create a new client. If you already have an
SDK client open it by clicking on it's name, the view will show the API key as last element.

If you don't have access to the Super-Admin in Unidy, please contact your Unidy representative and request
an API key, Unidy will create an SDK client for you and communicate the resulting API key securely.

## Installation

The SDK can be included directly in your HTML via a CDN or installed via a package manager like npm or yarn.

### Using a CDN

The SDK consists of two main parts: the web components and a helper `Auth` class. You need to include both in your project.

Add the following scripts to your HTML file:

```html
<!-- 1. Loads the web components (e.g., <u-signin-root>) -->
<script type="module" src="https://cdn.jsdelivr.net/npm/@unidy.io/sdk@latest/dist/sdk/sdk.esm.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@unidy.io/sdk@latest/dist/sdk/sdk.css"></link>

<!-- 2. Makes the Auth helper class available for use in your scripts -->
<script type="module">
  import { Auth } from 'https://cdn.jsdelivr.net/npm/@unidy.io/sdk@latest/dist/sdk/index.esm.js';
  // ... use Auth class
</script>
```

### Using a Package Manager

If you are using a build system like Webpack or Rollup, you can install the SDK via npm or yarn:

```bash
npm install @unidy.io/sdk
# or
yarn add @unidy.io/sdk
```

Then, you can import the necessary parts into your application:

```javascript
// 1. Import and define the web components
import { defineCustomElements } from '@unidy.io/sdk/loader';
defineCustomElements();

// 2. Import the Auth helper class
import { Auth } from '@unidy.io/sdk/auth';

// Now you can use the components in your HTML and the Auth class in your scripts.
```

## Components

### Core Components

#### `<u-config>`

This required component configures the SDK with your Unidy instance details.

**Attributes:**

-   `base-url` (required): The base URL of your Unidy instance.
-   `api-key` (required): Your application's API key.
-   `mode`: The mode of the SDK. Can be `production` or `development`. Defaults to `production`.
-   `locale`: The language to use for the SDK. Defaults to `en`.
-   `fallback-locale`: The fallback language to use if a translation is not available in the current locale. Defaults to `en`.
-   `custom-translations`: A JSON string or object containing custom translations. See the [Internationalization (i18n)](#internationalization-i18n) section for more details.
-   `check-signed-in`: If set to `true`, automatically checks if the user is signed in on initialization. Defaults to `false`.

**Events:**

-   `unidyInitialized`: Fired when the SDK is successfully initialized. `event.detail` contains the config object with `apiKey`, `baseUrl`, `locale`, and `mode`.
-   `configChange`: Fired when the configuration changes. `event.detail` contains `{ key, value, previousValue }`.

#### `<u-signed-in>`

This component acts as a gatekeeper for authenticated content. It automatically renders its child elements if the user has a valid session, and hides them otherwise. All components that require an authenticated context, such as `<u-profile>`, must be placed inside it.

**Attributes:**

- `class-name`: A string of classes to pass to the host element.
- `not`: If set to `true`, inverts the behavior - shows content only when the user is NOT signed in. Defaults to `false`.

#### `<u-signin-root>`

Renders a complete sign-in and registration flow. This component is automatically displayed for logged-out users and hidden once a session is established.

**Attributes:**

- `class-name`: A string of classes to pass to the host element.

**Events:**

-   `authEvent`: Fired on successful authentication. `event.detail` contains the authentication payload.
-   `errorEvent`: Fired on authentication failure. `event.detail.error` contains the error code.

#### `<u-flash-message>`

Displays temporary messages to the user, such as success, error, or informational messages. This component automatically displays messages from the internal flash message store and is typically used to show feedback after form submissions or API operations.

**Attributes:**

-   `class-name`: A string of classes to pass to the host element.
-   `remove-after-seconds`: Optional number of seconds after which messages are automatically removed. If not set, messages persist until manually dismissed.

**Message Variants:**

Messages displayed by this component can have one of three variants that affect styling:
-   `error` - Red styling for error messages
-   `success` - Green styling for success messages
-   `info` - Blue styling for informational messages

#### `<u-spinner>`

A flexible, reusable spinner component for indicating loading states. It is designed to be used inside other components (e.g., a submit button) to show that an action is in progress.

The spinner's size and colors can be customized via CSS Custom Properties.

**CSS Custom Properties:**

-   `--u-spinner-font-size`: The size of the spinner (e.g., `20px`).
-   `--spinner-color-primary`: The color of the main rotating part of the spinner.
-   `--spinner-color-secondary`: The color of the track (the non-moving part).

### Login Flow Components

These components are used within `<u-signin-root>` to construct the login experience.

#### `<u-signin-step>`

Defines a distinct step in the sign-in process (e.g., entering an email, entering a password).

**Attributes:**

-   `name` (required): The name of the step (e.g., `email`, `verification`, `magic-code`, `reset-password`, `single-login`, `missing-fields`, `registration`, `unconfirmed`, `invited`).
-   `always-render`: If set to `true`, the step will always render its content regardless of the current authentication step.

**Methods:**

-   `isActive()`: Returns `Promise<boolean>` indicating whether this step is currently active.
-   `submit()`: Programmatically submit the current step. Returns `Promise<void>`.

#### `<u-passkey>`

Renders a passkey sign-in button. Defaults to the existing standard modal flow, gated by the account's login options and browser WebAuthn support.

**Attributes:**

- `mode`: `"standard"` (default), `"immediate"`, or `"conditional"`. Immediate prefetches a discoverable challenge and uses native immediate UI only from a trusted user gesture when `getClientCapabilities()?.immediateGet` is true. Missing/throwing capability detection, stale options, no credential, or `NotAllowedError` falls back to email and conditional autofill when supported. Conditional mode only listens for autofill.
- `continue-with-passkey`: Defaults to `false`. With a nonempty valid email, change the action to **Continue with passkey**: look up that account and use its offered login methods, or start new-account registration after `account_not_found`. A sibling `u-registration-root` supplies the registration URL/brand and ordered onboarding steps. Empty email retains the selected discovery mode.
- `discoverable`: Allow standard sign-in without an email lookup. Immediate/conditional always discover the account from the assertion.
- `active`: Defaults to `true`. Set `false` when closing/hiding a modal; removing the component also cancels its flow. Only the active `u-signin-step` starts automatic listening. Use one automatic passkey component per sign-in surface.
- `class-name`: Tailwind classes for the button.
- `disabled`: Disable interaction and cancel automatic listening. Busy buttons use `aria-disabled` to retain keyboard focus.
- `aria-described-by`: ID(s) of elements describing the button (including errors).

Use `<u-email-field autocomplete="username webauthn">` for autofill and keep the email/password/social controls available. Include `<u-error-message for="passkey">` and `<u-error-message for="general">` so origin/security and verification errors remain visible. Keep an explicit `<u-passkey discoverable>` button for security keys and cross-device authentication. See the local `/auth/passkey.html` example (`src/auth/passkey.html`).

#### Headless immediate and conditional passkey sign-in

The browser `Auth` singleton exposes the same coordinator through `auth.helpers`. These browser-only helpers manage the normal sid, JWT, refresh token, errors/loading and `authEvent`. The low-level standalone HTTP service does not orchestrate browser ceremonies.

```javascript
import { Auth, authStore } from "@unidy.io/sdk";

const auth = await Auth.getInstance();
await auth.ready;
const email = document.querySelector("#email");
email.autocomplete = "username webauthn";
const syncEmail = () => authStore.setEmail(email.value);
email.addEventListener("input", syncEmail);
email.addEventListener("change", syncEmail);
const refocus = () => {
  if (document.activeElement === email) {
    email.blur();
    email.focus();
  }
};

// Prefetch while opening the sign-in surface, before the passkey click.
if (!(await auth.helpers.prepareImmediatePasskey())) {
  email.focus();
  void auth.helpers.authenticateWithPasskey({ mode: "conditional", onConditionalReady: refocus });
}
// Do not await initialization, capabilities, cancellation or HTTP requests inside this handler before calling the helper.
document.querySelector("#passkey").addEventListener("click", (event) => {
  void auth.helpers.authenticateWithPasskey({
    mode: "immediate",
    event,
    onFallback: () => email.focus(),
    onConditionalReady: refocus,
  });
});
document.querySelector("#other-device").addEventListener("click", () => {
  void auth.helpers.authenticateWithPasskey({ mode: "standard", discoverable: true });
});
// Call and await this on close/unmount, or before custom auth/registration flows.
// await auth.helpers.cancelPasskeyAuthentication();
```

`prepareImmediatePasskey(): Promise<boolean>` coalesces preparation and caps options at 60 seconds from request start (or the server's shorter timeout). Expired/unready options fall back to the form; the SDK never fetches a challenge and then launches immediate UI asynchronously. Prepare again when reopening the surface. `authenticateWithPasskey(options?)` returns `"authenticated" | "fallback" | "unavailable" | "cancelled" | "error" | "busy"`. Conditional listening remains pending until selection/cancellation and does not set global auth loading or disable email; loading begins on assertion verification. Immediate fallback returns `"fallback"` while conditional listening continues in the background. Subscribe to `authEvent` or auth state for its eventual success.

`PasskeySignInOptions` also accepts `event`, `onFallback`, and `onConditionalReady` as shown above. Immediate requires both a trusted event and active transient user activation; programmatic clicks cannot invoke it. Its request uses `uiMode: "immediate"`, an empty allowlist, and no AbortSignal. The default standard request preserves email-first sid/allowlist behavior; `discoverable: true` omits the sid. Conditional always omits the sid, so the verified assertion selects the account even when a different email was typed.

Cancellation invalidates stale results synchronously and waits for requests to settle before a replacement challenge is fetched. Immediate browser UI cannot be programmatically aborted; cancellation waits for it to close and ignores its result. SDK password/email/magic-code/social flows cancel listening, as do step changes and successful auth. For custom competing flows, await `cancelPasskeyAuthentication()` before issuing requests. Do not mix raw `client.auth.getPasskeyOptions()` calls with a running helper, since the backend stores a single challenge in an encrypted cookie. Separate tabs, separate SDK copies and raw API consumers need application-level coordination as well.

Passkeys require **both** a secure context/RP ID valid for the current page's origin and server authorization of that **exact frontend origin**. `PasskeyConcern` builds WebAuthn allowed origins from SDK clients' `allowed_hosts` using `AllowedTargetMatcher.http_origin`, which discards wildcard hosts. A CORS entry such as `https://*.unidy.io` can permit API requests while still failing WebAuthn signature verification. The correct SDK client must also contain the concrete `window.location.origin`, including scheme and any non-default port, e.g. `https://frontend.example.com`. Preserve existing allowed-host entries when configuring this prerequisite. This is operator configuration; the SDK does not change it.

Setting `base-url` or adding an allowed origin does not change the page origin or bypass the browser's RP ID/domain restrictions. A deployment on an unrelated domain still needs an RP arrangement the browser supports. See the [native immediate UI guidance](https://developer.chrome.com/docs/identity/immediate-ui-mode) for browser API constraints. The SDK preserves `passkey_security_error` for browser SecurityError, exact API error identifiers such as `verification_failed` / `passkey_verification_failed`, and options endpoint errors instead of rewriting them all to `bad_request`. API/CORS success alone is not evidence of working WebAuthn verification. No backend feature flag or tenant configuration is changed by opting in.

#### Typed-email continuation and new-account passkeys

`<u-passkey mode="immediate" continue-with-passkey>` adds the hosted flow's typed-email behavior without changing the default. Both `input` and `change` update the button label/auth state; the actual input value is read again on click to cover password-manager autofill. Invalid input stays on email with browser validation. The lookup trims and lowercases the email like the hosted flow.

For existing emails, normal `/sign_ins` lookup remains authoritative. The SDK preserves password, magic-code, social, confirmation/invitation, brand and required-profile handling. If passkey login is offered, it requests standard WebAuthn options using the returned sid and requires a nonempty account allowlist. A missing/empty allowlist leaves the offered methods visible instead of starting discovery. Cancellation never starts enrollment. Email knowledge alone cannot enroll a passkey into an existing account.

Only `account_not_found` can create a new registration flow, using its own rid and the configured registration URL/brand. An existing local registration draft is retained, with `registration_flow_already_exists`; the component offers an explicit **Start a new registration** action. This repeats the account lookup and replaces the saved local draft only after the server creates a new flow successfully. It does not cancel the previous server flow or enroll into it. Fresh flows clear old profile data, custom attributes, newsletter preferences, and verification/UI state while retaining the configured steps. A lookup/create race returning `email_already_registered` stops before credential creation and retains that error. A component without a sibling `u-registration-root` reports `registration_not_configured` rather than creating an unusable flow.

Configure a passkey step **before** the password step, with all required verification/profile/matching/consent/onboarding steps still in their normal order. For example:

```html
<u-signin-root>
  <u-signin-step name="email">
    <u-passkey mode="immediate" continue-with-passkey></u-passkey>
    <u-email-field autocomplete="username webauthn"></u-email-field>
    <u-submit-button for="email"></u-submit-button>
    <u-passkey discoverable></u-passkey>
  </u-signin-step>
  <!-- Keep the normal verification, magic-code, confirmation, required-field and other sign-in steps here. -->
  <u-signin-step name="registration">
    <u-registration-root auto-resume="false" steps='["email","passkey","verification","profile","password","onboarding"]'>
      <u-registration-step name="email"><!-- Your normal email collection UI. --></u-registration-step>
      <u-registration-step name="passkey">
        <u-registration-passkey auto-start password-fallback>Create passkey</u-registration-passkey>
        <u-error-message for="passkey"></u-error-message>
        <u-submit-button text="Continue registration"></u-submit-button>
      </u-registration-step>
      <u-registration-step name="verification" requires-email-verification>
        <u-registration-email-verification></u-registration-email-verification>
        <u-error-message for="verificationCode"></u-error-message>
      </u-registration-step>
      <u-registration-step name="profile"><!-- Your required profile fields and submit button. --></u-registration-step>
      <u-registration-step name="password" requires-password><!-- Normal password fields and submit button. --></u-registration-step>
      <u-registration-step name="onboarding"><!-- Remaining consent/matching/newsletter UI and final submit. --></u-registration-step>
    </u-registration-root>
  </u-signin-step>
</u-signin-root>
```

The email step is advanced only after the flow is created. `u-registration-passkey auto-start` attempts creation once per new flow carrying typed-email passkey intent, only while its containing step is active. Ordinary/resumed flows do not acquire that intent automatically. If a browser blocks automatic creation, users can retry with the visible Create passkey button or choose the password path. Set `active=false` on **both** passkey components when hiding a modal (or unmount them).

`password-fallback` adds **Continue with password** (`fallback-class-name` styles it). The component's `continueWithPassword()` method cancels/drains creation, clears only the passkey error/preference, and submits the current step through normal ordered registration. It does not jump over verification/profile/onboarding. A `requires-password` step is skipped for this opt-in flow only after the server reports `has_passkey=true`; cancelled creation leaves the normal password step available. `requires-email-verification` blocks submission until the server-verified email state is true. Passkey creation never sets `passwordless_flag` or `email_verified`, never finalizes the user, and never emits authEvent. Normal finalization still enforces backend requirements. A session/authEvent is completed exactly once only when finalization returns auth tokens; otherwise `registrationComplete.requiresEmailConfirmation` remains true.

Headless applications use the same flow:

```javascript
import { Registration, registrationState } from "@unidy.io/sdk";

const registration = await Registration.getInstance();
const result = await auth.helpers.continueWithPasskey(email.value, {
  registrationUrl: `${location.origin}/register`,
  // brandId: 123, // optional, same meaning as registration-root's brand-id
});
if (result === "registration") {
  // registrationState holds the new rid and passkeyIntent. Advance only past the completed email step.
  // With components: await registrationRoot.advanceToNextStep();
  // Headless: render your ordered registration steps and call Registration.helpers.registerPasskey()
  // when the passkey step is active. Continue verification/profile/onboarding normally.
}
```

`continueWithPasskey()` returns the sign-in result union plus `"verification"` (offered methods need user action) or `"registration"` (new flow ready). It never interprets arbitrary lookup errors as new accounts. After `registration_flow_already_exists`, headless integrations can offer an explicit start-over action and retry with `{ registrationUrl, replaceStoredRegistration: true }`. This opt-in replaces local draft data only after a new flow is created successfully; failed creation, existing-account login, and canceled requests preserve the saved draft. For a headless password fallback, await `registration.helpers.cancelPasskeyRegistration()`, call `registration.helpers.continueWithPassword()`, then continue the configured onboarding steps. `Registration.helpers.registerPasskey()` deduplicates concurrent calls and shares sign-in's cancellation queue; step/rid changes, close and competing authentication invalidate late challenge/credential/verification completions. Registration completion shares normal sid/JWT/refresh-token/session event handling.


`bun run e2e:passkey` runs isolated mocked WebAuthn/API regressions after building the SDK and demo CSS. The suite also checks native rejection of an unrelated RP ID without a credential. The remaining tests mock WebAuthn and API responses to validate SDK sequencing, UI, keyboard/focus and session handling; they do not establish immediate-mode availability, real authenticator interoperability, credential availability or tenant/RP configuration. Verify those separately in a compatible browser on the intended origin before release.

#### `<u-email-field>`

Renders a pre-configured input for the user's email address.

**Attributes:**

- `autocomplete`: Defaults to `"email"`; use `"username webauthn"` for conditional passkey autofill. Input and change events synchronize values to auth state.
- `placeholder`: The placeholder text for the input field. Defaults to "Enter your email".
- `class-name`: A string of classes to pass to the input field.

#### `<u-password-field>`

Renders a pre-configured input for the user's password.

**Attributes:**

- `for`: The type of password field. Can be `"login"` (for sign-in), `"new-password"` (for setting a new password), or `"password-confirmation"` (for confirming a new password). Defaults to `"login"`.
- `placeholder`: The placeholder text for the input field. Defaults to "Enter your password".
- `class-name`: A string of classes to pass to the input field.
- `aria-label`: Custom ARIA label for accessibility. Auto-generated based on `for` prop if not provided.

#### `<u-magic-code-field>`

Renders a specialized input for the one-time magic code.

**Attributes:**

- `class-name`: A string of classes to pass to the input field.

#### `<u-missing-field>`

Renders a list of input fields for collecting additional required fields during sign-in. It must be placed inside a `<u-signin-step name="missing-fields">` element.

**Note:**

`<u-missing-field>` renders one or more `<u-field>` components internally. To style the input fields, use the styling options and shadow parts available for `<u-field>`. See the [Styling](#styling) section and the [`<u-field>`](#u-field) documentation for details.

#### `<u-missing-fields-submit-button>`

Renders a button to submit changes made in the `<u-missing-field>` component. It must be placed inside a `<u-signin-step name="missing-fields">` element below a `<u-missing-field>` element.

**Slots:**

-   The default slot allows you to provide custom button content.

**CSS Shadow Parts:**

-   `button`: The submit button element.

#### `<u-error-message>`

Displays validation errors for a specific field or for general errors.

**Attributes:**

-   `for` (required): The name of the field this message is for (e.g., `email`, `password`, `magicCode`, `general`).
- `class-name`: A string of classes to pass to the error message container.
- `error-messages`: A JSON object mapping error codes to custom error messages.

#### `<u-send-magic-code-button>`

Renders a button that triggers sending a magic code to the user's email. After a code is sent, the button enters a countdown state, preventing the user from requesting another code until the timer finishes, the duration of this timer is controlled by the backend.

**Attributes:**

-   `disabled`: If set to `true`, the button will be disabled.
-   `text`: The text to display on the button. Defaults to "Send Magic Code".
-   `already-sent-text`: The text to display after the magic code has been sent. Defaults to "Magic code already sent to your email".
-   `class-name`: A string of classes to pass to the button.

#### `<u-reset-password-button>`

Renders a button that initiates the password reset flow.

**Attributes:**

-   `text`: The text to display on the button. Defaults to "Reset Password".
-   `success-message`: The message to display after the password reset email has been sent. Defaults to "Password reset email sent. Please check your inbox".
-   `class-name`: A string of classes to pass to the button.

#### `<u-registration-button>`

Renders a button that redirects users to the Unidy registration page. This button is automatically shown when an email is not found in Unidy (i.e., when the `account_not_found` error is triggered).

**Attributes:**

-   `for` (required): The step the button is for. Currently only supports `email`.
-   `redirect-uri`: The URL to redirect to after successful registration. Defaults to the current page URL.
-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   `registration-content`: A slot for displaying content before the registration button (e.g., explanatory text).

#### `<u-back-button>`

Renders a navigation button that allows users to go back to the previous step in the authentication flow, or restart the entire flow.

**Attributes:**

-   `restart`: If `true`, restarts the entire flow instead of going back one step. Use this for "Start over" buttons. Defaults to `false`.
-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   The default slot allows you to provide custom button text. If not provided, displays "Back" (or "Start over" if `restart` is `true`).

**Example:**

```html
<u-signin-step name="verification">
  <u-back-button class-name="text-blue-500">← Back</u-back-button>
  <!-- rest of verification step -->
</u-signin-step>

<u-signin-step name="reset-password">
  <u-back-button restart class-name="text-blue-500">← Start over</u-back-button>
  <!-- rest of reset password step -->
</u-signin-step>
```

#### `<u-resend-confirmation-email>`

Renders a button that resends the account confirmation email. Automatically disables itself with a countdown after a successful resend (rate-limit). Must be used inside a `<u-signin-step name="unconfirmed">`.

**Attributes:**

-   `class-name`: CSS classes to apply to the button element.

**Slots:**

-   The default slot allows you to provide custom button text.

#### `<u-resend-invitation-email>`

Renders a button that resends the invitation email for an invited (not yet confirmed) account. Automatically disables itself with a countdown after a successful resend (rate-limit). Must be used inside a `<u-signin-step name="invited">`.

**Attributes:**

-   `class-name`: CSS classes to apply to the button element.

**Slots:**

-   The default slot allows you to provide custom button text.

#### `<u-social-login-button>`

Renders a button for logging in with a social provider.

**Attributes:**

-   `provider` (required): The social provider to use (`google`, `linkedin`, `apple`, `facebook`, `discord`, `unidy`).
-   `text`: The text to display on the button.
-   `theme`: The theme of the button (`light` or `dark`). Defaults to `light`.
-   `icon-only`: If set to `true`, the button will only display the provider's icon.
-   `redirectUri`: location to with redirect after successful login (default: current page)

**Slots:**

-   `icon`: Allows you to provide a custom SVG or `<img>` tag to be used as the button's icon. This is useful for custom providers.


#### `<u-conditional-render>`

A utility component that renders its children only when a specific condition is met. You can use either the `when` attribute with predefined states or a custom `conditionFunction` for more complex logic.

**Attributes:**

- `when`: The name of a predefined state to check. Available states:
  - **Auth conditions:**
    - `auth.passkeyEnabled` - True if passkey login is enabled
    - `auth.passwordEnabled` - True if password login is enabled
    - `auth.magicCodeEnabled` - True if magic code login is enabled
    - `auth.socialLoginsEnabled` - True if any social login providers are enabled
    - `auth.hasSocialLogin` - True if a specific social provider is enabled. Pass the provider as `is`, e.g. `is="google"`
    - `auth.hasOtherBrands` - True if the user can switch to another brand
    - `auth.hasMultipleBrands` - True if more than one brand is available
    - `auth.loading` - True while an auth operation is in progress
    - `auth.authenticated` - True if the user is authenticated
    - `auth.magicCodeSent` - True if a magic code has been sent or requested
    - `auth.magicCodeRequested` - True if a magic code has been requested
    - `auth.resetPasswordSent` - True if a password reset has been sent or requested
    - `auth.resetPasswordRequested` - True if a password reset has been requested
  - **Newsletter conditions:**
    - `newsletter.hasCheckedNewsletters` - True if any newsletters are checked
    - `newsletter.hasPreferenceToken` - True if a preference token exists
    - `newsletter.hasEmail` - True if an email is entered
    - `newsletter.subscribed` - True if subscribed to a specific newsletter. Pass its internal name as `is`, e.g. `is="weekly-digest"`
    - `newsletter.confirmed` - True if the subscription to a specific newsletter is confirmed. Pass its internal name as `is`
    - `newsletter.loggedIn` - True if authenticated or has preference token
  - **Profile conditions:**
    - `profile.loading` - True while profile is loading
    - `profile.hasErrors` - True if profile has validation errors
    - `profile.hasFlashErrors` - True if there are flash error messages
    - `profile.phoneValid` - True if phone number is valid
    - `profile.hasData` - True if profile data is loaded
- `is`: Optional value the state variable should have for the content to be rendered. Accepts `"true"`, `"enabled"`, `"false"`, `"disabled"`, or an exact value to compare.
- `not`: If set to `true`, inverts the condition result. Defaults to `false`.
- `conditionFunction`: A custom function assigned **as a JavaScript property** (not as an HTML attribute) that receives the full `AuthState` and returns a boolean. Use this for custom conditional logic.

> **Note:** Either `when` or `conditionFunction` must be provided.
>
> Conditions that need a value (`auth.hasSocialLogin`, `newsletter.subscribed`, `newsletter.confirmed`) read it from `is`. A call form such as `when="newsletter.subscribed(weekly-digest)"` is not supported: the condition is unknown, the content stays hidden and a warning is logged to the console.

**Slots:**

- The default slot allows you to provide the content to be rendered conditionally.

**Example: Using predefined states**

```html
<u-conditional-render when="auth.authenticated">
  <p>Welcome back!</p>
</u-conditional-render>

<u-conditional-render when="auth.magicCodeSent" is="false">
  <u-send-magic-code-button text="Send Magic Code"></u-send-magic-code-button>
</u-conditional-render>

<u-conditional-render when="auth.loading" not>
  <p>Content shown when not loading</p>
</u-conditional-render>
```

**Example: Using conditionFunction**

```html
<u-conditional-render id="valid-email-indicator">
  <span class="text-green-600">✓ Valid email entered</span>
</u-conditional-render>

<script>
  // Use 'appload' event - fired by Stencil when components are fully hydrated
  window.addEventListener("appload", () => {
    const el = document.getElementById('valid-email-indicator');
    if (el) {
      el.conditionFunction = (state) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(state.email);
      };
    }
  });
</script>
```

### Registration Flow Components

These components build a multi-step registration flow. They are used independently from the login flow components (`<u-signin-root>`) and provide a fully customizable registration experience with steps for email collection, email verification, profile data, password, passkey, and newsletters.

#### `<u-registration-root>`

Container component that manages a multi-step registration flow. Wraps `<u-registration-step>` children and handles flow creation, step navigation, and auto-resume.

When a user receives a resume email and clicks the link, they are redirected to the registration page with a `?registration_rid=<rid>` query parameter. The component detects this, fetches the flow from the server, restores all collected data, and skips past already-completed steps.

**Attributes:**

-   `steps` (required): JSON array string of step names that define the registration flow order. Each name must match a `<u-registration-step name="...">` child. Example: `'["email","verification","profile","password","newsletters"]'`
-   `registration-url`: URL of the registration page, used as the redirect target in resume emails. Defaults to the current page URL.
-   `brand-id`: Brand ID to associate with the registration flow. Only needed in multi-brand setups.
-   `auto-resume`: Whether to automatically resume an existing registration flow on load. Defaults to `true`.

**Events:**

-   `registrationComplete`: Fired when the registration flow is finalized and the user account is created. `event.detail` contains the full registration flow response.
-   `stepChange`: Fired when the active step changes. `event.detail` contains `{ stepName, stepIndex }`.
-   `errorEvent`: Fired when an error occurs during the registration flow.

**Methods:**

-   `advanceToNextStep()`: Programmatically advance to the next step.
-   `goToPreviousStep()`: Programmatically go back to the previous step.
-   `isComplete()`: Returns whether the registration flow has been completed.

#### `<u-registration-step>`

Defines a distinct step in the registration flow. Each step must have a unique `name` that matches one of the entries in the parent `<u-registration-root>`'s `steps` array.

**Attributes:**

-   `name` (required): The step identifier (e.g., `email`, `verification`, `profile`, `password`, `newsletters`).
-   `requires-email-verification`: If `true`, this step is automatically skipped when the user's email is already verified. Use this for the email verification step.
-   `requires-password`: If `true`, this step is automatically skipped for social login or passwordless flows.
-   `always-render`: If `true`, the step's content is always rendered regardless of which step is active.

**Methods:**

-   `isActive()`: Returns whether this step is currently active.
-   `shouldSkip()`: Returns whether this step should be skipped based on the current flow state.
-   `submit()`: Programmatically submit the current step.

#### `<u-registration-email-verification>`

Renders a set of digit inputs for entering an email verification code. When all digits are entered, it automatically submits the code and advances to the next step on success.

**Attributes:**

-   `auto-send`: Whether to automatically send the verification code when the step becomes active. Defaults to `true`.
-   `class-name`: CSS classes to apply to the fieldset container.
-   `input-class-name`: CSS classes to apply to each individual digit input.

#### `<u-registration-resend>`

Renders a button that resends the email verification code. Includes a cooldown timer controlled by the backend to prevent abuse.

**Attributes:**

-   `class-name`: CSS classes to apply to the button element.

#### `<u-registration-passkey>`

Renders a button to register a passkey (WebAuthn credential) during registration. Shows a checkmark when a passkey has been successfully registered. The component renders nothing if the browser does not support WebAuthn.

**Attributes:**

-   `class-name`: CSS classes to apply to the button element.
-   `passkey-name`: Optional name for the passkey. Defaults to "Passkey".
-   `disabled`: If `true`, the button will be disabled.

#### `<u-registration-resume>`

Displays a button to send a resume link when a registration flow already exists for the entered email. After the link is sent, shows a success message and a resend button with a 60-second cooldown timer. The component is hidden when there is no conflicting registration flow.

**Attributes:**

-   `class-name`: CSS classes to apply to the button element.

**Slots:**

-   (default): Content for the initial "send resume link" button.
-   `success`: Message shown after the resume link has been sent.
-   `resend`: Content for the resend button, shown alongside the success message.

**Events:**

-   `resumeSent`: Fired when the resume link email has been sent successfully.
-   `resumeError`: Fired when sending the resume link fails.

#### `<u-registration-newsletter>`

Renders a checkbox for a newsletter subscription during registration. The checkbox state is stored in the registration flow and submitted on finalization.

**Attributes:**

-   `name` (required): The internal name of the newsletter (must match the newsletter configured in Unidy).
-   `checked`: Whether the checkbox is initially checked. Defaults to `false`.
-   `class-name`: CSS classes to apply to the checkbox element.

#### `<u-registration-newsletter-preference>`

Renders a checkbox for a newsletter sub-preference (e.g., "Football" under "Sports News"). Used as a child of a newsletter grouping to collect granular preferences.

**Attributes:**

-   `name` (required): The internal name of the parent newsletter.
-   `preference` (required): The preference key (e.g., `football`, `tennis`).
-   `checked`: Whether the checkbox is initially checked. Defaults to `false`.
-   `class-name`: CSS classes to apply to the checkbox element.

#### `<u-registration-internal-matching>`

Optional step component that lets users link a new registration to an existing legacy account by entering a matching attribute (e.g. customer number). Place it inside a `<u-registration-step name="internal-matching">`.

When the step becomes active the component fetches the internal matching configuration from the server. If the feature is disabled, it silently skips the step and advances the flow. If enabled, it renders a form with the configured matching fields.

**Attributes:**

-   `class-name`: CSS classes to apply to the wrapper element.
-   `input-class-name`: CSS classes to apply to text and date input fields.
-   `primary-button-class-name`: CSS classes to apply to the primary action buttons ("Find Account" and "Yes, use this account").
-   `secondary-button-class-name`: CSS classes to apply to the secondary action buttons ("Continue without linking" and "No, create new account").
-   `error-class-name`: CSS classes to apply to error message elements.

**Slots:**

-   `match-preview`: Custom rendering for the matched account preview card. When provided, replaces the default masked-email / registration-date list. Listen to the `matchFound` event to receive the match data and populate this slot.

**Events:**

-   `matchFound`: Fired when a match is found after form submission. Payload: `{ emailMasked: string, createdAt: string }`.

### Navigation Components

These components allow authenticated users to navigate to external services or the Unidy platform with single sign-on (SSO).

#### `<u-jump-to-service>`

Renders a button that redirects authenticated users to an external OAuth application (service) with SSO. The user must be authenticated to use this component.

**Attributes:**

-   `service-id` (required): The `unidy_id` (UUID) of the OAuth Application of the service to redirect to, as shown in the dashboard URL of the application. Plain integer IDs continue to work for existing integrations, but are deprecated and will be removed in a future release.
-   `redirect-uri`: The OAuth redirect URI. If not provided, the service's default redirect URI is used.
-   `scopes`: Comma-separated OAuth scopes to request. Defaults to `"openid"`.
-   `newtab`: If set to `true`, opens the service in a new browser tab. Defaults to `false`.
-   `skip-oauth-authorization`: If set to `true`, skips the OAuth authorization step if the user has already authorized the application. Defaults to `false`.
-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   The default slot allows you to provide custom button content. If not provided, displays "Jump to Service".

**Example:**

```html
<u-signed-in>
  <u-jump-to-service service-id="0b9f4c2e-6a1d-4e7b-9c35-8d2a1f6e4b70" newtab="true">
    Open External App
  </u-jump-to-service>
</u-signed-in>
```

#### `<u-jump-to-unidy>`

Renders a button that redirects authenticated users to a specific path on the Unidy platform with SSO. This allows seamless navigation to Unidy pages without requiring the user to log in again.

**Attributes:**

-   `path` (required): The Unidy path to redirect to. Must start with `/` (e.g., `/profile`, `/settings`).
-   `newtab`: If set to `true`, opens the Unidy page in a new browser tab. Defaults to `false`.
-   `no-auth`: If set to `true`, redirects without authentication (for public Unidy pages). Defaults to `false`.
-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   The default slot allows you to provide custom button content. If not provided, displays "Jump to Unidy".

**Example:**

```html
<u-signed-in>
  <u-jump-to-unidy path="/profile" newtab="true">
    Edit Profile on Unidy
  </u-jump-to-unidy>
</u-signed-in>
```

### Profile Components

#### `<u-full-profile>`

This component renders a complete profile form that allows users to view and edit their profile data. It also includes the `<u-submit-button>`. The component must be placed inside a `<u-signed-in>`. Internally, it renders one or more `<u-field>` components. To style the input fields, use the styling options and shadow parts available for `<u-field>`. See the [Styling](#styling) section and the [`<u-field>`](#u-field) documentation for details.

**Attributes:**

- `country-code-display-option`: How to display country codes in a select field. Can be `icon` or `label`. Defaults to `label`.
- `fields`: A comma-separated string specifying which fields should be returned instead of the full profile.


#### `<u-profile>`

This component renders a form for users to view and edit their profile data. It must be placed inside a `<u-signed-in>`.

**Attributes:**

-   `profileId`: An optional ID for the profile.
-   `initialData`: Initial profile data, either as a JSON string or a JavaScript object.
-   `partialValidation`: When `true`, only validates and submits fields that are rendered as `<u-field>` components. Use this when your form shows only a subset of profile fields to avoid validation errors for required fields not in your UI. Defaults to `false`.
-   `validateFields`: A comma-separated list of field names to validate. Overrides auto-detection when `partialValidation` is `true`.

**Methods:**

-   `submitProfile()`: Programmatically submit the profile form. Returns `Promise<void>`. Validates required fields before submission.

**Events:**

-   `uProfileSuccess`: Fired when profile update is successful. `event.detail` contains `{ message: string, payload: ProfileRaw }`.
-   `uProfileError`: Fired when profile update fails. `event.detail` contains `{ error: string, details: { fieldErrors?: Record<string, string>, httpStatus?: number, responseData?: unknown } }`.

**Slots:**

- The default slot allows you to provide the content to be rendered within the profile component.

**Example: Partial validation**

```html
<!-- Only first_name and email will be validated/submitted -->
<u-profile partial-validation="true">
  <u-field field="first_name"></u-field>
  <u-field field="email"></u-field>
  <u-submit-button>Save</u-submit-button>
</u-profile>
```

#### `<u-field>`

Used within `<u-profile>` to render a field for a specific user attribute. This component automatically handles rendering the correct input type (e.g., text input, select, radio) based on the attribute's definition in Unidy.

Custom attributes of type `consent_checkbox` (e.g. "I have read and accepted the Terms and Conditions") render as a single checkbox with the attribute label next to it. Checking it stores `true`, unchecking it stores `null`; a required consent must be checked. Readonly consents render as a disabled checkbox and don't block saving when they are required but not given. With `enable-autosave` a consent is saved as soon as it is checked or unchecked (when the change is valid). Style it with the `consent-checkbox_field`, `consent-checkbox_label` and `consent-checkbox_text` parts.

**Attributes:**

-   `field` (required): The name of the user attribute (e.g., `first_name` or even `custom_attributes.my_attr`).
-   `render-default-label`: Set to `false` to display a custom label which you need to provide. For consent checkboxes this hides the label next to the checkbox and keeps it as the checkbox's accessible name (`aria-label`), so use the same wording in your own label.
-   `required`: If set to `true`, the field will be marked as required.
-   `readonly-placeholder`: The text to display for a readonly field that has no value.
-   `country-code-display-option`: How to display country codes in a select field. Can be `icon` or `label`. Defaults to `label`.
-   `invalid-phone-message`: The error message to display for an invalid phone number.
-   `class-name`: A string of classes to pass to the input field.
-   `empty-option`: If set to `true`, an empty option will be added to select fields.
-   `placeholder`: The placeholder text for the input field.
-   `pattern`: A custom regular expression (string) used to validate the field value.
-   `patternErrorMessage`: A custom message shown when the `pattern` validation fails.
-   `validationFunc`:   A custom validation function that you assign **as a JavaScript property** on the element instance (not as an HTML attribute).
  This allows you to implement field-specific validation logic (e.g. age checks, cross-field validation, external business rules).
  The function must return `{ valid: boolean, message: string }`.
  If it throws an error, the component logs it but does not block the user.

**Example: Custom validation**

```html
  <script>
    // Custom validation function for date_of_birth
    function dateOfBirthValidation(value) {
      // logic

      return age >= 18
        ? { valid: true, message: "" }
        : { valid: false, message: "You must be at least 18 years old." };
    }

    window.addEventListener("DOMContentLoaded", () => {
      const field = document.querySelector('u-field[field="date_of_birth"]');
      if (field) {
        field.validationFunc = dateOfBirthValidation;
      }
    });
  </script>
```

**Slots:**

-   `label`: Allows you to provide a custom label for the field.

**Note:** To submit profile changes, use the `<u-submit-button>` component within the `<u-profile>` element. See the [`<u-submit-button>`](#u-submit-button) documentation for details.

#### `<u-logout-button>`

This component renders a button that, when clicked, logs the user out. It works with authenticated sessions created via the auth flow.

**Attributes:**

- `class-name`: A string of classes to pass to the button.
- `reload-on-success`: If set to `true`, the page will reload after a successful logout. Defaults to `true`.

**Events:**

- `logout`: Fired on successful logout.

**Slots:**

-   The default slot allows you to provide custom button text. If not provided, default translation will be used

### Newsletter Components

Newsletter components allow you to create newsletter subscription and preference management forms. All newsletter components must be placed inside a `<u-newsletter-root>` component.

#### `<u-newsletter-root>`

The root component for newsletter subscription forms. This component handles initialization, authentication, and subscription management. It must wrap all other newsletter components.

**Attributes:**

-   `class-name`: A string of classes to pass to the host element.

**Methods:**

-   `submit()`: Programmatically submit the newsletter form. This is called internally by `<u-submit-button>` or `<u-email-field>` when used within the newsletter context.

**Events:**

-   `uNewsletterSuccess`: Fired when newsletter subscription is successful. `event.detail` contains `{ email: string, newsletters: string[] }`.
-   `uNewsletterError`: Fired when newsletter subscription fails. `event.detail` contains `{ email: string, error: string }`.

**Slots:**

-   The default slot allows you to provide the newsletter form content.

#### `<u-email-field>`

Renders a pre-configured input for the user's email address. This component works in both auth and newsletter contexts, automatically detecting its parent container.

**Attributes:**

-   `placeholder`: The placeholder text for the input field. Defaults to `Enter your email`.
-   `class-name`: A string of classes to pass to the input field.
-   `disabled`: If set to `true`, the input will be disabled. Defaults to `false`.
-   `aria-label`: The aria-label for accessibility. Defaults to `Email`.

#### `<u-newsletter-checkbox>`

Renders a checkbox for subscribing to a specific newsletter. When checked, the newsletter is added to the subscription list for submission.

**Attributes:**

-   `internal-name` (required): The internal name of the newsletter in Unidy.
-   `checked`: If set to `true`, the checkbox will be checked by default. Defaults to `false`.
-   `class-name`: A string of classes to pass to the checkbox.

**Methods:**

-   `toggle()`: Toggles the checkbox state programmatically. Returns `Promise<void>`. Disabled if already subscribed.
-   `setChecked(checked: boolean)`: Sets the checkbox state programmatically. Returns `Promise<void>`. Disabled if already subscribed.

#### `<u-newsletter-preference-checkbox>`

Renders a checkbox for managing newsletter preferences. Used within a newsletter to subscribe to specific topics or preferences. If the user is already subscribed and confirmed, changes are persisted immediately.

**Attributes:**

-   `internal-name` (required): The internal name of the newsletter in Unidy.
-   `preference-identifier` (required): The preference identifier for this checkbox.
-   `checked`: If set to `true`, the checkbox will be checked by default. Defaults to `false`.
-   `class-name`: A string of classes to pass to the checkbox.

**Methods:**

-   `toggle()`: Toggles the preference checkbox state programmatically. Returns `Promise<void>`. If subscribed and confirmed, persists changes immediately.
-   `setChecked(checked: boolean)`: Sets the preference checkbox state programmatically. Returns `Promise<void>`. If subscribed and confirmed, persists changes immediately.

#### `<u-newsletter-toggle-subscription-button>`

Renders a button that toggles subscription status for a specific newsletter. The button text and behavior change based on whether the user is already subscribed.

**Attributes:**

-   `internal-name` (required): The internal name of the newsletter in Unidy.
-   `class-name`: A string of classes to pass to the button.
-   `subscribe-class-name`: Additional classes to apply when the user is not subscribed.
-   `unsubscribe-class-name`: Additional classes to apply when the user is subscribed.

#### `<u-newsletter-resend-doi-button>`

Renders a button to resend the double opt-in (DOI) confirmation email. This button only appears for subscribed but unconfirmed newsletters.

**Attributes:**

-   `internal-name` (required): The internal name of the newsletter in Unidy.
-   `class-name`: A string of classes to pass to the button.

#### `<u-newsletter-logout-button>`

Renders a logout button for newsletter preference management sessions. This button is only visible when the user is logged in via preference token (not authenticated users).

**Attributes:**

-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   The default slot allows you to provide custom button content. If not provided, defaults to "x".

**CSS Shadow Parts:**

-   `button`: The logout button element.

#### `<u-newsletter-consent-checkbox>`

Renders a checkbox for collecting GDPR consent before newsletter subscription. This checkbox is required when consent collection is enabled for the newsletter form.

**Attributes:**

-   `class-name`: A string of classes to pass to the checkbox input.

**Methods:**

-   `toggle()`: Toggles the checkbox state programmatically. Returns `Promise<void>`.
-   `setChecked(checked: boolean)`: Sets the checkbox state programmatically. Returns `Promise<void>`.

**Example:**

```html
<u-newsletter-root>
  <u-email-field placeholder="Enter your email"></u-email-field>
  <u-newsletter-checkbox internal-name="weekly-digest"></u-newsletter-checkbox>

  <label>
    <u-newsletter-consent-checkbox class-name="mr-2"></u-newsletter-consent-checkbox>
    I agree to the terms and conditions
  </label>

  <u-submit-button>Subscribe</u-submit-button>
</u-newsletter-root>
```

#### `<u-submit-button>`

A universal submit button that works across different contexts (auth, newsletter, profile). The button automatically adapts its behavior based on its parent container (`<u-signin-root>`, `<u-newsletter-root>`, or `<u-profile>`).

**Attributes:**

-   `for`: The step or context the button is for (e.g., `email`, `password` for auth context). Optional for newsletter and profile contexts.
-   `text`: The text to display on the button.
-   `disabled`: If set to `true`, the button will be disabled. Defaults to `false`.
-   `class-name`: A string of classes to pass to the button.

**Slots:**

-   The default slot allows you to provide custom button content.

**Note:** In the newsletter context, the button is automatically disabled if no email is entered or no newsletters are selected.

### Ticket & Subscription Components

The `ticketable` components and API allow you to fetch and display lists of tickets and subscriptions.

#### `<u-ticketable-list>`

This component fetches and renders a list of tickets or subscriptions. It requires a `<template>` element as a child to define the layout for each item in the list.

**Attributes:**

-   `ticketable-type` (required): The type of item to fetch. Can be `ticket` or `subscription`.
-   `limit`: The number of items to fetch per page. Defaults to `10`.
-   `page`: The current page to fetch. Defaults to `1`.
-   `filter`: A string to filter the results. The format is `key=value;key2=value2`.
-   `container-class`: A string of classes to pass to the container element.
-   `target`: A CSS selector for an element to render the list into. If provided, the component will render the list into the target element instead of its own host.
-   `skeleton-count`: The number of skeleton loaders to display while loading. Defaults to the `limit`.
-   `skeleton-all-text`: If set to `true`, all text nodes in the template will be replaced with skeleton loaders.

**Slots:**

-   The default slot should contain a `<template>` element that defines the layout for each item.
-   `pagination`: A slot for pagination components.

**Events:**

-   `uTicketableListSuccess`: Fired when data is successfully loaded. `event.detail` contains `{ ticketableType: "ticket" | "subscription", items: Ticket[] | Subscription[], paginationMeta: PaginationMeta | null }`.
-   `uTicketableListError`: Fired when loading fails. `event.detail` contains `{ ticketableType?: "ticket" | "subscription", error: string }`.

**Inside the template:**

-   `<ticketable-value>`: This component is used inside the template to display a value from the ticket or subscription object.
    -   `name` (required): The name of the attribute to display. Supports nested paths using dot notation (e.g., `title`, `starts_at`, `metadata.foo.bar`, `metadata.items.[0].name`).
    -   `date-format`: A format string for date values (e.g., `dd.MM.yyyy`, `yyyy-MM-dd HH:mm`). Supported locales: `cs`, `de`, `en`, `fi`, `fr`, `it`, `ka`, `nb`, `nl_be`, `ro`, `sv`.
    -   `format`: A string to format the value (e.g., `Price: {{value}}`).
    -   `default`: A default value to display if the attribute is not present.

-   `<ticketable-conditional>`: A conditional element that shows or hides its children based on whether a property is truthy.
    -   `when` (required): The property path to check. Supports nested paths (e.g., `metadata.vip`, `wallet_export`).
    -   If the property value is truthy, the children are rendered. If falsy, the entire element is removed.

-   `unidy-attr`: A special attribute that can be applied to any HTML element within the template to dynamically set attributes based on ticket/subscription data.
    -   Add `unidy-attr` to the element
    -   Use `unidy-attr-{attributeName}` to specify which attribute to set (e.g., `unidy-attr-href`, `unidy-attr-src`)
    -   Use `{{propertyPath}}` in the attribute value to reference ticket/subscription properties. Supports nested paths (e.g., `{{metadata.link}}`, `{{wallet_export.[0].url}}`).

**Nested Property Access:**

Both `<ticketable-value>` and `unidy-attr` support accessing nested properties using dot notation:
-   `metadata.foo` - Access the `foo` property inside `metadata`
-   `metadata.foo.bar` - Access deeply nested properties
-   `metadata.items.[0]` - Access array elements by index
-   `metadata.items.[0].name` - Combine array access with property access

**Example:**

```html
<u-ticketable-list ticketable-type="ticket">
  <template>
    <div>
      <h2><ticketable-value name="title"></ticketable-value></h2>
      <p>
        <ticketable-value name="starts_at" date-format="yyyy-MM-dd HH:mm"></ticketable-value>
      </p>
      <p>
        <ticketable-value name="price" format="Price: {{value}}"></ticketable-value>
      </p>

      <!-- Nested metadata access -->
      <p>
        <ticketable-value name="metadata.category" default="No category"></ticketable-value>
      </p>

      <!-- Conditional rendering based on metadata -->
      <ticketable-conditional when="metadata.vip">
        <span class="vip-badge">VIP</span>
      </ticketable-conditional>

      <ticketable-conditional when="wallet_export">
        <u-ticketable-export format="pkpass">Add to Wallet</u-ticketable-export>
      </ticketable-conditional>

      <!-- Dynamic href using unidy-attr with nested path -->
      <a unidy-attr unidy-attr-href="{{button_cta_url}}" class="button">
        View Details
      </a>
    </div>
  </template>
</u-ticketable-list>
```

#### `<u-pagination-page>`

Displays the current page and the total number of pages.

**Attributes:**

-   `class-name`: A string of classes to pass to the span element.

#### `<u-pagination-button>`

Renders a button to navigate to the previous or next page.

**Attributes:**

-   `direction` (required): The direction of the button. Can be `prev` or `next`.
-   `class-name`: A string of classes to pass to the button element.

**Slots:**

-   `icon`: Allows you to provide a custom icon for the button.

#### `<u-ticketable-export>`

Renders a button to export a ticket or subscription to a file format (e.g., PDF, Apple Wallet pass or Google Wallet pass). This component must be placed inside the `<template>` element within a `<u-ticketable-list>` component.

**Attributes:**

-   `format` (required): The export format. Can be `"pdf"`, `"pkpass"` (Apple Wallet) or `"google_wallet"` (Google Wallet).
-   `class-name`: A string of classes to pass to the button element.
-   `exportable`: Whether the export is available. Defaults to `true`. Set to `false` to disable the export button. `<u-ticketable-list>` sets it for each button (see below).

**Availability per format:**

Each ticket and subscription lists the formats its brand allows right now in `export_formats`: `pdf`, plus `pkpass` while the brand has an Apple Wallet plugin and `google_wallet` while its Google Wallet plugin is enabled. The list is empty when `exportable_to_wallet` is `false`. `<u-ticketable-list>` enables a button whose `format` is in that list and disables the others. A disabled button stays visible. Backends that do not send `export_formats` yet fall back to `exportable_to_wallet` for every format.

**Google Wallet:**

-   Use Google's official "Add to Google Wallet" badge as the button content and do not change it (see Google's [brand guidelines](https://developers.google.com/wallet/generic/resources/brand-guidelines)).
-   The export opens Google's save page in the same tab, so the user leaves your page. Browsers can block a popup opened after the slower Google call. PDF and Apple Wallet exports open in a new tab.
-   When the Google call fails, `uTicketableExportError` reports the error `export_failed`.

**Events:**

-   `uTicketableExportSuccess`: Fired when the export is successful. `event.detail` contains `{ url: string, format: string }`.
-   `uTicketableExportError`: Fired when the export fails. `event.detail` contains `{ error: string }`.

**Slots:**

-   The default slot allows you to provide custom button content.

**Example:**

```html
<style>
  .wallet-badge-button {
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  .wallet-badge-button:disabled {
    cursor: not-allowed;
  }
</style>

<u-ticketable-list ticketable-type="ticket">
  <template>
    <div class="ticket-card">
      <h2><ticketable-value name="title"></ticketable-value></h2>
      <p><ticketable-value name="starts_at" date-format="dd.MM.yyyy HH:mm"></ticketable-value></p>

      <div class="export-buttons">
        <u-ticketable-export format="pdf" class-name="btn btn-primary">
          Download PDF
        </u-ticketable-export>
        <u-ticketable-export format="pkpass" class-name="btn btn-secondary">
          Add to Wallet
        </u-ticketable-export>
        <!-- Google's official badge from the brand guidelines -->
        <u-ticketable-export format="google_wallet" class-name="wallet-badge-button">
          <img src="/images/add-to-google-wallet-badge.svg" alt="Add to Google Wallet" height="48">
        </u-ticketable-export>
      </div>
    </div>
  </template>
</u-ticketable-list>
```

### Ticket Transfer Components

Ticket transfers let a ticket owner send a ticket to another person by email. The recipient accepts or declines the offer, and the owner can cancel a pending offer or revoke the ticket after it was accepted. The recipient (holder) can return it to the owner.

| Component | Purpose |
|---|---|
| `<u-ticket-transfer-form>` | Form to send a transfer offer to an email address |
| `<u-ticket-transfer-list>` | Lists pending incoming or outgoing transfer offers |
| `<u-ticket-transfer-action>` | Button for `accept`, `decline`, `cancel`, `revoke` and `return` |

All components require a signed-in user and `<u-config>`. If the backend has ticket transfers disabled, requests fail with `feature_disabled`.

#### Ticket lifecycle

-   **Owner** (`user_id`) sends an offer with `<u-ticket-transfer-form>`. While the offer is `pending` the owner can `cancel` it.
-   **Recipient** sees the offer in an `incoming` list and can `accept` or `decline` it. Offers also expire (`expires_at`).
-   After acceptance the ticket's `holder_id` is the recipient while `user_id` stays the owner. For the owner, `wallet_export` and `metadata` are `null` and `exportable_to_wallet` is `false`. The owner can `revoke` the ticket.
-   The **holder** can `return` the ticket to the owner.

#### Transfer state in ticket templates

For tickets, `<u-ticketable-list>` adds three booleans relative to the signed-in user, which you can use in `<ticketable-conditional when="...">` to show the right control:

-   `transferable`: you own the ticket and currently hold it, so you can send it (`<u-ticket-transfer-form>`).
-   `transferred_away`: you own the ticket but someone else holds it, so you can `revoke` it.
-   `held_by_me`: someone else owns the ticket and you hold it, so you can `return` it.

All three are `false` when transfers are disabled for the brand. The tickets list response carries this as `meta.transfers_enabled`, and `<u-ticket-transfer-form>`, `<u-ticket-transfer-action>` and `<u-ticket-transfer-list>` hide themselves when transfers are disabled. For older backends that don't send the field, the SDK falls back to `client.ticketTransfers.isEnabled()`, which probes `GET /api/sdk/v1/ticket_transfers` for `feature_disabled`.

```html
<ticketable-conditional when="transferable">
  <u-ticket-transfer-form></u-ticket-transfer-form>
</ticketable-conditional>
<ticketable-conditional when="transferred_away">
  <u-ticket-transfer-action action="revoke"></u-ticket-transfer-action>
</ticketable-conditional>
<ticketable-conditional when="held_by_me">
  <u-ticket-transfer-action action="return"></u-ticket-transfer-action>
</ticketable-conditional>
```

#### `<u-ticket-transfer-form>`

Sends a transfer offer. Use it standalone with an explicit `ticket-id`, or inside a `<u-ticketable-list ticketable-type="ticket">` template, where `ticket-id` is set automatically (and the form is disabled on skeleton items).

**Attributes:**

-   `ticket-id`: The ID of the ticket to transfer. Set automatically inside a `<u-ticketable-list>` template.
-   `disabled`: Disables the form controls.
-   `class-name`: Classes for the form element.
-   `input-class-name`: Classes for the email input.
-   `button-class-name`: Classes for the submit button.
-   `error-class-name`: Classes for the error message (`role="alert"`).
-   `success-class-name`: Classes for the success message (`role="status"`).

**Slots:**

-   The default slot replaces the submit button label.

**Events:**

-   `uTicketTransferCreateSuccess`: Fired when the offer was sent. `event.detail` contains `{ transfer: TicketTransfer }`.
-   `uTicketTransferCreateError`: Fired when sending fails. `event.detail` contains `{ error: string }` (see [error identifiers](#ticket-transfers-api)).

#### `<u-ticket-transfer-list>`

Renders a `<template>` for each pending transfer. Like `<u-ticketable-list>`, it requires a `<template>` child. It is not paginated.

**Attributes:**

-   `direction` (required): `incoming` (offers addressed to the user) or `outgoing` (offers the user sent).
-   `container-class`: Classes for the container element.
-   `target`: A CSS selector for an element to render the list into.
-   `skeleton-count`: Number of skeleton items while loading. Defaults to `3`.
-   `skeleton-all-text`: If `true`, all text nodes in the template are replaced by skeleton loaders while loading.

**Slots:**

-   The default slot should contain the `<template>`.
-   `empty`: Content shown when there are no transfers.

**Template elements:**

-   `<transfer-value name="...">`: Displays a property of the transfer. Supports nested paths such as `ticket.title`, plus `date-format`, `format` and `default` like `<ticketable-value>`. Available properties: `token`, `status`, `sender_email`, `recipient_email`, `expires_at`, `created_at` and `ticket.*` (any [`Ticket`](#ticket) field).
-   `<transfer-conditional when="...">`: Shows its children when the property is truthy, like `<ticketable-conditional>`.
-   `<u-ticket-transfer-action>` elements inside the template get the transfer `token` set automatically.

**Events:**

-   `uTicketTransferListSuccess`: Fired when transfers are loaded. `event.detail` contains `{ direction: "incoming" | "outgoing", items: TicketTransfer[] }`.
-   `uTicketTransferListError`: Fired when loading fails. `event.detail` contains `{ direction?: "incoming" | "outgoing", error: string }`.

The list refetches automatically after a successful `<u-ticket-transfer-action>` inside it.

#### `<u-ticket-transfer-action>`

A button that performs one transfer action.

| `action` | Where | Needs | Who |
|---|---|---|---|
| `accept` | `<u-ticket-transfer-list direction="incoming">` template | `token` | Recipient |
| `decline` | `<u-ticket-transfer-list direction="incoming">` template | `token` | Recipient |
| `cancel` | `<u-ticket-transfer-list direction="outgoing">` template | `token` | Sender |
| `revoke` | `<u-ticketable-list ticketable-type="ticket">` template | `ticket-id` | Owner, after the transfer was accepted |
| `return` | `<u-ticketable-list ticketable-type="ticket">` template | `ticket-id` | Holder |

`token` is set automatically inside a `<u-ticket-transfer-list>` template and `ticket-id` inside a `<u-ticketable-list>` template. Both can also be set manually for standalone use.

**Attributes:**

-   `action` (required): `accept`, `decline`, `cancel`, `revoke` or `return`.
-   `token`: The transfer token (`accept`, `decline`, `cancel`).
-   `ticket-id`: The ticket ID (`revoke`, `return`).
-   `disabled`: Disables the button. Set automatically on skeleton items.
-   `class-name`: Classes for the button element.

**Slots:**

-   The default slot replaces the button label (defaults are localized, e.g. "Accept", "Return to owner").

**Events:**

-   `uTicketTransferActionSuccess`: Fired when the action succeeds. For `accept`, `decline` and `cancel`, `event.detail` is `{ action, transfer: TicketTransfer }`. For `revoke` and `return`, it is `{ action, ticket: Ticket }`.
-   `uTicketTransferActionError`: Fired when the action fails. `event.detail` contains `{ action, error: string }`.

After a successful `revoke` or `return`, the surrounding `<u-ticketable-list>` reloads.

#### Example

```html
<u-config base-url="https://your-unidy.example.com" api-key="your-api-key"></u-config>

<!-- Offers sent to the user -->
<u-ticket-transfer-list direction="incoming" container-class="grid gap-4">
  <div slot="empty">No incoming transfers.</div>
  <template>
    <div>
      <h3><transfer-value name="ticket.title"></transfer-value></h3>
      <p>From: <transfer-value name="sender_email"></transfer-value></p>
      <p>Expires: <transfer-value name="expires_at" date-format="yyyy-MM-dd HH:mm"></transfer-value></p>
      <u-ticket-transfer-action action="accept" class-name="btn btn-primary"></u-ticket-transfer-action>
      <u-ticket-transfer-action action="decline" class-name="btn"></u-ticket-transfer-action>
    </div>
  </template>
</u-ticket-transfer-list>

<!-- Offers the user sent -->
<u-ticket-transfer-list direction="outgoing" container-class="grid gap-4">
  <div slot="empty">No outgoing transfers.</div>
  <template>
    <div>
      <h3><transfer-value name="ticket.title"></transfer-value></h3>
      <p>To: <transfer-value name="recipient_email"></transfer-value></p>
      <u-ticket-transfer-action action="cancel" class-name="btn"></u-ticket-transfer-action>
    </div>
  </template>
</u-ticket-transfer-list>

<!-- Send, revoke and return from the ticket list -->
<u-ticketable-list ticketable-type="ticket">
  <template>
    <div>
      <h3><ticketable-value name="title"></ticketable-value></h3>
      <u-ticket-transfer-form class-name="flex gap-2" input-class-name="input" button-class-name="btn"></u-ticket-transfer-form>
      <u-ticket-transfer-action action="revoke" class-name="btn"></u-ticket-transfer-action>
      <u-ticket-transfer-action action="return" class-name="btn"></u-ticket-transfer-action>
    </div>
  </template>
</u-ticketable-list>
```

Error messages are localized through the `ticketTransfer.*` locale keys; see [Internationalization](#internationalization-i18n). A complete demo is in `src/ticketable/transfers.html`.

## API Reference

### Auth Class

The `Auth` class provides programmatic access to authentication state and methods.

#### `Auth.getInstance(): Promise<Auth>`

Returns a singleton promise-based instance of the `Auth` class.

#### `Auth.Errors`

A static object containing constants for known error codes that can be returned during the sign-in process. This is useful for handling specific failures.

The available error codes are:

-   `email`:
    -   `NOT_FOUND`: "account_not_found"
-   `magicCode`:
    -   `RECENTLY_CREATED`: "magic_code_recently_created"
    -   `NOT_VALID`: "magic_code_not_valid"
    -   `EXPIRED`: "magic_code_expired"
    -   `USED`: "magic_code_used"
-   `password`:
    -   `INVALID`: "invalid_password"
    -   `NOT_SET`: "password_not_set"
    -   `RESET_PASSWORD_ALREADY_SENT`: "reset_password_already_sent"
-   `general`:
    -   `ACCOUNT_LOCKED`: "account_locked"
    -   `SIGN_IN_EXPIRED`: "sign_in_expired"

#### `auth.ready: Promise<void>`

Resolves when the current auth operation has settled — either the initial session-restore (`check-signed-in`) has completed, or a logout has finished. Await this before performing one-shot auth state reads to avoid races with async session restore or in-flight sign-outs.

```js
const auth = await Auth.getInstance();
await auth.ready;
console.log(authState.authenticated); // reliable — restore has settled
```

For reactive UIs, prefer `onAuthChange("authenticated", cb)` instead, which fires automatically whenever auth state changes without needing to await `ready` explicitly.

#### `auth.isAuthenticated(): Promise<boolean>`

Checks if the user has a valid, non-expired token. If the token is expired, it will automatically attempt to refresh it using the stored refresh token. Returns `true` if a valid token exists or was successfully refreshed.

> **Note:** `isAuthenticated()` only checks the current token state — it does not wait for session restore to complete. On page load with `check-signed-in="true"`, calling `isAuthenticated()` before `auth.ready` resolves may return `false` for a signed-in user. Use `await auth.ready` first, or use `onAuthChange("authenticated", cb)` for a race-free approach.

#### `auth.getToken(): Promise<string | AuthError>`

Retrieves the current JWT access token. If the token is expired, it automatically attempts to refresh it. This ensures that any backend request made with this token is always using a valid token if a refresh is possible.

#### `auth.userTokenPayload(): Promise<TokenPayload | null>`

Retrieves the decoded user data from the JWT. This method also benefits from the automatic token refresh, ensuring the data is from a valid session.

#### `auth.getEmail(): string | null`

Returns the email address that was used during the sign-in flow.

#### `auth.logout(): Promise<boolean | AuthError>`

Logs the user out by invalidating the session and clearing all stored tokens.

#### `auth.goBack(): boolean`

Navigates to the previous step in the authentication flow. Returns `true` if navigation was successful, `false` if there's no previous step to return to. This is used internally by `<u-back-button>`.

#### `auth.restart(): void`

Restarts the authentication flow from the beginning while preserving the user's email and login options. This is used internally by `<u-back-button restart>`.

### UnidyClient

The `UnidyClient` class provides access to all SDK services. Use `getUnidyClient()` to get a configured instance.

#### `getUnidyClient(): UnidyClient`

Returns a singleton instance of the `UnidyClient`. This function requires `<u-config>` to be initialized first.

```javascript
import { getUnidyClient } from '@unidy.io/sdk';

const client = getUnidyClient();
const [error, profile] = await client.profile.get();
```

#### `UnidyClient` Properties

| Property | Type | Description |
|----------|------|-------------|
| `auth` | `AuthService` | Authentication service for sign-in flows |
| `profile` | `ProfileService` | User profile management |
| `newsletters` | `NewsletterService` | Newsletter subscription management |
| `tickets` | `TicketsService` | Ticket management |
| `subscriptions` | `SubscriptionsService` | Subscription management |

### ProfileService

The `ProfileService` provides methods for fetching and updating user profiles.

#### `profile.get(): Promise<ProfileGetResult>`

Fetches the current user's profile data. Requires authentication.

```javascript
const [error, profile] = await getUnidyClient().profile.get();
if (!error) {
  console.log(profile.first_name.value);
}
```

#### `profile.update(args: { payload: object }): Promise<ProfileUpdateResult>`

Updates the current user's profile. Returns the updated profile data.

```javascript
const [error, updatedProfile] = await getUnidyClient().profile.update({
  payload: { first_name: 'John', last_name: 'Doe' }
});
```

### NewsletterService

The `NewsletterService` provides methods for managing newsletter subscriptions.

#### `newsletters.create(args): Promise<NewsletterCreateResult>`

Creates newsletter subscriptions for a user.

```javascript
const [error, result] = await getUnidyClient().newsletters.create({
  payload: { email: 'user@example.com', newsletters: ['weekly-digest'] }
});
```

#### `newsletters.list(args?): Promise<NewsletterListResult>`

Lists all subscriptions for the authenticated user.

#### `newsletters.get(args): Promise<NewsletterGetResult>`

Gets a specific subscription by newsletter internal name.

#### `newsletters.update(args): Promise<NewsletterUpdateResult>`

Updates a subscription's preferences.

#### `newsletters.delete(args): Promise<NewsletterDeleteResult>`

Deletes a subscription.

#### `newsletters.resendDoi(args): Promise<NewsletterResendDoiResult>`

Resends the double opt-in confirmation email.

#### `newsletters.sendLoginEmail(args): Promise<NewsletterSendLoginEmailResult>`

Sends a login email for newsletter preference management.

#### `newsletters.listAll(): Promise<NewsletterListAllResult>`

Lists all available newsletters (public, no auth required).

#### `newsletters.getByName(args): Promise<NewsletterGetByNameResult>`

Gets a newsletter definition by its internal name (public, no auth required).

### Ticketable API

The SDK provides two service classes for interacting with the `ticketable` API: `TicketsService` and `SubscriptionsService`.

#### `TicketsService`

-   `list(args: object, params?: TicketsListParams): Promise<ApiResponse<TicketsListResponse>>`: Fetches a paginated list of tickets.
-   `get(args: { id: string }): Promise<ApiResponse<Ticket>>`: Fetches a single ticket by its ID.
-   `getExportLink(args: { id: string, format: 'pdf' | 'pkpass' | 'google_wallet' }): Promise<ApiResponse<{ url: string }>>`: Gets an export link for the ticket.

#### `SubscriptionsService`

-   `list(args: object, params?: SubscriptionsListParams): Promise<ApiResponse<SubscriptionsListResponse>>`: Fetches a paginated list of subscriptions.
-   `get(args: { id: string }): Promise<ApiResponse<Subscription>>`: Fetches a single subscription by its ID.
-   `getExportLink(args: { id: string, format: 'pdf' | 'pkpass' | 'google_wallet' }): Promise<ApiResponse<{ url: string }>>`: Gets an export link for the subscription.

For `google_wallet` the URL is Google's save link. Open it in the same tab (`window.location.assign`), because browsers can block a popup opened after the slower Google call. A failed Google call returns the error `export_failed`. A format that is not in the item's `export_formats` returns `unauthorized`.

### Ticket Transfers API

`TicketTransfersService` is available as `client.ticketTransfers`. All methods resolve to an `[error, data]` tuple like the other services: `error` is `null` on success.

-   `isEnabled(): Promise<boolean>`: Whether transfers are enabled for the brand. Cached per client; `true` when it cannot be determined.
-   `list(): Promise<[error, { incoming: TicketTransfer[], outgoing: TicketTransfer[] }]>`: Lists the user's pending, unexpired transfers. Not paginated.
-   `create(args: { ticketId: string, recipientEmail: string }): Promise<[error, TicketTransfer]>`: Sends a transfer offer for an owned ticket.
-   `accept(args: { token: string }): Promise<[error, TicketTransfer]>`: Accepts an offer addressed to the user.
-   `decline(args: { token: string }): Promise<[error, TicketTransfer]>`: Declines an offer addressed to the user.
-   `cancel(args: { token: string }): Promise<[error, TicketTransfer]>`: Cancels an offer the user sent.
-   `revoke(args: { ticketId: string }): Promise<[error, Ticket]>`: Owner pulls a transferred ticket back. Returns the updated ticket.
-   `return(args: { ticketId: string }): Promise<[error, Ticket]>`: Holder gives a transferred ticket back to the owner. Returns the updated ticket.

```javascript
const client = await getUnidyClient();

const [error, transfer] = await client.ticketTransfers.create({
  ticketId: "ticket-uuid",
  recipientEmail: "friend@example.com",
});

if (error === "transfer_already_pending") {
  // handle domain error
}
```

**Error identifiers:** besides the common errors (`missing_id_token`, `unauthorized`, `not_found`, `server_error`, `invalid_response`), the backend returns these domain errors: `feature_disabled`, `not_ticket_owner`, `not_transfer_sender`, `offer_email_failed`, `recipient_invite_failed`, `recipient_is_owner`, `recipient_mismatch`, `ticket_already_transferred`, `ticket_not_active`, `ticket_not_transferred`, `transfer_already_pending`, `transfer_expired` and `transfer_not_pending`.

#### `TicketTransfer`

| Name | Type | Description |
|---|---|---|
| `token` | `string` | The transfer token used by `accept`, `decline` and `cancel`. |
| `status` | `"pending" \| "accepted" \| "canceled" \| "declined" \| "expired"` | The status of the transfer. |
| `sender_email` | `string` | The email of the ticket owner who sent the offer. |
| `recipient_email` | `string` | The email the offer was sent to. |
| `expires_at` | `Date` | When the offer expires. |
| `created_at` | `Date` | When the offer was created. |
| `ticket` | `Ticket` | The ticket being transferred. |

### Flash Messages

The `Flash` class provides a simple API for displaying temporary messages to users. Messages are automatically displayed by the `<u-flash-message>` component.

```javascript
import { Flash } from '@unidy.io/sdk';

// Add messages
Flash.success.addMessage('Profile saved successfully!');
Flash.error.addMessage('Something went wrong.');
Flash.info.addMessage('Please check your email.');

// Remove a specific message by ID
const id = Flash.success.addMessage('Saved!');
Flash.remove(id);

// Clear all messages of a specific type
Flash.clear('error');

// Clear all messages
Flash.clear();
```

### State Stores

The SDK exposes reactive state stores for advanced use cases. These allow you to subscribe to state changes or access current state directly.

#### Auth State

```javascript
import { authState, authStore, onAuthChange } from '@unidy.io/sdk';

// Read current state
console.log(authState.authenticated);
console.log(authState.email);

// Subscribe to changes
const unsubscribe = onAuthChange('authenticated', (isAuthenticated) => {
  console.log('Auth state changed:', isAuthenticated);
});

// Available state properties:
// - authenticated: boolean
// - email: string
// - step: 'email' | 'verification' | 'magic-code' | 'reset-password' | ...
// - loading: boolean
// - errors: Record<string, string>
```

#### Profile State

```javascript
import { profileState, profileStore, onProfileChange } from '@unidy.io/sdk';

// Read current state
console.log(profileState.data);
console.log(profileState.loading);

// Subscribe to changes
const unsubscribe = onProfileChange('data', (profileData) => {
  console.log('Profile updated:', profileData);
});
```

### Standalone Client

For use outside of browser environments (e.g., Node.js, serverless functions), use the standalone client which has no browser-specific dependencies.

```javascript
import { createStandaloneClient } from '@unidy.io/sdk/standalone';

const client = createStandaloneClient({
  baseUrl: 'https://your-unidy-instance.com',
  apiKey: 'your-api-key',
  // Optional: inject custom dependencies
  deps: {
    logger: console,
    errorReporter: { captureException: (e) => console.error(e) },
    getIdToken: async () => 'user-jwt-token', // For authenticated requests
    getLocale: () => 'en',
  },
});

// Use the same service APIs
const [error, newsletters] = await client.newsletters.listAll();
```

#### Brand Connections API

Authenticated browser, standalone, and React clients expose `brandConnections`. Every method returns the SDK's `[error, data]` tuple and sends the ID token supplied by the client's authentication dependencies.

```javascript
const [listError, brands] = await client.brandConnections.list();

if (!listError) {
  const availableBrand = brands.find((brand) => brand.connectable);
  if (availableBrand) {
    const [connectError, connectedBrand] = await client.brandConnections.connect({ brand: availableBrand.name });
  }
}

const [disconnectError] = await client.brandConnections.disconnect({ brand: 'partners' });
```

Each brand includes identity and theming fields plus `current`, `default`, `connected`, `connectable`, and `disconnectable` booleans. Known API error identifiers, such as `brand_already_connected` and `protected_brand_cannot_be_disconnected`, are returned as the tuple's first value.

### Types

#### `TokenPayload`

An object representing the decoded JWT payload. It contains standard claims like `sub` (the Unidy user ID), `exp` (expiration time), and `email`, as well as any custom claims configured in your Unidy instance.

#### `AuthError`

An error object returned on failed authentication operations. It includes a `code` property with a specific error identifier (e.g., `REFRESH_FAILED`) and a `requiresReauth` boolean indicating if the user needs to sign in again.

#### `UserProfile`

An object representing a user's profile. Each field in the profile is an object with a `value` property and additional metadata.

| Name | Type | Description |
|---|---|---|
| `salutation` | `object` | The user's salutation (e.g., Mr., Ms.). |
| `first_name` | `object` | The user's first name. |
| `last_name` | `object` | The user's last name. |
| `email` | `object` | The user's email address. |
| `phone_number` | `object` | The user's phone number. |
| `company_name` | `object` | The user's company name. |
| `address_line_1` | `object` | The first line of the user's address. |
| `address_line_2` | `object` | The second line of the user's address. |
| `city` | `object` | The city of the user's address. |
| `postal_code` | `object` | The postal code of the user's address. |
| `country_code` | `object` | The country code of the user's address. |
| `date_of_birth` | `object` | The user's date of birth. |
| `preferred_language` | `object` | The user's preferred language. |
| `custom_attributes` | `Record<string, object>` | A record of custom attributes. |

#### `NewsletterSubscription`

An object representing a newsletter subscription.

| Name | Type | Description |
|---|---|---|
| `id` | `number` | The unique identifier of the subscription. |
| `email` | `string` | The email address of the subscriber. |
| `newsletter_internal_name` | `string` | The internal name of the newsletter. |
| `preference_identifiers` | `string[]` | A list of preference identifiers. |
| `preference_token` | `string` | A token for managing preferences. |
| `confirmed_at` | `string \| null` | The date the subscription was confirmed. |

#### `Subscription`

An object representing a subscription.

| Name | Type | Description |
|---|---|---|
| `id` | `string` | The unique identifier of the subscription. |
| `title` | `string` | The title of the subscription. |
| `text` | `string` | The description of the subscription. |
| `payment_frequency` | `string \| null` | The payment frequency of the subscription. |
| `metadata` | `Record<string, unknown> \| null` | Additional metadata for the subscription. |
| `wallet_export` | `Record<string, unknown> \| null` | Data for exporting the subscription to a wallet. |
| `export_formats` | `string[] \| undefined` | The formats the subscription can be exported to right now (`pdf`, `pkpass`, `google_wallet`). Missing on backends that do not send it yet. |
| `state` | `string` | The state of the subscription. |
| `reference` | `string` | A reference for the subscription. |
| `payment_state` | `string \| null` | The payment state of the subscription. |
| `currency` | `string \| null` | The currency of the subscription price. |
| `button_cta_url` | `string \| null` | A URL for a call-to-action button. |
| `created_at` | `Date` | The creation date of the subscription. |
| `updated_at` | `Date` | The last update date of the subscription. |
| `starts_at` | `Date \| null` | The start date of the subscription. |
| `ends_at` | `Date \| null` | The end date of the subscription. |
| `next_payment_at` | `Date \| null` | The date of the next payment. |
| `price` | `number` | The price of the subscription. |
| `user_id` | `string` | The ID of the user who owns the subscription. |
| `subscription_category_id` | `string` | The ID of the subscription category. |

#### `Ticket`

An object representing a ticket.

| Name | Type | Description |
|---|---|---|
| `id` | `string` | The unique identifier of the ticket. |
| `title` | `string` | The title of the ticket. |
| `text` | `string \| null` | The description of the ticket. |
| `reference` | `string` | A reference for the ticket. |
| `metadata` | `Record<string, unknown> \| null` | Additional metadata for the ticket. |
| `wallet_export` | `Record<string, unknown> \| null` | Data for exporting the ticket to a wallet. |
| `export_formats` | `string[] \| undefined` | The formats the ticket can be exported to right now (`pdf`, `pkpass`, `google_wallet`). Empty while someone else holds the ticket. Missing on backends that do not send it yet. |
| `state` | `string` | The state of the ticket. |
| `payment_state` | `string \| null` | The payment state of the ticket. |
| `button_cta_url` | `string \| null` | A URL for a call-to-action button. |
| `info_banner` | `string \| null` | An informational banner for the ticket. |
| `seating` | `string \| null` | Seating information for the ticket. |
| `venue` | `string \| null` | The venue for the ticket. |
| `currency` | `string \| null` | The currency of the ticket price. |
| `starts_at` | `Date` | The start date of the ticket. |
| `ends_at` | `Date \| null` | The end date of the ticket. |
| `created_at` | `Date` | The creation date of the ticket. |
| `updated_at` | `Date` | The last update date of the ticket. |
| `price` | `number` | The price of the ticket. |
| `user_id` | `string` | The ID of the user who owns the ticket. |
| `ticket_category_id` | `string` | The ID of the ticket category. |
| `holder_id` | `string \| null \| undefined` | The ID of the user currently holding the ticket after a transfer. Differs from `user_id` while the ticket is transferred away. While transferred, `wallet_export` and `metadata` are `null` and `exportable_to_wallet` is `false`. |

## Styling

The components are designed to be styled with utility-first CSS frameworks like Tailwind CSS. You can pass classes directly to the components using the `class-name` attribute.

For more advanced customization, you can target internal elements using CSS Shadow Parts (`::part`).

**Example using `class-name`:**

```html
<u-email-field
  placeholder="Enter your email"
  class-name="px-4 py-2 border border-gray-300 rounded-lg w-full">
</u-email-field>
```

**Example using `::part`:**

```css
u-field::part(input_field) {
  border-color: #0055fe;
  background: #f0f8ff;
}
```

### Available CSS Shadow Parts

| Component                   | Part                              | Description                                                            |
|-----------------------------|-----------------------------------|------------------------------------------------------------------------|
| `<u-field>`                 | `field-container`                 | The main container for the field.                                      |
|                             | `field-container--<field-name>`   | A field-specific container. e.g. `field-container--email`              |
|                             | `field_label`                     | The label for the field.                                               |
|                             | `field_label--<field-name>`       | A field-specific label. e.g. `field_label--email`                      |
|                             | `field-error-message`             | The error message for the field.                                       |
|                             | `input_field`                     | The `<input>` element.                                                 |
|                             | `multi-select-group_field`        | The fieldset for a multi-select group.                                 |
|                             | `multi-select-item_checkbox`      | A checkbox in a multi-select group.                                    |
|                             | `multi-select-item_label`         | The label for a checkbox.                                              |
|                             | `multi-select-readonly-container` | The container for readonly multi-select fields.                        |
|                             | `multi-select-readonly-field`     | An individual readonly multi-select field.                             |
|                             | `radio-group_field`               | The fieldset for a radio group.                                        |
|                             | `radio-group-item_label`          | The label for a radio button.                                          |
|                             | `radio-group-item_radio`          | A radio button in a radio group.                                       |
|                             | `radio_checked`                   | A checked radio button.                                                |
|                             | `readonly-indicator`              | The text displayed for readonly fields.                                |
|                             | `required-indicator`              | The asterisk for required fields.                                      |
|                             | `select_field`                    | The `<select>` element.                                                |
|                             | `select_field--<field-name>`      | A field-specific `<select>` element. e.g. `select_field--country_code` |
|                             | `textarea_field`                  | The `<textarea>` element.                                              |
| `<u-magic-code-field>`      | `digit-input`                     | An individual digit input field.                                       |
| `<u-submit-button>`         | `auth-submit-button`              | The submit button when used in auth context (part attribute).          |
|                             | `profile-submit-button`           | The submit button when used in profile context (part attribute).       |
|                             | `newsletter-submit-button`        | The submit button when used in newsletter context (part attribute).    |
| `<u-social-login-button>`   | `social-login-button`             | The button element itself.                                             |
|                             | `social-login-button-content`     | The container for the button's content.                                |
|                             | `social-login-button-text`        | The text within the button.                                            |
| `<u-spinner>`               | `spinner`                         | The inner rotating `<div>` element of the spinner.                     |
| `<u-missing-fields-submit-button>` | `button`                   | The submit button element.                                             |
| `<u-newsletter-logout-button>` | `button`                       | The logout button element.                                             |

## Internationalization (i18n)

The SDK uses `i18next` for internationalization. You can provide your own translations for any text in the SDK by using the `custom-translations` attribute on the `<u-config>` component.

The value of this attribute can be a JSON string or a JavaScript object. The keys of the object should be language codes (e.g., "en", "de", "fr", "it", "nl_be", "ro"), and the values should be nested objects representing the translation keys.

**Example:**

```html
<u-config
  base-url="http://localhost:3000"
  api-key="public-newsletter-api-key"
  custom-translations='{
    "de": {
      "fields": {
        "custom_attributes.favorite_nut": {
          "label": "Lieblingsnuss",
          "options": {
            "peanut": "Erdnuss",
            "hazelnut": "Haselnuss",
            "walnut": "Walnuss"
          }
        }
      }
    },
    "en": {
      "fields": {
        "custom_attributes.favorite_nut": {
          "label": "Favorite Nut",
          "options": {
            "peanut": "Peanut",
            "hazelnut": "Hazelnut",
            "walnut": "Walnut"
          }
        }
      }
    }
  }'
></u-config>
```

## Advanced Usage: `<u-raw-field>`

While the `<u-field>` component is recommended for most use cases, the `<u-raw-field>` component is available for situations that require complete control over the form field's layout and styling. It renders a bare, unstyled input element (`<input>`, `<select>`, etc.) without a label or any surrounding structure.

This component is best used when you need to integrate with a design system or achieve a custom layout that `<u-field>` cannot accommodate.

**Attributes:**

-   `field` (required): The name of the user attribute.
-   `type` (required): The input type (`text`, `email`, `tel`, `password`, `number`, `date`, `radio`, `textarea`, `select`, `checkbox`, `consent_checkbox`). `checkbox` is a multi-select group; `consent_checkbox` is a single checkbox that stores `true` when checked and `null` when unchecked.
-   `label`: For `consent_checkbox`, the text rendered next to the checkbox (wrapping it in a `<label>`). Without it, label the checkbox yourself, e.g. with `<label for="custom_attributes.terms_accepted">`.
-   `hide-label`: For `consent_checkbox`, hides `label` and uses it as the checkbox's accessible name (`aria-label`) instead.
-   `required`: If set to `true`, the field will be marked as required.
-   `readonly-placeholder`: The text to display for a readonly field that has no value.
-   `country-code-display-option`: How to display country codes in a select field. Can be `icon` or `label`. Defaults to `label`.
-   `invalid-phone-message`: The error message to display for an invalid phone number.
-   `class-name`: A string of classes to pass to the input field.
-   `value`: The value of the input.
-   `checked`: If set to `true`, the radio or checkbox will be checked.
-   `disabled`: If set to `true`, the input will be disabled.
-   `tooltip`: The tooltip text to display on hover.
-   `placeholder`: The placeholder text for the input field.
-   `options`: An array of options for a select field. Can be a JSON string or an array of objects with `value` and `label` properties.
-   `empty-option`: If set to `true`, an empty option will be added to select fields.
-   `attr-name`: The name of the attribute.
-   `radio-options`: An array of options for a radio group.
-   `multi-select-options`: An array of options for a multi-select group.
-   `specificPartKey`: A key used for styling specific parts of the component.
-   `pattern`: A custom regular expression (string) used to validate the field value.
-   `patternErrorMessage`: A custom message shown when the `pattern` validation fails.
-   `validationFunc`: A custom validation function that you can assign directly to the element instance. This allows you to implement field-specific validation logic (e.g. age checks, cross-field logic, external rules, etc.).

**Example:**

```html
<label for="phone_number" class="my-custom-label-class">
  Phone Number
</label>
<u-raw-field
  field="phone_number"
  type="tel"
  placeholder="Enter your phone number"
  class-name="my-custom-input-class">
</u-raw-field>
```

```html
<div class="mb-4">
  <label for="salutation" class="block text-sm font-bold mb-1">Salutation</label>
  <u-raw-field
    field="salutation"
    type="select"
    class-name="block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm bg-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
    empty-option="false"
    options='[
      { "value": "mr",  "label": "Mr" },
      { "value": "mrs", "label": "Mrs" },
      { "value": "mx",  "label": "Divers" }
    ]'
  ></u-raw-field>
</div>
```

## Troubleshooting & FAQ

### Configuration Issues

#### "baseUrl and apiKey are required"

The `<u-config>` component requires both `base-url` and `api-key` attributes. Ensure they are set correctly:

```html
<u-config
  base-url="https://your-tenant.unidy.io"
  api-key="your-api-key-here"
  locale="en"
></u-config>
```

#### "Only one `<u-config>` element is allowed per page"

The SDK only supports a single `<u-config>` element. If you're using a SPA framework, ensure the config component isn't duplicated across route changes. Place it once at the root level of your application.

#### CORS errors when connecting to the Unidy backend

Ensure your domain is whitelisted in your Unidy SDK client configuration. Contact your Unidy administrator to add your domain to the allowed origins list.

---

### Authentication Problems

#### Auth state shows "not authenticated" on page load despite being signed in

This is a page-load timing race. `<u-config check-signed-in="true">` restores the session via a network call that completes asynchronously. Any code that reads auth state before that call resolves will see `false`.

**Use the reactive pattern** — it works regardless of timing:

```js
import { authState, onAuthChange } from '@unidy.io/sdk';

function render(isAuthenticated) { /* update your UI */ }

render(authState.authenticated);       // current value (may be false until restore settles)
onAuthChange("authenticated", render); // fires when restore settles, on sign-in, on sign-out
```

**For a one-shot read after restore**, await `auth.ready`:

```js
const auth = await Auth.getInstance();
await auth.ready;
render(authState.authenticated); // reliable
```

Avoid `setTimeout(…, 500)` workarounds — they lose on slow networks and are unreliable.

#### Session not persisting after page reload

Add `check-signed-in="true"` to your `<u-config>` to automatically restore authentication state:

```html
<u-config
  base-url="https://your-tenant.unidy.io"
  api-key="your-api-key"
  check-signed-in="true"
></u-config>
```

#### Social login redirects to wrong page

Specify the `redirect-uri` attribute on your social login button:

```html
<u-social-login-button
  provider="google"
  redirect-uri="https://your-site.com/auth/callback"
></u-social-login-button>
```

#### Magic code not arriving

- Check your spam folder
- The magic code has a cooldown period (typically 60 seconds) between requests
- Verify the email address is correct in `authState.email`

#### Token refresh failures

Token refresh happens automatically. If you're seeing unauthorized errors:
- Check that your API key is valid
- Ensure the user's session hasn't been revoked server-side
- Use `Auth.getInstance().logout()` and have the user sign in again

---

### Component Visibility Issues

#### Components not rendering

Most SDK components require a parent context. Ensure components are nested correctly:

```html
<!-- Auth components need u-signin-root -->
<u-signin-root>
  <u-signin-step name="email">
    <u-email-field></u-email-field>
    <u-submit-button></u-submit-button>
  </u-signin-step>
</u-signin-root>

<!-- Profile components need u-profile -->
<u-profile>
  <u-field field="first_name"></u-field>
  <u-submit-button></u-submit-button>
</u-profile>

<!-- Newsletter components need u-newsletter-root -->
<u-newsletter-root>
  <u-email-field></u-email-field>
  <u-newsletter-checkbox internal-name="weekly-digest"></u-newsletter-checkbox>
</u-newsletter-root>
```

#### `<u-signin-step>` not showing the expected step

Steps are shown based on `authState.step`. Check the current step value:

```javascript
import { authState } from '@unidy.io/sdk';
console.log('Current step:', authState.step);
// Possible values: 'email', 'verification', 'magic-code', 'reset-password', 'registration', 'missing-fields', 'single-login'
```

#### `<u-signed-in>` content not showing/hiding correctly

- Content shows when authenticated: `<u-signed-in>...</u-signed-in>`
- Content shows when NOT authenticated: `<u-signed-in not>...</u-signed-in>`

```html
<u-signed-in>
  <p>Welcome back!</p>
  <u-logout-button>Sign Out</u-logout-button>
</u-signed-in>

<u-signed-in not>
  <p>Please sign in to continue.</p>
</u-signed-in>
```

---

### Profile & Form Issues

#### Profile fields not loading

Profile data only loads when the user is authenticated:

```html
<u-signed-in>
  <u-profile>
    <u-field field="first_name"></u-field>
  </u-profile>
</u-signed-in>
```

#### Custom attributes not displaying

Use the `custom_attributes.` prefix for custom fields:

```html
<u-field field="custom_attributes.favorite_color"></u-field>
<u-field field="custom_attributes.membership_level"></u-field>
```

#### Form validation errors not displaying

Add `<u-error-message>` components for each field:

```html
<u-field field="email"></u-field>
<u-error-message for="email"></u-error-message>

<u-field field="phone_number"></u-field>
<u-error-message for="phone_number"></u-error-message>
```

---

### Newsletter Subscription Issues

#### "consent_required" error

When using `<u-newsletter-consent-checkbox>`, users must check it before subscribing:

```html
<u-newsletter-root>
  <u-email-field></u-email-field>
  <u-newsletter-checkbox internal-name="weekly-digest"></u-newsletter-checkbox>

  <label>
    <u-newsletter-consent-checkbox></u-newsletter-consent-checkbox>
    I agree to receive newsletters
  </label>

  <u-submit-button></u-submit-button>
</u-newsletter-root>
```

#### Newsletter checkbox disabled after subscription

This is expected behavior. Once subscribed, the checkbox is disabled to prevent accidental unsubscription. Users can manage preferences through the preference center (accessed via the link in newsletter emails).

#### Preference token handling

When users access the preference center via email link, the SDK automatically extracts `preference_token` and `email` from the URL and populates the newsletter state.

---

### Ticketable (Tickets & Subscriptions) Issues

#### Template not rendering any items

Ensure you have a `<template>` element inside `<u-ticketable-list>`:

```html
<u-ticketable-list ticketable-type="ticket">
  <template>
    <div class="ticket-card">
      <ticketable-value name="reference"></ticketable-value>
      <ticketable-value name="state"></ticketable-value>
    </div>
  </template>
</u-ticketable-list>
```

#### `<ticketable-value>` showing empty or wrong data

Check the path syntax:
- Simple fields: `name="reference"`, `name="state"`, `name="price"`
- Nested fields: `name="metadata.custom_field"`
- Array access: `name="wallet_export.[0].address"`

```html
<ticketable-value name="starts_at" date-format="dd MMM yyyy"></ticketable-value>
<ticketable-value name="price"></ticketable-value>
<ticketable-value name="metadata.seat_number" default="N/A"></ticketable-value>
```

#### Export button always disabled

An export button is disabled when its `format` is not in the ticket's or subscription's `export_formats`. The list comes from your Unidy backend configuration: it is empty when `exportable_to_wallet` is `false`, `pkpass` needs an Apple Wallet plugin and `google_wallet` needs an enabled Google Wallet plugin. Backends that do not send `export_formats` yet disable every export button when `exportable_to_wallet` is `false`.

---

### Styling Issues

#### Tailwind CSS classes not working

The SDK's utility classes (prefixed with `u:`) require the SDK's CSS file. For custom Tailwind classes, ensure Tailwind is configured in your project:

```html
<!-- SDK styles (required) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@unidy.io/sdk@latest/dist/sdk/sdk.css">

<!-- Your Tailwind styles (optional, for custom styling) -->
<link rel="stylesheet" href="/your-tailwind-output.css">
```

#### Cannot style shadow DOM components

Some components like `<u-field>` use Shadow DOM. Use CSS `::part()` selectors:

```css
u-field::part(input_field) {
  border: 1px solid #ccc;
  padding: 8px;
}

u-field::part(field_label) {
  font-weight: bold;
}

u-field::part(field-error-message) {
  color: red;
}
```

#### `class-name` vs `class` attribute

SDK components use `class-name` (not `class`) to pass CSS classes:

```html
<!-- Correct -->
<u-submit-button class-name="bg-blue-500 text-white px-4 py-2">Submit</u-submit-button>

<!-- Won't work as expected -->
<u-submit-button class="bg-blue-500 text-white px-4 py-2">Submit</u-submit-button>
```

---

### Common Error Codes

| Error Code | Description | Resolution |
|------------|-------------|------------|
| `connection_failed` | Cannot reach the Unidy backend | Check network connection and `base-url` configuration |
| `unauthorized` | Invalid or expired authentication | User needs to sign in again |
| `account_not_found` | Email not registered | Direct user to registration flow |
| `invalid_password` | Wrong password | User should retry or reset password |
| `password_not_set` | User has no password configured | Use magic code or social login instead |
| `magic_code_expired` | Magic code timed out | Request a new magic code |
| `magic_code_not_valid` | Wrong magic code entered | User should check code and retry |
| `magic_code_used` | Magic code already used | Request a new magic code |
| `magic_code_recently_created` | Magic code requested too soon | Wait for cooldown period (typically 60 seconds) |
| `reset_password_already_sent` | Password reset email already sent | Check email or wait before requesting again |
| `account_locked` | Account has been locked | Contact administrator |
| `sign_in_expired` | Sign-in session timed out | Start the sign-in flow again |
| `sign_in_not_found` | Sign-in session not found | Start the sign-in flow again |
| `consent_required` | Newsletter consent not given | User must check consent checkbox |
| `email_required` | Email field is empty | User must enter email address |
| `schema_validation_error` | Invalid data format | Check field values match expected types |
| `invalid_preference_token` | Newsletter preference token invalid | User should request a new preference link |

## Token Management & Session Handling

The SDK handles authentication tokens automatically, but understanding the underlying mechanism helps with debugging and advanced use cases.

### Token Storage

The SDK uses browser storage to persist authentication state:

| Data | Storage | Reason |
|------|---------|--------|
| Access Token (JWT) | `sessionStorage` | Short-lived, cleared when browser tab closes |
| Refresh Token | `localStorage` | Long-lived, persists across sessions |
| Sign-in ID (`sid`) | `localStorage` | Identifies the current sign-in session |
| Email | `localStorage` | Pre-fills email field on return visits |

**Storage Keys:**

- `unidy_token` - Access token
- `unidy_refresh_token` - Refresh token
- `unidy_signin_id` - Sign-in session ID
- `unidy_email` - Last used email address

### Automatic Token Refresh

The SDK automatically refreshes expired tokens when you call `auth.getToken()` or `auth.isAuthenticated()`:

1. When a token is requested, the SDK checks if it's valid and not expiring within 10 seconds
2. If the token is expired or about to expire, the SDK uses the refresh token to obtain a new access token
3. If refresh fails (e.g., refresh token expired), the user must sign in again

```javascript
import { Auth } from '@unidy.io/sdk';

const auth = await Auth.getInstance();

// This automatically refreshes the token if needed
const token = await auth.getToken();

if (typeof token === 'string') {
  // Token is valid, use it for API calls
  fetch('/api/endpoint', {
    headers: { Authorization: `Bearer ${token}` }
  });
} else {
  // Token refresh failed, user needs to re-authenticate
  console.error('Auth error:', token.code);
  if (token.requiresReauth) {
    // Redirect to login or show sign-in UI
  }
}
```

### Session Recovery with `check-signed-in`

When `check-signed-in="true"` is set on `<u-config>`, the SDK attempts to restore the user's session on page load:

1. The SDK calls the backend to check if the user has an active session (e.g., from SSO)
2. If a valid session exists, the SDK receives new tokens and sets `authState.authenticated = true`
3. If no session exists, the SDK silently continues (no error shown)

This is useful for:
- Single Sign-On (SSO) scenarios where the user logged in on another application
- Restoring sessions after the access token expired but the backend session is still valid

## Newsletter Preference Token Flow

Newsletter preference management uses a special token-based authentication flow that allows users to manage their subscriptions without signing in.

### How It Works

1. **User subscribes to a newsletter** - After subscribing, the user receives confirmation emails containing a preference management link
2. **Preference link format** - Links contain `preference_token` and `email` as URL parameters:
   ```
   https://your-site.com/preferences?preference_token=abc123&email=user@example.com
   ```
3. **SDK auto-detection** - When `<u-newsletter-root>` initializes, it automatically extracts these parameters from the URL and populates the newsletter state
4. **Authenticated session** - With a valid preference token, users can manage their subscriptions without signing in

### Building a Preference Center

```html
<u-newsletter-root>
  <!-- Shows logout button only for preference token users (not authenticated users) -->
  <u-newsletter-logout-button class-name="float-right">×</u-newsletter-logout-button>

  <h2>Manage Your Subscriptions</h2>

  <!-- Email is pre-filled from the URL parameter -->
  <u-email-field disabled></u-email-field>

  <!-- Toggle buttons for each newsletter -->
  <div class="newsletter-option">
    <span>Weekly Digest</span>
    <u-newsletter-toggle-subscription-button
      internal-name="weekly-digest"
      subscribe-class-name="btn-subscribe"
      unsubscribe-class-name="btn-unsubscribe">
    </u-newsletter-toggle-subscription-button>
  </div>

  <!-- Preference checkboxes for granular control -->
  <u-conditional-render when="newsletter.subscribed" is="weekly-digest">
    <div class="preferences">
      <label>
        <u-newsletter-preference-checkbox
          internal-name="weekly-digest"
          preference-identifier="tech-news">
        </u-newsletter-preference-checkbox>
        Include tech news
      </label>
      <label>
        <u-newsletter-preference-checkbox
          internal-name="weekly-digest"
          preference-identifier="product-updates">
        </u-newsletter-preference-checkbox>
        Include product updates
      </label>
    </div>
  </u-conditional-render>

  <!-- Resend confirmation for unconfirmed subscriptions -->
  <u-conditional-render when="newsletter.subscribed" is="weekly-digest" not>
    <u-newsletter-resend-doi-button internal-name="weekly-digest">
      Resend confirmation email
    </u-newsletter-resend-doi-button>
  </u-conditional-render>
</u-newsletter-root>
```

### Double Opt-In (DOI) Flow

When double opt-in is enabled for a newsletter:

1. User subscribes → `confirmed_at` is `null`
2. User receives confirmation email with a link
3. User clicks link → `confirmed_at` is set
4. Only confirmed subscriptions receive newsletter emails

Use `<u-newsletter-resend-doi-button>` to allow users to request a new confirmation email.

## Complete State Management Reference

The SDK provides reactive state stores that you can use to build custom UIs or integrate with your application's state management.

### Auth State (`authState`)

```javascript
import { authState, authStore, onAuthChange, missingFieldNames } from '@unidy.io/sdk';
```

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `authenticated` | `boolean` | Whether the user is currently authenticated |
| `email` | `string` | The email address entered or used for sign-in |
| `password` | `string` | The password entered (cleared after use) |
| `step` | `AuthStep` | Current step in the auth flow (see below) |
| `sid` | `string \| null` | Current sign-in session ID |
| `loading` | `boolean` | Whether an auth operation is in progress |
| `errors` | `Record<string, string \| null>` | Field-specific errors (`email`, `password`, `magicCode`, `resetPassword`, `passkey`) |
| `globalErrors` | `Record<string, string \| null>` | Global errors (e.g., `auth`) |
| `token` | `string \| null` | Current JWT access token |
| `refreshToken` | `string \| null` | Current refresh token |
| `magicCodeStep` | `null \| 'requested' \| 'sent'` | Magic code request state |
| `resetPassword` | `object` | Reset password flow state |
| `availableLoginOptions` | `LoginOptions \| null` | Available login methods for the current user |
| `missingRequiredFields` | `object \| undefined` | Fields required to complete registration |
| `backendSignedIn` | `boolean` | Whether user was signed in via backend SSO |

**`LoginOptions` Structure:**

```typescript
interface LoginOptions {
  magic_link: boolean;    // Magic code login available
  password: boolean;      // Password login available
  social_logins: string[]; // Available social providers
  passkey: boolean;       // Passkey login available
}
```

**Helper Functions:**

```javascript
// Get names of missing required fields (useful for custom missing-fields UI)
const fields = missingFieldNames();
// Returns: ['first_name', 'last_name', 'custom_attributes.company']
```

### Profile State (`profileState`)

```javascript
import { profileState, profileStore, onProfileChange } from '@unidy.io/sdk';
```

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `loading` | `boolean` | Whether profile is being fetched/updated |
| `data` | `ProfileRaw` | Current profile data |
| `configuration` | `ProfileRaw` | Field configuration (types, options, etc.) |
| `errors` | `Record<string, string \| null>` | Field validation errors |
| `phoneValid` | `boolean` | Whether phone number passes validation |

### Newsletter State (`newsletterStore`)

```javascript
import { newsletterStore } from '@unidy.io/sdk';

// Access state
const state = newsletterStore.state;
```

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `email` | `string` | Email address for subscription |
| `preferenceToken` | `string` | Token for preference management |
| `checkedNewsletters` | `Record<string, string[]>` | Currently checked newsletters and their preferences |
| `existingSubscriptions` | `ExistingSubscription[]` | User's current subscriptions |
| `fetchingSubscriptions` | `boolean` | Whether subscriptions are being loaded |
| `consentGiven` | `boolean` | Whether GDPR consent checkbox is checked |
| `consentRequired` | `boolean` | Whether consent is required for this form |
| `errors` | `Record<string, string>` | Newsletter-specific errors |
| `isAuthenticated` | `boolean` | Whether user is authenticated or has preference token |

### Subscribing to State Changes

All stores support the `onChange` pattern:

```javascript
import { onAuthChange, onProfileChange } from '@unidy.io/sdk';

// Subscribe to auth state changes
const unsubscribeAuth = onAuthChange('authenticated', (isAuthenticated) => {
  console.log('Auth changed:', isAuthenticated);
});

// Subscribe to profile data changes
const unsubscribeProfile = onProfileChange('data', (profileData) => {
  console.log('Profile updated:', profileData);
});

// Clean up when done
unsubscribeAuth();
unsubscribeProfile();
```

## Utility Functions

### `waitForConfig()`

Waits for the `<u-config>` component to be initialized. Useful when you need to ensure the SDK is ready before making API calls.

```javascript
import { waitForConfig, getUnidyClient } from '@unidy.io/sdk';

async function initializeApp() {
  // Wait for <u-config> to be ready
  await waitForConfig();

  // Now safe to use the client
  const client = getUnidyClient();
  const [error, profile] = await client.profile.get();
}
```

### `createPaginationStore()`

Creates an external pagination store for advanced ticketable list scenarios.

```javascript
import { createPaginationStore } from '@unidy.io/sdk';

const paginationStore = createPaginationStore();

// Use with <u-ticketable-list>
document.querySelector('u-ticketable-list').paginationStore = paginationStore;

// Programmatically control pagination
paginationStore.state.page = 2;
paginationStore.state.limit = 20;
```

## Authentication Step Transitions

The `authState.step` property indicates the current stage in the authentication flow. Understanding what triggers each step helps with building custom UIs.

### Step Flow Diagram

```
┌─────────┐
│  email  │ ← Initial step, user enters email
└────┬────┘
     │ Submit email
     ▼
┌─────────────┐
│ verification│ ← User chooses login method (password/magic code)
└──────┬──────┘
       │
       ├──── Password ────► [authenticated]
       │
       ├──── Magic Code ──► ┌────────────┐
       │                    │ magic-code │ ← User enters code
       │                    └─────┬──────┘
       │                          │
       │                          ▼
       │                    [authenticated]
       │
       └──── Reset Password ► ┌────────────────┐
                              │ reset-password │ ← User sets new password
                              └───────┬────────┘
                                      │
                                      ▼
                                ┌─────────┐
                                │  email  │ ← Back to start
                                └─────────┘

Special Steps:
┌────────────────┐
│ missing-fields │ ← Required fields not filled (social login)
└───────┬────────┘
        │ Submit fields
        ▼
  [authenticated]

┌──────────────┐
│ single-login │ ← Only one login method available (typically magic code only)
└──────────────┘

┌──────────────┐
│ registration │ ← Email not found, user needs to register
└──────────────┘
```

### Step Triggers

| Step | Triggered When |
|------|----------------|
| `email` | Initial state, or after password reset completion |
| `verification` | Email submitted and account found |
| `magic-code` | User requests magic code or `sendMagicCode` enabled |
| `reset-password` | User clicks reset password, or visits reset link |
| `missing-fields` | Social login successful but required fields missing |
| `single-login` | Account has only one login method (auto-detected) |
| `registration` | Email not found (`account_not_found` error) |

### Programmatic Step Control

```javascript
import { authStore, authState } from '@unidy.io/sdk';

// Check current step
console.log('Current step:', authState.step);

// Manually set step (use with caution)
authStore.setStep('email');
```

## Registration Step Transitions

The registration flow is managed by `<u-registration-root>`, which orchestrates a sequence of `<u-registration-step>` children. The `steps` attribute defines the order; each step name must match a child step's `name` attribute.

### Step Flow Diagram

```
┌───────┐
│ email │ ← User enters email, flow is created on the server
└───┬───┘
    │ Submit
    ▼
┌──────────────┐
│ verification │ ← 4-digit code sent to email (skipped if already verified)
└──────┬───────┘
       │ Code verified
       ▼
┌─────────┐
│ profile │ ← Collect first name, last name, custom attributes
└────┬────┘
     │ Submit
     ▼
┌──────────┐
│ password │ ← Create password (skipped for social/passwordless)
└────┬─────┘
     │ Submit
     ▼
┌─────────┐
│ passkey │ ← Optional WebAuthn passkey registration (user can skip)
└────┬────┘
     │ Continue / Skip
     ▼
┌─────────────┐
│ newsletters │ ← Newsletter preferences (last step triggers finalization)
└─────────────┘
```

### Step Skip Logic

| Step | Automatically Skipped When |
|------|---------------------------|
| `verification` | `requires-email-verification` is set and email is already verified (e.g. social login) |
| `password` | `requires-password` is set and the user registered via social login or passwordless flow |

Steps without skip attributes are never automatically skipped. The passkey step is typically not skipped — the user can choose to continue without registering a passkey.

### Customizing Steps

The step list is fully customizable. You can omit steps, reorder them, or add custom steps:

-   **Minimal flow** (email + password only): `steps='["email","password"]'`
-   **No passkey**: `steps='["email","verification","profile","password","newsletters"]'`
-   **Custom step**: Add your own `<u-registration-step name="terms">` with custom content

### Profile & Password Steps with `<u-raw-field>`

The profile and password steps use `<u-raw-field>` to collect data. Within a `<u-registration-root>`, `<u-raw-field>` automatically detects the registration context and reads/writes from the registration store.

**Profile step — collecting user data:**

The `field` attribute maps to the registration profile data field name. Standard fields (`first_name`, `last_name`, etc.) and custom attributes (`custom_attributes.favorite_color`) are both supported:

```html
<u-registration-step name="profile">
  <u-raw-field field="first_name" type="text" required placeholder="First Name"
    class-name="..."></u-raw-field>
  <u-error-message for="first_name" class-name="..."></u-error-message>

  <u-raw-field field="last_name" type="text" placeholder="Last Name"
    class-name="..."></u-raw-field>

  <!-- Custom attribute with a select dropdown -->
  <u-raw-field field="custom_attributes.favorite_color" type="select"
    options='[{"value":"red","label":"Red"},{"value":"blue","label":"Blue"}]'
    class-name="..."></u-raw-field>

  <!-- Consent checkbox custom attribute: sends true when checked, null when unchecked -->
  <u-raw-field field="custom_attributes.terms_accepted" type="consent_checkbox" required
    label="I have read and accepted the Terms and Conditions"
    aria-described-by="terms-accepted-error" class-name="..."></u-raw-field>
  <u-error-message id="terms-accepted-error" for="custom_attributes.terms_accepted" class-name="..."></u-error-message>
</u-registration-step>
```

For a `consent_checkbox`, `aria-described-by` links the checkbox to the `<u-error-message>` with the matching `id`, so screen readers announce the error. The server treats an unchecked (`null`) required consent as missing.

**Password step:**

Use `requires-password` on the step to automatically skip it for social login or passwordless flows. The `pattern` attribute provides client-side validation before the server-side password policy check:

```html
<u-registration-step name="password" requires-password>
  <u-raw-field field="password" type="password" required
    pattern="^.{8,}$" pattern-error-message="Password must be at least 8 characters"
    class-name="..."></u-raw-field>
  <u-error-message for="password" class-name="..."></u-error-message>

  <!-- Optional: password confirmation (purely client-side validation) -->
  <u-raw-field field="password_confirmation" type="password" required
    placeholder="Confirm your password" class-name="..."></u-raw-field>
  <u-error-message for="password_confirmation" class-name="..."></u-error-message>
</u-registration-step>
```

The `password_confirmation` field is optional. If included, it validates that both passwords match before allowing the step to advance. The confirmation value is never sent to the server.

### Resume Flow

When a user abandons a registration and later returns (or opens a different browser), the flow can be resumed:

1. The user enters the same email → server returns `registration_flow_already_exists`
2. `<u-registration-resume>` appears, offering to send a resume link via email
3. The email contains a link with `?registration_rid=<rid>` pointing to the registration page
4. `<u-registration-root>` detects the parameter, fetches the flow, restores collected data, and skips past completed steps

### Events

| Event | Fired When | `event.detail` |
|-------|------------|----------------|
| `registrationComplete` | Flow finalized, user account created | Full `RegistrationFlowResponse` (includes `auth.id_token`) |
| `stepChange` | Active step changes | `{ stepName, stepIndex }` |
| `errorEvent` | An error occurs during the flow | Error identifier string |

### Programmatic Control

```javascript
const root = document.querySelector('u-registration-root');

// Advance to next step (with skip logic)
await root.advanceToNextStep();

// Go back one step
await root.goToPreviousStep();

// Check if registration is complete
const done = await root.isComplete();
```

For a complete working example, see the [Quick Start: Registration Flow](./quick-start-examples.md#quick-start-registration-flow).

## Browser Compatibility

The SDK is built with modern web standards and supports the following browsers:

| Browser | Minimum Version | Notes |
|---------|-----------------|-------|
| Chrome | 80+ | Full support |
| Firefox | 78+ | Full support |
| Safari | 14+ | Full support |
| Edge | 80+ | Full support (Chromium-based) |
| iOS Safari | 14+ | Full support |
| Android Chrome | 80+ | Full support |

### Feature Requirements

- **Web Components**: The SDK uses Custom Elements v1, supported in all modern browsers
- **ES Modules**: Required for JavaScript imports
- **`localStorage` / `sessionStorage`**: Required for token persistence
- **Fetch API**: Required for API calls

### Shadow DOM Considerations

Some SDK components use Shadow DOM for style encapsulation:
- `<u-field>` and related input components
- `<u-social-login-button>`
- `<u-spinner>`

To style Shadow DOM components, use CSS `::part()` selectors (see [Styling](#styling)).

### Known Limitations

- **Internet Explorer**: Not supported
- **Legacy Edge (EdgeHTML)**: Not supported
- **Private/Incognito Mode**: Some browsers restrict `localStorage` in private mode, which may affect session persistence

## Accessibility (a11y)

The SDK components are built with accessibility in mind, following WAI-ARIA guidelines.

### Built-in Accessibility Features

- **Form Labels**: `<u-field>` automatically generates accessible labels
- **Error Announcements**: Validation errors are associated with their inputs via `aria-describedby`
- **Loading States**: Buttons indicate loading state to assistive technologies
- **Focus Management**: Focus is managed appropriately during step transitions

### Recommended ARIA Attributes

For custom implementations, use these attributes:

```html
<!-- Password field with description -->
<u-password-field
  aria-label="Enter your password"
  aria-describedby="password-requirements">
</u-password-field>
<p id="password-requirements">Password must be at least 8 characters</p>

<!-- Magic code field -->
<u-magic-code-field
  aria-label="Enter the 6-digit code sent to your email">
</u-magic-code-field>

<!-- Submit button with loading state -->
<u-submit-button aria-busy="true">
  Signing in...
</u-submit-button>
```

### Keyboard Navigation

All interactive components support keyboard navigation:
- **Tab**: Move between form fields
- **Enter**: Submit forms, activate buttons
- **Space**: Toggle checkboxes, activate buttons
- **Escape**: Close modals (if applicable)

### Screen Reader Tips

- Use `<u-error-message>` components to ensure errors are announced
- Provide descriptive labels for social login buttons
- Use `aria-live` regions for dynamic content updates

```html
<div aria-live="polite" aria-atomic="true">
  <u-flash-message></u-flash-message>
</div>
```

## Security Best Practices

### API Key Usage

The SDK API key is designed to be used in client-side code. It identifies your application but does not grant administrative access.

**What the API key allows:**

- Creating sign-in sessions
- Authenticating users
- Accessing user's own profile and subscriptions

**What the API key does NOT allow:**

- Accessing other users' data
- Administrative operations
- Modifying backend configuration

### Token Security

**Access Tokens:**

- Stored in `sessionStorage` (cleared when tab closes)
- Short-lived (typically 15 minutes)
- Contains user claims (ID, email, custom claims)

**Refresh Tokens:**

- Stored in `localStorage` (persists across sessions)
- Long-lived but can be revoked server-side
- Used only to obtain new access tokens

### Recommendations

1. **Use HTTPS**: Always serve your application over HTTPS to protect tokens in transit
2. **Domain Whitelisting**: Ensure only your domains are whitelisted in the Unidy SDK client configuration
3. **Content Security Policy**: Consider adding CSP headers to prevent XSS attacks:
   ```
   Content-Security-Policy: script-src 'self' https://cdn.jsdelivr.net;
   ```
4. **Avoid Logging Tokens**: Never log access or refresh tokens to the console in production
5. **Handle Token Errors**: Always check for `requiresReauth` on auth errors and redirect users to sign in again
6. **Secure Custom Attributes**: Be mindful of what data you store in custom profile attributes

### CORS Configuration

The SDK makes requests to your Unidy backend. Ensure your domain is configured in the SDK client's allowed origins. Contact your Unidy administrator if you encounter CORS errors.

### Session Invalidation

To fully log out a user (including backend session):

```javascript
import { Auth } from '@unidy.io/sdk';

const auth = await Auth.getInstance();
await auth.logout(); // Clears local tokens and invalidates backend session
```
