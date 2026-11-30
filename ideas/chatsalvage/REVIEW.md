# chatsalvage — PASS, 3/10

**Why:** nobody has been found asking for this, we can't test it without a customer's Drift token, and the whole market ends within about nine weeks.

Reviewed 2026-11-30. Pre-product, startup mode, SCOPE REDUCTION. Evidence comes from RESEARCH.md plus a few searches run during this review. Those search findings are third-party summaries and are marked **[review search, unverified]**.

## Six forcing questions

### Q1. Demand reality: 2/10
**Answer:** There is no demand evidence, only reasons demand might exist.
- For: Drift's docs say there is no bulk export ([how to export](https://devdocs.drift.com/docs/how-to-export-conversations-from-drift)). Third parties give retirement on January 31, 2027 and deletion on May 1, 2027 ([ClonePartner](https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement), [dev.to](https://dev.to/david_dcosta_8c9187ffc2d/drift-shuts-off-on-january-31-2027-heres-the-developer-checklist-id-run-before-picking-an-3f90)).
- Missing: any first-hand complaint, any count of remaining customers, any sale of the $500 service, and the official Salesloft FAQ.
- Vendors writing about a sunset shows that vendors want the leads. It does not show that customers are stuck.

**What would change this:** three Drift admins with no developer who say Salesloft's export is too slow or incomplete, and one who pays.

### Q2. Status quo: 4/10
**Answer:** The workarounds are real, and several cost the buyer nothing.
- Ask the account manager or Support for an export (RESEARCH.md; no published response time). **[review search, unverified]** One summary says message content is available through its own export request. If so, the main route costs nothing extra.
- Run Drift's [official script](https://github.com/Driftt/Drift-Bulk-Export-Transcript): free, needs a developer, CSV only, and per its README selects closed conversations an agent joined.
- Buy a migration from [ClonePartner](https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement) (from $500), or take a replacement vendor's claimed free migration ([Spara](https://www.spara.com/blog/drift-sunset)).
- Do nothing and let old chats go. How many companies are content with this is unknown.

The gap (every status, readable, reconciled counts) is plausible. No source shows that a buyer cares about it.

### Q3. Desperate specificity: 3/10
**Answer:** A role, not a person: the marketing-ops or RevOps owner on Drift with admin access, no developer and a contract ending soon. The consequence ("can we still see what that lead was told?") is written by us and quoted from nobody. A company that paid Drift's reported $2,500 a month ([community post](https://community.intercom.com/api-webhooks-23/drift-is-sunsetting-here-s-how-to-get-your-data-to-fin-out-without-losing-what-matters-14872)) can usually find a developer for an afternoon or pay $500. It also has security review in front of any unknown tool that holds an admin token. The buyer who has budget has the least reason to take that risk.

### Q4. Narrowest wedge: 5/10
**Answer:** One command that takes a token, exports every status, resumes, and prints listed = exported + failed. The static HTML archive is the only other thing worth keeping. Desktop installers, the licence system, attachments and wind-down logic can all wait. The wedge is sharp. Whether anyone pays $149 for it is a guess (RESEARCH.md says so).

**Zero-effort version:** a free page that explains the three export routes and the closed-with-agent filter in the official script, with the script's fix published. That helps people but earns nothing.

### Q6. Future-fit: 0/10
**Answer:** The product becomes worthless on a known date. Value ends January 31, 2027, or earlier per contract, and M4 releases it free after May 1. Nothing carries over: no repeat purchase, no audience, and the Drift-specific code has no second use. Generalising to the next sunset is a different product that has not been researched.

## Premises

