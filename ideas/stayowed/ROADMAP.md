# stayowed — Roadmap

## Suggested stack
- **Cloudflare Workers + Hono (TypeScript):** free tier, one deploy target for the API and the email handler.
- **Cloudflare D1:** free SQLite, enough for per-advisor ledgers.
- **Cloudflare Email Routing + Email Workers:** free inbound forwarding address per advisor.
- **Deterministic parser first, free/local LLM fallback** (through the existing LiteLLM free pool in development) for odd confirmation formats. This keeps the cost at $0.
- **Static front end (Vite + vanilla TS or Preact):** small, fast and hosted for free on Pages.
- **pdf-lib:** builds the evidence packet in the browser with no server cost.
- **Vitest (`--maxWorkers=1`):** the factory turns the exit criteria below into tests.

## M1 — Ledger from pasted confirmations (one weekend)
Deliverables:
- Paste-in confirmation parser (regex-first) for at least 3 fixture formats (Marriott-style, Hilton-style, generic consortium/GDS text).
- `POST /stays` and `GET /stays` with expected-commission math and due dates.
- Ledger page with status filters and totals.
- Mark paid, partial or written off.
- CSV export.

Exit criteria (test-checkable):
- Parsing fixture `marriott-confirmation.txt` returns `{hotel, confirmation, guestSurname, checkIn: "2026-10-02", checkOut: "2026-10-05", nightlyRate: 250.00, nights: 3}`.
- `POST /stays` with nightlyRate 250.00, nights 3 and commissionPct 10 stores expectedCommission 75.00 and dueDate = checkOut + 45 days ("2026-11-19").
- On 2026-11-20, `GET /stays?status=overdue` includes that stay. On 2026-11-19 it does not.
- `PATCH /stays/:id` with `{received: 40.00}` sets status `partial` and outstanding 35.00. `{received: 75.00}` sets status `paid`.
- A confirmation containing a 16-digit card-like number is stored with that number removed.
- `GET /stays.csv` returns a header row plus one row per stay, and the totals match the ledger.

## M2 — Email-in and chase workflow
Deliverables:
- Per-advisor forwarding address. Inbound emails become draft stays that wait for confirmation.
- Chase steps: letter 1 at the due date, letter 2 at +14 days, Onyx-check reminder, ASTA step. All drafts are editable with mailto links, and every step is logged with a date.
- Weekly digest email.

Exit criteria:
- An email posted to the inbound handler with fixture `hilton-confirmation.eml` creates a stay with status `draft`, and nothing appears in the ledger until it is confirmed.
- On the due date, `GET /stays/:id/next-step` returns `letter1` with a draft that contains the hotel name, confirmation number, stay dates and expected amount.
- After `letter1` is logged, the next step is `letter2` exactly 14 days later, then `onyx_check`, then `asta_report`.
- The digest for an advisor with 2 newly overdue stays lists exactly those 2, oldest first.

## M3 — Evidence packet, import and payments
Deliverables:
- Per-stay PDF evidence packet.
- CSV import (Plan Harmony / spreadsheet column mapping).
- Recovery-rate and slowest-hotel stats.
- Stripe Payment Link for $79/yr, plus a free tier of 10 open stays.

Exit criteria:
- The packet PDF for a stay with 3 logged chase steps contains the booking facts, the expected amount and 3 dated entries.
- Importing a 50-row fixture CSV creates 50 stays and reports duplicates by confirmation number.
- The 11th open stay on a free account returns 402 with an upgrade link.
- Recovery rate = paid-after-chase / chased, computed correctly on fixture data (e.g. 3/5 = 60%).

## M4 — Formats and partners (if M3 has 20 paying advisors)
- More confirmation formats, built from anonymised real samples.
- A cruise and tour commission option.
- Outreach to ASTA and host agencies about listing the tool.
