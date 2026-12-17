import { Component, Event, type EventEmitter, h, Method, Prop, State } from "@stencil/core";
import { newsletterStore } from "../../../newsletter/store/newsletter-store";
import { type ProfileNode, type ProfileRaw, state as profileState } from "../../../profile/store/profile-store";
import { onChange as onRegistrationChange, registrationState, registrationStore } from "../../../registration/store/registration-store";
import { UnidyComponent } from "../../base/component";
import { type ComponentContext, detectContext, findParentProfile } from "../../context-utils";
import { ConsentCheckbox } from "./components/ConsentCheckbox";
import { Input } from "./components/Input";
import { MultiSelect, type MultiSelectOption } from "./components/MultiSelect";
import { RadioGroup, type RadioOption } from "./components/RadioGroup";
import { type Option, Select } from "./components/Select";
import { Textarea } from "./components/Textarea";
import { isConsentGiven } from "./field-helpers";

// Consent checkboxes store `true` (given) or `null` (not given), every other type stores strings
type FieldValue = string | string[] | boolean | null;

@Component({
  tag: "u-raw-field",
  shadow: false,
})
export class RawField extends UnidyComponent() {
  @Prop() required = false;
  @Prop() readonlyPlaceholder = "";
  @Prop() countryCodeDisplayOption?: "icon" | "label" = "label";
  /** Error message shown when phone number validation fails. Defaults to the translated `errors.invalid_phone`. */
  @Prop() invalidPhoneMessage?: string;
  @Prop({ attribute: "class-name" }) componentClassName?: string;

  @Prop() field!: string;
  @Prop() value?: string | string[];
  @Prop() checked?: boolean;
  @Prop() disabled?: boolean;
  @Prop() tooltip?: string;
  /**
   * The input type: `text`, `email`, `tel`, `password`, `number`, `date`, `radio`, `textarea`, `select`, `checkbox`
   * (multi-select) or `consent_checkbox` (a single checkbox that stores `true` when checked and `null` when unchecked).
   * Unknown types render as `text`.
   */
  @Prop() type!: string;
  /** Text rendered next to the checkbox of a `consent_checkbox`; clicking it toggles the checkbox. Without it, label the checkbox yourself. */
  @Prop() label?: string;
  /** Hides the `label` of a `consent_checkbox` and uses it as the checkbox's accessible name (`aria-label`) instead. */
  @Prop() hideLabel = false;
  @Prop() placeholder?: string;
  @Prop() options?: string | Option[];
  @Prop() emptyOption = false;
  @Prop() attrName?: string;
  @Prop() radioOptions?: RadioOption[];
  @Prop() multiSelectOptions?: MultiSelectOption[];
  @Prop() specificPartKey?: string;
  @Prop() ariaDescribedBy = "";
  @Prop() pattern?: string;
  @Prop() patternErrorMessage?: string;
  /** Custom validation function. Returns { valid: boolean, message?: string }. Not called for consent checkboxes. */
  @Prop() validationFunc?: (value: string | string[]) => { valid: boolean; message?: string };

  /**
   * Emitted when the user presses Enter (or Cmd/Ctrl+Enter in textareas) to submit the field value.
   * In a profile it is also emitted when a consent checkbox changes to a valid value, so autosave stores it right away.
   */
  @Event({ bubbles: true, composed: true }) uFieldSubmit!: EventEmitter<{ field: string }>;

  @State() selected?: FieldValue;
  // Slotted-component workaround: store changes don't trigger re-renders via reactive tracking alone.
  @State() private renderTrigger = 0;

  private unsubscribers: (() => void)[] = [];
  private parentProfile: HTMLUProfileElement | null = null;
  private lastFocusedError: string | undefined;

  connectedCallback() {
    // Re-render when registration errors change so componentDidRender can handle focus (slotted component workaround).
    this.unsubscribers.push(
      onRegistrationChange("errors", () => {
        this.renderTrigger++;
      }),
    );

    // Subscribe to password changes so the confirmation field re-validates when the password changes
    if (this.field === "password_confirmation") {
      this.unsubscribers.push(
        onRegistrationChange("password", () => {
          if (this.context === "registration" && registrationState.passwordConfirmation) {
            this.onInputField(registrationState.passwordConfirmation);
          }
        }),
      );
    }
  }

