// A real pause for the plan before risky code (lib/plan-gate.js), and the pieces of the pipeline that honour it.
// Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const PG = require('../lib/plan-gate');
const P = require('../lib/plan');
const A = require('../lib/autonomy');
const { sessionLine } = require('../bin/idea-build');

const NOW = new Date('2026-12-20T12:00:00Z');

test('the planner is asked for a plan page and a verdict, and nothing else', () => {
  const p = PG.planGatePrompt({ title: 'Add team accounts', acceptance: ['an owner can invite a teammate'] }, '2026-12-20');
  assert.match(p, /docs\/plans\/2026-12-20-<short-name>\.html/);
  assert.match(p, /\.plan\.json/);
  assert.match(p, /1\. an owner can invite a teammate/);
  assert.match(p, /Change no other file/);
});

test('the verdict reads risky unless the planner clearly says it is not', () => {
  assert.deepEqual(PG.parsePlanGate('{"risky": false, "why": "copy change", "file": "docs/plans/2026-12-20-copy.html"}'),
    { risky: false, why: 'copy change', file: 'docs/plans/2026-12-20-copy.html' });
  assert.equal(PG.parsePlanGate('{"risky": true, "why": "adds a table"}').risky, true);
  assert.equal(PG.parsePlanGate('{"why": "no answer"}').risky, true, 'a missing answer counts as risky');
  assert.equal(PG.parsePlanGate('not json').risky, true, 'an unreadable verdict counts as risky');
  assert.equal(PG.parsePlanGate('').risky, true);
  assert.equal(PG.parsePlanGate('{"risky": true, "file": "src/app.js"}').file, null, 'only a page under docs/plans counts');
  assert.equal(PG.parsePlanGate('{"risky": true, "file": "docs/plans/../../etc.html"}').file, null);
});

const diff = (file, body = '+x') => `diff --git a/${file} b/${file}\nnew file mode 100644\n--- /dev/null\n+++ b/${file}\n@@ -0,0 +1 @@\n${body}\n`;

test('a plan PR keeps only the plan page, whatever else the planner touched', () => {
  const patch = diff('src/app.js', '+changed') + diff('docs/plans/2026-12-20-teams.html', '+<h1>Plan</h1>');
  const kept = PG.onlyPaths(patch, /^docs\/plans\//);
  assert.match(kept, /docs\/plans\/2026-12-20-teams\.html/);
  assert.doesNotMatch(kept, /src\/app\.js/);
  assert.equal(PG.planFileOf(patch), 'docs/plans/2026-12-20-teams.html');
  assert.equal(PG.planFileOf(diff('src/app.js')), null);
  assert.equal(PG.onlyPaths(diff('src/app.js'), /^docs\/plans\//), '');
});

test('an open plan PR waits for the plan-approved label', () => {
  assert.deepEqual(PG.planReviewDecision({ state: 'OPEN', labels: [{ name: 'plan-review' }] }), { action: 'wait' });
  assert.deepEqual(PG.planReviewDecision({ state: 'OPEN', labels: [{ name: 'plan-review' }, { name: 'plan-approved' }] }), { action: 'approve' });
  assert.deepEqual(PG.planReviewDecision({ state: 'OPEN', labels: ['plan-approved'] }), { action: 'approve' });
  assert.deepEqual(PG.planReviewDecision({ state: 'CLOSED', labels: ['plan-approved'] }), { action: 'none' });
  assert.deepEqual(PG.planReviewDecision(null), { action: 'none' });
});

test('the pipeline never merges a plan PR, however green it is', () => {
  const pr = { state: 'OPEN', mergeable: 'MERGEABLE', createdAt: '2026-12-20T10:00:00Z', files: [{ path: 'docs/plans/2026-12-20-teams.html' }], statusCheckRollup: [] };
  const d = A.mergeDecision({ pr, build: { planOnly: true, testsPassing: true }, now: NOW });
  assert.equal(d.action, 'leave');
  assert.match(d.reason, /plan-approved/);
});

test('an approved plan closes the plan build and puts its item back at the front of the queue', () => {
  const plan = { at: '2026-12-19T00:00:00Z', items: [{ id: 'teams', title: 'Add team accounts', attempts: ['exp-1'] }, { id: 'later', title: 'Later' }] };
  const state = { stage: 'live', growth: { plan, experiments: [{ id: 'exp-1', status: 'proposed', createdAt: '2026-12-20T09:00:00Z' }] } };
  const build = { status: 'pr-open', planOnly: true, prUrl: 'https://github.com/o/r/pull/7', branch: 'growth/teams', planFile: 'docs/plans/2026-12-20-teams.html', item: 'teams', experiment: 'exp-1' };

  assert.equal(P.nextItem(plan, state.growth.experiments, NOW), null, 'while the plan PR is open the item counts as building');

  const after = PG.withApprovedPlan(state, build, NOW);
  assert.equal(after.build.status, 'closed');
  assert.equal(after.build.planApprovedAt, NOW.toISOString());
  assert.deepEqual(PG.approvedPlan(after, 'teams'), { item: 'teams', branch: 'growth/teams', file: 'docs/plans/2026-12-20-teams.html', prUrl: build.prUrl, at: NOW.toISOString() });
  assert.equal(PG.approvedPlan(after, 'later'), null);
  assert.equal(P.nextItem(plan, after.growth.experiments, NOW)?.id, 'teams', 'the approved item is built next, straight away');
  assert.equal(P.itemStatus(plan.items[0], after.growth.experiments).status, 'failed', 'set aside, not dropped');

  const again = PG.withApprovedPlan(after, { ...build, prUrl: 'https://github.com/o/r/pull/8' }, NOW);
  assert.equal(again.growth.approvedPlans.length, 1, 'a second approval replaces the first for the same item');
});

test('the build prompt gets the approved plan', () => {
  assert.match(PG.approvedPlanNote({ file: 'docs/plans/2026-12-20-teams.html' }), /docs\/plans\/2026-12-20-teams\.html/);
});

test('every build PR says where its run left its record', () => {
  const line = sessionLine({ slug: 'tidy', startedAt: NOW, engine: 'claude', model: 'claude-opus' });
  assert.match(line, /claude-opus run that started 2026-12-20T12:00:00\.000Z/);
  assert.match(line, /idea `tidy`/);
  assert.match(line, /ideas\/tidy\/state\.json/);
  assert.match(sessionLine({ slug: 'tidy', startedAt: NOW, engine: 'free', model: 'x' }), /free pool run/);
});
