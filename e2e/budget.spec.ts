import { seal } from "./report-fixture";
import { downloadedReport } from "./report-fixture";
import { test, expect, type Page } from "./test";
import { initialBudget } from "../src/budget/model";
import { readFile } from "node:fs/promises";
const base = process.env.VITE_BASE_PATH || "/";
async function showStep(
  page: Page,
  name: "Income" | "Spending" | "Bills" | "Safety net" | "Goal",
) {
  await page
    .locator(".budget-steps")
    .getByRole("button", { name, exact: true })
    .click();
}
test("spending shortcut opens independent bills with a shared monthly reserve", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");
  const shortcut = page.getByRole("button", { name: /Go to bills/ });
  await expect(shortcut).toHaveCount(0);
  await page.locator(".budget-steps").getByText("Spending").click();
  await shortcut.click();
  const amount = page.getByLabel("Bill amount", { exact: true });
  await amount.fill("12000");
  await page.getByRole("button", { name: /Add an upcoming bill/ }).click();
  await page.getByLabel("Bill name", { exact: true }).fill("School fees");
  await amount.fill("6000");
  await page.getByLabel("Occurrence").selectOption("month");
  await page.getByLabel("Repeat every").selectOption("3");
  await expect(page.locator(".bill-actions")).toContainText("₹3,000/mo");
  const save = page.getByRole("button", { name: "Save bill" });
  await save.click();
  await expect(amount).toHaveCount(0);
  await expect(page.locator(".bill-row")).toHaveCount(2);
  await expect(page.locator(".bill-row").last()).toContainText("₹2,000/mo");
  await page.getByRole("button", { name: "Edit Gym Membership" }).click();
  await expect(amount).toHaveValue("12000");
  await save.click();
  await page.locator(".budget-steps").getByText("Spending").click();
  await expect(shortcut).toContainText("₹3,000/mo");
  await shortcut.click();
  await reopenWithReport(page);
  await showStep(page, "Bills");
  await expect(page.locator(".bill-row")).toHaveCount(2);
  await page.getByRole("button", { name: "Edit School fees" }).click();
  await expect(page.getByLabel("Bill name", { exact: true })).toHaveValue(
    "School fees",
  );
  await page.getByRole("button", { name: "Remove bill 2" }).click();
  await expect(page.locator(".bill-actions")).toContainText("₹1,000/mo");
  await page.getByRole("button", { name: "Remove bill 1" }).click();
  await expect(page.locator(".bill-actions")).toContainText("₹0/mo");
});
test("real value line follows inflation, month selection and report import", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");

  await page.getByLabel("Take-home salary (INR)", { exact: true }).fill("1000");
  await showStep(page, "Goal");
  await page
    .getByLabel("Expected annual return (%)", { exact: true })
    .fill("0");
  await page.getByLabel("Already saved for goal", { exact: true }).fill("9000");
  const inflation = page.getByLabel("Annual inflation (%)", { exact: true });
  const real = page.getByTestId("goal-real-value");
  await expect(real).toHaveText("₹20,000");
  const line = page.locator(".budget-growth-real");
  await expect(line).toBeVisible();
  const before = await line.getAttribute("d");
  await inflation.fill("0");
  await expect(line).not.toHaveAttribute("d", before!);
  await expect(real).toHaveText("₹21,000");
  await inflation.fill("20");
  await expect(real).toHaveText("₹17,500");
  await expect(page.getByTestId("goal-projected-balance")).toHaveText(
    "₹21,000",
  );
  await page
    .getByRole("slider", { name: "Explore projection month" })
    .press("Home");
  await expect(page.locator(".budget-growth-chart figcaption")).toContainText(
    "In today’s money ₹9,000",
  );
  await reopenWithReport(page);
  await showStep(page, "Goal");
  await expect(inflation).toHaveValue("20");
  await expect(real).toHaveText("₹17,500");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("offline goal report compares annual increases without changing the plan", async ({ page }) => {
  await page.goto(base + "salary-budget/");
  await page.getByLabel("Take-home salary (INR)", { exact: true }).fill("10000");
  await showStep(page, "Goal");
  await page.getByLabel("Expected annual return (%)", { exact: true }).fill("0");
  await page.getByLabel("Goal amount", { exact: true }).fill("250000");
  const offline = await page.context().newPage();
  async function download() {
    const event = page.waitForEvent("download");
    await page.getByRole("button", { name: /Review & download/ }).click();
    const path = (await (await event).path())!;
    await offline.setContent(await readFile(path,"utf8"));
    return path;
  }
  await download();
  const summary = offline.locator(".goal");
  await expect(summary).toContainText("The first increase comes after your deadline");
  await page.getByLabel("Years to reach goal", { exact: true }).fill("2");
  const file = await download();
  await expect(summary).toContainText("2 years and 1 month from now");
  await expect(summary).toContainText("8.4% annual step-up");
  await expect(summary).toContainText("1 month sooner");
  await expect(summary.locator("svg polyline")).toHaveCount(4);
  await expect(summary.locator("h2")).toHaveText(
    await page.getByTestId("goal-arrival").locator("h3").innerText(),
  );
  expect(await summary.evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('.projection-files input[type="file"]').setInputFiles(await downloadedReport(file!));
  await showStep(page, "Goal");
  await expect(page.getByTestId("goal-arrival")).toContainText("2 years and 1 month from now");
});

test("chart automatically includes the goal date and supports pointer exploration", async ({
  page,
  isMobile,
}) => {
  await page.goto(base + "salary-budget/");

  await page
    .getByLabel("Take-home salary (INR)", { exact: true })
    .fill("10000");
  await showStep(page, "Goal");
  await page
    .getByLabel("Expected annual return (%)", { exact: true })
    .fill("0");
  await page.getByLabel("Goal amount", { exact: true }).fill("250000");
  const card = page.getByTestId("goal-arrival");
  await expect(card).toContainText("2 years and 1 month from now");
  await expect(card).toContainText("1 year and 1 month later than planned");
  const years = page.getByLabel("Years to reach goal", { exact: true });
  const extra = page.getByLabel("Additional months", { exact: true });
  await years.fill("2");
  await expect(card).toContainText("You need more time");
  await expect(card).toContainText("1 month later than planned");
  await expect(card.getByRole("heading")).toHaveCSS(
    "color",
    "rgb(255, 133, 142)",
  );
  await extra.fill("1");
  await expect(card).toContainText("On your deadline");
  await expect(card.getByRole("heading")).toHaveCSS(
    "color",
    "rgb(181, 237, 110)",
  );
  await extra.fill("2");
  await expect(card).not.toContainText("You need more time");
  await expect(card).toContainText("1 month earlier than planned");
  await years.fill("1");
  await extra.fill("0");
  const date = await page.evaluate(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 25, 1).toLocaleDateString(
      "en-US",
      { month: "long", year: "numeric" },
    );
  });
  await expect(card.getByRole("heading")).toHaveText(date);
  await expect(page.getByTestId("goal-projected-balance")).toHaveText(
    "₹1,20,000",
  );
  await showStep(page, "Spending");
  await page.getByLabel("Rent / home", { exact: true }).fill("5000");
  await showStep(page, "Goal");
  await expect(card).toContainText("4 years and 2 months from now");
  await expect(card.getByRole("button")).toHaveCount(0);
  const slider = page.getByLabel("Explore projection month", { exact: true });
  await expect(slider).toHaveAttribute("max", "50");
  await expect(page.locator(".budget-milestones")).toContainText(
    "Deadline · 1 year · ₹60,000",
  );
  await expect(page.locator(".budget-milestones")).toContainText(
    "Goal reached · 4 years and 2 months · ₹2,50,000",
  );
  await expect(page.getByTestId("goal-projected-balance")).toHaveText(
    "₹60,000",
  );
  const plot = page.locator(".budget-plot svg");
  await plot.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const box = (await plot.boundingBox())!;
  const x = box.x + 76 + (box.width - 92) / 2;
  const y = box.y + box.height / 2;
  if (isMobile) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.move(x, y);
    await expect(page.locator(".budget-plot-tip")).toContainText("₹1,25,000");
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 16, y);
    await expect(slider).toHaveValue("50");
    await page.mouse.move(x, y);
    await page.mouse.up();
  }
  await expect(slider).toHaveValue("25");
  await expect(slider).toHaveAttribute("aria-valuetext", /^2 years and 1 month:/);
  await expect(page.locator(".budget-growth-chart figcaption")).toContainText(
    "₹1,25,000",
  );
  await page
    .getByLabel("Already saved for goal", { exact: true })
    .fill("250000");
  await expect(card).toContainText("Already funded");
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});
async function importBudget(page: Page, plan: unknown) {
  await page.locator('.projection-files input[type="file"]').setInputFiles({
    name: "budget.html",
    mimeType: "text/html",
    buffer: Buffer.from(await seal('<!doctype html><html><body><script id="money-planner-restore-data" class="restore-data" type="application/json">' +
      JSON.stringify({schema: "money-planner-portable-report", version: 1, kind: "budget", plan}) + '</script></body></html>')),
  });
  await expect(
    page.getByText("Your salary budget was restored."),
  ).toBeVisible();
}
async function reopenWithReport(page: Page) {
  const download = page.waitForEvent("download");
  await page
    .locator(".projection-files")
    .getByRole("button", { name: "Download report", exact: true })
    .click();
  const path = await (await download).path();
  await page.reload();

  await expect(
    page.getByLabel("Take-home salary (INR)", { exact: true }),
  ).toHaveValue("");
  await page
    .locator('.projection-files input[type="file"]')
    .setInputFiles(await downloadedReport(path!));
}

