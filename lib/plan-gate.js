'use strict';
// plan-gate.js — a real pause for the plan before risky code (2026-12-20, the AI factory upgrade spec's parked
// items; Dex Horthy's "Show me" step). A feature build on a live product first writes a one-page plan. When the
// planner says the change is hard to undo (schema or migrations, sign-in or sessions, payments, secrets,
// provisioning, deleting data), the build stops there: the PR holds only the plan, labelled `plan-review`, and no
// code is written until David adds the `plan-approved` label. The next feature tick then builds that plan item,
// with the approved plan in the repo. Closing the plan PR drops the item, like closing any growth PR.

const PLAN_REVIEW_LABEL = 'plan-review';
const PLAN_APPROVED_LABEL = 'plan-approved';
const PLAN_VERDICT_FILE = '.plan.json';

/** What the planner is asked (pure). It may write only the plan page and the verdict file. */
function planGatePrompt(item, today) {
  return `Before anything is built, plan this feature for a product people already use: ${item.title}.
${(item.acceptance || []).length ? `Its acceptance criteria:\n${item.acceptance.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n` : ''}Read the code it would touch. Then write a one-page plan as docs/plans/${today}-<short-name>.html: what changes and why, a simple mockup or table of the before and after, what could go wrong, and how to undo it. Plain HTML, no external assets.
Then write ${PLAN_VERDICT_FILE} at the repo root: {"risky": true | false, "why": "<one sentence>", "file": "docs/plans/<the file you wrote>"}. "risky" is true when the change touches a database schema or migration, sign-in or sessions, payments, secrets or provisioning, or deletes or rewrites people's data; otherwise false.
Change no other file: no code, no tests. Your final message: risky or not, and why.`;
}

/** .plan.json → {risky, why, file} (pure). Unreadable counts as risky: when in doubt, David looks first. */
function parsePlanGate(text) {
  try {
    const j = JSON.parse(String(text || ''));
    const file = typeof j.file === 'string' && /^docs\/plans\/[\w.-]+\.html$/.test(j.file) ? j.file : null;
    return { risky: j.risky !== false, why: String(j.why || '').slice(0, 300), file };
  } catch {
    return { risky: true, why: `the planner wrote no readable ${PLAN_VERDICT_FILE}`, file: null };
  }
}

/** The parts of a unified diff whose path matches `re` (pure). */
function onlyPaths(patch, re) {
  return String(patch).split(/(?=^diff --git )/m).filter((part) => {
    const m = part.match(/^diff --git a\/(.+?) b\/(.+)$/m);
    return m && re.test(m[2]);
  }).join('');
}

/** The plan page a patch adds, if any (pure). */
function planFileOf(patch) {
  return String(patch).match(/^diff --git a\/.+? b\/(docs\/plans\/[^\s]+\.html)$/m)?.[1] || null;
}

/** The plan item's approved plan, if David approved one (pure). */
function approvedPlan(state, itemId) {
  return (state.growth?.approvedPlans || []).find((p) => p.item === itemId) || null;
}

/**
 * What the pipeline does with an open plan PR (pure): `approve` once it carries PLAN_APPROVED_LABEL, `wait`
 * otherwise. (A plan PR David closes is handled like any closed growth PR: the item is dropped.)
 */
function planReviewDecision(pr) {
  if (!pr || pr.state !== 'OPEN') return { action: 'none' };
  const labels = (pr.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
  return labels.includes(PLAN_APPROVED_LABEL) ? { action: 'approve' } : { action: 'wait' };
}

/**
 * The idea's state once David approved its plan PR (pure): the plan is recorded for its item, the plan PR's build
 * is closed, and its experiment is set aside (paused, so it isn't counted as a failed run) so the next feature
 * tick picks the item up again and builds it (lib/plan.js nextItem).
 */
function withApprovedPlan(state, build, now = new Date()) {
  const at = now.toISOString();
  const entry = { item: build.item, branch: build.branch, file: build.planFile, prUrl: build.prUrl, at };
  return {
    ...state,
    build: { ...build, status: 'closed', planApprovedAt: at },
    growth: {
      ...state.growth,
      approvedPlans: [...(state.growth?.approvedPlans || []).filter((p) => p.item !== build.item), entry],
      experiments: (state.growth?.experiments || []).map((e) => (e.id === build.experiment
        ? { ...e, status: 'abandoned', failed: true, paused: true, reason: 'plan approved: built on the next feature tick', updatedAt: at } : e)),
    },
  };
}

/** The line the build prompt gets when the item's plan was approved (pure). */
function approvedPlanNote(plan) {
  return `David approved the plan in ${plan.file}. Build what it describes, and say in the PR if anything had to differ from it and why.`;
}

module.exports = {
  PLAN_REVIEW_LABEL, PLAN_APPROVED_LABEL, PLAN_VERDICT_FILE,
  planGatePrompt, parsePlanGate, onlyPaths, planFileOf, approvedPlan, planReviewDecision, withApprovedPlan, approvedPlanNote,
};
