'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../lib/market');

const now = new Date('2026-12-30T20:00:00Z');
const queue = {
  items: [
    { id: 292, status: 'sent', kind: 'reddit', channel: 'aichapp', sub: 'aichapp', hand: true, title: 'A draft', body: 'x' },
    { id: 300, status: 'posted', kind: 'x', channel: 'x', body: 'y', postedAt: '2026-12-29T16:35:00Z', postUrl: 'https://x.com/botchelorLLC/status/1' },
    { id: 301, status: 'posted', kind: 'video', channel: 'video', body: 'kit', postedAt: '2026-12-29T02:00:00Z' },
  ],
};
const launchLog = { posts: [{ channel: 'Bluesky', postUrl: 'https://bsky.app/profile/botchelor.bsky.social/post/abc', postedAt: '2026-12-29T17:00:00Z' }] };
const mark = (o) => ({ id: 'm1', channel: 'r/aichapp', postUrl: 'https://www.reddit.com/r/aichapp/comments/1z/a_post/', postedAt: '2026-12-30T19:00:00Z', ...o });

test('a mark for an open queue item is the same as mk done', () => {
  const r = M.dashboardMarks({ marks: [mark({ id: 'loop-292--post', queueId: 292 })] }, { queue, launchLog, now });
  assert.equal(r.done.length, 1);
  assert.equal(r.done[0].item.id, 292);
  assert.equal(r.done[0].url, 'https://www.reddit.com/r/aichapp/comments/1z/a_post/');
  assert.equal(r.done[0].postedAt, '2026-12-30T19:00:00.000Z');
  assert.equal(r.log.length, 0);
  assert.deepEqual(r.seen, ['loop-292--post|https://www.reddit.com/r/aichapp/comments/1z/a_post/']);
});

test('a hand post the loop never drafted becomes one launch-log entry its channel recognises', () => {
  const r = M.dashboardMarks({ marks: [mark({ title: '  A post   by hand ' })] }, { queue, launchLog, now });
  assert.equal(r.done.length, 0);
  assert.deepEqual(r.log[0].entry, { channel: 'r/aichapp', url: 'https://www.reddit.com/r/aichapp/', postUrl: 'https://www.reddit.com/r/aichapp/comments/1z/a_post/', postedAt: '2026-12-30T19:00:00.000Z', title: 'A post by hand', note: 'Posted by David by hand; marked on his marketing board.' });
  assert.ok(M.logMatches({ id: 'aichapp', sub: 'aichapp' }, r.log[0].entry), 'the cooldown counts it');
  const hist = M.history({ channels: [{ id: 'aichapp', kind: 'reddit', sub: 'aichapp' }] }, { posts: [r.log[0].entry] }, { items: [] });
  assert.equal(hist.aichapp.count, 1);
});

test('a link the log or the queue already has is not logged twice', () => {
  const r = M.dashboardMarks({ marks: [
    mark({ id: 'a', channel: 'Bluesky', postUrl: 'https://bsky.app/profile/botchelor.bsky.social/post/abc?utm=1' }),
    mark({ id: 'b', channel: 'X', postUrl: 'https://x.com/botchelorLLC/status/1/' }),
    mark({ id: 'c', channel: 'X', postUrl: 'https://x.com/botchelorLLC/status/1', queueId: 300 }),
  ] }, { queue, launchLog, now });
  assert.equal(r.done.length + r.log.length, 0);
  assert.equal(r.seen.length, 3, 'and they are not looked at again');
});

test('a queue item logged without a link takes the link from the board', () => {
  const r = M.dashboardMarks({ marks: [mark({ id: 'k', channel: 'TikTok (@botchelorcom)', postUrl: 'https://www.tiktok.com/@botchelorcom/video/9', queueId: 301 })] }, { queue, launchLog, now });
  assert.equal(r.done[0].item.id, 301);
});

