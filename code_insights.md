# Code Insights

Reference document for investigations and debugging. Update after each investigation session.

## Stack

- Bun-based monorepo with two packages: `@unidy.io/sdk` (core) and `@unidy.io/sdk-react` (React wrapper)
- **Core SDK**: Stencil web components + TypeScript API client
- **React package**: Hooks-based abstraction over standalone client
- Published to npm; independent release cycles

## Packages

### `@unidy.io/sdk`

Web components (Stencil) + API clients:

| Component group  | Components                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| Auth             | `<u-signin-root>`, `<u-signin-step>`, `<u-email-field>`, `<u-password-field>`, `<u-social-login-button>` |
| Profile          | `<u-profile>`, `<u-field>`, `<u-full-profile>`, `<u-logout-button>`                                      |
| Newsletter       | `<u-newsletter-root>`, `<u-newsletter-checkbox>`, `<u-newsletter-preference-checkbox>`                   |
| Registration     | `<u-registration-root>`, `<u-registration-step>`                                                         |
| Ticketable       | `<u-ticketable-list>`, `<u-ticketable-export>`                                                           |
| Ticket transfers | `<u-ticket-transfer-list>`, `<u-ticket-transfer-form>`, `<u-ticket-transfer-action>`                     |
| Utilities        | `<u-config>`, `<u-signed-in>`, `<u-flash-message>`, `<u-conditional-render>`                             |

API classes: `Auth` (token management, passkey, magic-code), `UnidyClient` singleton (profile, newsletters, tickets, ticketTransfers, subscriptions), standalone client (Node.js/serverless compatible).

New services must be registered in THREE places: `UnidyClient` (api/index.ts), `StandaloneUnidyClient` (api/standalone.ts, plus its `export`/`export type *` lines), and `ReactUnidyClient` (sdk-react/src/client.ts re-instantiates every service with its token-refreshing deps).

### `@unidy.io/sdk-react`

React hooks: `useLogin`, `useSession`, `useProfile`, `useNewsletterSubscribe`, `useTicketables`, etc.

## Key Directories

```
packages/sdk/src/auth/         → Sign-in flow components, Auth class, passkey/magic-code logic
packages/sdk/src/api/          → Base client, standalone client, service definitions
packages/sdk/src/profile/      → Profile/field components
packages/sdk/src/newsletter/   → Newsletter subscription/preference components
packages/sdk/src/ticketable/   → Tickets & subscriptions display
packages/sdk/src/registration/ → Multi-step registration flow
packages/sdk-react/src/        → React hooks, provider, type bridges
packages/sdk/e2e/              → Playwright tests; demo pages in www/
```

## Connection to Main Rails App

- Communicates with a Unidy backend instance via REST API + OAuth
- Configured via `base-url` + `api-key` in `<u-config>`
- Token storage: access token (sessionStorage), refresh token (localStorage)
- Automatic token refresh on `getToken()` with 10-second expiry buffer

## Observability

- **Sentry** initialized in `packages/sdk/src/globalScript.ts` (production only, via `Build.isDev` guard)
- Because the SDK is embedded on customer pages, Sentry's default `GlobalHandlers` integration captures all unhandled errors on the page — not just SDK errors. Keep this in mind when triaging: many issues will be third-party noise (payment providers, analytics, search plugins, etc.)
- The SDK is typically bundled into customer Shopware plugins. Errors from these plugins will appear in our Sentry project but are not SDK bugs.

## Gotchas

