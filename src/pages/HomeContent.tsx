import { plannerHref } from "../runtime/routes";
import { InvestmentHero } from "../components/InvestmentHero";
import { JourneyHeader } from "../components/JourneyHeader";
import { PopularTools } from "../components/PlannerDirectory";
import { PlannerNavigation } from "../components/PlannerNavigation";
import { useEffect, useState } from "react";
import { VlogProvider, VlogAccountButton, VlogFeed } from "../components/Vlogs";
export function HomeContent({ active = true }: { active?: boolean }) {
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
        <JourneyHeader home showCurrency account={<VlogAccountButton />} />
        <InvestmentHero />
        <div className="mid-spot"><div><small>Retirement planner</small><h2>When could you stop working?</h2></div><a href={plannerHref("freedom")}>Estimate my age <span aria-hidden="true">↗</span></a></div>
        <PopularTools />
        <section className="welcome-faq" aria-labelledby="planningQuestions">
          <h2 id="planningQuestions">Planning questions</h2>
          <details>
            <summary>How much should I invest each month to reach ₹1 crore?</summary>
            <p>Choose a time frame in the <a href={plannerHref("growth")}>step-up SIP calculator</a>. Adjust your monthly investment until the projected value reaches ₹1 crore. Try a lower return to see how much more you would need.</p>
          </details>
          <details>
            <summary>How long will ₹1 crore last if I withdraw ₹50,000 a month?</summary>
            <p>With no returns, inflation or extra costs, that covers 200 months, or 16 years and 8 months. Add inflation and your expected return in the <a href={plannerHref("survival")}>retirement withdrawal calculator</a>.</p>
          </details>
          <details>
            <summary>How do I budget for annual bills on a monthly salary?</summary>
            <p>For a ₹24,000 bill due in 12 months, set aside ₹2,000 each month. Use the <a href={plannerHref("salary-budget")}>salary budget calculator</a> to see what remains after bills and savings.</p>
          </details>
        </section>
        <aside
          className="home-data-notice"
          aria-label="Calculator data and backups"
        >
          <svg
            viewBox="0 0 24 24"
            width="26"
            height="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
            <path d="m8 12 3 3 5-6" />
          </svg>
          <div data-nosnippet="">
            <strong>Your financial plan stays in your browser.</strong>
            <p>
              We don’t store your calculator entries on our servers. Use{" "}
              <b>Download report</b> to keep your own copy.
            </p>
            <details className="home-backup-help">
              <summary>Is this an AI financial planner?</summary>
              <p>
                These tools use financial formulas and your assumptions. They do
                not use generative AI or predict market prices. Review the
                calculations and schedules behind your results.
              </p>
            </details>
            <details className="home-backup-help">
              <summary>How to save and restore a plan</summary>
              <p>
                Keep the original report file, then use <b>Import report</b> in
                the same planner—even on another device. Clearing browser data
                can remove browser copies. The salary planner starts at zero
                until you import a report.
              </p>
            </details>
          </div>
        </aside>
        <p className="welcome-foot">
          Educational tools. Your assumptions, your decisions.
        </p>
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