test("fresh budget starts at zero and waits for income before warning", async ({
  page,
}) => {
  await page.goto(`${base}salary-budget/`);
  await expect(page.getByRole("button", { name: "All steps" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Load example plan" }),
  ).toHaveCount(0);
  const controls = await page.locator(".projection-files").boundingBox();
  const banner = await page.locator(".page-banner").boundingBox();
  expect(banner!.y - controls!.y - controls!.height).toBeGreaterThanOrEqual(13);
  await expect(
    page.getByLabel("Take-home salary (INR)", { exact: true }),
  ).toHaveValue("");
  const p = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("intimetec-salary-budget-v1")!),
  );
  expect(p).toBeNull();
  await expect(
    page
      .getByText("Enter your income to compare your plan", { exact: false })
      .filter({ visible: true }),
  ).toBeVisible();
  await showStep(page, "Spending");
  await page.getByLabel("Rent / home", { exact: true }).fill("1000");
  await page.waitForTimeout(800);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await showStep(page, "Income");
  await page.getByLabel("Take-home salary (INR)", { exact: true }).fill("500");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByLabel("Take-home salary (INR)", { exact: true }).fill("2000");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.reload();

  await expect(
    page.getByLabel("Take-home salary (INR)", { exact: true }),
  ).toHaveValue("");
  await showStep(page, "Spending");
  await expect(page.getByLabel("Rent / home", { exact: true })).toHaveValue("");
  const snapshot = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("intimetec-salary-budget-v1")!),
  );
  expect(snapshot.salary).toBe(2000);
  page.once("dialog", (d) => d.accept());

  await page
    .locator(".projection-files")
    .getByRole("button", { name: "Reset", exact: true })
    .click();
  await expect(
    page.getByLabel("Take-home salary (INR)", { exact: true }),
  ).toHaveValue("");
  await showStep(page, "Spending");
  await expect(page.getByLabel("Rent / home", { exact: true })).toHaveValue("");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("older plans retain goal inputs and start the new forecast at 12 percent", async ({
  page,
}) => {
  const legacy = {
    ...initialBudget,
    goalPlannerVersion: undefined,
    annualReturn: 100,
    goalAnnualReturn: 100,
    investment: 20000,
    goalAmount: 1000000,
    goalSaved: 5000,
    goalMonths: 40,
  };
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, legacy);
  await showStep(page, "Goal");
  await expect(
    page.getByLabel("Expected annual return (%)", { exact: true }),
  ).toHaveValue("12");
  await expect(page.getByLabel("Goal amount", { exact: true })).toHaveValue(
    "1000000",
  );
  await expect(
    page.getByLabel("Already saved for goal", { exact: true }),
  ).toHaveValue("5000");
  await expect(
    page.getByLabel("Years to reach goal", { exact: true }),
  ).toHaveValue("3");
  await expect(
    page.getByLabel("Additional months", { exact: true }),
  ).toHaveValue("4");
  await expect(page.getByTestId("automatic-monthly-investment")).toHaveText(
    "₹6,000",
  );
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page
    .getByRole("checkbox", { name: "Invest the full available amount" })
    .uncheck();
  await expect(
    page.getByLabel("Monthly investment", { exact: true }),
  ).toHaveValue("20000");
});

