# tallybinder — PASS, 4/10

Reviewed 2026-11-29, non-interactive. Pre-product, startup mode, scope reduction.

**Why pass:** the audit duty is real, but nothing shows a treasurer wants this tool, free templates and cheap spreadsheets cover most of it, and at $39 a year with a June season it is unlikely to earn enough to justify the reach work.

It is cheap and easy to build. That is not the problem.

## The forcing questions

### Q1 Demand reality — 2/10
- **Answer:** there is no one who would be upset if this vanished. No request for a bank-CSV-to-binder tool was found, and no figure for hours spent on an audit (RESEARCH.md, "What was not found").
- **What is real:** groups pay for ledgers: MoneyMinder $299/yr (moneyminder.com/pricing), others $139–$550+ (volocash.com guide, written by a competitor's founder). A $99 template kit is offered (boosterledger.com), with no sales figures.
- **What that proves:** some groups pay to replace spreadsheets. It does not show that spreadsheet users will pay for a different thing. The price complaints (Capterra via search summaries, one 3-star Trustpilot review on a mostly 5-star page) come from people who bought the ledger.
- **Stronger evidence:** three treasurers send $39, or run a real month through a prototype and come back the next month.

### Q2 Status quo — 4/10
- **Answer:** a spreadsheet, a bank statement and a paper file given to an audit committee. The Howard County packet (ptachc.org, 2011) lists the documents, the checks and the usual errors.
- **Cost of the workaround:** not measured. No hours, no dollars lost.
- **Substitutes are strong:** a free one-page report that, per a search summary, checks bank against books (tayfg.gumroad.com), free tracking sheets (boosterthon.com), manual spreadsheets (getmarinette.com), the $99 kit. A search for this review also surfaced a Virginia PTA sample books template with a budget-vs-actual year-end report (vapta.org/?p=1368), a PTO Today audit worksheet, a Utah PTA reconciliation form and an Etsy report workbook at about $5. These are search summaries, not opened pages.
- **Gap that remains:** CSV import into a report and binder. A reconciliation for a small group is a short monthly job, so the time saved may be small.
- **What would change this:** treasurers describing several hours a month, or a binder rejected by an audit committee.

### Q3 Desperate specificity — 3/10
- **Answer:** the best candidate is a new treasurer who has inherited a messy spreadsheet and faces an audit before they can write cheques. The Florida form (hccptaptsatampafl.ptaptsa.org, search summary) says the incoming treasurer cannot write checks until the audit is complete, which is a sharp consequence.
- **Named person:** none. No quote from anyone in that position. David's bookmarks and repos show no PTA or booster connection.
- **Timing:** that person appears mostly in May–August. In late November there are few of them.
- **What would change this:** one named treasurer, found now, with a handover or mid-year review date.

### Q4 Narrowest wedge — 4/10
- **Answer:** one page: drop a bank CSV, enter statement balance and outstanding items, get a "balanced / off by X" reconciliation and a one-page monthly report PDF. No budget rules, project file or binder.
- **Would someone pay for it this week?** No. The PRD gives that part away free, and free substitutes exist. The paid part (the year-end binder) is M3 and is needed in June.
- **No-effort version:** David builds a binder by hand from one treasurer's CSV. That tests value and price without code, but needs a real treasurer and their sensitive bank data, so use only redacted or synthetic rows.

### Q5 Observation — cannot be answered yet
M1 users should be watched doing this, unaided, on their own file:
- Exporting the CSV from their bank and getting through column mapping.
- Splitting lump deposits (cash box, PayPal, Square, Cheddar Up). If this takes most of the session, the product is a split tool.
- Finding the cause of an "off by X" result.
- Comparing the PDF with the report their board already accepts, and saying what is missing.
- Returning for the second month.

### Q6 Future-fit — 3/10
- **Answer:** the reporting and audit duty will persist. The product becomes less necessary over three years: ledgers already import CSV/QFX/OFX/QBO (MoneyMinder), and a general AI assistant or spreadsheet add-on can turn a CSV into a report.
- **Remaining advantage:** data stays in the browser and the output matches what an audit committee asks for. State and bylaw differences make that upkeep for David.

## Premise challenge

| # | Premise | Supported? |
|---|---|---|
| 1 | Treasurers must reconcile, report and hand over an audit file | Partly. Documented by one council (2011) and one Florida form. |
| 2 | Spreadsheet users find this painful enough to pay | No evidence. |
| 3 | They avoid ledgers because of price | Unknown. Habit or board rules are just as likely (open question in research). |
| 4 | A CSV-to-binder tool is meaningfully better than free templates | Untested. |
| 5 | Search will reach them | Doubtful. Terms look contested by templates and vendor guides; volume not measured. |
| 6 | A 14-day test starting in late November will measure demand | No. The audit season is June–August and December is slow for volunteers. |
| 7 | A volunteer can spend $39 | Unknown. Reimbursement may need board approval. |

**Is it the right problem?** The harder pain may be handover and splitting cash deposits, not producing the report.
**If nothing is built:** treasurers keep their spreadsheets and the audit still happens.

## Alternatives

| | Approach | Effort | Risk | Pros | Cons | Reuses |
|---|---|---|---|---|---|---|
| A | Minimal: free single-page CSV reconciliation and monthly report, no payment | S | Med | Weekend or less; measures completion | No revenue; search traffic slow | Papa Parse, pdf-lib |
| B | Ideal: the roadmap through M4 (splits, handover file, binder, licence, state presets) | L | High | Complete audit story | Weeks of work before any proof; checklist upkeep | Roadmap as written |
| C | Lateral: a $19 one-time printable audit and handover kit, tested in April–May | S | Med | Tests willingness to pay with no app | Competes with free forms and the $99 kit | BoosterLedger-style format |
| D | Park and retest in April 2027 after finding three treasurers | XS | Low | Matches the season; costs nothing | May never be picked up | RESEARCH.md |

Context search found no repo of David's to extend. Related ideas (covercheck, hourmark, vendorfile) share the "dated audit file" shape but not the buyer or the code.

**Recommendation:** D. If revisited, run A in April and require pre-payment for the binder.

**12-month view:** today nothing; this plan gives a seasonal $39 utility; the ideal is recurring use across many groups, which a stateless, account-free tool does little to create.

## M1 feasibility (engineering)

- **One weekend:** yes. Static TypeScript app, two libraries, a few modules. No server or database.
- **Near-zero cost:** yes. Cloudflare free hosting, no paid API, no domain needed.
- **Scope:** PDF export and payee rules could be deferred. Reconciliation arithmetic and CSV import are the core.
- **Data flow:** file → parse → column map → integer cents → categorise → reconcile → report → PDF. All in the browser.
- **Issues to fix before building:**
  1. Duplicate detection can delete real money: two identical rows (two $20 deposits on one day) must both survive. Dedupe on occurrence count or bank transaction id, and add that fixture.
  2. Bank CSVs differ: split debit/credit columns, negative signs, parentheses, preamble lines. The exit criteria test one clean file.
  3. "Zero network requests after page load" conflicts with the pipeline's visit beacon and the demand test's "finished a report" count. Assert that no statement data is sent, and allow a payload-free event.
  4. The roadmap names Cloudflare Pages; policy.json's second host is Cloudflare Workers. Static assets there work.
  5. A client-side licence check can be bypassed. Acceptable at $39.
- **The one test:** a browser test imports the fixture twice, reconciles, and gets income 750.00, expenses 155.50, ending 1594.50, 4 transactions and "balanced", with no statement data in any request. This proves it works, not that anyone wants it.

## Risks
- Demand is inferred from ledger sales.
- Free and very cheap substitutes.
- Wrong season for the test; first real revenue window is June 2027.
- Low ceiling: 100 groups is $3,900 a year; the PRD's first-season target is $780.
- Volunteer treasurers turn over, so repeat purchase is weak.
- Reach: parent communities may restrict promotion; search is contested.
- Payee names can identify parents; a wrong total in a signed report damages trust.
- State and bylaw variation creates upkeep and the risk of seeming to give audit advice.

## Kill criteria
If revisited in April 2027, drop it when any of these holds after 14 days:
- Fewer than 50 relevant visitors can be reached without spending money.
- Fewer than 10% of at least 100 visitors finish a report.
- Fewer than 3 click to pay or pre-order at $39.
- Fewer than 3 of 5 interviewed treasurers can state what their current method costs in time or money.
- Splitting deposits dominates the session and cannot be made fast.

## Assignment
Do not build. Before spending anything more on it, find three spreadsheet-using treasurers with a dated audit or handover and ask each to walk through their last one. Come back in April only if at least two describe real pain and would pay.
