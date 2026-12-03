# stayowed — PRD

## Problem
Independent travel advisors book hotel stays on commission, and hotels often pay late or never. Nobody tells the advisor that a payment is missing. Most advisors only notice months later, if they notice at all. Then they have to dig up the confirmation, work out who at the hotel to contact, and pick an escalation route: the hotel, then Onyx's status lookup, then ASTA's Report a Hotel tool, which only accepts cases 45 or more days after checkout. ASTA has recovered nearly $60,000 this way in 2026, including a $16,000 group commission paid 113 days late, and says its numbers cover only the cases advisors chose to report. Advisors who used Plan Harmony for overdue flags lose it on December 31, 2026.

## Target user
A solo or 2–5 person boutique travel advisor who books hotels (groups, weddings, luxury stays) and tracks commissions in a spreadsheet, a closing CRM (Plan Harmony) or not at all. Their painful moment: going through their bookings at month-end or tax time, they find stays from three or four months ago with no commission, and no record of whether they ever followed up.

## Competitors & gap
- **JourneyFuse** ($20–$25/advisor/mo): a full commission suite with outstanding alerts. Bookings are typed or imported, and there is no hotel chase workflow or ASTA-ready packet.
- **Tern** ($35–$49/seat/mo) and **TravelJoy** ($19–$99/mo): CRMs where commission tracking is one feature among many, without escalation steps.
- **Host-agency back offices**: often track commissions, but the advisor still does the chasing.
- **Onyx status tool / ASTA Report a Hotel**: one-booking lookups or last-step escalations. Neither keeps a ledger.
- **Spreadsheets** (Voyagr free, Etsy templates): no due dates, no reminders, no evidence trail.

**Gap:** nothing turns a forwarded hotel confirmation into an expected commission that goes overdue on its own and walks the advisor through hotel → Onyx → ASTA with drafted, dated messages, at a price aimed at advisors who don't want a full CRM.

## MVP scope
1. **Email-in intake:** a personal forwarding address plus paste-in. It extracts hotel, confirmation #, guest surname, check-in/out, nightly rate, nights and commission % (or a flat amount), and the advisor confirms before saving.
2. **Expected-commission ledger:** per-stay expected amount (rate × nights × %), status and due date (checkout + 45 days), with totals for expected, due, overdue and received.
3. **Overdue detection and weekly digest email:** stays newly past due, and the oldest open claims.
4. **Three-step chase workflow:** drafted hotel letter 1 (at the due date) and letter 2 (+14 days), each with a mailto link, a reminder to run the Onyx status lookup, and a log of every step with dates.
5. **Evidence packet:** a one-page PDF per stay (booking facts, expected amount, chase history) for ASTA's Report a Hotel tool or the host agency.
6. **Mark paid / partial / written off,** with recovery-rate and slowest-paying-hotel stats.
7. **CSV import/export,** including an import for Plan Harmony / spreadsheet exports.

## Non-goals
- Full CRM, itineraries, client invoicing or payments.
- Host-agency splits and advisor payouts (JourneyFuse covers these).
- Sending email on the advisor's behalf or acting as a collections agency.
- Cruise, tour and air commissions in the MVP (hotels only).
- Any connection to GDS or bank accounts, and no storage of card data.

## Success metrics
- **Demand test (14 days, $0):** at least 150 targeted visitors from advisor communities; at least 10 waitlist sign-ups (around 7%, in line with the bar used for earlier ideas); at least 3 clicks on "$79/year".
- **M1 usefulness:** 5 advisors forward at least 10 real confirmations each, and at least 85% of fields extract correctly without edits (measured on confirm-screen edits).
- **Value:** within 90 days of use, at least 3 advisors report a commission paid after a stayowed-drafted chase. Recovered dollars are tracked in-app.
- **Revenue:** 20 paying advisors ($79/yr ≈ $1,580 ARR) within 6 months of launch, the bar for continuing past M3.

## Open questions
- What share of independent advisors chase hotel commissions themselves rather than relying on their host agency?
- Would advisors trust forwarding guest confirmations to a new tool?
- How consistent are confirmation formats across chains, Virtuoso/consortium portals and GDS output?
- Does Onyx's status tool have a URL or format a tool could deep-link to?
- Would ASTA or a host agency list or partner with a tool like this?
- Which pricing works better: $9/mo, or a share of recovered commission (contingency)?