test("available money forecasts a goal once and previews an affordable starting step-up", async ({
  page,
}, info) => {
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, initialBudget);
  await page
    .getByLabel("Take-home salary (INR)", { exact: true })
    .fill("60000");
  await showStep(page, "Goal");
  const available = page.getByTestId("available-to-invest");
  await expect(available).toHaveText("₹16,000");
  await expect(
    page.getByLabel("Expected annual return (%)", { exact: true }),
  ).toHaveValue("12");
  await page.getByLabel("Goal amount", { exact: true }).fill("1000000");
  await page.getByLabel("Already saved for goal", { exact: true }).fill("5000");
  await page.getByLabel("Years to reach goal", { exact: true }).fill("3");
  await page.getByLabel("Additional months", { exact: true }).fill("4");
  const result = page.getByTestId("goal-projected-balance");
  const verdict = page.getByTestId("goal-verdict");
  await expect(verdict).toContainText("Add ₹4,521 more each month");
  await expect(verdict).toContainText("Total: ₹20,521/month");
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹0");
  const withReturn = await result.textContent();
  await page
    .getByLabel("Expected annual return (%)", { exact: true })
    .fill("0");
  await expect(result).toHaveText("₹6,45,000");
  await page
    .getByLabel("Expected annual return (%)", { exact: true })
    .fill("12");
  await expect(result).toHaveText(withReturn!);
  await page
    .getByRole("button", { name: "Preview this annual step-up" })
    .click();
  await expect(verdict).toContainText("You’re on track for your goal");
  await expect(available).toHaveText("₹16,000");
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹0");
  const withStepUp = await result.textContent();
  await page.getByLabel("Explore projection month", { exact: true }).fill("12");
  await expect(page.locator(".budget-growth-chart figcaption")).toContainText(
    "1 year",
  );
  await reopenWithReport(page);
  await showStep(page, "Goal");
  await expect(result).toHaveText(withStepUp!);
  await expect(
    page.getByLabel("Years to reach goal", { exact: true }),
  ).toHaveValue("3");
  await expect(
    page.getByLabel("Additional months", { exact: true }),
  ).toHaveValue("4");
  await page
    .locator("#budget-growth")
    .screenshot({ path: info.outputPath("goal-return.png") });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("checkbox", { name: "Invest the full available amount" })
    .uncheck();
  await page.getByLabel("Monthly investment", { exact: true }).fill("10000");
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹6,000");
  await page
    .getByRole("checkbox", { name: "Invest the full available amount" })
    .check();
  await showStep(page, "Spending");
  await page.getByLabel("Rent / home", { exact: true }).fill("13000");
  await showStep(page, "Goal");
  await expect(available).toHaveText("₹15,000");
});

