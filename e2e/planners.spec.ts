import { seal } from "./report-fixture";
import { mainMenu } from "./main-menu";
import { test as base, expect, type Page } from "./test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const appBase = process.env.VITE_BASE_PATH || "/";
const appPath = (route: string) => appBase + route.replace(/^\//, "");

const load = createRequire(process.cwd() + "/package.json");
const Growth = load("./bkp/growth-engine.js");
const Survival = load("./bkp/survival-engine.js");
const Custom = load("./bkp/custom-engine.js");
const Report = load("./bkp/calculator-report.js");
const CustomReport = load("./bkp/custom-report.js");

const test = base.extend<{ consoleCheck: void }>({
  consoleCheck: [
    async ({ page, context }, use) => {
      await context.route(
        "https://raw.githubusercontent.com/imsagarjakhar/vlog/**",
        (route) => route.fulfill({ json: { version: 1, posts: [] } }),
      );
      await context.route(
        "https://api.github.com/repos/imsagarjakhar/vlog/contents/vlogs/index.json*",
        (route) =>
          route.fulfill({
            json: {
              type: "file",
              encoding: "base64",
              content: Buffer.from(
                JSON.stringify({ version: 1, posts: [] }),
              ).toString("base64"),
            },
          }),
      );
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      expect(
        errors,
        "No browser runtime, React, CSP or resource errors",
      ).toEqual([]);
    },
    { auto: true },
  ],
});
async function downloadText(page: Page, selector: string) {
  const pending = page.waitForEvent("download");
  await page.locator(selector).click();
  const download = await pending;
  return {
    text: await readFile((await download.path())!, "utf8"),
    filename: download.suggestedFilename(),
  };
}
async function upload(
  page: Page,
  selector: string,
  text: string,
  name = "saved-report.html",
) {
  await page.locator(selector).setInputFiles({
    name,
    mimeType: name.endsWith(".json") ? "application/json" : "text/html",
    buffer: Buffer.from(text),
  });
}
const routes = [
  ["/growth/", "Step-up SIP calculator"],
  ["/survival/", "SWP calculator for retirement"],
  ["/custom-plan/", "Goal Planning"],
  ["/freedom/", "Financial independence calculator (FIRE)"],
  ["/bucket-plan/", "Retirement bucket strategy"],
] as const;

test("clean routes support navigation, reloads, browser history and old bookmarks", async ({
  page,
}, info) => {
  await page.goto(appPath("/"));
  await expect(page.locator("h1:visible")).toContainText("SIP calculator");
  await page
    .getByText("Is this an AI financial planner?", { exact: true })
    .click();
  await expect(page.locator(".home-data-notice")).toContainText(
    "do not use generative AI",
  );
  await page.screenshot({
    path: info.outputPath("landing.png"),
    fullPage: false,
  });
  await page.locator(".growth-choice").click();
  expect(new URL(page.url()).pathname).toBe(appPath("/growth/"));
  await page.reload();
  await expect(page.locator("h1:visible")).toContainText("Step-up SIP");
  await (await mainMenu(page)).getByText("Retirement",{exact:true}).click();
  await (await mainMenu(page)).getByRole("link",{name:"FIRE",exact:true}).click();
  await page.locator(".retirement-nav").getByRole("link", { name: "Savings lifespan", exact: true }).click();
  expect(new URL(page.url()).pathname).toBe(appPath("/survival/"));
  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === appPath("/freedom/"));
  await page.goBack();
  await expect(page.locator("h1:visible")).toContainText("Step-up SIP");
  await page.goForward();
  await page.goForward();
  await expect(page.locator("h1:visible")).toContainText(
    "SWP calculator for retirement",
  );
  await page.locator('#plannerNav [data-screen="home"]').click();
  expect(new URL(page.url()).pathname).toBe(appPath("/"));
  await page.locator(".custom-choice").click();
  expect(new URL(page.url()).pathname).toBe(appPath("/custom-plan/"));
  await page.locator(".back-to-planners").click();
  expect(new URL(page.url()).pathname).toBe(appPath("/"));
  for (const name of ["custom-plan", "freedom", "bucket-plan"]) {
    await page.goto(appPath("/" + name + ".html"));
    expect(new URL(page.url()).pathname).toBe(appPath("/" + name + "/"));
    await page.reload();
    await expect(page.locator("h1:visible")).toHaveCount(1);
  }
  await page.goto(appPath("/index.html#growth"));
  await expect(page.locator("h1:visible")).toContainText("Step-up SIP");
  expect(new URL(page.url()).pathname).toBe(appPath("/growth/"));
  expect(new URL(page.url()).hash).toBe("");
});

