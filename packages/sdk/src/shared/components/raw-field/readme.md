# u-raw-field



<!-- Auto Generated Below -->


## Properties

| Property                   | Attribute                     | Description                                                                                                                                                                                                                                                         | Type                                                                   | Default                                |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------- |
| `ariaDescribedBy`          | `aria-described-by`           |                                                                                                                                                                                                                                                                     | `string`                                                               | `""`                                   |
| `attrName`                 | `attr-name`                   |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `checked`                  | `checked`                     |                                                                                                                                                                                                                                                                     | `boolean`                                                              | `undefined`                            |
| `componentClassName`       | `class-name`                  |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `countryCodeDisplayOption` | `country-code-display-option` |                                                                                                                                                                                                                                                                     | `"icon" \| "label"`                                                    | `"label"`                              |
| `disabled`                 | `disabled`                    |                                                                                                                                                                                                                                                                     | `boolean`                                                              | `undefined`                            |
| `emptyOption`              | `empty-option`                |                                                                                                                                                                                                                                                                     | `boolean`                                                              | `false`                                |
| `field` _(required)_       | `field`                       |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `hideLabel`                | `hide-label`                  | Hides the `label` of a `consent_checkbox` and uses it as the checkbox's accessible name (`aria-label`) instead.                                                                                                                                                     | `boolean`                                                              | `false`                                |
| `invalidPhoneMessage`      | `invalid-phone-message`       |                                                                                                                                                                                                                                                                     | `string`                                                               | `"Please enter a valid phone number."` |
| `label`                    | `label`                       | Text rendered next to the checkbox of a `consent_checkbox`; clicking it toggles the checkbox. Without it, label the checkbox yourself.                                                                                                                              | `string`                                                               | `undefined`                            |
| `multiSelectOptions`       | --                            |                                                                                                                                                                                                                                                                     | `MultiSelectOption[]`                                                  | `undefined`                            |
| `options`                  | `options`                     |                                                                                                                                                                                                                                                                     | `Option[] \| string`                                                   | `undefined`                            |
| `pattern`                  | `pattern`                     |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `patternErrorMessage`      | `pattern-error-message`       |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `placeholder`              | `placeholder`                 |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `radioOptions`             | --                            |                                                                                                                                                                                                                                                                     | `RadioOption[]`                                                        | `undefined`                            |
| `readonlyPlaceholder`      | `readonly-placeholder`        |                                                                                                                                                                                                                                                                     | `string`                                                               | `""`                                   |
| `required`                 | `required`                    |                                                                                                                                                                                                                                                                     | `boolean`                                                              | `false`                                |
| `specificPartKey`          | `specific-part-key`           |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `tooltip`                  | `tooltip`                     |                                                                                                                                                                                                                                                                     | `string`                                                               | `undefined`                            |
| `type` _(required)_        | `type`                        | The input type: `text`, `email`, `tel`, `password`, `number`, `date`, `radio`, `textarea`, `select`, `checkbox` (multi-select) or `consent_checkbox` (a single checkbox that stores `true` when checked and `null` when unchecked). Unknown types render as `text`. | `string`                                                               | `undefined`                            |
| `validationFunc`           | --                            | Custom validation function. Returns { valid: boolean, message?: string }. Not called for consent checkboxes.                                                                                                                                                        | `(value: string \| string[]) => { valid: boolean; message?: string; }` | `undefined`                            |
| `value`                    | `value`                       |                                                                                                                                                                                                                                                                     | `string \| string[]`                                                   | `undefined`                            |


## Events

| Event          | Description                                                                                                                                                                                                         | Type                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `uFieldSubmit` | Emitted when the user presses Enter (or Cmd/Ctrl+Enter in textareas) to submit the field value. In a profile it is also emitted when a consent checkbox changes to a valid value, so autosave stores it right away. | `CustomEvent<{ field: string; }>` |


## Methods

### `validateRequired() => Promise<boolean>`

Checks the `required` rule against the field's current value (including a value that was never typed, e.g. an untouched field),
shows `field_required` on an empty field and resolves to whether the field passed. Other rules (`pattern`, `validationFunc`) are
not run here, so an untouched optional field is never flagged, and an error the field already shows is kept.

#### Returns

Type: `Promise<boolean>`




## Dependencies

### Used by

 - [u-field](../../../profile/components/field)

### Graph
```mermaid
graph TD;
  u-field --> u-raw-field
  style u-raw-field fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
