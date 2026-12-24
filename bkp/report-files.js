(function (root) {
  "use strict";
  // This public checksum detects changes. It is not a signature or proof of origin.
  const limit = 10 * 1024 * 1024;
  const invalid =
    "Cannot import this file. Choose an original, unedited HTML report downloaded from Financial AI Planner. Older reports without an integrity check are unsupported.";
  const prefix = "\n<!-- Financial AI Planner SHA-256 v1 ";
  const suffix = " -->";

  async function checksum(bytes) {
    if (!globalThis.crypto?.subtle)
      throw Error(
        "Report checks require a secure connection. Open the planner over HTTPS.",
      );
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }

  async function seal(html) {
    const bytes = new TextEncoder().encode(html);
    if (bytes.length + prefix.length + 64 + suffix.length > limit)
      throw Error("The report exceeds the 10 MB import limit.");
    return html + prefix + (await checksum(bytes)) + suffix;
  }

  async function read(file) {
    if (file.size > limit) throw Error("Choose a report no larger than 10 MB.");
    if (!file.size || !/\.html?$/i.test(file.name)) throw Error(invalid);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const offset = bytes.length - prefix.length - 64 - suffix.length;
    if (offset <= 0) throw Error(invalid);
    const body = bytes.subarray(0, offset);
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    let html, marker;
    try {
      marker = decoder.decode(bytes.subarray(offset));
      html = decoder.decode(body);
    } catch {
      throw Error(invalid);
    }
    if (
      !html.startsWith("<!doctype html>") ||
      !html.endsWith("</html>") ||
      !marker.startsWith(prefix) ||
      marker !== prefix + (await checksum(body)) + suffix
    )
      throw Error(invalid);
    return html;
  }

  const api = { read, seal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ReportFiles = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
