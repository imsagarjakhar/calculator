import type { ReactNode } from "react";
import "../styles/plain-result.css";

/** One sentence about the calculated result, followed by a single next step.
 *  Planners driven by a controller pass `id` and the controller writes the text. */
export function PlainResult({
  id,
  sentence,
  children,
}: {
  id?: string;
  sentence?: string;
  children?: ReactNode;
}) {
  return (
    <div className="plain-result">
      <p id={id} aria-live="polite">
        {sentence}
      </p>
      {children && <div className="plain-result-next">{children}</div>}
    </div>
  );
}
