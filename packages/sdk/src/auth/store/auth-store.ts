import { createStore } from "@stencil/store";
import { jwtDecode } from "jwt-decode";
import { unidyState } from "../../shared/store/unidy-store";
import type { Brand, LoginOptions, RequiredFieldsResponse } from "../api/auth";
import { Auth, DEFAULT_TOKEN_EXPIRATION_BUFFER_SECONDS } from "../auth";
import type { SigninRoot } from "../components/signin-root/signin-root";

export type AuthStep =
  | "email"
  | "verification"
  | "magic-code"
  | "connect-brand"
  | "missing-fields"
  | "reset-password"
  | "registration"
  | "single-login"
  | "unconfirmed"
  | "invited";

interface PersistedBrands {
  sid: string | null;
  brands: Brand[];
}

export interface AuthState {
  step: AuthStep;
  initialStep: AuthStep;
  sid: string | null;
  email: string;
  password: string;

  magicCodeStep: null | "requested" | "sent";
  resetPassword: {
    step: null | "requested" | "sent" | "completed";
    token: string | null;
    newPassword: string;
    passwordConfirmation: string;
  };
  invitation: {
    token: string | null;
    newPassword: string;
    passwordConfirmation: string;
  };
  missingRequiredFields?: RequiredFieldsResponse["fields"];
  availableLoginOptions: LoginOptions | null;
  /** Brands the user is connected to that this API key is authorized for, current brand first. */
  brands: Brand[];

  loading: boolean;
  errors: Record<"email" | "password" | "magicCode" | "resetPassword" | "invitation" | "passkey", string | null>;
  globalErrors: Record<string, string | null>;

  enableResendAfter: number;

  authenticated: boolean;
  token: string | null;
  refreshToken: string | null;
  backendSignedIn: boolean;

  // recovery and navigation related state
  _pendingRecoveryStep: AuthStep | null;
  _stepHistory: AuthStep[];
  _initialStep: AuthStep | null;
}

const SESSION_KEYS = {
  SID: "unidy_signin_id",
  TOKEN: "unidy_token",
  REFRESH_TOKEN: "unidy_refresh_token",
  EMAIL: "unidy_email",
  STEP: "unidy_step",
  STEP_HISTORY: "unidy_step_history",
  LOGIN_OPTIONS: "unidy_login_options",
  MAGIC_CODE_STEP: "unidy_magic_code_step",
  BRANDS: "unidy_brands",
} as const;

const saveToStorage = (storage: Storage, key: string, value: string | null) => {
  if (value) {
    storage.setItem(key, value);
  } else {
    storage.removeItem(key);
  }
};

const loadJsonFromStorage = <T>(storage: Storage, key: string): T | null => {
  const value = storage.getItem(key);
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const saveJsonToStorage = <T>(storage: Storage, key: string, value: T | null) => {
  if (value) {
    storage.setItem(key, JSON.stringify(value));
  } else {
    storage.removeItem(key);
  }
};

const isUsableJwt = (token: string): boolean => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    return typeof exp === "number" && exp > Date.now() / 1000 + DEFAULT_TOKEN_EXPIRATION_BUFFER_SECONDS;
  } catch {
    return false;
  }
};

const RECOVERABLE_STEPS: AuthStep[] = ["verification", "magic-code", "missing-fields"];

const isRecoverableStep = (step: AuthStep | undefined): step is AuthStep => {
  return step !== undefined && RECOVERABLE_STEPS.includes(step);
};

const emptyFieldErrors = (): AuthState["errors"] => ({
  email: null,
  password: null,
  magicCode: null,
  resetPassword: null,
  invitation: null,
  passkey: null,
});

/**
 * Auth state as a page load restores it from what is stored right now. `@stencil/store` calls this
 * on every `reset()` as well, so in-memory state always matches storage after a reset: clear the
 * stored session first, or the reset brings it back.
 */
