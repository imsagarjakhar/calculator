// Run with node --experimental-strip-types scripts/loan-backtest.mjs.
// Diagnostic replay of synthetic fixed-rate contracts, no browser storage or network.
import {
  initialLoanPlan,
  payment,
  cashFlow,
  compare,
  simulate,
  validateLoanPlan,
  loanComparisonHorizon,
} from "../src/loans/model.ts";
import { originalLoanSchedule } from "../src/loans/origination.ts";
import { loanPaymentTimeline } from "../src/loans/paymentTimeline.ts";
import {
  recommend,
  compareDecisions,
  loanTotal,
} from "../src/loans/decisions.ts";

const near = (x, y) => Math.abs(x - y) < 0.005;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const loan = (balance, rate, months, overrides = {}) => ({
  ...initialLoanPlan.loans[0],
  inputMode: "balance",
  balance,
  rate,
  months,
  ...overrides,
});
function plan(loans, repaymentBudget, overrides = {}) {
  const p = {
    ...initialLoanPlan,
    loans,
    fundingMode: "manual",
    repaymentBudget,
    emergency: 0,
    investmentFee: 0,
    ...overrides,
  };
  p.horizon = loanComparisonHorizon(p);
  if (validateLoanPlan(p).length)
    throw Error(JSON.stringify({ p, errors: validateLoanPlan(p) }));
  return p;
}

// Independent reference: discount each remaining payment individually.
function annuity(rate, months) {
  let pv = 0;
  for (let i = 1; i <= months; i++) pv += 1 / (1 + rate / 1200) ** i;
  return pv;
}
const referenceEmi = (l) => l.balance / annuity(l.rate, l.months);
const month = (i) => new Date(Date.UTC(2010, i, 1)).toISOString().slice(0, 7);
const checks = new Map();
function check(label, pass, example) {
  if (!checks.has(label)) checks.set(label, { checked: 0, failed: 0 });
  const record = checks.get(label);
  record.checked++;
  if (!pass) {
    record.failed++;
    record.first ??= example;
  }
}
const amounts = [10000, 100000, 300000, 1000000, 3000000, 5000000, 10000000];
const rates = [0, 0.5, 3, 6, 7.25, 8.5, 9, 10, 12, 14, 18, 24];
const terms = [1, 6, 12, 24, 36, 60, 120, 180, 240, 300, 360];
for (const balance of amounts)
  for (const rate of rates)
    for (const months of terms) {
      const l = loan(balance, rate, months);
      const emi = referenceEmi(l);
      check("EMI within half a paisa", near(payment(l), emi), l);
      // Rebuild the original loan at five comparison dates, including maturity.
      const original = {
        ...l,
        inputMode: "original",
        originalAmount: balance,
        firstEmiMonth: month(0),
        lastEmiMonth: month(months - 1),
      };
      let outstanding = balance;
      const snapshots = new Set([
        0,
        1,
        Math.floor(months / 2),
        months - 1,
        months,
      ]);
      for (let paid = 0; paid <= months; paid++) {
        if (snapshots.has(paid)) {
          const r = originalLoanSchedule(original, month(paid));
          check(
            "Dated loan replay",
            !r.error &&
              r.remainingMonths === months - paid &&
              near(r.balance, outstanding) &&
              near(emi, r.emi),
            {
              balance,
              rate,
              months,
              paid,
              expected: outstanding,
              actual: r.balance,
            },
          );
        }
        outstanding = outstanding * (1 + rate / 1200) - emi;
      }
      const p = plan([l], Math.ceil(emi) + 1000);
      const result = simulate(p, "invest");
      check(
        "Scheduled total paid and interest",
        near(loanTotal(result), months * emi) &&
          near(result.interest, months * emi - balance),
        l,
      );
      check("Scheduled debt-free month", result.debtFree === months, {
        balance,
        rate,
        months,
        residual: result.debt,
      });
    }

