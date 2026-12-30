import { mainMenu } from "./main-menu";
import { test, expect } from "./test";
const base = process.env.VITE_BASE_PATH || "/";
test("compact homepage keeps all sixteen destinations in the menu", async ({
  page,
}) => {
  await page.goto(base);
  await expect(page.locator("#planners a")).toHaveCount(4);
  await expect(page.locator(".tools-heading .home-guide-link")).toHaveAttribute(
    "href",
    base + "learn/#financial-planning",
  );
  await expect(page.locator(".topic-tile")).toHaveCount(0);
  const grid = await mainMenu(page);
  const links = grid.locator("a");
  await expect(links).toHaveCount(16);
  expect(
    (
      await links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("href")),
      )
    ).sort(),
  ).toEqual(
    [
      "growth/",
      "markets/",
      "freedom/",
      "bucket-plan/",
      "survival/",
      "learn/",
      "book-summaries/",
      "guides/",
      "blog/",
      "#vlogs",
      "all-calculators/",
      "currency-converter/",
      "loan-payoff/",
      "home-loan-emi-calculator/",
      "salary-budget/",
      "custom-plan/",
    ]
      .map((route) => base + route)
      .sort(),
  );

  const groups = grid.locator("details");
  await groups.first().locator("summary").click();
  await expect(grid.getByRole("link", { name: "FIRE" })).toBeVisible();
  await groups.last().locator("summary").click();
  await expect(grid.getByRole("link", { name: "Home loan EMI" })).toBeVisible();
  await expect(groups.first()).not.toHaveAttribute("open", "");
  if (await page.locator(".menu-drawer:visible").count()) {
    await page.keyboard.press("Escape");
    await expect(grid).toBeHidden();
    await mainMenu(page);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await grid.getByRole("link", { name: "Worked examples" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Five money questions. Worked through.",
  );
});
