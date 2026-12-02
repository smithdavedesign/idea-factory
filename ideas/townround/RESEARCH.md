# townround — research

## Summary
Bar-trivia hosts and venues already pay every week for question content: $27 per 70-question kit, $51.75–$69 per event, and about $195 per show for a hosted night. The packs are national. None of the sellers found offers a round about the venue's own town, and AI round generators label their output a "first draft" with no answer sources.
townround writes one 10-question local round per venue each week from verifiable sources (Wikidata, Wikipedia, city and local-news feeds), gives every answer a source link the host can show when a team disputes it, and slots into whatever pack or software the host already uses. It sells for a few dollars per venue per week.

## Evidence of the problem
- **Hosts and venues buy content every week, and content is the job.** QuizRunners sells a weekly subscription delivered every Monday: "Seven complete ten-question categories, including picture, audio and current-events rounds", in PDF, Word and PowerPoint, with scoring and handouts. It also sells single kits ("70 questions · 7 rounds · $27.00") and 10-pack bundles ($199). https://quizrunners.com
- Big Dumb Face Trivia sells "Trivia Content for Venues and Hosts": "Single Trivia Event: $69", "Weekly: Save 25% per event ($51.75 each)". Each event is a three-round set with "professionally-created and fact-checked questions", delivered "noon Eastern Time every Monday". Neither seller mentions local rounds or answer sources. https://orb-cricket-3jsn.squarespace.com/trivia-content-solutions
- **Local rounds are standard hosting advice.** Quizado's planning guide recommends "themed rounds, like music, pop culture, and local trivia so every kind of player gets a moment to shine", and lists local history as a topic. https://quizado.com/blog/how-to-plan-pub-trivia-night
- A UK host describes a hometown quiz: "Ours was very much a local quiz for local people." https://www.beer52.com/ferment/article/704/anything-but-trivial
- **AI-written trivia gets answers wrong, and a wrong answer at a bar means a dispute.**
  - A sportswriter who asked a chatbot for baseball trivia found every answer wrong, including crediting Jackie Robinson with a Frank Robinson milestone. https://www.nbcsportsboston.com/mlb/boston-red-sox/ai-chatbot-baseball-trivia/658795/?amp=1
  - A developer whose prompt asked for cross-checked facts still got answer choices that left out the correct one. https://community.openai.com/t/two-problems-easy-questions-and-false-responses/311427
  - A host who ran a genAI trivia night skipped checking the answers and let teams contest any answer they thought was hallucinated. https://longform.social/post/did:plc:tevykrhi4kibtsipzci76d76/2024-08-12-hosting-a-genai-trivia-night
  - Water Cooler Trivia measured ChatGPT at 73% correct on its questions in 2021 and "much closer to 95%+" in 2023. At 95%, a 50-question night still carries 2–3 wrong answers. https://www.watercoolertrivia.com/blog/four-trivia-questions-chatgpt-got-wrong-that-youll-get-right
- Quizado's own AI round feature calls its output "a first draft" and tells hosts to "read every generated round once". (Fetched from Quizado's compare pages.) https://quizado.com/compare/quiz-runners-alternative