test("search engines can read content, links and consistent metadata without JavaScript", async ({
  browser,
  request,
}) => {
  // This is a nine-page crawl with forms, disclosures and metadata checks.
  test.slow();
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: `http://127.0.0.1:${process.env.PREVIEW_PORT || "4173"}`,
  });
  const staticPage = await context.newPage();
  try {
    await staticPage.goto(appPath("/"));
    await expect(staticPage.locator("#welcomeTitle")).toContainText(
      "SIP calculator",
    );
    await expect(staticPage.locator(".planning-guide")).toHaveCount(0);
    await staticPage.locator(".home-guide-link").click();
    await expect(staticPage.locator("#financialPlanningTitle")).toHaveText(
      "How to do financial planning, step by step",
    );
    await expect(staticPage.locator(".planning-steps > li")).toHaveCount(6);
    await staticPage.goto(appPath("/"));
    await expect(staticPage.locator(".home-wordmark")).toHaveText(
      "Financial AI Planner",
    );
    await expect(staticPage.locator(".growth-choice")).toHaveAttribute(
      "href",
      appPath("/growth/"),
    );
    await expect(staticPage.locator(".survival-choice")).toHaveAttribute(
      "href",
      appPath("/survival/"),
    );
    await expect(
      staticPage.locator(".home-data-notice [data-nosnippet]"),
    ).toContainText("Your financial plan stays in your browser.");
    await staticPage.locator(".growth-choice").click();
    await expect(staticPage.locator("h1")).toHaveText(
      "Step-up SIP calculator",
    );
    const calculatorContent: Record<
      string,
      { input: RegExp; summary: string; explanation: string }
    > = {
      "growth/": {
        input: /Starting monthly investment/,
        summary: "How the calculation works, source references & limitations",
        explanation: "For month m:",
      },
      "survival/": {
        input: /Current corpus/,
        summary: "Calculation method & assumptions",
        explanation: "Daily return =",
      },
      "custom-plan/": {
        input: /Monthly investment \(SIP\)/,
        summary: "How we calculate results and save your plan",
        explanation: "Each asset grows at the monthly rate",
      },
      "freedom/": {
        input: /Savings & investments today/,
        summary: "How this estimate works",
        explanation: "The default is 3%, adjustable from 2–6%.",
      },
      "bucket-plan/": {
        input: /Savings at withdrawal start/,
        summary: "Understand the model before using the result",
        explanation: "No extra capital is invented.",
      },
      "salary-budget/": {
        input: /Take-home salary/,
        summary: "A starting point, not a rule.",
        explanation: "The 50 / 30 / 20 template splits take-home income",
      },
      "loan-payoff/": {
        input: /Original loan amount/,
        summary: "About these comparisons",
        explanation: "Loan interest uses annual nominal rate ÷ 12.",
      },
    };
    for (const route of [
      "",
      "growth/",
      "survival/",
      "custom-plan/",
      "freedom/",
      "bucket-plan/",
      "salary-budget/",
      "loan-payoff/",
      "learn/",
    ]) {
      await staticPage.goto(appPath(route));
      await expect(staticPage.locator("h1")).toHaveCount(1);
      const calculator = calculatorContent[route];
      if (calculator) {
        await expect(staticPage.getByLabel(calculator.input)).toBeVisible();
        // Retirement and bucket amounts are text fields so they can show digit grouping.
        const field = staticPage.getByLabel(calculator.input);
        if (route === "freedom/" || route === "bucket-plan/")
          await expect(field).toHaveAttribute("inputmode", "decimal");
        else await expect(field).toHaveAttribute("type", "number");
        const summary = staticPage.getByText(calculator.summary, {
          exact: true,
        });
        await expect(summary).toBeVisible();
        const method = summary.locator("..");
        await expect(method).toContainText(calculator.explanation);
        await summary.click();
        await expect(method).toHaveAttribute("open", "");
        await expect(
          method.locator("p").filter({
            hasText: calculator.explanation,
          }),
        ).toBeVisible();
      }
      const canonical = "https://intimetec.org/" + route;
      await expect(staticPage.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        canonical,
      );
      const title = await staticPage.title();
      const tabTitles: Record<string, string> = {
        "": "Financial AI Planner",
        "growth/": "SIP Calculator",
        "survival/": "Retirement Planner",
        "custom-plan/": "Goal Planning",
        "salary-budget/": "Salary Planner",
        "loan-payoff/": "Loan Repayment",
      };
      if (route in tabTitles) expect(title).toBe(tabTitles[route]);
      else expect(title).toContain("Financial AI Planner");
      const description = staticPage.locator('meta[name="description"]');
      await expect(description).toHaveCount(1);
      const descriptionText = await description.getAttribute("content");
      expect(descriptionText!.length).toBeGreaterThan(60);
      for (const [attribute, name, value] of [
        ["property", "og:title", title],
        ["property", "og:description", descriptionText!],
        ["property", "og:url", canonical],
        ["name", "twitter:title", title],
        ["name", "twitter:description", descriptionText!],
      ]) {
        const tag = staticPage.locator(`meta[${attribute}="${name}"]`);
        await expect(tag).toHaveCount(1);
        await expect(tag).toHaveAttribute("content", value);
      }
      const graph = JSON.parse(
        (await staticPage
          .locator('script[type="application/ld+json"]')
          .textContent()) || "{}",
      )["@graph"];
      expect(
        graph.find((item: any) => item["@type"] === "WebSite").alternateName,
      ).toContain("intimetec.org");
      expect(graph.find((item: any) => item["@type"] === "WebPage").url).toBe(
        canonical,
      );
      await expect(
        staticPage.locator('meta[name="robots"]'),
      ).not.toHaveAttribute("content", /noindex/);
      await expect(
        staticPage.locator(
          '.site-footer nav[aria-label="Calculator directory"] a',
        ),
      ).toHaveCount(14);
      await expect(
        staticPage.locator(
          '.site-footer nav[aria-label="Website information"] a',
        ),
      ).toHaveCount(4);
    }
    const sitemap = await (await request.get(appPath("sitemap.xml"))).text();
    for (const route of [
      "",
      "growth/",
      "survival/",
      "custom-plan/",
      "freedom/",
      "bucket-plan/",
      "salary-budget/",
      "loan-payoff/",
      "learn/",
    ])
      expect(sitemap).toContain(`<loc>https://intimetec.org/${route}</loc>`);
  } finally {
    await context.close();
  }
});

test("search metadata follows client navigation and browser history", async ({
  page,
}) => {
  await page.goto(appPath("/"));
  const homeTitle = await page.title();
  await page.locator(".growth-choice").click();
  await expect(page).toHaveTitle("SIP Calculator");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://intimetec.org/social/growth.png",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://intimetec.org/social/growth.png",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://intimetec.org/growth/",
  );
  await (await mainMenu(page)).getByText("Retirement",{exact:true}).click();
  await (await mainMenu(page)).getByRole("link",{name:"FIRE",exact:true}).click();
  await page.locator(".retirement-nav").getByRole("link", { name: "Savings lifespan", exact: true }).click();
  await expect(page).toHaveTitle("Retirement Planner");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://intimetec.org/social/survival.png",
  );
  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === appPath("/freedom/"));
  await page.goBack();
  await expect(page).toHaveTitle("SIP Calculator");
  await page.goBack();
  await expect(page).toHaveTitle(homeTitle);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://intimetec.org/social/home.png",
  );
});

test("custom plan accepts a name before the target and SIP", async ({ page }) => {
  await page.goto(appPath("/custom-plan/"));
  const name = page.locator("#planName");
  const error = page.locator("#error");
  await name.clear();
  await name.pressSequentially("1 Cr Value");
  await name.press("Tab");
  await expect(error).toBeHidden();
  await expect(page.locator("#exportReport")).toBeDisabled();
  await page.locator("#targetToday").fill("10000000");
  await expect(error).toBeHidden();
  await page.locator("#defaultSip").fill("20000");
  await expect(page.locator("#exportReport")).toBeEnabled();
  await page.locator("#targetToday").fill("-1");
  await expect(error).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("1 Cr Value");
  await expect(page.locator("#targetToday")).toHaveValue("10000000");
});

