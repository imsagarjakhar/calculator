const assert = require("node:assert/strict");
const { projectPlan } = require("./growth-engine");
const base = {
  product: "FD",
  initial: 100000,
  annual: 0,
  compound: 1,
  maturity: "renew",
  term: 1,
  years: 2,
  rate: 10,
  monthly: 0,
  stepup: 0,
  goal: 1e8,
  inflation: 5,
};
const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + " vs " + expected);
const event = {
  name: "Tuition",
  amount: 10000,
  year: 1,
  month: 12,
  enabled: true,
  inflate: false,
};
for (const [maturity, total, cash] of [
  ["renew", 121000, 0],
  ["principal", 120000, 20000],
  ["cash", 110000, 110000],
]) {
  const out = projectPlan({ ...base, maturity });
  near(out.balance, total);
  near(out.cash, cash);
  near(out.total, 100000);
}
near(projectPlan({ ...base, compound: 4 }).balance, 100000 * 1.025 ** 8);
near(projectPlan({ ...base, annual: 20000 }).balance, 143000);
const added = [
  { year: 2, month: 1, amount: 10000, rate: 8, term: 1 },
  { year: 2, month: 1, amount: 5000, rate: 6, term: 2 },
];
const out = projectPlan(base, added, [event]);
near(out.balance, 126100);
near(out.expensePaid, 10000);
near(out.baseline, 110000);
near(out.total, 115000);
near(out.deposits.reduce((sum, d) => sum + d.value, 0) + out.cash, out.balance);
near(
  projectPlan(
    { ...base, maturity: "principal" },
    [],
    [{ ...event, amount: 15000 }],
  ).balance,
  104500,
);
near(
  projectPlan({ ...base, maturity: "cash" }, added, [{ ...event, year: 2 }])
    .balance,
  116100,
);
near(projectPlan(base, [{ ...added[0], month: 7, rate: 21 }]).balance, 132000);
assert.throws(() => projectPlan(base, [{ ...added[0], term: 0 }]));
for (const product of ["FD", "Gold", "MF"]) {
  const settings = { ...base, compound: 12, product, annual: 0, rate: 0 };
  const plan = projectPlan(
    settings,
    [],
    [
      { ...event, inflate: true },
      { ...event, amount: 100000, year: 2 },
      { ...event, enabled: false },
    ],
  );
  near(plan.balance, 0);
  near(plan.expensePaid, 100000);
  near(plan.expenseShortfall, 10500);
  near(plan.months[11].balance, 89500);
  near(
    projectPlan({ ...settings, rate: 12 }, [], [event]).balance,
    (100000 * 1.01 ** 12 - 10000) * 1.01 ** 12,
  );
}
near(
  projectPlan({ ...base, product: "Gold", annual: 1000, rate: 12 }).balance,
  100000 * 1.01 ** 24 + 1000 * 1.01 ** 12,
);
near(
  projectPlan({ ...base, product: "MF", monthly: 1000, stepup: 10, rate: 0 })
    .balance,
  125200,
);
console.log("Growth products, FD renewals and expenses passed");
