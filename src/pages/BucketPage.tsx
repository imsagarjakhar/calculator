import { WorkedExampleLink } from "../components/WorkedExampleLink";
import { DateInput } from "../components/DateInput";
import { memo } from "react";
import { PlannerHeader } from "../components/PlannerHeader";
import { usePlanner } from "../runtime/usePlanner";
import mount from "planner:controller:bucket";
export const BucketPage = memo(function BucketPage() {
  const ref = usePlanner(mount);
  return (
    <div ref={ref}>
      <main className="planner-page">

        <PlannerHeader kind="bucket" />
        <div className="bucket-workspace">
          <section className="card setup-card" aria-labelledby="setupTitle">
            <h2 id="setupTitle">Your retirement plan</h2>
            <form id="bucketForm" noValidate>
              <div className="fields">
                <label htmlFor="b-age">
                  Current age
                  <input
                    id="b-age"
                    type="number"
                    min="18"
                    max="119"
                    step="1"
                    required
                  />
                </label>
                <label htmlFor="b-endAge">
                  Plan until age
                  <input
                    id="b-endAge"
                    type="number"
                    min="19"
                    max="120"
                    step="1"
                    required
                  />
                </label>
                <label className="wide" htmlFor="b-startMonth">
                  Withdrawals start
                  <DateInput
                    id="b-startMonth"
                    type="month"
                    min="1900-01"
                    max="2150-12"
                    required
                    placeholder="YYYY-MM"
                  />
                </label>
                <div className="wide quick-timing" aria-live="polite">
                  <div><span>Age at first withdrawal</span><strong id="bucketStartAge">—</strong></div>
                  <div><span>Plan duration</span><strong id="bucketDuration">—</strong></div>
                </div>
                <label className="wide" htmlFor="b-corpus">
                  Savings at withdrawal start (<span className="b-code">INR</span>)
                  <input
                    id="b-corpus"
                    type="text" inputMode="decimal"
                    required
                  />
                </label>
                <label className="wide" htmlFor="b-monthly">
                  Monthly spending today (
                  <span className="b-code">INR</span>)
                  <input
                    id="b-monthly"
                    type="text" inputMode="decimal"
                    required
                  />
                </label>
                <label htmlFor="b-inflation">
                  Annual inflation (%)
                  <input
                    id="b-inflation"
                    type="number"
                    min="0"
                    max="30"
                    step="any"
                    required
                  />
                </label>
                <label htmlFor="b-emergency">
                  Emergency fund today (<span className="b-code">INR</span>)
                  <input
                    id="b-emergency"
                    type="text" inputMode="decimal"
                    required
                  />
                </label>
              </div>
              <details className="assumption-drawer">
                <summary>Returns, refills &amp; market risk</summary>
                <div className="assumption-groups">
                  <fieldset>
                    <legend>Annual returns (%)</legend>
                    <label htmlFor="b-spendingReturn">Living costs (B1)
                    <input
                      id="b-spendingReturn"
                      type="number"
                      min="-50"
                      max="40"
                      step="any"
                      required
                    />
                  </label>
                    <label htmlFor="b-emergencyReturn">Emergency (B2)
                    <input
                      id="b-emergencyReturn"
                      type="number"
                      min="-50"
                      max="40"
                      step="any"
                      required
                    />
                  </label>
                    <label htmlFor="b-equityReturn">Long-term growth (B3)
                    <input
                      id="b-equityReturn"
                      type="number"
                      min="-50"
                      max="40"
                      step="any"
                      required
                    />
                  </label>
                  </fieldset>
                  <fieldset>
                    <legend>Refills &amp; market risk</legend>
                    <label htmlFor="b-refillMonths">Refill frequency
                    <select id="b-refillMonths">
                      <option value="1">Every month</option>
                      <option value="12">Every year</option>
                      <option value="24">Every 2 years</option>
                      <option value="36">Every 3 years</option>
                      <option value="48">Every 4 years</option>
                      <option value="60">Every 5 years</option>
                    </select>
                  </label>
                    <label htmlFor="b-shockPercent">Equity drop (%)
                    <input
                      id="b-shockPercent"
                      type="number"
                      min="0"
                      max="80"
                      step="any"
                      required
                    />
                  </label>
                    <label htmlFor="b-shockYear">Drop in plan year
                    <input
                      id="b-shockYear"
                      type="number"
                      min="1"
                      max="102"
                      step="1"
                      required
                    />
                  </label>
                  </fieldset>
                </div>
                <details className="assumption-help">
                  <summary>How these settings work</summary>
                  <p>Enter annual returns after taxes and costs. The planner credits returns at each plan anniversary using the average of 12 monthly balances after withdrawals and transfers.</p>
                  <p>Refills draw from B3 on a fixed schedule starting from your first withdrawal. A 3-year interval means the first review is at the start of year 4, even after a market drop. B2 covers emergencies only.</p>
                  <p>Set the equity drop to 0% to skip it. Otherwise, B3 falls once at the start of the selected plan year.</p>
                </details>
              </details>
              <button className="primary calculate-button" type="submit">
                Build my bucket plan <span aria-hidden="true">↗</span>
              </button>
              <p className="helper">
                Saved in this browser. Changing currency does not convert
                amounts.
              </p>
            </form>
            <p id="bucketError" className="error" role="alert"></p>
          </section>
          <section
            className="bucket-allocation"
            aria-labelledby="allocationTitle"
          >
            <div className="allocation-heading">
              <div>
                <h2 id="allocationTitle">Your buckets through time</h2>
              </div>
              <span className="pill">5-year spending buffer</span>
            </div>
            <div
              id="allocationSummary"
              className="allocation-summary"
              aria-live="polite"
            ></div>
            <div id="bucketTabs" role="tablist" aria-label="Bucket views">
              <button type="button" role="tab" id="tabBuckets" aria-controls="panelBuckets" aria-selected="true" tabIndex={0}>Buckets</button>
              <button type="button" role="tab" id="tabRefills" aria-controls="panelRefills" aria-selected="false" tabIndex={-1}>Refills</button>
              <button type="button" role="tab" id="tabExpenses" aria-controls="panelExpenses" aria-selected="false" tabIndex={-1}>Expenses</button>
              <button type="button" role="tab" id="tabChart" aria-controls="panelChart" aria-selected="false" tabIndex={-1}>Chart</button>
              <button type="button" role="tab" id="tabLedger" aria-controls="panelLedger" aria-selected="false" tabIndex={-1}>Ledger</button>
            </div>
            <section
              id="bucketNavigator"
              className="bucket-navigator"
              aria-labelledby="navigatorTitle"
            >
              <h3 id="navigatorTitle" className="player-hidden">Month-end balances</h3>
              <div className="navigator-top">
                <div className="month-controls">
                  <button id="bucketPrevious" type="button" aria-label="Previous month">‹</button>
                  <button id="bucketPlay" type="button" aria-label="Play" title="Play" aria-pressed="false"></button>
                  <button id="bucketNext" type="button" aria-label="Next month">›</button>
                </div>
                <div className="month-rail">
                  <input type="range" id="bucketSlider" aria-label="Selected month" />
                  <div id="bucketMonths" className="bucket-months" role="group" aria-label="Withdrawal calendar"></div>
                </div>
                <div className="bucket-year">
                  <button type="button" id="bucketPrevYear" aria-label="Previous calendar year">‹</button>
                  <strong id="bucketYear"></strong>
                  <button type="button" id="bucketNextYear" aria-label="Next calendar year">›</button>
                </div>
              </div>
              <div className="month-totals">
                <div className="month-date"><span>Selected month</span><strong id="bucketTimelineLabel"></strong></div>
                <div id="bucketMonthSummary" aria-live="off"></div>
              </div>
            </section>
            <div id="bucketCards" className="bucket-cards"></div>
            <div id="panelBuckets" role="tabpanel" aria-labelledby="tabBuckets">
              <section
                id="extraWithdrawalPanel"
                className="extra-withdrawal-panel"
                aria-labelledby="extraWithdrawalTitle"
                hidden
              >
                <div className="section-heading">
                  <div>
                    <h3 id="extraWithdrawalTitle">Extra withdrawal</h3>
                  </div>
                  <button
                    id="extraWithdrawalClose"
                    type="button"
                    aria-label="Close extra withdrawal form"
                  >
                    Close ×
                  </button>
                </div>
                <p className="helper">
                  A one-off emergency payment. Regular monthly withdrawals stay
                  the same.
                </p>
                <form id="extraWithdrawalForm" noValidate>
                  <div className="fields">
                    <label htmlFor="extraReason">
                      Reason
                      <input
                        id="extraReason"
                        maxLength={80}
                        placeholder="e.g. Home repair"
                        required
                      />
                    </label>
                    <label htmlFor="extraAmount">
                      Amount (<span className="b-code">INR</span>)
                      <input
                        id="extraAmount"
                        type="number"
                        min="0.01"
                        max="1000000000000"
                        step="any"
                        required
                      />
                    </label>
                    <label htmlFor="extraDate">
                      Withdrawal month
                      <DateInput
                        id="extraDate"
                        type="month"
                        required
                        placeholder="YYYY-MM"
                      />
                    </label>
                    <label htmlFor="extraRefill">
                      Refill Bucket 2
                      <select id="extraRefill">
                        <option value="scheduled">
                          At next scheduled review
                        </option>
                        <option value="immediate">
                          Immediately after withdrawal
                        </option>
                      </select>
                    </label>
                  </div>
                  <p className="helper">
                    Enter the amount you will withdraw in that month; no inflation
                    is added. If Bucket 2 cannot cover it, a top-up from Bucket 3
                    is attempted. The refill choice controls restoring the reserve
                    after payment.
                  </p>
                  <button className="primary" type="submit">
                    Add withdrawal
                  </button>
                  <p id="extraWithdrawalError" className="error" role="alert"></p>
                </form>
                <p id="extraWithdrawalSaved" className="helper" role="status"></p>
              </section>
              <section
                id="bucketHistory"
                className="bucket-history"
                aria-labelledby="bucketHistoryTitle"
                hidden
              >
                <div className="section-heading">
                  <div>
                    <h3 id="bucketHistoryTitle">Bucket history</h3>
                  </div>
                  <button
                    id="bucketHistoryClose"
                    type="button"
                    aria-label="Close bucket history"
                  >
                    Close ×
                  </button>
                </div>
                <div className="history-toolbar">
                  <div
                    id="bucketHistoryTabs"
                    className="schedule-view"
                    role="group"
                    aria-label="Choose bucket"
                  >
                    <button type="button" data-history-bucket="spending">
                      01 · Living
                    </button>
                    <button type="button" data-history-bucket="emergency">
                      02 · Emergency
                    </button>
                    <button type="button" data-history-bucket="equity">
                      03 · Long term
                    </button>
                  </div>
                  <div
                    className="schedule-view"
                    role="group"
                    aria-label="Bucket history period"
                  >
                    <button
                      id="bucketHistoryMonthly"
                      type="button"
                      aria-pressed="true"
                    >
                      Monthly
                    </button>
                    <button
                      id="bucketHistoryYearly"
                      type="button"
                      aria-pressed="false"
                    >
                      Yearly
                    </button>
                  </div>
                </div>
                <details className="planner-explanation">
                  <summary>How to read these balances</summary>
                  <p>
                    Opening + refills in − refills out − withdrawals + market
                    change + year-end return = closing. Returns are credited
                    every plan year; scheduled refills start the next review
                    period. Select a period to inspect its movements below.
                  </p>
                </details>
                <p
                  id="bucketHistoryStatus"
                  className="helper"
                  aria-live="polite"
                ></p>
                <div
                  className="table-wrap history-table"
                  role="region"
                  aria-label="Selected bucket opening and closing balances"
                  tabIndex={0}
                >
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Period / events</th>
                        <th scope="col">Opening</th>
                        <th scope="col">Refills in</th>
                        <th scope="col">Refills out</th>
                        <th scope="col">Withdrawals</th>
                        <th scope="col">Market change</th>
                        <th scope="col">Year-end return</th>
                        <th scope="col">Closing</th>
                      </tr>
                    </thead>
                    <tbody id="bucketHistoryRows"></tbody>
                  </table>
                </div>
                <h4 id="bucketHistoryDetailTitle">Playback movements</h4>
                <p className="helper">
                  Movements for this bucket in the selected month.
                </p>
                <div
                  className="table-wrap"
                  role="region"
                  aria-label="Selected bucket playback movements"
                  tabIndex={0}
                >
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Movement</th>
                        <th scope="col">Change</th>
                        <th scope="col">Balance</th>
                      </tr>
                    </thead>
                    <tbody id="bucketHistoryDetails"></tbody>
                  </table>
                </div>
              </section>
            </div>
            <div id="panelRefills" role="tabpanel" aria-labelledby="tabRefills" hidden>
              <section
                className="refill-visual"
                aria-labelledby="refillVisualTitle"
              >
                <div className="refill-visual-header">
                  <div>
                    <h3 id="refillVisualTitle">Scheduled refill preview</h3>
                  </div>
                  <button
                    id="refillMotion"
                    type="button"
                    aria-pressed="false"
                    aria-label="Play timeline"
                  >
                    ▶ Play
                  </button>
                </div>
                <p className="refill-intro">
                  Transfers from Bucket 3 animate in the selected refill month.
                </p>
                <div className="refill-visual-meta">
                  <span className="pill">Selected month · <span id="refillMonth"></span></span>
                  <span id="refillRule" className="pill"></span>
                  <span className="pill">Fixed schedule</span>
                  <span id="refillDate" className="pill"></span>
                </div>
                <div id="refillDiagram"></div>
                <div className="refill-visual-footer">
                  <span
                    id="refillVisualStatus"
                    className="helper"
                    role="status"
                  ></span>
                  <button type="button" id="bucketNextRefill">Jump to refill ↗</button>
                  <button id="refillInspect" type="button">
                    See this refill ↗
                  </button>
                </div>
                <details className="refill-help">
                  <summary>Refill rules</summary>
                  <p className="helper">
                    Transfers use available Bucket 3 money. Bucket 1 is topped up
                    to the next 5 years of inflation-adjusted spending; Bucket 2
                    to its inflation-adjusted emergency target. Reviews follow
                    your chosen interval, regardless of market performance. An
                    immediate top-up may happen earlier if a withdrawal cannot be
                    covered. This animation previews a scheduled review; it does
                    not change your balances.
                  </p>
                </details>
              </section>
              <details className="five-year-details">
                  <summary>5-year withdrawal breakdown</summary>
                <p id="rollingWindow" className="helper"></p>
                  <p className="helper">
                    The window starts with the next unpaid living withdrawal after the selected month. Inflation increases on each plan
                    anniversary. Amounts are future spending costs, without
                    deducting expected fund returns. The 5-year reserve can
                    extend beyond your projection end date.
                  </p>
                  <div
                    className="table-wrap"
                    role="region"
                    aria-label="Rolling five-year spending costs"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Withdrawal period</th>
                          <th>Duration</th>
                          <th>Monthly spending</th>
                          <th>Period cost</th>
                        </tr>
                      </thead>
                      <tbody id="fiveYearRows"></tbody>
                      <tfoot id="fiveYearTotal"></tfoot>
                    </table>
                  </div>
                </details>
            </div>
            <div id="panelExpenses" role="tabpanel" aria-labelledby="tabExpenses" hidden>
              <p id="expenseMonth" className="bucket-live"></p>
              <section
                className="card emergency-section"
                aria-labelledby="emergencyTitle"
              >
                <div className="section-heading">
                  <div>
                    <h2 id="emergencyTitle">Plan a medical or one-off expense</h2>
                    <p className="helper">
                      Optional. Paid from emergency savings; choose when long-term
                      savings refill it.
                    </p>
                  </div>
                  <span className="pill">Separate from monthly spending</span>
                </div>
                <form id="emergencyForm" noValidate>
                  <div className="event-inputs">
                    <label htmlFor="eventName">
                      Expense name
                      <input
                        id="eventName"
                        maxLength={80}
                        placeholder="e.g. Medical treatment"
                        required
                      />
                    </label>
                    <label htmlFor="eventAmount">
                      Cost (<span className="b-code">INR</span>)
                      <input
                        id="eventAmount"
                        type="number"
                        min="0.01"
                        max="1000000000000"
                        step="any"
                        placeholder="500000"
                        required
                      />
                    </label>
                    <label htmlFor="eventYear">
                      Plan year
                      <input
                        id="eventYear"
                        type="number"
                        min="1"
                        max="102"
                        step="1"
                        required
                        defaultValue="5"
                      />
                    </label>
                    <label htmlFor="eventMonth">
                      Month in that year
                      <input
                        id="eventMonth"
                        type="number"
                        min="1"
                        max="12"
                        step="1"
                        required
                        defaultValue="1"
                      />
                    </label>
                    <label htmlFor="eventBasis">
                      Amount is in
                      <select id="eventBasis">
                        <option value="today">Today’s prices</option>
                        <option value="future">Future prices</option>
                      </select>
                    </label>
                    <label htmlFor="eventRefill">
                      Refill Bucket 2
                      <select id="eventRefill">
                        <option value="immediate">Immediately</option>
                        <option value="scheduled">At next scheduled review</option>
                      </select>
                    </label>
                    <button className="primary" type="submit">
                      Add expense
                    </button>
                  </div>
                  <p id="eventError" className="error" role="alert"></p>
                </form>
                <div id="bucketEvents" className="bucket-events"></div>
              </section>
            </div>
            <div id="panelChart" role="tabpanel" aria-labelledby="tabChart" hidden>
              <p id="chartMonth" className="bucket-live"></p>
              <section className="card projection-section">
                <div className="section-heading">
                  <div>
                    <h2>Three buckets, one retirement timeline</h2>
                  </div>
                  <span className="pill">Projected future values</span>
                </div>
                <div className="bucket-legend">
                  <span className="legend-spending">Living costs</span>
                  <span className="legend-emergency">Emergency</span>
                  <span className="legend-equity">Long term</span>
                </div>
                <div id="bucketChart"></div>
                <p className="helper">
                  Hover, tap or use arrow keys for amounts. Refills move money between
                  buckets; they are not returns.
                </p>
              </section>
            </div>
            <div id="panelLedger" role="tabpanel" aria-labelledby="tabLedger" hidden>
              <section className="card">
                <div className="section-heading">
                  <div>
                    <h2>Follow your money</h2>
                  </div>
                  <div
                    className="schedule-view"
                    role="group"
                    aria-label="Projection schedule view"
                  >
                    <button id="bucketYearly" type="button" aria-pressed="true">
                      Yearly
                    </button>
                    <button id="bucketMonthly" type="button" aria-pressed="false">
                      Monthly
                    </button>
                  </div>
                </div>
                <div id="bucketOutcome" className="ledger-totals" aria-label="Plan totals" role="group"></div>
                <p className="helper" id="bucketLedgerNote"></p>
                <div
                  className="table-wrap"
                  role="region"
                  aria-label="Bucket projection schedule" tabIndex={0}
                >
                  <table>
                    <thead id="bucketTableHead"></thead>
                    <tbody id="bucketTableRows"></tbody>
                  </table>
                </div>
                <details className="month-ledger">
                  <summary>Money movements in the selected month</summary>
                  <p className="helper">
                    Refills move money from Bucket 3; they do not add new money.
                    Opening and closing rows show balances.
                  </p>
                  <div
                    className="table-wrap"
                    role="region"
                    aria-label="Selected month cash movements"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Movement</th>
                          <th>Living costs</th>
                          <th>Emergency</th>
                          <th>Long term</th>
                          <th>Combined</th>
                        </tr>
                      </thead>
                      <tbody id="bucketMonthLedger"></tbody>
                    </table>
                  </div>
                </details>
                <details className="transfer-details">
                  <summary>See transfers from Bucket 3</summary>
                  <div
                    className="table-wrap"
                    role="region"
                    aria-label="Bucket refill transfers"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Plan period</th>
                          <th>Reason</th>
                          <th>To living costs</th>
                          <th>To emergency</th>
                        </tr>
                      </thead>
                      <tbody id="transferRows"></tbody>
                    </table>
                  </div>
                </details>
              </section>
            </div>

          </section>
        </div>
        <details className="card model-notes">
          <summary>Understand the model before using the result</summary>
          <p>
            Bucket 1 is labelled hybrid funds, Bucket 2 bonds / hybrid funds,
            and Bucket 3 equity, following this prototype’s chosen strategy.
            These are model labels, not product recommendations. Hybrid, bond
            and equity funds can lose value. Emergency money also needs suitable
            liquidity.
          </p>
          <p>
            The buckets show projected balances after all transactions for the selected month. Opening balances are before that
            month’s transactions. Once the living withdrawal has been processed,
            the rolling five-year window advances to the following month. The
            ledger separates transfers from external withdrawals and investment
            growth. Playback pauses when you edit inputs, choose another date or
            leave the tab.
          </p>
          <p>
            At the start, savings fill Bucket 1 with 5 years of
            inflation-adjusted spending, then Bucket 2 with your emergency
            amount. Any remainder goes into Bucket 3. If the savings cannot fund
            both targets, the allocation shortfall is shown. No extra capital is
            invented.
          </p>
          <p>
            Each month: apply any selected equity fall first; perform a
            scheduled refill; pay emergency expenses and regular living costs;
            replenish a used emergency reserve where requested; then accrue
            returns on the remaining balances, crediting them only at the end of
            every plan year. A refill always draws from Bucket 3. Living
            costs take priority in a scheduled review. If a bucket cannot meet a
            withdrawal, an immediate transfer from Bucket 3 is attempted. Bucket
            2 never automatically funds regular living costs.
          </p>
          <p>
            A scheduled review tops Bucket 1 up to the following 5 years’
            undiscounted spending and Bucket 2 up to its inflation-adjusted
            target. Monthly spending and the emergency target rise once per
            year. Emergency expenses entered at today’s prices inflate to the
            start of their event month. Returns are credited at the end of every
            plan year, measured from your withdrawal start month. Each
            bucket uses its average of the 12 monthly balances after withdrawals
            and transfers. Uncredited returns cannot be spent and do not
            compound within the year. Negative returns are limited to the
            available bucket balance at year end. Transfers cannot exceed Bucket
            3’s available balance and balances cannot become negative.
          </p>
          <p>
            There is no salary, new SIP, tax calculation, transaction cost,
            insurance payout or automatic borrowing. A positive balance at the
            end only covers the selected horizon under these assumptions.
            Constant returns and a single optional market fall do not model all
            market paths or establish that retirement is safe.
          </p>
          <p>
            Planning background:{" "}
            <a
              href="https://www.investor.gov/introduction-investing/getting-started/asset-allocation"
              target="_blank"
              rel="noopener noreferrer"
            >
              Investor.gov: asset allocation, time horizon and risk
            </a>
            .
          </p>
        </details>
        <footer>
          Financial AI Planner retirement lab · Independent prototype · No
          changes to your other plans
        </footer>
        <WorkedExampleLink route="bucket-plan" />
    </main>
    </div>
  );
});
