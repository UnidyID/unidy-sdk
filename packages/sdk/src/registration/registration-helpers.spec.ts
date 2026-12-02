import type { UnidyClient } from "../api";
import { RegistrationHelpers } from "./registration-helpers";
import { registrationState, registrationStore } from "./store/registration-store";

const missingFieldDetails = [
  { field: "salutation", label: "Salutation" },
  { field: "custom_attributes.company", label: "Company name" },
];

const helpersWithFinalizeResponse = (response: object) =>
  new RegistrationHelpers({
    auth: { finalizeRegistration: jest.fn().mockResolvedValue(["cannot_finalize", response]) },
  } as unknown as UnidyClient);

const renderFields = (...fields: (string | { field: string; inHiddenStep: true })[]) =>
  jest.spyOn(document, "querySelectorAll").mockReturnValue(
    fields.map((entry) => {
      const { field, inHiddenStep } = typeof entry === "string" ? { field: entry, inHiddenStep: false } : entry;
      return { field, closest: () => (inHiddenStep ? {} : null) };
    }) as unknown as NodeListOf<Element>,
  );

describe("finalizeRegistration with cannot_finalize", () => {
  beforeEach(() => {
    registrationStore.reset();
    registrationStore.setRid("rid");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("lists the required fields without an input on the page by label", async () => {
    renderFields("first_name");
    const helpers = helpersWithFinalizeResponse({
      missing_fields: ["salutation", "company"],
      missing_field_details: missingFieldDetails,
    });

    expect(await helpers.finalizeRegistration()).toBe(false);

    expect(registrationState.globalErrors.registration).toBe(
      "Registration can't be completed because these required fields are missing: Salutation, Company name. Please contact support.",
    );
  });

  it("leaves out the fields the page renders", async () => {
    renderFields("salutation");
    const helpers = helpersWithFinalizeResponse({
      missing_fields: ["salutation", "company"],
      missing_field_details: missingFieldDetails,
    });

    await helpers.finalizeRegistration();

    expect(registrationState.globalErrors.registration).toContain("missing: Company name.");
  });

  it("counts a field inside a hidden step as missing", async () => {
    renderFields({ field: "salutation", inHiddenStep: true }, "custom_attributes.company");
    const helpers = helpersWithFinalizeResponse({
      missing_fields: ["salutation", "company"],
      missing_field_details: missingFieldDetails,
    });

    await helpers.finalizeRegistration();

    expect(registrationState.globalErrors.registration).toContain("missing: Salutation.");
  });

  it("sets no page-level error when every missing field is rendered", async () => {
    renderFields("salutation", "custom_attributes.company");
    const helpers = helpersWithFinalizeResponse({
      missing_fields: ["salutation", "company"],
      missing_field_details: missingFieldDetails,
    });

    await helpers.finalizeRegistration();

    expect(registrationState.globalErrors.registration).toBeUndefined();
    expect(registrationState.errors.salutation).toBe("field_required");
  });

  it("sets no page-level error when the backend sends no field details", async () => {
    renderFields();
    const helpers = helpersWithFinalizeResponse({ missing_fields: ["salutation"] });

    await helpers.finalizeRegistration();

    expect(registrationState.globalErrors.registration).toBeUndefined();
  });
});