  disconnectedCallback() {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.parentProfile?.unregisterField(this.field);
    this.parentProfile = null;
  }

  private get context(): ComponentContext | null {
    return detectContext(this.element);
  }

  private readStore(fieldName: string): FieldValue | undefined {
    if (!fieldName) return;

    switch (this.context) {
      case "newsletter":
        return this.readNewsletterStore(fieldName);
      case "registration":
        return this.readRegistrationStore(fieldName);
      default:
        return this.readProfileStore(fieldName);
    }
  }

  private readProfileStore(fieldName: string): FieldValue | undefined {
    const data: ProfileRaw = profileState.data;

    if (!data) return;

    let field: ProfileNode | undefined;

    if (fieldName.startsWith("custom_attributes.")) {
      const key = fieldName.replace("custom_attributes.", "");
      field = data.custom_attributes?.[key];
    } else {
      field = data[fieldName];
    }

    if (!field) return;

    if (field.radio_options) {
      const checkedOption = field.radio_options.find((option: RadioOption) => option.checked);

      const checkedValue = checkedOption?.value ?? field.value ?? "";

      return String(checkedValue);
    }

    if (field.type === "checkbox") {
      return Array.isArray(field.value) ? field.value : [];
    }

    return field.value;
  }

  private readNewsletterStore(fieldName: string): FieldValue | undefined {
    const field = newsletterStore.state.additionalFields[fieldName];
    return field?.value;
  }

  private readRegistrationStore(fieldName: string): string | undefined | string[] {
    if (fieldName === "email") {
      return registrationState.email || "";
    }

    if (fieldName === "password") {
      return registrationState.password || "";
    }

    if (fieldName === "password_confirmation") {
      return registrationState.passwordConfirmation || "";
    }

    if (fieldName.startsWith("custom_attributes.")) {
      const key = fieldName.replace("custom_attributes.", "");
      if (!(key in registrationState.customAttributes)) return undefined;
      const value = registrationState.customAttributes[key];
      return value != null ? String(value) : "";
    }

    if (!(fieldName in registrationState.profileData)) return undefined;
    const value = registrationState.profileData[fieldName];
    return value != null ? String(value) : "";
  }

  private writeStore(fieldName: string, value: FieldValue) {
    if (!fieldName) return;

    switch (this.context) {
      case "newsletter":
        this.writeNewsletterStore(fieldName, value);
        break;
      case "registration":
        this.writeRegistrationStore(fieldName, value);
        break;
      default:
        this.writeProfileStore(fieldName, value);
        break;
    }
  }

  private writeProfileStore(fieldName: string, value: FieldValue) {
    const data: ProfileRaw = profileState.data;
    if (!data) return;

    const isCustomAttribute = fieldName.startsWith("custom_attributes.");
    const key = isCustomAttribute ? fieldName.replace("custom_attributes.", "") : fieldName;

    if (isCustomAttribute) {
      const field = data.custom_attributes?.[key];
      profileState.data = {
        ...data,
        custom_attributes: {
          ...data.custom_attributes,
          [key]: { ...field, value },
        },
      };
    } else {
      const field = data[key];
      profileState.data = { ...data, [key]: { ...field, value } };
    }
  }

  private writeNewsletterStore(fieldName: string, value: FieldValue) {
    const data = newsletterStore.state.additionalFields;
    newsletterStore.state.additionalFields = {
      ...data,
      [fieldName]: { ...data[fieldName], value },
    };
  }

  private writeRegistrationStore(fieldName: string, value: FieldValue) {
    // Consent values stay `true`/`null` so the server receives a boolean rather than a string
    const storeValue = Array.isArray(value) ? value.join(",") : value;

    if (typeof storeValue === "string") {
      if (fieldName === "email") {
        registrationStore.setEmail(storeValue);
        return;
      }

      if (fieldName === "password") {
        registrationStore.setPassword(storeValue);
        return;
      }

      if (fieldName === "password_confirmation") {
        registrationStore.setPasswordConfirmation(storeValue);
        return;
      }
    }

    if (fieldName.startsWith("custom_attributes.")) {
      const key = fieldName.replace("custom_attributes.", "");
      registrationStore.setCustomAttribute(key, storeValue);
      return;
    }

    registrationStore.setProfileField(fieldName, storeValue);
  }