const loadState = (): AuthState => {
  const storedStep = localStorage.getItem(SESSION_KEYS.STEP) as AuthStep | null;
  const storedStepHistory = loadJsonFromStorage<AuthStep[]>(localStorage, SESSION_KEYS.STEP_HISTORY);
  const storedLoginOptions = loadJsonFromStorage<LoginOptions>(localStorage, SESSION_KEYS.LOGIN_OPTIONS);
  const storedSid = localStorage.getItem(SESSION_KEYS.SID);
  const storedBrands = loadJsonFromStorage<PersistedBrands>(localStorage, SESSION_KEYS.BRANDS);

  // Brands describe one specific sign-in, so they are only restored while that sign-in is being
  // resumed - never for a fresh lookup or a redirect that started a new one.
  const recoverableBrands = isRecoverableStep(storedStep) && storedBrands?.sid && storedBrands.sid === storedSid ? storedBrands.brands : [];

  return {
    step: undefined,
    initialStep: "email",
    email: localStorage.getItem(SESSION_KEYS.EMAIL) ?? "",
    password: "",
    magicCodeStep: localStorage.getItem(SESSION_KEYS.MAGIC_CODE_STEP) as AuthState["magicCodeStep"],
    resetPassword: {
      step: null,
      token: null,
      newPassword: "",
      passwordConfirmation: "",
    },
    invitation: {
      token: null,
      newPassword: "",
      passwordConfirmation: "",
    },
    sid: storedSid,
    loading: false,
    errors: emptyFieldErrors(),
    globalErrors: {},
    enableResendAfter: 0,
    authenticated: false,
    missingRequiredFields: undefined,
    availableLoginOptions: storedLoginOptions ?? {
      magic_link: false,
      password: false,
      social_logins: [],
      passkey: true,
    },
    brands: recoverableBrands,
    token: sessionStorage.getItem(SESSION_KEYS.TOKEN),
    refreshToken: localStorage.getItem(SESSION_KEYS.REFRESH_TOKEN),
    backendSignedIn: false,

    _pendingRecoveryStep: isRecoverableStep(storedStep) ? storedStep : null,
    _stepHistory: isRecoverableStep(storedStep) && storedStepHistory ? storedStepHistory : [],
    _initialStep: null,
  };
};

const store = createStore<AuthState>(loadState);
const { state, reset } = store;

const authStoreOnChange: <K extends keyof AuthState>(prop: K, cb: (value: AuthState[K]) => void) => () => void = store.onChange;

class AuthStore {
  private rootComponentRef: SigninRoot | null = null;

  setRootComponentRef(ref: SigninRoot) {
    this.rootComponentRef = ref;
  }

  getRootComponentRef() {
    return this.rootComponentRef;
  }

  get state() {
    return state;
  }

  setInitialStep(step: AuthStep) {
    state.initialStep = step;
    if (state._initialStep === null) {
      state._initialStep = step;
    }
    if (state.step === undefined) {
      state.step = step;
    }
  }

  setEmail(email: string) {
    state.email = email;
    state.errors.email = null;
    saveToStorage(localStorage, SESSION_KEYS.EMAIL, email);
  }

  setPassword(password: string) {
    state.password = password;
    state.errors.password = null;
  }

  setMissingFields(fields: RequiredFieldsResponse["fields"]) {
    state.missingRequiredFields = fields;
  }

  setLoginOptions(availableLoginOptions: LoginOptions) {
    state.availableLoginOptions = availableLoginOptions;
    saveJsonToStorage(localStorage, SESSION_KEYS.LOGIN_OPTIONS, availableLoginOptions);
  }

  setBrands(brands: Brand[]) {
    state.brands = brands;
    saveJsonToStorage(localStorage, SESSION_KEYS.BRANDS, brands.length > 0 ? { sid: state.sid, brands } : null);
  }

  /** The brand matching the host the SDK is pointed at, if the user is connected to it. */
  get currentBrand(): Brand | null {
    return state.brands.find((brand) => brand.current) ?? null;
  }

  /** Brands the user can switch to — everything except the one they are already on. */
  get otherBrands(): Brand[] {
    return state.brands.filter((brand) => !brand.current);
  }

  setLoading(loading: boolean) {
    state.loading = loading;
  }

  setFieldError(field: "email" | "password" | "magicCode" | "resetPassword" | "invitation" | "passkey", error: string | null) {
    if (error === "connection_failed") {
      unidyState.backendConnected = false;
      return;
    }

    if (
      error === Auth.Errors.general.SIGN_IN_NOT_FOUND ||
      error === Auth.Errors.general.SIGN_IN_ALREADY_PROCESSED ||
      error === Auth.Errors.general.SIGN_IN_EXPIRED
    ) {
      const email = state.email;
      this.reset();
      state.email = email;
      saveToStorage(localStorage, SESSION_KEYS.EMAIL, email);
      return;
    }

    state.errors = { ...state.errors, [field]: error };
  }

