# townround: **PASS**, score 4/10

**In one line:** the content spend is real, but nobody was found asking for a local round. The product sells a small add-on ($24/month, about 3–5% of a night's fee) to a scattered audience that is hard to reach. Its only fact supply (Wikidata/Wikipedia within 25 miles) can't feed 520 fresh questions a year for most towns, and those facts are the dull, encyclopedic kind of "local" that hosts already find in five minutes.

Evidence strength overall: **weak-to-moderate**. The spend on national packs is documented with vendor prices. Demand for a *local* round is inferred from one hosting guide and one UK anecdote (RESEARCH.md says so itself: "No first-hand request … was found").

---

## The forcing questions

### Q1 Demand reality: 3/10
- **Answer:** no evidence that anyone would be upset if this vanished, because nobody has asked for it.
- **What exists:**
  - Hosts pay for *national* content every week: QuizRunners at $27/kit and $199 for 10 (quizrunners.com), Big Dumb Face at $51.75–$69/event (orb-cricket-3jsn.squarespace.com/trivia-content-solutions).
  - Local rounds are recommended *advice* (quizado.com/blog/how-to-plan-pub-trivia-night). The one testimonial is a UK host who ran "a local quiz for local people" (beer52.com), and that host wrote it themselves.
- **Why it's weak:** that's the "assuming interest equals demand" pattern one step removed. Even interest is inferred; the research found none expressed. The AI-accuracy evidence (NBC Sports Boston, Water Cooler Trivia's 95%) shows why AI drafts need checking. It does not show that hosts want to *buy* a local round.
- **What would change my mind:**
  - a host forum thread or post asking "where do I get local questions";
  - a trivia company that charges extra for custom local rounds;
  - 3 of 30 DM'd hosts paying $24 before a product exists.

### Q2 Status quo: 4/10
- **Answer:** the host writes it from Wikipedia and their own knowledge of the bar and neighbourhood, or skips the local round.
- **Cost:** RESEARCH.md estimates "1–2 hours a week", which is unsourced. For a host who runs the same towns every week, the local round is also where their *own* lore lives: the bar's history, the regulars, the street that flooded last spring. Wikidata has none of that.
- **The real competitor:** the host's own head, plus the national pack that already includes current events. The workaround costs little, and the one part that's costly (fact-checking) is the part hosts can lean on their own memory for.
- **What would change my mind:** hosts saying they *drop* the local round because of the prep time.

### Q3 Desperate specificity: 4/10
- **Answer:** an independent host running 2–6 weekly nights in one metro, paid $50–$250 a night (thepennyhoarder.com), on a Sunday night with no local round, or a Wednesday dispute with no source to point to.
- **What's missing:** that's a sharp role and moment, but no named person and no quote from one. The dispute pain comes from AI-hosted nights (longform.social), not from hosts using national packs, which are already "professionally-created and fact-checked".
- **What gets a host fired:** losing the venue. Venues judge on crowd size and bar tab, not on whether one round was local.

### Q4 Narrowest wedge: 6/10
- **The wedge:** one emailed PDF, a 10-question round about *your* town with a source link under every answer, free for one week, then $24/month.
- **Why it scores higher:** it can be made by hand or with the M1 CLI and sent without any web app, Stripe flow or slides. That's the strongest part of the idea.
- **The structural catch:** the wedge works once, but the subscription has to keep working. A weekly round with no repeats for 52 weeks needs **~520 verified facts per venue per year** within a radius that still feels local. Wikidata for a 20k-person town holds a few dozen usable claims (notable births, landmarks, elevation, founding year, sister cities). The radius has to widen to the county or state within weeks, and at that point it's no longer "your town's round". RESEARCH.md lists "Small towns run out of facts" as a risk; I think it is the deciding one.

### Q6 Future-fit: 4/10
- **Answer:** probably less essential over time.
- **Why:**
  - Search-grounded LLMs with citations (already standard in consumer chat apps) make "write me 10 sourced questions about Boulder" a free 30-second prompt that a host can check themselves.
  - Quizado and Trivnow already have AI rounds; Trivnow reportedly lists source URLs. Adding a "local" preset with citations is a small feature for them, not a new company.
- **The moat:** the verification gate is good engineering, but the town facts are public and any competitor can query the same sources.

### Q5 (no product yet): what M1 users should be watched doing
- Whether the host **reads the round aloud unedited** or rewrites questions. Heavy rewrites mean the facts are right but the questions aren't bar-worthy.
- Whether teams **cheer or groan** at the local round compared with the national rounds. The host's own report of the room is the signal that matters.
- Whether anyone ever **scans a dispute QR**. If nobody does, the source-link differentiator is decoration.
- Whether the host **asks for the second week before Monday**, or forgets.
- Whether the host asks for things Wikidata can't supply (the bar's history, local sports scores, "the new taco place"). That is the real product trying to emerge, and it points to host-written or news-based content, not an encyclopedia.

---

## Premises

| # | Premise | Supported by research? |
|---|---|---|
| 1 | Hosts already pay weekly for question content. | **Yes.** QuizRunners, Big Dumb Face and Geeks Who Drink prices are documented. |
| 2 | Hosts want a local round but find it a chore rather than their craft. | **No evidence.** The research flags the opposite risk itself. |
| 3 | Wikidata and Wikipedia hold enough local facts for a weekly round that doesn't repeat for 52 weeks. | **Unverified, and likely false** for towns under ~100k. |
| 4 | Encyclopedic town facts make a fun bar round. | **Unverified.** The best local rounds are about lore and current events, not elevations. |
| 5 | Source links matter to hosts using pro packs. | **Weak.** The dispute evidence comes from AI-written nights, and pro packs are already fact-checked. |
| 6 | Independent hosts can be reached for $0. | **Weak.** Host groups restrict promotion, so the plan relies on one-by-one DMs. |

## Alternatives

**A. Minimal viable: a concierge sample round (Effort S, Risk Low).**
- DM 30 hosts listed on trivia-finder sites and offer one free sourced local round for their town, written with an LLM plus a manual check. Ask for $24 for the next four weeks.
- No code, and it answers premises 2, 4 and 5 directly.
- Reuses nothing in David's repos; zero build.

**B. Ideal architecture: the roadmap as written (Effort M–L, Risk High).**
- The CLI, the verification gate, then the slides, Stripe and the Monday scheduler.
- Well engineered, but it builds the subscription machine before the coverage problem (premise 3) is measured.

**C. Lateral: sell the verification gate, not the round (Effort M, Risk Med).**
- A "check my round" tool: paste any host's questions (AI-made or hand-written) and get back a source link per answer, or a flag.
- This attacks the documented pain (AI drafts with no sources: Quizado's "first draft", Water Cooler's 95%) for *all* rounds, not only local ones, and its fact supply is unlimited.
- Still a narrow audience.

**D. Extend an existing repo:** context search shows no trivia, events or hospitality repo of David's. The only nearby idea, squadwrap, is consumer content submitted by friends. Nothing to reuse.

**Recommendation:** if David wants to touch this at all, run A by hand. It's an afternoon of DMs and costs nothing, and it doesn't need a landing page or the validation slot.

## Scope reduction (CEO Step 0, SCOPE REDUCTION)
- **Cut** PPTX, dispute-card QR pages, Stripe, the scheduler and paste blocks for hosting apps.
- **Keep** one script that outputs a sourced round as PDF/text, and a **coverage count** (verified facts at 10, 25 and 50 miles) run on 50 towns *first*. If the median 25-mile town can't yield ~150 facts (15 weeks of rounds), the subscription can't work, whatever the demand.

## M1 feasibility (eng Step 0 and architecture)
- **Weekend?** Yes.
  - The M1 CLI is a SPARQL query, a Wikipedia fetch, a local-LLM prompt, a substring gate, a second-pass check and pdfkit output.
  - About 6–8 files, well under the complexity smell.
  - The fixture mode is good practice.
- **$0?** Yes.
  - Wikidata and Wikipedia are free with a User-Agent, and the model runs on Ollama.
  - Nothing is hosted in M1.
  - Later milestones: Cloudflare Pages free and the Resend free tier. Stripe takes fees per transaction only.
- **Architecture notes:**
  - The substring gate is sound for named entities and years. It is brittle for numeric answers (elevation "5,328 ft" vs "1,624 m"), so normalise units or exclude them.
  - The "second independent pass" on the same local model isn't independent: use a different model or a deterministic check.
  - HTTP 200 proves the page exists, not that it still says the same thing. Store a revision ID (`oldid`) for Wikipedia and cite the permalink.
- **The one test that proves M1:**
  - **Positive:** for 20 real towns of 10k–100k people, run `townround coverage` and `round`. ≥ 80% yield 10 gate-passed questions within 25 miles, and a human check of 200 shipped answers finds ≤ 4 wrong.
  - **Negative:** the fixture-based "1858 vs 1859" rejection test.

## Risks
1. **Demand is entirely inferred.** No host has asked for this.
2. **Fact exhaustion.** 520 facts a year per venue is beyond what Wikidata holds for most towns, so the round stops being local within weeks.
3. **Encyclopedic facts are dull at a bar.** The fun local material isn't in Wikidata.
4. **Small ticket, scattered audience.** $24/month from hosts reached one DM at a time means hours of selling per dollar of MRR. 50 venues = $1,200/month at best.
5. **Hosts see local knowledge as their craft** and won't outsource it.
6. **Easy for incumbents or plain LLMs with search to copy.**
7. **One wrong answer read aloud** damages the host's trust. Wikipedia vandalism shifts the blame but doesn't remove it.

## Kill criteria
David should drop it if any of these happen:
- fewer than 10 of 30 DM'd hosts accept a free sample round;
- **zero** of them pay $24 for month two;
- the coverage run shows the median 25-mile radius for a 10k–100k town yields fewer than ~150 verified facts;
- hosts who try the sample say they'd rewrite most of the questions.

## Assignment
Before any code: run `coverage`-style SPARQL counts for 10 real towns by hand (an hour), then DM 10 hosts from a trivia-finder site offering a free local round. If fewer than 3 reply with "yes, send it", stop.
