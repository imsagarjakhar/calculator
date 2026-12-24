import type { ReactNode } from "react";
import { billFrequency, monthlyReserve, type Bill } from "../budget/model";
import "../styles/upcoming-bills.css";

export function BillsShortcut({
  total,
  open,
}: {
  total: string;
  open: () => void;
}) {
  return (
    <button className="bills-shortcut" type="button" onClick={open}>
      <span>
        <strong>Upcoming bills</strong>
        <small>Plan renewals, fees and one-time payments in Step 3.</small>
      </span>
      <span>{total}/mo · Go to bills →</span>
    </button>
  );
}

export function UpcomingBills({
  bills,
  change,
  total,
  money,
  children,
}: {
  bills: Bill[];
  change: (bills: Bill[]) => void;
  total: number;
  money: (n: number) => string;
  children: (
    bill: Bill,
    index: number,
    save: (next: Bill) => void,
  ) => ReactNode;
}) {
  const activeId = bills.find((b) => !b.collapsed)?.id;
  function edit(id?: string) {
    change(bills.map((b) => ({ ...b, collapsed: b.id !== id })));
  }
  function add() {
    const id = crypto.randomUUID();
    change([
      ...bills.map((b) => ({ ...b, collapsed: true })),
      {
        id,
        name: "",
        amount: 0,
        reserved: 0,
        months: 12,
        intervalMonths: 12,
        emergencyCover: false,
      },
    ]);
  }
  function remove(id: string) {
    change(bills.filter((b) => b.id !== id));
  }
  return (
    <div className="upcoming-bills">
      <div className="bill-actions">
        <strong>All bills · {money(total)}/mo</strong>
        <button
          type="button"
          className="bill-create"
          disabled={bills.length >= 20}
          onClick={add}
        >
          {bills.length >= 20 ? "20 bill limit" : "＋ Add an upcoming bill"}
        </button>
      </div>
      {bills.map((bill, index) => {
        const editing = bill.id === activeId;
        const name = bill.name.trim() || "Bill " + (index + 1);
        function update(next: Bill) {
          change(bills.map((b) => (b.id === next.id ? next : b)));
        }
        return (
          <div key={bill.id}>
            {editing && children(bill, index, update)}
            <div className={editing ? "bill-controls" : "bill-row"}>
              {editing ? (
                <button
                  type="button"
                  className="bill-save"
                  onClick={() => edit()}
                >
                  Save bill
                </button>
              ) : (
                <>
                  <span className="bill-label" title={name}>
                    {name}
                  </span>
                  <span className="bill-frequency">{billFrequency(bill)}</span>
                  <strong>
                    {money(
                      monthlyReserve(bill.amount, bill.reserved, bill.months),
                    )}
                    /mo
                  </strong>
                  <button
                    type="button"
                    className="bill-edit"
                    aria-label={"Edit " + name}
                    onClick={() => edit(bill.id)}
                  >
                    Edit
                  </button>
                </>
              )}
              <button
                type="button"
                className="bill-remove"
                aria-label={"Remove bill " + (index + 1)}
                onClick={() => remove(bill.id)}
              >
                {editing ? "Remove bill" : "Remove"}
              </button>
            </div>
          </div>
        );
      })}
      {!bills.length && (
        <p>No upcoming bills. Add one above or continue to your safety net.</p>
      )}
    </div>
  );
}
