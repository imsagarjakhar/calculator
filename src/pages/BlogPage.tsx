import { compactINR } from "../runtime/inr";
import { useState } from "react";
import { PlannerNavigation } from "../components/PlannerNavigation";
import {
  articleKeys,
  articles,
  searchPages,
  type Article,
} from "../content/search.mjs";
import { publisher } from "../content/publisher";
import { plannerHref } from "../runtime/routes";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
function Comparison({
  label,
  value,
  change,
  rows,
  min = 1,
  max = 12,
  unit = "months",
}: {
  label: string;
  value: number;
  change: (n: number) => void;
  rows: [string, number][];
  min?: number;
  max?: number;
  unit?: string;
}) {
  return (
    <section className="comparison">
      <label>
        {label}{" "}
        <strong>
          {value} {value === 1 && unit === "months" ? "month" : unit}
        </strong>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          onChange={(e) => change(e.currentTarget.valueAsNumber)}
        />
      </label>
      <dl className="worked-ledger" aria-live="polite">
        {rows.map(([name, n]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{compactINR(n, "INR") ?? rupees.format(n)}</dd>
          </div>
        ))}
      </dl>
      <noscript>
        These are the starting figures. Enable JavaScript to change the
        comparison.
      </noscript>
    </section>
  );
}

function Premium() {
  const [months, setMonths] = useState(4);
  const reserve = 30000 / months;
  return (
    <>
      <p>
        Leena takes home ₹58,000. Rent, groceries, debt payments and other
        commitments use ₹48,000. She plans to invest ₹7,000 of the remaining
        ₹10,000 each month. On paper that leaves exactly ₹3,000 for a ₹36,000
        annual insurance premium.
      </p>
      <h2>Count paydays before the deadline</h2>
      <p>
        Her renewal arrives before the fifth payday. She has ₹6,000 set aside.
        Four deposits of ₹3,000 would leave just ₹18,000 on the due date, half
        the bill. The yearly average hid a cash shortage.
      </p>
      <Comparison
        label="Time left to save"
        value={months}
        change={setMonths}
        rows={[
          ["Monthly reserve over a full year", 3000],
          ["Monthly reserve for this renewal", reserve],
          ["Cash left each month before investing", 10000 - reserve],
          [
            "Shortfall at the original ₹3,000 pace",
            Math.max(0, 30000 - 3000 * months),
          ],
        ]}
      />
      <p>
        {reserve > 10000
          ? "Even a complete investment pause leaves a gap. Check the payment date and available cash before allocating any surplus."
          : reserve > 3000
            ? "Keeping the ₹7,000 investment would leave the renewal underfunded. The difference between the two reserves is the monthly adjustment needed."
            : "The original reserve covers this renewal. Any extra belongs to the next cycle if she keeps saving at that pace."}
      </p>
      <h2>Build a second budget for after renewal</h2>
      <p>
        With four paydays, subtract ₹6,000 from ₹36,000 and divide ₹30,000 by
        four. That gives ₹7,500 a month, leaving ₹2,500 before any other
        surprises. With three paydays the whole ₹10,000 goes to the bill. A
        payment on salary day can change the answer if the debit clears first.
      </p>
      <p>
        Once the premium is paid, an unchanged bill with twelve paydays needs
        ₹3,000 monthly again. In the salary planner, use the temporary reserve
        until renewal, then replace it with the annual allocation. Recording
        both for the same bill would understate available cash. The example
        assumes no interest or premium change.
      </p>
    </>
  );
}

function Pause() {
  const [rate, setRate] = useState(8);
  const r = rate / 1200;
  const factor = (months: number) =>
    r === 0 ? months : Math.expm1(months * Math.log1p(r)) / r;
  const full = 5000 * factor(60),
    paused = 5000 * factor(54),
    gap = full - paused;
  return (
    <>
      <p>
        Dev has five years until a course fee is due. His systematic investment
        plan (SIP) starts at ₹5,000, but a move could use the first six
        deposits. His existing savings stay untouched in both plans, so this
        comparison tracks new money alone.
      </p>
      <h2>Separate the cash spent from the growth missed</h2>
      <p>
        Skipping six deposits frees up ₹30,000 over the moving period.
        Compare the two balances at the same deadline. Try zero first to isolate
        the contributions, then increase the assumed return.
      </p>
      <Comparison
        label="Assumed annual return"
        value={rate}
        min={0}
        max={15}
        unit="%"
        change={setRate}
        rows={[
          ["60 monthly deposits", full],
          ["54 deposits after the pause", paused],
          ["Difference at the deadline", gap],
          ["Growth portion of the difference", gap - 30000],
          ["Extra per month after restarting", gap / factor(54)],
        ]}
      />
      <p>
        To match the uninterrupted projection, Dev would restart at about{" "}
        {rupees.format(5000 + gap / factor(54))} a month. That amount includes
        the usual ₹5,000. It assumes all 54 remaining payments arrive on time.
      </p>
      <h2>Why the timing matters</h2>
      <p>
        At zero return, ₹30,000 divided by 54 is about ₹556 extra each month. At
        a positive constant return the first six payments have longer to grow
        than their replacements. Skipping the final six instead would remove the
        same principal but less growth, and leave no paydays to catch up.
      </p>
      <details>
        <summary>Reproduce the projection</summary>
        <p>
          Start at zero. Each month multiply the balance by one plus the annual
          percentage divided by 1,200, then add the deposit at month end. Run 60
          months with ₹5,000 throughout and again with zero for months one to
          six. Divide the final gap by the balance from depositing ₹1 for 54
          months. Round only for display.
        </p>
      </details>
      <p>
        Check the higher payment against recurring expenses after the move. If
        it crowds out essentials, test a later course date in the growth
        planner. The example excludes fees, taxes and changing returns. Matching
        the original projection does not guarantee the fee will be covered.
      </p>
    </>
  );
}