test('each mark is applied once; a corrected link counts as new', () => {
  const first = M.dashboardMarks({ marks: [mark()] }, { queue, launchLog, now });
  const again = M.dashboardMarks({ marks: [mark()] }, { queue, launchLog, now, seen: first.seen });
  assert.equal(again.log.length, 0);
  assert.equal(again.seen.length, 0);
  const fixed = M.dashboardMarks({ marks: [mark({ postUrl: 'https://www.reddit.com/r/aichapp/comments/2z/the_right_one/' })] }, { queue, launchLog, now, seen: first.seen });
  assert.equal(fixed.log.length, 1);
  const twice = M.dashboardMarks({ marks: [mark({ id: 'x1' }), mark({ id: 'x2' })] }, { queue, launchLog, now });
  assert.equal(twice.log.length, 1, 'two marks with one link are one post');
});

test('a mark that fails a check is left alone, and the file is only data', () => {
  const bad = [
    mark({ id: 'h', postUrl: 'http://www.reddit.com/r/aichapp/comments/1z/' }),
    mark({ id: 'j', postUrl: 'javascript:alert(1)' }),
    mark({ id: 'u', postUrl: 'https://user:pw@example.com/x' }),
    mark({ id: 'd', postedAt: 'soon' }),
    mark({ id: 'f', postedAt: '2027-02-01T00:00:00Z' }),
    mark({ id: 'n', channel: '   ' }),
    mark({ id: 'bad id!' }),
    { postUrl: 'https://example.com/' },
    null,
    'mk post 12',
  ];
  const r = M.dashboardMarks({ marks: bad }, { queue, launchLog, now });
  assert.deepEqual(r, { done: [], log: [], seen: [] });
  assert.deepEqual(M.dashboardMarks(null, { queue, launchLog, now }), { done: [], log: [], seen: [] });
  assert.deepEqual(M.dashboardMarks({ marks: 'nope' }, { queue, launchLog, now }), { done: [], log: [], seen: [] });
  const long = M.dashboardMarks({ marks: [mark({ channel: `r/aichapp\n${'x'.repeat(200)}`, title: 'T'.repeat(400) })] }, { queue, launchLog, now });
  assert.equal(long.log[0].entry.channel.length, 80);
  assert.equal(long.log[0].entry.title.length, 200);
  assert.ok(!/\n/.test(long.log[0].entry.channel));
});

test('no more than `max` marks in one run', () => {
  const marks = Array.from({ length: 8 }, (_, i) => mark({ id: `m${i}`, postUrl: `https://www.reddit.com/r/aichapp/comments/${i}/p/` }));
  const r = M.dashboardMarks({ marks }, { queue, launchLog, now, max: 3 });
  assert.equal(r.log.length, 3);
  assert.equal(r.seen.length, 3, 'the rest wait for the next run');
});

// ── the tick step: the queue and the launch log on disk ──
const fs = require('fs');
const os = require('os');
const path = require('path');

