# Reddit by hand (David), as of 2026-12-29

Why by hand: these subs forbid scripted posting, and two of them also forbid AI-written recommendations. The loop
posts through a scripted browser, so a post from it risks a permanent ban on u/Outside_Sir_9341. Rules read on
2026-12-29 through the signed-in browser (`about/rules.json`). Always say you're the dev. No After Dark anywhere.

**The page with the links (2026-12-29):** https://claude.ai/artifact/EUB5fXCaLLdcvZuykm7gfS (private to David). Its
orange buttons open Reddit's form with title and text filled in. Texts and build script:
`~/.botchelor-wave/mature/reddit/` (`posts.mjs`, `node build.mjs`).

**A link that fills the form** (tried 2026-12-29 in Reddit's own composer, 2,150 characters long, title and whole
body arrived): `https://www.reddit.com/r/<sub>/submit?type=TEXT&title=<encoded>&text=<encoded>`. Also encode
`! ' ( ) *`, or chat apps and markdown cut the address. The flair can't be set by a link: it's picked by hand. No link
fills a comment.

## The facts to use
MARKETING-FACTS.md, "People leaving Character.AI" and "News". In short: `/import?from=cai` is a short form and the
character texts first (10 replies with no account, 15 a day with a free one); `/tools/character-ai-export` opens the
export ZIP in the browser, nothing uploaded; `/guides/save-character-ai` is the how-to. PG, own characters only, not
connected to Character.AI.

## Where, and what each sub allows
1. **r/aichapp** (rule 4: "App Promotion" flair; rule 11: no scripts, a person runs the account). A draft from Claude,
   posted by David, is fine. Last post 2026-11-17.
2. **r/ChatbotRefugees** (rule 8: "Promotion Sunday" flair, Sat 10:00 UTC to Mon 11:59 UTC, or the monthly megathread
   on any day; rule 2: no bots or scripts, no repeats; SFW). A draft from Claude, posted by David, is fine.
   December megathread: https://www.reddit.com/r/ChatbotRefugees/comments/1yck4md/ . Last posts 2026-11-21 (loop) and
   2026-11-28 (David, by hand).
3. **r/CharacterAIrunaways** (rule 5: megathread only, or a direct reply to someone asking, disclosed; rule 6:
   recommendations "generate[d] via AI" are spam, so David types it himself and Claude writes no text; rule 7: no
   companion products, so the export page and the guide, not the 1-on-1 chat; rule 8: plain links, no tags).
   December megathread: https://www.reddit.com/r/CharacterAIrunaways/comments/1yfwqvo/ . David posted 2026-11-28
   (5 points); megathread comment 2026-11-12 (October's).
4. **r/JanitorAI_Refuges** (rule 12: keep it human, David's own words; rule 13: pros, cons, a Discord or subreddit
   link for support, proxy support; rule 15: weekly at most; flair "self advertising"). Support link to give:
   https://discord.gg/dpqPgpmt9D (the new invite, never expires). Proxy support to state: bring
   your own key (Google Gemini, OpenAI, Anthropic, DeepSeek, Groq, OpenRouter); no reverse proxies or custom
   endpoints. Weak fit: the site is PG. Last post 2026-11-23.
5. **r/CharacterAIrefugees**: mention the app once in a while, no links (rule read 2026-11-23, not re-read).

## Not allowed (don't post)
r/CharacterAI (no promotion of other tools), r/CharacterAI_No_Filter (needs mod approval; two modmails unanswered),
r/SillyTavernAI (open source or self-hosted only), r/JanitorAI_Official, r/aipartners (mod approval),
r/InternetIsBeautiful, r/webgames.

## After you post
Mark it on the marketing board with its link (the board's sync hands it to the loop, which logs it on its next run),
or reply `mk done <n> <link>` to the loop's reminder. Either way it goes into launch-log.json, so visits trace back
to the post and the sub's cooldown starts.
