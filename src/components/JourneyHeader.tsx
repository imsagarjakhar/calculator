import { PlannerMenu } from "./PlannerDirectory";
import { useLightTheme, chooseTheme } from "../runtime/theme";
import { useSyncExternalStore, useRef, type ReactNode } from "react";
import { plannerHref } from "../runtime/routes";
import { currencies, selectCurrency, useCurrency } from "../runtime/currency";
import { SiteSearch } from "./SiteSearch";
import "../styles/journey-header.css";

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
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <header className={"journey-header" + (home ? " home-header" : "")}>
      <div className="journey-top">
        <div className="journey-lockup">
          <button
            type="button"
            className="menu-trigger"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            onClick={() => drawer.current?.showModal()}
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 5h18M3 12h18M3 19h18" />
            </svg>
          </button>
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
        </div>
        <div className="journey-tools">
          <ThemeSwitch />
          <div className="journey-search-tools">
            <SiteSearch />
            {showCurrency && <CurrencySelect />}
          </div>
          {account && <div className="journey-account">{account}</div>}
        </div>
      </div>
      <PlannerMenu drawer={drawer} locationKey={locationKey} />
      {!home && children && (
        <div className="journey-page-tools">{children}</div>
      )}
    </header>
  );
}
