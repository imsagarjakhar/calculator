import { test, expect } from "./test";
import { mainMenu } from "./main-menu";
const base = process.env.VITE_BASE_PATH || "/";
test("Learning opens case studies from Learn Finance", async ({ page }) => {
  await page.goto(base + "learn/");
  const menu = await mainMenu(page);
  await menu.getByRole("link", { name: "Case studies", exact: true }).click();
  await expect(page.locator(".case-reader nav a")).toHaveCount(3);
  await expect(page).toHaveURL(/\/blog\/$/);
});
test.describe("prerendered case studies", () => {
  test.use({ javaScriptEnabled: false });
  test("the article, figures and next step are readable offline from scripts", async ({ page }) => {
    await page.goto(base + "blog/");
    await page.locator('.case-reader nav a[href$="/sip-pause-cost/"]').click();
    await expect(page.locator("article h1")).toContainText("SIP pause");
    await expect(page.locator("article dd").first()).toHaveText("₹3,67,384");
    await expect(page.locator('article a[href$="/growth/"]')).toBeVisible();
  });
});
test("blog links and household comparisons fit desktop and mobile", async ({
  page,
}) => {
  const width = test.info().project.name === "mobile" ? 320 : 1440;
  await page.setViewportSize({ width, height: 740 });
  const cases = [
    ["annual-bill-budget", "₹7,500", "ArrowLeft", "₹10,000"],
    ["sip-pause-cost", "₹3,67,384", "Home", "₹556"],
    ["retirement-bridge", "₹2,28,000", "ArrowRight", "₹16,000"],
  ];
  for (const [slug, initial, key, after] of cases) {
    await page.goto(base + "blog/");
    await page.locator('.case-reader nav a[href$="/' + slug + '/"]').click();
    const figures = page.locator(".comparison");
    await expect(figures).toContainText(initial);
    await page.getByRole("slider").press(key);
    await expect(figures).toContainText(after);
    if (key === "ArrowRight")
      await expect(page.locator("article")).toContainText("month 11");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
