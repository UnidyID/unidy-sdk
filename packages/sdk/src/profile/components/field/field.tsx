import { Component, h, Prop } from "@stencil/core";
import { t } from "../../../i18n";
import { UnidyComponent } from "../../../shared/base/component";
import { fieldErrorMessage } from "../../../shared/components/raw-field/field-helpers";
import { findParentProfile } from "../../../shared/context-utils";
import { state as profileState } from "../../store/profile-store";
/**
 * @part select_field - Styles the base <select> element.
 * @part select_field--example_field - Example of a field-specific selector.
 *   Replace `example_field` with your field name.
 *   e.g. `custom_attributes.favorite_nut` → `select_field--custom_attributes-favorite_nut`, `country_code` → `select_field--country-code`
 * @part field-container--brand-example_brand - Present on the container of a custom attribute owned by a brand.
 *   Replace `example_brand` with the brand name, e.g. `field-container--brand-fczurich`.
 * @part select_field--disabled - Present on select when the field is disabled.
 * @part select_field--readonly - Present on the readonly value display element.
 * @part radio-group-item_radio
 * @part radio-group_field
 * @part radio-group-item_label
 * @part radio_checked
 * @part multi-select-item_checkbox
 * @part multi-select-group_field
 * @part multi-select-item_label
 * @part textarea_field
 * @part textarea_field--disabled - Present on textarea when the field is disabled.
 * @part textarea_field--readonly - Present on the readonly value display element.
 * @part input_field
 * @part input_field--disabled - Present on input when the field is disabled.
 * @part input_field--readonly - Present on the readonly value display element.
 * @part field-input-wrapper - Container wrapping the input and save indicator.
 * @part field-save-indicator - Base styles for save state indicators (spinner/checkmark).
 * @part field-save-indicator--saving - Shown while the field is being saved (displays spinner).
 * @part field-save-indicator--saved - Shown after successful save (displays checkmark, disappears after 2s).
 * @part consent-checkbox_field - Styles the checkbox of a consent checkbox field.
 * @part consent-checkbox_field--disabled - Present on the consent checkbox when the field is disabled or readonly.
 * @part consent-checkbox_label - Label wrapping the consent checkbox and its text.
 * @part consent-checkbox_text - The consent text next to the checkbox.
 */

@Component({
  tag: "u-field",
  styleUrl: "field.css",
  shadow: true,
})
export class Field extends UnidyComponent() {
  /** The field name (e.g., 'first_name', 'custom_attributes.favorite_color'). */
  @Prop() field!: string;
  /** If true, marks the field as required (in addition to backend configuration). */
  @Prop() required = false;
  /** Placeholder text shown when field is readonly and has no value. Defaults to the translated `profile.readonlyPlaceholder`. */
  @Prop() readonlyPlaceholder?: string;
  /** For phone fields: how to display country code selector ('icon' or 'label'). */
  @Prop() countryCodeDisplayOption?: "icon" | "label" = "label";
  /** Error message shown when phone number validation fails. Defaults to the translated `errors.invalid_phone`. */
  @Prop() invalidPhoneMessage?: string;
  /** CSS classes to apply to the input element. */
  @Prop({ attribute: "class-name" }) componentClassName?: string;
  /** If true, includes an empty option in select dropdowns. */
  @Prop() emptyOption = true;
  /** Placeholder text for the input field. */
  @Prop() placeholder?: string;
  /**
   * If true, renders the default label above the field, or next to the checkbox for consent checkboxes.
   * If false, a consent checkbox keeps the label as its accessible name (`aria-label`).
   */
  @Prop() renderDefaultLabel = true;

  /** Regex pattern for custom validation. */
  @Prop() pattern?: string;
  /** Error message shown when pattern validation fails. */
  @Prop() patternErrorMessage?: string;
  /** Custom validation function. Returns { valid: boolean, message?: string }. Not called for consent checkboxes. */
  @Prop() validationFunc?: (value: string | string[]) => { valid: boolean; message?: string };

  private parentProfile: HTMLUProfileElement | null = null;

  componentWillLoad() {
    this.parentProfile = findParentProfile(this.element);
    this.parentProfile?.registerField(this.field);
  }

  disconnectedCallback() {
    this.parentProfile?.unregisterField(this.field);
  }

  private getFieldData() {
    return this.field.startsWith("custom_attributes.")
      ? profileState.data.custom_attributes?.[this.field.replace("custom_attributes.", "")]
      : profileState.data[this.field];
  }

