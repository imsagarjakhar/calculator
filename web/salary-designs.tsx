import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  calculateBudget,
  initialBudget,
  monthlyReserve,
  type Budget,
} from "../src/budget/model";
import "./salary-designs.css";
import { BillsShortcut, UpcomingBills } from "../src/components/UpcomingBills";
import { BillOccurrence } from "../src/components/BillOccurrence";

const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const names = ["Guided steps", "Budget dashboard", "Goal first"];
const sample = {
  ...initialBudget,
  salary: 80000,
  goalName: "Buy a car",
  goalAmount: 2500000,
  goalSaved: 150000,
  goalMonths: 48,
};
const colors = ["#84baff", "#ffbe78", "#bb9afc", "#61d4c5", "#b5ed6e"];
const tabs = ["Income", "Spending", "Bills", "Safety net", "Goal"];
const questions = [
  "What comes in each month?",
  "Where does your salary go?",
  "Which bills are coming up?",
  "How long could you cover essentials?",
  "What are you saving for?",
];
const hints = [
  "Use the amount that lands in your account after tax.",
  "Enter monthly amounts. Keep upcoming bills separate.",
  "Reserve a little each month for your next payment.",
  "Choose the costs you’d keep paying if your income stopped.",
  "Use the monthly amount left after bills and emergency savings.",
];
const paths = [
  "M3 7h18v13H3zM3 7l13-4v4M15 12h6v4h-6z",
  "M3 6h18l-2 14H5zM8 9V6a4 4 0 018 0v3",
  "M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 5h5",
  "M12 2l8 4v6q0 6-8 10-8-4-8-10V6zM8 12l3 3 5-6",
  "M12 3a9 9 0 109 9M12 7a5 5 0 105 5M12 12l9-9m-5 1v4h4",
];
function Icon({ i }: { i: number }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      aria-hidden="true"
    >
      <path d={paths[i]} />
    </svg>
  );
}
function Field({
  label,
  value,
  change,
  unit = "₹",
  min = 0,
  max = 1e9,
}: {
  label: string;
  value: number;
  change: (n: number) => void;
  unit?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      {label}
      <span>
        <small>{unit}</small>
        <input
          aria-label={label}
          type="number"
          value={value || ""}
          min={min}
          max={max}
          placeholder="0"
          onWheel={(e) => e.currentTarget.blur()}
          onChange={(e) =>
            change(Math.min(max, Math.max(min, Number(e.target.value))))
          }
        />
      </span>
    </label>
  );
}
function App() {
  const [design, pick] = useState(
    Number(new URLSearchParams(location.search).get("design")) || 1,
  );
  const [p, set] = useState<Budget>(sample),
    [tab, go] = useState(design === 3 ? 4 : design === 2 ? 1 : 0),
    [more, expand] = useState(false);
  const r = calculateBudget(p),
    m = r.goalReachedMonth;
  const now = new Date(),
    date =
      m === null
        ? "Beyond 50 years"
        : m === 0
          ? "Funded now"
          : new Date(
              now.getFullYear(),
              now.getMonth() + m,
              1,
            ).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const rate =
    r.savingsRate === null ? "—" : Number(r.savingsRate.toFixed(1)) + "%";
  const update = (key: keyof Budget, n: number) => set({ ...p, [key]: n });
  const costs = [
    r.needs,
    r.wants,
    r.bills + p.buffer,
    p.emergencyMonthly,
    r.monthlyInvestment,
  ];
  const total = costs.reduce((a, b) => a + b, 0) || 1;
  const shares = costs.map((v) => (v / total) * 100);
  const parts = [
    "Essentials",
    "Lifestyle",
    "Bills & buffer",
    "Emergency fund",
    "Investment",
  ];
  const totals = [
    r.income,
    r.needs + r.wants,
    r.bills,
    p.emergencyMonthly,
    p.goalAmount,
  ];
  const free = r.available < 0 ? "Monthly shortfall" : "Available to invest";
  const navigate = (i: number) => {
    go(i);
    expand(false);
    window.scrollTo(0, 0);
  };
  const changeMode = (i: number) => {
    pick(i);
    navigate([0, 1, 4][i - 1]);
    history.replaceState(null, "", "?design=" + i);
  };
  const field = (
    key: keyof Budget,
    label: string,
    unit = "₹",
    min = 0,
    max = 1e9,
  ) => (
    <Field
      label={label}
      value={Number(p[key] ?? r.annualInflation)}
      change={(n) => update(key, unit === "mo" ? Math.floor(n) : n)}
      unit={unit}
      min={min}
      max={max}
    />
  );
  const bar = (
    <div className="bar">
      {shares.map((w, i) => (
        <span key={i} style={{ width: w + "%", background: colors[i] }} />
      ))}
    </div>
  );
  const rows = (
    <div className="rows">
      {parts.map((name, i) => (
        <div key={i}>
          <i style={{ background: colors[i] }} />
          {name}
          <b>{money(costs[i])}</b>
        </div>
      ))}
    </div>
  );
  const percent = (
    <div className="status">
      {r.remainder < 0
        ? "Over budget by " + money(-r.remainder)
        : r.income === 0
          ? "Enter your income"
          : rate +
            " saved · " +
            (r.savingsGap > 0
              ? money(r.savingsGap) + " below 20%"
              : "Meets 20% guideline")}
    </div>
  );
  const summary = (
    <aside>
      <small>MONTHLY BREAKDOWN</small>
      <h2>{money(r.income)}</h2>
      {bar}
      {rows}
      {percent}
    </aside>
  );
  const graphMax = Math.max(
    1,
    p.goalAmount,
    ...r.goalProjection.map((v) => v.corpus),
  );
  const y = (v: number) => 156 - (143 * v) / graphMax;
  const graph = (
    <div className="graph">
      <svg
        viewBox="0 0 420 166"
        role="img"
        aria-label="Projected investment balance and purchasing power over the selected timeline"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((a) => (
          <path
            key={a}
            d={"M0 " + (156 - 143 * a) + "H420"}
            stroke="#354359"
            strokeDasharray="3 5"
          />
        ))}
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="#b5ed6e" stopOpacity=".23" />
            <stop offset="1" stopColor="#b5ed6e" stopOpacity="0" />
          </linearGradient>
        </defs>
        {(["corpus", "realValue"] as const).map((key, i) => {
          const points = r.goalProjection
            .map((v) => (v.month * 414) / p.goalMonths + "," + y(v[key]))
            .join(" ");
          return (
            <g key={key}>
              {!i && (
                <polygon
                  points={"0,156 " + points + " 414,156"}
                  fill="url(#fill)"
                />
              )}
              <polyline
                points={points}
                stroke={i ? "#76cfff" : "#b5ed6e"}
                strokeWidth="3"
                strokeDasharray={i ? "6 5" : undefined}
                fill="none"
              />
              <circle
                cx="414"
                cy={y(r.goalEnd[key])}
                r="4"
                fill={i ? "#76cfff" : "#b5ed6e"}
              />
            </g>
          );
        })}
        <path
          d={"M0 " + y(p.goalAmount) + "H420"}
          stroke="#ffbe78"
          strokeDasharray="6 6"
        />
      </svg>
      <div className="ends">
        <span>Today</span>
        <span>Month {p.goalMonths}</span>
      </div>
      <div className="legend">
        <span>
          Projected<b>{money(r.goalEnd.corpus)}</b>
        </span>
        <span>
          Today’s money<b>{money(r.goalEnd.realValue)}</b>
        </span>
        <span>
          Goal<b>{money(p.goalAmount)}</b>
        </span>
      </div>
    </div>
  );
  const form = (
    <div className="form">
      {tab === 0 && (
        <>
          <div className="fields">
            {field("salary", "Take-home salary")}
            {field("otherIncome", "Other income")}
            {field("buffer", "Cash buffer · optional")}
          </div>
          <p className="tip">
            Leave the buffer at zero if you already include surprises in
            Miscellaneous.
          </p>
        </>
      )}
      {tab === 1 && (
        <>
          <BillsShortcut total={money(r.bills)} open={() => navigate(2)} />
          <div className="fields">
            {p.expenses.slice(more ? 6 : 0, more ? 10 : 6).map((e) => (
              <Field
                key={e.id}
                label={e.name}
                value={e.planned}
                change={(n) =>
                  set({
                    ...p,
                    expenses: p.expenses.map((a) =>
                      a.id === e.id ? { ...e, planned: n } : a,
                    ),
                  })
                }
              />
            ))}
          </div>
          <button className="text" onClick={() => expand(!more)}>
            {more
              ? "← Back to essentials"
              : "Family, lifestyle & miscellaneous →"}
          </button>
        </>
      )}
      {tab === 2 && (
        <>
          <UpcomingBills
            bills={p.bills}
            change={(bills) => set({ ...p, bills })}
            total={r.bills}
            money={money}
          >
            {(bill, index, save) => (
              <>
                <label className="field bill-title">
                  Bill name
                  <span>
                    <input
                      aria-label="Bill name"
                      maxLength={80}
                      placeholder={"Bill " + (index + 1)}
                      value={bill.name}
                      onChange={(e) => save({ ...bill, name: e.target.value })}
                    />
                  </span>
                </label>
                <div className="fields">
                  <BillOccurrence bill={bill} onChange={save} />
                  {(["amount", "reserved", "months"] as const).map((k, i) => (
                    <Field
                      key={k}
                      label={
                        [
                          "Next payment",
                          "Already reserved",
                          "Months until due",
                        ][i]
                      }
                      value={bill[k]}
                      unit={i === 2 ? "mo" : "₹"}
                      min={i === 2 ? 1 : 0}
                      change={(n) =>
                        save({
                          ...bill,
                          [k]: k === "months" ? Math.floor(n) : n,
                        })
                      }
                    />
                  ))}
                </div>
                <p className="tip">
                  Set aside{" "}
                  <b>
                    {money(
                      monthlyReserve(bill.amount, bill.reserved, bill.months),
                    )}
                  </b>{" "}
                  each month for this bill.
                  {!!bill.intervalMonths && (
                    <>
                      {" "}
                      After payment, reserve{" "}
                      {money(bill.amount / bill.intervalMonths)} per month.
                    </>
                  )}
                </p>
              </>
            )}
          </UpcomingBills>
        </>
      )}
      {tab === 3 && (
        <>
          <div className="fields">
            {field("emergencyMonthly", "Save each month")}
            {field("emergencySaved", "Saved so far")}
            {field("emergencyMonths", "Months of coverage", "mo", 1, 120)}
          </div>
          <div className="chips">
            {p.expenses.slice(0, 6).map((e, i) => (
              <button
                aria-pressed={r.emergencyCosts[i].selected}
                key={e.id}
                onClick={() =>
                  set({
                    ...p,
                    expenses: p.expenses.map((a) =>
                      a.id === e.id
                        ? {
                            ...e,
                            emergencyCover: !r.emergencyCosts[i].selected,
                          }
                        : a,
                    ),
                  })
                }
              >
                {r.emergencyCosts[i].selected ? "✓ " : "+ "}
                {e.name}
              </button>
            ))}
          </div>
          <p className="tip">
            Target {money(r.emergencyTarget)} ·{" "}
            {r.emergencyTime === null
              ? "Set a monthly deposit"
              : r.emergencyTime + " months to save"}
          </p>
        </>
      )}
      {tab === 4 && (
        <>
          <div className="fields">
            {field("goalAmount", "Car budget")}
            {field("goalSaved", "Already saved")}
            <Field
              label="Target timeline"
              unit="mo"
              min={1}
              max={600}
              value={p.goalMonths}
              change={(n) => update("goalMonths", Math.floor(n))}
            />
            {field("annualReturn", "Annual return", "%", 0, 100)}
            {field("annualInflation", "Inflation", "%", 0, 20)}
            {field("goalStepUp", "Annual step-up", "%", 0, 100)}
          </div>
        </>
      )}
    </div>
  );
  const move = (
    <div className="move">
      <button disabled={!tab} onClick={() => navigate(tab - 1)}>
        ← Back
      </button>
      <button className="primary" onClick={() => navigate(tab + 1)}>
        {tab === 4 ? "Review plan" : "Next · " + tabs[tab + 1]} →
      </button>
    </div>
  );
  const menu = tabs.map((t, i) => (
    <button aria-pressed={tab === i} key={t} onClick={() => navigate(i)}>
      <Icon i={i} />
      <span>{t}</span>
      <b>{money(totals[i])}</b>
    </button>
  ));
  const title = (
    <>
      <h2>{questions[tab]}</h2>
      <p>{hints[tab]}</p>
    </>
  );
  const late = p.goalAmount > 0 && (m === null || m > p.goalMonths);
  const forecast = (
    <div className={late ? "forecast late" : "forecast"}>
      <small>BUY A CAR · ESTIMATED DATE</small>
      <h2>{date}</h2>
      {late && (
        <strong>
          {m === null
            ? "Review your savings plan."
            : "You need more time. " +
              (m - p.goalMonths) +
              (m - p.goalMonths === 1 ? " extra month." : " extra months.")}
        </strong>
      )}
      <p>
        {m !== null
          ? m + " months at the selected return"
          : "Review your monthly investment"}{" "}
        · {money(r.monthlyInvestment)}/mo
      </p>
      {graph}
    </div>
  );
  return (
    <main className={"v" + design}>
      <header>
        <b>
          <i />
          Financial AI Planner
        </b>
        <nav>
          {names.map((name, i) => (
            <button
              key={name}
              aria-label={name}
              aria-pressed={design === i + 1}
              onClick={() => changeMode(i + 1)}
            >
              {i + 1} <span>{name}</span>
            </button>
          ))}
        </nav>
        <button
          onClick={() => {
            set(sample);
            navigate(design === 3 ? 4 : design === 2 ? 1 : 0);
          }}
        >
          ↺ Reset
        </button>
      </header>
      <div className="top">
        <h1>Salary planning</h1>
        <span>Interactive preview · Sample plan · INR</span>
      </div>
      {tab === 5 ? (
        <div className="split">
          <article>
            {forecast}
            <button className="primary" onClick={() => navigate(0)}>
              Edit my plan
            </button>
          </article>
          {summary}
        </div>
      ) : design === 1 ? (
        <>
          <div className="steps">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                onClick={() => navigate(i)}
              >
                <em>{i + 1}</em>
                {t}
              </button>
            ))}
          </div>
          <div className="split">
            <article>
              <small>STEP 0{tab + 1} / 05</small>
              {title}
              {form}
              {move}
            </article>
            {summary}
          </div>
        </>
      ) : design === 2 ? (
        <div className="dash">
          <section>
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(" +
                  shares
                    .map(
                      (w, i) =>
                        colors[i] +
                        " " +
                        shares.slice(0, i).reduce((a, b) => a + b, 0) +
                        "% " +
                        shares.slice(0, i + 1).reduce((a, b) => a + b, 0) +
                        "%",
                    )
                    .join(",") +
                  ")",
              }}
            >
              <div>
                <small>{free}</small>
                <h2>{money(Math.abs(r.available))}</h2>
              </div>
            </div>
            {rows}
            {percent}
          </section>
          <div className="menu">
            {menu}
            <button className="primary" onClick={() => navigate(5)}>
              Review plan →
            </button>
          </div>
          <article>
            {title}
            {form}
            <div className="subtotal">
              <span>
                {tabs[tab]} · {tab === 4 ? "Estimated date" : "Monthly total"}
              </span>
              <b>{tab === 4 ? date : money(totals[tab])}</b>
            </div>
          </article>
        </div>
      ) : (
        <>
          <div className="goal">
            <section>
              {forecast}
              <div className="tune">
                <label>
                  Try a different rent <b>{money(p.expenses[0].planned)}</b>
                  <input
                    aria-label="Try a different rent"
                    type="range"
                    step="500"
                    min="0"
                    max={Math.max(p.salary, p.expenses[0].planned, 500)}
                    value={p.expenses[0].planned}
                    onChange={(e) =>
                      set({
                        ...p,
                        expenses: p.expenses.map((a, i) =>
                          i ? a : { ...a, planned: +e.target.value },
                        ),
                      })
                    }
                  />
                </label>
              </div>
            </section>
            <article>
              <div className="mini">{[4, 0, 1, 2, 3].map((i) => menu[i])}</div>
              {title}
              {form}
              <button className="primary" onClick={() => navigate(5)}>
                See full breakdown →
              </button>
            </article>
          </div>
        </>
      )}
      <footer>
        <span>
          {
            [
              "Follow the steps or jump ahead.",
              "Choose any category to edit it.",
              "Adjust rent and watch the goal date change.",
            ][design - 1]
          }
        </span>
        <span>Illustrative returns · Changes stay in this preview</span>
      </footer>
    </main>
  );
}
const n = Number(new URLSearchParams(location.search).get("design"));
if (![1, 2, 3].includes(n)) history.replaceState(null, "", "?design=1");
createRoot(document.getElementById("root")!).render(<App />);
