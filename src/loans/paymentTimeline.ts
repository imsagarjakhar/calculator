import {
  installment,
  payment,
  loanTimelineMonths,
  type Loan,
} from "./model.ts";
import { originalLoanSchedule } from "./origination.ts";

export type AmountPoint = {
  month: number;
  amount: number;
  invested?: number;
  balance?: number;
};

export function loanPaymentTimeline(loan: Loan, comparisonMonth: string) {
  const original = loan.inputMode === "original";
  const originalSchedule = original
    ? originalLoanSchedule(loan, comparisonMonth)
    : null;
  const principal = original ? (loan.originalAmount ?? 0) : loan.balance;
  const firstMonth = original
    ? (loan.firstEmiMonth ?? comparisonMonth)
    : comparisonMonth;
  const months = Math.min(
    600,
    originalSchedule?.originalMonths ?? loanTimelineMonths(loan) ?? 600,
  );
  const emi = payment(loan);
  const contract = original ? { ...loan, balance: principal, months } : loan;
  const points: AmountPoint[] = [{ month: 0, amount: 0, balance: principal }];
  let balance = principal,
    totalPaid = 0,
    totalInterest = 0;
  for (let month = 1; month <= months && balance > 1e-7; month++) {
    const {
      interest,
      required: paid,
      closing,
    } = installment(contract, balance, month);
    totalInterest += interest;
    totalPaid += paid;
    balance = closing;
    if (balance < 1e-7) balance = 0;
    points.push({ month, amount: totalPaid, balance });
  }
  return {
    points,
    firstMonth,
    principal,
    emi,
    totalPaid,
    totalInterest,
    remaining: balance,
    includesEarlierPayments: original,
  };
}
