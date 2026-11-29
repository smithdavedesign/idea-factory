# tallybinder — PRD

## Problem
A volunteer parent-group treasurer has to reconcile each month's bank statement, report income and spending against the approved budget, and give an audit committee a file it can sign at year end or when the treasurer changes. The Howard County PTA Council audit packet lists the documents and checks, and names the usual errors: missed bank charges and returned checks, transactions not entered everywhere, reversed digits, arithmetic mistakes and unfiled reports. Treasurers do this in a spreadsheet or adopt a ledger product costing about $139–$550+ a year.

## Target user
The treasurer of one US PTA, PTO or booster club who keeps the books in a spreadsheet, can download a bank CSV, and has a board meeting, mid-year review, year-end audit or handover coming. Secondary: the incoming treasurer who inherits that file, and the audit committee that reads the binder. The organisation pays or reimburses.

## Competitors & gap
MoneyMinder ($299/yr), BeeKeeper and RunPTO ($299/yr), PTO Today Finance Manager ($139/yr) and Volo Cash (up to $325/yr, more for large groups) are ledgers a group moves into. BoosterLedger ($99 once) and Etsy-style spreadsheets are templates filled in by hand; neither page mentions bank CSV import. Free templates cover a one-page report. The gap tallybinder tests: start from the bank export, keep the existing habits, and produce the report, reconciliation and audit binder in one sitting for $39 a year. See RESEARCH.md for sources and for what was not verified.

## MVP scope
- Import a bank CSV with a column-mapping step; amounts stored as integer cents; re-importing the same rows adds no duplicates.
- Import or type the approved budget; assign each transaction to a category, with payee rules that apply to later imports and can be overridden.
- Split one deposit across several categories (for cash boxes and payment-app lump sums).
- Monthly reconciliation: statement ending balance, outstanding checks, deposits in transit, and a clear "balanced" or "off by X" result.
- Monthly treasurer report: beginning balance, income, expenses, ending balance, budget vs actual by category.
- Year-end audit binder PDF: annual report, twelve reconciliations, payments missing a receipt reference or request form, bank charges and returned items, an editable committee checklist and a signature page.
- Project file download and reopen, for handover to the next treasurer; no account and no server storage.
- Free monthly report; $39 licence unlocks the full-year binder without a watermark.

## Non-goals
- A general ledger, double-entry accounting or invoicing.
- Bank linking, payments, reimbursement approvals or fundraising collection.
- Filing the 990-N or any tax return, or giving tax, legal or audit opinions.
- Storing statements on a server, or sending them to any AI model.
- Membership, volunteers, events or messaging.
- Non-US organisations in the first version.

## Success metrics
All targets are proposed thresholds for a demand test, not forecasts.
- Demand test (14 days, a free monthly-report page plus a $39 binder pre-order button): at least 100 relevant visitors, at least 10 who finish a report (10%), at least 3 who click to pay or pre-order.
- At least 5 treasurers say they would use it on real books, and 3 of them describe their current method and what it costs in time or money.
- After M1: a treasurer goes from CSV to a balanced month in under 15 minutes unaided, in 4 of 5 trials.
- First season (June–August 2027): 20 paid binders ($780), about the price of 2.6 MoneyMinder subscriptions in total, enough to show strangers will pay.
- Zero statement data leaves the browser (checked by an automated network assertion).

## Open questions
- Will treasurers pay $39 when free templates and a $99 kit exist?
- Do they stay on spreadsheets because of price, habit or board rules?
- How much of the work is splitting cash and payment-app deposits, and can splits be fast enough?
- Which state PTA audit checklists differ enough to need presets?
- Is a late-November test meaningful, or should it run against mid-year reviews in January and the May–June handover?
- What search volume do "PTA treasurer report" and "PTA audit checklist" actually have?
