# Requirements: easier to use, worth coming back to

The product stays free. No database, no accounts, no collection of what people type.

## Rules for every item

- No third-party scripts, analytics, ads, new network calls or new dependencies.
- The Content Security Policy is not loosened.
- Works in light and dark themes and at phone widths.
- Every item has an automated test.
- Result sentences handle empty, invalid, shortfall, never-reached and zero inputs, name the assumed return and currency, and promise nothing.

## Now

| # | Item | Done when |
|---|------|-----------|
| 1 | All browser tests pass. | `npm run test:e2e` has no failures on desktop or mobile, and no test was skipped or loosened to get there. |
| 2 | The home page asks "What do you want to do?" with four choices: manage salary, clear a loan, grow money, retire. | Each choice opens the matching planner. The calculator and the existing page text are still there, and the block is in the prerendered HTML. |
| 3 | Salary, loan, growth and retirement planners say their result in one plain sentence. | The sentence uses only numbers the planner already calculated, names the assumed return where one matters, and changes when the inputs change. |
| 4 | Each of those results offers one clear next step. | There is one link or button next to the sentence and it works. |
| 5 | The salary planner can save on this device. | Saving is off by default and nothing typed is written until it is switched on. When on, the budget comes back after a reload. Delete removes the copy, turns saving off, keeps the numbers on screen, and another open tab cannot recreate it. The copy that earlier versions wrote silently is removed when the planner opens. Blocked or damaged storage never says "Saved". Reset and import say they replace the copy. The privacy page says exactly this. |

## Later / needs the owner

- **Visit counting.** Choose a cookie-free provider (or decide not to count). It adds a network call and a privacy-page change.
- **Ads.** Needs an approved ad account, a consent tool for EEA, UK and Switzerland visitors, and a reviewed CSP change. The privacy page must match what is actually served.
- **Hindi on the main planners.** Needs translated text checked by a fluent reader. Today only Book summaries has Hindi.
- **Install on phone.** A web app manifest, icons and an offline plan.
- **Ownership and licences.** Confirm who owns the code, artwork and name, choose a licence, and check the rights for book summaries and third-party widgets.
- **Saving in other planners.** Loan, growth, retirement, goal and bucket planners already save in the browser automatically. Decide whether they should also become opt-in.
