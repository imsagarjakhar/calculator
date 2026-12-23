import { test, expect } from "./test";

test(
  "theme follows navigation without resetting the projection",
  { tag: "@deploy" },
  async ({ page }) => {
    const base = process.env.VITE_BASE_PATH || "/";
    await page.goto(base);
    const light = page.getByRole("button", { name: "Switch to light theme" });
    const dark = page.getByRole("button", { name: "Switch to dark theme" });
    const root = page.locator("html");
    await expect(light).toBeInViewport();
    await expect(root).toHaveCSS("color-scheme", "dark");
    const period = page.getByRole("button", { name: "20 years", exact: true });
    await period.click();
    const amount = page.locator(".inv-balance strong");
    const value = await amount.innerText();
    await light.click();
    await expect(root).toHaveCSS("color-scheme", "light");
    await expect(period).toHaveAttribute("aria-pressed", "true");
    await expect(amount).toHaveText(value);
    await page.goto(base + "freedom/");
    await expect(dark).toBeInViewport();
    await expect(root).toHaveCSS("color-scheme", "light");
    await dark.click();
    await page.reload();
    await expect(light).toBeInViewport();
    await expect(root).toHaveCSS("color-scheme", "dark");
  },
);
