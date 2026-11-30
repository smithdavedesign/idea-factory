# chatsalvage — PRD

## Problem
Drift is being retired (January 31, 2027 or contract end, per third-party citations of Salesloft's FAQ), with unexported data deleted May 1, 2027. There is no bulk transcript export button. The official sample script needs a developer, writes only CSV, and per its README selects closed conversations an agent joined. The person responsible for the chat history needs all of it, readable, and proof that nothing is missing.

## Target user
A marketing-ops or RevOps owner at a company still on Drift, with Drift admin access, no developer time, and a contract ending within weeks. The painful moment: sales or legal asks "will we still be able to see what that lead was told?" and the only answer on hand is an API reference.

## Competitors & gap
- Official script (free): developer-only, CSV, filtered set, no stated resume or rate-limit handling.
- Migration services (ClonePartner from $500 per project): sized for a platform move.
- Replacement vendors: some say they migrate for free, only if you buy them.
- Salesloft export request: no published response time.
- Gap: a self-serve archive that covers every status, resumes, shows a reconciliation count, and opens in a browser with search.

## MVP scope
- Local program that takes a private-app access token, kept only in memory, with a step-by-step guide to creating the app and its three read scopes.
- Preflight check: verify the token and scopes, count conversations by status, estimate run time.
- Full export of open, closed and pending conversations, including bot-only ones, with contacts and agent names.
- Rate-limit-aware fetching with backoff on 429 and resume after interruption.
- Offline archive: one folder with searchable static HTML (by email, date, agent, text), plus CSV and raw JSON.
- Completeness report: listed vs. exported vs. failed, with each failed ID and reason.
- Free sample of 25 conversations; a $149 one-time licence unlocks the full run.
- Attachments download for exported conversations.

## Non-goals
- Importing into Intercom, HubSpot or any other platform.
- Exporting or rebuilding playbooks and routing rules.
- A hosted service that receives tokens or transcripts.
- Support for tools other than Drift.
- Any claim of affiliation with Drift or Salesloft.

## Success metrics
- By December 11, 2026: at least 3 people with real Drift accounts run the preflight or sample (without a real run the tool is unverified).
- By December 20, 2026: at least 1 paid licence. One sale proves a stranger will pay with an admin token in play.
- By January 31, 2027: 5 paid licences ($745 at the proposed price), a target rather than a forecast.
- Every paid run ends with listed = exported + reported failures.
- Zero requests from the tool to any host other than Drift's API, its attachment hosts and the licence check.
- Kill rule: no real-account run by December 18, 2026 means stop.

## Open questions
- Can a customer still create a new private app during the sunset?
- Which list and transcript paths work today?
- Do reports-based conversation lists include bot-only and old conversations?
- Does Salesloft's own export give a usable format quickly enough to remove the need?
- How many companies are still on Drift, and do they search "export Drift transcripts"?
- Will security teams allow a third-party tool to use an admin token?
