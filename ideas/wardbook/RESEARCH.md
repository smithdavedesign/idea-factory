# wardbook — research

Date: 2026-12-01. Mode: discovery.

## Summary

California family conservators and guardians must file a court accounting on Judicial Council GC-400 / GC-405 forms; paid preparers quote about $1,800–$2,500 and up, and one software product charges $350 per accounting and names only professionals as its users.
The gap to test is a low-cost, self-serve simplified accounting for a family member, built from bank CSVs, that balances before it is filed.
Confidence is low: no first-hand complaint from a California family conservator was found, and the number of such filers is unknown.

## Evidence of the problem

- The GC-400 and GC-405 forms were approved under California Rules of Court rule 7.575 and mandated by Probate Code section 2620(a). GC-400 is for standard accounts and GC-405 for simplified accounts. https://courts.ca.gov/system/files?file=itc%2Fsp07-16.pdf
- Rule 7.575(d) allows a simplified account only if all of these hold: no income-generating real property; no interest in a trade or business; appraised estate value under $500,000 excluding the conservatee's or ward's residence; and the court has not directed a standard account. If GC-405(A) or GC-405(C) would exceed five pages, the standard GC-400 receipt or disbursement schedules must be used instead. https://courts.ca.gov/cms/rules/index/seven/rule7_575
- Rule 7.575(b) requires the supporting documents, including all account statements named in Probate Code section 2620(c): an original statement or a verified electronic statement, with a verified printout allowed in some cases. https://courts.ca.gov/cms/rules/index/seven/rule7_575
- A California guide (which says providers may pay it for referrals) puts each accounting at $1,500–$5,000, typically every two years, with the first at the second anniversary on its timeline. It says each is prepared by an attorney; that was not confirmed from an official source. https://californiacarecompass.com/planning/conservatorship-california
- An Arizona firm says a conservator accounting is often not approved on the first try and more information may be ordered several times. This is another state. https://dynastylegaldoc.com/family-law/conservatorship-annual-accounting/
- Guardians in other states ask paid Q&A services how to fill out these accountings and schedules (page titles from search results, not read in full). https://www.justanswer.com/estate-law/6rkm1-i-21-year-old-son-s-guardian-nebraska.html and https://www.justanswer.com/family-law/n3s3h-fill-final-report-questions-schedule.html
- Courts publish the forms as self-help material (Riverside Superior Court). The PDF itself refused the fetch, so only the search listing was seen. https://riverside.courts.ca.gov/SelfHelp/Conservatorship/standardacctforms.pdf

**What was not found:** a forum post from a California family conservator describing this pain, any count of filers or rejected accounts, and any sales figure for a template.

## Who pays

