import { expect, test } from "@playwright/test";
import { routes } from "../../config";

test.describe("SDK styles do not leak into the host page", () => {
  test("elements outside SDK components keep their browser default styles", async ({ page }) => {
    await page.goto(routes.auth);
    await expect(page.locator("u-error-message.hydrated").first()).toBeAttached({ timeout: 15000 });
    await page.waitForLoadState("networkidle");

    await page.evaluate(() => {
      for (const link of document.querySelectorAll('link[href$="demo.css"]')) link.remove();

      const host = document.createElement("div");
      host.id = "host-content";
      host.innerHTML = `
        <svg id="host-svg" width="16" height="16"></svg>
        <img id="host-img" width="16" height="16" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
        <h1 id="host-heading">Heading</h1>
        <p id="host-paragraph">Paragraph</p>
        <ul id="host-list"><li>Item</li></ul>
        <a id="host-link" href="#">Link</a>
        <button id="host-button">Button</button>
      `;
      document.body.append(host);
    });

    const style = (selector: string, property: string) =>
      page.locator(selector).evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

    expect(await style("#host-svg", "display")).toBe("inline");
    expect(await style("#host-img", "display")).toBe("inline");
    expect(await style("#host-heading", "font-size")).toBe("32px");
    expect(await style("#host-paragraph", "margin-top")).toBe("16px");
    expect(await style("#host-list", "list-style-type")).toBe("disc");
    expect(await style("#host-link", "text-decoration-line")).toBe("underline");
    expect(await style("#host-button", "background-color")).not.toBe("rgba(0, 0, 0, 0)");
  });
});
