# wardbook — roadmap

## Suggested stack

- Vite + TypeScript static site: no server, so $0 hosting and no financial data leaves the browser.
- A small pure-function accounting core with money in integer cents: easy to test and no rounding drift.
- Papa Parse: reliable CSV parsing in the browser.
- IndexedDB: saves work locally between sessions.
- Print CSS for the schedules: printable draft without a PDF service.
- Vitest (one worker) and Playwright: core tests and flow screenshots.

## M1 — Balanced draft from CSV (one weekend)

Deliverables:
- Eligibility check.
- CSV import with column mapping and manual categorisation.
- Beginning and ending cash per account.
- Receipts schedule, disbursements schedule and summary of account on screen and printable.
- Sample estate data. Category names and summary lines transcribed from the current official forms.

Exit criteria:
- `checkEligibility({incomeProperty:false, businessInterest:false, estateExResidenceCents:49999999, courtDirectedStandard:false})` returns eligible; changing the value to 50000000 returns not eligible with reason "estate value"; setting any one flag to true returns not eligible.
- Importing a CSV with rows +1,200.00, -300.50 and -99.50 yields receipts 1,200.00 and disbursements 400.00.
- With beginning cash 5,000.00, receipts 1,200.00, disbursements 400.00 and ending cash 5,800.00: total charges 6,200.00, total credits 6,200.00, status "balanced".
- The same data with ending cash 5,790.00 gives status "unbalanced" with difference 10.00.
- With one uncategorised row, export is blocked and the row is listed.
- Each schedule category total equals the sum of its listed source rows.
- A Playwright run of import, categorise and summary makes no network request that contains transaction data.

## M2 — Real-world imports

Deliverables:
- Multiple accounts, transfer matching, duplicate detection, payee rules, statement checklist, local save.

Exit criteria:
- A 500.00 transfer from account A to account B adds 0.00 to receipts and 0.00 to disbursements.
- Importing the same file twice adds no new rows.
- A rule "payee contains PHARMACY" categorises all matching rows on the next import.
- Reloading the page restores all rows and categories.
- Two accounts and a 12-month period produce a checklist naming both accounts and all months.

## M3 — Court-ready layout and payment

Deliverables:
- Schedule layout checked against the current GC-405 forms, five-page warning, CSV export, $59 unlock through a hosted payment link, plain-language disclaimer.

Exit criteria:
- A disbursement schedule that paginates to six pages shows the "standard GC-400 schedule required" warning; five pages does not.
- Printable export is unavailable before unlock and available after.
- The exported CSV totals equal the on-screen summary to the cent.
- The disclaimer appears on the export's first page.

## M4 — Reach

Deliverables:
- Search pages: simplified vs standard account, GC-405 walkthrough, statement checklist; a free eligibility checker.

Exit criteria:
- Each page returns 200, has a unique title and links to the eligibility check.
- The eligibility checker works without sign-up.
