import { test, expect } from "./test";

const base = process.env.VITE_BASE_PATH || "/";

test("projection presets, keyboard exploration and reset share the same timeline", async ({
  page,
}) => {
  await page.goto(base);
  const calculator = page.getByRole("region", {
    name: "SIP and SWP calculator",
  });
  const balance = calculator.locator(".inv-balance strong");
  const initial = await balance.innerText();
  await calculator
    .getByRole("button", { name: "20 years", exact: true })
    .click();
  const timeline = calculator.getByRole("slider", { name: "Balance by month" });
  await expect(timeline).toHaveValue("240");
  await expect(balance).not.toHaveText(initial);
  await timeline.focus();
  await timeline.press("ArrowLeft");
  await expect(timeline).toHaveAttribute("aria-valuetext", /^Month 239/);
  await expect(calculator.locator(".inv-readout")).toContainText("Month 239");
  await calculator.getByRole("button", { name: "Reset" }).click();
  await expect(balance).toHaveText(initial);
  await expect(timeline).toHaveValue("120");
  await expect(calculator.locator(".inv-readout")).toBeHidden();
});

test("collapsed schedules keep export and print available", async ({
  page,
}) => {
  await page.goto(base + "emi-schedule-calculator/");
  const table = page.locator("#ledger-schedule-table");
  const toggle = page.getByRole("button", { name: /^Schedule ·/ });
  await expect(table).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Download CSV" }),
  ).toBeVisible();
  await toggle.click();
  await expect(table).toBeVisible();
  await toggle.click();
  await expect(table).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(table).toBeVisible();
});

test("the dashboard wordmark fits at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(base);
  const brand = page.locator("#homeScreen .journey-brand");
  await expect(brand).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await brand.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
});
