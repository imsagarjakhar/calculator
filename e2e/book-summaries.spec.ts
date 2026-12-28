import { readFile } from "node:fs/promises";
import { mainMenu } from "./main-menu";
import { test, expect } from "./test";

const base = process.env.VITE_BASE_PATH || "/";

test("Learning opens the illustrated book and exports a private calendar event", async ({
  page,
}) => {
  await page.goto(base);
  await (await mainMenu(page))
    .getByRole("link", { name: "Book summaries" })
    .click();
  await expect(page).toHaveURL(/\/book-summaries\/$/);
  const card = page.getByRole("button", { name: /Die with Zero/ });
  await card.click();
  const reader = page.getByRole("dialog", { name: "Die with Zero" });
  await expect(reader.getByRole("button", { name: "Back" })).toBeDisabled();
  await page.keyboard.press("ArrowRight");
  await expect(reader.getByRole("heading")).toHaveText("Memory dividends");
  await page.keyboard.press("Escape");
  await expect(card).toContainText("Resume step 2");
  await card.click();
  await reader.getByRole("button", { name: "Back" }).click();
  for (let i = 1; i < 8; i++) {
    await expect(reader).toContainText("Step " + i + " of 8");
    await reader.getByRole("button", { name: "Next" }).click();
  }
  await reader.getByLabel("One experience").fill("Go hiking, together");
  await reader.getByLabel("When", { exact: true }).fill("2099-05-30");
  const download = page.waitForEvent("download");
  await reader.getByRole("button", { name: "Download .ics" }).click();
  const calendar = await readFile(await (await download).path(), "utf8");
  expect(calendar).toContain("DTSTART;VALUE=DATE:20990530");
  expect(calendar).toContain("SUMMARY:Go hiking\\, together");
  await reader.getByRole("button", { name: "Finish" }).click();
  await expect(reader).not.toBeVisible();
  await expect(card).toContainText("Start summary");
});

test("readers can jump to a step and swipe back on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base + "book-summaries/");
  await page.getByRole("button", { name: /Die with Zero/ }).click();
  const reader = page.getByRole("dialog", { name: "Die with Zero" });
  await reader.getByRole("button", { name: "Step 8: Your turn" }).click();
  await expect(reader).toContainText("Step 8 of 8");
  expect(await reader.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    320,
  );
  await reader.locator(".book-slide").evaluate((el) => {
    const touch = (clientX: number) =>
      new Touch({ identifier: 0, target: el, clientX, clientY: 120 });
    el.dispatchEvent(
      new TouchEvent("touchstart", { bubbles: true, touches: [touch(50)] }),
    );
    el.dispatchEvent(
      new TouchEvent("touchend", {
        bubbles: true,
        changedTouches: [touch(215)],
      }),
    );
  });
  await expect(reader).toContainText("Step 7 of 8");
  await reader.getByRole("button", { name: "Close summary" }).click();
  await expect(reader).not.toBeVisible();
});

test("readers can switch to Hindi and keep their chosen lessons", async ({
  page,
}) => {
  await page.goto(base + "book-summaries/");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await page.getByRole("link", { name: "सबक और पंक्तियाँ" }).click();
  await expect(page).toHaveURL(/\?book=die-with-zero$/);
  await page.getByRole("checkbox").first().check();
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.getByRole("button", { name: /सार पढ़िए/ }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "आप किस लिए बचा रहे हैं?",
  );
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "English" }).click();
  await expect(dialog).toContainText("What are you saving for?");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
});

test("readers can compare their time and keep a dream for later", async ({
  page,
}) => {
  await page.goto(base + "book-summaries/?book=die-with-zero");
  await expect(page.getByRole("tabpanel")).toContainText("About 40 more times");
  await page.getByRole("tab", { name: "Vacations left" }).click();
  await expect(page.getByRole("tabpanel")).toContainText(
    "About 100 vacations left",
  );
  await page.getByRole("tab", { name: "Your life in years" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("About 50 years");
  await page.getByLabel("Your dream").fill("See the northern lights");
  await page.getByRole("button", { name: "Add dream" }).click();
  await page.reload();
  const remove = page.getByRole("button", {
    name: "Remove: See the northern lights",
  });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(remove).toHaveCount(0);
});
