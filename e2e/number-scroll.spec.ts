import { test, expect } from "./test";

const base = process.env.VITE_BASE_PATH || "/";

for (const route of ["salary-budget", "growth", "home-loan-emi-calculator"]) {
  test(`wheel scrolls without stepping a focused number on ${route}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse wheel behaviour requires a desktop pointer");
    await page.goto(base + route + "/");
    if (route === "salary-budget")
      await page.getByRole("button", { name: "Spending", exact: true }).click();
    const field =
      route === "salary-budget"
        ? page.getByLabel("Rent / home", { exact: true })
        : page.locator('input[type="number"]:visible:enabled').first();
    if (route === "salary-budget") await field.fill("2500");
    const value = await field.inputValue();
    for (const delta of [120, -120]) {
      await field.evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      await field.click();
      await expect(field).toBeFocused();
      const before = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, delta);
      await expect(field).not.toBeFocused();
      await expect(field).toHaveValue(value);
      if (route === "salary-budget") {
        await expect
          .poll(() => page.evaluate(() => window.scrollY))
          .not.toBe(before);
      }
    }
    if (route === "salary-budget") {
      await field.press("ArrowUp");
      await expect(field).toHaveValue("2501");
    }
  });
}
