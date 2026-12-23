import { test, expect } from "./test";

test("Retirement navigation keeps saved FIRE inputs and Reset restores defaults", async ({
  page,
}) => {
  const base = process.env.VITE_BASE_PATH || "/";
  await page.goto(base + "freedom/");
  const nav = page.getByRole("navigation", { name: "Retirement planners" });
  const corpus = page.locator("#f-corpus");
  const original = await corpus.inputValue();
  expect(original).not.toBe("");
  await corpus.fill("4321000");
  await corpus.blur();
  const changed = await corpus.inputValue();
  expect(changed).not.toBe(original);
  for (const [name, path] of [
    ["Buckets", "bucket-plan"],
    ["Savings lifespan", "survival"],
    ["FIRE", "freedom"],
  ]) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL((url) => url.pathname === base + path + "/");
    const sidebar = page.locator(".mid-workspace:visible");
    if (await sidebar.count()) {
      await expect(sidebar.locator("[aria-current]")).toHaveText("Retirement");
      await expect(sidebar.getByRole("link", { name: /Buckets|Savings lifespan/ })).toHaveCount(0);
    }
    await expect(nav.locator('[aria-current="page"]')).toHaveText(name);
    await expect(page.locator(".retirement-art:visible")).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Load example plan" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Reset", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
  await expect(corpus).toHaveValue(changed);
  await page.locator("#freedomResetTop").click();
  await expect(corpus).toHaveValue(original);
});