// A repeatable mix of payment orders, lock-ins, cash sources, taxes and market returns.
let seed = 20261228;
function draw(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 2 ** 32) * n);
}
const pick = (options) => options[draw(options.length)];
let rows = 0;
let betterSplit = 0;
for (let i = 0; i < 1000; i++) {
  const loans = Array.from({ length: 1 + draw(6) }, (_, index) =>
    loan(
      (1 + draw(200)) * 10000,
      draw(2401) / 100,
      pick([6, 12, 24, 36, 60, 120, 180]),
      {
        id: String(index),
        fee: pick([0, 1, 3, 5]),
        lock: pick([0, 1, 6, 18, 60]),
        taxRelief: pick([0, 10, 30]),
      },
    ),
  );
  const budget = Math.ceil(sum(loans.map(referenceEmi))) + draw(50000);
  const p = plan(loans, budget, {
    budgetSource: i % 2 ? "direct" : "income",
    salary: budget + 33000,
    expenses: 33000,
    infusion: pick([0, 5000, 50000, 500000]),
    lumpSum: 25000,
    emergency: 80000,
    cashReturn: 3,
    returns: pick([-50, -10, 0, 4, 8, 12, 18, 30]),
    investmentFee: pick([0, 0.5, 1.5]),
    gainsTax: pick([0, 10, 20, 30]),
  });
  const { results } = compare(p);
  if (results.length !== 4) throw Error("Unexpected rejection at case " + i);
  const paths = compareDecisions(p);
  for (const s of results) {
    rows += s.rows.length;
    const tag = { i, strategy: s.strategy };
    const scheduled = sum(loans.map((l) => l.balance));
    const up = s.upfront;
    check(
      "Principal + interest + fees reconciliation",
      near(loanTotal(s) + s.debt, scheduled + s.interest + s.fees),
      tag,
    );
    const cashOK =
      near(sum(up.payments) + up.invested, p.infusion) &&
      s.rows.every(
        (m) =>
          near(
            m.required + m.extra + m.fees + m.invested,
            budget + m.taxCredit,
          ) &&
          near(
            m.interest,
            sum(m.loans.map((l, j) => (l.opening * loans[j].rate) / 1200)),
          ) &&
          m.loans.every(
            (l, j) =>
              near(l.fee, (l.extra * loans[j].fee) / 100) &&
              (m.month > loans[j].lock || l.extra === 0) &&
              l.closing >= 0,
          ),
      );
    check("Every monthly cash flow, fee and lock-in", cashOK, tag);
    // Value each deposit to the endpoint directly, without a monthly portfolio loop.
    const gross = (1 + p.returns / 100) * (1 - p.investmentFee / 100);
    const deposits = [up.invested, ...s.rows.map((m) => m.invested)];
    const fv = sum(deposits.map((v, t) => v * gross ** ((p.horizon - t) / 12)));
    const afterTax = fv - (Math.max(0, fv - sum(deposits)) * p.gainsTax) / 100;
    const expected =
      afterTax + p.emergency + p.lumpSum * 1.03 ** (p.horizon / 12) - s.debt;
    check(
      "After-tax wealth from individual deposits",
      near(s.net, expected),
      tag,
    );
    const path = paths.find(
      (d) =>
        d.id ===
        { invest: "invest", avalanche: "repay-invest", split: "split" }[
          s.strategy
        ],
    );
    if (path)
      check(
        "Graph vs ledger, including month zero",
        near(sum(path.rows.map((r) => r.paid + r.fees)), loanTotal(s)) &&
          path.rows.every((r) =>
            near(r.liquid + p.emergency - r.debt, r.net),
          ) &&
          near(path.rows.at(-1).net, s.net),
        tag,
      );
  }
  const best = recommend(results, "wealth").pick;
  const split = results.find((s) => s.strategy === "split");
  if (split.net > best.net + 0.01) betterSplit++;
  check(
    "Wealth winner across all funded strategies",
    results.every((s) => s.fundingGap >= 1e-7 || s.net <= best.net + 0.005),
    i,
  );
}
console.log(
  "Mixed plans: 1000. Strategy-months:",
  rows,
  ". Split exceeds the wealth pick in",
  betterSplit,
  "plans.",
);

