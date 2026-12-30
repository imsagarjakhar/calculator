import { BillsShortcut, UpcomingBills } from "../components/UpcomingBills";
import { BillOccurrence } from "../components/BillOccurrence";
import { currencyMoney, exactMoney, preferredCurrency, usePlanCurrency } from "../runtime/currency";
import { PlannerHeader } from "../components/PlannerHeader";
import { BudgetGrowthChart } from "../components/BudgetGrowthChart";
import { periodLabel } from "../budget/periodLabel";
import { goalReport } from "../budget/goalReport";
import {
  deleteSavedBudget,
  loadSavedBudget,
  removeLegacyBudget,
  savedBudgetKey,
  startSaving,
  updateSavedBudget,
} from "../budget/deviceSave";
import { PlainResult } from "../components/PlainResult";
import { downloadReport, readPortablePlan } from "../runtime/portableReport";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  billFrequency,
  calculateBudget,
  emptyBudget,
  monthlyReserve,
  validBudget,
  upgradeBudget,
  type Budget,
} from "../budget/model";

const steps = ["Income", "Spending", "Bills", "Safety net", "Goal"];
const saveMessages = {
  off: "Off · Download to keep a copy.",
  saved:
    "Saved on this device. Reset or importing a report replaces this copy. Anyone using this browser can see it.",
  failed:
    "Your latest changes are not saved on this device. Download a report to keep them.",
  unreadable:
    "The copy on this device could not be read. Delete it, or switch saving on to replace it.",
  blocked:
    "This browser is blocking storage, so nothing can be saved. Download a report to keep your plan.",
};
function NumberField({
  label,
  value,
  onChange,
  max = 1e9,
  min = 0,
  integer = false,
  hint,
  info,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  max?: number;
  min?: number;
  integer?: boolean;
  hint?: string;
  info?: string;
}) {
  const id = useId();
  const [infoOpen, setInfoOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const field = (
    <label className="budget-field">
      <span id={`${id}-label`}>{label}</span>
      <input
        aria-labelledby={`${id}-label`}
        aria-describedby={
          [hint ? `${id}-hint` : "", info ? `${id}-info` : ""]
            .filter(Boolean)
            .join(" ") || undefined
        }
        type="number"
        inputMode={integer ? "numeric" : "decimal"}
        min={min}
        max={max}
        step={integer ? 1 : "any"}
        value={draft ?? (value === 0 ? "" : value)}
        placeholder={min > 0 ? undefined : "0"}
        onChange={(e) => {
          const raw = e.target.value;
          const n = Number(raw);
          if (
            min > 0 &&
            (raw === "" ||
              n < min ||
              n > max ||
              (integer && !Number.isInteger(n)))
          ) {
            // Keep unfinished input visible without using it as a divisor in the plan.
            setDraft(raw);
            return;
          }
          setDraft(null);
          if (Number.isFinite(n))
            onChange(Math.max(min, Math.min(max, integer ? Math.floor(n) : n)));
        }}
        onBlur={() => {
          if (draft !== null && draft !== "") {
            const n = Number(draft);
            if (Number.isFinite(n))
              onChange(
                Math.max(min, Math.min(max, integer ? Math.floor(n) : n)),
              );
          }
          // An empty field returns to the last valid value when editing ends.
          setDraft(null);
        }}
      />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </label>
  );
  if (!info) return field;
  return (
    <div className="budget-field-with-info">
      {field}
      <span
        className="budget-field-info"
        onMouseLeave={() => setInfoOpen(false)}
      >
        <button
          type="button"
          className="budget-info-button"
          aria-label="About cash set aside"
          aria-describedby={`${id}-info`}
          onMouseEnter={() => setInfoOpen(true)}
          onFocus={() => setInfoOpen(true)}
          onClick={() => setInfoOpen(true)}
          onBlur={() => setInfoOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setInfoOpen(false);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 10v7" />
            <circle cx="12" cy="7" r=".8" fill="currentColor" stroke="none" />
          </svg>
        </button>
        <span
          id={`${id}-info`}
          role="tooltip"
          className="budget-info-tooltip"
          hidden={!infoOpen}
        >
          {info}
        </span>
      </span>
    </div>
  );
}
export function BudgetPage() {
  const [plan, setPlan] = useState<Budget>(() => {
    const saved = emptyBudget();
    return { ...saved, currency: preferredCurrency() ?? saved.currency };
  });
  // Read before usePlanCurrency records a default for first-time visitors.
  const chosenCurrency = useRef(preferredCurrency());
  usePlanCurrency(plan, setPlan);
  const [keep, setKeep] = useState(false);
  const [stored, setStored] = useState(false);
  const [saveState, setSaveState] = useState<keyof typeof saveMessages>("off");
  const [notice, setNotice] = useState("");
  const [step, setStep] = useState(0);
  const navigation = useRef<HTMLElement>(null);
  const guided = typeof window !== "undefined";
  function moveTo(index: number) {
    setStep(index);
    requestAnimationFrame(() => {
      navigation.current?.scrollIntoView({ block: "start" });
      navigation.current
        ?.querySelector<HTMLButtonElement>('[aria-current="step"]')
        ?.focus({ preventScroll: true });
    });
  }
  const result = calculateBudget(plan);
  const expenseTotal = result.needs + result.wants;
  const expensesOverSalary = expenseTotal - plan.salary > 1e-7;
  const warningKind =
    result.income <= 0
      ? null
      : expensesOverSalary
        ? "expenses"
        : result.remainder < 0
          ? "plan"
          : null;
  const expenseAlert = useRef<HTMLDialogElement>(null);
  const expenseWarningShown = useRef<string | null>(null);
  useEffect(() => {
    if (!warningKind) {
      expenseWarningShown.current = null;
      expenseAlert.current?.close();
      return;
    }
    if (expenseWarningShown.current === warningKind) return;
    // Wait for a pause in typing; warn once per active kind of shortfall.
    const timer = window.setTimeout(() => {
      if (expenseAlert.current && !expenseAlert.current.open) {
        expenseWarningShown.current = warningKind;
        expenseAlert.current.showModal();
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [expenseTotal, plan.salary, result.allocated, result.income, warningKind]);
  const money = (n: number) => currencyMoney(n, plan.currency);
  const rate = result.savingsRate;
  const savingsHeading =
    rate === null
      ? "Your monthly savings rate"
      : "Planned savings: " +
        (result.savingsGap > 0 && rate >= 19.95
          ? "just under 20"
          : Number(rate.toFixed(1))) +
        "% of income";
  const savingsMessage =
    rate === null
      ? "Enter your income to compare your plan with 20%."
      : result.remainder < 0
        ? (result.savingsGap > 0 ? "Below the 20% guideline. " : "") +
          "Your plan exceeds your income by " +
          money(-result.remainder) +
          ". Resolve the shortfall before relying on this rate."
        : result.savingsGap > 0
          ? "Below the 20% guideline. You’d need " +
            money(Math.ceil(result.savingsGap - 1e-7)) +
            " more per month to reach it."
          : "Your plan meets the 20% savings guideline.";
  const monthsLeft = result.emergencyTime;
  const duration = periodLabel(monthsLeft ?? 0);
  const arrival = result.goalReachedMonth;
  const today = new Date();
  const estimatedDate =
    arrival === 0
      ? "Already funded"
      : arrival === null
        ? "No date within 50 years"
        : new Date(
            today.getFullYear(),
            today.getMonth() + arrival,
            1,
          ).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const difference = (arrival ?? 0) - plan.goalMonths;
  const late = arrival === null || difference > 0;
  const timing =
    arrival === 0
      ? "Your existing savings cover this goal."
      : arrival === null
        ? result.monthlyInvestment === 0 &&
          (plan.goalSaved === 0 || plan.annualReturn <= 0)
          ? "Add monthly savings or increase the amount already saved to reach this goal."
          : "The projected balance stays below your goal for 50 years. Try increasing the monthly investment."
        : periodLabel(arrival) +
          " from now · " +
          (difference === 0
            ? "On your deadline"
            : periodLabel(Math.abs(difference)) +
              (difference > 0
                ? " later than planned"
                : " earlier than planned"));
  const timeline = !result.emergencyCosts.some((c) => c.selected)
    ? "Choose at least one cost to set a target."
    : result.emergencyTarget === 0
      ? "Enter amounts for the selected costs in sections 2 or 3."
      : monthsLeft === 0
        ? "Your current savings cover this target."
        : monthsLeft === null
          ? "Enter a monthly emergency saving to see how long it will take."
          : "Time to target at " +
            money(plan.emergencyMonthly) +
            " per month: " +
            duration +
            (monthsLeft >= 12 ? " (" + monthsLeft + " monthly deposits)" : "") +
            ".";
  const percent = (n: number) =>
    result.income > 0 ? Math.round((n / result.income) * 100) : 0;
  function update<K extends keyof Budget>(key: K, value: Budget[K]) {
    setPlan((p) => ({ ...p, [key]: value }));
  }
  function updateExpectedReturn(value: number) {
    setPlan((p) => ({ ...p, annualReturn: value, goalAnnualReturn: value }));
  }
  function updateInvestment(value: number) {
    setPlan((p) => ({ ...p, investment: value, investmentMode: "custom" }));
  }
  function openCopy(copy: Budget) {
    // A currency already chosen for the site wins, as on every planner.
    // Amounts are never converted.
    setPlan({ ...copy, currency: chosenCurrency.current ?? copy.currency });
    setKeep(true);
    setStored(true);
  }
  // Restore after the first render. Nothing is written until saving is on.
  useEffect(() => {
    removeLegacyBudget();
    const copy = loadSavedBudget();
    if (copy.status === "ok") openCopy(copy.plan);
    else if (copy.status !== "none") {
      setSaveState(copy.status);
      setStored(copy.status === "unreadable");
    }
    const changed = (event: StorageEvent) => {
      if (event.key !== savedBudgetKey && event.key !== null) return;
      if (event.newValue !== null) return setStored(true);
      setKeep(false);
      setStored(false);
      setSaveState("off");
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  useEffect(() => {
    if (!keep) return;
    const outcome = updateSavedBudget(plan);
    if (outcome !== "deleted") return setSaveState(outcome);
    setKeep(false);
    setStored(false);
    setSaveState("off");
  }, [plan, keep]);
  function deleteCopy() {
    setKeep(false);
    if (deleteSavedBudget()) {
      setStored(false);
      setSaveState("off");
      setNotice("The saved budget was deleted from this device.");
    } else {
      setSaveState("blocked");
      setNotice("The saved budget could not be deleted.");
    }
  }
  function chooseSaving(on: boolean) {
    if (!on) return deleteCopy();
    const copy = loadSavedBudget();
    // Never overwrite a copy (from another tab) with an empty budget.
    if (copy.status === "ok" && !result.income && !result.allocated) {
      chosenCurrency.current = preferredCurrency();
      openCopy(copy.plan);
      setNotice("Your saved budget is open.");
    } else if (startSaving(plan)) {
      setKeep(true);
      setStored(true);
      setNotice("");
    } else setSaveState("blocked");
  }
  function resetPlan() {
    if (
      window.confirm(
        "Clear your budget and start again with all amounts at zero?" +
          (keep ? " This also replaces the copy saved on this device." : ""),
      )
    ) {
      setPlan(emptyBudget(plan.currency));
      setStep(0);
      setNotice("");
    }
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      const value = await readPortablePlan(file, "budget");
      if (!validBudget(value))
        throw Error("Choose a valid salary budget HTML report.");
      setPlan(upgradeBudget(value));
      setNotice("Your salary budget was restored.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not read this plan.");
    }
  }
  function report() {
    const money = (n: number) => exactMoney(n, plan.currency);
    downloadReport(
      "Monthly salary & budget report",
      "money-planner-monthly-budget.html",
      "budget",
      plan,
      [
        {
          title: "Monthly overview",
          headers: ["Setting", `Amount (${plan.currency})`],
          rows: [
            ["Take-home salary", money(plan.salary)],
            ["Other income", money(plan.otherIncome)],
            ["Monthly savings and investments", money(result.future)],
            ["20% of monthly income", money(result.savingsTarget)],
            [savingsHeading, savingsMessage],
            ["Allocated", money(result.allocated)],
            ["Unassigned / shortfall", money(result.remainder)],
            ["Available after expenses and reserves", money(result.available)],
            ["Monthly investment", money(result.monthlyInvestment)],
            ["Cash buffer", money(plan.buffer)],
            ["Emergency saving per month", money(plan.emergencyMonthly)],
            [
              "Emergency coverage",
              result.emergencyCosts
                .filter((c) => c.selected)
                .map((c) => c.name)
                .join(", ") || "None",
            ],
            [
              "Emergency fund target (" + plan.emergencyMonths + " months)",
              money(result.emergencyTarget),
            ],
            ["Emergency savings today", money(plan.emergencySaved)],
            ["Still to save", money(result.emergencyGap)],
            ["Emergency fund timeline", timeline],
            [
              "Required monthly investment for goal (constant contributions)",
              money(result.goal),
            ],
            ...(plan.goalAmount > 0
              ? [
                  [
                    "Goal",
                    (plan.goalName.trim() || "My goal") +
                      " · " +
                      money(plan.goalAmount),
                  ],
                  ["Estimated goal date", estimatedDate + " · " + timing],
                ]
              : []),
            ["Projected goal balance", money(result.goalEnd.corpus)],
            ["Assumed annual inflation", result.annualInflation + "%"],
            ["Goal balance in today’s money", money(result.goalEnd.realValue)],
            ["Goal shortfall at deadline", money(result.goalGap)],
            ["Annual contribution step-up", `${plan.goalStepUp ?? 0}%`],
            ["Goal timeline", periodLabel(plan.goalMonths)],
            ["Expected annual return", `${plan.annualReturn}%`],
          ],
        },
        {
          title: "Expenses",
          headers: ["Category", "Planned"],
          rows: plan.expenses.map((e) => [e.name, money(e.planned)]),
        },
        {
          title: "Upcoming bills",
          headers: [
            "Bill",
            "Amount per payment",
            "Reserved",
            "Next Payment after (Months)",
            "Payment frequency",
          ],
          rows: plan.bills.map((b) => [
            b.name,
            money(b.amount),
            money(b.reserved),
            b.months,
            billFrequency(b),
          ]),
        },
      ],
      "Existing goal savings and monthly investments grow over the goal timeline. Annual increases start in month 13 and need extra future income. Only the balance in today’s money adjusts for inflation. Taxes and fees are excluded. Returns are assumptions, not guarantees. Amounts are in the selected currency without conversion.",
      goalReport(plan, result, money, today, estimatedDate, timing),
    ).catch((error) => setNotice(error.message));
  }
  function patchExpense(id: string, value: number) {
    setPlan((p) => ({
      ...p,
      expenses: p.expenses.map((e) =>
        e.id === id ? { ...e, planned: value } : e,
      ),
    }));
  }
  const buckets = [
    { label: "Essential living", value: result.needs, color: "#67d8c0" },
    { label: "Enjoyment & extras", value: result.wants, color: "#b3a5f5" },
    { label: "Upcoming bills", value: result.bills, color: "#ecc58a" },
    {
      label: "Monthly investment",
      value: result.monthlyInvestment,
      color: "#7cbbef",
    },
    {
      label: "Emergency saving",
      value: plan.emergencyMonthly,
      color: "#738474",
    },
    { label: "Cash buffer", value: plan.buffer, color: "#8296a9" },
    {
      label: "Unassigned",
      value: Math.max(0, result.remainder),
      color: "#28404d",
    },
  ];
  const summary =
    result.income <= 0
      ? "Enter your take-home salary to see your result."
      : result.remainder < 0
        ? `Your plan uses ${money(-result.remainder)} more each month than your ${money(result.income)} income.`
        : expenseTotal + result.bills === 0
          ? `No spending is entered yet. Of ${money(result.income)} a month, ${money(result.future)} is counted as saving and investing.`
          : `From ${money(result.income)} a month, ${money(expenseTotal + result.bills)} goes to living costs and bills and ${money(result.future)} to saving and investing` +
          (plan.buffer > 0
            ? `, ${money(plan.buffer)} is set aside as cash`
            : "") +
          (result.remainder > 0
            ? `, and ${money(result.remainder)} is not yet assigned.`
            : ", leaving nothing unassigned.");
  // The step index to open, or the finished plan's report.
  const [nextStep, nextLabel]: [number | "report", string] =
    result.remainder < 0
      ? [1, "review your spending"]
      : expenseTotal + result.bills === 0
        ? [1, "add your spending"]
        : plan.emergencyMonthly === 0 &&
            (result.emergencyGap > 0 || plan.emergencySaved === 0)
          ? [3, "plan your safety net"]
          : plan.goalAmount <= 0
            ? [4, "test a savings goal"]
            : ["report", "download your plan"];
  const chartTotal = Math.max(result.income, result.allocated, 1);
  let offset = 0;
  const gradient =
    result.income === 0 && result.allocated === 0
      ? "#e1e9df 0% 100%"
      : buckets
          .map((b) => {
            const start = offset;
            offset += (b.value / chartTotal) * 100;
            return `${b.color} ${start}% ${offset}%`;
          })
          .join(",");
  return (
    <main
      className={"planner-page budget-app" + (guided ? " budget-guided" : "")}
    >
      <PlannerHeader
        kind="budget"
        controls={{
          currency: plan.currency,
          onImport: (file) => {
            void importFile(file);
          },
          onReport: report,
          onReset: resetPlan,
        }}
      />
      {notice && (
        <p className="budget-save" role="status">
          {notice}
        </p>
      )}
      <div className="budget-device-save">
        <label>
          <input
            type="checkbox"
            checked={keep}
            onChange={(event) => chooseSaving(event.target.checked)}
          />
          Save on this device
        </label>
        {stored && (
          <button type="button" onClick={deleteCopy}>
            Delete saved budget
          </button>
        )}
        <p className="budget-save" role="status">
          {saveMessages[saveState]}
        </p>
      </div>
      <PlainResult sentence={summary}>
        {result.income > 0 && (
          <button
            type="button"
            onClick={() => (nextStep === "report" ? report() : moveTo(nextStep))}
          >
            Next step: {nextLabel} →
          </button>
        )}
      </PlainResult>
      {guided && (
        <nav
          className="budget-steps"
          ref={navigation}
          aria-label="Salary planning steps"
        >
          {steps.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-current={index === step ? "step" : undefined}
              onClick={() => moveTo(index)}
            >
              <span aria-hidden="true">{index + 1}</span>
              {label}
            </button>
          ))}
        </nav>
      )}
      <div className="budget-workspace">
        <div className="budget-editor">
          <section
            className="budget-panel"
            hidden={guided && step !== 0}
            aria-labelledby="budget-income-title"
          >
            <div className="budget-panel-heading">
              <div>
                <h2 id="budget-income-title">Monthly income</h2>
              </div>
              <span className="budget-step" aria-hidden="true">
                01
              </span>
            </div>
            <p className="budget-help">
              Use reliable after-tax income.
            </p>
            <div className="budget-fields">
              <NumberField
                label={`Take-home salary (${plan.currency})`}
                value={plan.salary}
                onChange={(n) => update("salary", n)}
              />
              <NumberField
                label={`Other monthly income (${plan.currency})`}
                value={plan.otherIncome}
                onChange={(n) => update("otherIncome", n)}
              />
              <NumberField
                label="Cash buffer (optional)"
                value={plan.buffer}
                onChange={(n) => update("buffer", n)}
                hint="Skip if included in Miscellaneous."
                info="This reduces what you can invest this month. It does not build your emergency fund."
              />
            </div>
          </section>
          <section
            className="budget-panel"
            hidden={guided && step !== 1}
            aria-labelledby="budget-expenses-title"
          >
            <div className="budget-panel-heading">
              <div>
                <h2 id="budget-expenses-title">Monthly spending</h2>
              </div>
              <span className="budget-step" aria-hidden="true">
                02
              </span>
            </div>
            <BillsShortcut total={money(result.bills)} open={() => moveTo(2)} />
            {(["needs", "wants"] as const).map((group) => (
              <div className="budget-expense-group" key={group}>
                <div className="budget-group-title">
                  <h3>
                    {group === "needs"
                      ? "The essentials"
                      : "Life & the little extras"}
                  </h3>
                  <span>
                    {money(group === "needs" ? result.needs : result.wants)} /
                    mo
                  </span>
                </div>
                {plan.expenses
                  .filter((e) => e.group === group)
                  .map((e) => (
                    <div className="budget-expense-row" key={e.id}>
                      <span
                        className={`budget-category-dot ${group}`}
                        aria-hidden="true"
                      />
                      <NumberField
                        label={e.name}
                        value={e.planned}
                        onChange={(n) => patchExpense(e.id, n)}
                      />
                    </div>
                  ))}
              </div>
            ))}
            <div
              className={`budget-expense-total${expensesOverSalary ? " is-over" : ""}`}
              aria-live="polite"
            >
              <div>
                <span>Total monthly expenses</span>
                <strong data-testid="budget-expense-total">
                  {money(expenseTotal)}
                </strong>
              </div>
              <div>
                <span>Take-home salary</span>
                <span>{money(plan.salary)}</span>
              </div>
              <p>
                {expensesOverSalary
                  ? `Expenses exceed your salary by ${money(expenseTotal - plan.salary)}.`
                  : `${money(Math.max(0, plan.salary - expenseTotal))} of your salary remains after these expenses.`}
              </p>
              <small>
                Excludes upcoming bills, savings and cash set aside.
              </small>
            </div>
          </section>
          <section
            className="budget-panel"
            hidden={guided && step !== 2}
            aria-labelledby="budget-bills-title"
          >
            <div className="budget-panel-heading">
              <div>
                <h2 id="budget-bills-title">Upcoming bills</h2>
              </div>
              <span className="budget-step" aria-hidden="true">
                03
              </span>
            </div>
            <p className="budget-help">
              Enter each bill once.
            </p>
            <UpcomingBills
              bills={plan.bills}
              change={(bills) => update("bills", bills)}
              total={result.bills}
              money={money}
            >
              {(bill, index, save) => {
                const patch = (
                  key: "name" | "amount" | "reserved" | "months",
                  value: string | number,
                ) => save({ ...bill, [key]: value });
                return (
                  <fieldset className="budget-bill" key={bill.id}>
                    <legend>Upcoming bill {index + 1}</legend>
                    <label className="budget-field">
                      <span>Bill name</span>
                      <input
                        value={bill.name}
                        maxLength={80}
                        onChange={(e) => patch("name", e.target.value)}
                      />
                    </label>
                    <div className="budget-fields budget-occurrence">
                      <BillOccurrence bill={bill} onChange={save} />
                    </div>
                    <div className="budget-fields">
                      <NumberField
                        label="Bill amount"
                        value={bill.amount}
                        onChange={(n) => patch("amount", n)}
                      />
                      <NumberField
                        label="Already reserved"
                        value={bill.reserved}
                        onChange={(n) => patch("reserved", n)}
                      />
                      <NumberField
                        label="Next Payment after (Months)"
                        value={bill.months}
                        onChange={(n) => patch("months", n)}
                        min={1}
                        max={120}
                        integer
                      />
                      <div className="budget-bill-total">
                        <small>SET ASIDE EACH MONTH</small>
                        <strong>
                          {money(
                            monthlyReserve(
                              bill.amount,
                              bill.reserved,
                              bill.months,
                            ),
                          )}
                        </strong>
                      </div>
                    </div>
                    <p className="budget-help">
                      {bill.intervalMonths
                        ? `After the next payment: ${money(bill.amount / bill.intervalMonths)} per month.`
                        : "One-time bill: savings cover the next payment only."}{" "}
                      Reserved money applies once.
                    </p>
                  </fieldset>
                );
              }}
            </UpcomingBills>
          </section>
          <section
            className="budget-panel"
            hidden={guided && step !== 3}
            aria-labelledby="budget-future-title"
          >
            <div className="budget-panel-heading">
              <div>
                <h2 id="budget-future-title">
                  Safety net
                </h2>
              </div>
              <span className="budget-step" aria-hidden="true">
                04
              </span>
            </div>
            <div className="budget-subsection">
              <h3>Emergency fund</h3>
              <p className="budget-help">
                Choose costs to cover if income stops. These won’t be deducted twice.
              </p>
              <fieldset className="budget-coverage">
                <legend>Costs to cover each month</legend>
                <div>
                  {result.emergencyCosts.map((cost) => (
                    <label key={cost.key}>
                      <input
                        type="checkbox"
                        checked={cost.selected}
                        aria-label={"Cover " + cost.name}
                        onChange={(event) => {
                          const emergencyCover = event.currentTarget.checked;
                          setPlan((p) => ({
                            ...p,
                            expenses: p.expenses.map((e) =>
                              "expense-" + e.id === cost.key
                                ? { ...e, emergencyCover }
                                : e,
                            ),
                            bills: p.bills.map((b) =>
                              "bill-" + b.id === cost.key
                                ? { ...b, emergencyCover }
                                : b,
                            ),
                          }));
                        }}
                      />
                      <span>{cost.name}</span>
                      <b>{money(cost.amount)}</b>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="budget-fields">
                <NumberField
                  label="Emergency savings today"
                  hint="Your current balance, not a monthly expense."
                  value={plan.emergencySaved}
                  onChange={(n) => update("emergencySaved", n)}
                />
                <NumberField
                  label="Months of essentials to cover"
                  min={1}
                  max={120}
                  integer
                  value={plan.emergencyMonths}
                  onChange={(n) => update("emergencyMonths", n)}
                />
                <NumberField
                  label="Monthly emergency saving"
                  hint="Assumes equal monthly deposits and no interest. The last deposit can be smaller."
                  value={plan.emergencyMonthly}
                  onChange={(n) => update("emergencyMonthly", n)}
                />
                <div className="budget-bill-total" aria-live="polite">
                  <small>EMERGENCY FUND TARGET</small>
                  <strong data-testid="emergency-fund-target">
                    {money(result.emergencyTarget)}
                  </strong>
                  <p className="budget-help">
                    {money(result.emergencyBase)} per month ×{" "}
                    {plan.emergencyMonths}{" "}
                    {plan.emergencyMonths === 1 ? "month" : "months"} of
                    coverage.
                  </p>
                  {result.emergencyGap > 0 && (
                    <p className="budget-help" data-testid="emergency-fund-gap">
                      {money(result.emergencyGap)} still to save after your
                      current savings.
                    </p>
                  )}
                  <p
                    className="budget-timeline"
                    data-testid="emergency-fund-time"
                  >
                    {timeline}
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section
            className="budget-panel budget-goal-planner"
            hidden={guided && step !== 4}
            aria-labelledby="budget-growth-title"
            id="budget-growth"
          >
            <div
              className={`budget-investable${result.available < 0 ? " is-short" : ""}`}
            >
              <div>
                <h2 id="budget-growth-title">
                  {result.available < 0
                    ? "Monthly shortfall"
                    : "Investment budget"}
                </h2>
                <p>
                  {result.available < 0
                    ? "Monthly gap before investing"
                    : "Available to invest each month"}
                </p>
                <strong data-testid="available-to-invest">
                  {money(Math.abs(result.available))}
                </strong>
              </div>
              <details>
                <summary>See how this is calculated</summary>
                <dl>
                  <div>
                    <dt>Monthly income</dt>
                    <dd>{money(result.income)}</dd>
                  </div>
                  <div>
                    <dt>Living expenses</dt>
                    <dd>− {money(expenseTotal)}</dd>
                  </div>
                  <div>
                    <dt>Bill reserves</dt>
                    <dd>− {money(result.bills)}</dd>
                  </div>
                  <div>
                    <dt>Emergency saving</dt>
                    <dd>− {money(plan.emergencyMonthly)}</dd>
                  </div>
                  <div>
                    <dt>Cash set aside</dt>
                    <dd>− {money(plan.buffer)}</dd>
                  </div>
                </dl>
              </details>
            </div>
            <div className="budget-investment-controls">
              {result.remainder < 0 && (
                <p className="budget-warning">
                  Your budget is short by {money(-result.remainder)} per month.
                  The graph assumes the contributions are made; adjust income,
                  expenses or the investment amount before relying on it.
                </p>
              )}
              <label className="budget-use-remaining">
                <input
                  type="checkbox"
                  checked={plan.investmentMode !== "custom"}
                  onChange={(e) =>
                    update(
                      "investmentMode",
                      e.target.checked ? "available" : "custom",
                    )
                  }
                />
                Invest the full available amount
              </label>
              <div className="budget-fields">
                {plan.investmentMode === "custom" ? (
                  <NumberField
                    label="Monthly investment"
                    value={Number(plan.investment.toFixed(2))}
                    onChange={updateInvestment}
                  />
                ) : (
                  <div className="budget-auto-investment">
                    <span>Monthly investment</span>
                    <strong data-testid="automatic-monthly-investment">
                      {money(result.monthlyInvestment)}
                    </strong>
                    <small>Updates with your income and expenses.</small>
                  </div>
                )}
                <NumberField
                  label="Expected annual return (%)"
                  min={-99}
                  max={100}
                  value={plan.annualReturn}
                  onChange={updateExpectedReturn}
                  hint="Assumed return, not guaranteed."
                />
              </div>
            </div>
            <div className="budget-goal-inputs">
              <h3>Savings goal</h3>
              <p className="budget-help">
                Uses the same investment, with no extra deduction.
              </p>
              <label className="budget-field">
                <span>Goal name</span>
                <input
                  value={plan.goalName}
                  maxLength={80}
                  onChange={(e) => update("goalName", e.target.value)}
                />
              </label>
              <div className="budget-fields">
                <NumberField
                  label="Goal amount"
                  value={plan.goalAmount}
                  onChange={(n) => update("goalAmount", n)}
                />
                <NumberField
                  label="Already saved for goal"
                  value={plan.goalSaved}
                  onChange={(n) => update("goalSaved", n)}
                />
                <NumberField
                  label="Years to reach goal"
                  max={50}
                  integer
                  value={Math.floor(plan.goalMonths / 12)}
                  onChange={(n) =>
                    update(
                      "goalMonths",
                      Math.max(
                        1,
                        Math.min(600, n * 12 + (plan.goalMonths % 12)),
                      ),
                    )
                  }
                />
                <NumberField
                  label="Additional months"
                  max={Math.floor(plan.goalMonths / 12) === 50 ? 0 : 11}
                  integer
                  value={plan.goalMonths % 12}
                  onChange={(n) =>
                    update(
                      "goalMonths",
                      Math.max(1, Math.floor(plan.goalMonths / 12) * 12 + n),
                    )
                  }
                  hint="0–11 extra months. Total must be at least 1 month."
                />
              </div>
            </div>
            {plan.goalAmount > 0 && (
              <section
                className={late ? "budget-arrival is-late" : "budget-arrival"}
                aria-label="Estimated goal date"
                data-testid="goal-arrival"
              >
                <div aria-live="polite" aria-atomic="true">
                  <small>ESTIMATED GOAL DATE</small>
                  <h3>{estimatedDate}</h3>
                  <p>
                    {late && (
                      <strong>
                        {arrival === null
                          ? "Review your savings plan. "
                          : "You need more time. "}
                      </strong>
                    )}
                    {timing}
                  </p>
                </div>
                <div>
                  <strong>
                    {plan.goalName.trim() || "My goal"} ·{" "}
                    {money(plan.goalAmount)}
                  </strong>
                  <p>
                    {money(plan.goalSaved)} saved +{" "}
                    {money(result.monthlyInvestment)}/month at{" "}
                    {plan.annualReturn}% annual return
                    {plan.goalStepUp
                      ? " with a " +
                        plan.goalStepUp +
                        "% annual increase in deposits"
                      : ""}
                    .
                  </p>
                  {result.remainder < 0 && arrival !== 0 && (
                    <p>
                      Your plan is short by {money(-result.remainder)} per
                      month. Check whether you can afford this contribution.
                    </p>
                  )}
                </div>
              </section>
            )}
            <div className="budget-growth-results" aria-live="polite">
              <div>
                <span>Projected balance</span>
                <strong data-testid="goal-projected-balance">
                  {money(result.goalEnd.corpus)}
                </strong>
                <small>
                  After {periodLabel(plan.goalMonths)} at {plan.annualReturn}%
                </small>
              </div>
              <div>
                <span>Your money contributed</span>
                <strong>{money(result.goalEnd.invested)}</strong>
                <small>Includes {money(plan.goalSaved)} already saved</small>
              </div>
              <div>
                <span>
                  Projected {result.goalEnd.gain < 0 ? "loss" : "growth"}
                </span>
                <strong>{money(result.goalEnd.gain)}</strong>
                <small>Separate from your contributions</small>
              </div>
            </div>
            <div className="budget-purchasing-power">
              <div>
                <span>Balance in today’s money</span>
                <strong data-testid="goal-real-value">
                  {money(result.goalEnd.realValue)}
                </strong>
                <small>
                  What your projected balance could buy at today’s prices.
                </small>
              </div>
              <NumberField
                label="Annual inflation (%)"
                value={result.annualInflation}
                max={20}
                onChange={(n) => update("annualInflation", n)}
              />
            </div>
            <BudgetGrowthChart
              rows={result.chartRows}
              deadline={plan.goalMonths}
              arrival={arrival}
              flatRows={result.flatGoalProjection}
              goal={plan.goalAmount}
              currency={plan.currency}
              money={money}
              stepUp={plan.goalStepUp ?? 0}
            />
            {plan.goalAmount > 0 ? (
              <div
                className={`budget-goal-verdict${result.goalGap > 1e-7 ? " is-behind" : ""}`}
                role="status"
                data-testid="goal-verdict"
              >
                <h3>
                  {result.goalGap > 1e-7
                    ? "Your goal needs a little more."
                    : "You’re on track for your goal."}
                </h3>
                <p>
                  {result.goalGap > 1e-7
                    ? `After ${periodLabel(plan.goalMonths)}, the projected balance is ${money(result.goalGap)} below your ${money(plan.goalAmount)} target.`
                    : `After ${periodLabel(plan.goalMonths)}, your projected balance covers the ${money(plan.goalAmount)} target.`}
                </p>
                {result.goalExtraMonthly > 1e-7 && result.goalGap > 1e-7 && (
                  <div className="budget-goal-alternatives">
                    <p>
                      <strong>
                        Add {money(result.goalExtraMonthly)} more each month
                      </strong>
                      <br />
                      Total: {money(result.goal)}/month, with no step-up. Allow
                      room for the extra in your budget.
                    </p>
                    {result.goalStepUpNeeded !== null &&
                    result.goalStepUpNeeded > 0 ? (
                      <p>
                        <strong>
                          Or increase contributions by{" "}
                          {Math.ceil(result.goalStepUpNeeded * 10) / 10}% each
                          year
                        </strong>
                        <br />
                        Start at {money(result.monthlyInvestment)}/month.
                        Increase every 12 months; future income must cover it.
                        <br />
                        <button
                          type="button"
                          className="budget-text-button"
                          onClick={() =>
                            update(
                              "goalStepUp",
                              Math.ceil((result.goalStepUpNeeded ?? 0) * 10) /
                                10,
                            )
                          }
                        >
                          Preview this annual step-up
                        </button>
                      </p>
                    ) : (
                      <p>
                        A yearly step-up alone won’t close this gap within the
                        selected timeline (up to 100% a year). Try a larger
                        starting amount, a lower goal, or more time.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="budget-help">
                Add a goal amount to check progress and any gap.
              </p>
            )}
            <details className="budget-stepup-settings">
              <summary>Try an annual step-up</summary>
              <p className="budget-help">
                Increase the monthly contribution once a year, starting in month
                13. Future increases aren’t deducted from today’s salary.
              </p>
              <NumberField
                label="Annual contribution step-up (%)"
                value={plan.goalStepUp ?? 0}
                max={100}
                onChange={(n) => update("goalStepUp", n)}
              />
              <p className="budget-help">
                Monthly investment in the final year:{" "}
                {money(result.goalEnd.contribution)}. Check that future income
                can cover it.
              </p>
            </details>
            <details className="budget-growth-method">
              <summary>How this projection works</summary>
              <p>
                Existing goal savings grow from today. New investments arrive at
                month end. The effective annual return is converted to a monthly
                rate. A 0% return gives a cash-saving plan. Negative returns are
                supported. Taxes and fees are excluded. Returns vary and losses
                are possible.
              </p>
              <p>
                The line in today’s money divides each month’s balance by (1 +
                annual inflation / 100) raised to the power of months / 12. The
                goal amount stays fixed, so inflation changes purchasing power
                without moving the estimated goal date.
              </p>
            </details>
          </section>
          {guided && (
            <div className="budget-step-actions">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => moveTo(step - 1)}
              >
                ← Back
              </button>
              {step < steps.length - 1 ? (
                <button
                  type="button"
                  className="budget-next"
                  onClick={() => moveTo(step + 1)}
                >
                  Next · {steps[step + 1]} →
                </button>
              ) : (
                <button
                  type="button"
                  className="budget-next"
                  onClick={report}
                >
                  Review &amp; download ↓
                </button>
              )}
            </div>
          )}
        </div>
        <aside
          id="budget-snapshot"
          className="budget-sidebar"
          aria-label="Live monthly budget summary"
        >
          <section className="budget-summary">
            <h2>
              {guided ? "Monthly breakdown" : "Every bit, accounted for."}
            </h2>
            {guided && (
              <div className="budget-salary-bar">
                <strong>{money(result.income)}</strong>
                <div
                  style={{
                    background: "linear-gradient(to right, " + gradient + ")",
                  }}
                />
              </div>
            )}
            <div
              className="budget-donut"
              role="img"
              aria-label="Monthly allocations. Details listed below."
              style={
                {
                  "--budget-ring": `conic-gradient(${gradient})`,
                } as CSSProperties
              }
            >
              <div>
                <span>TAKE-HOME</span>
                <strong>{money(result.income)}</strong>
                <small>per month</small>
              </div>
            </div>
            <dl className="budget-breakdown">
              {buckets
                .filter((b) => b.value > 0 || b.label !== "Unassigned")
                .map((b) => (
                  <div key={b.label}>
                    <dt>
                      <i style={{ background: b.color }} />
                      {b.label}
                    </dt>
                    <dd>
                      {money(b.value)}
                      <small>{percent(b.value)}%</small>
                    </dd>
                  </div>
                ))}
            </dl>
            <div
              className={`budget-balance ${result.remainder < 0 ? "is-short" : ""}`}
              role="status"
            >
              <span>
                {result.income <= 0
                  ? "START WITH YOUR INCOME"
                  : result.remainder < 0
                    ? "MONTHLY SHORTFALL"
                    : result.remainder === 0
                      ? "A FULLY ASSIGNED PLAN"
                      : "STILL YOURS TO ASSIGN"}
              </span>
              <strong data-testid="budget-remainder">
                {money(Math.abs(result.remainder))}
              </strong>
              <p>
                {result.income <= 0
                  ? "Enter your income to begin. New plans start at zero."
                  : result.remainder < 0
                    ? "Reduce optional spending or allocations to close the gap."
                    : result.remainder > 0
                      ? "Put this toward savings, a goal or breathing room."
                      : "Your income is fully allocated, including cash set aside."}
              </p>
            </div>
          </section>
          <section hidden={guided && step !== 3} className="budget-cushion">
            <h3>A cushion for the unexpected.</h3>
            <div className="budget-cushion-value">
              <strong>{money(plan.emergencySaved)}</strong>
              <span>of {money(result.emergencyTarget)}</span>
            </div>
            <progress
              aria-label="Emergency fund progress"
              value={Math.min(plan.emergencySaved, result.emergencyTarget)}
              max={Math.max(1, result.emergencyTarget)}
            />
            <p>
              {result.emergencyGap > 0 &&
                money(result.emergencyGap) + " to go. "}
              {timeline}
            </p>
          </section>
          {guided && (
            <div className="budget-rate-note" aria-live="polite">
              {savingsHeading}
              <br />
              {savingsMessage}
            </div>
          )}
          <details className="budget-guideline">
            <summary>A starting point, not a rule.</summary>
            <p>
              The 50 / 30 / 20 template splits take-home income into needs,
              wants, and saving or extra debt repayment. Your rent, family
              commitments and goals may need a different balance.
            </p>
            <dl>
              <div>
                <dt>50% needs</dt>
                <dd>{money(result.income * 0.5)}</dd>
              </div>
              <div>
                <dt>30% wants</dt>
                <dd>{money(result.income * 0.3)}</dd>
              </div>
              <div>
                <dt>20% saving</dt>
                <dd>{money(result.savingsTarget)}</dd>
              </div>
            </dl>
            <p>
              Comparison only. It does not change your allocations
              automatically. Bill reserves and your buffer remain separate in
              this planner.
            </p>
          </details>
        </aside>
      </div>
      <div
        className={`budget-mobile-balance ${result.remainder < 0 ? "is-short" : ""}`}
      >
        <div>
          <span>
            {result.remainder < 0
              ? "Monthly shortfall"
              : guided
                ? "Monthly investment"
                : "Left to assign"}
          </span>
          <strong>
            {money(
              guided && result.remainder >= 0
                ? result.monthlyInvestment
                : Math.abs(result.remainder),
            )}
          </strong>
        </div>
        <a href="#budget-snapshot">View breakdown ↑</a>
      </div>
      <dialog
        ref={expenseAlert}
        className="budget-expense-alert"
        aria-labelledby="expenseAlertTitle"
        aria-describedby="expenseAlertDescription"
      >
        <svg
          viewBox="0 0 32 32"
          width="36"
          height="36"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <circle cx="16" cy="16" r="13" />
          <path d="M16 8v10" />
          <circle cx="16" cy="23" r="1" fill="currentColor" stroke="none" />
        </svg>
        <h2 id="expenseAlertTitle">
          {warningKind === "expenses"
            ? "Expenses exceed your salary"
            : "Your monthly plan has a shortfall"}
        </h2>
        <p id="expenseAlertDescription">
          {warningKind === "expenses" ? (
            <>
              Your monthly expenses total <strong>{money(expenseTotal)}</strong>
              , which is{" "}
              <strong>{money(Math.max(0, expenseTotal - plan.salary))}</strong>{" "}
              more than your take-home salary of{" "}
              <strong>{money(plan.salary)}</strong>.
            </>
          ) : (
            <>
              You’ve allocated <strong>{money(result.allocated)}</strong> per
              month from an income of <strong>{money(result.income)}</strong>{" "}
              (salary plus other income). That leaves a monthly shortfall of{" "}
              <strong>{money(Math.max(0, -result.remainder))}</strong>.
            </>
          )}
        </p>
        {warningKind === "expenses" ? (
          <p>
            Review your expenses or update your take-home salary. This
            comparison uses salary only; other income is separate.
          </p>
        ) : (
          <>
            <p>
              Your plan includes {money(expenseTotal)} in expenses,{" "}
              {money(result.bills)} for bills, {money(result.future)} for
              savings and investments, and {money(plan.buffer)} in cash set
              aside.
            </p>
            {plan.bills
              .filter((bill) => bill.amount > bill.reserved)
              .map((bill) => (
                <p key={bill.id}>
                  <strong>{bill.name || "Unnamed bill"}</strong>:{" "}
                  {money(Math.max(0, bill.amount - bill.reserved))} still needed
                  ÷ {bill.months} {bill.months === 1 ? "month" : "months"} ={" "}
                  <strong>
                    {money(
                      monthlyReserve(bill.amount, bill.reserved, bill.months),
                    )}{" "}
                    per month
                  </strong>
                  .
                </p>
              ))}
            <p>
              Check the bill amount, money already reserved and “Next Payment
              after (Months)”. A sooner payment needs a larger monthly reserve.
              Use the actual due time; if it’s correct, reduce other planned
              amounts or update your income to cover the gap.
            </p>
          </>
        )}
        <button
          type="button"
          className="primary"
          autoFocus
          onClick={() => expenseAlert.current?.close()}
        >
          {warningKind === "expenses" ? "Review expenses" : "Review my plan"}
        </button>
      </dialog>
    </main>
  );
}
