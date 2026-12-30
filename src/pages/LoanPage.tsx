import { PlainResult } from "../components/PlainResult";
import { LoanRecommendation } from "../components/LoanRecommendation";
import { DateInput } from "../components/DateInput";
import {
  originalLoanSchedule,
  resolveLoanPlan as resolveLoanInputs,
} from "../loans/origination";
import {
  currencyMoney,
  exactMoney,
  preferredCurrency,
  usePlanCurrency,
} from "../runtime/currency";
import { PlannerHeader } from "../components/PlannerHeader";
import { LoanDecisionLab } from "../components/LoanDecisionLab";
import {
  compareDecisions,
  netRent,
  recommend,
  loanTotal,
} from "../loans/decisions";
import { assetValueAt, assetIncomeYield } from "../loans/assets";
import { loanPaymentTimeline } from "../loans/paymentTimeline";
import { downloadReport, readPortablePlan } from "../runtime/portableReport";
import { useEffect, useId, useMemo, useState } from "react";
import {
  cashFlow,
  loanComparisonHorizon,
  withRepaymentBudget,
  compare,
  initialLoanPlan,
  installment,
  payment,
  strategies,
  validateLoanPlan,
  type Loan,
  type LoanPlan,
  type Strategy,
  type LoanAsset,
} from "../loans/model";
const storageKey = "intimetec-loan-payoff-v1";
const yieldText = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(2)}%`;
function resolveLoanPlan(plan: LoanPlan): LoanPlan {
  const resolved = resolveLoanInputs(plan);
  return { ...resolved, horizon: loanComparisonHorizon(resolved) };
}
const steps = ["Your loans", "Your budget", "Assumptions", "Results"];
const blankLoan: Loan = {
  id: "first",
  name: "Loan 1",
  inputMode: "original",
  originalAmount: 0,
  firstEmiMonth: "",
  lastEmiMonth: "",
  balance: 0,
  rate: 0,
  months: 1,
  emi: 0,
  fee: 0,
  lock: 0,
  taxRelief: 0,
};
function example() {
  const p = structuredClone(initialLoanPlan);
  const d = new Date();
  p.start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return resolveLoanPlan(
    withRepaymentBudget({
      ...p,
      fundingMode: "manual",
      repaymentBudget: 25000,
      loans: p.loans.map((loan) => {
        const end = new Date(
          d.getFullYear(),
          d.getMonth() + loan.months - 1,
          1,
        );
        return {
          ...loan,
          inputMode: "original",
          originalAmount: loan.balance,
          firstEmiMonth: p.start,
          lastEmiMonth: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}`,
        };
      }),
    }),
  );
}
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!validateLoanPlan(p).length) {
      const manual = resolveLoanPlan(withRepaymentBudget(p as LoanPlan));
      return {
        ...manual,
        repaymentBudget: p.useSalaryInvestment ? 0 : manual.repaymentBudget,
        useSalaryInvestment: false,
      };
    }
  } catch {}
  return {
    ...example(),
    loans: [],
    fundingMode: "manual" as const,
    salary: 0,
    expenses: 0,
    reserve: 0,
    buffer: 0,
    emergency: 0,
    extra: 0,
    repaymentBudget: 0,
    returns: 12,
    lumpSum: 0,
    cashReturn: 0,
    assets: [],
  };
}
function Numeric({
  label,
  value,
  onChange,
  min = 0,
  max = 1e9,
  hint,
  step = "any",
  wholeAmount = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  hint?: string;
  step?: string;
  wholeAmount?: boolean;
}) {
  const hintId = useId();
  return (
    <label className="budget-field">
      <span>{label}</span>
      <input
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        type="number"
        inputMode={wholeAmount ? "numeric" : "decimal"}
        min={min}
        max={max}
        step={wholeAmount ? "1" : step}
        value={value === 0 ? "" : wholeAmount ? Math.round(value) : value}
        placeholder="0"
        onChange={(e) =>
          onChange(
            Number.isFinite(e.target.valueAsNumber)
              ? e.target.valueAsNumber
              : 0,
          )
        }
      />
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  );
}
export function LoanPage() {
  const [plan, setPlan] = useState<LoanPlan>(() => {
    const saved = load();
    return { ...saved, currency: preferredCurrency() ?? saved.currency };
  });
  usePlanCurrency(plan, setPlan);
  const [step, setStep] = useState(0);
  const [attempted, setAttempted] = useState(false);
  const [guide, setGuide] = useState<Strategy>();
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState("");
  const [visibleMonths, setVisibleMonths] = useState(12);
  const comparison = useMemo(() => compare(plan), [plan]);
  const advice = recommend(comparison.results, plan.priority);
  const selected = guide ?? advice.pick?.strategy ?? "avalanche";
  useEffect(() => setVisibleMonths(12), [selected, plan.horizon]);
  const valid = validateLoanPlan(plan).length === 0;
  const cash = valid ? cashFlow(plan) : null;
  const monthlyGap = cash && cash.fundingGap > 1e-7 ? cash.fundingGap : 0;
  const current = comparison.results.find((r) => r.strategy === selected);
  const base = comparison.results.find((r) => r.strategy === "invest");
  const loans = plan.loans.length ? plan.loans : [blankLoan];
  const active = plan.loans.filter((l) => l.balance > 0);
  // Going back must never trap a user behind an error on a later step.
  const loanErrors = validateLoanPlan({
    ...initialLoanPlan,
    start: plan.start,
    loans: plan.loans,
  });
  const loanError = !plan.loans.length
    ? "Enter your first loan to continue."
    : loanErrors[0] ||
      (!active.length
        ? "Enter at least one outstanding loan."
        : plan.loans.some((l) => l.inputMode !== "original" && !l.balance)
          ? "Enter a balance for each current loan or remove it."
          : "");
  const budgetError =
    plan.budgetSource === "income" && plan.expenses > plan.salary
      ? "Expenses exceed income. Review your monthly costs first."
      : comparison.errors[0] ||
        (!advice.pick
          ? "No repayment path covers every payment. Review the monthly shortfall and future asset earnings."
          : "");
  const issue =
    step === 0
      ? loanError
      : step === 1 && !valid
        ? validateLoanPlan({
            ...plan,
            returns: 0,
            investmentFee: 0,
            gainsTax: 0,
            inflation: 0,
          })[0]
        : budgetError;
  function go(next: number) {
    if (next > step && issue) {
      setAttempted(true);
      return;
    }
    setAttempted(false);
    setNotice("");
    setStep(next);
    setGuide(undefined);
    window.requestAnimationFrame(() => {
      const target = document.getElementById("loan-wizard");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "start" });
    });
  }
  const money = (n: number) => currencyMoney(n, plan.currency);
  const paymentFormat = new Intl.NumberFormat(
    plan.currency === "INR" ? "en-IN" : "en-US",
    {
      style: "currency",
      currency: plan.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
  const dueMoney = (n: number) =>
    n > 0 && n < 0.005
      ? "<" + paymentFormat.format(0.01)
      : Math.abs(n - Math.round(n)) < 0.005
        ? exactMoney(n, plan.currency)
        : paymentFormat.format(n);
  const minimumBudget = cash
    ? Math.max(0, Math.ceil(cash.emis - cash.additionalRent - 1e-7))
    : 0;
  const label = (id: Strategy) => strategies.find((s) => s.id === id)!.name;
  const when = (month: number | null) => {
    if (month === null) return "Beyond this horizon";
    if (month === 0) return "Today";
    const [y, m] = plan.start.split("-").map(Number);
    return new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(new Date(y, m + month - 2, 1));
  };
  function update<K extends keyof LoanPlan>(key: K, value: LoanPlan[K]) {
    setPlan((p) => resolveLoanPlan({ ...p, [key]: value }));
  }
  function patchLoan(id: string, key: keyof Loan, value: string | number) {
    setPlan((p) =>
      resolveLoanPlan({
        ...p,
        loans: (p.loans.length ? p.loans : [blankLoan]).map((l) =>
          l.id === id ? { ...l, [key]: value } : l,
        ),
      }),
    );
  }
  function patchAsset(
    id: string,
    key: keyof LoanAsset,
    value: string | number | boolean,
  ) {
    setPlan((p) => ({
      ...p,
      assets: (p.assets ?? []).map((a) =>
        a.id === id ? { ...a, [key]: value } : a,
      ),
    }));
  }
  useEffect(() => {
    if (!valid) {
      setSaved("Complete the inputs to save this plan.");
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan));
      setSaved("Saved in this browser");
    } catch {
      setSaved("Browser saving unavailable · export a copy");
    }
  }, [plan, valid]);
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      const value = await readPortablePlan(file, "loan");
      const errors = validateLoanPlan(value);
      if (errors.length) throw Error(errors[0]);
      setPlan(
        resolveLoanPlan({
          ...withRepaymentBudget(value as LoanPlan),
          useSalaryInvestment: false,
        }),
      );
      setNotice("Your loan plan was restored.");
      setStep(0);
      setAttempted(false);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not read this plan.");
    }
  }
  function resetPlan() {
    if (
      window.confirm("Replace your current loan plan with the example plan?")
    ) {
      setPlan(example());
      setNotice("");
      setStep(0);
      setAttempted(false);
      setGuide(undefined);
    }
  }
  function report() {
    const money = (n: number) => exactMoney(n, plan.currency);
    if (!valid) return;
    downloadReport(
      "Loan repayment, savings & asset comparison",
      "money-planner-loan-payoff.html",
      "loan",
      plan,
      [
        {
          title: "Your monthly budget & assumptions",
          headers: ["Setting", "Value"],
          rows: [
            ["Currency", plan.currency],
            [
              "Monthly emergency saving outside repayment budget",
              money(plan.fundingMode === "manual" ? 0 : plan.reserve),
            ],
            ["Protected emergency savings", money(plan.emergency)],
            [
              "Funding mode",
              plan.budgetSource === "income"
                ? "Income less expenses"
                : "Manually entered total repayment budget",
            ],
            ...(plan.budgetSource === "income"
              ? [
                  ["Income", money(plan.salary)],
                  ["Expenses", money(plan.expenses)],
                ]
              : []),
            ["One-time investment available", money(plan.infusion ?? 0)],
            ["Inflation", (plan.inflation ?? 0) + "%"],
            [
              "Priority",
              plan.priority === "debt" ? "Earlier payoff" : "Projected wealth",
            ],
            ["Extra monthly budget", money(cash?.availableExtra ?? plan.extra)],
            ["Total monthly repayment budget", money(cash?.baseBudget ?? 0)],
            [
              "Additional monthly net earnings",
              money(cash?.additionalRent ?? 0),
            ],
            [
              "Total monthly money including asset earnings",
              money(cash?.totalFunding ?? 0),
            ],
            [
              "Retained asset value today",
              money(assetValueAt(plan.assets ?? [])),
            ],
            ["Spare savings available for scenario", money(plan.lumpSum ?? 0)],
            ["After-tax annual cash return", `${plan.cashReturn ?? 0}%`],
            ["Starting month", plan.start],
            ["Timeline from loan end dates", `${plan.horizon} months`],
            ["Expected return", `${plan.returns}%`],
            ["Investment fee", `${plan.investmentFee}%`],
            ["Tax on gains", `${plan.gainsTax}%`],
            ["Split to loan prepayments", `${plan.split}%`],
          ],
        },
        {
          title:
            "Repayment, investment and asset scenarios (same starting wealth)",
          headers: [
            "Scenario",
            "Interest",
            "Fees",
            "Ending cash",
            "Retained assets",
            "Debt",
            "Net wealth",
            "Debt-free month",
            "Funding gap / issue",
          ],
          rows: compareDecisions(
            plan,
            advice.repay?.strategy === "snowball" ? "snowball" : "avalanche",
          ).map((s) => {
            const end = s.rows.at(-1)!;
            return [
              s.name,
              money(s.interest),
              money(s.fees),
              money(end.liquid),
              money(end.assetValue),
              money(end.debt),
              money(end.net),
              s.debtFree === 0 ? "Cleared at start" : when(s.debtFree),
              s.error ?? money(s.fundingGap),
            ];
          }),
        },
        {
          title: "Asset inputs",
          headers: [
            "Asset",
            "Current value",
            "Monthly earnings",
            "Monthly costs/taxes",
            "Vacancy",
            "Value growth",
            "Earnings growth",
            "Selling cost",
            "Sale tax",
            "Linked loan",
            "Net earnings already in budget",
            "Replacement monthly cost if sold",
            "Annual gross income yield",
            "Annual net income yield",
          ],
          rows: (plan.assets ?? []).map((a) => [
            a.name,
            money(a.value),
            money(a.rent),
            money(a.costs),
            `${a.vacancy}%`,
            `${a.appreciation}%`,
            `${a.rentGrowth}%`,
            `${a.sellingCost}%`,
            money(a.saleTax),
            plan.loans.find((l) => l.id === a.linkedLoanId)?.name ?? "None",
            a.rentIncluded ? "Yes" : "No",
            money(a.replacementCost ?? 0),
            yieldText(assetIncomeYield(a).gross),
            yieldText(assetIncomeYield(a).net),
          ]),
        },
        {
          title: "Your loans",
          headers: [
            "Loan",
            "Balance",
            "Rate",
            "EMI",
            "Months",
            "Prepayment fee",
            "Lock months",
            "Interest tax relief",
            "Original amount",
            "First EMI month",
            "Final EMI month",
          ],
          rows: plan.loans.map((l) => [
            l.name,
            money(l.balance),
            `${l.rate}%`,
            money(payment(l)),
            l.inputMode === "original"
              ? originalLoanSchedule(l, plan.start).remainingMonths
              : l.months,
            `${l.fee}%`,
            l.lock,
            `${l.taxRelief}%`,
            l.inputMode === "original"
              ? money(l.originalAmount ?? 0)
              : "From lender balance",
            l.inputMode === "original" ? (l.firstEmiMonth ?? "") : "—",
            l.inputMode === "original" ? (l.lastEmiMonth ?? "") : "—",
          ]),
        },
        {
          title: "Scheduled loan payments from first EMI to final EMI",
          headers: [
            "Loan",
            "First EMI month",
            "Payments shown",
            "Starting principal",
            "Monthly EMI",
            "Total interest",
            "Total paid",
          ],
          rows: plan.loans.map((loan) => {
            const timeline = loanPaymentTimeline(loan, plan.start);
            return [
              loan.name,
              timeline.firstMonth,
              timeline.points.length - 1,
              money(timeline.principal),
              money(timeline.emi),
              money(timeline.totalInterest),
              money(timeline.totalPaid),
            ];
          }),
        },
        {
          title: "Investment outlook after regular EMIs",
          headers: ["Setting", "Amount"],
          rows: [
            ["First month invested", money(base?.rows[0]?.invested ?? 0)],
            ["Total money invested", money(base?.contributed ?? 0)],
            ["Projected investment value", money(base?.portfolio ?? 0)],
            ["Estimated tax at the finish", money(base?.investmentTax ?? 0)],
          ],
        },
        {
          title:
            "Investment and repayment alternatives (assets retained and asset earnings included)",
          headers: [
            "Path",
            "Total paid to lenders",
            "Upfront payments incl. fees",
            "Upfront investment",
            "Interest",
            "Fees",
            "Portfolio",
            "Debt",
            "Net position",
            "Debt free",
          ],
          rows: comparison.results.map((r) => [
            label(r.strategy),
            money(loanTotal(r)),
            money(r.upfront.principal + r.upfront.fees),
            money(r.upfront.invested),
            money(r.interest),
            money(r.fees),
            money(r.portfolio),
            money(r.debt),
            money(r.net),
            when(r.debtFree),
          ]),
        },
        ...comparison.results.map((r) => ({
          title: `${label(r.strategy)} — monthly schedule`,
          headers: [
            "Month",
            "Required payments",
            "Extra repayments",
            "Invested",
            "Debt",
            "Portfolio",
            "Net position",
            "Monthly money including net earnings",
            "Net asset earnings",
            "Retained asset value",
            "Spare cash",
            "Unfunded payments/costs",
          ],
          rows: r.rows.map((m) => [
            m.month,
            money(m.required),
            money(m.extra),
            money(m.invested),
            money(m.debt),
            money(m.portfolio),
            money(m.net),
            money(m.budget),
            money(m.rent),
            money(m.assetValue),
            money(m.spareCash),
            money(m.shortfall),
          ]),
        })),
      ],
      "Fixed assumptions, not instructions to sell, keep or invest. Repayment/investment paths include net asset earnings, retained assets and spare cash. Asset-sale paths remove the sold asset and its earnings, settle the linked loan, deduct entered sale costs/taxes and repay eligible debt before investing remaining proceeds and monthly surplus. Emergency savings stay protected; spare savings must exclude them. Retained asset values exclude future liquidation costs/taxes. Imports restore inputs and recalculate.",
    ).catch((error) => setNotice(error.message));
  }
  const totalDebt = plan.loans.reduce((s, l) => s + Math.max(0, l.balance), 0);
  const nonAmortizing = valid
    ? plan.loans.filter(
        (l) =>
          l.balance > 0 &&
          l.inputMode !== "original" &&
          l.emi > 0 &&
          l.emi <= (l.balance * l.rate) / 1200,
      )
    : [];
  return (
    <main className="planner-page budget-app loan-app">
      <PlannerHeader
        kind="loan"
        controls={{
          currency: plan.currency,
          onImport: (file) => {
            void importFile(file);
          },
          onReport: report,
          onReset: resetPlan,
          disabled: !valid,
        }}
      />
      <nav id="loan-wizard" tabIndex={-1} aria-label="Loan planner steps">
        {steps.map((text, i) => (
          <button
            key={text}
            aria-current={i === step ? "step" : undefined}
            disabled={i > step}
            onClick={() => go(i)}
          >
            <span>{i < step ? "✓" : i + 1}</span>
            {text}
          </button>
        ))}
      </nav>
      <p className="budget-save" role="status">
        {saved}
      </p>
      {notice && (
        <p className="loan-notice" role="status">
          {notice}
        </p>
      )}
      <div className={`budget-workspace loan-workspace loan-stage-${step}`}>
        <div className="budget-editor">
          {step === 0 && (
            <>
              <section
                className="budget-panel"
                aria-labelledby="loan-list-title"
              >
                <div className="budget-panel-heading">
                  <div>
                    <h2 id="loan-list-title">Current loans</h2>
                  </div>
                  <span className="budget-step" aria-hidden="true">
                    01
                  </span>
                </div>
                <label className="budget-field loan-asof">
                  <span>Calculate balances as of</span>
                  <DateInput
                    aria-label="Calculate balances as of"
                    type="month"
                    min="2000-01"
                    max="2149-12"
                    value={plan.start}
                    onChange={(e) => update("start", e.target.value)}
                  />
                  <small>
                    Before the EMI for all loans.
                  </small>
                </label>
                {loans.map((l, index) => {
                  const schedule =
                    l.inputMode === "original"
                      ? originalLoanSchedule(l, plan.start)
                      : null;
                  return (
                    <fieldset className="budget-bill loan-editor" key={l.id}>
                      <legend>Loan {index + 1}</legend>
                      <div className="loan-editor-heading">
                        <label className="budget-field">
                          <span>Loan name</span>
                          <input
                            value={l.name}
                            maxLength={80}
                            onChange={(e) =>
                              patchLoan(l.id, "name", e.target.value)
                            }
                          />
                        </label>
                        {plan.loans.length > 0 && (
                          <button
                            className="budget-text-button"
                            aria-label={"Remove loan " + (index + 1)}
                            onClick={() =>
                              setPlan((p) =>
                                resolveLoanPlan({
                                  ...p,
                                  loans: p.loans.filter((x) => x.id !== l.id),
                                  assets: p.assets?.map((a) =>
                                    a.linkedLoanId === l.id
                                      ? { ...a, linkedLoanId: "" }
                                      : a,
                                  ),
                                }),
                              )
                            }
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <label className="budget-field loan-input-method">
                        <span>Loan details available</span>
                        <select
                          aria-label="Loan details available"
                          value={l.inputMode ?? "balance"}
                          onChange={(e) =>
                            patchLoan(l.id, "inputMode", e.target.value)
                          }
                        >
                          <option value="original">
                            Original amount &amp; EMI dates
                          </option>
                          <option value="balance">
                            Current lender balance
                          </option>
                        </select>
                      </label>
                      <div className="budget-fields">
                        {l.inputMode === "original" ? (
                          <Numeric
                            label="Original loan amount"
                            wholeAmount
                            value={l.originalAmount ?? 0}
                            onChange={(n) =>
                              patchLoan(l.id, "originalAmount", n)
                            }
                          />
                        ) : (
                          <Numeric
                            label="Outstanding balance"
                            wholeAmount
                            value={l.balance}
                            onChange={(n) => patchLoan(l.id, "balance", n)}
                          />
                        )}
                        <Numeric
                          label="Annual loan interest (%)"
                          value={l.rate}
                          max={120}
                          onChange={(n) => patchLoan(l.id, "rate", n)}
                        />
                        {l.inputMode === "original" ? (
                          <>
                            <label className="budget-field loan-month-field">
                              <span>First EMI month</span>
                              <DateInput
                                aria-label="First EMI month"
                                type="month"
                                min="1900-01"
                                max={plan.start || "2149-12"}
                                value={l.firstEmiMonth ?? ""}
                                onChange={(e) =>
                                  patchLoan(
                                    l.id,
                                    "firstEmiMonth",
                                    e.target.value,
                                  )
                                }
                              />
                            </label>
                            <label className="budget-field loan-month-field">
                              <span>Final EMI month (loan end)</span>
                              <DateInput
                                aria-label="Final EMI month (loan end)"
                                type="month"
                                min={l.firstEmiMonth || "1900-01"}
                                max="2149-12"
                                value={l.lastEmiMonth ?? ""}
                                onChange={(e) =>
                                  patchLoan(
                                    l.id,
                                    "lastEmiMonth",
                                    e.target.value,
                                  )
                                }
                              />
                            </label>
                          </>
                        ) : (
                          <>
                            <Numeric
                              label="Remaining term (months)"
                              value={l.months}
                              min={1}
                              max={600}
                              step="1"
                              onChange={(n) => patchLoan(l.id, "months", n)}
                            />
                            <Numeric
                              label="Actual monthly EMI (optional)"
                              wholeAmount
                              value={l.emi}
                              onChange={(n) => patchLoan(l.id, "emi", n)}
                              hint="Leave 0 to calculate from balance, rate and term."
                            />
                          </>
                        )}
                      </div>
                      {schedule ? (
                        <>
                          <dl
                            className="loan-calculated"
                            aria-label={`Calculated details for loan ${index + 1}`}
                          >
                            <div>
                              <dt>Estimated monthly EMI</dt>
                              <dd data-testid="loan-calculated-emi">
                                {schedule.error ? "—" : dueMoney(schedule.emi)}
                              </dd>
                            </div>
                            <div>
                              <dt>Months remaining</dt>
                              <dd data-testid="loan-calculated-months">
                                {schedule.error
                                  ? "—"
                                  : schedule.remainingMonths}
                              </dd>
                            </div>
                            <div>
                              <dt>Estimated outstanding</dt>
                              <dd data-testid="loan-calculated-balance">
                                {schedule.error ? "—" : money(schedule.balance)}
                              </dd>
                            </div>
                          </dl>
                          <p className="budget-help" role="status">
                            {!plan.loans.length
                              ? "Use original dates or your latest balance."
                              : schedule.error ||
                                (schedule.remainingMonths === 0
                                  ? "This loan is already complete as of the comparison month."
                                  : `${schedule.paidMonths} of ${schedule.originalMonths} scheduled EMIs assumed paid before the comparison month.`)}
                          </p>
                          <details className="loan-terms">
                            <summary>How is this estimated?</summary>
                            <p>
                              First and final EMI months are included in the
                              original term. We assume one month-end EMI every
                              month, a fixed rate on a reducing balance, and no
                              missed payments, extra payments or fees before the
                              comparison month. Interest is the annual rate
                              divided by 12. If your repayment history or rate
                              changed, choose “Current lender balance” and use
                              your latest statement.
                            </p>
                          </details>
                        </>
                      ) : (
                        <p className="loan-emi">
                          Required monthly payment{" "}
                          <strong>
                            {valid
                              ? dueMoney(installment(l).required)
                              : "Complete the inputs"}
                          </strong>
                          {l.emi > 0 && (
                            <small>
                              {l.emi > installment(l).required
                                ? "Final payment capped at the balance plus interest."
                                : "Actual EMI overrides the remaining term."}
                            </small>
                          )}
                        </p>
                      )}
                      <details className="loan-terms">
                        <summary>
                          Prepayment restrictions & tax assumptions
                        </summary>
                        <div className="budget-fields">
                          <Numeric
                            label="Fee on extra principal (%)"
                            value={l.fee}
                            max={20}
                            onChange={(n) => patchLoan(l.id, "fee", n)}
                          />
                          <Numeric
                            label="No extra payments for (months)"
                            value={l.lock}
                            max={360}
                            step="1"
                            onChange={(n) => patchLoan(l.id, "lock", n)}
                          />
                          <Numeric
                            label="Effective interest tax relief (%)"
                            value={l.taxRelief}
                            max={60}
                            onChange={(n) => patchLoan(l.id, "taxRelief", n)}
                            hint="Use 0 unless eligible. Enter effective relief after limits, not your tax bracket."
                          />
                        </div>
                        <p className="budget-help">
                          Fees apply to extra principal only, including early
                          closure. Enter any applicable tax/charges in the fee
                          rate. Lock-in blocks extra payments for the entered
                          months. Lender caps, fixed fees and special closure
                          rules are not modeled.
                        </p>
                      </details>
                    </fieldset>
                  );
                })}
                <button
                  className="budget-add"
                  disabled={plan.loans.length >= 20 || !!loanError}
                  onClick={() =>
                    update("loans", [
                      ...plan.loans,
                      {
                        ...blankLoan,
                        id: crypto.randomUUID(),
                        name: "Loan " + (plan.loans.length + 1),
                      },
                    ])
                  }
                >
                  ＋ Add another loan
                </button>
              </section>
            </>
          )}
          {step === 1 && (
            <>
              <section
                className="budget-panel"
                aria-labelledby="loan-budget-title"
              >
                <div className="budget-panel-heading">
                  <div>
                    <h2 id="loan-budget-title">
                      Repayment budget
                    </h2>
                  </div>
                  <span className="budget-step" aria-hidden="true">
                    02
                  </span>
                </div>
                <p className="budget-help">
                  Include EMIs. Compare prepaying or investing the rest.
                </p>
                <div
                  className="loan-mode"
                  role="group"
                  aria-label="Budget method"
                >
                  <button
                    aria-pressed={plan.budgetSource !== "income"}
                    onClick={() => update("budgetSource", "direct")}
                  >
                    Enter my budget
                  </button>
                  <button
                    aria-pressed={plan.budgetSource === "income"}
                    onClick={() => update("budgetSource", "income")}
                  >
                    Income − expenses
                  </button>
                </div>
                {plan.budgetSource === "income" ? (
                  <div className="budget-fields">
                    <Numeric
                      label="Monthly take-home income"
                      value={plan.salary}
                      onChange={(n) => update("salary", n)}
                    />
                    <Numeric
                      label="Monthly expenses"
                      value={plan.expenses}
                      onChange={(n) => update("expenses", n)}
                      hint="Include bills and money set aside. Exclude these loan EMIs."
                    />
                  </div>
                ) : (
                  <Numeric
                    label="Monthly repayment budget"
                    wholeAmount
                    value={plan.repaymentBudget ?? 0}
                    onChange={(n) => update("repaymentBudget", n)}
                    hint="Include your regular EMIs and any extra repayments. Exclude asset earnings entered separately below."
                  />
                )}
                {cash && (
                  <p className="budget-help" data-testid="loan-minimum-budget">
                    Minimum monthly budget before any prepayment:{" "}
                    <strong>{exactMoney(minimumBudget, plan.currency)}</strong>
                    {cash.additionalRent !== 0 &&
                      " after separate asset earnings and costs"}
                    .
                  </p>
                )}
                <Numeric
                  label="Existing investments available now"
                  value={plan.infusion ?? 0}
                  onChange={(n) => update("infusion", n)}
                  hint="Optional one-time amount after withdrawal costs and taxes. Exclude emergency savings and assets listed below."
                />
                <dl className="loan-funding-summary">
                  <div>
                    <dt>Required EMIs</dt>
                    <dd>{cash ? dueMoney(cash.emis) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Extra available to allocate</dt>
                    <dd data-testid="loan-declared-extra">
                      {cash ? money(cash.availableExtra) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Total monthly money</dt>
                    <dd data-testid="loan-total-monthly-funding">
                      {cash ? money(cash.totalFunding) : "—"}
                    </dd>
                  </div>
                </dl>
                {(plan.assets ?? []).length > 0 && (
                  <p className="budget-help">
                    Your entered budget plus{" "}
                    {cash ? money(cash.additionalRent) : "—"} additional net
                    rent, after running costs and vacancy. Rent marked as
                    included is counted once.
                  </p>
                )}
              </section>
              <details className="budget-panel loan-assets-panel">
                <summary>Savings and assets (optional)</summary>
                <p className="budget-help">
                  Spare cash stays separate in both paths. You can also model
                  selling an asset.
                </p>
                <div className="budget-fields">
                  <Numeric
                    label="Spare savings available now"
                    wholeAmount
                    value={plan.lumpSum ?? 0}
                    onChange={(n) => update("lumpSum", n)}
                    hint="Keep this separate from existing investments and emergency funds."
                  />
                  <Numeric
                    label="Annual cash return after tax (%)"
                    value={plan.cashReturn ?? 0}
                    min={-99}
                    max={100}
                    onChange={(n) => update("cashReturn", n)}
                    hint="Return on idle cash; 0% keeps its value flat."
                  />
                  {plan.fundingMode === "manual" && (
                    <Numeric
                      label="Protected emergency savings"
                      wholeAmount
                      value={plan.emergency}
                      onChange={(n) => update("emergency", n)}
                      hint="Included in wealth; kept out of loan payments."
                    />
                  )}
                </div>
                <h3>Your income-producing or other assets</h3>
                <p className="budget-help">
                  Keep asset earnings separate from your repayment budget, or
                  mark them as already included to avoid counting it twice.
                </p>
                {(plan.assets ?? []).map((asset, index) => (
                  <fieldset
                    className="budget-bill loan-asset-editor"
                    key={asset.id}
                  >
                    <legend>Asset {index + 1}</legend>
                    <label className="budget-field">
                      <span>Asset name</span>
                      <input
                        value={asset.name}
                        maxLength={80}
                        onChange={(e) =>
                          patchAsset(asset.id, "name", e.target.value)
                        }
                      />
                    </label>
                    <div className="budget-fields">
                      <Numeric
                        label="Current asset market value"
                        wholeAmount
                        value={asset.value}
                        onChange={(n) => patchAsset(asset.id, "value", n)}
                      />
                      <Numeric
                        label="Monthly earnings"
                        wholeAmount
                        hint="Before running costs and taxes."
                        value={asset.rent}
                        onChange={(n) => patchAsset(asset.id, "rent", n)}
                      />
                      <Numeric
                        label="Monthly running costs & taxes"
                        wholeAmount
                        value={asset.costs}
                        onChange={(n) => patchAsset(asset.id, "costs", n)}
                      />
                      <label className="budget-field">
                        <span>Loan secured against this asset</span>
                        <select
                          aria-label="Loan secured against this asset"
                          value={asset.linkedLoanId}
                          onChange={(e) =>
                            patchAsset(asset.id, "linkedLoanId", e.target.value)
                          }
                        >
                          <option value="">No secured loan</option>
                          {plan.loans.map((loan) => (
                            <option key={loan.id} value={loan.id}>
                              {loan.name}
                            </option>
                          ))}
                        </select>
                        <small>A sale pays off this linked loan first.</small>
                      </label>
                    </div>
                    <label className="loan-funding-toggle">
                      <input
                        type="checkbox"
                        checked={asset.rentIncluded}
                        onChange={(e) =>
                          patchAsset(asset.id, "rentIncluded", e.target.checked)
                        }
                      />
                      This asset’s net earnings are already in my monthly income
                      or repayment budget
                    </label>
                    <dl
                      className="loan-calculated loan-asset-yield"
                      aria-label={`Income and yield for asset ${index + 1}`}
                    >
                      <div>
                        <dt>Net monthly earnings</dt>
                        <dd>{money(netRent(asset))}</dd>
                      </div>
                      <div>
                        <dt>Annual yield · net</dt>
                        <dd data-testid="asset-net-yield">
                          {yieldText(assetIncomeYield(asset).net)}
                        </dd>
                      </div>
                      <div>
                        <dt>Annual yield · gross</dt>
                        <dd data-testid="asset-gross-yield">
                          {yieldText(assetIncomeYield(asset).gross)}
                        </dd>
                      </div>
                    </dl>
                    {asset.value <= 0 && (
                      <p className="budget-help">
                        Enter the asset’s current market value to see annual
                        yield.
                      </p>
                    )}
                    <details className="loan-terms">
                      <summary>How is annual yield calculated?</summary>
                      <p>
                        Annual income yield = monthly earnings × 12 ÷ current
                        asset value × 100. Net yield deducts the entered
                        vacancy, unpaid earnings, running costs and taxes first.
                        This is income yield, before loan payments; asset price
                        changes are separate.
                      </p>
                    </details>
                    <details className="loan-terms">
                      <summary>
                        Vacancy, value growth & selling assumptions
                      </summary>
                      <div className="budget-fields">
                        <Numeric
                          label="Vacancy / unpaid earnings (%)"
                          value={asset.vacancy}
                          max={100}
                          onChange={(n) => patchAsset(asset.id, "vacancy", n)}
                        />
                        <Numeric
                          label="Annual asset value growth (%)"
                          value={asset.appreciation}
                          min={-99}
                          max={100}
                          onChange={(n) =>
                            patchAsset(asset.id, "appreciation", n)
                          }
                        />
                        <Numeric
                          label="Annual earnings growth (%)"
                          value={asset.rentGrowth}
                          min={-99}
                          max={100}
                          onChange={(n) =>
                            patchAsset(asset.id, "rentGrowth", n)
                          }
                        />
                        <Numeric
                          label="Selling costs (% of value)"
                          value={asset.sellingCost}
                          max={30}
                          onChange={(n) =>
                            patchAsset(asset.id, "sellingCost", n)
                          }
                        />
                        <Numeric
                          label="Estimated tax payable on sale"
                          wholeAmount
                          value={asset.saleTax}
                          onChange={(n) => patchAsset(asset.id, "saleTax", n)}
                          hint="Your cash estimate; no tax rate is assumed."
                        />
                        <Numeric
                          label="Replacement monthly cost if sold"
                          wholeAmount
                          value={asset.replacementCost ?? 0}
                          onChange={(n) =>
                            patchAsset(asset.id, "replacementCost", n)
                          }
                          hint="For example, replacement rent. Applies only if this asset is sold."
                        />
                      </div>
                    </details>
                    <button
                      type="button"
                      className="budget-text-button"
                      aria-label={`Remove asset ${index + 1}`}
                      onClick={() =>
                        update(
                          "assets",
                          (plan.assets ?? []).filter((a) => a.id !== asset.id),
                        )
                      }
                    >
                      Remove asset
                    </button>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className="budget-add"
                  disabled={(plan.assets ?? []).length >= 8}
                  onClick={() =>
                    update("assets", [
                      ...(plan.assets ?? []),
                      {
                        id: crypto.randomUUID(),
                        name: `Asset ${(plan.assets ?? []).length + 1}`,
                        value: 0,
                        rent: 0,
                        costs: 0,
                        vacancy: 0,
                        appreciation: 0,
                        rentGrowth: 0,
                        sellingCost: 3,
                        saleTax: 0,
                        linkedLoanId: "",
                        rentIncluded: false,
                      },
                    ])
                  }
                >
                  Add an asset to compare
                </button>
              </details>
            </>
          )}
          {step === 2 && (
            <section className="budget-panel loan-assumptions">
              <h2>Your priority</h2>
              <p className="budget-help">
                Compare the same budget over {plan.horizon} months, through{" "}
                {when(plan.horizon)}.
              </p>
              <div
                className="loan-priority"
                role="group"
                aria-label="Your priority"
              >
                <button
                  aria-pressed={plan.priority === "debt"}
                  onClick={() => update("priority", "debt")}
                >
                  <strong>Be debt-free sooner</strong>
                  <span>
                    Debt weighs on me. Favor the earliest payoff, even if
                    investments could earn more.
                  </span>
                </button>
                <button
                  aria-pressed={plan.priority !== "debt"}
                  onClick={() => update("priority", "wealth")}
                >
                  <strong>Maximize projected wealth</strong>
                  <span>
                    I’m comfortable with EMIs. Compare projected wealth after
                    fees, tax and debt.
                  </span>
                </button>
              </div>
              <h3>Review the assumptions</h3>
              <div className="budget-fields">
                <Numeric
                  label="Expected annual return (%)"
                  value={plan.returns}
                  min={-99}
                  max={100}
                  onChange={(n) => update("returns", n)}
                  hint="Before annual fees. Investment returns can be negative."
                />
                <Numeric
                  label="Annual inflation (%)"
                  value={plan.inflation ?? 0}
                  max={100}
                  onChange={(n) => update("inflation", n)}
                  hint="Optional. See the purchasing power of your final wealth today."
                />
                <Numeric
                  label="One-time amount available today"
                  value={plan.infusion ?? 0}
                  onChange={(n) => update("infusion", n)}
                  hint="Same amount as step 2. Either prepay eligible loans today or invest this amount."
                />
              </div>
              <details className="loan-terms">
                <summary>Investment fees & tax (optional)</summary>
                <div className="budget-fields">
                  <Numeric
                    label="Annual investment fee (%)"
                    value={plan.investmentFee}
                    max={10}
                    onChange={(n) => update("investmentFee", n)}
                  />
                  <Numeric
                    label="Tax on investment gains at the end (%)"
                    value={plan.gainsTax}
                    max={60}
                    onChange={(n) => update("gainsTax", n)}
                    hint="Simplified tax on positive total gains. Enter your effective assumption."
                  />
                </div>
              </details>
            </section>
          )}
          {step === 3 && current && (
            <>
              <PlainResult
                sentence={
                  !advice.pick
                    ? "With these numbers, no repayment path covers every required payment."
                    : (advice.pick.strategy === "invest"
                        ? "If you pay the scheduled EMIs and invest the rest, "
                        : advice.pick.strategy === "split"
                          ? "If you split your extra money between loans and investing, "
                          : "If you put extra money toward your loans first, ") +
                      (advice.pick.debtFree === null
                        ? `some debt would still be unpaid after ${when(plan.horizon)}`
                        : advice.pick.debtFree === 0
                          ? "your loans would be cleared today"
                          : `your last loan would be cleared in ${when(advice.pick.debtFree)}`) +
                      `, with ${money(advice.pick.interest + advice.pick.fees)} paid in interest and fees. Paths were compared assuming a ${plan.returns}% yearly return.`
                }
              >
                {advice.pick ? (
                  <button type="button" onClick={report}>
                    Next step: download this plan →
                  </button>
                ) : (
                  <button type="button" onClick={() => go(1)}>
                    Next step: review your budget →
                  </button>
                )}
              </PlainResult>
              <LoanRecommendation
                plan={plan}
                results={comparison.results}
                money={money}
                dueMoney={dueMoney}
                when={when}
              />
              <LoanDecisionLab
                plan={plan}
                money={money}
                when={when}
                repayment={
                  advice.repay?.strategy === "snowball"
                    ? "snowball"
                    : "avalanche"
                }
                initialChoice={
                  advice.pick?.strategy === "invest"
                    ? "invest"
                    : advice.pick?.strategy === "split"
                      ? "split"
                      : "repay"
                }
                onReturnChange={(n) => {
                  update("returns", n);
                }}
              />
              <details className="loan-choice-details loan-guide">
                <summary>Your payoff guide</summary>
                <section className="budget-panel">
                  <h2>Next payment</h2>
                  <p className="budget-help">
                    Includes your monthly budget and net earnings. Sale
                    scenarios appear separately above.
                  </p>
                  <label className="budget-field">
                    <span>Choose the path for your guide</span>
                    <select
                      value={selected}
                      onChange={(e) => setGuide(e.target.value as Strategy)}
                    >
                      {strategies
                        .filter((s) =>
                          comparison.results.some(
                            (r) => r.strategy === s.id && r.fundingGap < 1e-7,
                          ),
                        )
                        .map((s) => (
                          <option value={s.id} key={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <ol className="loan-checklist">
                    <li>
                      <strong>Protect the monthly essentials.</strong>
                      <span>
                        {plan.fundingMode === "manual" ? (
                          "Enter only money available after living costs and protected savings. No additional monthly savings are assumed outside your repayment budget."
                        ) : (
                          <>
                            Keep {money(plan.expenses)} for living costs,{" "}
                            {money(plan.reserve)} for emergency saving and{" "}
                            {money(plan.buffer)} as a buffer.
                          </>
                        )}{" "}
                        {cash && cash.unassigned > 0
                          ? `${money(cash.unassigned)} remains unassigned and outside this comparison.`
                          : ""}
                      </span>
                    </li>
                    {!!plan.infusion && (
                      <li>
                        <strong>Allocate {money(plan.infusion)} today.</strong>
                        <span>
                          {current.upfront.payments.map((n, i) =>
                            n > 0
                              ? money(n) +
                                " to " +
                                plan.loans[i].name +
                                " (including fees). "
                              : "",
                          )}
                          {money(current.upfront.invested)} invested.
                        </span>
                      </li>
                    )}
                    <li>
                      <strong>Cover every required EMI first.</strong>
                      <span>
                        {money(current.rows[0].required)} in the first month.
                        Check lender due dates and payment instructions.
                      </span>
                    </li>
                    <li>
                      <strong>
                        Give the extra{" "}
                        {money(
                          Math.max(
                            0,
                            current.rows[0].budget - current.rows[0].required,
                          ),
                        )}{" "}
                        its job.
                      </strong>
                      <span>
                        {current.rows[0].loans.some((l) => l.extra > 0)
                          ? `First extra payment: ${current.rows[0].loans
                              .filter((l) => l.extra > 0)
                              .map((l) => `${money(l.extra)} to ${l.name}`)
                              .join("; ")}.`
                          : "No extra loan payments in month one; surplus is invested under this path or while prepayments are locked."}{" "}
                        {money(current.rows[0].invested)} is invested in month
                        one, including any modeled tax credit.
                      </span>
                    </li>
                    <li>
                      <strong>Keep the commitment when a loan closes.</strong>
                      <span>
                        Released EMIs fund the next payments or investments.{" "}
                        {when(current.debtFree) === "Beyond this horizon"
                          ? "Some debt remains at the end of this horizon."
                          : `All modeled debt clears ${when(current.debtFree)}.`}
                      </span>
                    </li>
                    <li>
                      <strong>Review after each statement.</strong>
                      <span>
                        Update balances, rates and fees. This plan isn’t linked
                        to your bank.
                      </span>
                    </li>
                  </ol>
                </section>
                <section className="budget-panel">
                  <h2>Loan balances</h2>
                  <div className="loan-milestones">
                    {[...plan.loans]
                      .sort(
                        (a, b) =>
                          (current.paidOff[a.id] ?? Infinity) -
                          (current.paidOff[b.id] ?? Infinity),
                      )
                      .map((l) => (
                        <div key={l.id}>
                          <span>{l.name}</span>
                          <strong>
                            {l.balance === 0
                              ? "Already clear"
                              : when(current.paidOff[l.id] ?? null)}
                          </strong>
                          <small>Starting balance {money(l.balance)}</small>
                        </div>
                      ))}
                  </div>
                </section>
                <section className="budget-panel">
                  <h2>Payment schedule</h2>
                  <p className="budget-help">
                    Month-end payments in{" "}
                    {plan.currency}, after interest.
                  </p>
                  <div className="loan-schedule">
                    {current.rows.slice(0, visibleMonths).map((r) => (
                      <details key={r.month}>
                        <summary>
                          <span>{when(r.month)}</span>
                          <span>
                            Pay loans {money(r.required + r.extra + r.fees)}
                          </span>
                          <span>Invest {money(r.invested)}</span>
                        </summary>
                        <div className="budget-table-scroll">
                          <table className="loan-table">
                            <caption>
                              Month {r.month}: per-loan payment allocation
                            </caption>
                            <thead>
                              <tr>
                                <th>Loan</th>
                                <th>Interest</th>
                                <th>EMI</th>
                                <th>Extra principal</th>
                                <th>Fee</th>
                                <th>Balance</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.loans.map((l) => (
                                <tr key={l.id}>
                                  <th>{l.name}</th>
                                  <td>{money(l.interest)}</td>
                                  <td>{money(l.required)}</td>
                                  <td>{money(l.extra)}</td>
                                  <td>{money(l.fee)}</td>
                                  <td>{money(l.closing)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p>
                          Portfolio growth this month: {money(r.growth)} ·
                          Modeled interest tax credit: {money(r.taxCredit)} ·
                          Remaining debt: {money(r.debt)}
                        </p>
                      </details>
                    ))}
                  </div>
                  {visibleMonths < current.rows.length && (
                    <button
                      className="budget-add"
                      onClick={() => setVisibleMonths((n) => n + 12)}
                    >
                      Show next 12 months
                    </button>
                  )}
                  <p className="budget-help">
                    Showing {Math.min(visibleMonths, current.rows.length)} of{" "}
                    {current.rows.length} months.
                  </p>
                </section>
              </details>
            </>
          )}
          {attempted && issue && (
            <div className="loan-errors" role="alert">
              {issue}
            </div>
          )}
          <div className="loan-actions">
            {step > 0 && (
              <button className="loan-back" onClick={() => go(step - 1)}>
                ← Back
              </button>
            )}
            {step < 3 && (
              <button className="loan-next" onClick={() => go(step + 1)}>
                {
                  [
                    "Next · Your budget",
                    "Next · Assumptions",
                    "Compare my options",
                  ][step]
                }{" "}
                →
              </button>
            )}
          </div>
        </div>
        <aside
          className="budget-sidebar"
          id="loan-monthly-snapshot"
          aria-label="Monthly loan budget"
        >
          {step === 0 ? (
            <section className="budget-summary loan-snapshot">
              <h2>Your loans</h2>
              <dl className="budget-breakdown">
                <div>
                  <dt>Active loans</dt>
                  <dd>{active.length}</dd>
                </div>
                <div>
                  <dt>Total outstanding</dt>
                  <dd>{money(totalDebt)}</dd>
                </div>
                <div>
                  <dt>Last scheduled EMI</dt>
                  <dd>
                    {active.length && valid && !nonAmortizing.length
                      ? when(plan.horizon)
                      : "—"}
                  </dd>
                </div>
              </dl>
              <div className="budget-balance">
                <span>MONTHLY EMIs</span>
                <strong>{cash ? dueMoney(cash.emis) : "—"}</strong>
              </div>
              {active.map((l) => (
                <div className="loan-mini" key={l.id}>
                  <b>{l.name}</b>
                  <span>
                    {l.rate}% · {money(l.balance)}
                  </span>
                </div>
              ))}
            </section>
          ) : (
            step < 3 && (
              <section className="budget-summary">
                <h2>Monthly breakdown</h2>
                <dl className="budget-breakdown">
                  {(plan.fundingMode === "manual"
                    ? [
                        [
                          plan.budgetSource === "income"
                            ? "Income less expenses"
                            : "Entered monthly budget",
                          cash?.baseBudget ?? 0,
                        ],
                        ...((plan.assets ?? []).length
                          ? [
                              [
                                "Additional net earnings",
                                cash?.additionalRent ?? 0,
                              ],
                            ]
                          : []),
                        ["Total monthly money", cash?.totalFunding ?? 0],
                        ["Required EMIs", cash?.emis ?? 0],
                      ]
                    : [
                        ["Take-home income", plan.salary],
                        ["Living costs & goals", plan.expenses],
                        ["Emergency saving", plan.reserve],
                        ["Cash buffer", plan.buffer],
                        ["Required EMIs", cash?.emis ?? 0],
                        ["Chosen extra", cash?.availableExtra ?? plan.extra],
                      ]
                  ).map(([text, value]) => (
                    <div key={text}>
                      <dt>{text}</dt>
                      <dd>
                        {text === "Required EMIs"
                          ? dueMoney(Number(value))
                          : money(Number(value))}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div
                  className={`budget-balance ${cash && monthlyGap > 0 ? "is-short" : ""}`}
                >
                  <span>
                    {!cash
                      ? "COMPLETE YOUR INPUTS"
                      : monthlyGap > 0
                        ? "MONTHLY SHORTFALL"
                        : plan.fundingMode === "manual"
                          ? "LEFT AFTER EMIs"
                          : "LEFT UNASSIGNED"}
                  </span>
                  <strong data-testid="loan-monthly-room">
                    {cash
                      ? monthlyGap > 0
                        ? dueMoney(monthlyGap)
                        : money(
                            plan.fundingMode === "manual"
                              ? cash.availableExtra
                              : cash.unassigned,
                          )
                      : "—"}
                  </strong>
                  <p>
                    {plan.fundingMode === "manual"
                      ? monthlyGap > 0
                        ? advice.pick && plan.infusion
                          ? "This gap is before prepayment. Your one-time amount can bring the EMIs within budget."
                          : "Your monthly money does not cover all required EMIs."
                        : "Available for extra loan payments, repayment fees or investing."
                      : "Your monthly money covers debt, fees and investing."}
                  </p>
                </div>
                {(plan.assets ?? []).length > 0 && (
                  <div className="loan-summary-assets">
                    <span>Assets you own</span>
                    <strong>{money(assetValueAt(plan.assets ?? []))}</strong>
                    <p>Market value, separate from your monthly money.</p>
                  </div>
                )}
              </section>
            )
          )}
          {nonAmortizing.length > 0 && (
            <p className="loan-warning" role="status">
              Check {nonAmortizing.map((l) => l.name).join(", ")}: the required
              EMI does not exceed first-month interest. Without enough extra
              payments, the balance may grow.
            </p>
          )}
          <details className="budget-guideline">
            <summary>About these comparisons</summary>
            <p>
              Compare investing, repaying faster, or splitting extra money
              between them. If you add an asset, you can also model selling it.
              All use the same monthly budget and finish date.
            </p>
            <p>
              Same starting loans, monthly budget, assets and horizon. Required
              EMIs are paid first. Extra payments reduce tenure; scheduled EMIs
              stay unchanged. Fees come from the same cash budget. Surplus
              blocked by lock-ins is invested.
            </p>
            <p>
              Loan interest uses annual nominal rate ÷ 12. Investment returns
              are effective annual rates, net of the annual fee, converted to
              monthly growth. Deposits arrive at month end. The overall timeline
              ends at the latest regular loan payoff, with a 600-month model
              limit. Each loan graph uses its own regular-payment timeline.
            </p>
            <p>
              Effective loan interest tax relief is treated as a monthly cash
              refund and invested. Investment tax applies only to positive total
              gains upon liquidation at the horizon. Real eligibility, payment
              dates, tax caps and tax timing vary; enter conservative
              assumptions.
            </p>
            <p>
              Emergency cash earns no modeled interest. Asset prices follow the
              entered growth assumptions. Inflation discounts final net wealth
              only. No changing loan rates, insurance premiums or fresh
              borrowing is assumed. Total interest and savings refer only to the
              selected horizon.
            </p>
          </details>
        </aside>
      </div>
      <details className="loan-reading planner-explanation">
        <summary>Repayment methods & further reading</summary>
        <div>
          <article>
            <h3>The Total Money Makeover · Dave Ramsey</h3>
            <p>
              Smallest-balance-first repayment focuses on early payoff
              milestones. The snowball path here follows that ordering; it is
              not assumed to minimize interest.
            </p>
            <a
              href="https://www.ramseysolutions.com/debt/how-the-debt-snowball-method-works"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read Ramsey’s explanation ↗
            </a>
          </article>
          <article>
            <h3>I Will Teach You to Be Rich · Ramit Sethi</h3>
            <p>
              Use a spending plan and deliberate transfers to make progress
              repeatable. The guide separates essentials, reserves, required
              payments and extra allocations.
            </p>
            <a
              href="https://www.iwillteachyoutoberich.com/automate-your-finances/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the author’s automation guide ↗
            </a>
          </article>
          <article>
            <h3>Check the methods independently</h3>
            <p>
              The CFPB explains both highest-interest and snowball methods.
              Investor.gov discusses the trade-off between high-interest debt
              and uncertain investment returns.
            </p>
            <a
              href="https://www.consumerfinance.gov/archive/blog/how-reduce-your-debt/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CFPB debt repayment methods ↗
            </a>
            <a
              href="https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/pay-credit-cards-or-other-high-interest"
              target="_blank"
              rel="noopener noreferrer"
            >
              Investor.gov on high-interest debt ↗
            </a>
          </article>
        </div>
      </details>
      <footer className="budget-foot">
        <span>Financial AI Planner / LESS GUESSWORK, MORE DIRECTION</span>
        <p>
          Educational estimates, not guaranteed returns or tax advice. Resource
          authors do not endorse this tool. Plans save in this browser when
          available; download a report to keep a backup.
        </p>
      </footer>
    </main>
  );
}