  private getErrors(): Record<string, string> {
    switch (this.context) {
      case "newsletter":
        return newsletterStore.state.additionalFieldErrors;
      case "registration":
        return registrationState.errors as Record<string, string>;
      default:
        return profileState.errors;
    }
  }

  private setErrors(errors: Record<string, string>) {
    switch (this.context) {
      case "newsletter":
        newsletterStore.state.additionalFieldErrors = errors;
        break;
      case "registration": {
        // Clear fields that were removed from the errors object, then set remaining ones
        const currentErrors = registrationState.errors as Record<string, string>;
        for (const field of Object.keys(currentErrors)) {
          if (!(field in errors)) {
            registrationStore.clearFieldError(field);
          }
        }
        for (const [field, error] of Object.entries(errors)) {
          if (error) {
            registrationStore.setFieldError(field, error);
          } else {
            registrationStore.clearFieldError(field);
          }
        }
        break;
      }
      default:
        profileState.errors = errors;
        break;
    }
  }

  private runExternalValidator(value: string | string[]) {
    if (this.validationFunc) {
      try {
        return this.validationFunc(value);
      } catch (e) {
        this.logger.error("External validator (validationFunc) threw an error:", e);
        return null;
      }
    }
  }

  /** The selected values of a checkbox field. A registration stores them as one comma-separated string, a profile as an array. */
  private readMultiValues(): string[] {
    const value = this.readStore(this.field);
    if (Array.isArray(value)) return value;
    return typeof value === "string" && value !== "" ? value.split(",") : [];
  }

  private clearFieldError() {
    if (!this.getErrors()[this.field]) return;
    const { [this.field]: _cleared, ...remainingErrors } = this.getErrors();
    this.setErrors(remainingErrors);
  }

  private isEmptyValue(value: FieldValue | undefined): boolean {
    return value === undefined || value === null || value === "";
  }

  /**
   * Checks the `required` rule against the field's current value (including a value that was never typed, e.g. an untouched field),
   * shows `field_required` on an empty field and resolves to whether the field passed. Other rules (`pattern`, `validationFunc`) are
   * not run here, so an untouched optional field is never flagged, and an error the field already shows is kept.
   */
  @Method()
  async validateRequired(): Promise<boolean> {
    if (!this.required || this.disabled) {
      return true;
    }

    if (this.getErrors()[this.field]) {
      return false;
    }

    if (!this.isEmptyValue(this.readStore(this.field))) {
      return true;
    }

    const displayedDefault = this.displayedSelectDefault();
    if (displayedDefault !== undefined) {
      this.writeStore(this.field, displayedDefault);
      this.selected = displayedDefault;
      return true;
    }

    this.setErrors({ ...this.getErrors(), [this.field]: "field_required" });
    return false;
  }

  /** A `select` without an empty option shows its first option even though nothing was stored: that is the value the user sees and submits. */
  private displayedSelectDefault(): string | undefined {
    if (this.type !== "select" || this.emptyOption) return undefined;
    return this.getNormalizedOptions().find((option) => option.value !== "--")?.value;
  }

