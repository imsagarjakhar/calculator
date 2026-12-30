import { useId, useState, type CSSProperties } from "react";
import { lessonTimeline } from "../content/financeBasics";
import { currencyMoney, exactMoney, useCurrency } from "../runtime/currency";
import "../styles/investment-hero.css";

function Control({
  label,
  value,
  min,
  max,
  step = 1,
  limit,
  format,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  limit: number;
  format: (n: number) => string;
  change: (n: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [rangeMax, setRangeMax] = useState(Math.max(max, value));
  const decimal = step < 1;
  const valid = (text: string) =>
    (decimal ? /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/ : /^\d+$/).test(text) &&
    Number(text) >= min &&
    Number(text) <= limit;
  const invalid = draft !== null && !valid(draft);
  const ceiling = Math.max(value, rangeMax);
  function edit(text: string) {
    const raw = text.trim().replace(/,/g, "");
    setDraft(raw);
    if (valid(raw)) change(Number(raw));
  }
  return (
    <div className="inv-control">
      <label htmlFor={id}>{label}</label>
      <div className="inv-entry">
        <input
          id={id}
          type="text"
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          value={draft ?? String(value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? id + "-error" : undefined}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => edit(event.target.value)}
          onBlur={() => {
            setDraft(null);
            setRangeMax(Math.max(max, value));
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !invalid) event.currentTarget.blur();
          }}
        />
        <span aria-hidden="true">{format(value)}</span>
      </div>
      {invalid && (
        <small id={id + "-error"} role="status">
          {decimal ? "Use up to two decimals" : "Enter a whole number"} from{" "}
          {format(min)} to {format(limit)}. Showing {format(value)}.
        </small>
      )}
      <input
        aria-label={"Adjust " + label.toLowerCase()}
        type="range"
        min={min}
        max={ceiling}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={
          {
            "--progress": ((value - min) / (ceiling - min)) * 100 + "%",
          } as CSSProperties
        }
        onChange={(e) => change(+e.target.value)}
      />
    </div>
  );
}

export type PlanMode = "sip" | "swp";

export function InvestmentHero({
  mode,
  setMode,
}: {
  mode: PlanMode;
  setMode: (mode: PlanMode) => void;
}) {
  const currency = useCurrency();
  const gradientId = useId();
  const [month, setMonth] = useState<number | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [deposit, setDeposit] = useState(1000),
    [capital, setCapital] = useState(100000),
    [withdrawal, setWithdrawal] = useState(1000);
  const [years, setYears] = useState(10),
    [rate, setRate] = useState(8);
  const sip = mode === "sip";
  const money = (amount: number) => currencyMoney(amount, currency);
  const { rows } = lessonTimeline(mode, {
    amount: sip ? deposit : capital,
    withdrawal,
    years,
    rate,
  });
  const end = rows[rows.length - 1],
    peak = Math.max(1, ...rows.map((row) => row.balance));
  const tick = 10 ** Math.floor(Math.log10(peak / 4));
  const scale = 4 * tick * Math.ceil(peak / (4 * tick));
  const height = (v: number) => 100 * (1 - v / scale);
  const path = rows
    .map(
      ({ month, balance }, i) =>
        (i ? "L" : "M") +
        ((400 * month) / end.month).toFixed(2) +
        " " +
        height(balance).toFixed(2),
    )
    .join(" ");
  const refLine = sip
    ? "M0 100 L400 " + height(end.added)
    : "M0 " + height(capital) + " H400";
  const selected = rows[month ?? end.month] ?? end;
  const readout =
    (selected.month ? "Month " + selected.month : "Today") +
    " · " +
    exactMoney(selected.balance, currency);
  const formatter = new Intl.NumberFormat(
    currency === "INR" ? "en-IN" : "en-US",
    { notation: "compact", maximumFractionDigits: 2 },
  );
  const steps = years % 5 === 0 ? 5 : 4;
  const depleted = sip ? undefined : rows.find((row) => row.balance === 0);
  const gains = end.balance + end.withdrawn - end.added;
  function reset() {
    setMonth(null);
    setDeposit(1000);
    setCapital(100000);
    setWithdrawal(1000);
    setYears(10);
    setRate(8);
    setResetKey((k) => k + 1);
  }
  return (
    <section className="investment-hero" aria-label="SIP and SWP calculator">
      <div className="inv-results">
        <div className="inv-balance">
          <div>
            <p>{sip ? "Projected value" : "Projected balance"}</p>
            <strong title={exactMoney(end.balance, currency)}>
              {money(end.balance)}
            </strong>
          </div>
          <div className="mid-period">
            {[5, 10, 20, 30].map((y) => (
              <button
                type="button"
                key={y}
                aria-label={y + " years"}
                aria-pressed={years === y}
                onClick={() => setYears(y)}
              >
                {y}Y
              </button>
            ))}
          </div>
        </div>
        <div className="inv-chart">
          <div className="inv-scale" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((i) => (
              <span key={i}>{formatter.format((i * scale) / 4)}</span>
            ))}
          </div>
          <div className="inv-plot">
            <svg
              viewBox="0 0 400 100"
              preserveAspectRatio="none"
              role="img"
              aria-label={`Projected balance from ${money(rows[0].balance)} to ${money(end.balance)} over ${years} years. Dashed line shows ${sip ? "contributions" : "starting balance"}.`}
            >
              <defs>
                <linearGradient id={gradientId} x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".3" />
                  <stop
                    offset="1"
                    stopColor="currentColor"
                    stopOpacity=".015"
                  />
                </linearGradient>
              </defs>
              <path
                stroke="var(--studio-rule)"
                fill="none"
                strokeDasharray="4 5"
                d="M0 0H400M0 25H400M0 50H400M0 75H400M0 100H400"
              />
              <path
                d={path + " L400 100H0Z"}
                fill={"url(#" + gradientId + ")"}
              />
              <path
                d={refLine}
                fill="none"
                stroke="var(--chart-teal)"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <span
              className="inv-point"
              style={{
                left: (100 * selected.month) / end.month + "%",
                top: height(selected.balance) + "%",
              }}
            />
            <input
              type="range"
              min={0}
              max={end.month}
              value={selected.month}
              aria-label="Balance by month"
              aria-valuetext={readout}
              onFocus={() => setMonth(end.month)}
              onChange={(e) => setMonth(+e.target.value)}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setMonth(
                  Math.max(
                    0,
                    Math.min(
                      end.month,
                      Math.round(
                        ((e.clientX - rect.left) * end.month) / rect.width,
                      ),
                    ),
                  ),
                );
              }}
              onPointerLeave={(event) => {
                if (!event.currentTarget.matches(":focus-visible"))
                  setMonth(null);
              }}
              onBlur={() => setMonth(null)}
            />
            {month !== null && (
              <div
                className="inv-readout"
                style={
                  selected.month > end.month / 2 ? { left: 0 } : { right: 0 }
                }
              >
                {readout}
              </div>
            )}
          </div>
          <div className="inv-axis">
            {Array.from({ length: steps + 1 }, (_, i) => (
              <span key={i}>
                {!i
                  ? "Today"
                  : years < 4
                    ? (i * end.month) / steps + "m"
                    : (years * i) / steps + "y"}
              </span>
            ))}
          </div>
        </div>
        <div className="inv-summary">
          {sip && end.balance > 0 && (
            <span
              className="inv-ring"
              aria-hidden="true"
              style={
                {
                  "--share": (100 * end.added) / end.balance + "%",
                } as CSSProperties
              }
            />
          )}
          <div>
            <span>{sip ? "Invested" : "Withdrawn"}</span>
            <b title={exactMoney(sip ? end.added : end.withdrawn, currency)}>
              {money(sip ? end.added : end.withdrawn)}
            </b>
          </div>
          <div>
            <span>Est. gains</span>
            <b title={exactMoney(gains, currency)}>{money(gains)}</b>
          </div>
        </div>
        {depleted && (
          <p role="status" className="inv-note">
            Funds run out in month {depleted.month}.
          </p>
        )}
      </div>
      <div className="inv-inputs">
        <div className="mid-settings">
          <div className="inv-mode" role="group" aria-label="Calculation type">
            {(["sip", "swp"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="inv-reset" onClick={reset}>
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 11a8 8 0 1 1 1 6M4 4v7h7" />
            </svg>
            Reset
          </button>
        </div>
        <div className="inv-controls" key={resetKey}>
          {!sip && (
            <Control
              label="Starting balance"
              value={capital}
              min={1}
              max={1000000}
              limit={999999999999}
              format={money}
              change={setCapital}
            />
          )}
          <Control
            key={mode}
            label={sip ? "Monthly investment" : "Monthly withdrawal"}
            value={sip ? deposit : withdrawal}
            min={0}
            max={20000}
            limit={999999999999}
            format={money}
            change={sip ? setDeposit : setWithdrawal}
          />
          <Control
            label="Annual return"
            value={rate}
            min={0}
            max={20}
            step={0.01}
            limit={100}
            format={(n) => n + "%"}
            change={setRate}
          />
          <Control
            label="Time period"
            value={years}
            min={1}
            max={40}
            limit={100}
            format={(n) => n + (n === 1 ? " year" : " years")}
            change={setYears}
          />
        </div>
      </div>
    </section>
  );
}
