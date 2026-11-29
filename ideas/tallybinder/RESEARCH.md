# tallybinder — research

Researched 2026-11-29. Discovery mode.

## Summary
Volunteer PTA/PTO treasurers must reconcile every month, report to the board and hand an audit committee a signed-off year, usually from a spreadsheet or a $139–$550+/year ledger product.
tallybinder would turn a bank CSV into the monthly report, the reconciliation and the audit binder in the browser, sold per fiscal year at a proposed $39.
Confidence is **Low**: the paid category and the audit duty are documented, but no first-hand request for this narrower product was found, and free templates and a $99 kit exist.

## Evidence of the problem

**The duty is specific and written down.** A Howard County (Maryland) PTA Council audit packet, dated 2011, says an audit is required for every PTA, at fiscal year end and on any change of treasurer, by an auditor or a committee of at least three; Maryland PTAs had to send the reviewed annual report to the state PTA by September 1. The treasurer hands over the last audit report, checkbook and cancelled checks, bank statements and deposit receipts, ledger, annual financial report, receipts for bills paid, check requests, minutes with the adopted budget, and bylaws. The committee reconciles each month's bank statement against the checkbook and the treasurer's report, checks that every payment has a receipt and a request form, and checks that income and spending sit in budget categories. Listed common mistakes: unrecorded returned checks and bank charges, transactions missing from some documents, reversed digits, arithmetic errors, and the written treasurer's report not being filed. Source: http://ptachc.org/wp-content/uploads/2011/04/AUDIT.pdf (one council, old document; other states and current bylaws will differ).

**Related rules elsewhere.** A Florida PTA/PTSA treasurer form says the audit must be finished before the 990 is filed and the incoming treasurer cannot write checks until it is complete: https://hccptaptsatampafl.ptaptsa.org/_cache/files/9/8/98217c6f-655c-459f-a4f2-bee4621e95b3/658FFE90A154168D0434B1308DEADDF9.23-24-treasurer-forms.pdf (seen in a search summary).

**Filing risk.** Organisations with gross receipts normally $50,000 or less generally may file the 990-N e-Postcard, due the 15th day of the 5th month after the tax year; there is no late penalty, but three consecutive missed years revokes tax-exempt status automatically: https://www.irs.gov/charities-non-profits/annual-electronic-filing-requirement-for-small-exempt-organizations-form-990-n-e-postcard

**Handover pain.** A vendor blog says spreadsheets depend on one treasurer's knowledge and that one misclick in a shared sheet can delete a row or break a formula (vendor marketing, treat as such): https://moneyminder.com/blog/15-reasons-spreadsheets-dont-work-for-nonprofit-accounting/

**User complaints about the paid incumbent (mixed, mostly positive product).**
- A Trustpilot reviewer, 14 Nov 2025, 3 stars: "Currently they win on price/cost but over time as they increase prices that argument is slowly being lost." The same review says UI changes break workflows. The page had 13 reviews, mostly 5-star: https://www.trustpilot.com/review/moneyminder.com
- Capterra reviews, seen only through search summaries (the page refused a direct fetch): one PTA treasurer wishes the cost were "more PTA friendly" because they depend on donations and grants; another says the price rose because of bank linking while their bank is unsupported; one reports a glitch that left the PTA ending the year with much less money than the software showed; others praise reconciliation: https://www.capterra.com/p/147716/MoneyMinder/reviews/
- A forum poster called MoneyMinder on the expensive side but said it "basically does the job of treasurer for us", and another ruled out QuickBooks as too expensive (date unknown, search summary): https://test1.texags.com/forums/57/topics/3533316

**What was not found.** No forum thread of a treasurer asking for a report-and-audit-packet tool, and no figure for hours spent on a year-end audit.

## Who pays

