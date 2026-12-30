import { loanTotal, recommend } from "../loans/decisions";
import { simulate, type LoanPlan, type Simulation } from "../loans/model";
import { plannerHref } from "../runtime/routes";

export function LoanRecommendation({
  plan,
  results,
  money,
  dueMoney,
  when,
}: {
  plan: LoanPlan;
  results: Simulation[];
  money: (amount: number) => string;
  dueMoney: (amount: number) => string;
  when: (month: number | null) => string;
}) {
  const { pick, invest, repay, split } = recommend(results, plan.priority);
  if (!pick)
    return (
      <p className="loan-errors" role="alert">
        All paths have payment shortfalls. Check your budget and future asset
        earnings.
      </p>
    );
  const debtFirst = plan.priority === "debt";
  const investing = pick === invest;
  const splitting = pick === split;
  const columns = [repay, invest, split];
  const others = columns.filter((r): r is Simulation => !!r && r !== pick);
  const alternative = others.sort((a, b) => b.net - a.net)[0];
  const difference = alternative ? pick.net - alternative.net : null;
  const same = difference !== null && Math.abs(difference) < 0.005;
  const name = (r: Simulation) =>
    r.strategy === "split"
      ? "the split"
      : r.strategy === "invest"
        ? "investing the surplus"
        : "repaying first";
  const first = pick.rows[0];
  const multiple = plan.loans.filter((l) => l.balance > 0).length > 1;
  const method =
    repay?.strategy === "snowball"
      ? "Start with the smallest eligible balance."
      : "Start with the highest interest rate after tax relief.";
  const order = results.filter(
    (r) => r.strategy === "snowball" || r.strategy === "avalanche",
  );
  const months =
    invest?.debtFree != null && pick.debtFree != null
      ? invest.debtFree - pick.debtFree
      : null;
  const samePayoff =
    investing &&
    repay &&
    invest.debtFree !== null &&
    invest.debtFree === repay.debtFree;
  const savings = samePayoff
    ? repay.interest +
      repay.fees -
      repay.taxCredit -
      (invest.interest + invest.fees - invest.taxCredit)
    : 0;
  const lower = Math.max(-99, plan.returns - 5);
  const downside =
    lower !== plan.returns && alternative
      ? simulate(plan, pick.strategy, lower).net -
        simulate(plan, alternative.strategy, lower).net
      : null;
  const instructions = first.loans
    .filter((l) => l.extra > 1e-7)
    .map((l) => dueMoney(l.extra) + " to " + l.name);
  return (
    <section className="loan-verdict" aria-labelledby="loan-verdict-title">
      <div className="loan-verdict-copy">
        <span>
          {debtFirst
            ? "Your priority · Debt freedom"
            : "Your priority · Projected wealth"}
        </span>
        <h2 id="loan-verdict-title">
          {splitting
            ? "Split your surplus between loans and investments"
            : debtFirst && samePayoff
              ? "Keep your scheduled payments"
              : same && !debtFirst
                ? "The leading paths finish level"
                : investing
                  ? "Keep paying EMIs and invest the surplus"
                  : pick.debtFree === 0
                    ? "Clear your loans today"
                    : months === 0 && same
                      ? "Keep your scheduled payments"
                      : "Prioritize repayment"}
        </h2>
        <p>
          {difference === null ? (
            "Only this approach covers every payment with the money available."
          ) : same ? (
            <>
              By {when(plan.horizon)}, {name(pick)} and {name(alternative)} have
              the same projected net wealth.
            </>
          ) : (
            <>
              By {when(plan.horizon)}, {name(pick)} could leave you with{" "}
              <b>
                {money(Math.abs(difference))} {difference > 0 ? "more" : "less"}
              </b>{" "}
              in net wealth than {name(alternative)}.
            </>
          )}{" "}
          {months != null && months > 0 && (
            <>
              This clears your loans{" "}
              <b>
                {months} {months === 1 ? "month" : "months"} sooner than
                scheduled
              </b>
              .
            </>
          )}
          {pick.debtFree === null &&
            " Debt remains at the end of this projection."}
        </p>
        {debtFirst && samePayoff && (
          <p>
            Extra payments would leave your payoff date unchanged.
            {savings > 0.005 && (
              <>
                {" "}
                Keeping the scheduled EMIs saves {dueMoney(savings)} in
                financing costs.
              </>
            )}
          </p>
        )}
        {splitting && (
          <p>
            Use {plan.split}% of available extra money for eligible loans,
            highest effective rate first. Invest the rest.
          </p>
        )}
        <p>
          {pick === repay && multiple && !same && <>{method} </>}
          {!!plan.infusion && (
            <>
              Today,{" "}
              {pick.upfront.payments
                .map((n, i) =>
                  n > 0
                    ? "pay " + dueMoney(n) + " to " + plan.loans[i].name
                    : "",
                )
                .filter(Boolean)
                .concat(
                  pick.upfront.invested > 0.005
                    ? ["invest " + dueMoney(pick.upfront.invested)]
                    : [],
                )
                .join(" and ")}
              .{" "}
            </>
          )}
          {first.required > 0.005 && (
            <>
              In {when(1)}, cover {dueMoney(first.required)} in EMIs.{" "}
            </>
          )}
          {instructions.length > 0 && (
            <>
              Pay an extra {instructions.join(" and ")}
              {first.fees > 0
                ? " plus " + dueMoney(first.fees) + " in fees"
                : ""}
              .{" "}
            </>
          )}
          {first.invested > 0.005 && (
            <>
              Invest {dueMoney(first.invested)} in {when(1)}
              {first.taxCredit > 0 ? " including estimated tax relief" : ""}
              .{" "}
            </>
          )}
        </p>
        {downside !== null && (
          <p className="loan-downside">
            At {lower}% annual return,{" "}
            {Math.abs(downside) < 0.01
              ? "both paths finish level"
              : name(downside > 0 ? pick : alternative) +
                " beats " +
                name(downside > 0 ? alternative : pick) +
                " by " +
                money(Math.abs(downside))}
            . Returns can fall further. Check lender terms before paying extra.
          </p>
        )}
        {multiple && repay && (
          <details className="loan-orders">
            <summary>How do the repayment methods compare?</summary>
            <p>
              {debtFirst
                ? "The earliest payoff wins. For the same payoff month, we compare interest and fees after tax relief."
                : "We compare how much net wealth each payment order leaves at the finish."}{" "}
              Both methods cover required EMIs first and respect lock-ins.
            </p>
            {order.map((r) => (
              <p key={r.strategy}>
                <b>
                  {r.strategy === "snowball"
                    ? "Smallest balance first"
                    : "Highest effective rate first"}
                </b>
                <br />
                {r.fundingGap >= 1e-7
                  ? "Insufficient funding"
                  : when(r.debtFree) +
                    " · " +
                    money(r.interest + r.fees - r.taxCredit) +
                    " financing cost · " +
                    money(r.net) +
                    " net wealth"}
              </p>
            ))}
          </details>
        )}
        {(investing || splitting) && (
          <p className="loan-downside">
            This projection depends on market returns. Paying down high-interest
            debt avoids future interest without market risk.
          </p>
        )}
        <div className="loan-verdict-links">
          {(investing ||
            splitting ||
            first.invested > 0.005 ||
            pick.upfront.invested > 0.005) && (
            <a href={plannerHref("growth")}>Open Investment Planner →</a>
          )}
          <a href="#loan-comparison">Compare on graph ↓</a>
        </div>
      </div>
      <div className="loan-verdict-numbers">
        <strong>Through {when(plan.horizon)}</strong>
        <div className="loan-result-grid">
          <span></span>
          <b>Repay first</b>
          <b>Invest first</b>
          <b>Split</b>
          {(
            [
              ["Total paid to lenders", loanTotal],
              ["Interest + fees", (r) => r.interest + r.fees],
              ["Investments after tax", (r) => r.portfolio - r.investmentTax],
              ["Net wealth", (r) => r.net],
              ...(plan.inflation
                ? [
                    [
                      "In today’s money",
                      (r: Simulation) =>
                        r.net /
                        Math.pow(1 + plan.inflation! / 100, plan.horizon / 12),
                    ] as const,
                  ]
                : []),
            ] as ReadonlyArray<readonly [string, (r: Simulation) => number]>
          ).map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              {columns.map((r, i) => (
                <b key={i}>{r ? money(value(r)) : "—"}</b>
              ))}
            </div>
          ))}
          <div>
            <span>Debt-free</span>
            {columns.map((r, i) => (
              <b key={i}>{r ? when(r.debtFree) : "—"}</b>
            ))}
          </div>
        </div>
        <small>
          Totals include principal, interest and prepayment fees from today. All
          three paths keep your assets. The split puts {plan.split}% of extra
          money toward eligible loans. A dash means payments are underfunded.
        </small>
      </div>
    </section>
  );
}
