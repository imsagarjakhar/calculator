import { billUnit, type Bill } from "../budget/model";

export function BillOccurrence({
  bill,
  onChange,
}: {
  bill: Bill;
  onChange: (next: Bill) => void;
}) {
  const unit = billUnit(bill);
  const count = (bill.intervalMonths || 1) / (unit === "year" ? 12 : 1);
  function choose(next: ReturnType<typeof billUnit>, every: number) {
    const intervalMonths =
      next === "once" ? 0 : every * (next === "year" ? 12 : 1);
    // Follow the interval until the user specifies a different first due date.
    const months =
      intervalMonths &&
      (!bill.intervalMonths || bill.months === bill.intervalMonths)
        ? intervalMonths
        : bill.months;
    onChange({
      ...bill,
      intervalMonths,
      intervalUnit: next === "once" ? undefined : next,
      months,
    });
  }
  return (
    <>
      <label className="budget-field">
        <span>Occurrence</span>
        <select
          aria-label="Occurrence"
          value={unit}
          onChange={(e) => {
            const next = e.target.value;
            if (next === "once" || next === "month" || next === "year")
              choose(next, 1);
          }}
        >
          <option value="month">Monthly</option>
          <option value="year">Yearly</option>
          <option value="once">One-time payment</option>
        </select>
      </label>
      {unit !== "once" && (
        <label className="budget-field">
          <span>Repeat every</span>
          <select
            aria-label="Repeat every"
            value={count}
            onChange={(e) => choose(unit, Number(e.target.value))}
          >
            {Array.from(
              { length: unit === "month" ? 12 : 5 },
              (_, i) => i + 1,
            ).map((n) => (
              <option key={n} value={n}>
                Every {n} {unit}
                {n === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
