import { DateInput } from "../components/DateInput";
import { memo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PlannerHeader } from "../components/PlannerHeader";
import { usePlanner } from "../runtime/usePlanner";
import mount from "planner:controller:custom";

const steps = ["Goal", "Assets", "Loans", "Activity", "Results"];
const activities = ["Schedule", "Investments", "Cash flows"];

export const CustomPage = memo(function CustomPage() {
  const ref = usePlanner(mount);
  const navigation = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState(0);
  function moveTo(next: number) {
    const root = ref.current!;
    if (step === 0 && next !== 0) {
      const settings = root.querySelector<HTMLFormElement>("#settingsForm")!;
      if (!settings.reportValidity()) return;
      if (root.querySelector<HTMLButtonElement>("#exportReport")!.disabled) {
        root.querySelector("#error")?.scrollIntoView({ block: "center" });
        return;
      }
    }
    setStep(next);
    if (next === 3) setActivity(0);
    navigation.current
      ?.querySelectorAll("button")
      [next].focus({ preventScroll: true });
    navigation.current?.scrollIntoView({ block: "nearest" });
  }
  return (
    <div
      ref={ref}
      onClickCapture={(event) => {
        // Reveal the destination before the monthly table handler focuses its editor.
        const action = (event.target as Element).closest("button");
        if (action?.hasAttribute("data-record-month"))
          flushSync(() => setActivity(1));
        if (action?.hasAttribute("data-edit-month"))
          flushSync(() => setActivity(2));
        if (action?.id === "resetPlan" || action?.id === "confirmImport") {
          flushSync(() => setStep(0));
        }
      }}
    >
      <main className="planner-page goal-wizard">
        <PlannerHeader kind="custom" />

        <p id="status" className="status" role="status"></p>
        <p id="error" className="error" role="alert" hidden></p>
        <section id="importPreview" className="card import-preview" hidden>
          <h2>Review the imported plan</h2>
          <p id="importDescription"></p>
          <p className="muted">
            Download your current plan first if you want a backup. Importing
            replaces only your Goal Planning inputs.
          </p>
          <div className="actions">
            <button id="confirmImport" className="primary" type="button">
              Use this plan
            </button>
            <button id="cancelImport" type="button">
              Cancel
            </button>
          </div>
        </section>
        <div
          ref={navigation}
          className="goal-steps"
          role="navigation"
          aria-label="Goal planning steps"
        >
          {steps.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-current={step === i ? "step" : undefined}
              onClick={() => moveTo(i)}
            >
              <span aria-hidden="true">{i + 1}</span>
              {label}
            </button>
          ))}
        </div>
        <section
          hidden={step !== 0}
          className="card"
          aria-labelledby="defaultsTitle"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Step 01 / 05</p>
              <h2 id="defaultsTitle">What are you saving for?</h2>
            </div>
            <span id="saveState" className="badge">
              Saved in this browser
            </span>
          </div>
          <form id="settingsForm">
            <div className="fields settings-fields">
              <label>
                <span>Plan name<span className="goal-required" aria-hidden="true" /></span>
                <input
                  placeholder="e.g. Buy a home"
                  id="planName"
                  maxLength={80}
                  required
                />
              </label>
              <label>
                <span>Starting month<span className="goal-required" aria-hidden="true" /></span>
                <DateInput
                  id="startMonth"
                  type="month"
                  min="2000-01"
                  max="2150-12"
                  required
                  placeholder="YYYY-MM"
                />
              </label>
              <label>
                <span>End month<span className="goal-required" aria-hidden="true" /></span>
                <DateInput
                  id="endMonth"
                  type="month"
                  required
                  aria-describedby="durationHint"
                  placeholder="YYYY-MM"
                />
              </label>
              <label htmlFor="targetToday">
                <span>Goal amount at today’s prices<span className="goal-required" aria-hidden="true" /></span>
                <input
                  id="targetToday"
                  placeholder="0 to skip comparison"
                  type="number"
                  min="0"
                  max="1000000000000000"
                  step="any"
                  required
                  aria-describedby="targetFutureHint"
                />
              </label>
              <label>
                <span>Monthly investment (SIP)<span className="goal-required" aria-hidden="true" /></span>
                <input
                  id="defaultSip"
                  placeholder="0 for no SIP"
                  type="number"
                  min="0"
                  max="1000000000"
                  step="any"
                  required
                />
              </label>
              <label>
                <span>Yearly SIP increase (%)<span className="goal-required" aria-hidden="true" /></span>
                <input
                  id="stepup"
                  type="number"
                  min="0"
                  max="30"
                  step="any"
                  required
                />
              </label>
              <label>
                <span>Annual inflation (%)<span className="goal-required" aria-hidden="true" /></span>
                <input
                  id="inflation"
                  type="number"
                  min="0"
                  max="30"
                  step="any"
                  required
                />
              </label>
              <label>
                <span>SIP account<span className="goal-required" aria-hidden="true" /></span>
                <select id="sipTarget" required></select>
              </label>
            </div>
            <div className="goal-preview" aria-live="polite" aria-label="Goal preview" role="group">
              <div>
                <span>Plan duration</span>
                <strong id="durationHint"></strong>
                <small id="goalDates"></small>
              </div>
              <div>
                <span>Goal today</span>
                <strong id="goalPresent"></strong>
                <small id="goalBase"></small>
              </div>
              <div>
                <span id="goalDue">Future goal amount</span>
                <strong id="targetFutureHint"></strong>
                <small id="goalRate"></small>
              </div>
              <div id="projectionPreview">
                <span>Projected corpus</span>
                <strong id="previewCorpus"></strong>
                <small id="previewGap"></small>
              </div>
            </div>
            <p id="settingsUpdateStatus" className="helper" role="status"></p>
          </form>
        </section>
        <section
          hidden={step !== 1}
          className="card"
          aria-labelledby="assetsTitle"
        >
          <p className="eyebrow">Step 02 / 05 · Optional</p>
          <h2 id="assetsTitle">What do you already own?</h2>
          <p className="helper">
            All assets count toward your goal. Enter 0 for a new account.
          </p>
          <form id="assetForm">
            <div className="fields">
              <label>
                Asset name
                <input
                  id="assetName"
                  maxLength={80}
                  required
                  placeholder="e.g. Retirement fund"
                />
              </label>
              <label>
                Asset type
                <select id="assetType">
                  <option>Mutual fund</option>
                  <option>Stocks</option>
                  <option>Fixed deposit</option>
                  <option>Gold</option>
                  <option>Gold ETF</option>
                  <option>Silver ETF</option>
                  <option>ETF</option>
                  <option>Cash</option>
                  <option>Property</option>
                  <option>Other</option>
                </select>
              </label>
              <label>
                Starting value
                <input
                  id="assetValue"
                  type="number"
                  min="0"
                  max="1000000000000"
                  step="any"
                  required
                />
              </label>
              <label>
                Expected annual return (%)
                <input
                  id="assetReturn"
                  type="number"
                  min="-50"
                  max="60"
                  step="any"
                  required
                  placeholder="e.g. 8 for 8%"
                />
              </label>
            </div>
            <div className="actions">
              <button id="assetSubmit" type="submit">
                Add asset
              </button>
              <button id="assetCancel" type="button" hidden>
                Cancel edit
              </button>
            </div>
          </form>
          <div id="assetList" className="entries"></div>
        </section>
        <section
          hidden={step !== 2}
          className="card"
          aria-labelledby="loansTitle"
        >
          <p className="eyebrow">Step 03 / 05 · Optional</p>
          <h2 id="loansTitle">Which loans are you repaying?</h2>
          <form id="loanForm">
            <div className="fields">
              <label>
                Loan name
                <input
                  id="loanName"
                  maxLength={80}
                  required
                  placeholder="e.g. Home loan"
                />
              </label>
              <label>
                Loan details
                <select id="loanMode">
                  <option value="original">
                    Original loan
                  </option>
                  <option value="current">Outstanding balance</option>
                </select>
              </label>
              <label id="loanOriginalLabel">
                Original amount borrowed
                <input
                  id="loanOriginal"
                  type="number"
                  min="0.01"
                  max="1000000000000"
                  step="any"
                  required
                />
              </label>
              <label>
                Annual interest rate (%)
                <input
                  id="loanRate"
                  type="number"
                  min="0"
                  max="60"
                  step="any"
                  required
                />
              </label>
              <label id="loanYearsLabel">
                Original loan term (years)
                <input
                  id="loanYears"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  required
                  defaultValue="0"
                />
              </label>
              <label id="loanExtraMonthsLabel">
                Additional months
                <input
                  id="loanExtraMonths"
                  type="number"
                  min="0"
                  max="11"
                  step="1"
                  required
                  defaultValue="0"
                />
              </label>
              <label id="loanStartLabel">
                Loan start date
                <DateInput
                  id="loanStartDate"
                  type="date"
                  min="1900-01-01"
                  max="2250-12-31"
                  required
                  placeholder="YYYY-MM-DD"
                />
              </label>
              <label id="loanCurrentLabel">
                Estimate balance as of
                <DateInput
                  id="loanCurrentDate"
                  type="date"
                  min="1900-01-01"
                  max="2250-12-31"
                  required
                  placeholder="YYYY-MM-DD"
                />
              </label>
              <label id="loanPaidLabel">
                Estimated payments made
                <input
                  id="loanPaidMonths"
                  readOnly
                  placeholder="Calculated automatically"
                />
              </label>
              <label>
                Outstanding balance
                <input
                  id="loanBalance"
                  type="number"
                  min="0"
                  max="1000000000000"
                  step="any"
                  readOnly
                  required
                />
              </label>
              <label>
                Monthly payments left
                <input
                  id="loanMonths"
                  type="number"
                  min="0"
                  max="1200"
                  step="1"
                  readOnly
                  required
                />
              </label>
              <label>
                Monthly payment (EMI)
                <input
                  id="loanEmi"
                  readOnly
                  placeholder="Calculated automatically"
                />
              </label>
              <label>
                Total due with interest
                <input
                  id="loanRemainingTotal"
                  readOnly
                  placeholder="Calculated automatically"
                />
              </label>
              <label>
                Pay EMI from
                <select id="loanSource">
                  <option value="income">Salary</option>
                  <option value="investments">Investments</option>
                </select>
              </label>
            </div>
            <p
              id="loanCalculation"
              className="helper"
              role="status"
              aria-live="polite"
            ></p>
            <details className="planner-explanation">
              <summary>EMI calculation</summary>
              <p>
                Salary payments leave your investments untouched. Investment
                payments use your SIP account first. Any unpaid amount stays on the loan.
              </p>
              <p>
                If you missed a payment, paid extra or incurred fees, use the
                balance on your loan statement.
              </p>
              <p>
                The estimate assumes a fixed interest rate and regular monthly
                payments starting one month after the loan began. For shorter
                months, it uses the last day if needed. Choose a balance date in
                your plan’s starting month. Add future extra payments under
                Activity → Cash flows.
              </p>
            </details>
            <div className="actions">
              <button id="loanSubmit" type="submit">
                Add loan
              </button>
              <button id="loanCancel" type="button" hidden>
                Cancel edit
              </button>
            </div>
          </form>
          <div id="loanList" className="entries"></div>
        </section>
        <div
          className="goal-activity"
          hidden={step !== 3}
          role="group"
          aria-label="Monthly activity"
        >
          {activities.map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={activity === i}
              onClick={() => setActivity(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <section
          hidden={step !== 3 || activity !== 0}
          className="card"
          aria-labelledby="monthlyTitle"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Step 04 / 05 · Optional</p>
              <h2 id="monthlyTitle">Monthly schedule</h2>
              <p className="helper">
                Blank uses your SIP. Enter 0 to skip a month.
              </p>
            </div>
            <label>
              Plan year<select id="yearView"></select>
            </label>
          </div>
          <p id="outsideNote" className="helper"></p>
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Monthly investment schedule"
          >
            <table>
              <caption className="sr-only">
                Monthly SIP, extra investments, loan payments, expenses, and
                projected assets and debt
              </caption>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Monthly SIP or actual total</th>
                  <th>Extra invested</th>
                  <th>Recorded investments</th>
                  <th>Loan payments (EMIs)</th>
                  <th>Extra loan payments</th>
                  <th>Expenses paid</th>
                  <th>Shortfall</th>
                  <th>Assets</th>
                  <th>Debt</th>
                  <th>Net worth</th>
                  <th>Cash flows</th>
                </tr>
              </thead>
              <tbody id="monthlyRows"></tbody>
            </table>
          </div>
          <div className="actions">
            <button id="exportCsv" type="button">
              Download schedule CSV
            </button>
            <span className="helper">
              Download the HTML report to resume later.
            </span>
          </div>
        </section>
        <section
          id="transactionHistory"
          hidden={step !== 3 || activity !== 1}
          className="card transaction-history"
          aria-labelledby="transactionTitle"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Step 04 / 05 · Optional</p>
              <h2 id="transactionTitle">Record actual investments</h2>
            </div>
            <button id="transactionCsv" type="button">
              Download history CSV
            </button>
          </div>
          <p className="helper">Recorded deposits replace that month’s planned investments. Include your SIP.</p>
          <form id="transactionForm">
            <div className="fields flow-fields">
              <label htmlFor="transactionDate">
                Investment date
                <DateInput
                  id="transactionDate"
                  type="date"
                  min="2000-01-01"
                  max="2250-12-31"
                  required
                  placeholder="YYYY-MM-DD"
                />
              </label>
              <label htmlFor="transactionAsset">
                Investment account
                <input
                  id="transactionAsset"
                  type="text"
                  maxLength={125}
                  placeholder="e.g. Reliance stocks, Gold ETF, my mutual fund"
                  required
                  autoComplete="off"
                  aria-describedby="transactionAccountHint"
                />
              </label>
              <label htmlFor="transactionAmount">
                Amount invested
                <input
                  id="transactionAmount"
                  type="number"
                  min="0.01"
                  max="1000000000000"
                  step="any"
                  required
                />
              </label>
              <label htmlFor="transactionNote">
                Note or reference (optional)
                <input
                  id="transactionNote"
                  maxLength={200}
                  placeholder="e.g. Salary allocation or order reference"
                />
              </label>
            </div>
            <p id="transactionAccountHint" className="helper"></p>
            <div id="transactionNewFields" className="fields" hidden>
              <label htmlFor="transactionNewCategory">
                Investment category
                <input
                  id="transactionNewCategory"
                  maxLength={40}
                  placeholder="e.g. Retirement fund, Mutual fund, Gold ETF"
                  defaultValue="Other"
                />
              </label>
              <label htmlFor="transactionNewReturn">
                Expected annual return (%)
                <input
                  id="transactionNewReturn"
                  type="number"
                  min="-50"
                  max="60"
                  step="any"
                  defaultValue="0"
                />
              </label>
            </div>
            <details className="planner-explanation">
              <summary>Deposit rules</summary>
              <p>
                Include earlier deposits in your starting balance. New accounts start at zero.
                Projections use month-end dates. Remove all deposits for a month to restore its forecast.
              </p>
            </details>
            <div className="actions">
              <button id="transactionSubmit" className="primary" type="submit">
                Add transaction
              </button>
              <button id="transactionCancel" type="button" hidden>
                Cancel edit
              </button>
            </div>
            <p id="transactionError" className="error" role="alert"></p>
          </form>
          <div className="transaction-filters">
            <label htmlFor="transactionMonthFilter">
              Filter by month
              <DateInput
                id="transactionMonthFilter"
                type="month"
                min="2000-01"
                max="2250-12"
                placeholder="YYYY-MM"
              />
            </label>
            <label htmlFor="transactionAssetFilter">
              Filter by account<select id="transactionAssetFilter"></select>
            </label>
            <button id="transactionClearFilters" type="button">
              Show all transactions
            </button>
          </div>
          <p id="transactionTotals" className="helper" role="status"></p>
          <div
            id="transactionCategories"
            className="transaction-categories"
          ></div>
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Investment transaction history"
          >
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Investment account</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Note</th>
                  <th>Plan status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="transactionRows"></tbody>
            </table>
          </div>
        </section>
        <section
          hidden={step !== 3 || activity !== 2}
          className="card month-editor"
          aria-labelledby="monthTitle"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Step 04 / 05 · Optional</p>
              <h2 id="monthTitle">Plan a one-time payment or investment</h2>
            </div>
            <label>
              Choose month
              <DateInput
                id="editMonth"
                type="month"
                min="2000-01"
                max="2250-12"
                required
                placeholder="YYYY-MM"
              />
            </label>
          </div>
          <p id="monthContext" className="helper"></p>
          <p id="flowHelp" className="helper" aria-live="polite"></p>
          <form id="flowForm">
            <div className="fields flow-fields">
              <label>
                Type of payment
                <select id="flowType">
                  <option value="investment">Extra investment</option>
                  <option value="prepayment">Extra loan payment</option>
                  <option value="expense">One-time expense</option>
                </select>
              </label>
              <label id="flowTargetLabel">
                Investment account<select id="flowTarget"></select>
              </label>
              <label>
                Amount
                <input
                  id="flowAmount"
                  type="number"
                  min="0.01"
                  max="1000000000000"
                  step="any"
                  required
                />
              </label>
              <label>
                Note
                <input
                  id="flowNote"
                  maxLength={200}
                  placeholder="e.g. Bonus invested in stocks"
                />
              </label>
              <label id="flowSourceLabel" hidden>
                Pay extra amount from
                <select id="flowSource">
                  <option value="income">Salary</option>
                  <option value="investments">Investments</option>
                </select>
              </label>
              <label id="flowInflationLabel" hidden>
                How did you estimate the cost?
                <select id="flowInflation">
                  <option value="future">
                    I entered the expected future cost
                  </option>
                  <option value="today">
                    I entered today’s cost. Adjust for inflation.
                  </option>
                </select>
              </label>
            </div>
            <div className="actions">
              <button id="flowSubmit" type="submit">
                Add cash flow
              </button>
              <button id="flowCancel" type="button" hidden>
                Cancel edit
              </button>
            </div>
          </form>
          <div id="flowList" className="entries"></div>
        </section>
        <div hidden={step !== 4}>
          <section className="card goal-dashboard" aria-label="Goal projection">
            <div className="goal-dashboard-head">
              <h2>Goal outlook</h2>
              <div className="goal-prices" id="goalPriceMode" role="group" aria-label="Price basis">
                <label>
                  <input type="radio" name="goal-price" value="end" defaultChecked />
                  <span>At plan end</span>
                </label>
                <label>
                  <input type="radio" name="goal-price" value="today" />
                  <span>Today’s prices</span>
                </label>
              </div>
            </div>
            <div id="summary" aria-live="polite"></div>
            <div id="chart"></div>
            <details>
              <summary>Investment &amp; loan breakdown</summary>
              <div id="goalBreakdown"></div>
            </details>
            <details>
              <summary>Annual breakdown</summary>
              <div
                className="table-wrap"
                tabIndex={0}
                role="region"
                aria-label="Year-by-year goal summary"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Plan year</th>
                      <th>New investments</th>
                      <th>Loan payments</th>
                      <th>Expenses</th>
                      <th>Assets</th>
                      <th>Debt</th>
                      <th>Net worth</th>
                    </tr>
                  </thead>
                  <tbody id="yearRows"></tbody>
                </table>
              </div>
            </details>
          </section>
          <details className="card methods">
            <summary>How we calculate results and save your plan</summary>
            <p>
              <strong>Investment growth.</strong> Each asset grows at the
              monthly rate equivalent to the annual return you entered. Deposits
              go in at month-end and start earning returns the following month.
              Changing one month’s SIP leaves the yearly increase schedule
              unchanged.
            </p>
            <p>
              <strong>Payment order.</strong> After adding returns and deposits,
              the planner applies loan interest, monthly payments, extra loan
              payments and then one-time expenses. It assumes you can cover any
              payments marked as coming from income. Enter a monthly investment
              you can afford after those payments.
            </p>
            <p>
              <strong>Withdrawals.</strong> The planner uses the SIP account
              first, then other accounts in the order listed. Protected assets in saved plans still count toward your goal
              but stay invested. An unpaid expense appears as a shortfall and does not
              create a loan.
            </p>
            <p>
              <strong>Loans.</strong> Monthly interest is the annual rate
              divided by 12. Extra payments can shorten the loan term while
              keeping the regular payment the same. Payments stop at the amount
              owed. Any excess stays outside the plan. Unpaid loan balances
              continue to accrue interest.
            </p>
            <p>
              <strong>Annual investment return (XIRR).</strong> This rate
              accounts for when money enters and leaves your investments. It
              uses the opening value just before the first month, month-end
              deposits and withdrawals, and the closing asset value. It excludes
              debt and payments from income. It uses the{" "}
              <a
                href="https://support.microsoft.com/en-us/excel/functions/xirr-function"
                target="_blank"
                rel="noopener noreferrer"
              >
                actual number of days in each period and a 365-day year
              </a>
              . If there is no single rate, the result shows “Not available”.
            </p>
            <p>
              <strong>Gains and inflation.</strong> Investment gain equals
              closing assets plus withdrawals, minus opening assets and
              deposits. Total return compares that gain with the amount
              invested. Inflation-adjusted figures express each amount in the
              starting month’s prices.
            </p>
            <p>
              <strong>Saving your plan.</strong> Keep a private copy of the HTML
              report. Import it to restore the saved inputs and recalculate
              results. If you update your balances, move the start month to
              match them. Entries outside the selected dates stay in your
              history but do not affect the projection.
            </p>
            <p>
              These estimates assume fixed rates and exclude taxes, fees and
              penalties. Actual results can differ.
            </p>
          </details>
        </div>
        <div className="goal-actions">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => moveTo(step - 1)}
          >
            ← Back
          </button>
          {step < steps.length - 1 ? (
            <button
              className="primary"
              type="button"
              onClick={() => moveTo(step + 1)}
            >
              Next · {steps[step + 1]} →
            </button>
          ) : (
            <button
              className="primary"
              type="button"
              onClick={() =>
                ref.current
                  ?.querySelector<HTMLButtonElement>("#exportReport")
                  ?.click()
              }
            >
              Download goal report ↓
            </button>
          )}
        </div>
        <footer>
          Calculations run in your browser. No account is required.
        </footer>
      </main>
    </div>
  );
});
