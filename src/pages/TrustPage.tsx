import { BannerArt } from "../components/BannerArt";
import { PlannerNavigation } from "../components/PlannerNavigation";
import { plannerHref } from "../runtime/routes";
import { publisher } from "../content/publisher";

export type TrustRoute = "about" | "privacy" | "methodology" | "contact";
const titles = {
  contact: "Contact us",
  about: "About Financial AI Planner",
  privacy: "Your numbers. Your control.",
  methodology: "Calculation methods",
};
const intros = {
  contact:
    "Use sample numbers when reporting an issue.",
  about:
    "Plan your budget, loans, investments and retirement.",
  privacy:
    "How we handle browser storage, reports, public content and advertising.",
  methodology:
    "Assumptions, formulas and limitations.",
};
function Contact() {
  return publisher.contactEmail ? (
    <section id="contact" className="trust-contact">
      <h2>Contact &amp; corrections</h2>
      <p>
        Contact {publisher.name} at{" "}
        <a href={`mailto:${publisher.contactEmail}`}>
          {publisher.contactEmail}
        </a>
        . For a calculation issue, include the planner, currency and a small
        example using invented numbers. Never email passwords, bank details or
        your private plan.
      </p>
    </section>
  ) : null;
}
export function TrustPage({ page }: { page: TrustRoute }) {
  return (
    <main className="planner-page trust-page">
      <PlannerNavigation
        current={
          {
            about: "About",
            contact: "Contact",
            methodology: "Methodology",
            privacy: "Privacy",
          }[page]
        }
      />
      <header className="trust-header page-banner">
        <div>
          <p className="trust-kicker">
            {page === "about"
              ? "About this website"
              : page === "privacy"
                ? "Privacy policy"
                : page === "contact"
                  ? "Contact"
                  : "Methods & limitations"}
          </p>
          <h1>{titles[page]}</h1>
          <p>{intros[page]}</p>
        </div>
        <BannerArt kind="notes" />
      </header>
      <nav className="trust-tabs" aria-label="About this website">
        <a
          href={plannerHref("contact")}
          aria-current={page === "contact" ? "page" : undefined}
        >
          Contact
        </a>
        <a
          href={plannerHref("about")}
          aria-current={page === "about" ? "page" : undefined}
        >
          About
        </a>
        <a
          href={plannerHref("methodology")}
          aria-current={page === "methodology" ? "page" : undefined}
        >
          Calculation methods
        </a>
        <a
          href={plannerHref("privacy")}
          aria-current={page === "privacy" ? "page" : undefined}
        >
          Privacy
        </a>
      </nav>
      <article className="trust-content">
        {page === "contact" && (
          <>
            <Contact />
            <details open>
              <summary>Help us reproduce a calculation</summary>
              <p>
                Tell us which planner and currency you used, what you entered
                using invented example amounts, the result you expected and what
                appeared instead. Include your browser and whether it happened
                on a phone or computer. A cropped screenshot is useful if it
                contains no private details.
              </p>
            </details>
            <details>
              <summary>Privacy &amp; accessibility questions</summary>
              <p>
                You can use the same address to ask about browser storage,
                report handling or an accessibility barrier. Email is handled by
                the email service and can contain personal information you
                choose to send. Do not include financial account numbers,
                passwords, identity documents or full report files.
              </p>
              <a href={plannerHref("privacy")}>Read the privacy policy →</a>
            </details>
            <details>
              <summary>What this contact channel can help with</summary>
              <p>
                We welcome website feedback and corrections. This is not a
                channel for personalised investment recommendations, account
                recovery with a bank, or urgent financial assistance. We do not
                promise an individual plan review or a response time.
              </p>
            </details>
          </>
        )}
        {page === "about" && (
          <>
            <section id="editorial-standards">
              <h2>Publisher & content standards</h2>
              <p>
                This site is published under the name {publisher.name}. The
                public contact is{" "}
                <a href={`mailto:${publisher.contactEmail}`}>
                  {publisher.contactEmail}
                </a>
                . We do not claim registered investment-adviser status,
                professional finance credentials, or an independent expert
                review.
              </p>
              <details><summary>Editorial process &amp; corrections</summary>
              <p>
                Educational copy and software are developed with AI assistance.
                Worked examples are original, use invented amounts, state their
                timing and assumptions, and are checked against explicit
                formulas and the calculator code. Links to primary sources
                provide background; they do not imply endorsement. Market
                forecasts and product recommendations are not presented as
                verified facts.
              </p>
              <p>
                Content checks are recorded with the affected example, rather
                than automatically changing dates on every build. Corrections
                should update the calculation, explanation and regression check
                together. Calculator fixes and educational content changes are
                tracked in the project history.
              </p>
              <p>
                Our <a href={plannerHref("blog")}>interactive case studies</a> use
                fictional households. Each comparison changes one assumption
                and starts fresh when you reload. To flag a discrepancy, send
                the article link, slider setting and expected result through
                the <a href={plannerHref("contact")}>corrections page</a>.
              </p>
              </details>
              <a href={plannerHref("guides")}>
                Read the worked examples and their check date →
              </a>
            </section>
            <section>
              <h2>Built for understanding</h2>
              <p>
                Compare scenarios and download a report without an account.
              </p>
            </section>
            <div className="trust-cards">
              <section>
                <span aria-hidden="true">01</span>
                <h2>Plan your month</h2>
                <p>
                  Separate spending, upcoming bills and protected savings before
                  investing the remainder.
                </p>
                <a href={plannerHref("salary-budget")}>
                  Try the budget planner →
                </a>
              </section>
              <section>
                <span aria-hidden="true">02</span>
                <h2>Compare your options</h2>
                <p>
                  Explore SIP growth, loan repayment or retirement income using
                  the same assumptions.
                </p>
                <a href={plannerHref("loan-payoff")}>
                  Compare repayment and investing →
                </a>
              </section>
              <section>
                <span aria-hidden="true">03</span>
                <h2>Learn as you go</h2>
                <p>
                  Try visual explanations of SIP, SWP, interest and inflation
                  before building a plan.
                </p>
                <a href={plannerHref("learn")}>Explore finance basics →</a>
              </section>
            </div>
            <details open>
              <summary>What does “AI” mean in the name?</summary>
              <p>
                The calculators use programmed financial formulas and the values
                you enter. They do not use generative AI to choose investments,
                predict prices or produce personalised financial advice. The
                site name is a product name, not a claim that an AI or adviser
                has reviewed your plan.
              </p>
            </details>
            <details>
              <summary>Who is this for—and what should I check?</summary>
              <p>
                These are educational planning tools for people comparing their
                own scenarios. Currency selection changes formatting; it does
                not convert amounts or apply a country's tax, pension or
                investment rules. Check local product terms and consult a
                suitably qualified adviser for a personal decision.
              </p>
            </details>
            <details>
              <summary>How do you check the calculations?</summary>
              <p>
                The project includes automated checks for cash-flow
                reconciliation, loan amortisation, timing boundaries, inflation,
                report restoration and browser interactions. These checks help
                catch software errors; they do not validate future returns or
                certify a financial plan. Each planner includes its own
                assumptions and limitations.
              </p>
              <a href={plannerHref("methodology")}>
                Read the calculation guide →
              </a>
            </details>
            <Contact />
          </>
        )}
        {page === "privacy" && (
          <>
            <p className="trust-date">Policy updated: 29 December 2026</p>
            <section>
              <h2>Calculator entries &amp; reports</h2>
              <p>
                Salary, expense, asset, loan and investment values are
                calculated locally. The calculators do not upload these entries
                or imported reports to our publishing service. Downloaded
                reports may contain your complete inputs. Keep them private,
                especially on shared devices.
              </p>
            </section>
            <details open>
              <summary>What stays in this browser?</summary>
              <p>
                We use browser local storage for currency preferences and saved
                planner values. The salary planner does not store your budget
                unless you switch on “Save on this device”, which is off by
                default. When on, your budget is kept in this browser and reopens
                on your next visit; anyone using this browser can see it. Reset
                and importing a report replace the saved copy. Switching it off
                or choosing “Delete saved budget” removes it. An earlier version
                of this site kept a budget copy without reopening it; opening the
                salary planner now removes that old copy. The loan planner uses
                the repayment amount you enter; it does not import your salary
                budget.
              </p>
              <p>
                Other planners may restore their saved browser copy. Browser
                storage is not an account or a cloud backup. You can remove it
                through your browser's site-data settings. Clearing it can
                remove saved plans and preferences, so download a report first.
                Reset behaviour is described in each planner.
              </p>
            </details>
            <details>
              <summary>What information do website services receive?</summary>
              <p>
                The Global markets page embeds TradingView market data and
                charts. TradingView and its data services receive ordinary
                connection information, such as your IP address and browser
                details. The widgets run in isolated frames without access to
                saved planner values. TradingView’s own privacy policy applies
                to its content.
              </p>
              <p>
                The currency converter requests currency codes and their latest
                reference rate from Frankfurter (api.frankfurter.dev). Your
                entered amount stays in your browser. The rate provider receives
                normal connection information, including your IP address.
              </p>
              <p>
                Loading this website sends ordinary connection information, such
                as your IP address, browser details and requested URL, to
                hosting and network providers. Reading the blog requests public
                posts from the publishing service or content host. Header search
                matches text in the browser; calculator entries are not included
                in those public-content requests.
              </p>
              <p>
                Only the site publisher uses the publishing login. It sends
                authentication details to the publishing API to manage public
                posts and save market watchlists. Watchlist names and symbols
                are stored in the same GitHub repository as the blog, and are
                visible to people with repository access. If the repository is
                public, they are public too. Deleting a list does not erase its
                Git history. Watchlists contain no calculator entries; avoid
                personal details in their names. Chart drawings are not saved by
                this site. Visitor calculators do not require this login.
                External links and videos open other providers, whose own
                privacy policies apply.
              </p>
            </details>
            <details open>
              <summary>Google advertising &amp; cookies</summary>
              <p>
                The site is intended to be supported by advertising. Where
                Google ads are served, third-party vendors, including Google,
                use cookies to serve ads based on your prior visits to this
                website or other websites. Google's advertising cookies enable
                Google and its partners to personalise ads using those visits.
              </p>
              <p>
                You can manage or opt out of personalised Google advertising in{" "}
                <a href="https://myadcenter.google.com/">My Ad Center</a>, and
                find participating vendors' choices at{" "}
                <a href="https://optout.aboutads.info/">YourAdChoices</a>. Read{" "}
                <a href="https://policies.google.com/technologies/partner-sites">
                  how Google uses information from partner sites
                </a>
                . Browser cookie settings provide additional controls; disabling
                personalisation does not necessarily remove all advertising or
                cookies.
              </p>
              <p>
                Advertising, if enabled, must respect applicable consent
                choices. A cookie preference does not delete calculator values
                held in local storage. Financial inputs and report files are not
                intentionally supplied as advertising data.
              </p>
            </details>
            <details>
              <summary>Changes &amp; questions</summary>
              <p>
                This policy must be updated if data practices, advertising
                vendors or website services change. The date above identifies
                this version. Do not send private reports or financial account
                information in a support request.
              </p>
            </details>
            <Contact />
          </>
        )}
        {page === "methodology" && (
          <>
            <section>
              <h2>Three checks before trusting a result</h2>
              <ol className="trust-checks">
                <li>
                  <strong>Separate contributions from growth.</strong> Adding
                  money increases the balance without being an investment
                  return.
                </li>
                <li>
                  <strong>Compare purchasing power.</strong> Future money and
                  today's money are different when prices rise.
                </li>
                <li>
                  <strong>Test a lower return.</strong> A smooth chart is an
                  assumption, not the path markets will follow.
                </li>
              </ol>
            </section>
            <details open>
              <summary>Monthly investing: SIP &amp; annual step-ups</summary>
              <p>
                A SIP is a regular contribution, not a product with a guaranteed
                yield. In the Growth planner, contributions enter at month-end.
                An annual rate input is divided by 12 for monthly compounding,
                and the step-up changes the contribution once a year. That
                nominal-rate convention differs from an effective annual return:
                a 12% input compounds to about 12.68% over a year.
              </p>
              <p>
                The salary goal forecast uses an effective annual return
                converted to a monthly rate instead. Compare the stated
                convention as well as the percentage. Each planner's model notes
                describe its timing.
              </p>
              <a href={plannerHref("growth")}>Check the Growth schedule →</a>
            </details>
            <details>
              <summary>Retirement: SWP, FIRE &amp; buckets</summary>
              <p>
                A SWP is a withdrawal schedule; it can include spending your
                capital. The Survival planner tests how a pot changes under
                withdrawals and inflation. The Freedom planner estimates an
                income goal or a selected 2–6% annual withdrawal from projected
                corpus; its default 3% is an input, not a universally safe rate.
                The bucket planner separates living costs, emergency reserves
                and long-term investments with modelled refills.
              </p>
              <p>
                Steady assumed returns cannot capture the order of real market
                gains and losses. A goal crossing does not guarantee lifelong
                funding. Review the model horizon, one-off expenses, tax and
                costs.
              </p>
              <a href={plannerHref("freedom")}>Explore an income scenario →</a>
            </details>
            <details>
              <summary>Loans: repayment versus investing</summary>
              <p>
                Compare the alternatives using the same monthly budget. Loan
                interest uses the loan's outstanding balance and repayment
                terms; investment growth is uncertain. Prepayment charges, tax,
                lost rental income and sale costs can change the comparison.
                Required EMIs are paid before any extra repayment allocation.
              </p>
              <p>
                A higher projected investment value does not make an investment
                certain to outperform a loan. The planner shows scenarios, not a
                recommendation to borrow, buy or sell an asset.
              </p>
              <a href={plannerHref("loan-payoff")}>
                Inspect a loan comparison →
              </a>
            </details>
            <details>
              <summary>Source references &amp; limits</summary>
              <p>
                For background, see the{" "}
                <a href="https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator">
                  Investor.gov compound-interest calculator
                </a>
                ,{" "}
                <a href="https://www.investor.gov/introduction-investing/investing-basics/glossary/purchasing-power">
                  inflation and purchasing power
                </a>
                , and the{" "}
                <a href="https://www.consumerfinance.gov/ask-cfpb/what-is-amortization-and-how-could-it-affect-my-auto-loan-en-771/">
                  CFPB explanation of amortisation
                </a>
                . These sources explain concepts; they do not endorse or certify
                this website.
              </p>
              <p>
                Results depend on your inputs. Taxes, fees, market fluctuations
                and local rules may not be fully modelled. Currency selection is
                formatting, not foreign-exchange conversion. Check the
                assumptions inside the planner you use and verify important
                decisions independently.
              </p>
            </details>
            <Contact />
          </>
        )}
      </article>
    </main>
  );
}