| # | Premise | Supported? |
|---|---|---|
| 1 | Drift retires January 31, 2027 and unexported data is deleted | **Mostly.** Several third parties agree; the official FAQ was not read. An April 2026 [article](https://resources.rework.com/news/sales-tech/drift-sunset-migration-playbook-sales-ops) said no hard date existed then **[review search]** |
| 2 | Customers cannot get a usable export without this | **No.** Salesloft requests, the free script and migration services exist; their quality is untested |
| 3 | Buyers without a developer will pay $149 | **No evidence** |
| 4 | Customers can still create a private app and token | **Unknown.** If false, the product does not work at all |
| 5 | A mock API is close enough to the real one | **Weak.** Drift's docs and third-party posts disagree on list and transcript paths |
| 6 | A stranger will run an unknown tool with an admin token | **No evidence** |
| 7 | Buyers can be reached through search in time | **Doubtful.** Many established vendors already publish Drift sunset pages **[review search]**; a new free-hosted page is unlikely to rank within weeks |

**Right problem?** "Keep the chat history" is real for some companies. "Sell them a tool for it" is the weak step. **If we do nothing:** they use one of the routes in Q2. **Existing code:** context search showed no repo of David's that does this; only the local-processing pattern in ideas such as tallybinder and boxcheck is similar. **Distribution:** M2 plans macOS and Windows downloads, discussed under feasibility.

## Alternatives

**A. Free open-source exporter (minimal)**
- Summary: M1 only, published with a short guide, no licence.
- Effort S. Risk Low.
- Pros: one weekend; open source eases the trust problem; real users could report the true API shapes.
- Cons: no revenue; still unverified until someone runs it; support requests land on David.
- Reuses: the official script as an API reference.

**B. Paid local app (as planned, the "ideal")**
- Summary: signed single-file app, preflight, reconciled HTML archive, $149 licence.
- Effort M to L. Risk High.
- Pros: serves the non-developer; clear price; data stays on their machine.
- Cons: M1 to M3 plus a merchant account inside weeks; signing costs; licence is easy to bypass if the source is public.
- Reuses: nothing of David's.

**C. Done-for-you export (lateral)**
- Summary: sell the run as a service before writing code.
- Effort S. Risk High.
- Pros: tests willingness to pay directly.
- Cons: David would handle customers' personal data and admin tokens; ongoing owner time; competes with ClonePartner. This conflicts with near-zero overhead, so reject it.

**D. Extend an existing repo:** not applicable; none was found.

**Recommendation:** build none for revenue. If David wants to do it as a public good or portfolio piece, take A and expect $0.

## Scope reduction (0A, 0C-bis)

Current: research only. This plan: a paid exporter with four milestones. In 12 months: switched off, by design. The narrowest testable version is a page asking Drift admins to say whether their Salesloft export worked, before any code. Even that test is poor here: the policy needs 50 visitors and a 14-day window, which would end around mid-December. That is after M2's December 13 date and just before the December 18 kill rule.

## M1 feasibility

- **One weekend:** yes. Paged listing, fetch, backoff, checkpoint, CSV, JSON, one HTML page and a mock server are a small TypeScript CLI.
- **Near-zero cost:** yes for M1 and the landing page. It runs locally, with no paid API or database.
- **Cost catch in M2:** from general knowledge, not checked here, downloads that open without OS warnings need Apple notarisation (paid developer membership) and Windows code signing (paid). Unsigned binaries that ask for an admin token will put off the target buyer.
- **Single proving test:** kill the mock run at 60 of 120, restart, and get listed 120 = exported 120 + failed 0 with no transcript fetched twice. This proves the code against our own mock. It does not prove it works against Drift.
- **Architecture issues:**
  1. Endpoint paths and field shapes are unconfirmed, so keep them in one adapter.
  2. Whether reports-based lists include bot-only and old chats is unknown. "Listed = exported" cannot detect chats that were never listed, so the completeness claim is weaker than it sounds.
  3. Contact and agent fetches add calls, so the run-time estimate (over five hours per 100,000 conversations) is a floor.
  4. The PRD puts attachments in MVP scope, but the roadmap delays them to M4.

## Risks

- No Drift test account; the first real run is a customer's.
- New private apps may no longer be creatable.
- Salesloft's export or a replacement vendor's free migration removes the need.
- Window of about nine weeks with holidays; earlier contract ends shrink it further.
- Transcripts hold personal data; an incomplete archive discovered after May 1 cannot be repaired.
- "Drift" trademark; no-affiliation wording needed.
- Success target is only $745, set against support, payment setup and signing.

## Kill criteria

If David overrides this pass, drop it at the first of these:
- Anyone shows that a new private app can no longer be created.
- Salesloft's export returns full message content within about two weeks.
- No real-account preflight or sample run by December 11, 2026 (hard stop December 18, as in the PRD).
- No paid licence by December 20, 2026.
- Shipping it requires paid code signing before any sale.

## What M1 users should be watched doing

(Q5 can't be answered before a product exists.) Watch a Drift admin who is not a developer:
- create the private app and add the three scopes, noting where they stop or ask security for approval;
- run it and compare its counts with Drift's own reports;
- search the archive for a lead they remember, including a bot-only chat;
- say, unprompted, whether this replaces their Salesloft export request.

## Assignment

Don't build. Move to the next idea. If it still nags, spend 30 minutes finding one first-hand Drift customer who says their export failed. Without that person, leave it closed.
