import { useEffect, useId, useRef, useState } from "react";
import type { projectSavings } from "../budget/model";
import { periodLabel } from "../budget/periodLabel";

type Row = ReturnType<typeof projectSavings>[number];
export function BudgetGrowthChart({
  rows,
  deadline,
  arrival,
  flatRows,
  goal,
  currency,
  money,
  stepUp,
}: {
  rows: (Row & { realValue: number })[];
  deadline: number;
  arrival: number | null;
  flatRows: Row[];
  goal: number;
  currency: string;
  money: (value: number) => string;
  stepUp: number;
}) {
  const id = useId();
  const chart = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const element = chart.current;
    if (!element) return;
    const measure = () =>
      setWidth(
        Math.max(240, Math.round(element.getBoundingClientRect().width)),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [explore, setExplore] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const dismiss = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(dismiss.current), []);
  const months = rows.length - 1;
  const ticks = [
    ...new Set(
      (width < 300 ? [0, 1] : width < 500 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((fraction) =>
        Math.round(months * fraction),
      ),
    ),
  ];
  const active = rows[Math.min(explore ?? months, months)];
  function inspect(svg: SVGSVGElement, clientX: number) {
    window.clearTimeout(dismiss.current);
    const bounds = svg.getBoundingClientRect();
    const localX = ((clientX - bounds.left) / bounds.width) * width;
    const month = Math.round(((localX - 76) / (width - 92)) * months);
    setExplore(Math.max(0, Math.min(months, month)));
    setInspecting(true);
  }
  const today = new Date();
  const date = new Date(
    today.getFullYear(),
    today.getMonth() + active.month,
    1,
  ).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const max =
    Math.max(
      goal,
      ...rows.map((row) => Math.max(row.corpus, row.invested)),
      1,
    ) * 1.1;
  const x = (month: number) => 76 + (month / months) * (width - 92);
  const y = (value: number) => 242 - (value / max) * 212;
  const path = <T extends Row>(data: T[], value: (row: T) => number) =>
    data
      .map(
        (row, index) =>
          `${index ? "L" : "M"}${x(row.month).toFixed(2)},${y(value(row)).toFixed(2)}`,
      )
      .join(" ");
  const compact = (value: number) =>
    new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  return (
    <figure className="budget-growth-chart">
      <div className="budget-growth-chart-heading">
        <h3>Your money over time</h3>
        <span>
          Hover, tap or drag · {periodLabel(months)} · {currency}
        </span>
      </div>
      <div className="budget-plot">
        <svg
          ref={chart}
          onPointerDown={(event) => {
            if (!event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            inspect(event.currentTarget, event.clientX);
          }}
          onPointerMove={(event) => {
            if (event.isPrimary) inspect(event.currentTarget, event.clientX);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setInspecting(false);
          }}
          onPointerCancel={() => setInspecting(false)}
          onPointerUp={(event) => {
            if (event.pointerType === "touch")
              dismiss.current = window.setTimeout(
                () => setInspecting(false),
                2500,
              );
          }}
          viewBox={`0 0 ${width} 282`}
          role="img"
          aria-labelledby={`${id}-title ${id}-description`}
        >
          <title
            id={`${id}-title`}
          >{`Investment growth over ${periodLabel(months)}`}</title>
          <desc id={`${id}-description`}>
            After {periodLabel(months)}, {money(rows[months].invested)} contributed
            including existing savings, {money(rows[months].corpus)} projected
            balance, worth {money(rows[months].realValue)} in today’s money.
            {goal > 0 ? ` Goal ${money(goal)}.` : ""} Explore individual months
            using the slider below.
          </desc>
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1="76"
                x2={width - 16}
                y1={y(max * fraction)}
                y2={y(max * fraction)}
                className="budget-growth-grid"
              />
              <text x="66" y={y(max * fraction) + 4} textAnchor="end">
                {compact(max * fraction)}
              </text>
            </g>
          ))}
          {ticks.map((month) => (
            <text key={month} x={x(month)} y="270" textAnchor={month === months ? "end" : "middle"}>
              {periodLabel(month, width < 900)}
            </text>
          ))}
          {goal > 0 && (
            <line
              x1="76"
              x2={width - 16}
              y1={y(goal)}
              y2={y(goal)}
              className="budget-growth-goal"
            />
          )}
          {goal > 0 && deadline < months && (
            <line
              x1={x(deadline)}
              x2={x(deadline)}
              y1="26"
              y2="242"
              className="budget-deadline"
            />
          )}
          <path
            d={path(rows, (row) => row.invested)}
            className="budget-growth-contributed"
          />
          {stepUp > 0 && (
            <path
              d={path(flatRows, (row) => row.corpus)}
              className="budget-growth-flat"
            />
          )}
          <path
            d={path(rows, (row) => row.corpus)}
            className="budget-growth-value"
          />
          <path
            d={path(rows, (row) => row.realValue)}
            className="budget-growth-real"
          />
          {arrival !== null && (
            <circle
              cx={x(arrival)}
              cy={y(rows[arrival].corpus)}
              r="7"
              fill="none"
              stroke="#ffbd69"
              strokeWidth="2"
            />
          )}
          <line
            x1={x(active.month)}
            x2={x(active.month)}
            y1="30"
            y2="242"
            className="budget-growth-cursor"
          />
          <circle
            cx={x(active.month)}
            cy={y(active.corpus)}
            r="5"
            className="budget-growth-dot"
          />
          <circle
            cx={x(active.month)}
            cy={y(active.realValue)}
            r="3.5"
            className="budget-real-dot"
          />
          {inspecting && (
            <circle
              cx={x(active.month)}
              cy={y(active.invested)}
              r="3"
              fill="#93b9e5"
            />
          )}
        </svg>
        {inspecting && (
          <div
            aria-hidden="true"
            className="budget-plot-tip"
            style={x(active.month) > width / 2 ? { left: 4 } : { right: 4 }}
          >
            <strong>
              {date} · {periodLabel(active.month)}
            </strong>
            <span>
              Projected <b>{money(active.corpus)}</b>
            </span>
            <span>
              Contributed <b>{money(active.invested)}</b>
            </span>
            <span>
              Today’s money <b>{money(active.realValue)}</b>
            </span>
            {stepUp > 0 && (
              <span>
                Without step-up <b>{money(flatRows[active.month].corpus)}</b>
              </span>
            )}
          </div>
        )}
      </div>
      {goal > 0 && (
        <div className="budget-milestones">
          <span>
            Deadline · {periodLabel(deadline)} · {money(rows[deadline].corpus)}
          </span>
          {arrival !== null && (
            <span>
              Goal reached · {periodLabel(arrival)} · {money(rows[arrival].corpus)}
            </span>
          )}
        </div>
      )}
      <div className="budget-growth-legend">
        <span>
          <i />
          Projected balance{stepUp > 0 ? ` · ${stepUp}% annual step-up` : ""}
        </span>
        <span>
          <i />
          Money contributed
        </span>
        <span className="is-real">
          <i />
          In today’s money
        </span>
        {goal > 0 && (
          <span className="is-goal">
            <i />
            Goal · {money(goal)}
          </span>
        )}
        {stepUp > 0 && (
          <span className="is-flat">
            <i />
            Without step-up
          </span>
        )}
      </div>
      <label className="budget-growth-explore">
        <span>Explore projection month</span>
        <input
          type="range"
          min={0}
          max={months}
          step={1}
          value={active.month}
          aria-valuetext={`${periodLabel(active.month)}: projected ${money(active.corpus)}, contributed ${money(active.invested)}, worth ${money(active.realValue)} in today’s money`}
          onChange={(e) => {
            setInspecting(false);
            setExplore(Number(e.target.value));
          }}
        />
      </label>
      <figcaption aria-live="polite">
        <strong>
          {periodLabel(active.month)} · {date}
        </strong>
        <span>
          Contributed <b>{money(active.invested)}</b>
        </span>
        <span>
          Projected balance <b>{money(active.corpus)}</b>
        </span>
        <span>
          In today’s money <b>{money(active.realValue)}</b>
        </span>
      </figcaption>
    </figure>
  );
}