- **Buyer:** the volunteer treasurer of a US PTA, PTO or booster club that keeps its books in a spreadsheet and has an audit or handover coming. The organisation pays or reimburses.
- **Proposed price:** $39 per fiscal year, one organisation. This price is our proposal and is untested.
- **Evidence they pay today:**
  - MoneyMinder: $299/year, free edition without transactions, 30-day trial, 990-N e-file add-on $99/year: https://moneyminder.com/pricing/
  - A vendor guide (written by Volo Cash's founder, updated 28 Oct 2026) lists FutureFund BeeKeeper $299/year, RunPTO $299/year, PTO Today Finance Manager $139/year, myPTEZ $99–$460, Membership Toolkit $550–$1,150, Volo Cash up to $325/year (more for large organisations), and says most treasurers end up on a $139–$500/year tool or a spreadsheet: https://volocash.com/guides/best-pta-treasurer-software
  - BoosterLedger sells a $99 one-time treasurer kit of templates: https://www.boosterledger.com/
- **Market size (rough):** about 23,000 National PTA local units (https://www.Wikipedia.org/wiki/P.T.A.); a directory built on nonprofit filings lists 39,337 PTA-type organisations including some boosters (https://www.causeiq.com/directory/ptas-list/). Both seen in search summaries. How many use spreadsheets is unknown.

## Competitors & alternatives

| Name | Price | Gap |
|---|---|---|
| MoneyMinder | $299/yr; free edition without transactions | Full ledger to adopt for the year; guide calls its approval workflow light; some price complaints. https://moneyminder.com/pricing/ |
| Volo Cash | 1% of expense budget, capped $325/yr; $500–$900 larger | Treasurer ledger subscription; its own guide is the source. https://volocash.com/guides/best-pta-treasurer-software |
| PTO Today Finance Manager | $139/yr ($119 Plus) | Cheapest ledger listed; called dated and bookkeeping only (competitor's view). Same guide. |
| BeeKeeper / RunPTO | $299/yr each | Subscription ledgers or suite modules. Same guide. |
| BoosterLedger kit | $99 once | Templates (monthly report, audit checklist, handoff list); no bank CSV import mentioned. https://www.boosterledger.com/ |
| Marinette treasurer spreadsheet | Paid on Etsy (price not shown) | Manual row entry, 500 transactions a year; printed audit pages are a separate product; no CSV import mentioned. https://www.getmarinette.com/treasurer-spreadsheet |
| Free treasurer report template | Appears free (only the title could be read) | One-page report; search summary says it checks bank against books for up to four funds. https://tayfg.gumroad.com/l/free-treasurer-report |
| Other free templates | Free | Tracking sheets; no audit binder. https://boosterthon.com/blog/free-pto-spreadsheet-template-monthly-bill-tracker/ |
| Spreadsheet by hand | $0 | The status quo; arithmetic and handover errors. |

The gap, stated narrowly: nothing found in this search takes the bank export a treasurer already has and produces the report, reconciliation and audit binder without moving the year into a new ledger. This was not checked exhaustively, and ledger products with CSV import (MoneyMinder lists CSV/QFX/OFX/QBO) can reach the same output.

## Technical notes
- Static web app; all parsing and PDF generation in the browser, so no bank data reaches a server. No accounts, no database, no LLM, no bank-linking API.
- Input: CSV exports (and later OFX/QFX). Column mapping screen, saved to a downloadable project file so the next treasurer can reopen the year.
- Money held as integer cents. Reconciliation: statement ending balance − outstanding checks + deposits in transit = book balance, which mirrors the resolution block in the Howard County audit report form.
- Budget categories imported from CSV; rules like "payee contains X → category Y", always editable.
- Receipts: M1 records a receipt reference per payment and lists those missing; attaching files comes later.
- Payment: a hosted checkout link and a licence key that unlocks the clean PDF binder. Hosting must allow commercial use before charging.

## Risks & open questions
- **Demand is inferred.** Paid ledgers prove treasurers or their groups spend money, not that they want this tool.
- **Free substitutes:** templates and a careful spreadsheet cover the monthly report. The paid value has to be the CSV-to-binder time saved and fewer errors.
- **Season:** the main audit window is June–August (fiscal year ending June 30 in the Maryland example). Late November allows only monthly reports, mid-year reviews and mid-year handovers.
- **Low ceiling:** at $39 a year, 100 groups is $3,900 a year.
- **Rules vary** by state PTA and bylaws; the binder must be a checklist the group edits, and must not claim to be an audit or accounting or tax advice.
- **Cash and payment apps:** cash boxes, PayPal, Square and Cheddar Up deposits arrive as lumps; splitting them may be the real work.
- **Sensitive data:** keep everything client-side; payee names can identify parents. The builder should test only with synthetic statements.
- **Reach:** search terms like "PTA treasurer report template" and "PTA audit checklist" appear contested by templates and vendor guides; search volume was not measured. Parent-group communities may restrict promotion.
- Open: do treasurers who stay on spreadsheets do so for price, habit or board rules? Would they pay $39 from their own pocket before board approval?

## Sources
- http://ptachc.org/wp-content/uploads/2011/04/AUDIT.pdf
- https://www.irs.gov/charities-non-profits/annual-electronic-filing-requirement-for-small-exempt-organizations-form-990-n-e-postcard
- https://moneyminder.com/pricing/
- https://volocash.com/guides/best-pta-treasurer-software
- https://www.trustpilot.com/review/moneyminder.com
- https://www.capterra.com/p/147716/MoneyMinder/reviews/
- https://www.boosterledger.com/
- https://www.getmarinette.com/treasurer-spreadsheet
- https://tayfg.gumroad.com/l/free-treasurer-report
- https://boosterthon.com/blog/free-pto-spreadsheet-template-monthly-bill-tracker/
- https://moneyminder.com/blog/15-reasons-spreadsheets-dont-work-for-nonprofit-accounting/
- https://hccptaptsatampafl.ptaptsa.org/_cache/files/9/8/98217c6f-655c-459f-a4f2-bee4621e95b3/658FFE90A154168D0434B1308DEADDF9.23-24-treasurer-forms.pdf
- https://test1.texags.com/forums/57/topics/3533316
- https://www.Wikipedia.org/wiki/P.T.A.
- https://www.causeiq.com/directory/ptas-list/