  private validateValue(value: FieldValue): { valid: boolean; message: string } {
    if (this.required && this.isEmptyValue(value)) {
      return { valid: false, message: "field_required" };
    }

    if (this.pattern && typeof value === "string") {
      // NOTE: This component receives `pattern` as an HTML attribute string (e.g. pattern="^(?=.*[0-9]).{8,}$").
      // When callers set this attribute in Astro JSX string literals, escape sequences like \d and \w are silently
      // dropped by the JavaScript compiler (string literals treat \d as 'd', \w as 'w', etc.).
      // Always use character classes in pattern strings: [0-9] instead of \d, [a-zA-Z0-9_] instead of \w, etc.
      const regex = new RegExp(this.pattern);
      if (!regex.test(value)) {
        return { valid: false, message: this.patternErrorMessage || "invalid_format" };
      }
    }

    // validationFunc takes strings, so consent values (`true`/`null`) skip it
    const externalResult = typeof value === "boolean" || value === null ? undefined : this.runExternalValidator(value);

    if (externalResult && !externalResult.valid) {
      return { valid: false, message: externalResult.message || "invalid_input" };
    }

    if (this.type === "tel") {
      const phonePattern = /^\+?\d{4,15}$/;
      if (typeof value === "string" && value !== "" && !phonePattern.test(value)) {
        return { valid: false, message: this.invalidPhoneMessage || "invalid_phone" };
      }
    }

    // Password confirmation match validation (registration context only)
    if (this.context === "registration" && this.field === "password_confirmation" && typeof value === "string" && value !== "") {
      if (value !== registrationState.password) {
        return { valid: false, message: "passwords_do_not_match" };
      }
    }

    return { valid: true, message: "" };
  }

  private getNormalizedOptions(): Option[] {
    if (Array.isArray(this.options)) return this.options;

    // unidy-raw-field select-options prop can be a JSON string
    if (typeof this.options === "string") return JSON.parse(this.options);

    return [];
  }

  private countryIcon(countryCode: string, placeholder = "➖"): string {
    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return placeholder;
    }

