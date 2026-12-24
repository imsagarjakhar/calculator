import { type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { AppBoundary } from "../components/AppBoundary";

function releaseNumberOnScroll(event: WheelEvent) {
  const field = event.target;
  if (
    !event.ctrlKey &&
    event.deltaY !== 0 &&
    field instanceof HTMLInputElement &&
    field.type === "number" &&
    field === document.activeElement
  ) {
    // Stop native wheel stepping without cancelling page or panel scrolling.
    field.blur();
  }
}

export function mountPage(page: ReactNode) {
  document.addEventListener("wheel", releaseNumberOnScroll, {
    capture: true,
    passive: true,
  });
  const root = createRoot(document.getElementById("root")!);
  // Commit the initial layout before the entry module releases the first paint.
  flushSync(() => root.render(<AppBoundary>{page}</AppBoundary>));
}