- **Buyer:** a family member who is conservator or guardian of the estate in California, files without a paid preparer (or wants to cut the preparer's hours), and qualifies for the simplified account.
- **Price point to test:** $59 per accounting period, one-time. This is a hypothesis, not a researched willingness to pay.
- **Evidence people pay today:**
  - A preparer, Lale Black, quotes simple annual conservatorship accountings from about $2,500 and lists family conservators as clients. https://www.laleablack.com/conservatorship-accounting
  - The same firm's guardianship page was reported in search as starting around $1,800. https://www.laleablack.com/guardianship-accounting
  - Court Ledger charges $350 flat per accounting for GC-400 / GC-405 drafts. https://court-ledger.com/
  - Spreadsheet templates for guardian and conservator accounting are listed on Etsy at about $10–$12 (from the search summary; the listing refused a direct fetch, and no sales count was seen). https://www.etsy.com/listing/4623578931/guardianship-accounting-spreadsheet
- The guide cited above says conservatorship accounting costs are part of the case's expense; whether a $59 tool can be paid from the estate is an open question.

## Competitors & alternatives

| Name | Price | Gap for a California family filer |
|---|---|---|
| Court Ledger https://court-ledger.com/ | $350 per accounting, flat; table marked provisional | Closest product. Names professional fiduciaries, CPAs, paralegals and attorneys as users; new accounts approved by hand; outputs an Excel workbook in the court layout |
| Lale Black (service) https://www.laleablack.com/conservatorship-accounting | from about $2,500 | Done-for-you, priced for estates that can bear it |
| Fidura https://www.fidura.app/ | $15 per ward per month (first 25) | Copy is firm-oriented; names Maryland and federal forms; does not say it produces GC-400 |
| GuardianPad https://guardianpad.com/ | $10 per case per month (1–49) | Mentions family guardians, but names no state forms |
| Advocord (third-party review) https://guardianshipsoftware.com/advocord/Advocord-Guardianship-Software | from $4.99 per case per month (as of Nov 2025) | Targets family caregivers too; no state forms named |
| Banana Accounting template https://www.banana.ch/apps/en/node/8978 | not stated | Ledger "based on" GC-400/GC-405; no schedule mapping or bank import described |
| Etsy spreadsheets https://www.etsy.com/listing/4623578931/guardianship-accounting-spreadsheet | about $10–$12 | Manual entry; California schedule fit unknown |
| Official blank forms https://www.courts.ca.gov/documents/gc400b.pdf | free | No import, categorising or balance check |

No free tool was found that turns bank exports into balanced GC-405 schedules. That is "not found in this search", not proof that none exists.

## Technical notes

- Input: bank CSV exports. Parse in the browser; nothing needs to leave the machine, which suits financial records of a protected person.
- Rules are deterministic: assign each transaction to a receipt or disbursement category, total each schedule, fill the summary of account so that total charges equal total credits, and reconcile the ending cash to the statement balance. No AI is needed.
- The summary form GC-400(SUM)/GC-405(SUM) is required in all accounts, and GC-405(A) and GC-405(C) apply to simplified receipts and disbursements, subject to the five-page rule. https://courts.ca.gov/cms/rules/index/seven/rule7_575
- The standard disbursement set has eleven C schedules, GC-400(C)(1)–(11). https://courts.ca.gov/cms/rules/index/seven/rule7_575
- A court-published simplified form set shows the charges and credits layout. https://www.riverside.courts.ca.gov/system/files?file=simplifiedacctforms.pdf
- Line numbers, category names and page limits must be transcribed from the current official forms before coding; this research did not read them line by line.

## Risks & open questions

- **Demand is inferred.** Paid preparers show the job costs money, not that family filers want software.
- **Audience size unknown.** California family conservators of the estate who qualify for the simplified account may be few.
- **Infrequent purchase.** If accounts are usually every two years, revenue is close to one-time per case.
- **Competitor can move down.** Court Ledger could open to family filers or lower its price.
- **Legal exposure.** Whether selling form-filling software to self-represented filers in California triggers document-preparer or unauthorised-practice rules was not researched. Resolve before charging.
- **Accuracy.** A wrong account can be sent back by the court. The product must say it is a preparation aid, show every figure's source rows, and make no promise of approval.
- **Statements.** The tool cannot replace the original or verified statements the filer must attach.
- **PDF-only banks** and check images would not import in an early version.
- **Reach.** Search is the likely channel; search volume was not measured.

## Sources

- https://courts.ca.gov/cms/rules/index/seven/rule7_575
- https://courts.ca.gov/system/files?file=itc%2Fsp07-16.pdf
- https://californiacarecompass.com/planning/conservatorship-california
- https://www.laleablack.com/conservatorship-accounting
- https://www.laleablack.com/guardianship-accounting
- https://court-ledger.com/
- https://www.fidura.app/
- https://guardianpad.com/
- https://guardianshipsoftware.com/advocord/Advocord-Guardianship-Software
- https://www.banana.ch/apps/en/node/8978
- https://www.etsy.com/listing/4623578931/guardianship-accounting-spreadsheet
- https://dynastylegaldoc.com/family-law/conservatorship-annual-accounting/
- https://www.justanswer.com/estate-law/6rkm1-i-21-year-old-son-s-guardian-nebraska.html
- https://www.justanswer.com/family-law/n3s3h-fill-final-report-questions-schedule.html
- https://riverside.courts.ca.gov/SelfHelp/Conservatorship/standardacctforms.pdf
- https://www.riverside.courts.ca.gov/system/files?file=simplifiedacctforms.pdf
- https://www.courts.ca.gov/documents/gc400b.pdf
