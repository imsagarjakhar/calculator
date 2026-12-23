import { BannerArt } from "./BannerArt";
import { RetirementArtwork, RetirementNavigation } from "./Retirement";
import type { ReactNode } from "react";
import {
  PlannerReportNavigation,
  type ReportControls,
} from "./PlannerReportNavigation";
import { currencies } from "../runtime/currency";

import { budgetHeading, headerConfig, type PlannerKind } from "./headerConfig";

export function PlannerHeader({
  kind,
  controls,
  active = true,
  options,
  children,
}: {
  kind: PlannerKind;
  controls?: ReportControls;
  active?: boolean;
  options?: ReactNode;
  children?: ReactNode;
}) {
  const config = headerConfig[kind];
  const retirement =
    kind === "bucket"
      ? "bucket-plan"
      : kind === "freedom" || kind === "survival"
        ? kind
        : null;
  return (
    <>
      <PlannerReportNavigation
        kind={kind}
        active={active}
        controls={controls}
      />
      {options}
      {retirement && <RetirementNavigation current={retirement} />}
      <header
        className={
          "planner-header projection-heading page-banner" +
          (retirement ? " retirement-heading" : "") +
          (kind === "survival" ? " survival-header" : "")
        }
      >
        <div className="planner-header-copy">
          <p className="eyebrow">{config.eyebrow}</p>

          <h1
            id={kind === "survival" ? "survivalTitle" : undefined}
            tabIndex={-1}
          >
            {kind === "bucket" ? (
              <>
                One retirement.
                <br />
                <em>Three purposeful buckets.</em>
              </>
            ) : kind === "budget" ? (
              budgetHeading(controls?.currency)
            ) : (
              config.title
            )}
          </h1>

          <p className="planner-header-description">{config.description}</p>

          <span className="planner-header-badge">
            Private calculations · No account needed
          </span>
        </div>

        {retirement && <RetirementArtwork current={retirement} />}
        {(kind === "custom" || kind === "budget" || kind === "loan") && (
          <BannerArt kind={kind} />
        )}
        {children}

        {/* Older planner controllers read and restore this form field by ID. */}
        {!controls && (
          <div className="planner-currency" hidden>
            <select
              id={config.currencyId}
              form={config.currencyForm ?? undefined}
              aria-label="Stored plan currency"
            >
              {currencies.map(([code]) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>
      {config.statuses.map((status) => (
        <p
          key={status.id}
          id={status.id}
          className="planner-header-status helper"
          role="status"
          aria-live="polite"
        >
          {status.text}
        </p>
      ))}
      {kind === "custom" && (
        <div className="planner-example">
          <span data-example-hint role="status">
            Enter your amounts or try an example.
          </span>
          <button type="button" data-example-load>
            Load example plan
          </button>
        </div>
      )}
    </>
  );
}
