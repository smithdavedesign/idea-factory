# stayowed review. Verdict: **PASS**, score **5/10**

**In one sentence:** the pain is real and well documented, but it is episodic, mostly handled already by host agencies and $20/month commission tools, and capped at about $1.6k ARR even if the plan succeeds. That is too thin a wedge for a founder with no access to travel advisors.

Reviewed 2026-12-03 with gstack office-hours (Startup Mode, Premise Challenge, Alternatives), plan-ceo-review Step 0 (SCOPE REDUCTION) and plan-eng-review Step 0 + Architecture, non-interactive. Policy `review.minScore` = 6.

---

## The forcing questions (pre-product routing: Q1–Q3 carry the most weight)

### Q1 Demand Reality: 5/10
**Position:** the problem is real, but the evidence shows demand for *recovery*, not for a *tracker*.
- The strongest evidence is institutional. ASTA built a "Report a Hotel" tool and a public Hotel Watch List, and Onyx (more than $2B a year in hotel payments) shipped a Commission Payment Status Tool on 2026-08-04 (RESEARCH.md: globalagents.us, onyxcentersource.com). Two organizations building tools for the same pain is better than a forum complaint.
- Named advisors lost real money: Toni Temple, $16k paid 113 days late; Joyce Davis, $3k; Kelli Benitez, "I thought it was a lost cause" (globalagents.us).
- **Against it:** ASTA's total for all of 2026 is about $60k, with a goal of $100k. Across the whole US membership that is a few dozen cases a year. The vendor quote says the real total is larger, but nobody has measured it. RESEARCH.md admits that no first-hand forum thread was found and nobody has said they would pay for a chaser.
- **Framing check:** "advisors want a commission chaser" assumes the hard part is noticing and drafting. Every named win came from ASTA's leverage (a membership body and a public watch list), not from a better letter. A tool can't supply that leverage.
- **What would change my mind:** 5+ advisors in one thread saying they lost commissions *they did not notice in time*, or a host agency saying its advisors chase hotels themselves.

### Q2 Status Quo: 4/10
**Position:** the workaround exists, it is cheap, and for many advisors someone else already runs it.
- Hosted advisors (most home-based US advisors) get commission tracking from their host's back office. Fora says hosts "usually include" it (search summary only, not fetched).
- JourneyFuse sells per-booking tracking with outstanding-commission alerts at $20–25 a month. Tern AI-reads supplier statements. TravelJoy, Voyagr's free spreadsheet and Etsy templates cover the rest (journeyfuse.com, tern.travel, voyagr.travel, etsy.com).
- Onyx's free status lookup plus ASTA's free-with-membership report cover the escalation steps.
- What remains is drafting two letters and a one-page summary. An advisor can do that from a template in ten minutes, a few times a year.

### Q3 Desperate Specificity: 5/10
**Position:** better than most ideas, because there are real names, but they point at the wrong buyer.
- Toni Temple is at Cruise Planners, a franchise/host with its own back office. The person most likely to buy is an **IATA-independent group or wedding specialist** with no host back office, who books hotel blocks where one missed commission is $1k–$16k. That person exists, but RESEARCH.md doesn't measure how many there are ("the real market may be advisors who are IATA-independent… unmeasured").
- The consequence is direct income lost. That is a strong motivator, but it happens rarely for each advisor.

### Q4 Narrowest Wedge: 5/10
- The narrowest version that is worth testing: **paste a confirmation and get the expected commission and a due date (checkout + 45 days), plus one overdue email with the hotel letter already drafted.** Leave out the PDF packet, stats and import.
- The danger is that the wedge is a template plus a date calculation. JourneyFuse already has the alert and could add a letter in an afternoon. The "$79/yr instead of $240/yr" price gap is the only moat, and it caps revenue: 20 payers is about $1,580 ARR (PRD success metric).
- Bonus push ("no setup at all"): a free *Plan Harmony exit* page that imports an export CSV and emails overdue stays. This is the only version where the why-now does the distribution work.

### Q5 Observation (pre-product): what to watch M1 users do
- Do they paste a confirmation *at the time of booking*, or only in a month-end batch? If it's batch only, the tool is a spreadsheet, and the email-in intake in M2 is the real product.
- How many fields do they correct on the confirm screen, and which formats break (consortium portals, GDS)?
- Do they actually send letter 1, or read it and close the tab? Do they edit the draft heavily?
- Do they come back without a digest prompting them? An advisor who only returns after a reminder doesn't have urgent pain.
- Did anyone log a recovered payment that they say they would otherwise have missed?

### Q6 Future-Fit: 4/10
**Position:** the trend makes this *less* essential.
- Onyx is building payment visibility. ASTA is publicising slow payers, which puts reputational pressure on hotels. CRMs are adding AI statement reconciliation (Tern). Each of these closes part of the gap stayowed would fill.
- Suppliers keep moving toward centralised commission payment (Onyx, TACS), which reduces the number of "lost" commissions to begin with.
- The only part that lasts is the evidence trail for disputes. ASTA could absorb that into its own tool.

---

