export const siteUrl = "https://intimetec.org";
export const calculatorPages = {
  "home-loan-emi-calculator": {
    id: "home-loan-emi",
    name: "Home Loan EMI Calculator",
    title: "Home Loan EMI Calculator | Financial AI Planner",
    description:
      "Calculate your monthly home loan EMI, total interest and repayment schedule using your loan amount, interest rate, fees and term.",
    question: "How does the loan term affect my EMI?",
    example:
      "Compare 180 and 240 months with the same loan amount and positive rate. The longer term lowers the monthly payment but increases total interest.",
    related: "prepayment-benefit-calculator",
  },
  "prepayment-benefit-calculator": {
    id: "prepayment-benefit",
    name: "Loan Prepayment Calculator",
    title: "Loan Prepayment Calculator | Financial AI Planner",
    description:
      "Compare your EMI before and after a lump-sum prepayment. See the interest saved after fees with the remaining loan term held fixed.",
    question: "Will my loan finish sooner?",
    example:
      "This example keeps your end date fixed. Try a ₹50,000 prepayment and compare the new EMI with the original payment. Enter your lender’s fee to see the net saving.",
    related: "emi-schedule-calculator",
  },
  "emi-schedule-calculator": {
    id: "emi-schedule",
    name: "Loan Amortisation Schedule Calculator",
    title: "Loan Amortisation Schedule Calculator | Financial AI Planner",
    description:
      "See how each EMI splits between principal and interest. Check the outstanding loan balance after any payment and review the monthly schedule.",
    question: "How much principal did I repay this year?",
    example:
      "Select payment 12 for a loan of at least one year. Subtract the closing balance from the original loan amount to find the principal repaid in the first year.",
    related: "home-loan-emi-calculator",
  },
  "ppf-calculator": {
    id: "ppf",
    name: "PPF Calculator",
    title: "PPF Calculator | Financial AI Planner",
    description:
      "Estimate your Public Provident Fund balance from annual deposits, an assumed interest rate and the number of years. Compare deposits with projected growth.",
    question: "How much of the balance comes from interest?",
    example:
      "At ₹60,000 per year for 15 years, deposits total ₹9,00,000. Subtract that amount from the projected balance to see estimated interest at your chosen rate.",
    related: "gratuity-calculator",
  },
  "gratuity-calculator": {
    id: "gratuity",
    name: "Gratuity Calculator",
    title: "Gratuity Calculator | Financial AI Planner",
    description:
      "Estimate gratuity from qualifying monthly wages and recognised years of service. Compare the calculated amount with your applicable payment ceiling.",
    question: "How does the ceiling affect the estimate?",
    example:
      "With ₹52,000 in monthly qualifying wages and 10 recognised years, the example gives ₹52,000 × 15 ÷ 26 × 10 = ₹3,00,000 before the ceiling. A lower ceiling limits the result.",
    related: "income-tax-calculator",
  },
  "income-tax-calculator": {
    id: "income-tax",
    name: "Salary Income Tax Calculator for FY 2025–26",
    title: "Salary Income Tax Calculator for FY 2025–26 | Financial AI Planner",
    description:
      "Estimate Indian salary income tax under the new regime for FY 2025–26. Enter annual salary before the standard deduction to see taxable salary and tax.",
    question: "Should I enter my monthly take-home pay?",
    example:
      "Use annual salary before the standard deduction. For a fixed gross salary of ₹80,000 a month with no other pay, enter ₹9,60,000. This worksheet covers FY 2025–26 only.",
    related: "ppf-calculator",
  },
} as const;
export type CalculatorRoute = keyof typeof calculatorPages;
export const calculatorRoutes = Object.keys(
  calculatorPages,
) as CalculatorRoute[];
export function calculatorRoute(id: string) {
  return calculatorRoutes.find((route) => calculatorPages[route].id === id);
}
export const articles = {
  "annual-bill-budget": {
    name: "When an annual bill is due in four months",
    title: "Budgeting for an Annual Bill Due Soon | Financial AI Planner",
    description:
      "Compare a full-year reserve with a four-month catch-up plan for a ₹36,000 premium. Change the deadline and see how much salary remains available.",
    planner: "salary-budget",
  },
  "sip-pause-cost": {
    name: "What does a six-month SIP pause cost?",
    title: "SIP Pause Calculator and Catch-Up Example | Financial AI Planner",
    description:
      "Compare uninterrupted deposits with a temporary SIP pause. Separate missed contributions from growth and estimate a monthly catch-up amount.",
    planner: "growth",
  },
  "retirement-bridge": {
    name: "Paying the bills before a pension starts",
    title: "Retirement Bridge and Pension Delay | Financial AI Planner",
    description:
      "Model a pension delay against a household cash reserve. Compare the temporary withdrawal with the ongoing gap and find the first unfunded month.",
    planner: "survival",
  },
} as const;
export type Article = keyof typeof articles;
export const articleKeys = Object.keys(articles) as Article[];
export const searchPages = {
  ...articles,
  blog: {
    name: "Financial case studies",
    title: "Personal Finance Blog and Case Studies | Financial AI Planner",
    description:
      "Explore interactive household budgets, SIP interruptions and pension delays. Follow the arithmetic, test a different assumption and open the related planner.",
  },
  ...calculatorPages,
  "all-calculators": {
    title: "Calculator Library for Indian Finance | Financial AI Planner",
    description:
      "Browse and search financial calculators for investments, tax, loans, government schemes, insurance, business, property and everyday household expenses.",
    name: "Calculator library",
  },
  markets: {
    title: "Global Stock Markets, Indices & Performance | Financial AI Planner",
    description:
      "Explore country stock markets, major indices, prices and performance with TradingView charts. Compare one day to five years; data may be delayed by exchange.",
    name: "Global stock markets",
  },
  "currency-converter": {
    title: "Currency Converter & Latest Exchange Rates | Financial AI Planner",
    description:
      "Convert SAR, INR, USD, EUR and other currencies using the latest daily reference rates. See the rate date, swap currencies and calculate privately in your browser.",
    name: "Currency converter",
  },
  "book-summaries": {
    title: "Book Summaries | Financial AI Planner",
    description:
      "Explore personal finance books through short illustrated stories. Start with Die with Zero by Bill Perkins and plan an experience worth remembering.",
    name: "Book summaries",
  },
  guides: {
    title: "Financial Planning Worked Examples | Financial AI Planner",
    description:
      "Follow five worked financial planning examples: monthly bill reserves, SIP growth, loan repayment versus investing, net asset income and retirement withdrawals.",
    name: "Financial planning worked examples",
  },
  contact: {
    title: "Contact & Calculation Corrections | Financial AI Planner",
    description:
      "Contact Financial AI Planner about calculator questions, accessibility, privacy or corrections. Learn which sample details help us check an issue safely.",
    name: "Contact Financial AI Planner",
  },
  about: {
    title: "About Our Financial Planning Tools | Financial AI Planner",
    description:
      "Understand what Financial AI Planner does, how its formula-based tools are checked, and the limits to consider before using a financial projection.",
    name: "About Financial AI Planner",
  },
  privacy: {
    title: "Privacy Policy & Browser Storage | Financial AI Planner",
    description:
      "How calculator entries, browser storage, downloaded reports, public blog requests and Google advertising cookies are handled by Financial AI Planner.",
    name: "Privacy policy",
  },
  methodology: {
    title: "Calculation Methods & Limitations | Financial AI Planner",
    description:
      "Understand SIP compounding, retirement withdrawals, inflation and loan comparisons. Read the assumptions, source references and limits behind your projections.",
    name: "Calculation methods & limitations",
  },
  learn: {
    title: "Finance Terms Explained: SIP, SWP & EMI | Financial AI Planner",
    description:
      "Learn finance in plain language with interactive examples, illustrated SIP and SWP lessons, quick questions and a searchable glossary of financial terms.",
    name: "Finance basics",
  },
  "loan-payoff": {
    title: "Loan Repayment",
    description:
      "Compare paying multiple loans faster with investing on the same monthly budget. Explore debt payoff order, fees, tax assumptions and a monthly payment guide.",
    name: "Loan Payoff & Investment Planner",
  },
  "salary-budget": {
    title: "Salary Planner",
    description:
      "Split your take-home salary between bills, savings and everyday expenses. Check how much you can spend each month and set aside for annual costs.",
    name: "Monthly Salary & Budget Planner",
  },
  home: {
    title: "Financial AI Planner",
    description:
      "Estimate monthly investments and withdrawals with the SIP and SWP calculator, then explore worked examples and private tools for budgeting and retirement.",
    name: "Financial AI Planner",
  },
  growth: {
    title: "SIP Calculator",
    description:
      "Calculate SIP growth with annual step-ups and extra deposits. Explore investment goals using your own return and inflation assumptions, in your selected currency.",
    name: "SIP & Investment Growth Calculator",
  },
  survival: {
    title: "Retirement Planner",
    description:
      "How long will your retirement savings last? Enter your starting balance and monthly withdrawals, then see how inflation and one-off costs change the answer.",
    name: "Retirement & SWP Calculator",
  },
  "custom-plan": {
    title: "Goal Planning",
    description:
      "Set a financial goal and plan monthly investments. Track investment records, calculate loan EMIs and outstanding balances, and project assets, debt and inflation-adjusted net worth.",
    name: "Goal Planning",
  },
  freedom: {
    title: "Financial Independence Calculator (FIRE) | Financial AI Planner",
    description:
      "Estimate when you could retire using current savings, monthly expenses, SIPs and inflation. Add future costs and compare an earlier retirement date.",
    name: "Financial Freedom Age Calculator",
  },
  "bucket-plan": {
    title: "Retirement Bucket Strategy Planner | Financial AI Planner",
    description:
      "Explore a three-bucket retirement strategy with Financial AI Planner: living costs, an emergency reserve and long-term investments. Model withdrawals, inflation and refills.",
    name: "Retirement Bucket Planner",
  },
} as const;
export type SearchPage = keyof typeof searchPages;
export function isTrustPage(page: string) {
  return ["about", "privacy", "methodology", "contact"].includes(page);
}
export function isLearningPage(page: string) {
  return (
    Object.hasOwn(articles, page) ||
    page === "blog" ||
    page === "learn" ||
    page === "book-summaries" ||
    page === "guides"
  );
}
export function canonicalUrl(page: SearchPage) {
  return siteUrl + (page === "home" ? "/" : "/" + page + "/");
}
export function previewImage(page: SearchPage) {
  return {
    url: `${siteUrl}/social/${page}.png`,
    alt: `${searchPages[page].name} — Financial AI Planner`,
    width: 1200,
    height: 630,
  };
}

