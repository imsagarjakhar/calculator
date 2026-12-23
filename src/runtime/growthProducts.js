// Adapter for the shared Growth controller. Amounts belong to each product,
// while the expense editor and currency are shared across the three scenarios.
export function growthProducts({ document, el, update, fullMoney, makeField }) {
  let kind = "MF",
    plans = {},
    legacy = null;
  const num = (id) => el(id).valueAsNumber;
  const val = (id, fallback) => (el(id).value === "" ? fallback : num(id));
  const show = (id, on) => {
    el(id).hidden = !on;
  };
  const text = (id, value) => {
    el(id).textContent = value;
  };
  const all = (selector) => document.querySelectorAll(selector);
  function tab(name) {
    all("[data-growth-view]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.growthView === name)),
    );
    show("extrasPanel", name === "extras");
    document.querySelector(".panel.chart").hidden = name !== "chart";
    document.querySelector(".layout.secondary").hidden = ![
      "chart",
      "extras",
    ].includes(name);
    show("growthLifeEvents", name === "expenses");
    document.querySelector(".panel.schedule").hidden = name !== "schedule";
  }
  all("[data-growth-view]").forEach(
    (b) => (b.onclick = () => tab(b.dataset.growthView)),
  );
  tab("chart");
  function display() {
    const fd = kind === "FD",
      gold = kind === "Gold",
      mf = kind === "MF",
      frequency = el("goldFrequency").value;
    show("growthLegacy", !!legacy);
    if (legacy) text("legacyName", legacy === "FD" ? "FD" : "Gold");
    const header = document.querySelector(".planner-header");
    header.querySelector("h1").textContent = fd
      ? "Fixed deposit planner"
      : gold
        ? "Gold investment planner"
        : "From your salary to your goal";
    header.querySelector(".planner-header-description").textContent = fd
      ? "Plan deposits, interest and maturity dates."
      : gold
        ? "Compare a single purchase with regular investing."
        : "See where your monthly investments could take you.";
    all("[data-fd]").forEach((n) => (n.hidden = !fd));
    all("[data-gold]").forEach((n) => (n.hidden = !gold));
    el("monthly").parentElement.hidden = !(
      mf ||
      (gold && frequency === "monthly")
    );
    el("stepup").parentElement.hidden = !mf;
    show("annualLabel", fd || (gold && frequency === "yearly"));
    show("stepHint", mf);
    show("growthMethod", mf);
    show("extraExplanation", !fd);
    show("journey", mf);
    el("rate").min = fd ? "0" : "-20";
    text(
      "initialLabel",
      fd ? "Initial deposit" : gold ? "Initial purchase" : "Initial lump sum",
    );
    text(
      "growthRateLabel",
      fd
        ? "Annual interest (%)"
        : gold
          ? "Annual return (%)"
          : "Annual rate input (%)",
    );
    text(
      "growthTiming",
      fd
        ? "Yearly deposits start in year 2. Renewals use the same rate and term. Cash earns no interest. Expenses use cash first, then the oldest FD. Early withdrawals assume no penalty or tax."
        : gold
          ? "Initial purchase today. Yearly purchases start in year 2. Monthly purchases occur at month-end. Growth uses the annual rate divided by 12."
          : "Initial lump sum today. Monthly SIPs start at month-end and step up from month 13.",
    );
    text(
      "regularCaption",
      fd
        ? "Principal deposited"
        : gold
          ? "Planned purchases"
          : "Lump sum + SIP",
    );
    text("extraCaption", fd ? "Additional FDs" : "Extra investments");
    text("gainCaption", fd ? "Interest earned" : "Modelled gain / loss");
    text(
      "growthExtrasTab",
      fd ? "My FDs +" : gold ? "Add purchase" : "Extra investments",
    );
    text(
      "extraTitle",
      fd
        ? "Add another FD"
        : gold
          ? "Add a gold purchase"
          : "Add a one-time investment",
    );
    text(
      "extraTiming",
      fd
        ? "Starts at the beginning of the selected plan month. Blank rate and term use the current plan settings."
        : "Added at the end of the selected plan month.",
    );
    text("addExtra", fd ? "+ Add FD" : gold ? "+ Add purchase" : "+ Add extra");
  }
  function check(a, type) {
    if (!a.product) return;
    if (
      a.product !== type ||
      !["once", "monthly", "yearly"].includes(a.frequency)
    )
      throw Error("Invalid investment type or frequency.");
    if (
      (type !== "MF" && a.stepup !== 0) ||
      (type !== "Gold" && a.frequency !== "once") ||
      (type === "FD" && a.monthly !== 0) ||
      (type === "MF" && a.annual !== 0) ||
      (type === "Gold" &&
        ((a.frequency !== "monthly" && a.monthly !== 0) ||
          (a.frequency !== "yearly" && a.annual !== 0)))
    )
      throw Error("Invalid contribution schedule.");
  }
  function read(a) {
    const gold = kind === "Gold",
      fd = kind === "FD";
    if (legacy) return a;
    a.product = kind;
    a.frequency = gold ? el("goldFrequency").value : "once";
    a.initial = val("growthInitial", 0);
    a.annual = fd || a.frequency === "yearly" ? val("growthAnnual", 0) : 0;
    if (kind !== "MF") a.stepup = 0;
    if (fd || (gold && a.frequency !== "monthly")) a.monthly = 0;
    if (fd)
      Object.assign(a, {
        compound: numSelect("fdCompound"),
        term: val("fdTerm", a.years),
        followPlan: el("fdTerm").value === "",
        maturity: el("fdMaturity").value,
      });
    check(a, kind);
    return a;
  }
  function numSelect(id) {
    return Number(el(id).value);
  }
  function restore(type, a = {}, existing = false) {
    // Old FD and Gold files were monthly models. Never interpret their SIP
    // as a new lump sum or silently discard their previous step-up.
    legacy = existing && !a.product && type !== "MF" ? type : null;
    kind = legacy ? "MF" : type;
    el("growthInitial").parentElement.hidden = !!legacy;
    el("growthInitial").value = a.initial ?? (kind === "MF" ? 0 : 100000);
    el("growthAnnual").value = a.annual ?? 0;
    el("fdTerm").value = a.followPlan ? "" : (a.term ?? "");
    el("fdCompound").value = a.compound ?? 4;
    el("fdMaturity").value = a.maturity ?? "renew";
    el("goldFrequency").value = a.frequency ?? "once";
    for (const id of ["fdExtraRate", "fdExtraTerm", "extraAmount", "extraNote"])
      el(id).value = "";
    text("extraError", "");
    text("extraStatus", "");
    display();
  }
  for (const id of [
    "growthInitial",
    "growthAnnual",
    "fdTerm",
    "fdCompound",
    "fdMaturity",
    "goldFrequency",
  ]) {
    el(id).oninput = () => {
      if (id === "goldFrequency") display();
      update();
    };
  }
  function extra(a) {
    if (kind !== "FD") return {};
    const rate = val("fdExtraRate", a.rate),
      term = val("fdExtraTerm", a.term);
    if (
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 40 ||
      !Number.isInteger(term) ||
      term < 1 ||
      term > 60
    )
      throw Error("Enter an FD rate of 0–40% and a term of 1–60 whole years.");
    return { rate, term };
  }
  function edit(fields, e) {
    if (kind !== "FD") return;
    for (const [key, label] of [
      ["rate", "Annual rate (%)"],
      ["term", "FD term (years)"],
    ]) {
      const input = document.createElement("input");
      input.type = "number";
      input.min = key === "rate" ? "0" : "1";
      input.max = key === "rate" ? "40" : "60";
      input.step = key === "rate" ? "any" : "1";
      input.value = e[key];
      input.oninput = () => {
        e[key] = input.valueAsNumber;
        update();
      };
      fields.append(makeField(label, input));
    }
  }
  function render(a, o) {
    if (legacy) {
      document.querySelector(".planner-header h1").textContent =
        "Saved monthly projection";
      text(
        "growthTiming",
        "Your original monthly amounts, rate and yearly step-up are preserved.",
      );
    }
    if (kind === "MF") return;
    const fd = kind === "FD";
    text("lastLabel", fd ? "Active FDs at plan end" : "Purchase frequency");
    text(
      "last",
      fd
        ? o.deposits.filter((d) => d.value > 0).length
        : { once: "One time", monthly: "Monthly", yearly: "Yearly" }[
            a.frequency
          ],
    );
    text(
      "goalNote",
      "Projection before taxes and costs. After the plan, regular contributions continue with no new expenses or extras. " +
        (o.expenseShortfall
          ? fullMoney(o.expenseShortfall) + " unfunded expenses."
          : ""),
    );
    if (!o.activeCount)
      text(
        "extraImpactNote",
        "Add an investment to see how it changes the projected balance.",
      );
    if (!fd) return;
    el("fdSummary").replaceChildren();
    const title = document.createElement("h3");
    title.textContent = "At plan end · " + fullMoney(o.cash) + " in cash";
    el("fdSummary").append(title);
    for (const d of o.deposits) {
      const row = document.createElement("div");
      const start = new Date();
      start.setDate(1);
      start.setMonth(start.getMonth() + d.start - 1);
      const format = (date) =>
        date.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
      const opened = format(start);
      start.setMonth(start.getMonth() + 12 * d.term);
      const first = format(start);
      start.setMonth(start.getMonth() + d.maturity - d.start + 1 - 12 * d.term);
      row.textContent =
        opened +
        " · " +
        d.rate +
        "% · " +
        d.term +
        " yr · First maturity " +
        first +
        " · " +
        (d.value
          ? fullMoney(d.value) +
            (first === format(start) ? "" : " · Next maturity " + format(start))
          : "Closed");
      el("fdSummary").append(row);
    }
  }
  function table(yearly) {
    if (kind === "MF") {
      if (!yearly && num("growthInitial") > 0)
        el("tableHead").querySelectorAll("th")[1].textContent =
          "Lump sum + SIP";
      return;
    }
    text(
      "tableInfo",
      kind === "FD"
        ? "FDs start at month opening. Equivalent monthly accrual matches the selected compounding period. Expenses are paid at month-end."
        : "Purchases and growth are shown before month-end expenses.",
    );
    text("tableCaption", kind + " investment schedule");
    const headers = el("tableHead").querySelectorAll("th");
    headers[yearly ? 3 : 1].textContent = "Planned deposits";
    headers[yearly ? 4 : 3].textContent =
      kind === "FD" ? "Additional FDs" : "Extra purchases";
    headers[6].textContent = "Cumulative contributions";
    if (!yearly) headers[4].textContent = "Total deposits";
    for (const row of el("scheduleTable").querySelectorAll("tr")) {
      row.children[2]?.remove();
      if (yearly) row.children[1]?.remove();
    }
  }
  return {
    restore,
    read,
    extra,
    edit,
    render,
    table,
    tab,
    check,
    clear() {
      plans = {};
    },
    remember(a, extras) {
      plans[legacy ?? kind] = {
        inputs: a,
        extras: extras.map((e) => ({ ...e })),
      };
      return plans;
    },
    load(saved) {
      plans = saved ?? {};
    },
    get(type) {
      return plans[type];
    },
  };
}
