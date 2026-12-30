# Financial AI Planner design

The homepage pairs an interactive SIP or SWP projection with the inputs that drive it. Show the result and the next action first. Use short labels and let readers expand explanations, formulas and tables. Keep material assumptions, warnings and save status visible.

- Source Sans 3 is served locally. Use tabular numbers for financial comparisons. Use the navy and light palettes in `src/styles/midnight.css`, with green for active controls and teal for contributions. Use labels and line styles alongside colour in charts.
- The desktop sidebar becomes a navigation drawer on narrower screens. Keep search and theme controls accessible, with currency and report actions on the pages that use them.
- Quick tools link to salary, debt, growth and retirement planning. The calculator library puts filters beside results on wide screens and above them on phones.
- The chart and sliders in `InvestmentHero.tsx` use the shared financial lesson model and support keyboard input. Their layout is in `src/styles/investment-hero.css`.

Verification: desktop at 1440px and mobile at 390px and 320px; run `npm run check`
for models, security, production build and desktop/mobile browser coverage.

The salary planner follows income → expenses → bill reserves → emergency reserve →
available investment → goal check. An explicit remaining-money banner precedes a
single return assumption, starting at 12%. Goal inputs evaluate that investment;
they never add a second monthly allocation. The snapshot lists emergency saving
and monthly investment separately. An SVG chart distinguishes contributed money,
projected balance, the goal and an optional annual step-up, with an accessible
month slider. Extra monthly funding and yearly step-ups are alternatives, not
automatic salary deductions. The old independent goal-return field is superseded;
saved inputs and custom investment amounts remain recoverable when switching
off automatic investment of the available balance.

Fresh salary budgets and Reset start with all monetary inputs at zero. Existing
saved budgets remain intact. Keep return assumptions and valid time periods;
the worked sample is available only through an explicit Load example plan
action. Suppress shortfall dialogs while total income is zero, and show an
income-entry prompt instead of claiming an empty budget is fully assigned.

The loan planner has four steps for current loans, available money, assumptions
and results. It opens with a blank first loan and an optional example.
Its comparison cards show investing surplus after regular EMIs, paying off
loans faster and splitting surplus between both. When assets are present,
an additional card models selling one asset. Use one editable annual
return (12% on new plans), no scenario/baseline dropdowns. Overlay the available
paths in one chart with net-wealth, debt and cash/investment views, hover/tap
readouts and keyboard month exploration. Asset selection appears only when the
user chooses sale and has multiple assets. Detailed schedules and original
per-loan payment graphs stay expandable. This replaces the older cash-baseline
comparison interface described below; that engine remains for report compatibility.
The recommendation compares scheduled EMIs plus investing, the saved split
(50/50 by default), highest effective rate first and smallest balance first.
Debt freedom prioritizes earlier payoff, breaking ties by lower financing cost
after tax relief, then net wealth. The wealth option compares projected net wealth. Exclude
unfunded paths. Show the sale scenario separately with all settlement costs.
The main comparison shows a cumulative-payment graph per loan: real calendar
months on X and money paid on Y. Each loan has its own first/final EMI timeline,
with principal, total interest and total scheduled payments shown together.
Original-input loans include the full scheduled history; lender-balance loans
show payments from the comparison month onward and say earlier payments are
excluded. Fixed-rate regular payments are assumed, rather than claiming these
are verified payment records.

A separate investment graph shows money left after regular EMIs invested each
month, including EMIs released as loans finish and additional asset earnings.
Plot investment value and total contributions from zero; show the assumed annual
return beside this graph. Do not include property values in this investment
corpus. The overall timeline is derived from the latest loan ending, with a
600-month model limit, rather than a manually entered horizon. Retained asset
values and spare cash remain in optional wealth comparisons; explicit sale/use
of savings scenarios remain separate. Negative funding stays visible.

Asset income fields use “Monthly earnings” rather than rent-only language.
Show gross and net annual income yields using current asset value. Net yield
deducts vacancy, running costs and entered taxes; neither yield includes price
appreciation or loan payments. A zero asset value shows no yield instead of an
infinite percentage. Keep stored rent/rentIncluded fields compatible with reports.

Loan funding uses a direct monthly budget or take-home income less non-loan
expenses. Both include required EMIs. A one-time amount can fund eligible
prepayments today or stay invested. Keep emergency funds separate.
Do not read the salary planner's saved
investment amount or show a salary checkbox. Previously salary-linked budgets
reset to zero on migration while preserving entered loans and assets. Explicit
report imports restore the funding method and inputs.

New loans use original principal, annual rate, first EMI month and final EMI
month. Both endpoint months count toward the original term. Calculate the fixed
EMI from that term and the balance immediately before the comparison month's
payment, assuming all earlier scheduled EMIs were paid and no prior prepayments.
Show estimated EMI, remaining months and outstanding balance beside the inputs.
Changing the comparison month recalculates every original-input loan. Use the
current lender balance option when historical rates/payments changed. Preserve
older balance-based plans and original inputs in reports; never trust imported
cached EMI/balance values over the original schedule inputs.

The home page has a shared currency selector. The browser remembers this choice
across routes; planner selectors update the same preference. Home guide examples,
planner labels, charts and authored examples use that currency, with Indian
digit grouping only for INR. Amounts are not exchange-rate converted. Growth
retains its existing currency-change reset of SIP, goal and extra deposits;
currency-specific asset and expense lists remain separate. Imported reports
keep their stated currency and update the shared preference to match.

Freedom offers two explicit income methods: a monthly spending target or a
2–6% annual withdrawal from the corpus projected at the chosen stop-work age
(3% by default). The spending method displays its annualized percentage of that
age's projected corpus, after inflating the monthly goal. The corpus method
shows eligible corpus × rate ÷ 12, today's purchasing power and later shortfalls;
it must not imply that an automatically derived income covers living costs.
Older saved spending goals keep their method. Field details use accessible,
keyboard- and touch-operable info disclosures instead of long inline help.

The Finance Basics guide lives at `/learn/`, linked from the home navigation,
intro and every page's footer. It combines five interactive lessons (SIP, SWP,
return, inflation and EMI), authored SVG illustrations, optional play/pause,
keyboard-accessible sliders and a short quiz for each idea. A searchable,
category-filtered glossary covers the vocabulary used in the planners. Examples
follow the shared currency and separate contributions, growth and withdrawals.
Animation starts only on request and respects reduced-motion settings. The full
initial guide and glossary are prerendered for reading without JavaScript;
controls enhance them in the browser. Link primary investor education sources.

The home page asks “What do you want to do?” below the calculator, with four
routes: salary, loan, growth and retirement. Those four planners show one plain
sentence built from the calculation already on screen, followed by a single next
step (`PlainResult`). Sentences state assumed returns and promise nothing.

The salary planner can save on the device. This supersedes the earlier
always-written snapshot: saving is off by default, the saved key exists only
while saving is on, the legacy `intimetec-salary-budget-v1` copy is removed on
load, and nothing is written before a saved budget is restored. A currency
already chosen for the site overrides the saved budget's currency; amounts are
not converted. Other planners still save automatically.