## Who pays
- **Buyer:** independent trivia hosts who run 2–6 weekly nights across bars, plus small local trivia companies that run a handful of hosts. A second buyer is the bar owner who runs trivia with staff and software.
- **Their economics:** a host makes "$50 to $250 a night depending on if they work for a company or themselves". https://www.thepennyhoarder.com/make-money/side-gigs/how-to-become-a-trivia-host
  - A trivia-company pricing guide suggests $175 per night, and $160 per location for a second night. https://lastcalltrivia.com/diy/hosting/pricing-trivia-night/
  - Geeks Who Drink "starts at $195 per show on its 2026 sales sheet, on agreements of 16 weeks or more", or $3,120 per 16 weeks. (Quizado's figure, a vendor claim.) https://quizado.com/compare/bar-trivia-company-vs-software
- **What they pay for content today:** $27 per kit or $199 per 10 kits (QuizRunners), $51.75–$69 per event (Big Dumb Face), and paid tiers of hosting software with AI rounds (Quizado, Trivnow). https://quizrunners.com · https://orb-cricket-3jsn.squarespace.com/trivia-content-solutions · https://trivnow.com/
- **Price point:** $6 per venue per week ($24/month), or $59/month for up to 5 venues. That is about 3–5% of one night's fee. It adds to the national pack the host already buys and does not replace it, so it competes for a small slice of the budget, not the whole content spend.
- **No first-hand request** for a "local round service" was found. Demand is inferred from the advice to run local rounds plus the weekly content spend. This is the main thing to test.

## Competitors & alternatives
| Name | Price | Gap |
|---|---|---|
| QuizRunners weekly subscription / kits | $27/kit, $199/10-pack; weekly price not shown | National content. Has current events, but not your town's; no answer sources mentioned |
| Big Dumb Face Trivia | $51.75–$69/event | National, 3 rounds; no local or sourced round |
| Geeks Who Drink / local trivia companies | ~$195/show (hosted) | Full hosted night for venues; not sold to independent hosts as content |
| Quizado (hosting software, AI rounds) | Free tier; paid plans (prices not stated on fetched pages) | AI round is "a first draft", no sources; the host does the local research |
| Trivnow (hosting software) | Paid tier for AI generation | Generic AI generator with 15,000+ premade questions; one listing claims source URLs, but nothing town-specific found |
| Trivia Flow | Software | "Build your own rounds for local themes", so the host still writes them |
| Host writes it from Wikipedia | Free + 1–2 hours a week | Time per town per week; fact-checking falls on the host |

## Technical notes
- **Fact sources that support a cited answer:**
  - Wikidata SPARQL for a town and its surroundings: founding dates, notable people born there, landmarks, sports teams, elevation, rivers and sister cities. Free, structured, with a stable entity URL to cite.
  - Wikipedia REST/MediaWiki API for the town article and the linked landmark articles.
  - The local outlet's or city's RSS feed for a "this week in town" question, used only when the answer string appears verbatim in the article text.
- **Generation:** a local or free LLM (per idea-factory's $0 policy) turns retrieved facts into question/answer pairs. Every pair stores `source_url` and the exact supporting sentence.
- **Verification gate:** a pair ships only if:
  - the normalized answer appears in the stored supporting text;
  - a second independent pass answers the question from the source text alone and matches;
  - the source URL fetched with HTTP 200 that week.
  Anything that fails is dropped, never "fixed" by the model.
- **Freshness:** keep a per-venue history so no fact repeats within 52 weeks.
- **Output:**
  - 10 questions plus 1 tiebreaker (numeric);
  - a host sheet PDF with answers and source links;
  - a "dispute card" page with a QR code per answer that opens the source;
  - 16:9 slides (PPTX via pptxgenjs, plus PDF);
  - a plain-text block to paste into Quizado, Trivnow or Kahoot.
- **Delivery:** emailed Monday mornings, same rhythm as the incumbents. Static web plus a cron job; email via a free tier (Resend or Brevo free).
- **Cost at $0:** Wikidata and Wikipedia are free with a polite User-Agent and rate limits. A local model on David's Mac or a free-tier model generates about 10–20 venues per week easily. Stripe takes per-transaction fees only.

## Risks & open questions
- **Demand is inferred**, not first-hand: no host was found asking for this. Hosts may prefer writing a local round themselves, since local knowledge is part of their craft.
- **Small towns run out of facts.** The radius has to widen (county, region, state) and the round gets less "local". This needs a per-town fact count before selling.
- **Accuracy:**
  - one wrong answer read aloud damages a host's credibility;
  - Wikipedia and Wikidata can be vandalised or outdated, so the source link shifts blame but does not remove it.
- **Copyright:** questions must be rephrased facts, never copied article text. News-based questions quote at most a short phrase.
- **Incumbents could add a local round:** QuizRunners already does current events, and Trivnow and Quizado have AI generation.
- **Market size is uncounted.** Geeks Who Drink alone reports "800+ weekly events" and "30k weekly players" (https://www.geekswhodrink.com/about/who-we-are/), but there is no national count of independent hosts. Question One notes weekly events run mostly "Monday to Thursday" (https://questionone.com/faq/).
- **Reach:** trivia-host Facebook groups and subreddits may restrict promotion. The first sales likely come from direct DMs to hosts listed on trivia-finder sites.

## Sources
- https://quizrunners.com
- https://orb-cricket-3jsn.squarespace.com/trivia-content-solutions
- https://quizado.com/compare/quiz-runners-alternative
- https://quizado.com/compare/bar-trivia-company-vs-software
- https://quizado.com/blog/how-to-plan-pub-trivia-night
- https://www.beer52.com/ferment/article/704/anything-but-trivial
- https://www.thepennyhoarder.com/make-money/side-gigs/how-to-become-a-trivia-host
- https://lastcalltrivia.com/diy/hosting/pricing-trivia-night/
- https://trivnow.com/
- https://triviaflow.io/pub-trivia-software
- https://www.nbcsportsboston.com/mlb/boston-red-sox/ai-chatbot-baseball-trivia/658795/?amp=1
- https://community.openai.com/t/two-problems-easy-questions-and-false-responses/311427
- https://longform.social/post/did:plc:tevykrhi4kibtsipzci76d76/2024-08-12-hosting-a-genai-trivia-night
- https://www.watercoolertrivia.com/blog/four-trivia-questions-chatgpt-got-wrong-that-youll-get-right
- https://www.geekswhodrink.com/about/who-we-are/
- https://questionone.com/faq/
