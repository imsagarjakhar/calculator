import { mainMenu } from "./main-menu";
import { test, expect } from "./test";
const base = process.env.VITE_BASE_PATH || "/";

test("the primary header connects the five destinations", async ({ page }) => {
  await page.goto(base);
  for (const [name, route] of [
    ["Investment Planner", "growth/"],
    ["Learn Finance", "learn/"],
    ["All calculators", "all-calculators/"],
    ["Blog", "#vlogs"],
    ["Global Markets", "markets/"],
  ]) {
    const nav = await mainMenu(page);
    const link = nav.getByRole("link", { name, exact: true });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport();
    await link.click();
    await expect(page).toHaveURL(
      (url) => url.pathname + url.hash === base + route,
    );
    await expect(
      (await mainMenu(page)).getByRole("link", { name, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  }
});

test(
  "projects deposits, withdrawals and fund depletion",
  { tag: "@deploy" },
  async ({ page }, info) => {
    await page.goto(base);
    const hero = page.getByRole("region", { name: "SIP and SWP calculator" });
    await expect(hero.getByRole("img")).toBeVisible();
    await page.screenshot({ path: info.outputPath("investment-home.png") });
    await page.getByLabel("Your currency", { exact: true }).selectOption("USD");
    await hero.getByRole("slider", { name: "Adjust annual return" }).fill("0");
    await expect(hero.locator(".inv-balance strong")).toHaveText("$120,000");
    await hero.getByRole("button", { name: "SWP", exact: true }).click();
    await expect(hero.locator(".inv-balance strong")).toHaveText("$0");
    await expect(hero).toContainText("Funds run out in month 100");
    await expect(hero.locator(".inv-summary")).toContainText("$100,000");
    await hero
      .getByRole("slider", { name: "Adjust monthly withdrawal" })
      .fill("0");
    await expect(hero.locator(".inv-balance strong")).toHaveText("$100,000");
    await hero.getByRole("button", { name: "SIP", exact: true }).click();
    await hero
      .getByRole("slider", { name: "Adjust monthly investment" })
      .fill("2000");
    await expect(hero.locator(".inv-balance strong")).toHaveText("$240,000");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  },
);

test("typed SIP and SWP values extend the sliders and update the projection", async ({
  page,
}) => {
  await page.goto(base);
  const hero = page.locator(".investment-hero");
  const field = (name: string) =>
    hero.getByRole("textbox", { name, exact: true });
  const balance = hero.locator(".inv-balance strong");
  await field("Monthly investment").fill("45,678");
  await field("Annual return").fill("8.25");
  await expect(
    hero.getByRole("slider", { name: "Adjust annual return" }),
  ).toHaveValue("8.25");
  await field("Annual return").fill("0");
  await field("Time period").fill("1");
  await expect(balance).toHaveText("₹5,48,136");
  await hero.getByRole("button", { name: "SWP" }).click();
  await field("Starting balance").fill("1,00,00,000");
  await field("Monthly withdrawal").fill("35000");
  await expect(balance).toHaveText("₹95,80,000");
  await hero
    .getByRole("slider", { name: "Adjust monthly withdrawal" })
    .fill("30000");
  await expect(field("Monthly withdrawal")).toHaveValue("30000");
  await expect(balance).toHaveText("₹96,40,000");
  await hero.getByRole("button", { name: "SIP", exact: true }).click();
  await expect(field("Monthly investment")).toHaveValue("45678");
  await field("Time period").fill("0");
  await expect(field("Time period")).toHaveAttribute("aria-invalid", "true");
  await expect(balance).toHaveText("₹5,48,136");
});
