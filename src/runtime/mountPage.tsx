import { type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { AppBoundary } from "../components/AppBoundary";

export function mountPage(page: ReactNode) {
  const root = createRoot(document.getElementById("root")!);
  // Commit the initial layout before the entry module releases the first paint.
  flushSync(() => root.render(<AppBoundary>{page}</AppBoundary>));
}
