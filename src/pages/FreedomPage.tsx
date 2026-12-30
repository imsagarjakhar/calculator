import { PlainResult } from "../components/PlainResult";
import { plannerHref } from "../runtime/routes";
import { memo, useState, type ReactNode } from "react";
import { PlannerHeader } from "../components/PlannerHeader";
import { usePlanner } from "../runtime/usePlanner";
import mount from "planner:controller:freedom";
import { InfoTooltip } from "../components/InfoTooltip";
function FieldInfo({
  name,
  id,
  children,
}: {
  name: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <InfoTooltip label={`About ${name}`} id={id}>
      {children}
    </InfoTooltip>
  );
}
const panels = [
  ["earlier", "Retire sooner"],
  ["expenses", "Future expenses"],
  ["chart", "Chart"],
  ["schedule", "Schedule"],
] as const;

const detailPanels = [
  ["breakdown", "Breakdown"],
  ["longevity", "Longevity"],
  ["calculation", "Calculation"],
] as const;

function PlanTabs({
  children,
  panels: tabs = panels,
}: {
  children: ReactNode[];
  panels?: readonly (readonly [string, string])[];
}) {
  const [active, setActive] = useState(0);
  return (
    <>
      <div
        className="freedom-tabs"
        role="tablist"
        aria-label={tabs === panels ? "Plan details" : "Estimate details"}
      >
        {tabs.map(([id, title], index) => (
          <button
            type="button"
            role="tab"
            key={id}
            id={"tab-" + id}
            aria-selected={active === index}
            aria-controls={"panel-" + id}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => {
              const count = tabs.length;
              const next = {
                ArrowRight: (index + 1) % count,
                ArrowLeft: (index + count - 1) % count,
                Home: 0,
                End: count - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              setActive(next);
              event.currentTarget.parentElement
                ?.querySelectorAll("button")
                [next].focus();
            }}
          >
            {id === "expenses" && <span aria-hidden="true">+ </span>}
            {id === "earlier" ? (
              <span id="earlierTabLabel">{title}</span>
            ) : (
              title
            )}
            {id === "expenses" && <span id="expenseCount" />}
          </button>
        ))}
      </div>
      {tabs.map(([id], index) => (
        <div
          role="tabpanel"
          key={id}
          id={"panel-" + id}
          aria-labelledby={"tab-" + id}
          hidden={active !== index}
          tabIndex={0}
        >
          {children[index]}
        </div>
      ))}
    </>
  );
}

