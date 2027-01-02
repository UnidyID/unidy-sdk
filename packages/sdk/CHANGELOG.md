# Changelog

## [1.16.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.15.0...@unidy.io/sdk-v1.16.0) (2027-01-02)


### Features

* [UD-4146] Support verified email changes in SDK V1 ([#402](https://github.com/UnidyID/unidy-sdk/issues/402)) ([d6e32c8](https://github.com/UnidyID/unidy-sdk/commit/d6e32c8f5e9496a43e5e3f5fce77e9488baceb14))


### Bug Fixes

* [UD-4125] send the ID token when auth.logout() signs out ([#386](https://github.com/UnidyID/unidy-sdk/issues/386)) ([0980395](https://github.com/UnidyID/unidy-sdk/commit/0980395c8902f2f45687c3b22e80a718c3649823))

## [1.15.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.14.0...@unidy.io/sdk-v1.15.0) (2026-12-18)


### Features

* add brand connections API client ([#323](https://github.com/UnidyID/unidy-sdk/issues/323)) ([9bdc44b](https://github.com/UnidyID/unidy-sdk/commit/9bdc44b80daf5e98ee29b07e2596641bd304a499))
* auto-login user after successful password reset ([#288](https://github.com/UnidyID/unidy-sdk/issues/288)) ([140c64b](https://github.com/UnidyID/unidy-sdk/commit/140c64b266d6438c38db26e04ff7745140538b31))


### Bug Fixes

* [UD-3107] emit oauthSuccess when the user is already connected ([#389](https://github.com/UnidyID/unidy-sdk/issues/389)) ([9e87c8c](https://github.com/UnidyID/unidy-sdk/commit/9e87c8cbf43e6b9cd35843fde4c04b1ccf397c11))
* [UD-3109] center the u-oauth-modal dialog under Tailwind preflight and document class-name ([#387](https://github.com/UnidyID/unidy-sdk/issues/387)) ([cb3b84b](https://github.com/UnidyID/unidy-sdk/commit/cb3b84bfc065331f74368b2999add85730edf1bc))
* [UD-3460] correct the conditional-render docs and warn about unknown conditions ([#391](https://github.com/UnidyID/unidy-sdk/issues/391)) ([5c9215b](https://github.com/UnidyID/unidy-sdk/commit/5c9215bbb8ada89dda8657ccdeddda51eac4ddde))
* [UD-3830] translate the phone and read-only messages of u-field ([#390](https://github.com/UnidyID/unidy-sdk/issues/390)) ([338284a](https://github.com/UnidyID/unidy-sdk/commit/338284a0383157510bc8b2c4fc703febf65d2852))
* [UD-4103] validate required registration fields when a step is submitted ([#385](https://github.com/UnidyID/unidy-sdk/issues/385)) ([06ba226](https://github.com/UnidyID/unidy-sdk/commit/06ba22697a0c376bc97a036aee2c53779ed9083d))
* center the u-oauth-modal dialog under Tailwind preflight and document class-name ([cb3b84b](https://github.com/UnidyID/unidy-sdk/commit/cb3b84bfc065331f74368b2999add85730edf1bc))
* correct the conditional-render docs and warn about unknown conditions ([5c9215b](https://github.com/UnidyID/unidy-sdk/commit/5c9215bbb8ada89dda8657ccdeddda51eac4ddde))
* emit oauthSuccess when the user is already connected ([9e87c8c](https://github.com/UnidyID/unidy-sdk/commit/9e87c8cbf43e6b9cd35843fde4c04b1ccf397c11))
* translate the phone and read-only messages of u-field ([338284a](https://github.com/UnidyID/unidy-sdk/commit/338284a0383157510bc8b2c4fc703febf65d2852))

## [1.14.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.13.0...@unidy.io/sdk-v1.14.0) (2026-12-09)


### Features

* [UD-3458] add Google Wallet as an export format ([#374](https://github.com/UnidyID/unidy-sdk/issues/374)) ([ea98236](https://github.com/UnidyID/unidy-sdk/commit/ea98236644837cc43196d5a30bdf1631c63c631b))
* [UD-3857] add Finnish (fi) locale ([#358](https://github.com/UnidyID/unidy-sdk/issues/358)) ([5f5ff9d](https://github.com/UnidyID/unidy-sdk/commit/5f5ff9d57dd6fd28d8935edd20bfeb6e56d21324))
* [UD-3965] name missing required fields when registration cannot finalize ([#373](https://github.com/UnidyID/unidy-sdk/issues/373)) ([a3e3069](https://github.com/UnidyID/unidy-sdk/commit/a3e30691beb8e032eeb4ff975ef7f5b55c07f978))
* add Finnish (fi) locale ([5f5ff9d](https://github.com/UnidyID/unidy-sdk/commit/5f5ff9d57dd6fd28d8935edd20bfeb6e56d21324))
* add native immediate passkey sign-in and registration ([#357](https://github.com/UnidyID/unidy-sdk/issues/357)) ([1e9241b](https://github.com/UnidyID/unidy-sdk/commit/1e9241b9d8fbd7fb441748f8665cf3be8e013695))


### Bug Fixes

* [UD-3424] pass per-call locale to i18next inside the options object ([#368](https://github.com/UnidyID/unidy-sdk/issues/368)) ([8ca6f4f](https://github.com/UnidyID/unidy-sdk/commit/8ca6f4f3fce40f0a6826b1cf1b1194a4ae4d72de))
* [UD-3831] scope Tailwind preflight to SDK components ([#376](https://github.com/UnidyID/unidy-sdk/issues/376)) ([e38a7d1](https://github.com/UnidyID/unidy-sdk/commit/e38a7d1edc2526af9fbe80032a5230bea5e731c0))
* [UD-3882] accept readonly on standard profile fields ([#361](https://github.com/UnidyID/unidy-sdk/issues/361)) ([d0d7335](https://github.com/UnidyID/unidy-sdk/commit/d0d7335fc1ba723c451d389d67704eda552d1019))
* [UD-3963] send the ID token with u-jump-to-unidy and u-jump-to-service ([#375](https://github.com/UnidyID/unidy-sdk/issues/375)) ([44f2a64](https://github.com/UnidyID/unidy-sdk/commit/44f2a648ede5c83d472a19ce7e967db4d1e3ceba))
* [UD-4068] strip stale SDK params from social login redirects ([#378](https://github.com/UnidyID/unidy-sdk/issues/378)) ([0af8f03](https://github.com/UnidyID/unidy-sdk/commit/0af8f038abb1487c037dd63424b82fcc8a37204b))
* accept additive profile API fields ([#369](https://github.com/UnidyID/unidy-sdk/issues/369)) ([0b9adcc](https://github.com/UnidyID/unidy-sdk/commit/0b9adcc89dc2088cf81444dfc3ed2477f355133a))
* accept readonly on standard profile fields ([d0d7335](https://github.com/UnidyID/unidy-sdk/commit/d0d7335fc1ba723c451d389d67704eda552d1019))
* pass per-call locale to i18next inside the options object ([8ca6f4f](https://github.com/UnidyID/unidy-sdk/commit/8ca6f4f3fce40f0a6826b1cf1b1194a4ae4d72de))
* read sdk_login_sid for sign-in IDs from redirect URLs ([#371](https://github.com/UnidyID/unidy-sdk/issues/371)) ([fc577ff](https://github.com/UnidyID/unidy-sdk/commit/fc577fffbea22e59d6da18496f52158bc8f29ae4))
* scope sentry reporting to sdk errors and report schema failures ([#370](https://github.com/UnidyID/unidy-sdk/issues/370)) ([422c698](https://github.com/UnidyID/unidy-sdk/commit/422c698e779bb854e90db2ad27ca4f6018264749))
* strip stale SDK params from social login redirects ([0af8f03](https://github.com/UnidyID/unidy-sdk/commit/0af8f038abb1487c037dd63424b82fcc8a37204b))

## [1.13.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.12.0...@unidy.io/sdk-v1.13.0) (2026-11-04)


### Features

* [UD-3555] Expose the owning brand of custom attributes in the profile ([#348](https://github.com/UnidyID/unidy-sdk/issues/348)) ([c255637](https://github.com/UnidyID/unidy-sdk/commit/c255637fb23e61fe7bed4ba1da0e12c0f5683dc3))
* support consent_checkbox custom attributes in profile and registration fields ([#351](https://github.com/UnidyID/unidy-sdk/issues/351)) ([0fd5762](https://github.com/UnidyID/unidy-sdk/commit/0fd576202a60fa5071b24da1cf63c1e4f589763c))


### Bug Fixes

* [UD-3082] surface email required error on empty newsletter submit ([#333](https://github.com/UnidyID/unidy-sdk/issues/333)) ([653f05a](https://github.com/UnidyID/unidy-sdk/commit/653f05a210772963915bc9c5b9e81d4a5c1cce68))
* [UD-3117] stop u-signed-in overwriting inline styles on its host ([#353](https://github.com/UnidyID/unidy-sdk/issues/353)) ([72e6a49](https://github.com/UnidyID/unidy-sdk/commit/72e6a4942ae960933165c7bf5a23f669ce7db35b))
* [UD-3403] react to auth state changes after mount in all data components ([#335](https://github.com/UnidyID/unidy-sdk/issues/335)) ([698705b](https://github.com/UnidyID/unidy-sdk/commit/698705be1e9740ca8d023dc847ec68cf90326736))
* [UD-3502] publish sdk-react with a resolvable [@unidy](https://github.com/unidy).io/sdk peer range ([#344](https://github.com/UnidyID/unidy-sdk/issues/344)) ([33a6892](https://github.com/UnidyID/unidy-sdk/commit/33a689232d72999cc77b9fb2eb3a18050b11e52f))
* document ticket transfers and hide transfer UI when disabled ([#343](https://github.com/UnidyID/unidy-sdk/issues/343)) ([63f17e6](https://github.com/UnidyID/unidy-sdk/commit/63f17e670822701563de5af4ed8aff9cb433bf76))
* stop u-signed-in overwriting inline styles on its host ([72e6a49](https://github.com/UnidyID/unidy-sdk/commit/72e6a4942ae960933165c7bf5a23f669ce7db35b))

## [1.12.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.11.0...@unidy.io/sdk-v1.12.0) (2026-09-01)

### Features

- expose ticket-transfer revoke and return flow in client SDK ([#331](https://github.com/UnidyID/unidy-sdk/issues/331)) ([53ba5ac](https://github.com/UnidyID/unidy-sdk/commit/53ba5ac2457cec872771f1dca66c9709ce302c9a))


### Bug Fixes

- [UD-3361] transaction list dead — widen line_items[].id and add per-row resilience ([#322](https://github.com/UnidyID/unidy-sdk/issues/322)) ([37daeef](https://github.com/UnidyID/unidy-sdk/commit/37daeef3433d4864576641a4ecb5b93b55961e0e))
- dispatch DOM events for sign-out and session restore ([#321](https://github.com/UnidyID/unidy-sdk/issues/321)) ([d05fee3](https://github.com/UnidyID/unidy-sdk/commit/d05fee30517628d2334b42a9529f2274b2743135))

## [1.11.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.10.0...@unidy.io/sdk-v1.11.0) (2026-08-24)

### Features

- [UD-2324] support multiple OIDC providers via oidc_&lt;slug&gt; convention ([#314](https://github.com/UnidyID/unidy-sdk/issues/314)) ([14d1697](https://github.com/UnidyID/unidy-sdk/commit/14d1697be13538c4e02abd0f908dcef97deb47cc))
- [UD-3079] Brand-aware login flow in the SDK ([#318](https://github.com/UnidyID/unidy-sdk/issues/318)) ([ccea1cd](https://github.com/UnidyID/unidy-sdk/commit/ccea1cd17b30a3fc8354d0bd2290bf34402d3175))


### Bug Fixes

- [UD-3406] Prevent concurrent session refresh race from clearing the refresh token ([#324](https://github.com/UnidyID/unidy-sdk/issues/324)) ([14e600c](https://github.com/UnidyID/unidy-sdk/commit/14e600cdb2e66a5e55bdd7ba44f5428897ffe8fa))

## [1.10.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.9.0...@unidy.io/sdk-v1.10.0) (2026-08-06)

### Features

- [UD-3120] Ticket transfer SDK implementation ([#311](https://github.com/UnidyID/unidy-sdk/issues/311)) ([751b169](https://github.com/UnidyID/unidy-sdk/commit/751b1696160be1c78ff31db02ba959b2a1d51d55))


### Bug Fixes

- [UD-3072] resolve auth session-restore and logout timing races ([#315](https://github.com/UnidyID/unidy-sdk/issues/315)) ([850ec56](https://github.com/UnidyID/unidy-sdk/commit/850ec56fed0e53ef064e317d1f7bd24aaddafb3c))
- [UD-3155] SDK auth session restore and modal regression ([#309](https://github.com/UnidyID/unidy-sdk/issues/309)) ([35b8a46](https://github.com/UnidyID/unidy-sdk/commit/35b8a46889c0366d43e82530105093a8504e0512))
- [UD-3244] newsletter subscription creates with empty preferences ([#316](https://github.com/UnidyID/unidy-sdk/issues/316)) ([f725378](https://github.com/UnidyID/unidy-sdk/commit/f7253788f0f307cddfce2cd62544cb5eb7416c9f))
- u-full-profile submit button theming and u-raw-field partial-validation data loss ([#310](https://github.com/UnidyID/unidy-sdk/issues/310)) ([4005377](https://github.com/UnidyID/unidy-sdk/commit/4005377dac50ca95510f3c616d3f5e2e99e3e1c1))

## [1.9.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.8.0...@unidy.io/sdk-v1.9.0) (2026-07-14)

### Features

- [UD-3099] SDK invitation acceptance ([#308](https://github.com/UnidyID/unidy-sdk/issues/308)) ([9f82a08](https://github.com/UnidyID/unidy-sdk/commit/9f82a0813b78eb2d1f29582ab71c1ffaaa03f022))


### Bug Fixes

- add slot="empty" support to ticketable-list and transaction-list ([#303](https://github.com/UnidyID/unidy-sdk/issues/303)) ([797f4c6](https://github.com/UnidyID/unidy-sdk/commit/797f4c6f3a8b9baa71cc4ddd479c5c919b9fb705))
- pagination controls broken without manually wired store ([#302](https://github.com/UnidyID/unidy-sdk/issues/302)) ([708887a](https://github.com/UnidyID/unidy-sdk/commit/708887a6040a0685dd75d9de0438c648a298b667))

## [1.8.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.7.1...@unidy.io/sdk-v1.8.0) (2026-07-01)

### Features

- [UD-3063] SDK invited step and resend invitation flow ([#296](https://github.com/UnidyID/unidy-sdk/issues/296)) ([a74dfc1](https://github.com/UnidyID/unidy-sdk/commit/a74dfc1bf6aa9160ac1eb75e17b4c977b9d141a3))
- [UD-3063] sdk-react invited step + resend invitation ([#297](https://github.com/UnidyID/unidy-sdk/issues/297)) ([3bbf87b](https://github.com/UnidyID/unidy-sdk/commit/3bbf87bfebe684c93d978f33e73ac7b7ed49fa31))
- [UD-3064] add Norwegian as a supported language ([#298](https://github.com/UnidyID/unidy-sdk/issues/298)) ([368e912](https://github.com/UnidyID/unidy-sdk/commit/368e912dd069d88682235945cd63f5bbff10909e))

## [1.7.1](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.7.0...@unidy.io/sdk-v1.7.1) (2026-06-26)

### Bug Fixes

- [UD-2217] clear pending recovery step on reset-password redirect ([#290](https://github.com/UnidyID/unidy-sdk/issues/290)) ([544e1f1](https://github.com/UnidyID/unidy-sdk/commit/544e1f15ef328462574c71e07b7dabe9d1feea05))

## [1.7.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.6.0...@unidy.io/sdk-v1.7.0) (2026-06-02)

### Features

- [UD-2721] expose global-logout prop on u-logout-button ([#284](https://github.com/UnidyID/unidy-sdk/issues/284)) ([f1501b8](https://github.com/UnidyID/unidy-sdk/commit/f1501b89968f802e8e124d027b4fa5e474f97dfb))


### Bug Fixes

- [UD-2550] remove window.location.href default from standalone createSignIn ([#274](https://github.com/UnidyID/unidy-sdk/issues/274)) ([f9e7161](https://github.com/UnidyID/unidy-sdk/commit/f9e71619d3654e2da42e5fa6e236b57bc0b723a8))
- expose missing transaction fields from API response ([#280](https://github.com/UnidyID/unidy-sdk/issues/280)) ([3cd75e9](https://github.com/UnidyID/unidy-sdk/commit/3cd75e92fc2ea5667d07eb4261e03df08002e6f0))
- social login button sentry noise ([#279](https://github.com/UnidyID/unidy-sdk/issues/279)) ([0284157](https://github.com/UnidyID/unidy-sdk/commit/0284157e158173863080663e5636c93a58a0635f))

## [1.6.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.5.1...@unidy.io/sdk-v1.6.0) (2026-05-13)

### Features

- [UD-2524] add ServicesService with list and disconnect endpoints ([#271](https://github.com/UnidyID/unidy-sdk/issues/271)) ([6dac731](https://github.com/UnidyID/unidy-sdk/commit/6dac7319d42df6c573c7122bc1f4ca23266a0d79))


### Bug Fixes

- [UD-2147] handle already_subscribed without auto-sending login email ([#268](https://github.com/UnidyID/unidy-sdk/issues/268)) ([ad829c3](https://github.com/UnidyID/unidy-sdk/commit/ad829c3ab876843af4b31f1e17196d5ac15daa26))
- [UD-2374] SDK email language respects UI language ([#267](https://github.com/UnidyID/unidy-sdk/issues/267)) ([8628b4d](https://github.com/UnidyID/unidy-sdk/commit/8628b4deaccd0d00d603ca8a49d5ecf7b58741a0))
- [UD-2475] align transaction line_items schema with API response ([#265](https://github.com/UnidyID/unidy-sdk/issues/265)) ([a16aa0f](https://github.com/UnidyID/unidy-sdk/commit/a16aa0f55e2e2cead8d8064e985a3daa5aa88953))
- [UD-2531] tolerate any jsonb shape in ticketable metadata/wallet_export ([#270](https://github.com/UnidyID/unidy-sdk/issues/270)) ([969f292](https://github.com/UnidyID/unidy-sdk/commit/969f2924f84d6e8a3bf2652360da20df31f6d23f))

## [1.5.1](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.5.0...@unidy.io/sdk-v1.5.1) (2026-05-05)

### Bug Fixes

- add missing exports and types to standalone client ([#261](https://github.com/UnidyID/unidy-sdk/issues/261)) ([f72c828](https://github.com/UnidyID/unidy-sdk/commit/f72c828a47c204b7af5431009e53abd5799b9b56))

## [1.5.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.4.0...@unidy.io/sdk-v1.5.0) (2026-05-04)

### Features

- [UD-2369] add u-transaction-list web component ([#251](https://github.com/UnidyID/unidy-sdk/issues/251)) ([8205f21](https://github.com/UnidyID/unidy-sdk/commit/8205f21bbaf0b9024446938da8f0760f296571bf))
- [UD-2371] handle account unconfirmed error in sign in flow with ([#259](https://github.com/UnidyID/unidy-sdk/issues/259)) ([2973b80](https://github.com/UnidyID/unidy-sdk/commit/2973b800502a1d26e96af5bc922fb28298f1cc95))


### Bug Fixes

- [UD-2375] value attribute on u-raw-field select does not initialize registration store ([#254](https://github.com/UnidyID/unidy-sdk/issues/254)) ([ab3305b](https://github.com/UnidyID/unidy-sdk/commit/ab3305be8a47aa2decf62934d9ca047d4cafa99e))
- [UD-2419] u-registration-root renders resume button automatically ([#250](https://github.com/UnidyID/unidy-sdk/issues/250)) ([5fa84ea](https://github.com/UnidyID/unidy-sdk/commit/5fa84eaf4cd8d50d2dfb432bec04cafa010f76b5))
- [UD-2421] guard auto-send in componentWillLoad against inactive step ([#247](https://github.com/UnidyID/unidy-sdk/issues/247)) ([3428c70](https://github.com/UnidyID/unidy-sdk/commit/3428c708a08c6e4b5f91c55d8f69ba781aa1df6f))
- [UD-2432] u-passkey sign-in fails when challenge contains base64url characters ([#252](https://github.com/UnidyID/unidy-sdk/issues/252)) ([59a55da](https://github.com/UnidyID/unidy-sdk/commit/59a55daaa6237766af3e198f38d186d16bb16d54))
- [UD-2437] [UD-2439] passkey discoverable prop, profile custom attribute bugs, and CI release fix ([#255](https://github.com/UnidyID/unidy-sdk/issues/255)) ([67ddae5](https://github.com/UnidyID/unidy-sdk/commit/67ddae5085052cc54bfb5a3891843ab0d96ba180))
- add icon slot to u-passkey with default passkey SVG ([#257](https://github.com/UnidyID/unidy-sdk/issues/257)) ([871a32f](https://github.com/UnidyID/unidy-sdk/commit/871a32fc1a722e78c27e220d09b23312bbf802d5))
- light-DOM style resets and ::part names for disabled/readonly fields ([#260](https://github.com/UnidyID/unidy-sdk/issues/260)) ([d83cf94](https://github.com/UnidyID/unidy-sdk/commit/d83cf9436c3577531a3a4447bd65a66ddda85019))

## [1.4.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.3.0...@unidy.io/sdk-v1.4.0) (2026-04-17)

### Features

- [UD-2261] support keyed newsletter consent checkboxes ([#229](https://github.com/UnidyID/unidy-sdk/issues/229)) ([af9fb5c](https://github.com/UnidyID/unidy-sdk/commit/af9fb5c559350efc2bd261b99be644966781ea38))
- [UD-2344] add redirect-uri prop to u-newsletter-root ([#240](https://github.com/UnidyID/unidy-sdk/issues/240)) ([5214e5c](https://github.com/UnidyID/unidy-sdk/commit/5214e5cc8d6f2c2a04b8d4db4a9e51d2065d3adf))
- add u-registration-internal-matching component ([#230](https://github.com/UnidyID/unidy-sdk/issues/230)) ([52b3d4a](https://github.com/UnidyID/unidy-sdk/commit/52b3d4a99287496eb2fd94782ca1385d8a5c45db))


### Bug Fixes

- [UD-2373] only auto-send verification code when verification step is active ([#243](https://github.com/UnidyID/unidy-sdk/issues/243)) ([d522e8b](https://github.com/UnidyID/unidy-sdk/commit/d522e8b708a1ea3e58d5b538604cf9c89b64fa47))
- [UD-2405] [UD-2406] registration confirmation event, oauth modal visibility, stale auth state ([#245](https://github.com/UnidyID/unidy-sdk/issues/245)) ([1ec8440](https://github.com/UnidyID/unidy-sdk/commit/1ec84400494dbef2f30b41531c28b38b15c35c67))
- [URGENT] registration email truncated to first character when transitioning from auth flow ([#231](https://github.com/UnidyID/unidy-sdk/issues/231)) ([76c5494](https://github.com/UnidyID/unidy-sdk/commit/76c5494ec5399df133941b90c1a285898af32b59))
- add optional password confirmation to registration flow ([#217](https://github.com/UnidyID/unidy-sdk/issues/217)) ([74f7571](https://github.com/UnidyID/unidy-sdk/commit/74f75710c6050755204210e15b3fbce1d2290ade))
- add unidy_sid query param parsing and keep the sid as the fallback ([#227](https://github.com/UnidyID/unidy-sdk/issues/227)) ([a6b7598](https://github.com/UnidyID/unidy-sdk/commit/a6b7598cfbb61733e74102432851974f4323c3e8))
- apply nullable price fix to subscriptions ([#234](https://github.com/UnidyID/unidy-sdk/issues/234)) ([5255d68](https://github.com/UnidyID/unidy-sdk/commit/5255d68b0c2281ecf47f770ce586aa8460839eb0))
- button styling ([#241](https://github.com/UnidyID/unidy-sdk/issues/241)) ([a8ab28e](https://github.com/UnidyID/unidy-sdk/commit/a8ab28ea1ffdc862fcf8952c144191964bf9fea1))
- **ci:** update bun to 1.3.9 and fix workspace filter glob ([#224](https://github.com/UnidyID/unidy-sdk/issues/224)) ([ba97fbb](https://github.com/UnidyID/unidy-sdk/commit/ba97fbbe6766f253f2f4fcd06a0857543c92c9e6))
- handle account_locked and account_unconfirmed sign-in errors ([#233](https://github.com/UnidyID/unidy-sdk/issues/233)) ([14a2917](https://github.com/UnidyID/unidy-sdk/commit/14a2917633b68a8bc6808ebef134328d35258ae4))
- phone validation rejecting valid numbers ([#220](https://github.com/UnidyID/unidy-sdk/issues/220)) ([d7fc3f6](https://github.com/UnidyID/unidy-sdk/commit/d7fc3f6b3ead3a79f60d2a1522c1558963ace7a5))
- tickets SDK breaking cause of price being NULL ([#219](https://github.com/UnidyID/unidy-sdk/issues/219)) ([62036fd](https://github.com/UnidyID/unidy-sdk/commit/62036fd65d1042e52ed830d69b312d9cdd5240e8))

## [1.3.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.2.0...@unidy.io/sdk-v1.3.0) (2026-02-20)

### Features

- [UD-2055] Recover auth step after reload/new tab + add back button to navigate previous step ([#194](https://github.com/UnidyID/unidy-sdk/issues/194)) ([04991e9](https://github.com/UnidyID/unidy-sdk/commit/04991e9e321281376b9d05a296ec9a68ee89f1ee))
- [UD-2127] captcha in SDK ([#204](https://github.com/UnidyID/unidy-sdk/issues/204)) ([507cd60](https://github.com/UnidyID/unidy-sdk/commit/507cd60c34718de9f145aa439f9bd26d7c5d9bf3))
- [UD-2129] OAuth consent flow components ([#190](https://github.com/UnidyID/unidy-sdk/issues/190)) ([cda924e](https://github.com/UnidyID/unidy-sdk/commit/cda924ebd68f9e1c44bfb6f358c5f88c9aa3d63c))
- [UD-2142] partial update for user ([#169](https://github.com/UnidyID/unidy-sdk/issues/169)) ([22e1a45](https://github.com/UnidyID/unidy-sdk/commit/22e1a45b8416385b2ec88e60e63e0924c837c233))
- Add brand connect flow for SDK login ([#191](https://github.com/UnidyID/unidy-sdk/issues/191)) ([24ef87a](https://github.com/UnidyID/unidy-sdk/commit/24ef87ad6861a576b69dde2c1ab3bd3630a4d3af))
- add conventional commits and semantic versioning to generate a CHANGELOG ([#150](https://github.com/UnidyID/unidy-sdk/issues/150)) ([4316308](https://github.com/UnidyID/unidy-sdk/commit/4316308d004ce9c0076ada918f3c835ee796d75d))
- **profile:** add autosave with field-level save indicators ([#175](https://github.com/UnidyID/unidy-sdk/issues/175)) ([3c263fc](https://github.com/UnidyID/unidy-sdk/commit/3c263fc5c22ff0c5f342e9fb41702f1705dbafaa))
- react sdk - alpha version ([#205](https://github.com/UnidyID/unidy-sdk/issues/205)) ([70c8240](https://github.com/UnidyID/unidy-sdk/commit/70c8240bcd2fe213d9d8aaeaed7ddf8f9c8a1ca5))
- registration components in sdk ([#203](https://github.com/UnidyID/unidy-sdk/issues/203)) ([bcc1b3f](https://github.com/UnidyID/unidy-sdk/commit/bcc1b3f6e551bc9cff6ea8b71fbfeadc13efe4d0))


### Bug Fixes

- [UD-2159] send X-ID-Token header on logout ([#200](https://github.com/UnidyID/unidy-sdk/issues/200)) ([7d1c2a3](https://github.com/UnidyID/unidy-sdk/commit/7d1c2a34e9459c70c448c2af24f119bdd45c6e67))
- [UD-2159] store refresh_token in localStorage and send via request body ([#179](https://github.com/UnidyID/unidy-sdk/issues/179)) ([2dd13b2](https://github.com/UnidyID/unidy-sdk/commit/2dd13b26073e34bbf1e531fbc569315140b47404))
- date formatting breaking with new nested helper ([22e205a](https://github.com/UnidyID/unidy-sdk/commit/22e205ab1604088cf03e94bd676c73b227ea0e4e))
- include docs and license in npm package ([#201](https://github.com/UnidyID/unidy-sdk/issues/201)) ([3d76f0e](https://github.com/UnidyID/unidy-sdk/commit/3d76f0e4d6269075cd7c9d21f6d834baf6a450cb))
- persist step history for back button after page reload ([#198](https://github.com/UnidyID/unidy-sdk/issues/198)) ([4d2b23b](https://github.com/UnidyID/unidy-sdk/commit/4d2b23be439f26501ee998187297d88210c4181f))

## [1.2.0](https://github.com/UnidyID/unidy-sdk/compare/@unidy.io/sdk-v1.1.10...@unidy.io/sdk-v1.2.0) (2026-02-02)

### Features

- [UD-1931] add Sentry to SDK ([#80](https://github.com/UnidyID/unidy-sdk/issues/80)) ([907ea4a](https://github.com/UnidyID/unidy-sdk/commit/907ea4ac7162274508911890b1b6d9e30f4ecf07))
- [UD-1996] let unidyConfig check for active session on baseUrl ([#136](https://github.com/UnidyID/unidy-sdk/issues/136)) ([0c58242](https://github.com/UnidyID/unidy-sdk/commit/0c58242fa32ab0e1e9456ba470b693263091ee85))
- [UD-2002] I18n and added translations ([#91](https://github.com/UnidyID/unidy-sdk/issues/91)) ([eee85ad](https://github.com/UnidyID/unidy-sdk/commit/eee85adefd8a93b55b4a4c8c037b7ee2ac8621f4))
- [UD-2148] support for additional fields in newsletter form ([#165](https://github.com/UnidyID/unidy-sdk/issues/165)) ([95ca937](https://github.com/UnidyID/unidy-sdk/commit/95ca9371c0af00134f8d304fd3f83ca060ef73ea))
- add conventional commits and semantic versioning to generate a CHANGELOG ([#150](https://github.com/UnidyID/unidy-sdk/issues/150)) ([4316308](https://github.com/UnidyID/unidy-sdk/commit/4316308d004ce9c0076ada918f3c835ee796d75d))
- add fr, it, nl_be & ro ([#122](https://github.com/UnidyID/unidy-sdk/issues/122)) ([2610f1b](https://github.com/UnidyID/unidy-sdk/commit/2610f1b22a9837d708a520098a132173a7aae129))
- add slot to logout button ([#140](https://github.com/UnidyID/unidy-sdk/issues/140)) ([6a94870](https://github.com/UnidyID/unidy-sdk/commit/6a948704bb6964cedf61e02614d0b74ed372b3a9))
- extract HasSlotContent mixin for slot content detection ([#185](https://github.com/UnidyID/unidy-sdk/issues/185)) ([3ed1754](https://github.com/UnidyID/unidy-sdk/commit/3ed175487189ee827d85a75b838ec47fbbd6bb31))
- only run sentry on Prod environments ([#87](https://github.com/UnidyID/unidy-sdk/issues/87)) ([9f40c8a](https://github.com/UnidyID/unidy-sdk/commit/9f40c8afaea4fa68e4f7969068efc638144a58a5))
- rename auth-provider ([6b09f87](https://github.com/UnidyID/unidy-sdk/commit/6b09f87287ccd3302f78bc4b54c68c6f53898f1e))
- unified logger ([#108](https://github.com/UnidyID/unidy-sdk/issues/108)) ([f2f2e62](https://github.com/UnidyID/unidy-sdk/commit/f2f2e62299dc6ba82eca717224b3b4824b2c1e3c))


### Bug Fixes

- [UD-2161] missing fields flow ([#173](https://github.com/UnidyID/unidy-sdk/issues/173)) ([5d001fa](https://github.com/UnidyID/unidy-sdk/commit/5d001fa00f739b4ad5065d48f3e90b8f0c69f90c))
- initial FOUC while loading ([#86](https://github.com/UnidyID/unidy-sdk/issues/86)) ([454512f](https://github.com/UnidyID/unidy-sdk/commit/454512fa10ba01bafbdf4af53b96dfea0fe0be3f))
- only fetch profile when authenticated ([#134](https://github.com/UnidyID/unidy-sdk/issues/134)) ([19642a7](https://github.com/UnidyID/unidy-sdk/commit/19642a77eba41ec9f5505d1c21482373d4914119))
- optional does not include null ([#159](https://github.com/UnidyID/unidy-sdk/issues/159)) ([d464253](https://github.com/UnidyID/unidy-sdk/commit/d46425341866da43f0e2637563dbf948e154e31c))
