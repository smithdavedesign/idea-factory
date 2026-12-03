# stayowed — Research

## Summary
Independent travel advisors earn commission on hotel stays they book, but hotels often pay late or never, and nobody sends a reminder when that happens. The industry body ASTA now runs a members-only "Report a Hotel" tool and a public Hotel Watch List because of this, and Onyx launched a payment-status lookup in August 2026.
stayowed is a narrow tool for this: forward a hotel confirmation, get an expected-commission ledger, see each stay go overdue 45 days after checkout, and send a dated escalation (hotel letter → Onyx status check → ASTA-ready report).

## Evidence of the problem
- ASTA built a "Report a Hotel Commission Issue" tool for commissions still unpaid "45 days or more after a client's completed stay". By September 2026 it had recovered "nearly $60,000" for members, and ASTA publishes a quarterly Hotel Watch List of properties that don't pay. — https://globalagents.us/news/asta-opens-hotel-watch-list-public-commission-recoveries-near-60000
- Named cases from the same article: Toni Temple (Cruise Planners) received more than $16,000 113 days after her group's stay ended. Joyce Davis (Joy! Cruises and Tours) recovered $3,000 after several months of ASTA pursuit. Kelli Benitez, about an international commission: "I thought it was a lost cause." — https://globalagents.us/news/asta-opens-hotel-watch-list-public-commission-recoveries-near-60000
- Beth Butzlaff (GM, USA Virtuoso; Chair of ASTA's Consortium Council): "When payments are delayed or never arrive, advisors are forced to spend valuable time chasing down earnings instead of serving clients." — same source
- Recovery totals grew through 2026: nearly $15,000 (January), more than $45,000 (June), nearly $60,000 (September). ASTA's goal is $100,000 for 2026. — https://www.travelpulse.com/news/agents/asta-recovers-nearly-15-000-in-unpaid-hotel-commissions , https://www.travelmarketreport.com/hotels-resorts/articles/asta-publishes-quarterly-hotel-watch-list-recovered-commissions-top-45000 , https://globalagents.us/news/asta-opens-hotel-watch-list-public-commission-recoveries-near-60000
- Onyx CenterSource (which processes more than $2B a year in payments across 150,000+ hotels) launched a Commission Payment Status Tool on August 4, 2026, open to independent advisors too. Its CCO said: "one of the biggest frustrations for advisors isn't simply waiting for payment – it's not knowing where a payment stands." — https://onyxcentersource.com/news/onyx-centersource-launches-commission-payment-status-tool-to-give-travel-advisors-clearer-payment-visibility/
- One back-office vendor notes that ASTA's figures "cover only the cases advisors chose to report", so the true unpaid amount is larger and unmeasured. Its own advice is to log the expected commission, rate, payment contact and status (expected, due, chased, paid) for every booking, because "you can't chase money you never logged." — https://www.dhitiservices.com/blog/unpaid-hotel-commissions/

**Honest gap in the evidence:** there is no published measure of what share of hotel commissions go unpaid, and no first-hand forum thread was found (TravelPulse and Travel Agent West pages returned 403, and a Reddit/Facebook search returned none). The demand signal comes from an industry association building a tool, a payments company building a tool, and named advisors quoted in trade press.

## Who pays
- **Buyer:** an independent or home-based travel advisor (solo, or a 2–5 person boutique) who books hotels, especially groups, weddings and luxury stays, where one missed commission is worth hundreds to thousands of dollars.
- **Price point:** $9/month or $79/year for the hotel-commission chaser alone. That is below the commission-tracking suites listed below, which suits advisors who only need this one job done.
- **Evidence they pay for this today:**
  - JourneyFuse sells per-booking commission tracking with outstanding-commission alerts at "$25 per advisor per month, or $20 billed annually". — https://journeyfuse.com/travel-commission-tracking
  - Tern charges $49/month (or $35 annual) per seat for solo advisors, and includes commission splits and AI-read supplier statements on agency plans. — https://saascrmreview.com/tern-review/ , https://tern.travel/pricing
  - TravelJoy plans run $19–$99 per advisor per month. One review says its pricing page lists no commission tool, and a host-agency directory lists commission tracking as a feature. — https://saascrmreview.com/traveljoy-pricing/ , https://hostagencyreviews.com/travel-agency-software/traveljoy
  - Advisors buy commission-tracking spreadsheets on Etsy (paid workaround). — https://www.etsy.com/market/travel_agency_excel_template
  - Onyx offers a separate "Travel Commission Recovery" service with optional collections, positioned as paid. — https://onyxcentersource.com/news/onyx-centersource-launches-commission-payment-status-tool-to-give-travel-advisors-clearer-payment-visibility/
  - ASTA membership (paid) is the gate to the Report a Hotel tool. — https://globalagents.us/news/asta-opens-hotel-watch-list-public-commission-recoveries-near-60000

## Why now
- Plan Harmony, a CRM for advisors and boutique agencies that advertised overdue-commission flags, stopped taking sign-ups and shuts down on **December 31, 2026**. Its users need a new home for this exact job. — https://www.planharmony.com/blog/signs-youve-outgrown-spreadsheets-as-a-travel-advisor/
- ASTA's quarterly Watch List and Onyx's status tool (Aug 2026) mean there is a defined escalation path in 2026 that didn't exist before. A tool can walk an advisor through it step by step instead of leaving each advisor to work it out.

## Competitors & alternatives
| Name | Price | Gap |
|---|---|---|
| JourneyFuse | $25/advisor/mo, $20 annual | Full commission suite (host splits, payouts, forecasting). Bookings are typed, imported or created from proposals. No hotel-chase letters or ASTA packet. Closest competitor. |
| Tern | $49/seat/mo solo ($35 annual) | Full CRM. Commission tools are strongest on agency plans. Heavier than a solo advisor needs for this one job. |
| TravelJoy | $19–$99/advisor/mo | CRM and payments. Commission tracking is disputed across reviews, and there is no chase workflow. |
| Plan Harmony | n/a | Shutting down Dec 31, 2026. |
| Host-agency back office | Included in host fees | Many hosted advisors already get commission tracking (Fora says host agencies "usually include" it; page not fetched, search summary only: https://www.foratravel.com/join/resources/travel-agent-commission-tracking-software). Quality varies, and the advisor often still does the chasing. |
| Voyagr spreadsheet / Etsy templates | Free / a few dollars | Manual, with no due-date alerts, no chase drafting and no evidence trail. |
| Onyx Commission Payment Status Tool | Not stated | Looks up one booking at a time and covers only the Onyx payment path. It doesn't keep a ledger or escalate. |
| ASTA Report a Hotel | ASTA membership | Only the last step. The advisor still has to notice the missing payment and assemble the facts. |

## Technical notes
- **Intake:** a per-advisor forwarding address (Cloudflare Email Routing → Email Worker, free tier) plus paste-in text, so bookings are not retyped. A free/local LLM pulls out hotel, confirmation number, guest surname, check-in/out, room rate, nights and commission % from the confirmation. Deterministic regexes run first, and the advisor confirms the fields before anything is saved.
- **Rules:** due date = checkout + 45 days (ASTA's threshold, per the globalagents source above). Statuses: expected → due → chased (letter 1) → escalated (letter 2 + Onyx check) → reported (ASTA packet) → paid / written off.
- **Outputs:** chase letters as editable text with mailto links (no sending on the advisor's behalf in M1), plus a one-page PDF of the booking facts, dates and chase history for ASTA or the host agency.
- **Stack:** Cloudflare Workers + D1 + Email Workers (free tier), TypeScript, Hono, a static front end. No hotel or GDS API is required.
- **Data:** guest surname and stay dates only. No card numbers are stored, and anything that looks like a card number is stripped from the email body.

## Risks & open questions
- **Host agencies already track commissions** for many advisors (search summary from Fora). The real market may be advisors who are IATA-independent, or hosted advisors whose host leaves the chasing to them. This is unmeasured.
- **JourneyFuse is close** ($20–$25) and could add chase letters quickly. The wedge (email-in, hotel-only, cheaper) is thin.
- **Confirmation formats vary** a lot (chain portals, GDS, consortium booking tools). Extraction accuracy is unknown until real emails are tested.
- **Size of the pain is unmeasured.** No source gives the share of commissions that go unpaid or the hours spent chasing.
- **Reach:** advisor Facebook groups and host-agency communities restrict promotion, and the ASTA partnership route is slow.
- **Privacy:** guest names in forwarded emails need a deletion policy and an export.

## Sources
- https://globalagents.us/news/asta-opens-hotel-watch-list-public-commission-recoveries-near-60000
- https://www.travelpulse.com/news/agents/asta-recovers-nearly-15-000-in-unpaid-hotel-commissions
- https://www.travelpulse.com/news/hotels-and-resorts/astas-hotel-reporting-tool-recovers-more-than-20k-in-travel-advisor-commissions
- https://www.travelmarketreport.com/hotels-resorts/articles/asta-publishes-quarterly-hotel-watch-list-recovered-commissions-top-45000
- https://onyxcentersource.com/news/onyx-centersource-launches-commission-payment-status-tool-to-give-travel-advisors-clearer-payment-visibility/
- https://www.dhitiservices.com/blog/unpaid-hotel-commissions/
- https://journeyfuse.com/travel-commission-tracking
- https://tern.travel/pricing
- https://saascrmreview.com/tern-review/
- https://saascrmreview.com/traveljoy-pricing/
- https://hostagencyreviews.com/travel-agency-software/traveljoy
- https://www.planharmony.com/blog/signs-youve-outgrown-spreadsheets-as-a-travel-advisor/
- https://voyagr.travel/resources/commission-tracking-spreadsheet
- https://www.etsy.com/market/travel_agency_excel_template
- https://www.foratravel.com/join/resources/travel-agent-commission-tracking-software
