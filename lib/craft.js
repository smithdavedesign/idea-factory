'use strict';
// How builds keep slop out (pure text, shared by every build prompt). From the AI factory upgrade spec,
// 2026-12-20: Dex Horthy's "12 Rules for a Software Factory That Doesn't Ship Slop" (AI Engineer Code
// Summit 2026), the No AI Slop Manifesto (slopmanifesto.com), SlopCodeBench's findings on code erosion,
// LangChain's harness notes, and the rule lists of miqdadbadjuber/anti-slop (MIT), restated here in our
// own words rather than copied.

/** Agents write better long-lived code when told they own it and will keep building on it. */
const OWNERSHIP = `You own this codebase and will keep building on it after this change. Before writing new logic, look for code in the repo that already does it and for a library the repo already uses, and reuse it; refactor when the new work doesn't fit the existing shape. Delete code your change makes dead. Passing today's tests isn't enough if it makes the next feature harder.
If GUARDRAILS.md exists, read it: each line is a mistake that happened before and the check that now catches it. Keep those checks passing. When you fix a mistake that an earlier build in BUILD.md or GROWTH.md also made, add a check for it (a test or a lint rule) and a line to GUARDRAILS.md.`;

/** Before stopping: check the work against what was asked, not against "it looks fine". */
const FINISH_CHECK = `Before your final message, check the work against what was asked: re-read the spec you were given (the milestone's exit criteria, the mission, or the plan item's acceptance criteria) and confirm each part is done and tested, including the tests themselves. Finish anything that isn't. If you've edited the same file many times without the tests getting closer to passing, stop and rethink the approach instead of patching it again.
The pipeline's anti-slop check reads your diff next (lib/slop-scan.js): no @ts-ignore or @ts-nocheck, no \`any\` without a \`// any: <why>\` comment on that line, no comments that restate the code, no stock marketing copy. Fix those before you stop.`;

/** Pages and copy a visitor sees: what makes them look like every other AI-built site. */
const ANTISLOP_UI = `Keep the generic AI look out of what visitors see:
- Copy: plain sentences in the buyer's words. No invented stats, testimonials, user counts or logos; no hype words ("unlock", "supercharge", "next-gen"), no all-caps headlines, no emoji bullets or emoji in headings, no chatbot openers or closers, no em dashes.
- Layout: follow DESIGN.md if the repo has one; if not, say so in the PR. Use the product's own colours, type and components (its design tokens in the CSS) rather than Tailwind's default palette, and give sections their own hierarchy rather than a grid of identical rounded, shadowed, gray-bordered cards. No wrapper elements that do nothing. Avoid the stock template: purple-blue gradients, glassmorphism, bento grids, a "How it works" fixed at three steps, a "Trusted by" logo bar, fake terminal windows, invented dashboard numbers, decorative badges and status dots.
- Function: every link and control on the page works; no dead buttons or placeholder states. Text is readable (contrast, zoom), keyboard focus is visible, and the layout works on a phone.
- Code comments: no banner or separator comments, no comments that narrate steps or repeat the code; keep the ones that explain why.`;

/**
 * A change that's hard to undo on a live product gets a plan the owner can read in a minute: written
 * before the code, kept in the repo, and shown in the PR, which then waits for him (lib/autonomy.js).
 */
const PLAN_FOR_RISKY = `If this change touches a database schema or migration, sign-in or sessions, payments, secrets or provisioning, first write a one-page plan as docs/plans/<today>-<short-name>.html: what changes, why, a simple mockup or table of the before and after, and how to undo it. Keep it plain HTML with no external assets. Then build. The PR waits for the owner, who reviews that plan and the screenshots rather than every line.`;

module.exports = { OWNERSHIP, FINISH_CHECK, ANTISLOP_UI, PLAN_FOR_RISKY };
