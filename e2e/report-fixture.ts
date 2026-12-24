import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

// Playwright stores downloads under random IDs without the browser filename.
export async function downloadedReport(path: string) {
  return {
    name: "report.html",
    mimeType: "text/html",
    buffer: await readFile(path),
  };
}

// Independent fixture for older input schemas inside the current report format.
export function seal(html: string) {
  return (
    html +
    "\n<!-- Financial AI Planner SHA-256 v1 " +
    createHash("sha256").update(html).digest("hex") +
    " -->"
  );
}
