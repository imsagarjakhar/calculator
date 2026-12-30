import { plannerHref } from "../runtime/routes";
import { GoalChooser } from "../components/GoalChooser";
import { InvestmentHero, type PlanMode } from "../components/InvestmentHero";
import { JourneyHeader } from "../components/JourneyHeader";

import { PlannerNavigation } from "../components/PlannerNavigation";
import { useEffect, useState } from "react";
import { VlogProvider, VlogAccountButton, VlogFeed } from "../components/Vlogs";
export function HomeContent({ active = true }: { active?: boolean }) {
  const [mode, setMode] = useState<PlanMode>("sip");
  const [vlogsOpen, setVlogsOpen] = useState(
    () => typeof window !== "undefined" && window.location.hash === "#vlogs",
  );
  useEffect(() => {
    const sync = () => setVlogsOpen(window.location.hash === "#vlogs");
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    if (!active) return;
    document
      .getElementById(vlogsOpen ? "vlogsTitle" : "welcomeTitle")
      ?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [vlogsOpen, active]);
  return (
    <VlogProvider active={active}>
      <section
        id="homeScreen"
        className="welcome"
        aria-labelledby="welcomeTitle"
        hidden={vlogsOpen}
      >
        <JourneyHeader home showCurrency account={<VlogAccountButton />}>
          <h1 id="welcomeTitle" tabIndex={-1}>
            {mode === "sip" ? "SIP" : "SWP"} calculator
          </h1>
        </JourneyHeader>
        <InvestmentHero mode={mode} setMode={setMode} />
        <GoalChooser />
        <div className="dashboard-help">
          <details className="welcome-faq">
            <summary>How it works</summary>
            <p>
              SIP adds a monthly deposit. SWP withdraws from a starting balance.
              The dashed line shows deposits for SIP or the initial balance for
              SWP.
            </p>
            <p>
              Returns compound monthly before each deposit or withdrawal.
              Projections exclude taxes and fees. Actual returns vary.
            </p>
            <details>
              <summary>How do I reach ₹1 crore?</summary>
              <p>
                Try different monthly deposits and durations in the{" "}
                <a href={plannerHref("growth")}>step-up SIP calculator</a>.
              </p>
            </details>
            <details>
              <summary>How long will my savings last?</summary>
              <p>
                Compare spending and inflation in the{" "}
                <a href={plannerHref("survival")}>
                  retirement withdrawal calculator
                </a>
                .
              </p>
            </details>
            <details>
              <summary>How do I budget for annual bills?</summary>
              <p>
                For a ₹24,000 bill due in 12 months, reserve ₹2,000 a month in
                your <a href={plannerHref("salary-budget")}>salary budget</a>.
              </p>
            </details>
          </details>
          <div className="home-data-notice">
            <div data-nosnippet="">
              <details>
                <summary>Is this an AI financial planner?</summary>
                <p>
                  These calculators use your inputs and financial formulas. They
                  do not use generative AI or predict market prices.
                </p>
              </details>
              <details>
                <summary>Privacy &amp; backups</summary>
                <p>
                  Your financial plan stays in your browser. We don’t store your
                  calculator entries on our servers.
                </p>
                <p>
                  Use Download report to keep a copy and Import report in the
                  same planner to restore it. Clearing browser data can remove
                  saved plans. Salary budgets require “Save on this device”.
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>
      {vlogsOpen && (
        <section className="welcome vlog-directory" aria-label="Blog">
          <PlannerNavigation
            current="Blog"
            homeHref="#"
            account={<VlogAccountButton />}
          />
          <a className="home-worked-all" href={plannerHref("blog")}>
            Explore interactive case studies →
          </a>
          <VlogFeed />
        </section>
      )}
    </VlogProvider>
  );
}
