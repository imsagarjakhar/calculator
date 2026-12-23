import { useLightTheme, chooseTheme } from "../runtime/theme";
import { useSyncExternalStore, type ReactNode } from "react";
import { plannerHref, type PlannerRoute } from "../runtime/routes";
import { currencies, selectCurrency, useCurrency } from "../runtime/currency";
import { SiteSearch } from "./SiteSearch";
import "../styles/journey-header.css";

const workspace: [string, PlannerRoute, string][] = [
  ["Investment Planner", "growth", "M3 19V5M3 19H21M6 15L11 10L14 13L21 5M16 5H21V10"],
  [
    "Retirement",
    "freedom",
    "M3 20H21M4 10H20M3 7L12 3L21 7M6 10V17M12 10V17M18 10V17",
  ],
  ["Salary", "salary-budget", "M3 6H21V20H3ZM3 6L16 2L17 6M21 11H15V15H21"],
  [
    "Loan payoff",
    "loan-payoff",
    "M2 10L12 2L22 10M5 8V21H19V8M10 21H14V14H10Z",
  ],
  ["Monthly plan", "custom-plan", "M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7M7 15H10"],
];
function ThemeSwitch() {
  const light = useLightTheme();
  const label = light ? "Switch to dark theme" : "Switch to light theme";
  return (
    <button
      type="button"
      className="mid-theme"
      aria-label={label}
      title={label}
      onClick={() => chooseTheme(!light)}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {light ? (
          <path d="M20.5 14A9 9 0 0110 3.5 9 9 0 1020.5 14Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M5 19L6.5 17.5M17.5 6.5L19 5" />
          </>
        )}
      </svg>
      <span>{light ? "Dark" : "Light"}</span>
    </button>
  );
}
const destinations: [string, PlannerRoute, string?][] = [
  ["Invest", "growth"],
  ["Learn Finance", "learn"],
  ["Calculators", "all-calculators"],
  ["Blog", "home", "#vlogs"],
  ["Global Markets", "markets"],
];
function subscribeToLocation(sync: () => void) {
  window.addEventListener("hashchange", sync);
  window.addEventListener("popstate", sync);
  return () => {
    window.removeEventListener("hashchange", sync);
    window.removeEventListener("popstate", sync);
  };
}
function CurrencySelect() {
  const currency = useCurrency();
  return (
    <div className="header-currency">
      <select
        aria-label="Your currency"
        value={currency}
        onChange={(e) => selectCurrency(e.target.value)}
        title="Used across planners and examples. Amounts aren’t converted. The SIP planner resets contribution amounts when currency changes."
      >
        {currencies.map(([code, symbol]) => (
          <option key={code} value={code}>
            {code} — {symbol}
          </option>
        ))}
      </select>
    </div>
  );
}
export function JourneyHeader({
  children,
  account,
  home = false,
  showCurrency = false,
}: {
  children?: ReactNode;
  account?: ReactNode;
  home?: boolean;
  showCurrency?: boolean;
}) {
  const locationKey = useSyncExternalStore(
    subscribeToLocation,
    () => location.pathname + location.hash,
    () => "",
  );
  const pathname = locationKey.split("#")[0];
  const retirementTool = pathname === plannerHref("bucket-plan") || pathname === plannerHref("survival");
  return (
    <header className={"journey-header" + (home ? " home-header" : "")}>
      <div className="journey-top">
        <a
          className="journey-brand home-wordmark"
          href={plannerHref("home")}
          aria-label="Financial AI Planner home"
        >
          <svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true">
            <path
              fill="currentColor"
              d="M1 29V19H8V29ZM12 29V11H19V29ZM23 29V3H30V29Z"
            />
          </svg>
          <span className="planner-site-name">Financial AI Planner</span>
        </a>
        <div className="journey-tools">
          <ThemeSwitch />
          <div className="journey-search-tools">
            <SiteSearch />
            {showCurrency && <CurrencySelect />}
          </div>
          {account && <div className="journey-account">{account}</div>}
        </div>
      </div>
      <div className="journey-bottom">
        <nav aria-label="Planner workspace" className="mid-workspace">
          <span>Workspace</span>
          {workspace.map(([title, route, path]) => (
            <a
              key={route}
              href={plannerHref(route)}
              aria-current={
                pathname === plannerHref(route)
                  ? "page"
                  : route === "freedom" && retirementTool ? "location" : undefined
              }
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={path} />
              </svg>
              {title}
            </a>
          ))}
        </nav>
        <span className="mid-resources">Resources</span>
        <nav className="journey-links home-nav" aria-label="Main navigation">
          <a className="mobile-retirement" href={plannerHref("freedom")}>Retirement</a>
          {destinations.map(([title, route, hash]) => {
            const href = plannerHref(route) + (hash ?? "");
            const active = hash
              ? locationKey === href
              : locationKey.split("#")[0] === href;
            return (
              <a
                key={title}
                href={href}
                aria-current={active ? "page" : undefined}
              >
                {title}
              </a>
            );
          })}
        </nav>
        <a className="journey-helper" href={plannerHref("currency-converter")}>
          Convert currency <span aria-hidden="true">↗</span>
        </a>
      </div>
      {!home && children && (
        <div className="journey-page-tools">{children}</div>
      )}
    </header>
  );
}
