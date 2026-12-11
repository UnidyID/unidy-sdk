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
});
