# chatsalvage — research (2026-11-30)

## Summary
Drift is being retired (third-party articles citing Salesloft's FAQ give January 31, 2027, or contract end if earlier), and it has no bulk transcript export button: transcripts come out through the API.
The free routes found are a developer script that writes CSV, or building your own; one migration vendor starts at $500 per project.
The idea: a run-it-yourself tool for the RevOps or marketing-ops person who has no developer, producing a complete, searchable, reconciled archive. Short window, one-time sale, no first-hand complaint found yet.

## Evidence of the problem
- Drift's developer docs: "Drift does not have a bulk export functionality for all conversation data. (Mostly for performance considerations.)" https://devdocs.drift.com/docs/how-to-export-conversations-from-drift
- Drift's documented method is to page through the conversation list, then fetch each conversation and its transcript, with an access token from an app you create. https://devdocs.drift.com/docs/bulk-conversations-transcript-export
- A migration vendor's article (dated 2026-11-16), citing Salesloft's FAQ: Drift retires January 31, 2027 or at contract end if first; data is held offline through April 30, 2027; unexported data is permanently deleted May 1, 2027; playbook logic does not export. https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement
- A developer post (author sells a competing chatbot) gives the same dates, says export requests go through the account manager or support with no published response time, and advises exporting through the API while it answers. https://dev.to/david_dcosta_8c9187ffc2d/drift-shuts-off-on-january-31-2027-heres-the-developer-checklist-id-run-before-picking-an-3f90
- A vendor-affiliated Intercom community post advises budgeting 2–3 weeks for transcript extraction. It was posted before the date was published and has no replies. https://community.intercom.com/api-webhooks-23/drift-is-sunsetting-here-s-how-to-get-your-data-to-fin-out-without-losing-what-matters-14872
- **Not found:** any first-hand complaint from a Drift customer about getting data out, any count of remaining Drift customers, and the official Salesloft FAQ itself (only third-party citations of it). Demand is inferred from the deadline, the missing export button and vendors selling the work.

## Who pays
- **Buyer:** the marketing-ops or RevOps owner of a company still on Drift, who has to keep chat history (leads, support promises) after the contract ends and has no developer time.
- **They have budget:** the same Intercom community post says Drift's minimum entry was $2,500 a month. https://community.intercom.com/api-webhooks-23/drift-is-sunsetting-here-s-how-to-get-your-data-to-fin-out-without-losing-what-matters-14872
- **Paid workaround:** ClonePartner sells the migration as a service: "One fixed price per project, starting at $500." https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement
- **Proposed price (a guess to test, not evidence):** $149 one-time per Drift account, with a free count and a 25-conversation sample.
- **Weakness:** the $500 figure is an asking price. No source shows how many companies bought it.

## Competitors & alternatives
| Name | Price | Gap |
|---|---|---|
| Driftt/Drift-Bulk-Export-Transcript (official sample script) https://github.com/Driftt/Drift-Bulk-Export-Transcript | Free | Needs Node, a terminal and a .env file; CSV only; README selects closed conversations that had an agent participate, so open or bot-only chats appear to be left out; no stated rate-limit handling or resume |
| ClonePartner migration service https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement | From $500 per project | Service engagement aimed at moving into a new platform; more than someone who only needs an archive wants |
| Help Desk Migration (Relokia) https://help-desk-migration.com/drift-alternatives/ | Not found published | Migration into another help desk, not a standalone archive |
| Spara (replacement platform) https://www.spara.com/blog/drift-sunset | Says it offers Drift customers free migration (vendor claim, terms unverified) | Only if you buy Spara |
| Salesloft export request | Included in contract (per third-party articles) | No published response time; format not found |
| Write your own against the API https://devdocs.drift.com/docs/retrieving-a-conversations-transcript | Developer time | Pagination, rate limits, resume and readable output are all yours to build |

No no-code, self-serve archive tool was found in the searches run on 2026-11-30. That is not proof none exists.

## Technical notes
- Private app, no review: "Note that implementing OAuth is not required for private applications." Installing the app reveals a non-expiring access token. https://devdocs.drift.com/docs/quick-start.md
- API use is free to all customers; default rate limit is 600 requests a minute, returned in response headers. https://devdocs.drift.com/docs/faqs.md
- Scopes needed: conversation_read, user_read, contact_read. https://devdocs.drift.com/docs/authentication-and-scopes.md
- Conversation list pages at up to 50 with a `next` cursor and a status filter (open, closed, pending); the transcript is a separate call per conversation. https://devdocs.drift.com/docs/bulk-conversations-transcript-export
- Drift's docs and third-party posts show different list and transcript paths (`/reports/conversations` and `/conversations/list`; `/transcript` and `/json_transcript`). Must be checked against a real account.
- Whether the API allows calls from a browser (CORS) was not found. Assume a local program: a single downloadable command or small local web page, so customer data never reaches our servers.
- At 600 requests a minute, 100,000 conversations at about two calls each is over five hours of running, so resume is required (arithmetic, not a measured run).

## Risks & open questions
- **Short window:** nine weeks to January 31, 2027, with holidays inside it. Contracts ending earlier shrink it per customer. Revenue ends for good afterwards.
- **No test account:** we have no Drift token. The first real run is a customer's, so the free sample must prove it works before anyone pays.
- Drift may no longer allow creating new apps (not stated in any page read).
- The free official script is enough for any team with a developer.
- Customers may get an export from Salesloft or free migration from their new vendor.
- Transcripts hold personal data: everything must stay on the buyer's machine, with no telemetry containing content.
- Running an unknown tool with an admin token is a trust barrier; publishing the source helps and also makes copying easy.
- "Drift" is someone else's trademark: use it only descriptively and say there is no affiliation.
- Number of remaining Drift customers: unknown.

## Sources
- https://devdocs.drift.com/docs/how-to-export-conversations-from-drift
- https://devdocs.drift.com/docs/bulk-conversations-transcript-export
- https://devdocs.drift.com/docs/retrieving-a-conversations-transcript
- https://devdocs.drift.com/docs/quick-start.md
- https://devdocs.drift.com/docs/authentication-and-scopes.md
- https://devdocs.drift.com/docs/faqs.md
- https://github.com/Driftt/Drift-Bulk-Export-Transcript
- https://clonepartner.com/blog/drift-sunset-export-chat-history-and-pick-a-replacement
- https://dev.to/david_dcosta_8c9187ffc2d/drift-shuts-off-on-january-31-2027-heres-the-developer-checklist-id-run-before-picking-an-3f90
- https://community.intercom.com/api-webhooks-23/drift-is-sunsetting-here-s-how-to-get-your-data-to-fin-out-without-losing-what-matters-14872
- https://help-desk-migration.com/drift-alternatives/
- https://www.spara.com/blog/drift-sunset
