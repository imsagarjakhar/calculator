import type { Page } from "./test";

export async function mainMenu(page: Page) {
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  if ((page.viewportSize()?.width ?? 1180) < 1180 && !(await nav.isVisible())) {
    await page.getByRole("button", { name: "Open navigation" }).click();
  }
  return nav;
}