## Premises
1. **Advisors lose meaningful money to unpaid hotel commissions.** *Supported* (ASTA recoveries, named cases), but nobody has measured how much.
2. **The bottleneck is noticing the miss and knowing the escalation steps.** *Partly supported* (Onyx CCO: "not knowing where a payment stands"). The wins came from ASTA's leverage, not from the advisor noticing sooner.
3. **A meaningful share of advisors chase hotels themselves rather than through a host.** *Unsupported*. Research flags it as unmeasured.
4. **Advisors will forward guest confirmations to a new tool.** *Unsupported*. It is an open question in the PRD, and guest PII raises trust and privacy concerns.
5. **Plan Harmony's shutdown on Dec 31, 2026 creates switchers.** *Single source* (planharmony.com blog). It is a real but small, one-time window, and it closes four weeks from today.
6. **Advisors are reachable for $0.** *Weak*. RESEARCH.md says advisor Facebook groups and host communities restrict promotion, and ASTA partnership is slow.

## Alternatives
- **A. Minimal viable: a free "hotel commission due-date + chase letter" generator.** A single static page: enter stay dates, rate and percentage, get the due date, the ASTA eligibility date and a hotel letter. No accounts. Effort S, risk Low. Tests whether advisors use it at all, and works as SEO bait for "unpaid hotel commission".
- **B. Ideal: the full ledger in the PRD** (email-in, digest, chase steps, PDF packet, import, stats). Effort M–L, risk High (format variance, PII, distribution). Only worth it if A shows repeat use.
- **C. Lateral: a Plan Harmony exit importer.** Takes the CSV export and gives back an overdue-commission report and a ledger. Effort S–M. It rides the one real why-now, but the window ends Dec 31, 2026, which is too soon for a 14-day test plus a build.
- **D. Extend an existing repo:** context search finds no repo of David's that fits. The closest are sibling *ideas* with the same "evidence packet for a dispute" pattern (proofpack, listvault, stayproof). Building a shared "evidence ledger + dated escalation packet" kit once would serve them all, but none of them is built yet.
- **Recommendation:** if anything, A. It's a day's work, costs nothing, and the search traffic would measure demand better than a waitlist.

## Scope reduction (CEO Step 0, SCOPE REDUCTION)
- The real outcome is *commissions recovered*. Today the most direct route to that is ASTA membership plus Onyx, both of which exist. stayowed sits upstream as a reminder layer, so it solves a proxy problem.
- Narrowest version worth testing: the wedge in Q4 (paste → due date → one overdue email with a drafted letter). Cut the PDF packet, stats, CSV import, digest and email-in until advisors come back to it unprompted.

## M1 feasibility (eng Step 0 + architecture)
- **Weekend build: yes.** ROADMAP M1 is a regex parser for 3 fixtures, two endpoints, a ledger page and CSV export. That is about 6 files, one Worker and one D1 table, well under the complexity smell.
- **Zero cost: yes.** Cloudflare Workers, D1, Pages and pdf-lib are all free tier. Cloudflare is the policy's second host. No paid API, no domain needed (workers.dev). The LLM fallback stays dev-only and local. Keep it out of production.
- **Architecture notes:**
  - Date math has to be in UTC with whole days, or the 45-day boundary test will be flaky across time zones.
  - Strip card-like numbers *before* anything is persisted, and also out of the raw email in M2.
  - Data is per advisor, so M1 needs at least a magic-link auth or a per-advisor secret URL, or the ledger is public.
  - Guest surnames need a retention and deletion policy before any real user.
- **The one test that proves M1:** POST a stay with checkOut 2026-10-05, nightlyRate 250, nights 3, commissionPct 10 → expectedCommission 75.00 and dueDate 2026-11-19. With the clock at 2026-11-19, `GET /stays?status=overdue` leaves it out; at 2026-11-20 it includes it.

## Risks
- Hosted advisors are already covered by their host, which may make the real market a small slice (IATA-independent group and wedding specialists).
- JourneyFuse ($20–25/mo) already has outstanding-commission alerts and can add letters trivially.
- The revenue ceiling is tiny: $79/yr × 20 = about $1,580 ARR as the "continue" bar.
- Distribution: advisor communities ban promotion, and David has no presence in travel trade circles. Founder fit is low (interests are dev, design, career and AI tools; travel overlap is only the traveller-side Open-Travel bot).
- Trust and PII: advisors forwarding client names and stay dates to an unknown tool.
- Confirmation formats vary widely, so extraction accuracy is unknown.
- The why-now (Plan Harmony) expires 2026-12-31, before a test plus build could catch it.
- Future-fit: Onyx, ASTA and CRMs are each closing part of the gap.

## Kill criteria
Drop it if any of these happens:
- A 14-day test with at least 150 targeted advisor visitors gets fewer than 5 signups.
- Nobody clicks the $79/yr option.
- Of the first 10 advisors contacted, more than half say their host agency already tracks and chases hotel commissions.
- No advisor can name an unpaid hotel commission from the last 12 months that they *only found late*.
- JourneyFuse or Tern ships chase letters or an ASTA packet.

## Stronger evidence than a waitlist would be
- Advisors pasting real confirmations into the free calculator (Alternative A) and coming back.
- An advisor replying with a specific stay they are chasing right now.
- A host agency or a group/wedding-specialist community agreeing to share the tool.
- Prepayment of $79 before M2.