test("styled calendars select dates and months, respect limits and always dismiss", async ({
  page,
}, info) => {
  await page.goto(appPath("/custom-plan/"));
  await page.locator("#targetToday").fill("10000000");
  await page.locator("#defaultSip").fill("20000");
  await page.locator("#startMonth").fill("2024-01");
  await page.locator("#endMonth").fill("2025-12");
  const openEnd = page.locator("#endMonth").locator("..").getByRole("button");
  const dialog = page.getByRole("dialog");
  await openEnd.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("End month");
  await dialog.getByLabel("Calendar year").fill("2026");
  await dialog
    .getByRole("button", { name: "February 2026", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("#endMonth")).toHaveValue("2026-02");
  await expect(page.locator("#durationHint")).toContainText("2 years 2 months");
  await expect(openEnd).toBeFocused();
  for (const mode of ["close", "cancel", "escape", "outside"]) {
    await openEnd.click();
    await expect(dialog).toBeVisible();
    if (mode === "close")
      await dialog
        .getByRole("button", { name: "Close calendar", exact: true })
        .click();
    if (mode === "cancel")
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    if (mode === "escape") await page.keyboard.press("Escape");
    if (mode === "outside") await page.mouse.click(3, 3);
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("#endMonth")).toHaveValue("2026-02");
    await expect(openEnd).toBeFocused();
  }
  const openStart = page
    .locator("#startMonth")
    .locator("..")
    .getByRole("button");
  await openStart.click();
  await dialog.getByLabel("Calendar year").fill("2000");
  await expect(
    dialog.getByRole("button", { name: "Previous year", exact: true }),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.locator(".goal-steps").getByText("Loans").click();
  await page.locator("#loanStartDate").fill("2024-02-28");
  await page
    .locator("#loanStartDate")
    .locator("..")
    .getByRole("button")
    .click();
  await expect(
    dialog.getByRole("button", { name: "29 February 2024", exact: true }),
  ).toBeEnabled();
  await page.screenshot({ path: info.outputPath("date-calendar.png") });
  await dialog
    .getByRole("button", { name: "29 February 2024", exact: true })
    .click();
  await expect(page.locator("#loanStartDate")).toHaveValue("2024-02-29");
  await page
    .locator("#loanStartDate")
    .locator("..")
    .getByRole("button")
    .click();
  await dialog.getByLabel("Calendar year").fill("2025");
  await expect(
    dialog.getByRole("button", { name: "29 February 2025", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator(".goal-steps").getByText("Goal").click();
  await page.locator("#endMonth").fill("2026-03");
  await expect(page.locator("#durationHint")).toContainText("2 years 3 months");
  await page.reload();
  await expect(page.locator("#endMonth")).toHaveValue("2026-03");
});

test("bucket month picker updates the plan and stays within mobile viewport", async ({
  page,
}, info) => {
  await page.goto(appPath("/bucket-plan/"));
  await expect(page.locator("[data-example-load]")).toHaveCount(0);
  const input = page.locator("#b-startMonth");
  await input.locator("..").getByRole("button").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Calendar year").fill("2027");
  await page.screenshot({ path: info.outputPath("month-calendar.png") });
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await dialog.getByRole("button", { name: "June 2027", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    dialog.getByRole("button", { name: "July 2027", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(input).toHaveValue("2027-07");
  await page.reload();
  await expect(input).toHaveValue("2027-07");
});

test("all five calculators load with consistent controls, editable dates and responsive layouts", { tag: "@deploy" }, async ({
  page,
}, info) => {
  for (const [route, heading] of routes) {
    await page.goto(appPath(route));
    const firstAmount = page.locator({
      "/growth/": "#monthly", "/survival/": "#s-corpus", "/custom-plan/": "#defaultSip",
      "/freedom/": "#f-corpus", "/bucket-plan/": "#b-monthly",
    }[route]);
    await expect(page.getByRole("button", { name: "Load example plan" })).toHaveCount(0);
    if (route === "/custom-plan/") {
      await expect(firstAmount).toHaveValue("");
      await page.locator("#targetToday").fill("10000000");
      await page.locator("#defaultSip").fill("20000");
    }
    await expect(firstAmount).not.toHaveValue("");
    await expect(page.locator("h1:visible")).toContainText(heading);
    const toolbar = page.getByRole("group", {name:"Plan reports"});
    await expect(page.locator(".report-actions-title:visible")).toHaveCount(0);
    await expect(page.locator(".planner-context:visible")).toHaveCount(1);
    await expect(toolbar.locator("button > svg")).toHaveCount(3);
    for (const name of ["Import report", "Download report"]) {
      await expect(toolbar.getByRole("button", {name, exact:true})).toBeVisible();
    }
    await toolbar.getByLabel("Plan options").click();
    await expect(toolbar.getByRole("button",{name:"Reset",exact:true})).toBeVisible();
    {
      const options = toolbar.getByLabel("Plan options");
      const popover = toolbar.locator(".projection-popover");
      await page.getByRole("navigation", { name: "Breadcrumb" }).locator("[aria-current=page]").click();
      await expect(popover).toBeHidden();
      await options.click();
      await page.keyboard.press("Escape");
      await expect(popover).toBeHidden();
      await expect(options).toBeFocused();
    }
    await expect(page.getByRole("combobox", {name:"Your currency",exact:true}).locator("option")).toHaveText([
      "INR — ₹",
      "SAR — ر.س",
      "USD — $",
      "AED — د.إ",
      "EUR — €",
      "GBP — £",
    ]);
    await expect(
      page.getByText("The planner could not start", { exact: true }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      route + " stays within viewport",
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(route.replace(/\W/g, "") + ".png"),
      fullPage: false,
    });
  }
});

test("disabled Growth assets and loans stay out of projections without deleting saved entries", async ({
  page,
}) => {
  const position = {
    assets: [
      { name: "Saved investment", amount: 250000, rate: 12, liquid: true },
    ],
    loans: [
      {
        name: "Saved loan",
        balance: 100000,
        rate: 8,
        totalMonths: 120,
        remainingMonths: 120,
        source: "income",
      },
    ],
  };
  await page.addInitScript((saved) => {
    localStorage.setItem("growth-position-v1-INR", JSON.stringify(saved));
  }, position);
  await page.goto(appPath("/growth/"));
  await expect(page.locator("[data-example-load]")).toHaveCount(0);
  for (const name of ["Fixed Deposit", "Gold", "Equity Mutual Fund"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#heading")).toContainText(name);
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#growthHoldings")).toBeHidden();
    await expect(
      page.locator("#hold-assets-form, #hold-loans-form"),
    ).toHaveCount(0);
    await expect(page.locator("#wealthSummary")).toBeHidden();
    await expect(page.locator("#goalNote")).not.toContainText(
      "assets not available",
    );
    await expect(page.locator("#tableHead")).not.toContainText(
      /EMIs|debt|Net wealth|Available to withdraw/i,
    );
    await page.locator("#chart").focus();
    await page.locator("#chart").press("ArrowRight");
    await expect(page.locator("#growthScreen .chart-tooltip")).toContainText(
      "Value with extra deposits",
    );
    await expect(
      page.locator("#growthScreen .chart-tooltip"),
    ).not.toContainText(/assets|debt|loans/i);
  }
  const inputs = {
    monthly: 10000,
    stepup: 5,
    years: 2,
    rate: 8,
    goal: 1000000,
    inflation: 5,
  };
  for (const [key, value] of Object.entries(inputs))
    await page.locator("#" + key).fill(String(value));
  const expected = Growth.projectPlan(inputs, [], [], {
    assets: [],
    loans: [],
  });
  await expect(page.locator("#exactValue")).toContainText(
    Math.round(expected.balance).toLocaleString("en-IN"),
  );
  await page
    .getByText("How the calculation works, source references & limitations", {
      exact: true,
    })
    .click();
  expect(await page.locator("#growthScreen").innerText()).not.toMatch(
    /net wealth|existing assets|outstanding loans|remaining debt|assets not available/i,
  );
  await page.getByRole("button", {name:"Schedule",exact:true}).click();
  const csv = (await downloadText(page, "#exportMonthly")).text;
  expect(csv).not.toMatch(
    /net wealth|existing assets|outstanding debt|EMIs|available for withdrawals|Starting assets/i,
  );
  expect(csv).toContain("Cumulative contributions");
  await page.locator("#monthlyView").click();
  await expect(page.locator("#tableHead tr th")).toHaveCount(9);
  await expect(
    page.locator("#tableBody tr").first().locator("th,td"),
  ).toHaveCount(9);
  const downloaded = await downloadText(page, "#growthReport");
  const report = Report.read(downloaded.text, "growth");
  expect(report.position).toEqual({ assets: [], loans: [] });
  const reportText = downloaded.text
    .replace(/<details class="backup">[\s\S]*?<\/details>/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<style>[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]*>/g, " ");
  expect(reportText).not.toMatch(
    /net wealth|existing assets|current loans|remaining debt|EMIs paid|Available to withdraw/i,
  );

  await page.locator("#reset").click();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("growth-position-v1-INR")!),
    ),
  ).toEqual(position);
  await page.goto(appPath("/custom-plan/"));
  await page.locator("#planName").fill("Home");
  await page.locator("#targetToday").fill("10000000");
  await page.locator("#defaultSip").fill("20000");
  const steps = page.locator(".goal-steps");
  await steps.getByText("Assets").click();
  await expect(page.locator("#assetForm")).toBeVisible();
  await steps.getByText("Loans").click();
  await expect(page.locator("#loanForm")).toBeVisible();
});

test("Growth matches the existing engine, persists edits, survives navigation, exports and imports", { tag: "@deploy" }, async ({
  page,
}) => {
  await page.goto(appPath("/growth/"));
  const inputs = {
    monthly: 10000,
    stepup: 5,
    years: 5,
    rate: 8,
    goal: 10000000,
    inflation: 6,
  };
  for (const [key, value] of Object.entries(inputs))
    await page.locator("#" + key).fill(String(value));
  const expected = Growth.projectPlan(inputs, [], [], {
    assets: [],
    loans: [],
  });
  await expect(page.locator("#exactValue")).toContainText(
    Math.round(expected.balance).toLocaleString("en-IN"),
  );
  await expect(page.locator("#tableBody tr")).toHaveCount(5);
  await (await mainMenu(page)).getByText("Retirement",{exact:true}).click();
  await (await mainMenu(page)).getByRole("link",{name:"FIRE",exact:true}).click();
  await page.locator(".retirement-nav").getByRole("link", { name: "Savings lifespan", exact: true }).click();
  await page.locator("#s-swp").fill("45000");
  await (await mainMenu(page)).getByRole("link", { name: "Investment Planner", exact: true }).click();
  await expect(page.locator("#monthly")).toHaveValue("10000");
  await page.reload();
  await expect(page.locator("#monthly")).toHaveValue("10000");
  const report = await downloadText(page, "#growthReport");
  const snapshot = Report.read(report.text, "growth");
  expect(snapshot.results.netWorth).toBeCloseTo(expected.netWorth, 7);
  await page.locator('[data-growth-view="schedule"]').click();
  expect((await downloadText(page, "#exportMonthly")).filename).toMatch(
    /\.csv$/,
  );

  await page.locator("#reset").click();
  await expect(page.locator("#monthly")).toHaveValue("2000");
  await upload(page, "#growthImportFile", report.text);
  await expect(page.locator("#growthImportStatus")).toContainText(
    "Report imported",
  );
  await expect(page.locator("#monthly")).toHaveValue("10000");
  await upload(page, "#growthImportFile", "<html>Invalid report</html>");
  await expect(page.locator("#growthImportStatus")).toContainText(
    "Import not applied",
  );
  await expect(page.locator("#monthly")).toHaveValue("10000");
});

test("Survival imports an old dated plan, preserves its date, and resets through the shared header", async ({
  page,
}) => {
  const a = {
    currency: "EUR",
    corpus: 900000,
    age: 45,
    swp: 1500,
    inflation: 3,
    returns: 5,
    endAge: 49,
  };
  const start = new Date(2024, 1, 29);
  const o = Survival.projectSurvival(a, start, []);
  const html = Report.survival({
    a,
    o,
    events: [],
    needed: Survival.requiredCorpus(a, start, []),
  });
  await page.goto(appPath("/survival/"));
  await upload(page, "#survivalImportFile", await seal(html));
  await expect(page.locator("#survivalStartStatus")).toContainText(
    "29 Feb 2024",
  );
  await expect(page.locator("#s-currency")).toHaveValue("EUR");
  await page.locator("#s-swp").fill("1600");
  await page.reload();
  await expect(page.locator("#s-swp")).toHaveValue("1600");
  await expect(page.locator("#survivalStartStatus")).toContainText(
    "29 Feb 2024",
  );
  const restored = Report.read(
    (await downloadText(page, "#survivalReport")).text,
    "survival",
  );
  expect(restored.inputs.swp).toBe(1600);
  expect(restored.projectionStart).toContain("2024-02-29");

  await page.locator("#survivalResetTop").click();
  await expect(page.locator("#s-currency")).toHaveValue("INR");
  await expect(page.locator("#s-swp")).toHaveValue("50000");
  await expect(page.locator("#survivalStartStatus")).not.toContainText(
    "29 Feb 2024",
  );
});

test("Custom Plan restores browser data, updates live, records split investments and resets cleanly", async ({
  page,
}) => {
  const old = Custom.createPlan(new Date(2026, 5, 1));
  old.months = 24;
  old.monthlySip = 75000;
  old.name = "Existing plan";
  await page.goto(appPath("/"));
  await page.evaluate(
    (plan) =>
      localStorage.setItem("intimetec-custom-plan-v1", JSON.stringify(plan)),
    old,
  );
  await page.goto(appPath("/custom-plan/"));
  await expect(page.getByText("Your saved plan is open.")).toBeVisible();
  await expect(page.locator("#planName")).toHaveValue("Existing plan");
  await page.locator("#defaultSip").fill("30000");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("intimetec-custom-plan-v1")!)
            .monthlySip,
      ),
    )
    .toBe(30000);
  await page.locator(".goal-steps").getByText("Activity").click();
  await page.getByRole("button", {name:"Investments",exact:true}).click();
  await page.locator("#transactionDate").fill("2026-06-10");
  await page.locator("#transactionAsset").fill("My stocks");
  await expect(page.locator("#transactionAsset")).toHaveAttribute(
    "type",
    "text",
  );
  await page.locator("#transactionNewCategory").fill("Stocks");
  await page.locator("#transactionNewReturn").fill("10");
  await page.locator("#transactionAmount").fill("10000");
  await page.locator("#transactionSubmit").click();
  await expect(page.locator("#transactionRows")).toContainText("My stocks");
  await page.locator("#transactionAsset").fill("Monthly SIP fund");
  await page.locator("#transactionAmount").fill("5000");
  await page.locator("#transactionSubmit").click();
  const firstSip = page.locator("#monthlyRows tr").first().locator("input");
  await expect(firstSip).toHaveValue("15000");
  await expect(firstSip).toHaveAttribute("readonly", "");
  await expect(page.locator("#monthlyRows tr").first()).toContainText(
    "Recorded",
  );
  await page.reload();
  await page.locator(".goal-steps").getByText("Activity").click();
  await expect(firstSip).toHaveValue("15000");
  await page.locator("[data-record-month]").first().click();
  await expect(page.locator("#transactionHistory")).toBeVisible();
  const saved = CustomReport.read((await downloadText(page, "#exportReport")).text);
  expect(saved.transactions).toHaveLength(2);
  expect(saved.monthlySip).toBe(30000);
  expect(
    saved.assets.find((asset: { name: string }) => asset.name === "My stocks")
      .value,
  ).toBe(0);
  const html = (await downloadText(page, "#exportReport")).text;
  expect(CustomReport.read(html).transactions).toHaveLength(2);
  page.on("dialog", (dialog) => dialog.accept());
  await page.locator('[data-action="remove-transaction"]').first().click();
  await page.locator('[data-action="remove-transaction"]').first().click();
  await expect(firstSip).toHaveValue("");
  await expect(firstSip).toHaveAttribute("placeholder", "30000");
  await expect(firstSip).not.toHaveAttribute("readonly", "");

  await page.locator("#resetPlan").click();
  await expect(page.locator("#defaultSip")).toHaveValue("20000");
  const reset = CustomReport.read((await downloadText(page, "#exportReport")).text);
  expect(reset.transactions).toEqual([]);
  expect(reset.loans).toEqual([]);
  expect(reset.overrides).toEqual([]);
  expect(reset.assets).toHaveLength(1);
  expect(reset.assets[0].value).toBe(0);
  await upload(page, "#importFile", html);
  await expect(page.locator("#importPreview")).toBeVisible();
  await page.locator("#confirmImport").click();
  await expect(page.locator("#defaultSip")).toHaveValue("30000");
  await expect(firstSip).toHaveValue("15000");
});

test("Goal Planning moves through five steps and exports the projection", async ({page}) => {
  await page.goto(appPath("/custom-plan/"));
  const steps = page.getByRole("navigation", {name:"Goal planning steps"});
  await expect(steps.getByRole("button")).toHaveCount(5);
  const next = page.locator(".goal-actions .primary");
  await next.click();
  await expect(page.locator("#settingsForm")).toBeVisible();
  await expect(page.locator("#settingsForm .goal-required")).toHaveCount(8);
  await page.fill("#planName", "1 Cr Value");
  await page.fill("#targetToday", "10000000");
  await page.fill("#inflation", "5");
  await expect(page.locator("#durationHint")).toHaveText("10 years");
  await expect(page.locator("#targetFutureHint")).toHaveText("₹1.63 Cr");
  await page.fill("#inflation", "6");
  await page.fill("#defaultSip", "30000");
  await page.fill("#stepup", "5");
  for (const panel of ["#assetForm","#loanForm","#monthlyRows"]) {
    await next.click();
    await expect(page.locator(panel)).toBeVisible();
  }
  await page.locator("[data-edit-month]").first().click();
  await expect(page.locator("#flowForm")).toBeVisible();
  await next.click();
  await expect(page.locator("#chart svg")).toBeVisible();
  await expect(page.locator("#summary")).toContainText("Goal amount");
  const plot = page.locator("#chart svg[tabindex]");
  const tip = page.locator("#chart .chart-tooltip");
  for (const [surface, ink] of [
    ["rgb(22, 30, 43)", "rgb(236, 243, 255)"],
    ["rgb(255, 255, 255)", "rgb(22, 34, 57)"],
  ]) {
    await plot.press("End");
    await expect(tip).toBeVisible();
    await expect(tip).toHaveCSS("background-color", surface);
    await expect(tip.locator("b").first()).toHaveCSS("color", ink);
    await plot.press("Escape");
    await page.locator(".mid-theme").click();
  }
  const corpus = page.locator('[data-value="corpus"]');
  const future = await corpus.innerText();
  const xirr = page.locator('[data-metric="xirr"] dd');
  const annual = await xirr.innerText();
  await page.getByText("Today’s prices", { exact: true }).click();
  await expect(corpus).not.toHaveText(future);
  await expect(page.locator('[data-value="goal"]')).toHaveText("₹1 Cr");
  await expect(xirr).toHaveText(annual);
  await page.getByText("At plan end", { exact: true }).click();
  await expect(corpus).toHaveText(future);
  const report = CustomReport.read((await downloadText(page, ".goal-actions .primary")).text);
  expect(report.name).toBe("1 Cr Value");
  expect(report.monthlySip).toBe(30000);
  await steps.getByRole("button",{name:"Goal",exact:true}).click();
  await expect(page.locator("#stepup")).toHaveValue("5");
});

test("default SIP editor syncs with Goal and hides only an empty fund", async ({ page }) => {
  await page.goto(appPath("/custom-plan/"));
  await page.fill("#planName", "Home");
  await page.fill("#targetToday", "10000000");
  await page.fill("#defaultSip", "0");
  const steps = page.locator(".goal-steps button");
  const fund = page.locator("#assetList .sip-entry");
  await steps.nth(1).click();
  await expect(fund).toHaveCount(0);
  await page.fill("#assetName", "Existing fund");
  await page.fill("#assetValue", "500000");
  await page.fill("#assetReturn", "0");
  await page.click("#assetSubmit");
  await expect(page.locator("#assetList")).toContainText("Existing fund");
  await steps.first().click();
  await page.fill("#defaultSip", "50000");
  await steps.nth(1).click();
  await fund.getByRole("button", {name: "Edit"}).click();
  await expect(fund.locator("input")).toHaveCount(2);
  await fund.locator('[name="monthlySip"]').fill("40000");
  await fund.locator('[name="annualReturn"]').fill("0");
  await fund.getByRole("button", {name: "Save"}).click();
  await expect(fund).toContainText("₹48 L projected");
  await steps.first().click();
  await expect(page.locator("#defaultSip")).toHaveValue("40000");
  await expect(page.locator("#previewCorpus")).toHaveText("₹53 L");
  await page.reload();
  await expect(page.locator("#previewCorpus")).toHaveText("₹53 L");
  await page.fill("#defaultSip", "0");
  await steps.nth(1).click();
  await expect(fund).toHaveCount(0);
  await expect(page.locator("#assetList")).toContainText("Existing fund");
});

test("saved goal preview follows SIP, step-up, rate and date edits", async ({ page }) => {
  await page.goto(appPath("/custom-plan/"));
  for (const [id, value] of Object.entries({
    planName: "1 Cr Value", startMonth: "2026-12", endMonth: "2031-08",
    targetToday: "10000000", defaultSip: "40000", stepup: "5", inflation: "5",
  })) await page.fill("#" + id, value);
  await page.reload();
  const corpus = page.locator("#previewCorpus");
  const target = page.locator("#targetFutureHint");
  await expect(corpus).toHaveText("₹29.95 L");
  await expect(target).toHaveText("₹1.26 Cr");
  await page.fill("#defaultSip", "");
  await expect(corpus).toHaveText("—");
  await expect(page.locator("#previewGap")).toBeEmpty();
  await page.fill("#defaultSip", "50000");
  await expect(corpus).toHaveText("₹37.44 L");
  await page.fill("#stepup", "10");
  await expect(corpus).toHaveText("₹40.88 L");
  await expect(target).toHaveText("₹1.26 Cr");
  await page.fill("#targetToday", "11000000");
  await expect(target).toHaveText("₹1.39 Cr");
  await page.fill("#inflation", "6");
  await expect(target).toHaveText("₹1.45 Cr");
  await page.fill("#endMonth", "2031-09");
  await expect(corpus).toHaveText("₹41.88 L");
  const gap = await page.locator("#previewGap").innerText();
  await page.locator(".goal-steps button").last().click();
  await expect(page.locator('[data-value="corpus"]')).toHaveText("₹41.88 L");
  await expect(page.locator(".goal-verdict strong")).toHaveText(gap);
});

test("goal progress compares exact values before rounding INR", async ({ page }) => {
  await page.goto(appPath("/custom-plan/"));
  await page.fill("#planName", "Goal boundary");
  await page.fill("#endMonth", await page.inputValue("#startMonth"));
  await page.fill("#inflation", "0");
  await page.fill("#defaultSip", "1000000");
  const steps = page.locator(".goal-steps button");
  for (const [target, status, message] of [
    ["1000001", "short", "₹1 short of goal"],
    ["1000000", "met", "Goal met"],
    ["999999", "met", "₹1 above goal"],
    ["0", "unset", "Set a goal amount"],
  ]) {
    await page.fill("#targetToday", target);
    await steps.last().click();
    await expect(page.locator(".goal-progress-summary")).toHaveAttribute("data-status", status);
    await expect(page.locator(".goal-verdict")).toContainText(message);
    await expect(page.locator(".goal-pie")).toHaveCount(status === "unset" ? 0 : 1);
    if (status !== "unset") {
      const color = status === "short" ? "rgb(255, 153, 153)" : "rgb(181, 237, 110)";
      await expect(page.locator('[data-value="corpus"]')).toHaveCSS("color", color);
      await expect(page.locator(".goal-verdict strong")).toHaveCSS("color", color);
      await expect(page.locator(".goal-pie circle").last()).toHaveCSS("stroke", color);
      await expect(page.locator(".goal-curve")).toHaveCSS("stroke", color);
    }
    await steps.first().click();
  }
});

test("Freedom responds to returns, retains values across reloads, and explains impossible income targets", async ({
  page,
}) => {
  await page.goto(appPath("/freedom/"));
  await expect(page.locator(".freedom-goal-switch")).toBeVisible();
  await page
    .getByRole("button", { name: "Preserve purchasing power", exact: true })
    .click();
  await page.locator("#f-monthlyInvestment").fill("60000");
  await page.locator("#f-expectedReturn").fill("10");
  await page.reload();
  await expect(page.locator("#f-monthlyInvestment")).toHaveValue("60,000");
  await page.locator("#f-expectedReturn").fill("3");
  await page.locator("#f-inflation").fill("6");
  await expect(page.locator("#freedomOutput")).toContainText("Not reached");
  await page.locator("#f-expectedReturn").fill("10");
  const report = (await downloadText(page, "#freedomReport")).text;
  expect(Report.read(report, "freedom").inputs.monthlyInvestment).toBe(60000);

  await page.locator("#freedomResetTop").click();
  await upload(page, "#freedomImportFile", report);
  await expect(page.locator("#f-monthlyInvestment")).toHaveValue("60,000");
});

test("Bucket details follow the selected month across Refills and Ledger", async ({ page }) => {
  await page.goto(appPath("/bucket-plan/"));
  await page.locator("#b-startMonth").fill("2030-01");
  const topUp = page.locator("#bucketCards .spending .bucket-topup strong");
  const opening = await topUp.innerText();
  await page.locator("#bucketNext").click();
  await expect(topUp).not.toHaveText(opening);
  await page.locator("#tabRefills").click();
  await page.locator("#panelRefills .five-year-details summary").click();
  await expect(page.locator("#rollingWindow")).toContainText("Mar 2030");
  await expect(page.locator("#fiveYearTotal")).toBeVisible();
  await page.locator("#tabLedger").click();
  await expect(page.locator("#panelLedger #bucketOutcome")).toContainText("Unfunded withdrawals");
  await page.locator("#panelLedger .month-ledger summary").click();
  await expect(page.locator("#bucketMonthLedger")).toContainText("Closing balances");
});

test("Bucket tabs follow a single player and preserve expense drafts", async ({ page }) => {
  await page.goto(appPath("/bucket-plan/"));
  await page.locator("#tabExpenses").click();
  await page.locator("#eventName").fill("Checkup");
  await page.locator("#bucketPlay").click();
  for (const view of ["Chart", "Refills", "Ledger"]) {
    await page.locator("#tab" + view).click();
    await expect(page.locator("#panel" + view)).toBeVisible();
    await expect(page.locator("#bucketPlay")).toHaveAttribute("aria-pressed", "true");
  }
  await page.locator("#bucketMonthly").click();
  const period = page.locator("#bucketTableRows [aria-current] button");
  const start = await period.getAttribute("data-inspect-month");
  await expect(period).not.toHaveAttribute("data-inspect-month", start!);
  await page.locator("#bucketPlay").click();
  const month = await page.locator("#bucketTimelineLabel").innerText();
  await expect(period).toContainText(month);
  await page.locator("#tabLedger").press("ArrowLeft");
  await expect(page.locator("#chartMonth")).toContainText(month);
  await expect(page.locator(".month-marker circle")).toBeVisible();
  await page.locator("#tabExpenses").click();
  await expect(page.locator("#eventName")).toHaveValue("Checkup");
  await page.locator("#tabBuckets").click();
  await expect(page.locator("[data-extra-withdrawal]")).toBeVisible();
});

test("Bucket player routes winged notes by transaction and honors reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(appPath("/bucket-plan/"));
  await page.locator("#b-startMonth").fill("2030-01");
  await page.locator(".assumption-drawer > summary").click();
  await page.locator("#b-refillMonths").selectOption("12");
  await page.locator("#b-shockPercent").fill("10");
  await page.locator("#b-shockYear").fill("2");
  await page.locator("#bucketSlider").press("End");
  const cards = page.locator("#bucketCards");
  await expect(cards.locator('.withdrawal[data-from="spending"]')).toHaveCount(1);
  for (const bucket of ["spending", "emergency", "equity"]) {
    await expect(cards.locator('.return[data-to="' + bucket + '"]').first()).toBeAttached();
  }
  await page.locator("#bucketNext").click();
  await expect(cards.locator('.loss[data-from="equity"]').first()).toBeAttached();
  await expect(cards.locator('.refill[data-from="equity"][data-to="spending"]').first()).toBeAttached();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#bucketNext").click();
  await expect(cards.locator(".flying-note")).toHaveCount(0);
});

test("Buckets retain annual returns, refill inspection, month navigation, history and emergency withdrawals", async ({
  page,
}) => {
  await page.goto(appPath("/bucket-plan/"));
  await expect(page.locator("[data-example-load]")).toHaveCount(0);
  await page.locator("#b-startMonth").fill("2026-06");
  await page
    .locator("details")
    .filter({ has: page.locator("#b-refillMonths") })
    .locator(":scope > summary")
    .click();
  await page.locator("#b-refillMonths").selectOption("24");
  await page.locator("#bucketNextYear").click();
  await page.locator('[data-plan-month="11"]').click();
  await expect(page.locator("#bucketTimelineLabel")).toContainText("May 2027");
  await expect(page.locator("#bucketMonthSummary")).toContainText("Remaining at month end");
  const slider = page.locator("#bucketSlider");
  await slider.press("End");
  await page.locator("#bucketPlay").click();
  await expect(slider).toHaveAttribute("aria-valuetext", "Jan 2028");
  await slider.press("ArrowRight");
  await expect(page.locator("#bucketPlay")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".spending .bucket-flow")).toContainText("withdrawn");
  await expect(page.locator(".emergency .bucket-flow")).toBeEmpty();
  await page.locator("#bucketPrevYear").click();
  await page.locator('[data-plan-month="11"]').click();
  await page.locator('[data-history-open="spending"]').click();
  await expect(page.locator("#bucketHistory")).toBeVisible();
  await page.locator("#bucketHistoryYearly").click();
  await expect(page.locator("#bucketHistoryRows tr")).not.toHaveCount(0);
  await page.locator("#bucketHistoryClose").click();
  await page.locator("[data-extra-withdrawal]").click();
  await expect(page.locator("#extraWithdrawalPanel")).toBeVisible();
  await page.locator("#extraReason").fill("Medical bill");
  await page.locator("#extraAmount").fill("10000");
  await page.locator('#extraWithdrawalForm button[type="submit"]').click();
  await expect(page.locator("#extraWithdrawalSaved")).toContainText("Added");
  await expect(page.locator("#bucketEvents")).toContainText("Medical bill");
  await page.locator("#extraWithdrawalClose").click();
  await page.locator("#bucketNext").click();
  await expect(page.locator("#bucketTimelineLabel")).toContainText("Jun 2027");
  const html = (await downloadText(page, "#bucketReport")).text;
  const snapshot = Report.read(html, "buckets");
  expect(snapshot.inputs.refillMonths).toBe(24);
  expect(snapshot.events).toHaveLength(1);

  await page.locator("#bucketReset").click();
  await expect(page.locator("#bucketEvents")).not.toContainText("Medical bill");
  await upload(page, "#bucketImportFile", html);
  await expect(page.locator("#bucketEvents")).toContainText("Medical bill");
});

test("production pages enforce CSP and SRI and retain the custom domain and old URLs", async ({
  page,
  request,
}) => {
  for (const path of [
    "/index.html",
    "/custom-plan/",
    "/freedom/",
    "/bucket-plan/",
  ]) {
    const response = await request.get(appPath(path));
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain(
      'name="google-adsense-account" content="ca-pub-7696234797118425"',
    );
    expect(html).toContain(
      path === "/index.html"
        ? process.env.VITE_VLOG_API_ORIGIN
          ? `connect-src 'self' ${process.env.VITE_VLOG_API_ORIGIN}`
          : "connect-src 'self' https://api.github.com https://raw.githubusercontent.com"
        : "connect-src 'none'",
    );
    expect(html).not.toContain("'unsafe-eval'");
    expect(html).toMatch(/type="module"[^>]*integrity="sha384-/);
  }
  expect((await (await request.get(appPath("/CNAME"))).text()).trim()).toBe(
    "intimetec.org",
  );
  expect((await (await request.get(appPath("/ads.txt"))).text()).trim()).toBe(
    "google.com, pub-7696234797118425, DIRECT, f08c47fec0942fa0",
  );
  await page.goto(appPath("/growth/"));
  await expect(page.locator("[data-example-load]")).toHaveCount(0);
  const outgoing: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(new URL(page.url()).origin))
      outgoing.push(request.url());
  });
  await page.locator("#monthly").fill("12000");
  await page.locator("#growthReport").click();
  expect(outgoing.filter((url) => !url.startsWith("blob:"))).toEqual([]);
});

