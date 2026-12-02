# townround — PRD

## Problem
Independent bar-trivia hosts buy national question packs every week ($27 per kit, $51.75–$69 per event) or run AI round generators whose output is labelled "a first draft". Neither gives them a round about the venue's own town, the round hosting guides recommend for "every kind of player". Writing one by hand takes an hour or more per town each week. If an answer read aloud turns out wrong, the host loses a dispute in front of the room with nothing to point to.

## Target user
- **Primary:** an independent trivia host running 2–6 weekly nights in bars across one metro area, paid $50–$250 a night, who already buys a weekly national pack.
- **Painful moment:** Sunday night, assembling Monday's show, with no local round. Or Wednesday, when a team argues an answer and the host has no source.
- **Secondary:** a small local trivia company (3–10 hosts) and the bar owner who runs trivia with staff and Quizado or Trivnow.

## Competitors & gap
- **QuizRunners** ($27/kit; weekly subscription with current events) and **Big Dumb Face Trivia** ($51.75–$69/event): national content, no local round, no answer sources.
- **Quizado and Trivnow:** hosting software with AI round generation. Output is generic and treated as a draft, and the host still does the local research.
- **Geeks Who Drink and local companies:** ~$195/show for a hosted night, sold to venues, not to hosts as content.
- **Gap:** a ready-to-read local round per venue per week, where every answer carries a source link and a dispute card. It adds to the pack the host already buys and does not replace it.

## MVP scope
- **Venue setup:** venue name and town/ZIP. A preview shows how many usable sourced facts exist within 10 / 25 / 50 miles.
- **Fact retrieval:** Wikidata SPARQL plus the Wikipedia API for the town and nearby entities (people born there, landmarks, teams, dates, geography), each fact stored with its URL and supporting sentence.
- **Question writer:** turns facts into 10 questions plus 1 numeric tiebreaker at a mixed difficulty (4 easy, 4 medium, 2 hard), each answer rephrased, never copied.
- **Verification gate:** an answer ships only if it appears in the supporting text, a second pass answering from the source alone matches, and the source URL returns 200. Failures are dropped.
- **Host pack output:**
  - host sheet PDF (questions, answers, source links);
  - dispute-card page with a QR code per answer;
  - 16:9 slides (PPTX + PDF);
  - a paste-ready text block for Quizado, Trivnow and Kahoot.
- **No repeats:** per-venue history so no fact repeats within 52 weeks.
- **Weekly delivery:** email every Monday 8am local time with the pack attached, plus a web link.
- **Payment:** Stripe Checkout at $24/month per venue or $59/month for up to 5 venues, with the first week free and no card needed for the sample.

## Non-goals
- Not a hosting/scoring app; hosts keep Quizado, Trivnow, Kahoot or paper.
- Not a full national pack; one local round only.
- No picture or audio rounds in v1.
- No live current-events news scraping beyond feeds whose text contains the answer verbatim.
- No hosted trivia nights and no selling to venues through sales calls.

## Success metrics
- **Accuracy:** in internal testing across 20 US towns of 5k–500k people, at least 98% of shipped answers are confirmed by a human check against the cited source (at most 4 errors in 200 questions). This is required before taking money.
- **Coverage:** at least 80% of 50 sampled US towns over 10k population yield 10 verified questions within a 25-mile radius.
- **Demand test (14 days):**
  - 30 hosts contacted directly;
  - at least 10 request a free sample round for their town;
  - at least 3 pay $24 for a month.
- **Retention:** at least 60% of paying hosts are still subscribed after 8 weekly deliveries.
- **Cost:** $0 fixed monthly cost at up to 50 venues (local or free model, free email tier).

## Open questions
- Do hosts see a local round as their own craft (and refuse to outsource it) or as a chore?
- Is a per-venue price right, or do hosts want a per-host price that covers all their towns?
- How far can a small town's radius widen before the round stops feeling local?
- Will hosts trust Wikipedia and Wikidata as dispute sources in front of a bar crowd?
- Is there a better first channel than direct DMs to hosts listed on trivia-finder sites: host Facebook groups, or bar-owner groups?
