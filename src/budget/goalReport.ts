import { projectSavings, type Budget, type calculateBudget } from "./model";
import { periodLabel } from "./periodLabel";
import { escape } from "../runtime/portableReport";

export function goalReport(
  plan: Budget,
  result: ReturnType<typeof calculateBudget>,
  money: (amount: number) => string,
  today: Date,
  estimatedDate: string,
  timing: string,
) {
  const {
    goalAmount: target,
    goalMonths: deadline,
    goalStepUp: current = 0,
  } = plan;
  const {
    goalReachedMonth: arrival,
    goalStepUpNeeded: required,
    monthlyInvestment: monthly,
    goalEnd,
  } = result;
  const date = (month: number) =>
    new Date(
      today.getFullYear(),
      today.getMonth() + month,
      1,
    ).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const late = arrival === null || arrival > deadline;
  const needsTarget = target <= 0;
  const end = arrival || deadline;
  const rows = result.chartRows.slice(0, end + 1);
  let alternative: ReturnType<typeof projectSavings> | undefined;
  let suggestion = "";
  if (needsTarget) {
    suggestion =
      "Set a goal amount in the planner to compare estimated dates and annual increases.";
  } else if (arrival === 0) {
    suggestion =
      "Your existing savings already cover this goal. No increase is needed.";
  } else if (monthly === 0 || (arrival !== null && arrival <= 12)) {
    suggestion =
      monthly === 0
        ? "A percentage increase on zero adds nothing. Enter a monthly investment to compare step-ups."
        : "You are projected to reach the goal before the first annual increase. Saving more from the start could bring it forward.";
  } else {
    // Match the wizard for a missed deadline. Otherwise illustrate a five-point increase.
    const toDeadline = late && required !== null && required > current;
    const step = toDeadline
      ? Math.ceil(required * 10) / 10
      : Math.min(100, current + 5);
    const forecast = projectSavings(
      monthly,
      plan.goalSaved,
      arrival ?? 600,
      plan.annualReturn,
      step,
    );
    const reached = forecast.find((row) => row.corpus + 1e-7 >= target)?.month;
    if (
      step > current &&
      reached !== undefined &&
      (arrival === null || reached < arrival)
    ) {
      const last = forecast[reached];
      alternative = forecast.slice(0, Math.min(reached, end) + 1);
      suggestion =
        `<strong>` +
        (toDeadline ? "To meet your deadline" : "Faster option") +
        ` · ${step}% annual step-up</strong><br>
        Start at ${money(monthly)}/month. Increase the monthly amount by ${step}% every year, to ${money(forecast[13].contribution)} in year 2 and ${money(last.contribution)} in the final month.
        <br><b>${date(reached)}</b> · ${periodLabel(reached)}${arrival === null ? "" : " · " + periodLabel(arrival - reached) + " sooner"}.
        ${reached > deadline ? "This still misses your deadline." : ""}
        Only use this option if future income can cover the increases.`;
    } else {
      suggestion =
        "A higher annual increase within this comparison does not bring the goal forward. Consider a larger starting contribution.";
    }
  }
  if (!needsTarget && late && (required === null || monthly === 0)) {
    suggestion += `<br>${deadline <= 12 ? "The first increase comes after your deadline." : "An annual step-up alone cannot meet this deadline within the planner’s limits."} A fixed ${money(Math.ceil(result.goal))}/month from the start would meet the target at the assumed return.`;
  }
  const max = Math.max(
    1,
    target,
    ...rows.map((r) => r.corpus),
    ...rows.map((r) => r.invested),
    ...rows.map((r) => r.realValue),
    ...(alternative ?? []).map((r) => r.corpus),
  );
  const x = (month: number) => 90 + (590 * month) / end;
  const y = (amount: number) => 222 - (202 * amount) / max;
  const axis = new Intl.NumberFormat(
    plan.currency === "INR" ? "en-IN" : "en-US",
    { notation: "compact", maximumFractionDigits: 1 },
  );
  const line = <T extends { month: number }>(
    points: T[],
    amount: (r: T) => number,
    color: string,
    dash = "",
  ) => {
    const last = points.at(-1)!;
    return `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash || "none"}" points="${points.map((r) => x(r.month).toFixed(2) + "," + y(amount(r)).toFixed(2)).join(" ")}"/><circle cx="${x(last.month)}" cy="${y(amount(last))}" r="4" fill="${color}"/>`;
  };
  return `<section class="goal" style="break-inside:avoid;border:1px solid #cad8de;border-radius:16px;background:white;overflow-wrap:anywhere">
    <div style="background:#142136;color:white;padding:18px 22px;print-color-adjust:exact">
      <small style="color:#c0ec79;letter-spacing:1px">${needsTarget ? "INVESTMENT PROJECTION" : "ESTIMATED GOAL DATE"}</small>
      <h2 style="margin:0;color:${!needsTarget && late ? "#ffaaa2" : "#c0ec79"}">${needsTarget ? date(deadline) : escape(estimatedDate)}</h2>
      ${needsTarget ? "" : `<b>${escape(plan.goalName.trim() || "My goal")} · ${money(target)}</b><br>${escape(timing)}<br>`}
      ${money(plan.goalSaved)} saved · ${money(monthly)}/month · ${current}% yearly step-up · ${plan.annualReturn}% assumed return
    </div>
    <div style="padding:16px 22px">
      <b>${needsTarget ? "Projection" : "Deadline"} · ${date(deadline)}</b> · ${money(goalEnd.corpus)} projected${!needsTarget && result.goalGap > 0 ? ` · <b style="color:#ab3029">${money(result.goalGap)} short</b>` : ""}
      ${result.remainder < 0 ? `<p style="color:#ab3029">Your plan exceeds income by ${money(-result.remainder)}/month. Resolve this before relying on these estimates.</p>` : ""}
      <div style="background:#eef6f3;border-left:4px solid #087458;padding:12px 16px;margin:12px 0">${suggestion}</div>
      <b>Your money over time · ${escape(plan.currency)}</b>
      <small> · Through ${date(end)}</small>
      <svg viewBox="0 0 700 265" role="img" aria-label="Investment projection over ${periodLabel(end)}" style="display:block;width:100%;max-width:820px;margin:auto;font:17px Arial;fill:#334959">
      ${[0, 0.25, 0.5, 0.75, 1].map((f) => `<path d="M90 ${y(max * f)}H680" stroke="#dae3e9"/><text x="80" y="${y(max * f) + 5}" text-anchor="end">${axis.format(max * f)}</text>`).join("")}
      ${[...new Set([0, Math.floor(end / 2), end])].map((m) => `<text x="${x(m)}" y="251" text-anchor="${m === end ? "end" : "middle"}">${periodLabel(m, true)}</text>`).join("")}
      ${target > 0 ? `<path d="M90 ${y(target)}H680" stroke="#ab5303" stroke-width="2" stroke-dasharray="8 5"/>` : ""}
      ${line(rows, (r) => r.invested, "#596477", "4 5")}
      ${line(rows, (r) => r.realValue, "#126b98", "10 4")}
      ${line(rows, (r) => r.corpus, "#087458")}
      ${alternative ? line(alternative, (r) => r.corpus, "#7642bc", "12 3 3 3") : ""}
      </svg>
      <div style="display:flex;gap:6px 18px;flex-wrap:wrap;font-weight:bold;font-size:14px">
        <span style="color:#087458">━ Current plan</span><span style="color:#596477">··· Contributed</span><span style="color:#126b98">┄ Today’s money (${result.annualInflation}% inflation)</span>
        ${target > 0 ? '<span style="color:#ab5303">┄ Goal</span>' : ""}
        ${alternative ? '<span style="color:#7642bc">┅ Higher step-up</span>' : ""}
      </div>
    </div></section>`;
}
