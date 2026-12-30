import { test, expect, type Page } from "./test";

const base = process.env.VITE_BASE_PATH || "/";
const sentence = (page: Page) => page.locator(".plain-result > p:visible");
const next = (page: Page) => page.locator(".plain-result-next > :visible");
const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test("home asks what you want to do and keeps the calculator", async ({
  page,
  request,
}) => {
  const html = await (await request.get(base)).text();
  expect(html).toContain("What do you want to do?");
  await page.goto(base);
  await expect(page.locator("h1:visible")).toContainText("SIP calculator");
  const choices = page.locator(".goal-chooser a");
  await expect(choices).toHaveCount(4);
  for (const [i, route] of [
    "salary-budget/",
    "loan-payoff/",
    "growth/",
    "freedom/",
  ].entries())
    await expect(choices.nth(i)).toHaveAttribute("href", base + route);
  expect(await fits(page)).toBe(true);
  await choices.filter({ hasText: "Grow my money" }).click();
  await expect(page).toHaveURL((url) => url.pathname === base + "growth/");
  await expect(sentence(page)).toContainText("yearly rate you entered");
});

test("salary result follows the budget and offers one next step", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");
  await expect(sentence(page)).toHaveText(
    "Enter your take-home salary to see your result.",
  );
  await expect(next(page)).toHaveCount(0);
  await page.getByLabel(/^Take-home salary \(/).fill("50000");
  await expect(sentence(page)).toContainText("saving and investing");
  await expect(next(page)).toHaveText("Next step: add your spending →");
  await next(page).click();
  await page.getByLabel("Rent / home", { exact: true }).fill("20000");
  await expect(sentence(page)).toContainText("₹20,000 goes to living costs");
  await expect(next(page)).toHaveText("Next step: plan your safety net →");
  await page.getByLabel("Rent / home", { exact: true }).fill("60000");
  await expect(sentence(page)).toContainText(
    "₹10,000 more each month than your ₹50,000 income",
  );
  await page.keyboard.press("Escape");
  await expect(next(page)).toHaveText("Next step: review your spending →");
  expect(await fits(page)).toBe(true);
});

test("loan result states the payoff and the assumed return", async ({
  page,
}) => {
  await page.goto(base + "loan-payoff/");
  const loan = page.getByRole("group", { name: "Loan 1", exact: true });
  await loan
    .getByLabel("Loan details available", { exact: true })
    .selectOption("balance");
  await loan.getByLabel("Outstanding balance", { exact: true }).fill("120000");
  await loan.getByLabel("Annual loan interest (%)", { exact: true }).fill("0");
  await loan.getByLabel("Remaining term (months)", { exact: true }).fill("12");
  await page.locator(".loan-next").click();
  await page
    .getByLabel("Monthly repayment budget", { exact: true })
    .fill("12000");
  await page.locator(".loan-next").click();
  await page.locator(".loan-next").click();
  await expect(sentence(page)).toContainText("last loan would be cleared in");
  await expect(sentence(page)).toContainText("₹0 paid in interest and fees");
  await expect(sentence(page)).toContainText("12% yearly return");
  await expect(next(page)).toHaveText("Next step: download this plan →");
  const download = page.waitForEvent("download");
  await next(page).click();
  await download;
  expect(await fits(page)).toBe(true);
});

test("growth result matches the projection and clears on invalid input", async ({
  page,
}) => {
  await page.goto(base + "growth/");
  await page.locator("#monthly").fill("10000");
  await page.locator("#stepup").fill("0");
  await page.locator("#years").fill("1");
  await page.locator("#rate").fill("0");
  const put = await page.locator("#invested").innerText();
  const end = await page.locator("#value").innerText();
  await expect(sentence(page)).toHaveText(
    `At the 0% yearly rate you entered, putting in ${put} over 1 year gives a projected ${end}.`,
  );
  await expect(next(page)).toHaveAttribute("href", base + "freedom/");
  await page.locator("#monthly").fill("0");
  await expect(sentence(page)).toHaveText(
    "Enter an investment amount to see a projected result.",
  );
  await page.locator("#years").fill("0");
  await expect(sentence(page)).toHaveCount(0);
  expect(await fits(page)).toBe(true);
});

test("retirement result covers reached, never reached, empty and invalid", async ({
  page,
}) => {
  await page.goto(base + "freedom/");
  await expect(sentence(page)).toContainText("% return and");
  await page.locator("#f-corpus").fill("1000000000");
  await expect(sentence(page)).toContainText("today are already enough");
  await expect(next(page)).toHaveAttribute("href", base + "survival/");
  await page.locator("#f-corpus").fill("0");
  await page.locator("#f-monthlyInvestment").fill("0");
  await expect(sentence(page)).toContainText("do not become enough");
  await expect(next(page)).toHaveAttribute("href", base + "growth/");
  await page.locator("#f-age").fill("");
  await expect(sentence(page)).toHaveCount(0);
  expect(await fits(page)).toBe(true);
});