- **Stencil store reactivity**: direct state access triggers re-renders; slotted components need manual subscription triggers — see `HasSlotContent` mixin + `@State() renderTrigger` pattern in AGENTS.md
- **Tailwind**: components accept `class-name` props; an empty CSS file with `styleUrl` is required for Tailwind injection to work
- **i18n**: built-in translation system; customizable via `<u-config custom-translations="{...}">`. The `t()` helper in `i18n.ts` passes `lng: unidyState.locale` inside the options object; i18next reads a third argument as `lastKey`, so a per-call `lng` there is silently ignored (UD-3424). Reading `unidyState.locale` in `t()` also subscribes every component that translates during render to locale changes, so don't remove that read
- **Preference token flow**: newsletter management via URL params (`preference_token`, `email`) without sign-in
- **Error codes**: consistent constants (e.g. `account_not_found`, `magic_code_expired`) — check `packages/sdk/src/api/` for full list. Ticket-transfer endpoints return domain errors via `error_identifier` in the body (`transfer_already_pending`, `recipient_mismatch`, …) — see `ticketable/api/ticket-transfers.ts`
- **Build**: `bun run build` generates the demo Tailwind CSS before copying it to `www/` (touching an absent/empty stylesheet produces different focus styling on clean CI). Ignore generated `dist/www/loader` directories in Stencil spec discovery; locale copy tasks also copy colocated locale specs. It regenerates README from JSDoc; biome for lint/format. Note: `bun run build` runs `clean` (removes `www/`, `.stencil`), which corrupts a concurrently-running `bun run dev` watcher — its TypeScript diagnostics go stale and its error overlay blocks e2e clicks. Restart the dev server after a prod build
- **Stencil slots (shadow: false)**: a component must render at least one `<slot>` outlet in EVERY render state, otherwise Stencil's slot handling never runs and slotted content (e.g. `slot="empty"`) stays visible alongside rendered items. Never re-parent a slot outlet between renders (e.g. moving it into a `<div hidden>` wrapper) — relocated light-DOM content gets dropped from the DOM. See `ticket-transfer-list.tsx` / `ticketable-list.tsx` (both keep a constant trailing slot outlet)
- **Result tuples**: destructuring `const [error, data] = ...` doesn't narrow `data` (the `schema_validation_error` payload is non-null) — guard with `!("token" in data)`-style checks like `ticketable-export` does
- **`Auth.getInstance()` returns before `initialize()` finishes**: `Auth.instance` is assigned at the top of `initialize()`, and `getInstance()` checks `Auth.instance` before `initializationPromise` — so any caller landing after config resolves but before init's awaits settle gets a not-yet-initialized instance. Token refresh is single-flight (UD-3406) so refresh races are harmless, but other init steps (redirect handling, step recovery) may still be in flight; await `auth.ready` for one-shot state reads
- **Refresh tokens rotate server-side**: each `POST /refresh_token` invalidates the token it was called with. Never issue concurrent refreshes with the same token (one succeeds, the rest 401 permanently) — all refresh paths must go through `AuthHelpers.refreshToken()`, which dedupes in-flight calls and ignores stale permanent failures when localStorage already holds a newer rotated token (another SDK module copy or tab)
- **Newsletter field errors**: `<u-error-message for="X">` inside `u-newsletter-root` reads `newsletterStore.state.errors[X]` (translated via `newsletter.errors.<identifier>`); `u-email-field` clears the whole `errors` map on every keystroke. `u-newsletter-root.submit()` sets `email_required` / `consent_required` there itself — the subscribe `u-submit-button` is disabled while the email is empty, so Enter inside `u-email-field` is the only UI path that submits an empty email (UD-3082)
- **Stencil renders disconnected components**: in Stencil 4.38.3, `setValue` schedules an update whenever the component `hasRendered` — there is NO `isConnected` guard (verified in `node_modules/@stencil/core/internal/client/index.js`; only `forceUpdate` checks connectivity). So an in-flight async task that writes `@State` after `disconnectedCallback` still triggers a full re-render and `componentDidRender` on the detached element. Any `componentDidRender` side effects that touch the live document (e.g. `requestAnimationFrame`-deferred `renderToTarget` writing into an external `target` container) will run after disconnect and can undo `disconnectedCallback` cleanup — guard such paths with `this.element.isConnected`. Also: reconnecting an already-initialized component (DOM move) re-runs `connectedCallback` but never `componentDidLoad` and schedules no render
- **Ticket transfers feature flag**: the backend gates transfers per brand (`brand_config.enable_ticket_transfers`, default off, resolved from the request host). The SDK learns it from `meta.transfers_enabled` of `GET /api/sdk/v1/tickets` (UnidyID/unidy#6280); `u-ticketable-list` feeds it into `client.ticketTransfers.setEnabled()` and strips transfer controls from skeletons and disabled lists. Standalone transfer components and older backends fall back to `ticketTransfers.isEnabled()`, which probes `GET /api/sdk/v1/ticket_transfers` for `403 feature_disabled` (inconclusive results such as network or auth errors count as enabled and are not cached). Stick to the SDK V1 API — V2 is not published
- **Transfer state on ticket templates**: `u-ticketable-list` adds `transferable` / `transferred_away` / `held_by_me` to ticket items (relative to the token `sub`, which is the Unidy user id matching `Ticket.user_id` / `holder_id`) so templates can use them in `<ticketable-conditional when="...">`. All three are false when transfers are disabled. Conditionals are removed from skeletons by `renderFragment`
- **Export availability per format** (UD-3458): `u-ticketable-list` enables each `<u-ticketable-export>` in the template from the item's `export_formats` (`pdf`, plus `pkpass` with an Apple Wallet plugin and `google_wallet` with an enabled Google Wallet plugin, empty when `exportable_to_wallet` is false). Older backends without `export_formats` fall back to `!transferredAway && exportable_to_wallet` for every format. The SDK never adds or removes buttons. Unavailable ones stay visible and disabled
- **`exportable` is a reflected boolean prop**: the list stamps `exportable="true"` / `"false"`, but `@Prop({ reflect: true })` writes the boolean back after hydration: `exportable=""` for true and no attribute for false. CSS or e2e selectors on `[exportable="false"]` never match a loaded component, so tests check the inner `button`'s disabled state
- **Google Wallet export**: `google_wallet` navigates the same tab (`window.location.assign`) because browsers block a popup opened after the slow Google call. PDF and `pkpass` open a new tab. `getExportLink` maps `error_identifier: "export_failed"` (backend `502` when the Google call fails) to `export_failed` before the status checks, so a proxy `502` without that body stays `server_error`. Google's brand guidelines allow only the official unmodified "Add to Google Wallet" badge, so a disabled badge only gets `cursor: not-allowed` (no opacity)
- **Stencil dev server does not re-copy `www.copy` HTML**: after editing e.g. `src/ticketable/index.html` the watcher rebuilds TS but the served `www/ticketable/index.html` can stay stale — copy it manually or restart `bun run dev`
- **`u-field` rendered from JSX has no `field` attribute**: `u-full-profile` passes `field` as a property, so `u-field[field="…"]` selectors only match hand-written markup — locate generated fields by their `field-container--<key>` part instead (see `profile-cross-brand.spec.ts`)
- **Profile response compatibility.** `CustomFieldSchema.type` uses `FieldTypeEnum.or(z.string())` so new attribute types fall back to a text input. Profile fields, nested options, and form error responses accept extra keys and strip them from parsed data while validating known fields. Older SDK releases can return `invalid_profile_data` for unknown keys or attribute types (verified for `consent_checkbox` in unidy#6398)
- **`consent_checkbox` custom attributes**: value is `true` (given) or `null` (not given), never `false`. `u-raw-field` writes the boolean as-is into the profile/registration/newsletter stores (`FieldValue` type), so payloads carry booleans; `"checkbox"` is the unrelated multi-select group. `u-field` renders the label next to the checkbox (via `u-raw-field`'s `label` prop, or as `aria-label` with `hide-label` when `render-default-label="false"`) and shows readonly consents as a disabled checkbox. Uncast registration data can hold any string the backend's dry-types `Params::Bool` reads as true (`"1"`, `"on"`, `"yes"`…), so read it with `isConsentGiven` (`raw-field/field-helpers.ts`). Consent changes emit `uFieldSubmit` in profiles because Safari never focuses a clicked checkbox, so the blur-based autosave would never fire
- **Required-field validation skips readonly and locked fields** (`validateRequiredFields`): the user can't change them, and a required consent is often readonly with a `null` value
- **`u-field` focus on errors**: `componentDidRender` focuses the first field in `profileState.errors` after *every* render, and every profile data change re-renders all fields, so it must not take focus while the user edits another field (`isEditingAnotherField`, which walks shadow roots for the real active element)
- **Error codes vs messages**: `u-raw-field` stores codes for its own validation (`CLIENT_VALIDATION_ERROR_CODES` in `raw-field/field-helpers.ts`); integrator and server messages are stored verbatim. `u-field` and the newsletter `u-error-message` translate only those codes via `fieldErrorMessage`. The auth/registration `u-error-message` path still guesses with `includes(" ")`
- **`u-field` text inputs have no accessible name/description (pre-existing, 2026-10)**: the default `<label for={field}>` points at the `u-raw-field` host, which carries the same id as the inner input, so the label labels nothing; and `raw-field.tsx` passes `aria-describedby=` to functional components that read `props.ariaDescribedBy`, so the error link is never rendered. `ConsentCheckbox` avoids both (wrapping `<label>`, `ariaDescribedBy` prop)
- **Tailwind classes compile per component**: `stencil-tailwind-plugin` only generates `u:` classes for components with a `styleUrl` (plus functional components they import directly). `u-raw-field` has no CSS file, so its JSX can't rely on `u:` classes. Component CSS also ships Tailwind preflight (`margin: 0`), so native checkboxes sit flush against their text unless spaced
- **Spec tests vs typecheck**: `bunx stencil test --spec` transpiles without typechecking; `bun run build` typechecks `*.spec.ts` too, so run the build before pushing spec changes
- **Local e2e against mocked routes**: `bunx playwright test e2e/spec/ticketable --project=setup --project=chromium` runs the ticketable specs (route mocks, no backend data needed)

## Multi-brand (brand-aware login)

- `POST /api/sdk/v1/sign_ins` returns `brands` — the brands the looked-up user is connected to that the API key is also authorized for, current brand first (`current: true` marks the one matching the host the SDK is pointed at). Each entry carries `name`/`host`/`url`/`display_name`/`logo_url`/`colors` plus its own `login_options`. Backend added 2026-08 (UD-3079); `brands` and `connected_to_brand` are schema-defaulted so older Unidy instances still validate
- Brand-connection mutations use the stable brand slug: pass `{ brand: connection.name }` to `brandConnections.connect` or `disconnect`; database IDs are not exposed in the SDK representation
- A brand is a **separate login host** — `Current.brand` is derived server-side from `request.host_with_port`. Switching brand is therefore a navigation to that brand's `url`, not a client-side toggle: `unidyState.baseUrl` is captured when the `UnidyClient` singleton is constructed (`api/index.ts` `getUnidyClient`), so mutating it after `<u-config>` loads does not repoint the existing client
- `<u-brand-switcher>` renders the _other_ brands (`show-current` includes all). It stays empty on the `email` step, since brands in the store belong to the previous lookup until a new email is submitted
- **Profile custom attributes are brand-scoped server-side.** `GET`/`PATCH /api/sdk/v1/profile` take `lang` and `include_brand=1` (`profile/api/profile.ts`) — no `brand_id`, no brand header, and `<u-config>` has no brand prop. The brand is whatever the backend derives from the `base-url` host plus the API key's OAuth application (`brand_ids`). `custom_attributes` is a flat `Record<attr_name, CustomFieldSchema>`; only with `include_brand=1` (UD-3555) does each entry carry `brand: { id, name, display_name } | null` (the owning brand) and `cross_brand_visible` (not linked to the request's brand, shown only because the user has a value). The API keeps this parameter opt-in for compatibility with older SDKs that rejected unknown keys. `<u-full-profile hide-cross-brand>` drops `cross_brand_visible` attributes; `u-field` adds a `field-container--brand-<name>` part
- Scoping applies to attribute _definitions/visibility_, not values: `User.custom_attribute_data` is a single JSON column (`e2e/lib/types/user.ts`), shared across brands. Backend history: UD-3246 (attributes leaked across brands; fixed by unidy#5774 "cross-brand custom attribute visibility toggle"), UD-3074/3075/3076 (admin UI for brand-scoped definitions), UD-3207 (three lock levels — unlocked / globally locked / brand-locked; unidy#5861). Brand-locking needs no SDK change: `BaseFieldDataSchema` already carries `locked`/`locked_text`, and `u-field` maps them to `disabled` + tooltip
- `<u-full-profile>` without a `fields` prop renders _every_ custom attribute the API returns, so any server-side scoping bug surfaces directly in customer UI. `fields="custom_attributes.x,…"` only hides fields — the values still travel in the API response
- Registration is the only flow with an explicit brand selector: `<u-registration-root brand-id>` → `brand_id` in the payload (`registration-helpers.ts`). There is no profile equivalent

## E2E (local)

- Requires the Rails backend on `localhost:3000`; specs manipulate backend state via test-only routes `/test/db/<Model>` (`e2e/lib/database`, `X-Test-Secret` header, blank secret in dev)
- Backend-independent specs can skip the real-login setup project with `--no-deps`, and stub responses with `page.route` (see `brand-switcher.spec.ts`). Useful when a feature depends on backend config (multi-brand setup) that is awkward to seed
- Editing a demo `src/**/index.html` does NOT affect a static-server e2e run until you rebuild — `E2E_SDK_BASE_URL`/`CI` serve `www/`, and `bun run build` is what copies the HTML there. Re-run `bun run build && bun run e2e:configure` after touching demo markup, or tests silently exercise the old page
- `auth.setup.ts` signs in through the real UI and the `authenticatedContext` fixture signs in again per test through `POST /api/sdk/v1/sign_ins` (`e2e/lib/helpers/sign-in.ts`). A `CaptchaConfig` with `login_enabled: true` on the backend breaks the suite: the API sign-in fails with `403 captcha_token_missing` (the UI setup can pass or fail with "Security verification failed"). Toggle via `PATCH /test/db/CaptchaConfig/:id {"data":{"login_enabled":false}}` and restore afterwards
- Full-suite runs against the stencil dev server flake under parallel worker load (stalled hydration/lazy chunks). The CI profile is reliable locally: `bun run build && bun run e2e:configure && E2E_SDK_BASE_URL=http://localhost:3000 bunx playwright test --project=chromium` (serves static `www/`)
- `newsletter-logged-out` / `manage-subscriptions-logged-out` specs fail locally as of 2026-07 regardless of branch (backend test-data issue, captcha-independent) — pre-existing, not a regression signal

## Immediate / conditional passkey sign-in

- Browser orchestration lives in `auth/passkey-auth.ts`, owned by the `Auth` singleton's helpers. Standard mode remains the default; `u-passkey mode="immediate"` and `mode="conditional"` are opt-in. `u-email-field autocomplete="username webauthn"` enables autofill and synchronizes both input/change events.
- Immediate options are prefetched only after `getClientCapabilities()?.immediateGet === true`, with a lifetime capped at 60s from request start. The trusted click invokes `navigator.credentials.get` synchronously using `uiMode: "immediate"`, no signal and no credential allowlist. Missing capability, expired options, null and NotAllowedError enter conditional fallback; SecurityError and backend errors stay visible.
- The backend's encrypted cookie holds one challenge. The coordinator serializes preparation, browser get and verification; cancellation invalidates results immediately but drains pending HTTP/WebAuthn before replacement fetches. Immediate UI cannot carry a signal, so closing a surface ignores its result and waits for settlement. Direct HTTP consumers, tabs and separate SDK copies require host coordination.
- Stencil keeps hidden steps mounted. Automatic passkeys check their containing step, and integrations must set `active=false` when hiding modals (or unmount them). See `auth/passkey.html` for dialog lifecycle handling.
- Isolated regressions: build SDK/demo CSS, then `bun run e2e:passkey` in `packages/sdk`; its config omits database/auth setup and mocks all SDK API/WebAuthn calls. Unit tests use Stencil's mock window, where WebAuthn static methods must be accessed through `window.PublicKeyCredential`. Neither suite proves actual immediate browser support or tenant/RP compatibility.
- `@stencil/store` dispatches over a mutable listener array. Defer starting the next automatic passkey operation to a microtask after step/auth changes; otherwise a newly registered cancellation listener can receive the same change and cancel its own preparation. Returning from password to email has a browser regression for this.
- WebKit can discard a method mock attached to the native `navigator.credentials` wrapper between tasks. Browser regressions replace the credentials container with a stable mock; the unrelated-RP-ID regression deliberately leaves native WebAuthn intact. Safari-style sequential navigation uses Option+Tab to include buttons.

## Typed-email passkey continuation

- Hosted semantics were read from `auth/passkey_login/controller.ts`, `auth/login/page/*`, `auth/registrations/page/*`, `auth/registrations/passkey/controller.ts`, and their Rails controllers. Typed intent submits the normal lookup; existing users retain offered methods and only use an account allowlist. New emails enter registration. Do not use email lookup as authority to enroll an existing account.
- `Auth.helpers.continueWithPasskey(email, {registrationUrl, brandId?})` performs captcha-protected lookup and creates a new registration flow only for `account_not_found`. It keeps a local rid unless the user explicitly chooses Start a new registration (`replaceStoredRegistration: true`). A successful fresh flow resets all prior account/draft values while preserving configured steps; failed/stale creation preserves the saved draft. It never enrolls into the old flow or after email_already_registered. Component opt-in is `u-passkey continue-with-passkey`; empty email keeps immediate/conditional discovery.
- `registrationState.passkeyIntent` is a memory-only UI preference, never proof of authentication. `u-registration-passkey auto-start password-fallback` attempts creation once per new flow, within the active registration step. Put that step before the password step. Skip `requires-password` only after server-confirmed collection for the opt-in flow. Preserve profile, verification, matching, consent and other ordered onboarding steps. Never set passwordless/email-verified just from intention or credential creation.
- Registration create uses a distinct encrypted challenge cookie from sign-in; both ceremonies share the browser Auth coordinator. Cancel/await pending challenge and verification writes, pass a signal to credentials.create, and ignore stale rid/step/closed-surface results. `Registration.helpers.cancelPasskeyRegistration()` also invalidates delayed initialization. Password fallback clears the passkey preference/error and follows normal remaining steps.
- `auth/session.ts` completes both auth-helper and registration-finalization sessions, including JWT sid fallback, refresh token and one authEvent. Collection alone cannot authenticate; finalization without tokens remains confirmation-required. Modern cannot_finalize error metadata is retained for required-profile errors. When `meta.missing_field_details` (`{ field, label }`) names fields with no `u-field`/`u-raw-field` inside `u-registration-root`, `RegistrationHelpers.finalizeRegistration` sets the page-level `registration` error `errors.cannot_finalize_missing_fields` listing their labels.
- WebAuthn server origins differ from CORS: `PasskeyConcern.sdk_client_origins` maps `SdkClient.allowed_hosts` through `AllowedTargetMatcher.http_origin`, which drops wildcard hosts. Add the frontend's exact concrete origin (scheme/host/port) to the correct client's allowed_hosts, preserving prior entries. CORS wildcard success does not prove signature verification; browser RP ID rules still apply. This SDK work changes no backend/configuration. Passkey API errors retain server identifiers.
- Conditional fallback focus waits for the email component to hydrate and the next animation frame, with a lifecycle revision and current-focus guard so delayed work cannot steal a later interaction. Delayed-hydration and focus-ownership regressions cover this.
- Automatic creation focus waits until the next animation frame after its own render, because ancestor hidden-step updates can settle later in WebKit. It abandons the handoff after new keyboard/pointer input and cancels focus work on close/disconnect. Browser regressions check the mobile fallback focus and a visible outline.