test("calculators continue working when browser storage is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage unavailable", "QuotaExceededError");
    };
  });
  await page.goto(appPath("/custom-plan/"));
  await page.locator("#targetToday").fill("10000000");
  await page.locator("#defaultSip").fill("20000");
  await page.locator("#defaultSip").fill("25000");
  await expect(page.locator("#saveState")).toContainText(
    "Browser saving unavailable",
  );
  expect(
    CustomReport.read((await downloadText(page, "#exportReport")).text).monthlySip,
  ).toBe(25000);
});

test("Growth products share expenses and restore individual FDs", async ({page})=>{
 await page.goto(appPath('/growth/'));
 const choose=async(type:string)=>page.locator('[data-type='+type+']').click();
 const set=async(id:string,value:number)=>page.locator('#'+id).fill(String(value));
 const panel=async(name:string)=>page.locator('[data-growth-view='+name+']').click();
 await choose('FD');
 await expect(page.locator('#monthly')).toBeHidden();
 await set('growthInitial',100000);
 await set('years',2);await set('rate',10);await set('fdTerm',1);
 await page.locator('#fdCompound').selectOption('1');
 await expect(page.locator('#exactValue')).toContainText('1,21,000');
 await panel("extras");
 await page.locator('#extraYear').selectOption('2');
 await set('extraAmount',10000);await set('fdExtraRate',8);await set('fdExtraTerm',1);
 await page.locator('#addExtra').click();
 await expect(page.locator('#exactValue')).toContainText('1,31,800');
 await panel('expenses');
 await set('events-growth-amount',10000);
 await set('events-growth-year',1);await set('events-growth-month',12);
 await page.locator('#events-growth-basis').selectOption('future');
 await page.locator('#growthLifeEvents').getByRole('button',{name:'Add expense'}).click();
 await expect(page.locator('#exactValue')).toContainText('1,20,800');
 await choose('Gold');await set('years',2);await set('rate',0);
 await set('growthInitial',100000);
 await expect(page.locator('#exactValue')).toContainText('90,000');
 await page.locator('#goldFrequency').selectOption('yearly');await set('growthAnnual',25000);
 await expect(page.locator('#exactValue')).toContainText('1,15,000');
 await choose('MF');await set('years',2);await set('rate',0);await set('monthly',0);await set('growthInitial',100000);
 await expect(page.locator('#exactValue')).toContainText('90,000');
 await page.reload();await choose('FD');
 await expect(page.locator('#exactValue')).toContainText('1,20,800');
 await panel('schedule');
 await expect(page.locator('#tableBody tr')).toHaveCount(2);
 await expect(page.locator('#tableBody tr').last()).toContainText('1,20,800');
 const report=await downloadText(page,'#growthReport');
 await set('rate',0);
 await upload(page,'#growthImportFile',report.text);
 await expect(page.locator('#growthImportStatus')).toContainText('Report imported');
 await expect(page.locator('#exactValue')).toContainText('1,20,800');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test("Growth reset stays in the active investment and keeps shared expenses", async ({page}) => {
  await page.goto(appPath("/growth/"));
  const choose = (type:string) => page.locator(`[data-type="${type}"]`);
  const reset = page.locator("#reset");
  await page.getByRole("combobox", {name:"Your currency"}).selectOption("USD");
  await page.locator("#monthly").fill("4321");
  await choose("Gold").click();
  await page.locator("#growthInitial").fill("27000");
  await page.locator('[data-growth-view="expenses"]').click();
  await page.locator("#events-growth-name").fill("College fees");
  await page.locator("#events-growth-amount").fill("1200");
  await page.locator("#growthLifeEvents").getByRole("button",{name:"Add expense"}).click();
  await choose("FD").click();
  await page.locator("#rate").fill("7");
  await page.locator("#growthAnnual").fill("9000");
  await page.locator('[data-growth-view="extras"]').click();
  await page.locator("#extraAmount").fill("5000");
  await page.locator("#addExtra").click();
  await expect(page.locator("#extrasList .extra-entry")).toHaveCount(1);
  await reset.click();
  await expect(choose("FD")).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("#extrasPanel")).toBeVisible();
  await expect(page.locator("#extrasList .extra-entry")).toHaveCount(0);
  await expect(page.locator("#rate")).toHaveValue("6.05");
  await expect(page.locator("#growthAnnual")).toHaveValue("0");
  await expect(page.getByRole("combobox",{name:"Your currency"})).toHaveValue("USD");
  await page.reload();
  await expect(choose("FD")).toHaveAttribute("aria-pressed","true");
  await choose("Gold").click();
  await expect(page.locator("#growthInitial")).toHaveValue("27000");
  await reset.click();
  await expect(choose("Gold")).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("#rate")).toHaveValue("10.41");
  await expect(page.locator("#growthInitial")).toHaveValue("100000");
  await choose("MF").click();
  await expect(page.locator("#monthly")).toHaveValue("4321");
  await reset.click();
  await expect(page.locator("#monthly")).toHaveValue("2000");
  await expect(page.locator("#years")).toHaveValue("30");
  await page.locator('[data-growth-view="expenses"]').click();
  await expect(page.locator("#growthLifeEvents")).toContainText("College fees");
});
