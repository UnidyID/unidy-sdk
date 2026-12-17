import { newSpecPage } from "@stencil/core/testing";
import { registrationState } from "../../../registration/store/registration-store";
import { RawField } from "../../../shared/components/raw-field/raw-field";
import { unidyState } from "../../../shared/store/unidy-store";
import { state as profileState } from "../../store/profile-store";
import { Field } from "./field";

const profileField = (overrides: Record<string, unknown>) => ({
  type: "text",
  value: "",
  label: "Label",
  attr_name: "x",
  required: false,
  ...overrides,
});

const renderField = async (html: string) => {
  const page = await newSpecPage({ components: [Field, RawField], html });
  return { page, field: page.body.querySelector("u-field") as HTMLUFieldElement };
};

const innerRawField = (field: HTMLUFieldElement) => field.shadowRoot?.querySelector("u-raw-field") as HTMLURawFieldElement;
const readonlyText = (field: HTMLUFieldElement) => field.shadowRoot?.querySelector('[part~="readonly-indicator"]')?.textContent?.trim();

describe("u-field messages", () => {
  beforeEach(() => {
    unidyState.locale = "en";
    profileState.data = {
      phone_number: profileField({ type: "tel", attr_name: "phone_number" }),
      company_name: profileField({ readonly: true, attr_name: "company_name" }),
    } as never;
  });

  afterEach(() => {
    unidyState.locale = "en";
  });

  it("forwards invalid-phone-message to the u-raw-field it renders", async () => {
    const { field } = await renderField('<u-field field="phone_number" invalid-phone-message="Telefon ungültig"></u-field>');

    expect(innerRawField(field).invalidPhoneMessage).toBe("Telefon ungültig");
  });

  it("leaves the phone message to the translated error code when none is set", async () => {
    const { field } = await renderField('<u-field field="phone_number"></u-field>');

    expect(innerRawField(field).invalidPhoneMessage).toBeUndefined();
  });

  it("shows the read-only placeholder in the active locale", async () => {
    unidyState.locale = "fr";
    const { field } = await renderField('<u-field field="company_name"></u-field>');

    expect(readonlyText(field)).toBe("Aucune information");
  });

  it("prefers a read-only placeholder set on the element", async () => {
    unidyState.locale = "fr";
    const { field } = await renderField('<u-field field="company_name" readonly-placeholder="Nichts"></u-field>');

    expect(readonlyText(field)).toBe("Nichts");
  });
});

describe("u-raw-field phone validation", () => {
  const typePhone = async (attributes: string) => {
    const page = await newSpecPage({
      components: [RawField],
      html: `<u-registration-root><u-raw-field field="phone_number" type="tel" ${attributes}></u-raw-field></u-registration-root>`,
    });
    // The mock window lacks CSS.escape, which the field uses to focus an errored input
    Object.defineProperty(window, "CSS", { value: { supports: () => true, escape: (value: string) => value }, configurable: true });
    const input = page.body.querySelector("input") as HTMLInputElement;
    input.value = "abc";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await page.waitForChanges();
  };

  it("stores the translatable error code when no message is set", async () => {
    await typePhone("");

    expect(registrationState.errors.phone_number).toBe("invalid_phone");
  });

  it("stores the message of the invalid-phone-message attribute when set", async () => {
    await typePhone('invalid-phone-message="Telefon ungültig"');

    expect(registrationState.errors.phone_number).toBe("Telefon ungültig");
  });
});