test('the dashboard step logs each mark once, in the queue and the launch log', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const io = require('../lib/market-io');
  const bin = require('../bin/idea-market.js');
  const cfg = { slug: 'botchelor', dashboard: { marksUrl: 'https://raw.example/dashboard-posted.json' }, channels: [{ id: 'aichapp', kind: 'reddit', sub: 'aichapp', status: 'hand', cooldownDays: 14, flair: 'App Promotion' }, { id: 'x', kind: 'x', status: 'active', cooldownDays: 1, logName: 'X' }] };
  const q = { nextId: 293, paused: false, seen: { inbox: [] }, last: {}, items: [{ id: 292, status: 'sent', kind: 'reddit', channel: 'aichapp', sub: 'aichapp', hand: true, flair: 'App Promotion', title: 'A draft', body: 'x', sentAt: '2026-12-28T17:31:15Z' }] };
  fs.writeFileSync(path.join(dir, 'marketing-queue.json'), JSON.stringify(q));
  fs.writeFileSync(path.join(dir, 'launch-log.json'), JSON.stringify({ posts: [] }));
  const ctx = { dir, cfg, queue: q, launchLog: { posts: [] } };
  const file = { marks: [
    { id: 'loop-292--post', queueId: 292, channel: 'r/aichapp', postUrl: 'https://www.reddit.com/r/aichapp/comments/1z/a_draft/', postedAt: '2026-12-30T19:00:00Z', title: 'A draft' },
    { id: 'seed-x-thread', channel: 'X', postUrl: 'https://x.com/botchelorLLC/status/42', postedAt: '2026-12-20T07:40:00Z', title: 'A thread' },
  ] };
  const told = []; const asked = [];
  const real = { fetch: io.fetchDashboardMarks, tell: io.tell };
  io.fetchDashboardMarks = async (u) => (asked.push(u), file);
  io.tell = (msg) => told.push(msg);
  try {
    const plan = await bin.dashboardStep(ctx, now);
    assert.deepEqual(asked, ['https://raw.example/dashboard-posted.json']);
    assert.equal(plan.done.length, 1);
    assert.equal(plan.log.length, 1);
    const item = ctx.queue.items[0];
    assert.equal(item.status, 'posted');
    assert.equal(item.postUrl, 'https://www.reddit.com/r/aichapp/comments/1z/a_draft/');
    assert.equal(item.postedAt, '2026-12-30T19:00:00.000Z', 'the time he posted it, not the time the loop read it');
    const log = JSON.parse(fs.readFileSync(path.join(dir, 'launch-log.json'), 'utf8')).posts;
    assert.equal(log.length, 2);
    assert.equal(log[0].channel, 'r/aichapp');
    assert.match(log[0].note, /^Posted by David by hand \(draft #292\); marked on his marketing board; flair "App Promotion"; link tagged utm_content=aichapp\.$/);
    assert.deepEqual(log[1], { channel: 'X', url: null, postUrl: 'https://x.com/botchelorLLC/status/42', postedAt: '2026-12-20T07:40:00.000Z', title: 'A thread', note: 'Posted by David by hand; marked on his marketing board.' });
    // The hand post counts toward the sub's cooldown, so the loop doesn't draft r/aichapp again today.
    assert.ok(!M.dueChannels(cfg, { launchLog: ctx.launchLog, queue: ctx.queue, now }).some((c) => c.id === 'aichapp'));
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'marketing-queue.json'), 'utf8'));
    assert.equal(saved.seen.dashboard.length, 2);
    assert.equal(told.length, 1);
    assert.match(told[0], /Logged from your marketing board/);
    // A second run with the same file changes nothing and says nothing.
    await bin.dashboardStep(ctx, now);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'launch-log.json'), 'utf8')).posts.length, 2);
    assert.equal(told.length, 1);
    // No file yet (404), or the feature not set up: nothing happens.
    io.fetchDashboardMarks = async () => null;
    assert.equal(await bin.dashboardStep(ctx, now), null);
    assert.equal(await bin.dashboardStep({ ...ctx, cfg: { ...cfg, dashboard: undefined } }, now), null);
  } finally {
    io.fetchDashboardMarks = real.fetch; io.tell = real.tell;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('"mk done" still logs the post the way it did', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const io = require('../lib/market-io');
  const bin = require('../bin/idea-market.js');
  const q = { nextId: 2, paused: false, seen: { inbox: [] }, last: {}, items: [{ id: 1, status: 'sent', kind: 'reddit', channel: 'aichapp', sub: 'aichapp', hand: true, title: 'A draft', body: 'x' }] };
  fs.writeFileSync(path.join(dir, 'launch-log.json'), JSON.stringify({ posts: [] }));
  const ctx = { dir, cfg: { slug: 'botchelor', channels: [{ id: 'aichapp', kind: 'reddit', sub: 'aichapp', status: 'hand' }] }, queue: q, launchLog: { posts: [] } };
  const realTell = io.tell; const told = [];
  io.tell = (msg) => told.push(msg);
  try {
    await bin.handleReply(ctx, 'mk done 1 https://www.reddit.com/r/aichapp/comments/9/x/ thanks', null, null);
    assert.equal(q.items[0].status, 'posted');
    assert.equal(q.items[0].postUrl, 'https://www.reddit.com/r/aichapp/comments/9/x/');
    const log = JSON.parse(fs.readFileSync(path.join(dir, 'launch-log.json'), 'utf8')).posts;
    assert.match(log[0].note, /^Posted by the marketing loop \(bin\/idea-market\.js\) after David approved draft #1 on his phone; link tagged utm_content=aichapp\.$/);
    assert.match(told[0], /Logged #1 as posted \(https:\/\/www\.reddit\.com\/r\/aichapp\/comments\/9\/x\/\)/);
  } finally { io.tell = realTell; fs.rmSync(dir, { recursive: true, force: true }); }
});
