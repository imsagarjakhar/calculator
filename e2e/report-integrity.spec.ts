import { test, expect } from "./test";
import { readFile } from "node:fs/promises";
import { seal } from "./report-fixture";

const base = process.env.VITE_BASE_PATH || "/";
test("portable reports reject edits and unrelated files before changing inputs", async ({
  page,
  browser,
}) => {
  await page.goto(base + "salary-budget/");
  const salary = "Take-home salary (INR)";
  await page.getByLabel(salary, { exact: true }).fill("68432");
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download report", exact: true })
    .click();
  const report = await readFile((await (await pending).path())!, "utf8");
  const original = report.split("\n<!-- Financial AI Planner SHA-256 v1 ")[0];
  expect(report).toBe(seal(original));
  const other = await browser.newPage();
  try {
    await other.goto(new URL(base + "salary-budget/", page.url()).href);
    const input = other.locator("#budget-file");
    const load = (body: string, name = "my report.html") =>
      input.setInputFiles({
        name,
        mimeType: "text/html",
        buffer: Buffer.from(body),
      });
    const amount = other.getByLabel(salary, { exact: true });
    await load(report);
    await expect(amount).toHaveValue("68432");
    const altered = report.replace('"salary":68432', '"salary":88432');
    expect(altered).not.toBe(report);
    for (const [file, name] of [
      [altered, "edited.html"],
      [report.replace("Monthly overview", "Changed overview"), "changed.html"],
      [original, "old.html"],
      ['{"plan":{}}', "unrelated.html"],
      [report, "wrong.pdf"],
      ["<!doctype html><html></html>", "other.html"],
    ]) {
      await load(file, name);
      await expect(other.getByText(/Cannot import this file/)).toBeVisible();
      await expect(amount).toHaveValue("68432");
      await load(report);
      await expect(
        other.getByText("Your salary budget was restored."),
      ).toBeVisible();
    }
    await other.goto(new URL(base + "loan-payoff/", page.url()).href);
    await other
      .locator("#loan-file")
      .setInputFiles({
        name: "budget.html",
        mimeType: "text/html",
        buffer: Buffer.from(report),
      });
    await expect(other.locator(".loan-notice")).toContainText("this planner");
  } finally {
    await other.close();
  }
});