// One source for build-time HTML and metadata after in-app navigation.
export function searchMetadataTags(
  page: SearchPage,
): ["name" | "property", string, string][] {
  const info = searchPages[page];
  const image = previewImage(page);
  return [
    ["name", "description", info.description],
    ["name", "robots", "index, follow, max-image-preview:large"],
    ["property", "og:type", page in articles ? "article" : "website"],
    ["property", "og:locale", "en_US"],
    ["property", "og:site_name", "Financial AI Planner"],
    ["property", "og:title", info.title],
    ["property", "og:description", info.description],
    ["property", "og:url", canonicalUrl(page)],
    ["property", "og:image", image.url],
    ["property", "og:image:secure_url", image.url],
    ["property", "og:image:type", "image/png"],
    ["property", "og:image:width", String(image.width)],
    ["property", "og:image:height", String(image.height)],
    ["property", "og:image:alt", image.alt],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", info.title],
    ["name", "twitter:description", info.description],
    ["name", "twitter:image", image.url],
    ["name", "twitter:image:alt", image.alt],
  ];
}
export function searchGraph(page: SearchPage) {
  const info = searchPages[page];
  const url = canonicalUrl(page);
  const image = previewImage(page);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteUrl + "/#website",
        name: "Financial AI Planner",
        alternateName: ["intimetec.org"],
        url: siteUrl + "/",
        description: searchPages.home.description,
        inLanguage: "en",
      },
      {
        "@type": "ImageObject",
        "@id": url + "#preview",
        url: image.url,
        contentUrl: image.url,
        caption: image.alt,
        width: image.width,
        height: image.height,
      },
      {
        "@type": "WebPage",
        "@id": url + "#webpage",
        url,
        name: info.title,
        description: info.description,
        isPartOf: { "@id": siteUrl + "/#website" },
        inLanguage: "en",
        primaryImageOfPage: { "@id": url + "#preview" },
        ...(page !== "home"
          ? {
              breadcrumb: { "@id": url + "#breadcrumb" },
              mainEntity: {
                "@id":
                  url +
                  (isTrustPage(page)
                    ? "#information"
                    : isLearningPage(page)
                      ? "#guide"
                      : "#calculator"),
              },
            }
          : { mainEntity: { "@id": url + "#calculators" } }),
      },
      ...(page === "home"
        ? [
            {
              "@type": "ItemList",
              "@id": url + "#calculators",
              name: "Financial planning calculators",
              itemListElement: (Object.keys(searchPages) as SearchPage[])
                .filter(
                  (key) =>
                    key !== "home" && !isLearningPage(key) && !isTrustPage(key),
                )
                .map((key, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: searchPages[key].name,
                  url: canonicalUrl(key),
                })),
            },
          ]
        : [
            {
              "@type": "BreadcrumbList",
              "@id": url + "#breadcrumb",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Financial AI Planner",
                  item: siteUrl + "/",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: info.name,
                  item: url,
                },
              ],
            },
            {
              "@type":
                page in articles
                  ? "BlogPosting"
                  : page === "blog"
                    ? "Blog"
                    : isTrustPage(page)
                      ? "CreativeWork"
                      : isLearningPage(page)
                        ? "LearningResource"
                        : "WebApplication",
              "@id":
                url +
                (isTrustPage(page)
                  ? "#information"
                  : isLearningPage(page)
                    ? "#guide"
                    : "#calculator"),
              name: info.name,
              url,
              description: info.description,
              ...(page in articles
                ? {
                    headline: info.name,
                    author: {
                      "@type": "Organization",
                      name: "Financial AI Planner",
                      url: canonicalUrl("about"),
                    },
                    publisher: {
                      "@type": "Organization",
                      name: "Financial AI Planner",
                      url: siteUrl + "/",
                    },
                    mainEntityOfPage: { "@id": url + "#webpage" },
                  }
                : page === "blog"
                  ? {
                      blogPost: articleKeys.map((key) => ({
                        "@id": canonicalUrl(key) + "#guide",
                      })),
                    }
                  : isTrustPage(page)
                    ? {}
                    : isLearningPage(page)
                      ? {
                          learningResourceType:
                            page === "guides"
                              ? "Worked examples"
                              : page === "book-summaries"
                                ? "Illustrated book summaries"
                                : "Interactive glossary",
                          educationalUse: "instruction",
                        }
                      : {
                          applicationCategory: "FinanceApplication",
                          operatingSystem: "Any",
                          browserRequirements:
                            "Requires JavaScript for interactive calculations",
                        }),
              isAccessibleForFree: true,
              inLanguage: "en",
              image: { "@id": url + "#preview" },
              isPartOf: { "@id": siteUrl + "/#website" },
            },
          ]),
    ],
  };
}
