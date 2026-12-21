// Spend pacing (lib/pacing.js): the pipeline's own Claude runs are spread across the week. Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const PC = require('../lib/pacing');

const WEEKLY = "You've hit your org's monthly spend limit · your weekly limit resets 4pm (UTC)";
const at = (day, hour = 0) => new Date(Date.UTC(2026, 11, day, hour));
/** `n` starts on each of `days` (December dates), an hour apart. */
const counted = (days, n) => {
  let s = null;
  for (const d of days) for (let i = 0; i < n; i += 1) s = PC.recordStart(s, at(d, i));
  return s;
};

test('nothing is paced until a weekly pace is known', () => {
  const s = counted([10, 11, 12], 20);
  assert.equal(PC.budget({}, s), null);
  assert.equal(PC.mayStart({}, s, at(12, 23)).ok, true);
  assert.equal(PC.mayStart(undefined, null, at(12)).ok, true);
});

test("policy's weekly number paces at once: a seventh a day, never more than the pace in 7 days", () => {
  const cfg = { weeklyStarts: 21 };
  let s = counted([15], 3);
  const held = PC.mayStart(cfg, s, at(15, 5));
  assert.equal(held.ok, false);
  assert.match(held.reason, /3 automatic Claude runs in the last 24 hours, and the pace is 3 a day/);
  assert.equal(PC.mayStart(cfg, s, at(16, 4)).ok, true, 'a day later there is room again');
  s = counted([10, 11, 12, 13, 14, 15, 16], 3);
  const week = PC.mayStart(cfg, s, at(16, 20));
  assert.equal(week.ok, false);
  assert.match(week.reason, /21 automatic Claude runs in the last 7 days, and the weekly pace is 21/);
});

test('a weekly limit teaches the pace: headroom of what the week before it could not carry', () => {
  let s = counted([10, 11, 12, 13, 14, 15], 10); // 60 starts, then the limit on day 6
  s = PC.recordLimit(s, [{ slug: 'a', usageLimited: true, reason: WEEKLY }], at(16, 3));
  assert.deepEqual(s.limits.map((l) => [l.used, l.daysCounted]), [[60, 6]]);
  assert.equal(PC.budget({}, s), 51); // 85% of 60
  const next = PC.mayStart({}, s, at(16, 4));
  assert.equal(next.ok, false, 'the held week is over its pace');
  // The daily retries of a held week are the same hit, not a new lesson.
  assert.equal(PC.recordLimit(s, [{ usageLimited: true, reason: WEEKLY }], at(17, 16)), s);
  // A week later: 8 a day (51 / 7, rounded up).
  const fresh = PC.mayStart({}, { ...s, starts: [] }, at(24, 22));
  assert.deepEqual([fresh.ok, fresh.perDay, fresh.budget], [true, 8, 51]);
});

test('the 5-hour window, and a hit before a week of counting, teach nothing', () => {
  let s = counted([10, 11, 12, 13, 14, 15], 10);
  assert.equal(PC.recordLimit(s, [{ usageLimited: true, reason: "You've hit your limit · resets 3am (America/Los_Angeles)" }], at(16)), s);
  assert.equal(PC.recordLimit(s, [{ ok: true }], at(16)), s);
  s = PC.recordLimit(counted([15], 10), [{ usageLimited: true, reason: WEEKLY }], at(16));
  assert.equal(s.limits[0].daysCounted, 1);
  assert.equal(PC.budget({}, s), null, 'one day of counts is not a week');
});

test('the pace is never under minPerDay, enabled false switches it off, and old starts are dropped', () => {
  let s = counted([10, 11, 12, 13, 14, 15], 1);
  s = PC.recordLimit(s, [{ usageLimited: true, reason: WEEKLY }], at(16));
  assert.equal(PC.budget({}, s), 14, '2 a day at least');
  assert.equal(PC.mayStart({ enabled: false, weeklyStarts: 1 }, counted([15], 5), at(15, 6)).ok, true);
  assert.equal(PC.recordStart(counted([1], 3), at(20)).starts.length, 1, 'starts older than 14 days are forgotten');
});