test("emergency target follows essential costs and bills while existing savings stay entered", async ({
  page,
}) => {
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, initialBudget);
  await page
    .getByLabel("Other monthly income (INR)", { exact: true })
    .fill("100000");
  await showStep(page, "Safety net");
  const saved = page.getByLabel("Emergency savings today", { exact: true });
  const target = page.getByTestId("emergency-fund-target");
  const time = page.getByTestId("emergency-fund-time");
  const choices = page.locator(".budget-coverage");
  await expect(choices.locator("input:checked")).toHaveCount(2);
  await expect(choices.getByLabel("Cover Rent / home")).toBeChecked();
  await expect(choices.getByLabel("Cover Food (Groceries)")).toBeChecked();
  await expect(target).toHaveText("₹1,02,000");
  await expect(time).toContainText("1 year and 8 months");
  for (const name of [
    "Utilities & bills",
    "Transport",
    "Health & insurance",
    "Minimum EMIs",
    "Gym Membership reserve",
  ]) {
    await choices.getByLabel("Cover " + name).check();
  }
  await expect(target).toHaveText("₹1,68,000");
  await showStep(page, "Spending");
  await page.getByLabel("Rent / home", { exact: true }).fill("14000");
  await showStep(page, "Safety net");
  await expect(target).toHaveText("₹1,80,000");
  await expect(saved).toHaveValue("25000");
  await showStep(page, "Bills");
  await page
    .getByRole("group", { name: "Upcoming bill 1", exact: true })
    .getByLabel("Next Payment after (Months)", { exact: true })
    .fill("6");
  await showStep(page, "Safety net");
  await expect(target).toHaveText("₹1,98,000");
  await page
    .getByLabel("Months of essentials to cover", { exact: true })
    .fill("3");
  await expect(target).toHaveText("₹99,000");
  await saved.fill("50000");
  await expect(target).toHaveText("₹99,000");
  await expect(page.getByTestId("emergency-fund-gap")).toContainText("₹49,000");
  const monthly = page.getByLabel("Monthly emergency saving", { exact: true });
  await monthly.fill("5000");
  await expect(time).toContainText("10 months");
  await monthly.fill("0");
  await expect(time).toContainText("Enter a monthly");
  await saved.fill("99000");
  await expect(time).toContainText("cover this target");
  expect(await choices.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await showStep(page, "Spending");
  await page.getByLabel("Dining & enjoyment", { exact: true }).fill("8000");
  await showStep(page, "Safety net");
  await expect(target).toHaveText("₹99,000");
});

