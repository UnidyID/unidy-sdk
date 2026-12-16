import { newSpecPage } from "@stencil/core/testing";
import { RawField } from "../../../shared/components/raw-field/raw-field";
import { registrationState, registrationStore } from "../../store/registration-store";
import { RegistrationStep } from "./registration-step";

const render = () =>
  newSpecPage({
    components: [RegistrationStep, RawField],
    html: `
      <u-registration-root>
        <u-registration-step name="profile">
          <u-raw-field field="first_name" type="text" required></u-raw-field>
          <u-raw-field field="date_of_birth" type="date" required></u-raw-field>
          <u-raw-field field="nickname" type="text" pattern="^[a-z]{3,}$"></u-raw-field>
        </u-registration-step>
        <u-registration-step name="newsletters">
          <u-raw-field field="company_name" type="text" required></u-raw-field>
        </u-registration-step>
      </u-registration-root>
    `,
  });

describe("u-registration-step submit with untouched required fields", () => {
  beforeEach(() => {
    registrationStore.reset();
  });

  it("sets field_required on every empty required field of the step", async () => {
    const page = await render();
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.first_name).toBe("field_required");
    expect(registrationState.errors.date_of_birth).toBe("field_required");
  });

  it("leaves the fields of other steps and optional fields alone", async () => {
    const page = await render();
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.company_name).toBeUndefined();
    expect(registrationState.errors.nickname).toBeUndefined();
  });

  it("does not flag a required field that already has a value", async () => {
    const page = await render();
    registrationStore.setProfileField("first_name", "Ada");
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.first_name).toBeUndefined();
    expect(registrationState.errors.date_of_birth).toBe("field_required");
  });

  it("keeps an error the field already shows instead of replacing it with field_required", async () => {
    const page = await render();
    registrationStore.setFieldError("first_name", "invalid_format");
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.first_name).toBe("invalid_format");
    expect(registrationState.errors.date_of_birth).toBe("field_required");
  });
});

describe("u-registration-step submit with select and checkbox group fields", () => {
  const renderChoices = async (selectAttributes = "") => {
    const page = await newSpecPage({
      components: [RegistrationStep, RawField],
      html: `
        <u-registration-root>
          <u-registration-step name="profile">
            <u-raw-field field="salutation" type="select" required ${selectAttributes}
              options='[{"value":"mr","label":"Mr"},{"value":"mrs","label":"Mrs"}]'></u-raw-field>
            <u-raw-field field="interests" type="checkbox" required></u-raw-field>
          </u-registration-step>
        </u-registration-root>
      `,
    });
    // The mock window of every page lacks CSS.escape, which the field uses to focus an errored input
    Object.defineProperty(window, "CSS", { value: { supports: () => true, escape: (value: string) => value }, configurable: true });
    return page;
  };

  const setInterestOptions = async (page: Awaited<ReturnType<typeof renderChoices>>) => {
    const interests = page.body.querySelector('u-raw-field[field="interests"]') as HTMLURawFieldElement;
    interests.multiSelectOptions = [
      { value: "news", label: "News" },
      { value: "events", label: "Events" },
    ];
    await page.waitForChanges();
  };

  beforeEach(() => {
    registrationStore.reset();
  });

  it("accepts and stores the option a select without an empty option already displays", async () => {
    const page = await renderChoices();
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.salutation).toBeUndefined();
    expect(registrationState.profileData.salutation).toBe("mr");
  });

  it("flags a select that shows an empty option", async () => {
    const page = await renderChoices("empty-option");
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();

    expect(registrationState.errors.salutation).toBe("field_required");
  });

  it("clears the required error of a checkbox group once an option is selected", async () => {
    const page = await renderChoices();
    await setInterestOptions(page);
    const step = page.body.querySelector('u-registration-step[name="profile"]') as HTMLURegistrationStepElement;

    await step.submit();
    expect(registrationState.errors.interests).toBe("field_required");

    const firstOption = page.body.querySelector('u-raw-field[field="interests"] input[type="checkbox"]') as HTMLInputElement;
    firstOption.checked = true;
    firstOption.dispatchEvent(new Event("change", { bubbles: true }));
    await page.waitForChanges();

    expect(registrationState.errors.interests).toBeUndefined();
  });

  it("keeps several selected options of a checkbox group, whose values are longer than one character", async () => {
    const page = await renderChoices();
    await setInterestOptions(page);
    const checkbox = (index: number) =>
      page.body.querySelectorAll('u-raw-field[field="interests"] input[type="checkbox"]')[index] as HTMLInputElement;
    const toggle = async (index: number, checked: boolean) => {
      checkbox(index).checked = checked;
      checkbox(index).dispatchEvent(new Event("change", { bubbles: true }));
      await page.waitForChanges();
    };

    await toggle(0, true);
    await toggle(1, true);

    expect(registrationState.profileData.interests).toBe("news,events");
    expect([checkbox(0).checked, checkbox(1).checked]).toEqual([true, true]);

    await toggle(0, false);

    expect(registrationState.profileData.interests).toBe("events");
    expect([checkbox(0).checked, checkbox(1).checked]).toEqual([false, true]);
  });
});
