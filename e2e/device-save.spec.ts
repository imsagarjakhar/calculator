import { test, expect, type Page } from "./test";
import { emptyBudget } from "../src/budget/model";

const base = process.env.VITE_BASE_PATH || "/";
const key = "intimetec-salary-budget-saved-v1";
const legacy = "intimetec-salary-budget-v1";
const salary = (page: Page) =>
  page.getByLabel(/^Take-home salary \(/, { exact: false });
const box = (page: Page) =>
  page.getByRole("checkbox", { name: "Save on this device" });
const remove = (page: Page) =>
  page.getByRole("button", { name: "Delete saved budget" });
const stored = (page: Page, name: string) =>
  page.evaluate((k) => localStorage.getItem(k), name);
const status = (page: Page) => page.locator(".budget-device-save .budget-save");

test("saving is off by default, writes nothing and drops the old silent copy", async ({
  page,
}) => {
  await page.goto(base);
  await page.evaluate((k) => localStorage.setItem(k, '{"salary":99999}'), legacy);
  await page.goto(base + "salary-budget/");
  await expect(box(page)).not.toBeChecked();
  await expect(salary(page)).toHaveValue("");
  await expect(remove(page)).toHaveCount(0);
  await salary(page).fill("60000");
  expect(await stored(page, key)).toBeNull();
  expect(await stored(page, legacy)).toBeNull();
  await page.reload();
  await expect(salary(page)).toHaveValue("");
});

test("an opted-in budget returns after reload until it is deleted", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");
  await salary(page).fill("60000");
  await box(page).check();
  await expect(status(page)).toContainText("Saved on this device.");
  await page.reload();
  await expect(box(page)).toBeChecked();
  await expect(salary(page)).toHaveValue("60000");
  await remove(page).click();
  await expect(box(page)).not.toBeChecked();
  await expect(salary(page)).toHaveValue("60000");
  await salary(page).fill("70000");
  expect(await stored(page, key)).toBeNull();
  await page.reload();
  await expect(salary(page)).toHaveValue("");
  // Switching saving off removes the copy too.
  await salary(page).fill("5000");
  await box(page).check();
  await box(page).uncheck();
  expect(await stored(page, key)).toBeNull();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("a second tab cannot bring back a deleted copy", async ({
  page,
  context,
}) => {
  await page.goto(base + "salary-budget/");
  await salary(page).fill("60000");
  await box(page).check();
  const other = await context.newPage();
  await other.goto(base + "salary-budget/");
  await remove(other).click();
  await expect(box(page)).not.toBeChecked();
  await salary(page).fill("80000");
  expect(await stored(page, key)).toBeNull();
});

test("a damaged copy is reported, not restored or called saved", async ({
  page,
}) => {
  await page.goto(base);
  await page.evaluate((k) => localStorage.setItem(k, "{broken"), key);
  await page.goto(base + "salary-budget/");
  await expect(status(page)).toContainText("could not be read");
  await expect(box(page)).not.toBeChecked();
  await expect(salary(page)).toHaveValue("");
  await remove(page).click();
  expect(await stored(page, key)).toBeNull();
});

test("blocked storage never claims the budget is saved", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
  });
  await page.goto(base + "salary-budget/");
  await salary(page).fill("60000");
  await box(page).click();
  await expect(box(page)).not.toBeChecked();
  await expect(status(page)).toContainText("blocking storage");
  await expect(status(page)).not.toContainText("Saved on this device");
});

test("a chosen site currency wins over the saved budget's currency", async ({
  page,
}) => {
  const copy = JSON.stringify({ ...emptyBudget("SAR"), salary: 100 });
  await page.goto(base);
  await page.evaluate(
    ([k, v]) => {
      localStorage.clear();
      localStorage.setItem(k, v);
    },
    [key, copy],
  );
  await page.goto(base + "salary-budget/");
  await expect(
    page.getByLabel("Take-home salary (SAR)", { exact: true }),
  ).toHaveValue("100");
  await page.evaluate(() =>
    localStorage.setItem("financial-planner-currency-v1", "USD"),
  );
  await page.reload();
  await expect(
    page.getByLabel("Take-home salary (USD)", { exact: true }),
  ).toHaveValue("100");
});