for (const rate of [0, 6, 12, 24])
  for (const balance of [1000, 5000, 9000]) {
    const due = balance * (1 + rate / 1200);
    const p = plan([loan(balance, rate, 1, { emi: 10000 })], due);
    check("Affordable last installment accepted", !compare(p).errors.length, {
      balance,
      rate,
      due,
      requested: cashFlow(p).emis,
    });
  }
for (const rate of [36, 60, 90, 120]) {
  const p = plan([loan(1000000, rate, 600)], 150000);
  const s = simulate(p, "invest");
  const timeline = loanPaymentTimeline(p.loans[0], p.start);
  const minimum = compareDecisions(p).find((d) => d.id === "minimum");
  check(
    "High-rate 600-month residual below half a paisa",
    near(s.debt, 0) &&
      s.debtFree === 600 &&
      minimum.debtFree === 600 &&
      timeline.remaining === 0 &&
      near(timeline.totalPaid, 600 * referenceEmi(p.loans[0])),
    {
      rate,
      debt: s.debt,
    },
  );
  console.log(
    "600 months at",
    rate,
    "%: remaining",
    s.debt,
    "payoff",
    s.debtFree,
  );
}
const tiny = loan(100000, 1e-13, 12);
check(
  "Very small positive rate",
  near(payment(tiny), referenceEmi(tiny)),
  String(payment(tiny)),
);
const maxPlan = plan(
  Array.from({ length: 20 }, (_, id) =>
    loan(100000, 6, 600, { id: String(id) }),
  ),
  25000,
);
check(
  "20 loans x 600 months",
  compare(maxPlan).results.every(
    (s) => s.rows.length === 600 && Number.isFinite(s.net) && near(s.debt, 0),
  ),
  maxPlan.horizon,
);
const tied = plan([loan(100000, 0, 12, { fee: 5 })], 8500, {
  investmentFee: 0.5,
});
const choices = compare(tied).results;
const { pick: chosen, invest } = recommend(choices, "debt");
check(
  "Debt priority avoids a fee when payoff dates tie",
  chosen.debtFree !== invest.debtFree || chosen.fees <= invest.fees,
  {
    month: chosen.debtFree,
    fees: chosen.fees,
    netDifference: invest.net - chosen.net,
  },
);
// Targeted reproductions for the report, kept separate from the sweep counts.
const home = plan([loan(3000000, 9, 240)], 30000);
const scheduled = simulate(home, "invest");
check(
  "20-year mortgage closes on time",
  scheduled.debtFree === 240 && scheduled.debt === 0,
  scheduled.debtFree,
);
console.log("20-year payoff", {
  actual: scheduled.debtFree,
  expected: 240,
  residual: scheduled.debt,
});
const rounded = plan([loan(500000, 9, 60)], 10379);
check(
  "A real fractional shortfall stays visible",
  compare(rounded).errors.length > 0 &&
    near(cashFlow(rounded).fundingGap, 0.18) &&
    !compare({ ...rounded, repaymentBudget: 10380 }).errors.length,
  cashFlow(rounded),
);
console.log("Displayed whole-rupee budget", {
  emi: cashFlow(rounded).emis,
  gap: cashFlow(rounded).fundingGap,
  blocked: !!compare(rounded).errors.length,
});
const mixed = plan(
  [loan(300000, 30, 60), loan(1000000, 6, 120, { id: "home" })],
  30000,
);
const paths = compare(mixed).results;
const best = recommend(paths, "wealth").pick;
check(
  "Mixed-rate split wins",
  best.strategy === "split" && near(best.net, 2893672.43),
  best.strategy,
);
console.log("Mixed-rate case", {
  pick: best.strategy,
  net: Object.fromEntries(paths.map((s) => [s.strategy, s.net])),
});
for (const [label, record] of checks)
  console.log(label, JSON.stringify(record));
if ([...checks.values()].some((r) => r.failed)) process.exitCode = 1;
