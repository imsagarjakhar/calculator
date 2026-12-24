import { downloadedReport } from "./report-fixture";
import { test, expect } from "./test";
import { readFile } from "node:fs/promises";
const base = process.env.VITE_BASE_PATH || "/";

test("freedom offers corpus percentage and monthly income with matching annual context", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}freedom/`);
  await expect(page.locator("#f-incomeMode")).toHaveValue("expenses");
  await expect(page.locator(".freedom-goal-switch")).toBeVisible();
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
  await expect(page.locator(".freedom-goal-switch")).toBeVisible();
  await expect(page.locator("#f-withdrawalRate")).toHaveValue("6");
  await page
    .getByRole("button", { name: "Preserve purchasing power", exact: true })
    .click();
  await expect(page.locator("#withdrawalGoal")).toBeHidden();
  await expect(page.getByRole("tab", { name: "Scenarios" })).toBeVisible();
  await expect(page.locator("#freedomScenarios")).toBeVisible();
  await expect(page.locator(".power-grid strong")).toHaveCount(4);
  const tops = await page
    .locator(".freedom-goal-switch button")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().top),
    );
  expect(new Set(tops).size).toBe(1);
  await page.locator("#f-retirementExpense").fill("4000");
  await expect(page.locator("#spendingRatePreview")).toContainText(
    "4.00% of your current corpus per year",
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
  await page.locator("#freedomImportFile").setInputFiles(await downloadedReport(file!));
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
    await expect(page.locator("#freedomOutput")).not.toContainText(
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

test("Increasing savings keeps the retirement target and clears the funded gap", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  for (const [key, value] of Object.entries({
    age: 30,
    retirementExpense: 30000,
    monthlyInvestment: 0,
    investmentGrowth: 7,
    inflation: 5,
    expectedReturn: 12,
    corpus: 5500000,
  }))
    await page.locator("#f-" + key).fill(String(value));
  await page.locator("#tab-expenses").click();
  // Match the screenshot's total required today using a synthetic future expense.
  await page.locator("#events-freedom-basis").selectOption("future");
  await page.locator("#events-freedom-amount").fill("927091");
  await page.locator("#freedomEvents [type=submit]").click();
  await page.locator("#tab-earlier").click();
  const target = page.locator("#earlierMonth"),
    amounts = page.locator("#earlierAmounts"),
    savings = page.locator("#f-corpus");
  await target.fill("10");
  await expect(amounts).toContainText("₹2,94,716");
  await page.reload();
  await expect(target).toHaveValue("10");
  await savings.clear();
  await savings.pressSequentially("5800000");
  await expect(target).toHaveValue("10");
  await expect(amounts).toContainText("₹0");
  await expect(amounts).toContainText("earliest projected retirement age");
  await page.locator("#explainFreedom").click();
  await expect(page.locator("#retirementCostRows dd")).toHaveText([
    "₹55,02,361",
    "₹5,83,645",
    "₹60,86,006",
    "₹58,00,000",
  ]);
  await expect(page.locator("#popupTarget")).toContainText("₹2,86,007 more");
  await page.keyboard.press("Escape");
  await target.fill("5");
  await expect(amounts).toContainText("₹1,38,403");
  await savings.fill("5900000");
  await expect(target).toHaveValue("5");
  await expect(amounts).toContainText("₹38,403");
});

test("A funded later date does not hide today's retirement gap", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  for (const [key, value] of Object.entries({
    age: 30,
    retirementExpense: 30000,
    monthlyInvestment: 0,
    investmentGrowth: 7,
    inflation: 5,
    expectedReturn: 10,
    corpus: 7000000,
  }))
    await page.locator("#f-" + key).fill(String(value));
  await page.locator("#tab-expenses").click();
  await page.locator("#events-freedom-year").fill("20");
  await page.locator("#events-freedom-amount").fill("2000000");
  await page.locator("#freedomEvents [type=submit]").click();
  await page.locator("#tab-earlier").click();
  const slider = page.locator("#earlierMonth"),
    amounts = page.locator("#earlierAmounts");
  await slider.fill("39");
  await page.locator("#f-corpus").fill("7400000");
  await expect(page.locator(".freedom-value")).toHaveText("Age 32 + 7 mo");
  await expect(page.locator("#freedomOutput")).toContainText("₹8,49,204 more");
  await expect(page.locator(".fire-metrics strong")).toHaveText([
    "₹74,00,000",
    "₹82,49,204",
    "₹94,65,920",
    "₹34,169",
  ]);
  await expect(amounts).toContainText("Age 33 + 3 mo");
  await expect(amounts).toContainText("₹0");
  await expect(amounts).toContainText("8 months earlier");
  await slider.press("Home");
  await expect(amounts).toContainText("₹8,49,204");
});

test("Withdrawal card compares current savings against the first month, separately from later shortfalls", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  for (const [k, v] of Object.entries({
    corpus: 7400000,
    retirementExpense: 30000,
    monthlyInvestment: 0,
    expectedReturn: 10,
    inflation: 5,
  }))
    await page.fill("#f-" + k, String(v));
  await page.click("#tab-expenses");
  await page.fill("#events-freedom-year", "20");
  await page.fill("#events-freedom-amount", "2000000");
  await page.click("#freedomEvents [type=submit]");
  await page.click("#tab-earlier");
  await expect(page.locator(".freedom-goal-switch")).toBeVisible();
  await page.click("#freedomGoalCorpus");
  await page.fill("#f-withdrawalRate", "6");
  await page.locator(".freedom-layout").evaluate((x) => x.scrollIntoView());
  const card = page.locator(".rate-check");
  const badge = card.locator(".rate-heading span");
  await expect(badge).toHaveCSS("background-color", "rgb(23, 99, 70)");
  await expect(badge).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(card).toHaveCSS("background-color", "rgb(25, 58, 53)");
  await page.getByRole("button", {name:"Switch to light theme"}).click();
  await expect(card).toHaveCSS("background-color", "rgb(233, 247, 238)");
  await page.getByRole("button", {name:"Switch to dark theme"}).click();
  await expect(card.locator("strong")).toHaveText([
    "₹32,884",
    "₹30,122",
    "₹2,762 extra",
  ]);
  await expect(page.locator(".rate-risk")).toContainText("Age 62 + 7 mo");
  await expect(card.locator(".rate-ring")).toContainText("100%");
  const longevity = page.locator(".rate-duration");
  await expect(longevity).toBeHidden();
  await page.click("#explainFreedom");
  await page.click("#tab-longevity");
  await expect(longevity).toBeVisible();
  await expect(page.locator("#planLongevity")).toContainText("Total unpaid costs");
  await expect(longevity).toContainText("32 years 6 months");
  await page.keyboard.press("Escape");
  await expect(longevity).toContainText("Age 62 + 7 mo");
  await page.fill("#f-withdrawalRate", "4.5");
  await expect(longevity).toContainText("Through age 100");
  await expect(card).toContainText("₹5,459 short");
  await expect(page.locator(".freedom-value")).toContainText("Age 34 + 4 mo");
  await page.fill("#f-withdrawalRate", "5");
  await expect(longevity).toContainText("59 years 1 month");
  await page.fill("#f-monthlyInvestment", "100000");
  await expect(longevity).toContainText("59 years 1 month");
  await page.fill("#f-monthlyInvestment", "0");
  await page.fill("#f-withdrawalRate", "4.75");
  await expect(card.locator(".rate-ring")).toContainText("86.4%");
  await expect(card).toContainText("₹4,089 short");
  const calculation = page.locator("#projectionFigures");
  await expect(calculation.locator("p").first()).toBeHidden();
  await page.click("#explainFreedom");
  await page.click("#tab-calculation");
  await expect(calculation).toBeVisible();
  await expect(calculation).toContainText("₹65,76,844 × 4.75% ÷ 12");
  await expect(calculation).not.toContainText("Without future expenses");
  await page.keyboard.press("Escape");
  await page.fill("#f-withdrawalRate", "4");
  await expect(card).toHaveCSS("background-color", "rgb(66, 37, 47)");
  await expect(badge).toHaveCSS("background-color", "rgb(158, 53, 65)");
  await expect(badge).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(card.locator(".rate-values strong").last()).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.getByRole("button", {name:"Switch to light theme"}).click();
  await expect(card).toHaveCSS("background-color", "rgb(255, 240, 238)");
  await expect(card.locator(".rate-values strong").last()).toHaveCSS("color", "rgb(129, 43, 38)");
  await page.getByRole("button", {name:"Switch to dark theme"}).click();
  await expect(card.locator("strong")).toHaveText([
    "₹21,923",
    "₹30,122",
    "₹8,199 short",
  ]);
  await expect(page.locator(".freedom-value")).toHaveText("Age 36 + 10 mo");
  await page.fill("#f-retirementExpense", "20000");
  await expect(card).toContainText("First month covered");
  await expect(card.locator("strong").first()).toHaveText("₹21,923");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Breakdown previews expense impact without changing any of the three plans", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await expect(page.locator("[data-example-load]")).toHaveCount(0);
  await page.click("#explainFreedom");
  await expect(page.locator("#includeFuture")).toBeDisabled();
  await expect(page.locator("#explainFreedom")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator("#earlierTitle")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator("#earlierAmounts strong").first()).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.keyboard.press("Escape");
  for (const [k, v] of Object.entries({
    corpus: 6000000,
    retirementExpense: 50000,
    monthlyInvestment: 0,
    expectedReturn: 12,
    inflation: 5,
  }))
    await page.fill("#f-" + k, String(v));
  await page.click("#tab-expenses");
  await page.fill("#events-freedom-year", "20");
  await page.fill("#events-freedom-amount", "2000000");
  await page.click("#freedomEvents [type=submit]");
  await page.click("#tab-earlier");
  await expect(page.locator(".freedom-goal-switch")).toBeVisible();
  for (const id of ["Expenses", "Spending", "Corpus"]) {
    await page.click("#freedomGoal" + id);
    await expect(page.locator(".fund-stats strong")).toHaveCount(4);
    await expect(page.locator("#freedomOutput")).not.toContainText("Without future expenses");
    await expect(page.locator("#freedomOutput")).not.toContainText("12% return · 5% inflation");
    const shown = await page.locator(".fund-banner").innerText();
    await page.click("#explainFreedom");
    const toggle = page.locator("#includeFuture"),
      age = page.locator("#impactAge");
    await expect(toggle).toBeChecked();
    await expect(page.locator("#breakdownAssumptions")).toHaveText("Through age 100 · 12% return · 5% inflation");
    await expect(age).toContainText("Without expenses");
    const before = await age.innerText();
    if (id === "Expenses") {
      await expect(age).toContainText("Age 38 + 1 mo");
      await expect(age).toContainText("1 year 7 months later");
      await expect(page.locator("#popupTarget")).toContainText("61.5%");
    }
    await toggle.uncheck();
    await expect(age).not.toHaveText(before);
    if (id === "Expenses")
      await expect(age.locator("b")).toHaveText("Age 36 + 6 mo");
    await page.getByRole("button", { name: "Close breakdown" }).click();
    await expect(page.locator("#retirementCost")).toBeHidden();
    expect(await page.locator(".fund-banner").innerText()).toBe(shown);
    await expect(page.locator("#expenseCount")).toContainText("(1)");
  }
  await page.reload();
  await page.click("#explainFreedom");
  await expect(page.locator("#includeFuture")).toBeChecked();
});

test("FIRE chart uses an opaque tooltip in both themes", async ({ page }) => {
  await page.goto(base + "freedom/");
  await page.locator("#tab-chart").click();
  const chart = page.locator("#freedomChart svg[tabindex]");
  const popup = page.locator("#freedomChart .chart-tooltip");
  for (const [surface, ink] of [
    ["rgb(22, 30, 43)", "rgb(236, 243, 255)"],
    ["rgb(255, 255, 255)", "rgb(22, 34, 57)"],
  ]) {
    await chart.focus();
    await chart.press("ArrowRight");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("background-color", surface);
    await expect(popup.locator("strong")).toHaveCSS("color", ink);
    await expect(popup.locator("b").first()).toHaveCSS("color", ink);
    await chart.press("Escape");
    await page.locator(".mid-theme").click();
  }
});