  setGlobalError(key: string, error: string | null) {
    if (!this.handleGeneralError(error)) return;
    state.globalErrors = { ...state.globalErrors, [key]: error };
  }

  private handleGeneralError(error: string | null): boolean {
    if (!error) return true;

    if (error === "connection_failed") {
      unidyState.backendConnected = false;
      return false;
    }

    if (
      error === Auth.Errors.general.SIGN_IN_NOT_FOUND ||
      error === Auth.Errors.general.SIGN_IN_ALREADY_PROCESSED ||
      error === Auth.Errors.general.SIGN_IN_EXPIRED
    ) {
      // Preserve email so user can retry without re-entering
      const email = state.email;
      this.reset();
      state.email = email;
      saveToStorage(localStorage, SESSION_KEYS.EMAIL, email);
      return false;
    }

    this.rootComponentRef?.onError(error);
    return true;
  }

  clearFieldError(field: "email" | "password" | "magicCode" | "resetPassword" | "invitation" | "passkey") {
    state.errors = { ...state.errors, [field]: null } as Record<
      "email" | "password" | "magicCode" | "resetPassword" | "invitation" | "passkey",
      string | null
    >;
  }

  clearErrors() {
    state.errors = emptyFieldErrors();
    state.globalErrors = {};
  }

  setStep(step: AuthStep, addToHistory = true) {
    if (addToHistory && state.step !== undefined && state.step !== step) {
      state._stepHistory = [...state._stepHistory, state.step];
    }

    state.step = step;

    if (isRecoverableStep(step)) {
      saveToStorage(localStorage, SESSION_KEYS.STEP, step);
      saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, state._stepHistory);
    } else {
      saveToStorage(localStorage, SESSION_KEYS.STEP, null);
      saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, null);
    }
  }

  setSignInId(signInId: string) {
    // A social-auth redirect can start a new sign-in without a fresh lookup, which would otherwise
    // leave the previous one's brands on display.
    if (state.sid !== signInId) this.setBrands([]);

    state.sid = signInId;
    saveToStorage(localStorage, SESSION_KEYS.SID, signInId);
  }

  setBackendSignedIn(backendSignedIn: boolean) {
    state.backendSignedIn = backendSignedIn;
  }

  setToken(token: string) {
    state.token = token;
    saveToStorage(sessionStorage, SESSION_KEYS.TOKEN, token);
    this.setAuthenticated(!!token);
  }

  setRefreshToken(refreshToken: string | null) {
    state.refreshToken = refreshToken;
    saveToStorage(localStorage, SESSION_KEYS.REFRESH_TOKEN, refreshToken);
  }

  /** Refresh token as persisted in localStorage — may be newer than in-memory state when another SDK copy or tab rotated it. */
  getPersistedRefreshToken(): string | null {
    return localStorage.getItem(SESSION_KEYS.REFRESH_TOKEN);
  }

  /**
   * Adopts tokens persisted by a concurrent refresh (another SDK copy or tab) into in-memory state.
   * The access token only exists here for a same-tab SDK copy — sessionStorage is per-tab, so a
   * cross-tab rotation leaves it absent (or expired) and only the refresh token is adopted.
   *
   * @returns whether a still-valid access token was adopted.
   */
  syncPersistedTokens(): boolean {
    const sid = localStorage.getItem(SESSION_KEYS.SID);
    if (sid) state.sid = sid;

    state.refreshToken = localStorage.getItem(SESSION_KEYS.REFRESH_TOKEN);

    const token = sessionStorage.getItem(SESSION_KEYS.TOKEN);
    if (token && isUsableJwt(token)) {
      state.token = token;
      this.setAuthenticated(true);
      return true;
    }

    return false;
  }

  setEnableResendAfter(seconds: number) {
    state.enableResendAfter = seconds;
  }

  setMagicCodeStep(step: null | "requested" | "sent") {
    state.magicCodeStep = step;
    saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, step);
  }

  setResetPasswordStep(step: null | "requested" | "sent" | "completed") {
    state.resetPassword = { ...state.resetPassword, step };
  }

  setResetToken(token: string | null) {
    state.resetPassword = { ...state.resetPassword, token };
  }

  setNewPassword(password: string) {
    state.resetPassword = { ...state.resetPassword, newPassword: password };
  }

  setConfirmPassword(password: string) {
    state.resetPassword = { ...state.resetPassword, passwordConfirmation: password };
  }

  updateResetPassword(updates: Partial<AuthState["resetPassword"]>) {
    state.resetPassword = { ...state.resetPassword, ...updates };
  }

  setInvitationToken(token: string | null) {
    state.invitation = { ...state.invitation, token };
  }

  updateInvitation(updates: Partial<AuthState["invitation"]>) {
    state.invitation = { ...state.invitation, ...updates };
  }

  setAuthenticated(authenticated: boolean) {
    state.authenticated = authenticated;

    if (authenticated) {
      // Clear stale sign-in flow tracking so it cannot be recovered on the next page load
      state._pendingRecoveryStep = null;
      state._stepHistory = [];
      state.invitation = { token: null, newPassword: "", passwordConfirmation: "" };
      saveToStorage(localStorage, SESSION_KEYS.STEP, null);
      saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, null);
      saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, null);
    } else {
      state.token = null;
      state.refreshToken = null;
      state.sid = null;
    }
  }

  reset() {
    // Storage first: the store reset rebuilds state from it (see loadState).
    saveToStorage(localStorage, SESSION_KEYS.SID, null);
    saveToStorage(localStorage, SESSION_KEYS.EMAIL, null);
    saveToStorage(localStorage, SESSION_KEYS.REFRESH_TOKEN, null);
    saveToStorage(sessionStorage, SESSION_KEYS.TOKEN, null);

    // recovery-related storage
    saveToStorage(localStorage, SESSION_KEYS.STEP, null);
    saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, null);
    saveToStorage(localStorage, SESSION_KEYS.LOGIN_OPTIONS, null);
    saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, null);
    saveToStorage(localStorage, SESSION_KEYS.BRANDS, null);

    reset();
  }

  getPendingRecoveryStep(): AuthStep | null {
    return state._pendingRecoveryStep;
  }

  applyRecoveryStep(): boolean {
    const pendingStep = state._pendingRecoveryStep;
    if (!pendingStep || !state.sid) {
      this.clearPendingRecovery();
      return false;
    }

    // _stepHistory is already loaded from localStorage in initialState
    state.step = pendingStep;
    state._pendingRecoveryStep = null;
    return true;
  }

  clearPendingRecovery() {
    state._pendingRecoveryStep = null;
    saveToStorage(localStorage, SESSION_KEYS.STEP, null);
    saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, null);
    saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, null);
  }

  canGoBack(): boolean {
    return state._stepHistory.length > 0;
  }

  goBack(): boolean {
    if (state._stepHistory.length === 0) {
      return false;
    }

    const currentStep = state.step;
    const previousStep = state._stepHistory[state._stepHistory.length - 1];
    state._stepHistory = state._stepHistory.slice(0, -1);

    this.setStep(previousStep, false);

    // clear errors when going back
    this.clearErrors();

    // Clear magic code state when leaving magic-code step so a fresh request happens on re-entry
    if (currentStep === "magic-code") {
      state.magicCodeStep = null;
      saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, null);
    }

    return true;
  }

  restart() {
    const initialStep = state._initialStep ?? "email";

    // Preserve user context for convenience
    const email = state.email;
    const loginOptions = state.availableLoginOptions;

    // Storage first: the store reset rebuilds state from it (see loadState).
    saveToStorage(localStorage, SESSION_KEYS.SID, null);
    saveToStorage(localStorage, SESSION_KEYS.REFRESH_TOKEN, null);
    saveToStorage(sessionStorage, SESSION_KEYS.TOKEN, null);
    saveToStorage(localStorage, SESSION_KEYS.STEP, null);
    saveJsonToStorage(localStorage, SESSION_KEYS.STEP_HISTORY, null);
    saveToStorage(localStorage, SESSION_KEYS.MAGIC_CODE_STEP, null);
    reset();

    state.email = email;
    saveToStorage(localStorage, SESSION_KEYS.EMAIL, email);

    state.availableLoginOptions = loginOptions;
    saveJsonToStorage(localStorage, SESSION_KEYS.LOGIN_OPTIONS, loginOptions);

    state.step = initialStep;
    state._initialStep = initialStep;
    state._stepHistory = [];
    state._pendingRecoveryStep = null;
  }
}

export const authStore = new AuthStore();
export { authStoreOnChange as onChange, state as authState };
