import { test, expect } from "./test";
import {
  calculatorPages,
  calculatorRoutes,
  canonicalUrl,
} from "../src/content/search.mjs";

const base = process.env.VITE_BASE_PATH || "/";
for (const route of calculatorRoutes) {
  test(`calculator route ${route} supports edits and legacy bookmarks`, async ({
    page,
  }) => {
    await page.goto(base + "all-calculators/");
    const entry = calculatorPages[route];
    const url = base + route + "/";
    await page
      .locator('.ledger-grid a[href="' + url + '"]')
      .first()
      .click();
    await expect(page.locator("h1")).toHaveText(entry.name);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      canonicalUrl(route),
    );
    await expect(page).toHaveTitle(entry.title);
    const output = page.locator("main dd").first();
    const initial = await output.innerText();
    const input = page.locator(".ledger-inputs input").first();
    await input.fill(String(Number(await input.inputValue()) / 2));
    await expect(output).not.toHaveText(initial);
    await page.getByRole("button", { name: "Reset example" }).click();
    await expect(output).toHaveText(initial);
    await page.goto(base + "all-calculators/#" + entry.id);
    await expect(output).toHaveText(initial);
    await page.goto(base + "all-calculators/");
    await expect(page.locator("h1")).toHaveText("Calculator library");
  });
}
