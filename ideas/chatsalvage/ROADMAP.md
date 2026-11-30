# chatsalvage — roadmap

Hard date: the value ends January 31, 2027. M1 and M2 must ship by December 13, 2026.

## M1 — Complete export against a mock Drift API (one weekend)
Deliverables:
- Command-line tool: token from a prompt or environment variable, API base URL configurable.
- Paged conversation listing across open, closed and pending; per-conversation transcript, contact and agent fetch.
- 429 backoff using response headers; checkpoint file for resume.
- Output folder: `conversations.csv`, `raw/<id>.json`, `index.html` with client-side search, `report.json`.
- Local mock server with fixtures.

Exit criteria:
- Against a mock with 120 conversations across 3 statuses and pages of 50, `report.json` shows listed 120, exported 120, failed 0.
- A bot-only conversation (no agent) is present in `conversations.csv`.
- When the mock returns 429 once on a transcript call, the run completes with 120 exported.
- After killing the run at 60 and restarting, no already-saved transcript is requested again and the total is 120.
- A transcript that always returns 500 is listed in `report.json` failures with its ID; listed equals exported plus failed.
- A message containing `<script>` appears escaped in `index.html`.
- The token appears in no output file or log.
- An invalid token exits non-zero with a message naming the missing scope or auth failure.

## M2 — Usable by a non-developer, plus a landing page
Deliverables:
- Single-file downloads for macOS and Windows that open a local page (paste token, preflight, run, open archive).
- Setup guide with screenshots for creating the private app.
- Preflight with counts and time estimate; free 25-conversation sample.
- Search-focused landing page ("export Drift chat transcripts before January 31") on free hosting, with a no-affiliation notice and a link to the source.

Exit criteria:
- Preflight against the mock returns counts per status matching the fixtures.
- Without a licence, exactly 25 transcripts are written and the report says the run is a sample.
- The server binds only to 127.0.0.1.
- A network-recording test shows no host contacted other than the configured API base.
- The landing page contains the retirement date with its source link and the no-affiliation notice.

## M3 — Payment and first real runs
Deliverables:
- $149 licence through a merchant-of-record checkout (David creates the account), offline-verifiable signed key.
- Fixes from the first real-account run (endpoint paths, field shapes).
- Honest posts where Drift users already ask migration questions.

Exit criteria:
- A valid signed key unlocks all 120 mock conversations; a tampered key leaves the 25-conversation limit.
- One real-account run recorded with listed equal to exported plus failed (manual check, no customer data stored by us).

## M4 — Attachments and wind-down
Deliverables:
- Attachment download linked from the archive.
- After May 1, 2027: sales page switched off and the tool released free.

Exit criteria:
- A mock conversation with 2 attachments produces 2 files linked from its HTML page.
- With the sales flag off, the page shows no buy button.

## Suggested stack
- TypeScript on Node: matches the official sample, so API behaviour is easy to compare.
- Single executable build (Node SEA or Bun compile): no install steps for non-developers.
- Plain static HTML with a small in-browser search index: the archive opens offline for years.
- Vitest with a local mock server, one worker: testable without a Drift account.
- Cloudflare Pages: free hosting for the landing page.
