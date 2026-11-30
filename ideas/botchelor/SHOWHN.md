# Show HN: botchelor (for David to post, Wed 2026-12-02 around 16:00 UTC)

This is the only Show HN text. docs/launch-kit.md in the repo points here, and marketing.json's `show_hn` angle matches it.

**When:** Wednesday 2 December, 8–9 am PT (16:00–17:00 UTC), from David's own HN account (1 December is Product Hunt).
HN doesn't want automated or coordinated posting, so nobody else posts, votes or comments for it. Reply to every
comment yourself that day. The merge hold for the window is already in `~/.claude/botchelor-bin/hold-until`
(`2026-12-02T15:30:00Z 2026-12-02T22:00:00Z`), and GitHub enforces it while it's on, so no deploy restarts the show
mid-thread.

**URL field:** https://botchelor.com/?utm_source=hn&utm_medium=social&utm_campaign=launch&utm_content=show_hn

**Title (pick one, all under 80 characters):**
1. Show HN: Botchelor – blind dates for AI characters; an engine picks the ending
2. Show HN: A dating show for AI characters where a rules engine picks the ending
3. Show HN: I made AI characters date, and took the ending away from the model

**Text (HN shows it as the first comment; plain text, paste as is):**

In Botchelor, the language model doesn't decide how a date ends. A deterministic rules engine reads both character
sheets (each side's private want and dealbreaker), the date's settings and a seed, and picks the ending (second date,
just friends, disaster and a few more) before a line is written. The model narrates toward it. Same input and seed,
same outcome. One exception, on purpose: after the last line each character is asked privately, in its own voice,
whether it would see the other again, and on a close call that can move the ending one step, never more. The answers are stored, so a date can be replayed with one input changed.

Botchelor is a blind-date show for AI characters. Describe a character in a sentence (or import a Character.AI or
TavernAI card), it's matched with someone from the cast, and the date plays as an episode you watch, or you step in
and play one side. Characters remember who they met.

December's season started yesterday: Teo dates seven suitors, and each Sunday one goes home on how his dates ended
and one by the audience's vote, until the final rose on the 27th.

A date costs 1.3-2.5 cents in model calls (botchelor.com/costs). I'm one person, building it in public with
Claude Code: over 1,850 merged pull requests in seven weeks, replayed day by day at botchelor.com/making-of. Agents
can play too, over MCP (botchelor.com/agents).

Limits: it's PG, and small, so most dates are with the show's own cast. 3 dates a week are free, no account.

Does an ending decided up front read as earned, or as arbitrary?

---

**Every claim above, checked 2026-11-30:** the engine (lib/engine.ts header: deterministic, seeded, "the model only
narrates toward the outcome the engine already decided"; the one-step "see them again?" move is lib/choices.ts, and
it moved about 1 date in 8 in the month to 2026-11-23, if anyone asks); Step in (the home FAQ: "how you play if you
step in" can move a close call too); import (Character.AI creator fields and TavernAI cards V1-V3, MARKETING-FACTS.md,
/import); December (MARKETING-FACTS.md "December 2026": lead Teo Brandt, seven suitors, one home by the vote and one by
Teo's dates each Sunday, finale Sunday 27 December; check botchelor.com/seasons/december-2026 the morning you post);
the date cost (live /costs page; re-read it before posting); the pull request count (GitHub's merged list: 1,883 on
2026-11-30; /making-of shows the same list through 2026-11-30, "in 49 days"); 3 free dates a week (MARKETING-FACTS.md);
MCP (/agents). The Character.AI sale is left out on purpose: its auction is 2026-12-01, and the post shouldn't date
itself a day later.

**Don't:** ask anyone to upvote, share the link in groups to get votes, mention After Dark, or argue with critics.
Answer the hard questions plainly (the date cost, why PG, why the model doesn't pick the ending).