test("month inputs can be cleared and replaced without changing the plan mid-edit", async ({
  page,
}) => {
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, initialBudget);
  await showStep(page, "Bills");
  const bill = page.getByRole("group", {
    name: "Upcoming bill 1",
    exact: true,
  });
  const months = bill.getByLabel("Next Payment after (Months)", {
    exact: true,
  });
  await months.focus();
  await months.press("ControlOrMeta+A");
  await months.press("Backspace");
  await expect(months).toHaveValue("");
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹3,000");
  await months.press("Tab");
  await expect(months).toHaveValue("12");
  await showStep(page, "Income");
  await page
    .getByLabel("Other monthly income (INR)", { exact: true })
    .fill("100000");
  await showStep(page, "Bills");
  await months.fill("");
  await months.pressSequentially("3");
  await expect(months).toHaveValue("3");
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹12,000");
  await months.press("Backspace");
  await expect(months).toHaveValue("");
  await months.pressSequentially("12");
  await months.press("Tab");
  await expect(months).toHaveValue("12");
  await months.fill("0");
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹3,000");
  await months.press("Tab");
  await expect(months).toHaveValue("1");
  await showStep(page, "Safety net");
  const emergencyMonths = page.getByLabel("Months of essentials to cover", {
    exact: true,
  });
  await emergencyMonths.fill("");
  await expect(emergencyMonths).toHaveValue("");
  await emergencyMonths.fill("6");
  await emergencyMonths.press("Tab");
  await expect(emergencyMonths).toHaveValue("6");
});
test("recurring bills reserve for the next payment and retain frequency", async ({
  page,
}, info) => {
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, initialBudget);
  await page
    .getByLabel("Other monthly income (INR)", { exact: true })
    .fill("100000");
  await showStep(page, "Bills");
  const bill = page.getByRole("group", {
    name: "Upcoming bill 1",
    exact: true,
  });
  await bill.getByLabel("Bill name", { exact: true }).fill("Gym fees");
  await bill.getByLabel("Bill amount", { exact: true }).fill("6000");
  await bill.getByLabel("Occurrence").selectOption("month");
  await bill.getByLabel("Repeat every").selectOption("3");
  await expect(
    bill.getByLabel("Next Payment after (Months)", { exact: true }),
  ).toHaveValue("3");
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹2,000");
  await bill
    .getByLabel("Next Payment after (Months)", { exact: true })
    .fill("1");
  await bill.getByLabel("Already reserved", { exact: true }).fill("1000");
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹5,000");
  await expect(bill).toContainText("After the next payment: ₹2,000 per month");
  await reopenWithReport(page);
  await showStep(page, "Bills");
  await expect(bill.getByLabel("Repeat every", { exact: true })).toHaveValue(
    "3",
  );
  await expect(
    bill.getByLabel("Next Payment after (Months)", { exact: true }),
  ).toHaveValue("1");
  await bill.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("recurring-bill.png") });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await bill.getByLabel("Repeat every", { exact: true }).selectOption("1");
  await expect(
    bill.getByLabel("Next Payment after (Months)", { exact: true }),
  ).toHaveValue("1");
  await bill.getByLabel("Repeat every", { exact: true }).selectOption("12");
  await expect(
    bill.getByLabel("Next Payment after (Months)", { exact: true }),
  ).toHaveValue("12");
  await bill.getByLabel("Occurrence").selectOption("once");
  await expect(bill.getByLabel("Repeat every")).toHaveCount(0);
  await expect(
    bill.getByLabel("Next Payment after (Months)", { exact: true }),
  ).toHaveValue("12");
  // One payment of 6,000 minus 1,000 reserved, spread over 12 months.
  await expect(bill.locator(".budget-bill-total strong")).toHaveText("₹417");
  await expect(bill).toContainText("next payment only");
});
test("expense total warns once when spending crosses the salary limit", async ({
  page,
}, info) => {
  const plan = {
    ...initialBudget,
    otherIncome: 100000,
    expenses: initialBudget.expenses.map((expense) => ({
      ...expense,
      planned: 0,
    })),
  };
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, plan);
  await showStep(page, "Spending");
  const total = page.getByTestId("budget-expense-total");
  const rent = page.getByLabel("Rent / home", { exact: true });
  const dialog = page.getByRole("dialog", {
    name: "Expenses exceed your salary",
  });
  await expect(total).toHaveText("₹0");
  await rent.fill("60000");
  await expect(total).toHaveText("₹60,000");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("₹10,000");
  await page.screenshot({ path: info.outputPath("expense-warning.png") });
  expect(
    await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return (
        bounds.left >= 0 &&
        bounds.right <= innerWidth &&
        bounds.top >= 0 &&
        bounds.bottom <= innerHeight
      );
    }),
  ).toBe(true);
  await dialog.getByRole("button", { name: "Review expenses" }).click();
  await rent.fill("65000");
  await page.waitForTimeout(800);
  await expect(dialog).not.toBeVisible();
  await rent.fill("50000");
  await expect(total).toHaveText("₹50,000");
  await expect(page.locator(".budget-expense-total")).not.toHaveClass(
    /is-over/,
  );
  await rent.fill("51000");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("combobox", { name: "Your currency", exact: true })
    .selectOption("USD");
  await expect(total).toContainText("$51,000");
  await total.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("expense-total.png") });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("salary planner opens from homepage, saves a budget and projects twelve deposits", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page
    .locator("#explore")
    .getByRole("link", { name: "Salary Plan", exact: true })
    .click();
  await expect(page).toHaveURL(/salary-budget\/$/);

  await importBudget(page, initialBudget);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Salary budget calculator · Plan every rupee",
  );
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹0");
  for (const [currency, name] of [
    ["USD", "dollar"],
    ["SAR", "Saudi riyal"],
    ["AED", "UAE dirham"],
    ["EUR", "euro"],
    ["GBP", "pound"],
    ["INR", "rupee"],
  ]) {
    await page
      .getByRole("combobox", { name: "Your currency", exact: true })
      .selectOption(currency);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      `Salary budget calculator · Plan every ${name}`,
    );
  }
  await page.screenshot({
    path: info.outputPath("salary-budget.png"),
    fullPage: true,
  });
  await page
    .getByLabel("Take-home salary (INR)", { exact: true })
    .fill("40000");
  await expect(
    page.getByText("MONTHLY SHORTFALL", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹4,000");
  await page
    .getByRole("dialog", { name: "Your monthly plan has a shortfall" })
    .getByRole("button", { name: "Review my plan" })
    .click();
  await reopenWithReport(page);
  await expect(
    page.getByLabel("Take-home salary (INR)", { exact: true }),
  ).toHaveValue("40000");
  await page
    .getByRole("dialog", { name: "Your monthly plan has a shortfall" })
    .getByRole("button", { name: "Review my plan" })
    .click();
  await expect(page.getByRole("navigation", { name: "Salary planning steps" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Budget views" })).toHaveCount(0);
  await showStep(page, "Bills");
  await page.getByRole("button", { name: /Add an upcoming bill/ }).click();
  const bill = page.getByRole("group", { name: "Upcoming bill 2" });
  await bill.getByLabel("Bill name", { exact: true }).fill("School fees");
  await bill.getByLabel("Bill amount", { exact: true }).fill("36000");
  await bill.getByLabel("Already reserved", { exact: true }).fill("6000");
  await bill
    .getByLabel("Next Payment after (Months)", { exact: true })
    .fill("6");
  await expect(bill).toContainText("₹5,000");
  await page
    .getByRole("button", { name: "Remove bill 2", exact: true })
    .click();
  await expect(bill).toHaveCount(0);
  const download = page.waitForEvent("download");

  await page.getByRole("button", { name: "Download report" }).click();
  expect((await download).suggestedFilename()).toBe(
    "money-planner-monthly-budget.html",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("bill due time explains a whole-plan shortfall and resets after it is fixed", async ({
  page,
}, info) => {
  await page.goto(`${base}salary-budget/`);

  await importBudget(page, initialBudget);
  await showStep(page, "Bills");
  const bill = page.getByRole("group", {
    name: "Upcoming bill 1",
    exact: true,
  });
  const months = bill.getByLabel("Next Payment after (Months)", {
    exact: true,
  });
  await months.fill("2");
  const dialog = page.getByRole("dialog", {
    name: "Your monthly plan has a shortfall",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("₹59,000");
  await expect(dialog).toContainText("₹9,000");
  await expect(dialog).toContainText(
    "₹36,000 still needed ÷ 2 months = ₹18,000 per month",
  );
  await expect(dialog).toContainText("Use the actual due time");
  await page.screenshot({ path: info.outputPath("bill-shortfall.png") });
  await dialog.getByRole("button", { name: "Review my plan" }).click();
  await months.fill("1");
  await page.waitForTimeout(800);
  await expect(dialog).not.toBeVisible();
  await months.fill("12");
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹0");
  await months.fill("2");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await showStep(page, "Income");
  await page
    .getByLabel("Other monthly income (INR)", { exact: true })
    .fill("9000");
  await expect(page.getByTestId("budget-remainder")).toHaveText("₹0");
  await expect(dialog).not.toBeVisible();
});

test("savings guideline updates and the final download restores the plan", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");

  await showStep(page, "Goal");
  const check = page.locator(".budget-rate-note");
  await expect(page.getByRole("button", { name: "Download my plan" })).toHaveCount(0);
  await expect(check).toContainText("Enter your income");
  await showStep(page, "Income");
  await page
    .getByLabel("Take-home salary (INR)", { exact: true })
    .fill("50000");
  await showStep(page, "Spending");
  const rent = page.getByLabel("Rent / home", { exact: true });
  await rent.fill("42000");
  await showStep(page, "Goal");
  await expect(check).toContainText("16% of income");
  await expect(check).toContainText("₹2,000 more per month");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: /Review & download/ }).click();
  const path = await (await file).path();
  await showStep(page, "Spending");
  await rent.fill("40000");
  await showStep(page, "Goal");
  await expect(check).toContainText("meets the 20%");
  await page
    .locator('.projection-files input[type="file"]')
    .setInputFiles(await downloadedReport(path!));
  await expect(check).toContainText("16% of income");

  expect(await check.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await showStep(page, "Spending");
  await expect(rent).toHaveValue("42000");
});

test("guided bills support month and year intervals without losing a custom due date", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");
  const steps = page.getByRole("navigation", { name: "Salary planning steps" });
  await page
    .getByLabel("Take-home salary (INR)", { exact: true })
    .fill("80000");
  await page.getByRole("button", { name: /Next · Spending/ }).click();
  await page.getByLabel("Rent / home", { exact: true }).fill("17000");
  await page.getByRole("button", { name: /Next · Bills/ }).click();
  const unit = page.getByLabel("Occurrence", { exact: true });
  const repeat = page.getByLabel("Repeat every", { exact: true });
  const due = page.getByLabel("Next Payment after (Months)", { exact: true });
  await expect(unit).toHaveValue("year");
  await expect(repeat.locator("option")).toHaveCount(5);
  await page.getByLabel("Bill amount", { exact: true }).fill("6000");
  await repeat.selectOption("5");
  await expect(due).toHaveValue("60");
  await expect(page.locator(".budget-bill-total:visible strong")).toHaveText(
    "₹100",
  );
  await unit.selectOption("month");
  await expect(repeat.locator("option")).toHaveCount(12);
  await repeat.selectOption("2");
  await expect(due).toHaveValue("2");
  await expect(page.locator(".budget-bill-total:visible strong")).toHaveText(
    "₹3,000",
  );
  await due.fill("1");
  await unit.selectOption("year");
  await repeat.selectOption("5");
  await expect(due).toHaveValue("1");
  await expect(page.locator(".budget-bill")).toContainText(
    "After the next payment: ₹100",
  );
  await page.getByRole("button", { name: /Next · Safety net/ }).click();
  await page.getByRole("button", { name: /Next · Goal/ }).click();
  await expect(page.getByTestId("available-to-invest")).toHaveText("₹57,000");
  await expect(
    page.getByRole("button", { name: /Review & download/ }),
  ).toBeVisible();
  await steps.getByRole("button", { name: "Bills", exact: true }).click();
  await expect(repeat).toHaveValue("5");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await reopenWithReport(page);
  await showStep(page, "Bills");
  await expect(unit).toHaveValue("year");
  await expect(repeat).toHaveValue("5");
  await expect(due).toHaveValue("1");
});
