# tallybinder — roadmap

## Suggested stack
- TypeScript + Vite static app: no server, so no bank data to protect and no running cost.
- Papa Parse: handles the quirks of bank CSV exports in the browser.
- pdf-lib: builds the report and binder PDFs client-side.
- Vitest (one worker) for money logic; Playwright for the main flow and the no-upload check.
- Cloudflare Pages: free static hosting; confirm its terms for commercial use before charging.
- A hosted checkout link and signed licence key (M3): no card handling in the app.

## M1 — One month, balanced (a weekend)
Deliverables:
- CSV import with column mapping and duplicate detection.
- Budget CSV import, category assignment, payee rules.
- Reconciliation and a monthly treasurer report, on screen and as PDF.
- Synthetic sample data on the page so a visitor can try it without their own statement.

Exit criterion (testable):
- Importing a fixture CSV with deposits 500.00 and 250.00, payments 120.00 and 35.50, and beginning balance 1000.00 yields income 750.00, expenses 155.50 and ending balance 1594.50.
- Importing the same fixture twice still yields 4 transactions.
- With book balance 1594.50, statement balance 1614.50, one outstanding check of 120.00 and one deposit in transit of 100.00, the reconciliation reports "balanced".
- Changing the statement balance to 1604.50 reports "off by 10.00".
- A rule "payee contains COSTCO → Hospitality" categorises a new matching row as Hospitality, and a manual override survives re-import.
- With a Hospitality budget of 400.00 and spending of 120.00, the report shows 280.00 remaining.
- A browser test that imports and exports a report records zero network requests after page load.

## M2 — Splits and handover
Deliverables:
- Split deposits across categories; mark bank charges and returned items.
- Receipt reference and request-form flags per payment.
- Project file save and reopen.

Exit criterion:
- A 300.00 deposit split 200.00 and 100.00 appears in both categories; a split totalling 290.00 is rejected.
- Saving, reloading the page and reopening the file reproduces identical report totals.
- A payment without a receipt reference appears in the "missing receipts" list and leaves it once one is added.

## M3 — Audit binder and payment
Deliverables:
- Full-year binder PDF: annual report, monthly reconciliations, exceptions list, editable checklist, signature page, and a "this is not an audit opinion" notice.
- Watermarked preview; $39 licence unlocks the clean binder.

Exit criterion:
- A 12-month fixture produces a binder with 12 reconciliation sections whose ending balances chain (each month's end equals the next month's start).
- A year with one unbalanced month shows that month as unbalanced on the summary page.
- Without a valid licence every page carries the watermark; with a valid test licence none does.

## M4 — Reach and the June season
Deliverables:
- Plain pages for "PTA treasurer report" and "PTA audit checklist" that open the tool with sample data.
- OFX/QFX import; presets for common payment-app exports.
- Checklist presets for the states users ask for, each linking its source.
- Screenshots of the main flow at desktop and phone size in the README.

Exit criterion:
- An OFX fixture and its CSV equivalent produce identical totals.
- Each landing page loads and reaches a sample report in one click in a browser test.
- Each state preset has a non-empty source URL.
