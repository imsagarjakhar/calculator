import { downloadedReport } from "./report-fixture";
import { test, expect } from "./test";
import { readFile } from "node:fs/promises";
const base = process.env.VITE_BASE_PATH || "/";
for (const item of [
  {
    route: "salary-budget",
    kind: "budget",
    label: "Take-home salary (USD)",
    restoredLabel: "Take-home salary (USD)",
    initial: "",
  },
  {
    route: "loan-payoff",
    kind: "loan",
    label: "Monthly repayment budget",
    restoredLabel: "Monthly repayment budget",
    initial: "25000",
  },
]) {
  test(`${item.kind} shared header controls and hidden-data HTML report round trip`, async ({
    page,
    context,
  }, info) => {
    await page.goto(`${base}${item.route}/`);
    if (item.kind === "loan") {
      await expect(
        page.getByRole("button", { name: "Load example plan" }),
      ).toHaveCount(0);
      page.once("dialog", (dialog) => dialog.accept());
      await page.locator("#loan-reset").click();
      await page.locator(".loan-next").click();
    }
    const header = page.getByRole("group", { name: "Plan reports" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page
      .getByRole("combobox", { name: "Your currency", exact: true })
      .selectOption("USD");
    await expect(page.getByLabel(item.label, { exact: true })).toHaveValue(
      item.initial,
    );
    await page.getByLabel(item.label, { exact: true }).fill("65000");
    await page.reload();
    if (item.kind === "loan") await page.locator(".loan-next").click();
    await expect(
      page.getByRole("combobox", { name: "Your currency", exact: true }),
    ).toHaveValue("USD");
    if (item.kind === "budget") {
      await expect(page.getByLabel(item.label, { exact: true })).toHaveValue(
        "",
      );
      await page.getByLabel(item.label, { exact: true }).fill("65000");
    }
    const downloaded = page.waitForEvent("download");
    await header
      .getByRole("button", { name: "Download report", exact: true })
      .click();
    const file = await (await downloaded).path();
    const html = await readFile(file!, "utf8");
    expect(html).toContain('type="application/json"');
    const report = await context.newPage();
    await report.setContent(html);
    await expect(report.locator("#money-planner-restore-data")).toBeHidden();
    expect(await report.locator("body").innerText()).not.toContain('"schema"');
    await report.close();
    await page.getByLabel(item.label, { exact: true }).fill("99000");
    await page
      .locator(`#${item.kind}-file`)
      .setInputFiles(await downloadedReport(file!));
    if (item.kind === "loan") {
      await expect(
        page.getByRole("status").filter({ hasText: "was restored" }),
      ).toBeVisible();
      await page.locator(".loan-next").click();
    }
    await expect(page.getByLabel(item.label, { exact: true })).toHaveValue(
      "65000",
    );
    if (item.kind === "budget")
      await expect(
        page.getByRole("status").filter({ hasText: "was restored" }),
      ).toBeVisible();
    page.once("dialog", (d) => d.dismiss());

    await header.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByLabel(item.label, { exact: true })).toHaveValue(
      "65000",
    );
    page.once("dialog", (d) => d.accept());

    await header.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(
      page.getByRole("combobox", { name: "Your currency", exact: true }),
    ).toHaveValue(item.kind === "budget" ? "USD" : "INR");
    if (item.kind === "loan") await page.locator(".loan-next").click();
    await expect(
      page.getByLabel(item.restoredLabel, { exact: true }),
    ).toHaveValue(item.initial);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`${item.kind}-header.png`),
      fullPage: false,
    });
  });
}
