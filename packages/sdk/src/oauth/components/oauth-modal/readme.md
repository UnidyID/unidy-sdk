# u-oauth-modal

The consent dialog of `u-oauth-provider`. It renders a native `<dialog>` and opens it with `showModal()` while the consent step is active.

## Styling

`class-name`, `content-class-name` and `backdrop-class-name` style the elements inside `<u-oauth-modal>`, not the `<u-oauth-modal>` host element:

| Attribute             | Styles                                                    |
| --------------------- | --------------------------------------------------------- |
| `class-name`          | the `<dialog>` element                                    |
| `content-class-name`  | the `<div>` that wraps the slotted content                |
| `backdrop-class-name` | the dialog backdrop (needs the `::backdrop` pseudo-element) |

Tailwind's preflight resets `margin` on every element, which removes the native centering of a modal `<dialog>` (it ends up in the top-left corner). The SDK adds `margin: auto` to the dialog itself, so it is centered without further classes. Size and style it with `class-name`, for example:

```html
<u-oauth-modal
  class-name="w-fit max-w-[min(400px,calc(100vw-2rem))] h-fit border-0 bg-transparent p-0"
  content-class-name="bg-white rounded-2xl shadow-2xl w-full overflow-hidden"
>
  ...
</u-oauth-modal>
```

<!-- Auto Generated Below -->


## Properties

| Property             | Attribute             | Description                                                                                                                                                                                                                       | Type     | Default |
| -------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- |
| `backdropClassName`  | `backdrop-class-name` | Custom CSS class name(s) to apply to the dialog backdrop. Note: Backdrop styling requires CSS ::backdrop pseudo-element.                                                                                                          | `string` | `""`    |
| `componentClassName` | `class-name`          | Custom CSS class name(s) to apply to the `<dialog>` element inside `<u-oauth-modal>`, not to the `<u-oauth-modal>` host element. The dialog is centered by default. Add `fixed inset-0` or a flex layout to position it yourself. | `string` | `""`    |
| `contentClassName`   | `content-class-name`  | Custom CSS class name(s) to apply to the dialog content wrapper.                                                                                                                                                                  | `string` | `""`    |


## Slots

| Slot | Description      |
| ---- | ---------------- |
|      | The default slot |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