    return Array.from(countryCode)
      .map((char) => String.fromCodePoint(0x1f1e6 + (char.charCodeAt(0) - "A".charCodeAt(0))))
      .join("");
  }

  private onMultiToggle = (optValue: string, checked: boolean) => {
    const currentValues = this.readMultiValues();
    let updatedValues: string[];
    if (checked) {
      updatedValues = currentValues.includes(optValue) ? currentValues : [...currentValues, optValue];
    } else {
      updatedValues = currentValues.filter((v) => v !== optValue);
    }

    this.selected = updatedValues;
    // TODO: validate multiselect if needed
    this.writeStore(this.field, updatedValues);

    if (updatedValues.length > 0) {
      this.clearFieldError();
    }
  };

  private onFocusField = () => {
    if (this.context !== "newsletter") {
      profileState.activeField = this.field;
    }
  };

  private onBlurField = (e: Event) => {
    // Reset so the same error can re-trigger focus if the user leaves the field and tries to submit again.
    this.lastFocusedError = undefined;

    if (this.context !== "newsletter") {
      profileState.activeField = null;
    }

    const input = e.target as HTMLInputElement | HTMLTextAreaElement;
    const val = input.value;

    const result = this.validateValue(val);
    const newErrors = { ...this.getErrors() };

    if (result.valid) {
      delete newErrors[this.field];
    } else {
      newErrors[this.field] = result.message;
    }

    this.setErrors(newErrors);
  };

  private onBlurSelect = () => {
    if (this.context !== "newsletter") {
      profileState.activeField = null;
    }
  };

  private clearFieldSavedState() {
    if (this.context !== "newsletter" && profileState.fieldSaveStates[this.field] === "saved") {
      profileState.fieldSaveStates = {
        ...profileState.fieldSaveStates,
        [this.field]: "idle",
      };
    }
  }

  private onInputField = (newValue: string) => {
    this.selected = newValue;
    this.clearFieldSavedState();

    const storeValue = this.type === "tel" ? newValue.replace(/\s/g, "") : newValue;
    const result = this.validateValue(storeValue);
    const newErrors = { ...this.getErrors() };

    if (result.valid) {
      delete newErrors[this.field];
      this.writeStore(this.field, storeValue);
    } else {
      newErrors[this.field] = result.message;
    }

    this.setErrors(newErrors);
  };

  private onChangeSelect = (newValue: string) => {
    this.selected = newValue;
    this.clearFieldSavedState();

    const result = this.validateValue(newValue);
    const newErrors = { ...this.getErrors() };

    if (result.valid) {
      delete newErrors[this.field];
      this.writeStore(this.field, newValue);
    } else {
      newErrors[this.field] = result.message;
    }

    this.setErrors(newErrors);
  };

  private onConsentChange = (given: boolean) => {
    const value = given ? true : null;
    this.selected = value;
    this.clearFieldSavedState();

    // Unlike text inputs, an invalid value is still stored: keeping `true` would submit a consent the user withdrew
    this.writeStore(this.field, value);

    const result = this.validateValue(value);
    const newErrors = { ...this.getErrors() };

    if (result.valid) {
      delete newErrors[this.field];
    } else {
      newErrors[this.field] = result.message;
    }

    this.setErrors(newErrors);

    // Profile autosave without a save-delay saves when the field loses focus, but Safari doesn't focus a clicked checkbox
    if (result.valid && this.context !== "registration" && this.context !== "newsletter") {
      this.uFieldSubmit.emit({ field: this.field });
    }
  };

  private onEnterSubmit = () => {
    if (!this.getErrors()[this.field]) {
      this.uFieldSubmit.emit({ field: this.field });
    }
  };

  componentWillLoad() {
    if (!this.field) throw new Error('u-raw-field: "field" is required.');
    if (!this.type) throw new Error('u-raw-field: "type" is required.');

    const allowed: Set<string> = new Set([
      "text",
      "email",
      "tel",
      "password",
      "number",
      "date",
      "radio",
      "textarea",
      "select",
      "checkbox",
      "consent_checkbox",
    ]);
    if (!allowed.has(this.type)) {
      this.type = "text";
    }

    const current = this.readStore(this.field);
    const isType =
      this.type === "text" ||
      this.type === "email" ||
      this.type === "tel" ||
      this.type === "password" ||
      this.type === "number" ||
      this.type === "date" ||
      this.type === "textarea" ||
      this.type === "select";

    const isUnset = current === undefined || current === null;
    if (isType && isUnset && typeof this.value === "string" && this.value !== "") {
      this.writeStore(this.field, this.value);
      this.selected = this.value;
    } else {
      this.selected = current;
    }

    // u-field (shadow: true) registers via its own host element which is in the light DOM.
    // u-raw-field inside u-field's shadow root cannot cross that boundary, so skip registration
    // there to avoid a no-op attempt. Standalone u-raw-field registers directly.
    if (this.context === "profile" && !this.element.closest("u-field")) {
      this.parentProfile = findParentProfile(this.element);
      this.parentProfile?.registerField(this.field);
    }
  }

  /** When several fields of a step fail at once, only the first one in document order takes focus, whichever renders first. */
  private hasEarlierFieldWithError(): boolean {
    const errors = this.getErrors();
    const scope: ParentNode = this.element.closest("u-registration-step") ?? document;
    for (const other of Array.from(scope.querySelectorAll("u-raw-field"))) {
      if (other === this.element) return false;
      if (other.field && errors[other.field]) return true;
    }
    return false;
  }

  componentDidRender() {
    const error = this.getErrors()?.[this.field];
    if (error && error !== this.lastFocusedError && !this.hasEarlierFieldWithError()) {
      const input = this.element.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${CSS.escape(this.field)}`);
      const activeEl = document.activeElement;
      const activeTag = activeEl?.tagName.toLowerCase() ?? "";
      // Don't steal focus from another interactive text field (e.g. user already clicked a different input).
      const isAnotherInput = ["input", "textarea", "select"].includes(activeTag) && activeEl !== input;
      if (!isAnotherInput) {
        input?.focus();
      }
    }
    this.lastFocusedError = error;
  }

  render() {
    void this.renderTrigger;

    if (this.type === "radio") {
      if (Array.isArray(this.radioOptions) && this.radioOptions.length) {
        const checkedOptions = this.radioOptions.map((opt) => ({
          ...opt,
          checked: String(opt.value) === this.selected,
        }));
        return (
          <RadioGroup
            name={this.field}
            disabled={this.disabled}
            title={this.tooltip}
            type="radio"
            onChange={this.onChangeSelect}
            options={checkedOptions}
            specificPartKey={this.specificPartKey}
            aria-describedby={this.ariaDescribedBy}
            required={this.required}
          />
        );
      }

      if (typeof this.value === "string") {
        const currentValue = this.readStore(this.field);
        const isChecked = currentValue != null && String(currentValue) === this.value;
        return (
          <RadioGroup
            name={this.field}
            value={this.value}
            checked={isChecked}
            disabled={this.disabled}
            title={this.tooltip}
            componentClassName={this.componentClassName}
            type="radio"
            specificPartKey={this.specificPartKey}
            onChange={this.onChangeSelect}
            aria-describedby={this.ariaDescribedBy}
            required={this.required}
          />
        );
      }
    }

    if (this.type === "checkbox") {
      if (Array.isArray(this.multiSelectOptions) && this.multiSelectOptions.length) {
        const selected = this.readMultiValues();
        return (
          <MultiSelect
            value={selected}
            options={this.multiSelectOptions}
            disabled={this.disabled}
            title={this.tooltip}
            type="checkbox"
            specificPartKey={this.specificPartKey}
            onToggle={this.onMultiToggle}
            aria-describedby={this.ariaDescribedBy}
          />
        );
      }

      if (this.value) {
        const isChecked = this.readMultiValues().includes(this.value as string);
        return (
          <MultiSelect
            id={`${this.field}-${this.value}`}
            name={this.field}
            value={this.value as string}
            checked={isChecked}
            disabled={this.disabled}
            title={this.tooltip}
            componentClassName={this.componentClassName}
            type="checkbox"
            onToggle={(val, checked) => {
              const current = this.readMultiValues();
              const updated = checked ? [...current, val] : current.filter((v) => v !== val);
              this.writeStore(this.field, updated);
              if (updated.length > 0) {
                this.clearFieldError();
              }
            }}
            aria-describedby={this.ariaDescribedBy}
          />
        );
      }
    }

    if (this.type === "consent_checkbox") {
      return (
        <ConsentCheckbox
          id={this.field}
          checked={isConsentGiven(this.readStore(this.field))}
          label={this.label}
          hideLabel={this.hideLabel}
          required={this.required}
          disabled={this.disabled}
          invalid={!!this.getErrors()?.[this.field]}
          title={this.tooltip}
          componentClassName={this.componentClassName}
          specificPartKey={this.specificPartKey}
          onChange={this.onConsentChange}
          onFocus={this.onFocusField}
          onBlur={this.onBlurSelect}
          ariaDescribedBy={this.ariaDescribedBy}
        />
      );
    }

    if (this.type === "select") {
      const currentValue = (this.readStore(this.field) as string) ?? "";
      const option = this.getNormalizedOptions();
      return (
        <Select
          id={this.field}
          name={this.field}
          value={currentValue}
          options={option}
          disabled={this.disabled}
          title={this.tooltip}
          emptyOption={this.emptyOption}
          onChange={this.onChangeSelect}
          onFocus={this.onFocusField}
          onBlur={this.onBlurSelect}
          onEnterSubmit={this.onEnterSubmit}
          componentClassName={this.componentClassName}
          countryCodeDisplayOption={this.countryCodeDisplayOption}
          countryIcon={this.countryIcon}
          attr_name={this.attrName}
          specificPartKey={this.specificPartKey}
          aria-describedby={this.ariaDescribedBy}
        />
      );
    }

    if (this.type === "textarea") {
      const currentValue = (this.readStore(this.field) as string) || "";
      return (
        <Textarea
          id={this.field}
          value={currentValue}
          required={this.required}
          disabled={this.disabled}
          title={this.tooltip}
          componentClassName={this.componentClassName}
          specificPartKey={this.specificPartKey}
          onInput={this.onInputField}
          onFocus={this.onFocusField}
          onBlur={this.onBlurField}
          onEnterSubmit={this.onEnterSubmit}
          aria-describedby={this.ariaDescribedBy}
        />
      );
    }

    const currentValue = (this.readStore(this.field) as string) || "";
    return (
      <Input
        id={this.field}
        value={currentValue}
        required={this.required}
        disabled={this.disabled}
        title={this.tooltip}
        type={this.type}
        componentClassName={this.componentClassName}
        placeholder={this.placeholder}
        specificPartKey={this.specificPartKey}
        onInput={this.onInputField}
        onFocus={this.onFocusField}
        onBlur={this.onBlurField}
        onEnterSubmit={this.onEnterSubmit}
        aria-describedby={this.ariaDescribedBy}
      />
    );
  }
}