function Bridge() {
  const [delay, setDelay] = useState(3);
  const needed = delay * 40000 + (12 - delay) * 12000;
  const left = 240000 - needed;
  return (
    <>
      <p>
        Mira stops work in January with ₹2,40,000 in a spending account. Her
        household needs ₹40,000 each month. A ₹28,000 pension is expected in
        April, with no back pay. Her emergency savings are separate. Can the
        spending account last until December?
      </p>
      <h2>Two withdrawal amounts in one year</h2>
      <p>
        Using the eventual monthly gap of ₹12,000 for all twelve months suggests
        she needs ₹1,44,000. That misses three full months of bills. January
        through March use ₹1,20,000. The nine smaller withdrawals use another
        ₹1,08,000.
      </p>
      <Comparison
        label="Months without pension"
        min={0}
        value={delay}
        change={setDelay}
        rows={[
          ["First-year need with immediate pension", 144000],
          ["Extra cash needed for the delay", delay * 28000],
          ["Total first-year withdrawals", needed],
          [
            left < 0 ? "Unfunded expenses" : "December cash remaining",
            Math.abs(left),
          ],
        ]}
      />
      <p>
        {left < 0
          ? "Cash first runs short in month " +
            (delay >= 6
              ? 7
              : delay + Math.floor((240000 - delay * 40000) / 12000) + 1) +
            ". The shortfall is for the full year."
          : "The account covers the first year. Compare the remainder with the next ₹12,000 withdrawal before treating it as spare cash."}
      </p>
      <h2>One month changes the outcome</h2>
      <p>
        At three months of delay, December ends with ₹12,000. At four, the
        account holds ₹80,000 after April. Six more withdrawals leave ₹8,000 in
        October. November needs ₹4,000 from elsewhere and December needs another
        ₹12,000.
      </p>
      <p>
        For a retirement projection, model the full spending amount first and
        add pension income only when it starts. If using net spending after that
        date, omit the separate income entry to avoid counting it twice. This
        cash test assumes the pension arrives before bills, with flat costs,
        zero interest and no taxes. A later lump-sum payment could repair the
        year-end balance while still leaving an earlier bill unpaid.
      </p>
    </>
  );
}
const stories = {
  "annual-bill-budget": Premium,
  "sip-pause-cost": Pause,
  "retirement-bridge": Bridge,
};
export function BlogPage({ route }: { route: Article | "blog" }) {
  const Story = route === "blog" ? null : stories[route];
  return (
    <main className="planner-page worked-guides">
      <PlannerNavigation
        current={route === "blog" ? "Blog" : "Case study"}
        parent={
          route === "blog"
            ? undefined
            : { label: "Blog", href: plannerHref("blog") }
        }
      />
      <div className="case-reader">
        <article>
          <p className="worked-kicker">
            PERSONAL FINANCE / {Story ? "CASE STUDY" : "BLOG"}
          </p>
          <h1>{searchPages[route].name}</h1>
          {Story && route !== "blog" ? (
            <>
              <p className="byline">
                By{" "}
                <a href={plannerHref("about") + "#editorial-standards"}>
                  {publisher.name}
                </a>{" "}
                · Fictional household · INR · Figures checked{" "}
                <time dateTime="2026-12-24">24 December 2026</time>
              </p>
              <Story />
              <p>
                <a href={plannerHref(articles[route].planner)}>
                  Open the {searchPages[articles[route].planner].name} →
                </a>
              </p>
              <p className="byline">
                These illustrations use separate sample inputs and leave your
                plan unchanged.{" "}
                <a href={plannerHref("methodology")}>Calculation methods</a> ·{" "}
                <a href={plannerHref("contact")}>Report a correction</a>
              </p>
            </>
          ) : (
            <>
              <p>
                Which month breaks a plan that looks balanced on paper? Follow
                three fictional households through a renewal, a move and
                retirement. Change one assumption in each story to see when the
                decision changes.
              </p>
              <p className="byline">
                Published by <a href={plannerHref("about")}>{publisher.name}</a>
                . Examples use Indian rupees and show rounded results. They are
                educational illustrations, not personal financial advice.
              </p>
            </>
          )}
        </article>
        <nav aria-label="Case studies">
          {articleKeys
            .filter((key) => key !== route)
            .map((key) => (
              <a key={key} href={plannerHref(key)}>
                <strong>{articles[key].name} →</strong>
                {!Story && <span>{articles[key].description}</span>}
              </a>
            ))}
        </nav>
        <p>
          <a href={plannerHref("home") + "#vlogs"}>Open the blog reader</a> ·{" "}
          <a href={plannerHref("guides")}>More worked examples</a>
        </p>
      </div>
    </main>
  );
}
