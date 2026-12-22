import { test, expect } from "./test";
import { readFile } from "node:fs/promises";
const base = process.env.VITE_BASE_PATH || "/";

test("freedom offers corpus percentage and monthly income with matching annual context", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}freedom/`);
  await page
    .getByRole("button", { name: "Load example plan", exact: true })
    .click();
  await expect(page.locator("#f-incomeMode")).toHaveValue("expenses");
  await page.locator(".freedom-method summary").click();
  await page.locator("#freedomGoalCorpus").click();
  await expect(
    page.getByRole("slider", {
      name: "Annual withdrawal rate (%)",
      exact: true,
    }),
  ).toHaveValue("3");
  await page.locator("#f-corpus").fill("1200000");
  await expect(page.locator("#f-targetAge")).toHaveCount(0);
  await page.locator("#f-retirementExpense").fill("3000");
  await page.locator("#f-expectedReturn").fill("0");
  await page.locator("#f-inflation").fill("0");
  await expect(page.locator("#withdrawalPreview")).toContainText("₹3,000");
  await expect(page.locator("#f-corpus")).toHaveValue("12,00,000");
  await page.locator("#f-retirementExpense").fill("3150");
  await page.locator("#f-monthlyInvestment").fill("");
  await expect(page.locator(".freedom-value")).toContainText("Not reached");
  await page.locator("#f-monthlyInvestment").fill("30000");
  await expect(page.locator(".freedom-value")).toContainText("Age 30 + 2 mo");
  await page.locator("#f-retirementExpense").fill("3000");
  await page.locator("#f-withdrawalRate").fill("6");
  await expect(page.locator("#withdrawalRateValue")).toHaveText("6%");
  await expect(page.locator("#withdrawalPreview")).toContainText("₹6,000");
  await page.reload();
  await page.locator(".freedom-method summary").click();
  await expect(page.locator("#f-withdrawalRate")).toHaveValue("6");
  await page
    .getByRole("button", { name: "Preserve purchasing power", exact: true })
    .click();
  await expect(page.locator("#withdrawalGoal")).toBeHidden();
  await page.locator("#f-retirementExpense").fill("4000");
  await expect(page.locator("#spendingRatePreview")).toContainText(
    "4.00% of your projected corpus per year",
  );
  await page
    .getByRole("button", { name: "Use withdrawal rate", exact: true })
    .click();
  await expect(page.locator("#f-withdrawalRate")).toHaveValue("6");
  await page
    .getByRole("button", { name: "Preserve purchasing power", exact: true })
    .click();
  await expect(page.locator("#f-retirementExpense")).toHaveValue("4,000");
  await page
    .getByRole("button", { name: "Use withdrawal rate", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Your currency", exact: true })
    .selectOption("USD");
  await expect(page.locator("#withdrawalPreview")).toContainText("$6,000");
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download report", exact: true })
    .click();
  const file = await (await pending).path();
  const report = await readFile(file!, "utf8");
  expect(report).toContain("Corpus-based retirement income report");
  const snapshot = JSON.parse(
    report.match(
      /<script id="money-planner-calculation-data" type="application\/json">([\s\S]*?)<\/script>/,
    )![1],
  );
  expect(snapshot.inputs.withdrawalRate).toBe(6);
  await page.locator("#f-withdrawalRate").fill("2");
  await page.locator("#freedomImportFile").setInputFiles(file!);
  await expect(page.locator("#f-withdrawalRate")).toHaveValue("6");
  await page.getByLabel("About monthly investment", { exact: true }).click();
  await expect(page.locator("#investmentHelp")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .locator(".freedom-layout > section")
    .first()
    .screenshot({ path: info.outputPath("freedom-income-controls.png") });
  expect(errors).toEqual([]);
});

test("Freedom includes expenses after the chart end and respects pause", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await page.getByRole("button", { name: "Load example plan" }).click();
  await page.locator("#f-age").fill("90");
  await page.locator("#f-inflation").fill("0");
  await page.locator("#f-expectedReturn").fill("0");
  await page.locator("#f-retirementExpense").fill("2500");
  await expect(page.locator(".freedom-value")).toHaveText(
    "Already financially independent",
  );
  await page.getByRole("tab", { name: "Future expenses" }).click();
  for (const [year, amount] of [
    ["20", "1000000"],
    ["22", "6000000"],
  ]) {
    await page.locator("#events-freedom-year").fill(year);
    await page.locator("#events-freedom-amount").fill(amount);
    await page.locator("#freedomEvents [type=submit]").click();
  }
  await expect(
    page.locator(".event-row").filter({ hasText: "Reserved beyond plan" }),
  ).toHaveCount(2);
  await expect(page.locator(".event-impact")).toContainText("70,00,000");
  await expect(page.locator(".freedom-value")).toContainText("Not reached");
  for (const row of await page.locator(".event-row").all())
    await row.getByRole("button", { name: /^Pause/ }).click();
  await expect(page.locator(".freedom-value")).toHaveText(
    "Already financially independent",
  );
});

test("Expense coverage compares earlier SIP and lump sum options", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await page.getByRole("button", { name: "Load example plan" }).click();
  await page.locator("#f-age").fill("90");
  await page.locator("#f-corpus").fill("600000");
  await page.locator("#f-retirementExpense").fill("10000");
  await page.locator("#f-monthlyInvestment").fill("10000");
  for (const id of ["investmentGrowth", "inflation", "expectedReturn"])
    await page.locator("#f-" + id).fill("0");
  await expect(page.locator(".freedom-value")).toHaveText("Age 92 + 6 mo");
  await expect(page.locator("#earlierAmounts")).toContainText("₹20,000");
  await expect(page.locator("#earlierAmounts")).toContainText("₹3,00,000");
  await page.locator("#earlierMonth").press("Home");
  await expect(page.locator("#earlierAmounts")).toContainText("₹6,00,000");
  await page.locator("#f-corpus").fill("1200000");
  await expect(page.locator("#earlierCard")).toBeHidden();
  await expect(page.locator(".freedom-value")).toHaveText(
    "Already financially independent",
  );
});

test("One schedule connects retirement years to the matching months", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await page.getByRole("button", { name: "Load example plan" }).click();
  await expect(page.locator("main table")).toHaveCount(1);
  await page.getByRole("tab", { name: "Schedule" }).click();
  const rows = page.locator("#investmentScheduleRows tr");
  const closing = await rows.nth(2).locator("td").last().innerText();
  await page.locator('[data-plan-year="3"]').click();
  await expect(rows).toHaveCount(12);
  await expect(page.locator("#scheduleYear")).toHaveValue("3");
  await expect(rows.last().locator("td").last()).toHaveText(closing);
  await page.locator("#previousPlanYear").click();
  await expect(page.locator("#scheduleYear")).toHaveValue("2");
  await page.locator("#investmentYearly").click();
  await expect(rows).toHaveCount(70);
  await page.locator("#investmentMonthly").click();
  await expect(page.locator("#scheduleYear")).toHaveValue("2");
});

test("Future expenses update every tab and persist on reload", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await page.getByRole("button", { name: "Load example plan" }).click();
  const result = page.locator(".freedom-value");
  const original = await result.innerText();
  const expenses = page.getByRole("tab", { name: /Future expenses/ });
  await expenses.click();
  await page.locator("#events-freedom-amount").fill("1000000");
  await page.locator("#freedomEvents [type=submit]").click();
  await expect(result).not.toHaveText(original);
  const updated = await result.innerText();
  await expect(expenses).toContainText("(1)");
  for (const name of ["Chart", "Schedule", "Retire sooner"]) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
    await expect(page.locator("#freedomOutput")).toContainText(
      "Without future expenses",
    );
    await expect(result).toHaveText(updated);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.reload();
  await expect(result).toHaveText(updated);
  await expenses.click();
  await expect(page.locator(".event-row")).toHaveCount(1);
  await page.getByRole("button", { name: /^Pause/ }).click();
  await expect(result).toHaveText(original);
});
