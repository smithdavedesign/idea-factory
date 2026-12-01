# wardbook — PRD

## Problem

A family member appointed conservator or guardian of an estate in California must account to the court on GC-400 / GC-405 forms, with every receipt and disbursement in schedules and a summary that balances. The painful moment is the weeks before the account is due, with a year or two of bank statements and no bookkeeping. Paid preparers quote about $2,500 for a simple annual conservatorship account (https://www.laleablack.com/conservatorship-accounting), and one guide puts each accounting at $1,500–$5,000 (https://californiacarecompass.com/planning/conservatorship-california). No first-hand California family complaint was found, so the pain is inferred from price and form complexity.

## Target user

A California family conservator or guardian of the estate who:
- qualifies for the simplified account under rule 7.575(d): no income-generating real property, no business interest, estate under $500,000 excluding the residence, and no court direction to file a standard account (https://courts.ca.gov/cms/rules/index/seven/rule7_575);
- has one or a few bank accounts that export CSV;
- prepares the account personally, or wants to hand a lawyer a finished draft.

## Competitors & gap

- Court Ledger: $350 per accounting, built for professionals, accounts approved by hand (https://court-ledger.com/).
- Preparers: from about $2,500 (https://www.laleablack.com/conservatorship-accounting).
- Fidura ($15 per ward per month) and GuardianPad ($10 per case per month) are subscriptions that name no GC-400 output (https://www.fidura.app/, https://guardianpad.com/).
- Etsy spreadsheets (about $10–$12) and the blank court forms require manual entry and checking (https://www.etsy.com/listing/4623578931/guardianship-accounting-spreadsheet).

Gap: a self-serve, one-time, California-simplified-account tool for a family filer that imports bank CSVs and refuses to call the account finished until it balances.

## MVP scope

- Eligibility check: the four rule 7.575(d) questions, with a clear "this tool does not cover your account" result when any fails.
- Bank CSV import for several accounts, with column mapping, duplicate detection and transfer matching between accounts, all in the browser.
- Categorise transactions into simplified receipt and disbursement schedules, with saved payee rules and an "uncategorised" queue.
- Beginning and ending property on hand entry, with per-account reconciliation to the statement balance.
- Summary of account where charges equal credits, with any difference shown and traced.
- Printable draft schedules laid out like GC-405(A), GC-405(C) and the summary, each total listing its source rows, plus a CSV export and a warning when a schedule exceeds five pages.
- Statement checklist: which statements to attach for each account and period.
- Free until export; $59 per accounting period unlocks the printable draft.

## Non-goals

- Standard GC-400 accounts (real property income, business interests, large estates).
- Any state other than California.
- Legal advice, e-filing, or a promise that the court will approve the account.
- Bank connections, PDF or check-image reading, AI categorisation.
- Professional fiduciaries managing many cases.
- Storing financial data on a server.

## Success metrics

- Demand test: in 21 days, at least 100 visitors from search or posts, 10 completed eligibility checks that pass, and 3 email sign-ups that state a due date. These are small because the audience is narrow.
- Willingness to pay: at least 2 pre-orders or paid unlocks at $59 within 60 days of launch. Zero means stop.
- Quality: on three hand-built sample estates, schedule totals match a manual calculation to the cent.
- Usability: a first-time user with a 200-row CSV reaches a balanced summary in under 60 minutes.

## Open questions

- Will any California family conservator say they would use this? Ask a court self-help center or caregiver community before building past M1.
- How many simplified accounts are filed each year?
- Do California rules on legal document preparation affect selling this tool?
- Can the cost be charged to the estate?
- Must the draft be copied onto the official PDF forms, or is a schedule in the same layout accepted?
- Does Court Ledger accept family conservators at $350?
