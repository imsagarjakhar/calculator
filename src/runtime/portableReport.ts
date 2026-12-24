import ReportFiles from "planner:engine:report-files";

type Table = { title: string; headers: string[]; rows: (string | number)[][] };

export const escape = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export async function downloadReport(
  title: string,
  filename: string,
  kind: string,
  plan: unknown,
  tables: Table[],
  assumptions: string,
  reportSummary = "",
) {
  const data = JSON.stringify({
    schema: "money-planner-portable-report",
    version: 1,
    kind,
    plan,
  }).replace(/</g, "\\u003c");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escape(title)} | Financial AI Planner</title><style>body{font:15px/1.6 Arial,sans-serif;color:#183241;background:#f4f7f9;margin:0}main{max-width:1050px;margin:auto;padding:32px}h1{line-height:1.2}section{margin:28px 0;overflow:auto}table{border-collapse:collapse;width:100%;background:white}th,td{padding:10px;text-align:left;border:1px solid #d2dce1}th{background:#e5efed}.restore-data{display:none}@media print{body{background:white}main{padding:0}thead{display:table-header-group}tr{break-inside:avoid}}</style></head><body><main><p>Financial AI Planner / SAVED CALCULATION</p><h1>${escape(title)}</h1>${reportSummary}<p>Saved ${escape(new Date().toISOString())}. Private offline report.</p><p>Import this original HTML file in the matching planner to restore your inputs. PDF copies cannot restore a plan.</p>${tables.map((t) => `<section><h2>${escape(t.title)}</h2><table><thead><tr>${t.headers.map((h) => `<th>${escape(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((row) => `<tr>${row.map((v) => `<td>${escape(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></section>`).join("")}<p>${escape(assumptions)}</p></main><script id="money-planner-restore-data" class="restore-data" type="application/json">${data}</script></body></html>`;

  const url = URL.createObjectURL(
    new Blob([await ReportFiles.seal(html)], { type: "text/html" }),
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPortablePlan(
  file: File,
  kind: string,
): Promise<unknown> {
  const text = await ReportFiles.read(file);
  // Parse only inert data. Never instantiate imported markup or fetch its resources.
  const blocks = [
    ...text.matchAll(
      /<script id="money-planner-restore-data" class="restore-data" type="application\/json">([^<]*)<\/script>/g,
    ),
  ];
  if (blocks.length !== 1)
    throw Error("Choose an original HTML report from this planner.");
  let data;
  try {
    data = JSON.parse(blocks[0][1]);
  } catch {
    throw Error("The saved report data is invalid.");
  }

  if (
    data?.schema !== "money-planner-portable-report" ||
    data.version !== 1 ||
    data.kind !== kind
  )
    throw Error("Choose an original report for this planner.");

  return data.plan;
}
