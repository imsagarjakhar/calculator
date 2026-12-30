# Loan repayment calculation audit

On 28 December 2026, we replayed synthetic fixed-rate loans against revision `4e6db93` and reran the checks after the fixes. The replay uses simulated schedules and returns. It does not use bank statements or historical market data.

## Results

| Check | Result |
| --- | --- |
| Loan model tests | 36 of 36 passed |
| Desktop and mobile tests for loans and planner headers | 26 of 26 passed |
| EMI, interest and total payments | 924 of 924 schedules matched to within ₹0.005 |
| Outstanding balance and months remaining at original-loan checkpoints | 4,368 of 4,368 matched |
| Scheduled payoff month in the investment path | 924 of 924 correct, up from 828 |
| 1,000 mixed plans across four strategies | All 4,000 simulations reconciled over 463,200 monthly records |
| Graph data versus the repayment and investment ledgers | 3,000 of 3,000 reconciled, including the split path |
| Final installment below the contractual EMI | All 12 previously rejected budgets accepted |
| Split produced more wealth than the recommendation | 0 of 1,000 plans, down from 21 |
| 20 loans of 600 months at 6% | All four strategies stayed finite and cleared the balances |

The scheduled grid uses seven principals from ₹10,000 to ₹1 crore, twelve rates from 0% to 24% and eleven terms from 1 to 360 months. Each EMI is independently calculated by discounting individual installments. The replay starts in January 2010 and includes simulated future months. The mixed cases use a fixed seed, one to six loans, returns from −50% to 30%, fees, lock-ins, relief, tax, surplus cash, income less expenses and one-time amounts. Portfolio checks independently value dated contributions from the simulated ledger. The ranking check compares the strategies modeled by the wizard. It does not optimize every possible allocation. Counts describe this test set only.

## Regression cases

Use current lender balance mode, a direct monthly budget, no upfront payment and no other assets. Unless stated otherwise, use the initial 12% investment return and 0.5% annual investment fee.

1. **Final installment.** With ₹5,000 outstanding at 12%, one month left and an actual EMI of ₹10,000, the wizard now accepts ₹5,050. This covers principal and ₹50 interest. Previously it reported a ₹4,950 shortfall.
2. **Scheduled payoff.** At ₹30 lakh, 9%, 240 months and a ₹30,000 budget, leave actual EMI empty. The investment path now ends at ₹0 in month 240. A tiny residual previously kept the loan open. Tests also cover missed payments and custom EMIs so genuine outstanding balances remain visible.
3. **Budget precision.** A ₹5 lakh loan at 9% for 60 months now shows an EMI of ₹10,379.18. Entering ₹10,379 shows a ₹0.18 shortfall and a whole-rupee minimum of ₹10,380. The old message showed a ₹0 shortfall.
4. **Tied payoff dates.** With ₹1 lakh at 0%, 12 months, a 5% prepayment fee and ₹8,500 per month, choose earlier payoff. Both paths clear in month 12. The wizard now recommends regular EMIs, avoiding ₹87.30 in fees.
5. **Extreme rates.** With ₹10 lakh over 600 months and a ₹1.5 lakh budget, the scheduled path ends at zero in month 600 at 36%, 60%, 90% and 120%. Before the fix, it left ₹604.46 at 60% and ₹10 lakh at 90% or 120%. For ₹1 lakh over 12 months at 1e-13%, the calculated EMI is now finite.

## Recommendation coverage

The wizard compares funded plans for highest interest first, smallest balance first, scheduled EMIs with investing, and splitting the surplus between repayment and investing. It defaults to a 50/50 split. For earlier payoff it breaks ties by lower financing costs after tax relief, then higher projected wealth. Asset sale remains a separate scenario.

For example, combine ₹3 lakh at 30% over 60 months with ₹10 lakh at 6% over 120 months. Use a ₹30,000 monthly budget, 12% return and zero investment fees, tax and prepayment costs. With wealth as the priority, the wizard now selects the split at ₹28,93,672.43. This is ₹37,025.97 more than the previously selected repayment strategy at ₹28,56,646.46 under these assumptions.

## Reproduction

Run from the repository root with the project's Node version.

```powershell
npm.cmd run test:loans
node --experimental-strip-types scripts/loan-backtest.mjs
npm.cmd run build
$env:PREVIEW_PORT = "4387"
npm.cmd run test:e2e -- loans.spec planner-headers.spec --timeout=40000
```

The backtest runs separately from the regular loan suite and exits with code 1 if a check fails.
