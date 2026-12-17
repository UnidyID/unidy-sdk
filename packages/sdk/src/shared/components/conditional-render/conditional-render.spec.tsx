import { newSpecPage } from "@stencil/core/testing";
import { newsletterStore } from "../../../newsletter/store/newsletter-store";
import { ConditionalRender } from "./conditional-render";

const render = (attributes: string) =>
  newSpecPage({
    components: [ConditionalRender],
    html: `<u-conditional-render ${attributes}><p id="content">content</p></u-conditional-render>`,
  });

const isHidden = (page: Awaited<ReturnType<typeof render>>) => (page.body.querySelector("u-conditional-render") as HTMLElement).hidden;

describe("u-conditional-render", () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    newsletterStore.reset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("hides the content and warns when the condition is unknown", async () => {
    const page = await render('when="newsletter.subscribd" is="weekly-digest"');

    expect(isHidden(page)).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0].join(" ")).toContain('Unknown condition "newsletter.subscribd"');
  });

  it("points to the `is` attribute when a known condition is written in call form", async () => {
    const page = await render('when="newsletter.subscribed(weekly-digest)"');

    expect(isHidden(page)).toBe(true);
    expect(warn.mock.calls[0].join(" ")).toContain('when="newsletter.subscribed" is="weekly-digest"');
  });

  it("warns once per condition, however often it re-renders", async () => {
    const page = await render('when="does.not.exist"');
    const element = page.body.querySelector("u-conditional-render") as HTMLElement;

    element.setAttribute("not", "");
    await page.waitForChanges();
    element.removeAttribute("not");
    await page.waitForChanges();

    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("does not warn for a known condition", async () => {
    const page = await render('when="newsletter.hasEmail"');

    expect(isHidden(page)).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not warn when only a conditionFunction is used", async () => {
    // Rendering before the function is assigned logs the existing "either when or conditionFunction" error
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const page = await newSpecPage({
      components: [ConditionalRender],
      html: "<u-conditional-render><p>content</p></u-conditional-render>",
    });
    const element = page.body.querySelector("u-conditional-render") as HTMLUConditionalRenderElement;
    element.conditionFunction = () => true;
    await page.waitForChanges();

    expect(warn).not.toHaveBeenCalled();
    expect((element as HTMLElement).hidden).toBe(false);
  });
});
