import { BannerArt } from "./BannerArt";
import { plannerHref } from "../runtime/routes";
import "../styles/goal-chooser.css";

const goals = [
  {
    title: "Salary Plan",
    route: "salary-budget",
    art: <BannerArt kind="budget" className="art" />,
  },
  {
    title: "Loan payoff",
    route: "loan-payoff",
    art: <BannerArt kind="loan" className="art" />,
  },
  {
    title: "Grow my money",
    route: "growth",
    art: <BannerArt kind="growth" className="art" />,
  },
  {
    title: "Retirement",
    route: "freedom",
    art: <BannerArt kind="retirement" className="art" />,
  },
] as const;

export function GoalChooser() {
  return (
    <section id="explore" aria-labelledby="explore-title">
      <div className="tools-heading">
        <h2 id="explore-title">Quick tools</h2>
        <div className="tools-links">
          <a className="custom-choice" href={plannerHref("custom-plan")}>
            Goals
          </a>
          <a
            className="home-guide-link"
            href={plannerHref("learn") + "#financial-planning"}
          >
            Planning guide
          </a>
          <a href={plannerHref("all-calculators")}>
            All calculators <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
      <div
        className="goal-chooser"
        id="planners"
        role="group"
        aria-label="What do you want to do?"
      >
        {goals.map(({ title, route, art }) => (
          <a
            key={route}
            aria-label={
              route === "loan-payoff" ? "Loan payoff planner" : undefined
            }
            href={plannerHref(route)}
            data-screen={route === "growth" ? route : undefined}
            className={route === "growth" ? "growth-choice" : undefined}
          >
            {art}
            {title}
            <svg
              className="tool-arrow"
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>
          </a>
        ))}
      </div>
    </section>
  );
}