export const FreedomPage = memo(function FreedomPage() {
  const ref = usePlanner(mount);
  return (
    <div ref={ref}>
      <main className="planner-page freedom-page">
        <PlannerHeader kind="freedom" />

        <div className="freedom-layout">
          <section className="card">
            <h2>Starting balance & income</h2>
            <form id="freedomForm" noValidate>
              <div className="fields">
                <label htmlFor="f-age">
                  <span className="freedom-field-heading">Current age</span>
                  <input
                    id="f-age"
                    type="number"
                    min="18"
                    max="100"
                    step="1"
                    required
                  />
                </label>
                <input type="hidden" id="f-endAge" defaultValue="100" />
                <label className="wide" htmlFor="f-retirementExpense">
                  Monthly expenses today (<span className="f-code">INR</span>)
                  <input
                    id="f-retirementExpense"
                    type="text"
                    inputMode="decimal"
                    required
                  />
                </label>
                <div className="freedom-input-field wide">
                  <div className="freedom-field-heading">
                    <label htmlFor="f-corpus">
                      Savings &amp; investments today (
                      <span className="f-code">INR</span>)
                    </label>
                    <FieldInfo name="current savings" id="corpusHelp">
                      Savings, mutual funds, stocks and deposits available after
                      stopping work. Exclude your home and money reserved for
                      other needs.
                    </FieldInfo>
                  </div>
                  <input
                    id="f-corpus"
                    type="text"
                    inputMode="decimal"
                    required
                    aria-describedby="corpusHelp"
                  />
                </div>
                <div className="freedom-input-field wide">
                  <div className="freedom-field-heading">
                    <label htmlFor="f-monthlyInvestment">
                      Monthly SIP (<span className="f-code">INR</span>)
                    </label>
                    <FieldInfo name="monthly investment" id="investmentHelp">
                      Money you plan to invest each month, after living costs.
                      Enter 0 for no new investments. Future increases need to
                      come from your income.
                    </FieldInfo>
                  </div>
                  <input
                    id="f-monthlyInvestment"
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    aria-describedby="investmentHelp"
                  />
                </div>
              </div>

              <section className="freedom-simple-assumptions">
                <h3>Your assumptions</h3>
                <div className="fields">
                  <label htmlFor="f-investmentGrowth">
                    Yearly SIP step-up (%)
                    <input
                      id="f-investmentGrowth"
                      type="number"
                      min="0"
                      max="30"
                      step="any"
                      required
                    />
                  </label>
                  <label htmlFor="f-inflation">
                    Inflation (%)
                    <input
                      id="f-inflation"
                      type="number"
                      min="0"
                      max="30"
                      step="any"
                      required
                    />
                  </label>
                  <label htmlFor="f-expectedReturn">
                    Expected annual return (%)
                    <input
                      id="f-expectedReturn"
                      type="number"
                      min="-50"
                      max="40"
                      step="any"
                      required
                      aria-describedby="returnHelp"
                    />
                  </label>
                </div>
                <label htmlFor="returnSlider">
                  Adjust return
                  <input
                    id="returnSlider"
                    className="return-slider"
                    type="range"
                    min="-50"
                    max="40"
                    step="0.5"
                  />
                </label>
                <FieldInfo name="expected returns" id="returnHelp">
                  One expected return applies throughout the plan. Change it to
                  see your freedom age and monthly support update. Use an
                  assumption after taxes and fees; returns are not guaranteed
                  monthly interest payments.
                </FieldInfo>
              </section>

              <section className="freedom-method" aria-labelledby="methodTitle">
                <h3 id="methodTitle">Calculation method</h3>
                <input
                  id="f-incomeMode"
                  type="hidden"
                  defaultValue="expenses"
                />
                <div
                  className="freedom-goal-switch"
                  role="group"
                  aria-label="Choose income goal method"
                >
                  <button
                    id="freedomGoalExpenses"
                    aria-label="Cover expenses"
                    type="button"
                    aria-pressed="true"
                  >
                    Cover
                    <br />
                    expenses
                  </button>
                  <button
                    id="freedomGoalSpending"
                    aria-label="Preserve purchasing power"
                    type="button"
                    aria-pressed="false"
                    aria-controls="spendingGoal"
                  >
                    Preserve
                    <br />
                    value
                  </button>
                  <button
                    id="freedomGoalCorpus"
                    aria-label="Use withdrawal rate"
                    type="button"
                    aria-pressed="false"
                    aria-controls="withdrawalGoal"
                  >
                    Withdrawal
                    <br />
                    rate
                  </button>
                </div>

                <section
                  id="withdrawalGoal"
                  className="freedom-withdrawal"
                  aria-labelledby="withdrawalTitle"
                >
                  <div className="freedom-withdrawal-heading">
                    <div>
                      <h3 id="withdrawalTitle">Annual withdrawal</h3>
                    </div>
                    <output id="withdrawalRateValue" htmlFor="f-withdrawalRate">
                      3%
                    </output>
                  </div>
                  <label
                    className="rate-input-label"
                    htmlFor="f-withdrawalRate"
                  >
                    Annual withdrawal rate (%)
                  </label>
                  <input
                    id="f-withdrawalRate"
                    type="range"
                    min="2"
                    max="6"
                    step="0.25"
                    defaultValue="3"
                    aria-describedby="withdrawalHelp"
                  />
                  <div className="freedom-withdrawal-scale" aria-hidden="true">
                    <span>2% · Take less</span>
                    <span>6% · Take more</span>
                  </div>
                  <p id="withdrawalHelp" className="helper">
                    Higher rates pay more now but can exhaust savings sooner.
                  </p>
                  <div
                    id="withdrawalPreview"
                    className="freedom-withdrawal-preview"
                    aria-live="polite"
                  />
                  <FieldInfo
                    name="withdrawal assumptions"
                    id="withdrawalAssumptions"
                  >
                    Scheduled future costs and your extra cushion are reserved
                    first. Monthly withdrawals then rise with inflation. This is
                    a withdrawal assumption, not a return or guaranteed income;
                    higher withdrawals can exhaust the corpus sooner.
                  </FieldInfo>
                </section>
                <div id="spendingGoal" hidden>
                  <div
                    id="spendingRatePreview"
                    className="freedom-spending-preview"
                    aria-live="polite"
                  />
                </div>
              </section>
              <details className="freedom-assumptions">
                <summary>Budget &amp; cushion</summary>
                <p className="helper">
                  Check today’s income. Future SIP increases must come from your budget.
                </p>
                <div className="fields">
                  <label htmlFor="f-salary">
                    Monthly take-home salary (
                    <span className="f-code">INR</span>)
                    <input id="f-salary" type="text" inputMode="decimal" />
                  </label>
                  <label htmlFor="f-expenses">
                    Working expenses for budget check (
                    <span className="f-code">INR</span>)
                    <input id="f-expenses" type="text" inputMode="decimal" />
                  </label>
                </div>
                <p
                  id="surplusHint"
                  className="freedom-surplus"
                  aria-live="polite"
                ></p>
                <div className="fields">
                  <label htmlFor="f-minCorpus">
                    Minimum corpus you want at freedom, at today’s prices (
                    <span className="f-code">INR</span>)
                    <input
                      id="f-minCorpus"
                      type="text"
                      inputMode="decimal"
                      required
                    />
                  </label>
                  <label htmlFor="f-buffer">
                    Extra savings cushion (%)
                    <input
                      id="f-buffer"
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      aria-describedby="bufferHint"
                      required
                      defaultValue="0"
                    />
                    <small id="bufferHint" className="helper">
                      0% adds no cushion; 10% raises your target by 10%.
                    </small>
                  </label>
                </div>
                <p className="helper">
                  Projects to age 100 by default. Enabled life
                  events count toward your target.
                </p>
              </details>
            </form>
            <p id="freedomError" className="error" role="alert"></p>
            <p id="freedomSave" className="helper"></p>
          </section>
          <div className="freedom-workspace">
            <section
              className="card freedom-result"
              aria-labelledby="freedomResultTitle"
            >
              <div className="fund-top">
                <h2 id="freedomResultTitle">Retirement estimate</h2>
                <button
                  type="button"
                  id="explainFreedom"
                  aria-haspopup="dialog"
                  aria-controls="retirementCost"
                >
                  Details ↗
                </button>
              </div>
              <PlainResult id="freedomPlain">
                <a id="freedomNextLasts" href={plannerHref("survival")} hidden>
                  Check savings lifespan →
                </a>
                <a id="freedomNextGrow" href={plannerHref("growth")} hidden>
                  Next step: try a monthly investment →
                </a>
              </PlainResult>
              <div id="freedomOutput" aria-live="polite"></div>
              <dialog id="retirementCost" aria-labelledby="breakdownHeading">
                <div className="fund-top">
                  <h2 id="breakdownHeading">Retirement details</h2>
                  <form method="dialog">
                    <button aria-label="Close breakdown">×</button>
                  </form>
                </div>
                <p id="breakdownAssumptions" className="helper" />
                <PlanTabs panels={detailPanels}>
                  <section>
                    <div id="popupTarget" className="fund-target" />
                    <dl id="retirementCostRows" />
                    <label className="impact-switch">
                      <span>
                        Include future expenses
                        <small id="impactHint" />
                      </span>
                      <input id="includeFuture" type="checkbox" role="switch" />
                    </label>
                    <div id="impactAge" aria-live="polite" />
                    <p className="helper">
                      Amounts are in today’s money. Changing this preview leaves
                      your saved plan unchanged.
                    </p>
                  </section>
                  <section id="planLongevity" />
                  <section>
                    <div id="projectionFigures" />
                    <h3>What if assumptions change?</h3>
                    <div id="detailScenarios" className="freedom-scenarios" />
                    <div id="estimateGuide" />
                  </section>
                </PlanTabs>
              </dialog>
            </section>
            <PlanTabs>
              <section className="card">
                <section id="earlierCard" hidden aria-labelledby="earlierTitle">
                  <h3 id="earlierTitle">Retire sooner</h3>
                  <div className="earlier-row">
                    <label htmlFor="earlierMonth">
                      Selected retirement age
                    </label>
                    <strong id="earlierAge"></strong>
                  </div>
                  <input id="earlierMonth" type="range" min="0" step="1" />
                  <div id="earlierAmounts" aria-live="polite"></div>
                </section>

                <details className="freedom-extra">
                  <summary>What if returns or inflation change?</summary>
                  <div
                    id="freedomScenarios"
                    className="freedom-scenarios"
                  ></div>
                  <p className="helper">
                    Each scenario changes one assumption.
                  </p>
                </details>
              </section>
              <section id="freedomEvents"></section>
              <section className="card">
                <h2>Your investments and monthly-income goal</h2>
                <div id="freedomChart"></div>
              </section>
              <section
                className="card freedom-schedule"
                aria-labelledby="investmentScheduleTitle"
              >
                <div className="investment-schedule-heading">
                  <h2 id="investmentScheduleTitle">
                    Your investment and retirement plan
                  </h2>
                  <div
                    className="investment-view"
                    role="group"
                    aria-label="Schedule view"
                  >
                    <button
                      id="investmentYearly"
                      type="button"
                      aria-pressed="true"
                      aria-controls="investmentScheduleTable"
                    >
                      Yearly
                    </button>
                    <button
                      id="investmentMonthly"
                      type="button"
                      aria-pressed="false"
                      aria-controls="investmentScheduleTable"
                    >
                      Monthly
                    </button>
                  </div>
                  <button id="freedomCsv" type="button">
                    Download monthly CSV
                  </button>
                </div>
                <div className="schedule-tools">
                  <p className="helper" id="investmentScheduleNote"></p>
                  <div id="scheduleYearControls" hidden>
                    <button
                      id="previousPlanYear"
                      type="button"
                      aria-label="Previous plan year"
                    >
                      ‹
                    </button>
                    <select id="scheduleYear" aria-label="Plan year"></select>
                    <button
                      id="nextPlanYear"
                      type="button"
                      aria-label="Next plan year"
                    >
                      ›
                    </button>
                  </div>
                </div>
                <div
                  className="table-wrap investment-schedule-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label="Investment and retirement schedule"
                >
                  <table id="investmentScheduleTable">
                    <thead id="investmentScheduleHead"></thead>
                    <tbody id="investmentScheduleRows"></tbody>
                  </table>
                </div>
                <p id="investmentScheduleTotal" className="helper"></p>
              </section>
            </PlanTabs>
          </div>
        </div>
        <details className="card" id="estimateMethod">
          <summary>How this estimate works</summary>
          <p>
            Cover expenses checks each possible retirement month. Your SIP stops
            then. Your investments must pay inflation-adjusted monthly expenses
            through age 100 and cover all enabled life events. While working,
            your income covers regular spending. The earlier retirement options
            assume either an extra fixed monthly SIP until retirement or a
            single investment today, alongside your existing plan.
          </p>
          <p>
            In percentage mode, we find the first month when your investments
            can cover the next month’s inflation-adjusted expenses at your
            annual withdrawal rate. The default is 3%, adjustable from 2–6%.
            We reserve future costs and your extra cushion first. Contributions stop at that point. Withdrawals start
            the next month and rise with inflation. Check the schedule for later
            shortfalls.
          </p>
          <p>
            In preserve purchasing power mode, the regular-income target is a
            growing monthly withdrawal stream under a constant-return
            illustration. If r is the monthly growth factor from your expected
            annual return and i is the monthly inflation factor, the spending
            corpus required at a candidate date is the next month’s desired
            spending divided by (r − i). This allows the income pot’s purchasing
            power to keep pace with inflation. With positive spending and return
            at or below inflation, there is no finite target under this model.
            This does not mean retirement is impossible; it means this
            ongoing-income assumption is not supported.
          </p>
          <p>
            We separately reserve the present value of included future one-off
            expenses. The optional buffer is added to the combined requirement.
            If larger, an optional minimum corpus inflated to the candidate
            month becomes the target. Each month’s investment is your SIP
            increased by the yearly step-up, added after investment growth.
            Future expenses are paid at month-end. We do not invest all salary
            left after expenses or subtract regular working expenses again from
            the entered SIP.
          </p>
          <p>
            The first month with enough corpus and no earlier unpaid future
            expense becomes the estimated freedom date. New SIPs stop the
            following month. The expected return is unchanged, and the portfolio
            pays your inflation-adjusted monthly spending and later expenses.
            For expenses after the chart ends, the calculation reserves the
            amount needed at the end of the plan.
          </p>
          <p>
            Monthly support is estimated after setting aside the remaining
            one-off expense reserve, the optional buffer, and the amount needed
            to maintain the income pot’s purchasing power. Salary is used only
            for today’s budget check. You need to fund the planned investment
            step-ups from your future income. Future expenses are paid from the
            investment pot rather than unspecified spare salary.
          </p>
          <p>
            This is not a guaranteed yield, a probability of success or a
            recommendation to leave work. Real returns fluctuate; withdrawing
            from investments may require selling units. Sequence risk, taxes,
            pensions, fees and borrowing are not separately modelled. Use an
            expected return after relevant costs and review the plan as
            circumstances change.
          </p>
          <p>
            Planning background:{" "}
            <a
              href="https://www.investor.gov/introduction-investing/investing-basics/glossary/purchasing-power"
              target="_blank"
              rel="noopener noreferrer"
            >
              Investor.gov: inflation and purchasing power
            </a>
            . Inputs and future expenses stay in this browser, separate from the
            other planners.
          </p>
        </details>
        <footer>
          EDUCATIONAL ILLUSTRATION · NOT INVESTMENT ADVICE · NO RETURN GUARANTEE
        </footer>
      </main>
    </div>
  );
});
