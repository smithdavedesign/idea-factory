# wardbook — verdict: PASS, 3/10

Reviewed 2026-12-01 (gstack office-hours, CEO scope reduction, eng review; non-interactive).

**Why, in one sentence:** nobody has been found who wants this, the filers it fits are uncounted and buy rarely, and charging them for court-form preparation carries an unresolved California legal risk.

## What I checked beyond RESEARCH.md

- **Rule 7.575(d) holds.** The four eligibility conditions and the five-page fallback to standard schedules match the research. https://courts.ca.gov/cms/rules/index/seven/rule7_575
- **Court Ledger** (https://court-ledger.com/): $350 flat, marked provisional, for professionals, accounts approved by hand. It reads PDFs and images. Family conservators are neither included nor excluded. A separate search summary showed $50/month plus 10¢/page from its comparison table, so its price is unsettled.
- **Possible missed competitor, unverified.** A search summary of "Custos" (https://custos-www.pages.dev/) says it ships GC-400 and GC-405 with CSV and Quicken import. The page did not resolve when fetched and a second search found nothing, so treat it as a lead, not a fact.
- **Legal.** B&P §6400(d) lists "completing legal documents in a ministerial manner" for a self-represented person as a self-help service, and paid providers must register as legal document assistants (https://california.public.law/codes/business_and_professions_code_section_6400). The section says nothing about software, and I did not read the §6401 exemptions. A Ninth Circuit case held a web-based bankruptcy software seller to be a petition preparer that engaged in unauthorised practice (https://www.findlaw.com/legal/technology/legal-software/software-provider-liable-for-unauthorized-practice-of-law-in.html); it is a different statute and fact-limited. Whether this applies to wardbook is open.
- **Audience.** One search found no count of California estate conservatorships or family-filed accounts.
- **Family complaints.** One search for a first-hand account found none.

## Forcing questions

### Q1 Demand reality — 2/10
No family conservator has asked for this, complained about it or paid for a tool like it. The evidence is that preparers quote from about $2,500 (https://www.laleablack.com/conservatorship-accounting) and Court Ledger lists $350. That shows the job is paid work, mostly by estates and professionals. It does not show that a family filer wants to do it with software. Etsy templates at $10–$12 have no sales count. The JustAnswer pages are other states and were read only as titles.
**What would change this:** three California family filers with a due date who send a redacted CSV, and one who pays $59 before the tool is finished.

### Q2 Status quo — 4/10
The options are a paid preparer or lawyer, a spreadsheet, the blank court forms, or county self-help. The preparer quote is the best-sourced cost. The $1,500–$5,000 range comes from a guide that says providers may pay it for referrals. The research does not show what a family member who files alone actually spends in hours, or how often their account is sent back (the only rejection evidence is from an Arizona firm). If the estate pays the preparer, the family member has little reason to take on the work and the liability to save the estate money.

### Q3 Desperate specificity — 2/10
The target is a category: a California family conservator or guardian of the estate, no income property, no business, under $500,000 excluding the residence, filing personally. No person is named. Their consequence is real (a returned account, or court action against a fiduciary who files late), but it is inferred. Each filter cuts the audience again. Small estates may also get accountings waived (form GC-410 exists for that request; thresholds not checked).

### Q4 Narrowest wedge — 4/10
The smallest useful thing is a free eligibility check plus a CSV-to-balance check: "your charges and credits differ by $10.00, here is where". That is sharp and buildable. It is weak as a $59 sale, because the filer still has to get the figures onto accepted forms, attach statements and satisfy the court. Whether a look-alike schedule is accepted at all is an open question in the PRD.

**A scope hole:** GC-405(A) and (C) are capped at five pages each. By my estimate (not checked against the form), one to two years of an adult's bank transactions can easily exceed that, which pushes the filer to standard GC-400 schedules, a stated non-goal. The PRD's own 200-row usability test may sit past the limit. Count rows per page before writing any code.

### Q5 Observation (can't be answered yet)
M1 users should be watched, unaided, using their own redacted bank export:
- whether they can answer the four eligibility questions without asking what "income-generating" or "appraised value" means;
- where they stop while mapping columns and choosing categories;
- what they do with checks and transfers whose payee is blank;
- whether their disbursements exceed five pages;
- whether they trust the draft enough to file it, or hand it to a lawyer.

### Q6 Future-fit — 3/10
The court duty will persist and an aging population may add cases. The product gets no more essential: bank-statement extraction is getting cheap for everyone, Court Ledger already reads PDFs and could open to families, and a Judicial Council form change means manual upkeep. Revenue is about one purchase per case every one or two years.

## Premises

1. **Family conservators prepare simplified accounts themselves in meaningful numbers.** Not supported; no count and no first-hand account.
2. **The painful part is the arithmetic and schedules.** Partly supported by form complexity and preparer prices. Statements, court-specific practice and corrections may hurt more.
3. **They would pay $59 for a draft.** Not supported; the research calls it a hypothesis.
4. **Eligible estates fit the simplified schedules.** Doubtful, because of the five-page cap.
5. **Selling this is lawful without registration.** Not researched in RESEARCH.md; my check leaves it open.
6. **No-server processing keeps cost at $0 and records private.** Supported.
7. **No cheap or free tool already does it.** Only "not found"; the Custos lead cuts against it.

## Scope challenge (SCOPE REDUCTION)

Do nothing: families keep hiring preparers or using the blank forms, and nothing shows that is intolerable. The narrowest test is not the PRD's four milestones. It is one page with the eligibility check and a request for a due date, after asking a court self-help center whether a tool-made schedule is accepted.

## Alternatives

**A. Free eligibility checker and statement checklist (minimal).** Effort S, risk low. One static page, no payment, no form completion. Learns whether search sends anyone. Earns nothing. Reuses the idea-factory landing page and signal beacon.

**B. The PRD: CSV to GC-405 draft, $59 (ideal).** Effort M, risk high. Deterministic and private. Legal, accuracy, five-page and reach risks all land on a solo owner.

**C. Sell to paralegals and registered legal document assistants (lateral).** Effort M, risk medium. They file repeatedly and are already registered. Court Ledger is there first, and this needs the standard GC-400.

**D. Fold the bank-CSV core into tallybinder's approach.** David's nearest existing idea is a record, not a shipped product I can see. A shared import-categorise-balance engine would serve both, but it does not create demand for either.

**Recommendation:** pass. If David wants to learn more for free, do A's conversations first and build nothing.

## M1 feasibility

- **One weekend:** yes for the arithmetic, CSV import and summary. The slow part is transcribing category names and summary lines from the current forms, which the research has not done.
- **Near-zero cost:** yes. Vite static site, Papa Parse, IndexedDB, free Cloudflare or Vercel included usage, no APIs or domain.
- **Charging:** may not be $0. Legal document assistant registration, if required, involves a bond and fees (from general knowledge, not checked here) plus personal eligibility requirements.
- **Architecture:** parse, categorise, pure integer-cents core, render and print. Sound and small. The failure modes that matter are sign conventions differing by bank, transfers counted as receipts (M1 defers transfer matching to M2) and a draft that balances while being wrong because ending cash was typed to match.
- **The single test that proves M1:** on a hand-built sample estate, every schedule total and the summary match a manual calculation to the cent, and a 10.00 error shows as "unbalanced". It proves correctness, not that anyone wants it or that a court accepts it.

## Risks

- Demand is entirely inferred and the audience is uncounted.
- Unauthorised-practice or document-assistant rules may block charging.
- A wrong account harms a protected person's file and exposes the filer.
- The five-page cap may exclude typical users.
- Court-specific acceptance of non-official layouts is unknown.
- Infrequent purchase, search reach unmeasured, form upkeep.
- No visible founder fit: David's bookmarks show nothing on probate or caregiving.

## Kill criteria (for anyone who reopens it)

Drop it if any of these is true:
- a California lawyer, self-help center or the §6401 text indicates that paid preparation needs registration;
- the court will not accept a schedule that is not on the official form and the tool cannot fill that form;
- most real exports exceed five pages;
- in 21 days of asking, fewer than 3 California family filers with a due date come forward;
- no one pays $59 in advance.

**What would justify a re-review:** three such filers, a clear legal answer and a row count that fits the simplified schedules.

## Assignment

Ask one California county probate self-help center two questions: how many family conservators file their own accounts, and whether a software-made schedule in the GC-405 layout is accepted.
