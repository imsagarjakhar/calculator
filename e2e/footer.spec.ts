import { test, expect } from "./test";

const base = process.env.VITE_BASE_PATH || "/";

test("all public pages include the compact footer and its links", async ({
  request,
}) => {
  const sitemap = await (await request.get(base + "sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const footer =
      html.match(/<footer class="site-footer">([\s\S]*?)<\/footer>/)?.[1] ?? "";
    expect(footer, path).toContain("More tools");
    const links = [...footer.matchAll(/href="([^"]+)"/g)];
    expect(links, path).toHaveLength(20);
    for (const [, link] of links) {
      if (!link.startsWith("#"))
        expect(paths, path).toContain(link.split("#")[0]);
    }
  }
});

test("compact footer opens with the keyboard and returns to the top", async ({
  page,
}) => {
  await page.goto(base + "salary-budget/");
  const footer = page.locator("footer.site-footer");
  const more = footer.locator("summary");
  const tools = footer.locator(".footer-tools");
  async function checkAlignment() {
    const cards = (await page.locator(".budget-workspace").boundingBox())!;
    const panel = (await footer.locator(".site-footer-inner").boundingBox())!;
    expect(Math.abs(panel.x - cards.x)).toBeLessThan(1);
    expect(Math.abs(panel.width - cards.width)).toBeLessThan(1);
  }
  await checkAlignment();
  await expect(tools).toBeHidden();
  await more.press("Enter");
  await expect(tools).toBeVisible();
  await checkAlignment();
  await expect(
    tools.getByRole("link", { name: "Currency converter" }),
  ).toHaveAttribute("href", base + "currency-converter/");
  expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await more.press("Space");
  await expect(tools).toBeHidden();
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
