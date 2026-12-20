// Anti-slop check on a build's patch (lib/slop-scan.js), and the craft axis of the acceptance review. Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../lib/slop-scan');
const A = require('../lib/autonomy');
const B = require('../bin/idea-build');

const patch = (file, added, start = 1) => [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`, `@@ -0,0 +${start},${added.length} @@`, ...added.map((l) => `+${l}`)].join('\n');

test('added lines carry their file and line number', () => {
  assert.deepEqual(S.addedLines(patch('a.ts', ['x', 'y'], 10)).map((l) => `${l.file}:${l.line}`), ['a.ts:10', 'a.ts:11']);
});

test('TypeScript suppressions and unexplained any are blocking; a reason makes them fine', () => {
  const f = S.scanPatch(patch('src/a.ts', ['// @ts-ignore', 'const x: any = load()']));
  assert.deepEqual(f.map((x) => [x.kind, x.blocking]), [['TypeScript suppression', true], ['any without a reason', true]]);
  assert.deepEqual(S.scanPatch(patch('src/a.ts', ['// @ts-expect-error upstream types omit `signal`', 'const x: any = load() // any: shape checked by zod below'])), []);
  assert.deepEqual(S.scanPatch(patch('src/a.ts', ['// reason: the SDK returns untyped JSON', 'const x: any = load()'])), []);
  assert.deepEqual(S.scanPatch(patch('src/a.ts', ['const company = anyway(many)'])), []);
});

test('tests may use any, but not suppressions', () => {
  assert.deepEqual(S.scanPatch(patch('test/a.test.ts', ['const x: any = 1'])), []);
  assert.equal(S.scanPatch(patch('test/a.test.ts', ['// @ts-nocheck']))[0].kind, 'TypeScript suppression');
});

test('chatty comments, gradients and cards only count once repeated', () => {
  assert.deepEqual(S.scanPatch(patch('src/a.js', ['// Initialize the counter', 'let n = 0'])), []);
  const chatty = S.scanPatch(patch('src/a.js', ['// Initialize the counter', '// Loop through the items', '// Return the result']));
  assert.equal(chatty.length, 3);
  assert.ok(chatty.every((f) => f.kind === 'chatty comment' && !f.blocking));
  const g = '<div className="bg-gradient-to-r from-purple-500 to-blue-500">';
  assert.deepEqual(S.scanPatch(patch('app/a.tsx', [g])), []);
  assert.equal(S.scanPatch(patch('app/a.tsx', [g, g])).length, 2);
  const c = '<div className="rounded-2xl shadow-lg border border-gray-200">';
  assert.deepEqual(S.scanPatch(patch('app/a.tsx', [c, c])), []);
  assert.equal(S.scanPatch(patch('app/a.tsx', [c, c, c])).length, 3);
});

test('stock copy in a page is found on sight, but not in a comment or a non-UI file', () => {
  assert.equal(S.scanPatch(patch('app/page.tsx', ['<h1>Supercharge your workflow</h1>']))[0].kind, 'stock marketing copy');
  assert.deepEqual(S.scanPatch(patch('app/page.tsx', ['{/* never "supercharge your workflow" */}'])), []);
  assert.deepEqual(S.scanPatch(patch('lib/copy.js', ['const s = "supercharge your workflow"'])), []);
});

test('the repair prompt lists each finding at its line', () => {
  const p = S.craftRepairPrompt(S.scanPatch(patch('src/a.ts', ['let x: any'], 7)));
  assert.match(p, /src\/a\.ts:7 any without a reason: let x: any/);
  assert.match(p, /change nothing else/);
});

test('a type escape the repair round left fails the PR; other findings do not', () => {
  const green = { state: 'OPEN', mergeable: 'MERGEABLE', statusCheckRollup: [{ name: 'test', status: 'COMPLETED', conclusion: 'SUCCESS' }], files: [{ path: 'app/page.tsx' }], createdAt: '2026-01-01T00:00:00Z' };
  assert.equal(A.mergeDecision({ pr: green, build: { testsPassing: true, craft: { findings: 2, blocking: 1 } } }).action, 'fail');
  assert.match(A.mergeDecision({ pr: green, build: { testsPassing: true, craft: { findings: 2, blocking: 1 } } }).reason, /1 type escape \(/);
  assert.notEqual(A.mergeDecision({ pr: green, build: { testsPassing: true, craft: { findings: 3, blocking: 0 } } }).action, 'fail');
});

test('the acceptance review grades craft and polish, and craft notes fail it', () => {
  const p = B.acceptancePrompt({ title: 'Pricing', acceptance: ['shows three plans'] });
  assert.match(p, /grade craft and polish/);
  assert.match(p, /"craft": \[\{"file"/);
  const r = B.parseAcceptance('{"verdict":"pass","met":["shows three plans"],"unmet":[],"craft":[{"file":"app/pricing.tsx","line":12,"note":"three identical cards"}]}');
  assert.equal(r.verdict, 'fail');
  assert.deepEqual(r.craft, [{ file: 'app/pricing.tsx', line: 12, note: 'three identical cards' }]);
  assert.deepEqual(B.parseAcceptance('{"verdict":"pass","met":["a"],"unmet":[]}').craft, []);
  const fix = B.acceptanceFixPrompt([], r.craft);
  assert.match(fix, /app\/pricing\.tsx:12: three identical cards/);
  assert.doesNotMatch(fix, /acceptance criteria not met/);
});
