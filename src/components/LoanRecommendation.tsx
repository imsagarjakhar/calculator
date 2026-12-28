import { loanTotal, recommend } from "../loans/decisions";
import { simulate, type LoanPlan, type Simulation } from "../loans/model";
import { plannerHref } from "../runtime/routes";

export function LoanRecommendation({
  plan,
  results,
  money,
  when,
}: {
  plan: LoanPlan;
  results: Simulation[];
  money: (amount: number) => string;
  when: (month: number | null) => string;
}) {
  const { pick, invest, repay, difference } = recommend(results, plan.priority);
  if (!pick)
    return (
      <p className="loan-errors" role="alert">
        All paths have payment shortfalls. Check your budget and future asset
        earnings.
      </p>
    );
  const debtFirst = plan.priority === "debt";
  const same = difference !== null && Math.abs(difference) <= 0.01;
  const investing = pick === invest;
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
    invest?.debtFree != null && repay?.debtFree != null
      ? invest.debtFree - repay.debtFree
      : null;
  const lower = Math.max(-99, plan.returns - 5);
  const downside =
    invest && repay && lower !== plan.returns
      ? simulate(plan, "invest", lower).net -
        simulate(plan, repay.strategy, lower).net
      : null;
  const instructions = first.loans
    .filter((l) => l.extra > 1e-7)
    .map((l) => money(l.extra) + " to " + l.name);
  return (
    <section className="loan-verdict" aria-labelledby="loan-verdict-title">
      <div className="loan-verdict-copy">
        <span>
          {debtFirst
            ? "Your priority · Debt freedom"
            : "Your priority · Projected wealth"}
        </span>
        <h2 id="loan-verdict-title">
          {same && !debtFirst
            ? "Both paths finish level"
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
            "Only one approach covers every payment. The other has a funding gap."
          ) : same ? (
            "The two paths have the same projected net wealth."
          ) : (
            <>
              By {when(plan.horizon)},{" "}
              {difference > 0 ? "investing" : "repaying first"} could leave you
              with <b>{money(Math.abs(difference))} more</b> in net wealth.
            </>
          )}{" "}
          {months != null && months > 0 && (
            <>
              Repaying clears your loans{" "}
              <b>
                {months} {months === 1 ? "month" : "months"} sooner
              </b>
              .
            </>
          )}
          {pick.debtFree === null &&
            " Debt remains at the end of this projection."}
        </p>
        {debtFirst && difference !== null && difference > 0.01 && (
          <p>
            Paying off debt takes priority here, even though investing projects
            more wealth.
          </p>
        )}
        <p>
          {!investing && multiple && !same && <>{method} </>}
          {!!plan.infusion && (
            <>
              Today,{" "}
              {pick.upfront.payments
                .map((n, i) =>
                  n > 0 ? "pay " + money(n) + " to " + plan.loans[i].name : "",
                )
                .filter(Boolean)
                .concat(
                  pick.upfront.invested > 0.005
                    ? ["invest " + money(pick.upfront.invested)]
                    : [],
                )
                .join(" and ")}
              .{" "}
            </>
          )}
          {first.required > 0.005 && (
            <>
              In {when(1)}, cover {money(first.required)} in EMIs.{" "}
            </>
          )}
          {instructions.length > 0 && (
            <>
              Pay an extra {instructions.join(" and ")}
              {first.fees > 0 ? " plus " + money(first.fees) + " in fees" : ""}
              .{" "}
            </>
          )}
          {first.invested > 0.005 && (
            <>
              Invest {money(first.invested)} in {when(1)}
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
              : (downside > 0 ? "investing" : "repayment") +
                " leads by " +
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
        {investing && (
          <p className="loan-downside">
            This projection depends on market returns. Paying down high-interest
            debt avoids future interest without market risk.
          </p>
        )}
        <div className="loan-verdict-links">
          {(investing ||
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
              {[repay, invest].map((r, i) => (
                <b key={i}>{r ? money(value(r)) : "—"}</b>
              ))}
            </div>
          ))}
          <div>
            <span>Debt-free</span>
            {[repay, invest].map((r, i) => (
              <b key={i}>{r ? when(r.debtFree) : "—"}</b>
            ))}
          </div>
        </div>
        <small>
          Totals include principal, interest and prepayment fees from today.
          Both paths keep your assets. A dash means payments are underfunded.
        </small>
      </div>
    </section>
  );
}