  // Every profile change re-renders all fields, so a field with an error must not take focus while the user edits another one
  private isEditingAnotherField(): boolean {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return !!active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName) && !this.element.shadowRoot?.contains(active);
  }

  componentDidRender() {
    const fieldErrors = profileState.errors;

    if (Object.keys(fieldErrors)[0] === this.field && !this.isEditingAnotherField()) {
      this.element.shadowRoot?.getElementById(this.field)?.scrollIntoView({ behavior: "smooth", block: "center" });
      this.element.shadowRoot
        ?.getElementById(this.field)
        ?.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, select, textarea")
        ?.focus();
    }
  }

  private createSpecificPartKey(name: string) {
    return name.replace(/[^\w-]/g, "-");
  }

  // biome-ignore lint/suspicious/noExplicitAny: needed for dynamic fieldData
  private multiSelectLabel = (fieldData: any): string[] => {
    const multiselectMatches: string[] = [];
    if (Array.isArray(fieldData.value)) {
      for (const val of fieldData.value) {
        // biome-ignore lint/suspicious/noExplicitAny: needed for dynamic option
        const match = fieldData.options?.find((opt: any) => opt.value === val);
        const optionTranslationKey = `fields.${this.field}.options.${val}`;
        const translatedOptionLabel = t(optionTranslationKey);
        const optionLabel = translatedOptionLabel !== optionTranslationKey ? translatedOptionLabel : match?.label;
        multiselectMatches.push(optionLabel ?? val);
      }
    }
    return multiselectMatches;
  };

  render() {
    const fieldData = this.getFieldData();
    if (!fieldData) {
      return null;
    }

    const labelTranslationKey = `fields.${this.field}.label`;
    const label = t(labelTranslationKey, { defaultValue: fieldData?.label });

    const placeholderTranslationKey = `fields.${this.field}.placeholder`;
    const placeholder = t(placeholderTranslationKey, { defaultValue: this.placeholder ? this.placeholder : "" });

    const readonlyPlaceholderTranslationKey = `fields.${this.field}.readonlyPlaceholder`;
    const readonlyPlaceholder = t(readonlyPlaceholderTranslationKey, {
      defaultValue: this.readonlyPlaceholder || t("profile.readonlyPlaceholder"),
    });

    const translatedOptions = (fieldData.options || []).map((opt) => {
      const translationKey = `fields.${this.field}.options.${opt.value}`;
      const label = t(translationKey, { defaultValue: opt.label });
      return { ...opt, label };
    });

    const translatedRadioOptions = (fieldData.radio_options || []).map((opt) => {
      const translationKey = `fields.${this.field}.options.${opt.value}`;
      const label = t(translationKey, { defaultValue: opt.label });
      return { ...opt, label };
    });

    const errorPrefix = t("errors.prefix", { defaultValue: "ERROR: " });
    const fieldError = profileState.errors[this.field];
    const errorMessage = fieldError ? fieldErrorMessage(fieldError) : fieldError;

    const isLocked = !!fieldData?.locked;
    const lockedText = fieldData?.locked_text ? fieldData.locked_text : "";
    const isConsent = fieldData.type === "consent_checkbox";
    // A readonly consent checkbox is rendered disabled instead of as text, so its state stays visible next to its label
    const readonlyConsent = isConsent && fieldData.readonly === true;
    const isReadonly = fieldData?.readonly === true && !readonlyConsent;
    const multiSelectReadonlyLabels = this.multiSelectLabel(fieldData);
    const brandPart = fieldData.brand ? ` field-container--brand-${this.createSpecificPartKey(fieldData.brand.name)}` : "";

    return (
      <div part={`field-container field-container--${this.createSpecificPartKey(this.field)}${brandPart}`}>
        <slot name="label" />

        {this.renderDefaultLabel && !isConsent && (
          <label htmlFor={this.field} part={`field_label field_label--${this.createSpecificPartKey(this.field)}`}>
            {label}
            {fieldData?.required || this.required ? <span part="required-indicator"> *</span> : null}
          </label>
        )}
        {isReadonly && fieldData?.type !== "checkbox" ? (
          <span id={this.field} part="readonly-indicator input_field--readonly select_field--readonly textarea_field--readonly">
            {fieldData?.value || readonlyPlaceholder}
          </span>
        ) : null}
        {isReadonly && fieldData?.type === "checkbox" && (
          <ul id={this.field} class="multi-select-readonly-container" part="multi-select-readonly-container">
            {multiSelectReadonlyLabels.map((label) => (
              <li key={label} part="multi-select-readonly-field">
                {label}
              </li>
            ))}
          </ul>
        )}
        {!isReadonly && (
          <div class="field-input-wrapper" part="field-input-wrapper">
            <u-raw-field
              id={this.field}
              field={this.field}
              type={fieldData.type as string}
              // Boolean values (consent, radio) are read from the store instead
              value={typeof fieldData.value === "boolean" ? undefined : fieldData.value}
              label={isConsent ? label : undefined}
              hideLabel={isConsent && !this.renderDefaultLabel}
              options={fieldData.type === "select" ? translatedOptions : undefined}
              radioOptions={fieldData.type === "radio" ? translatedRadioOptions : undefined}
              multiSelectOptions={fieldData.type === "checkbox" ? translatedOptions : undefined}
              required={fieldData.required || this.required}
              disabled={
                isLocked || readonlyConsent || (profileState.loading && profileState.activeField !== this.field) || this.field === "email"
              }
              tooltip={isLocked ? lockedText : undefined}
              placeholder={placeholder}
              componentClassName={this.componentClassName}
              emptyOption={this.emptyOption}
              countryCodeDisplayOption={this.countryCodeDisplayOption}
              attrName={fieldData.attr_name}
              specificPartKey={this.createSpecificPartKey(this.field)}
              ariaDescribedBy={profileState.errors[this.field] ? `${this.field}-error` : undefined}
              pattern={this.pattern}
              patternErrorMessage={this.patternErrorMessage}
              validationFunc={this.validationFunc}
              invalidPhoneMessage={this.invalidPhoneMessage}
            />
            {profileState.fieldSaveStates[this.field] === "saving" && (
              <span part="field-save-indicator field-save-indicator--saving" class="field-save-indicator saving">
                <u-spinner />
              </span>
            )}
            {profileState.fieldSaveStates[this.field] === "saved" && (
              <span part="field-save-indicator field-save-indicator--saved" class="field-save-indicator saved">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-label="Saved" role="img">
                  <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                </svg>
              </span>
            )}
          </div>
        )}

        {fieldError && (
          <span id={`${this.field}-error`} part="field-error-message" aria-live="assertive">
            {errorPrefix} {errorMessage}
          </span>
        )}
      </div>
    );
  }
}
