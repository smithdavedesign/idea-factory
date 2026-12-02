# townround — roadmap

## Suggested stack
- **Node 20 + TypeScript:** one language for the CLI, worker and web.
- **Wikidata SPARQL endpoint + Wikipedia REST API:** free, structured, citable facts.
- **Local Ollama model, or a free-tier model behind a single interface:** $0 generation, swappable.
- **SQLite (better-sqlite3):** venues, facts and question history in one file; no hosting cost.
- **pdfkit + pptxgenjs + qrcode:** host sheet, dispute cards and slides with no paid services.
- **Astro static site on Cloudflare Pages:** free landing page and sample-request form.
- **Stripe Checkout + Resend/Brevo free tier:** payments and Monday emails at $0 fixed cost.
- **Vitest (`--maxWorkers=1`):** tests that encode the exit criteria.

## M1 — one verified local round from the command line (a weekend)
**Deliverables**
- `townround round --town "Boulder, CO" --radius 25 --out ./out`, which:
  - fetches facts from Wikidata and Wikipedia;
  - writes 10 questions plus 1 tiebreaker;
  - runs the verification gate;
  - writes `round.json`, `host-sheet.pdf` and `round.txt`.
- **Fact store:** each fact has `entity_id`, `claim`, `answer`, `source_url` and `support_text`.
- **Verification gate:** answer-in-support check (normalised), second-pass match, source HTTP 200.
- **Fixture mode:** `--fixtures` uses recorded Wikidata/Wikipedia responses so tests run offline.

**Exit criteria (as tests)**
- With fixtures for a sample town, `round.json` contains exactly 10 questions and 1 tiebreaker. Every item has a non-empty `source_url` starting with `https://` and a non-empty `support_text`.
- For every shipped item, the normalised `answer` is a substring of the normalised `support_text`.
- A fixture fact whose answer is absent from its support text, such as "founded 1859" when the text says "1858", is rejected and never appears in `round.json`.
- A fixture source URL returning 404 causes its fact to be dropped.
- Difficulty mix is 4 easy, 4 medium and 2 hard.
- `host-sheet.pdf` exists, is over 1 KB, and its extracted text contains all 10 answers.
- Running twice against the same venue history produces no repeated `entity_id`+`claim` pair.
- A town with fewer than 11 verified facts within the radius exits non-zero. The message names the count found and suggests a larger radius.

## M2 — host pack and history
**Deliverables**
- Dispute-card page: one QR code per answer pointing at `source_url`.
- 16:9 slides (PPTX and PDF): one question per slide, answers at the end.
- SQLite venue table plus 52-week no-repeat history.
- Coverage preview: `townround coverage --town X` reports verified fact counts at 10, 25 and 50 miles.

**Exit criteria (as tests)**
- The PPTX has 10 question slides, 1 tiebreaker slide and 1 answers slide; that is 12 or more slides.
- Each QR code in the dispute PDF decodes to the matching item's `source_url`.
- After 52 simulated weekly rounds for one venue, no fact repeats. Week 53 may reuse week 1's facts.
- Coverage output for the fixture town returns three integers, non-decreasing with radius.

## M3 — weekly delivery and payment
**Deliverables**
- Landing page with a sample round for any town, emailed with no card required.
- Stripe Checkout: $24/month per venue, $59/month for up to 5 venues, with a webhook that activates venues.
- Monday 8am local-time job: generate, verify and email each active venue's pack. Failures go to `emit-event`.

**Exit criteria (as tests)**
- A Stripe `checkout.session.completed` test event for the 5-venue plan lets that customer add 5 venues and rejects a 6th with HTTP 402.
- The scheduler run for a venue in America/Denver on Monday sends exactly one email between 08:00 and 08:10 local time, with 3 attachments (PDF, PPTX, TXT).
- A cancelled subscription (test event) stops the next Monday's email for all of that customer's venues.
- A generation failure for one venue does not block emails for others and emits one `status: 'fail'` event.

## M4 — news question and craft controls
**Deliverables**
- Optional "this week in town" question from a city or local-outlet RSS feed, shipped only if the answer appears verbatim in the article.
- Host controls: difficulty slider, topics to exclude (e.g. sports), and swapping one question before Monday.
- Per-host plan covering all of a host's venues.

**Exit criteria (as tests)**
- A news item whose answer is not in the fetched article text is never shipped.
- With "exclude sports" set, no shipped item's entity has a sports-team or athlete type in Wikidata.
- Swapping question 3 replaces only question 3 and keeps the 10-question count and difficulty mix.
