// What the 2026-12-27 to 2027-01-01 failures taught the loop: videos OpenClaw may send, a slow page tried again,
// no hashtag before Enter on X, and the marketing record committed even when no idea's state changed.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const M = require('../lib/market');

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));

test('tell sends a copy from OpenClaw\'s media folder, named after its kit, and drops copies over two days old', () => {
  const dir = tmp('media-');
  const out = path.join(dir, 'out');
  const kit = path.join(dir, 'posts', '2027-01-01-teo');
  fs.mkdirSync(kit, { recursive: true });
  fs.mkdirSync(out);
  fs.writeFileSync(path.join(kit, 'post.mp4'), 'video');
  const old = path.join(out, 'old-post.mp4');
  fs.writeFileSync(old, 'old');
  fs.utimesSync(old, Date.now() / 1000 - 3 * 86_400, Date.now() / 1000 - 3 * 86_400);
  const args = path.join(dir, 'args');
  const fake = path.join(dir, 'openclaw');
  fs.writeFileSync(fake, `#!/bin/sh\nprintf '%s\\n' "$@" >> "${args}"\n`, { mode: 0o755 });
  const saved = { MARKET_MEDIA_OUT: process.env.MARKET_MEDIA_OUT, OPENCLAW_BIN: process.env.OPENCLAW_BIN };
  Object.assign(process.env, { MARKET_MEDIA_OUT: out, OPENCLAW_BIN: fake });
  delete require.cache[require.resolve('../lib/market-io')];
  try {
    const io = require('../lib/market-io');
    const copy = path.join(out, '2027-01-01-teo-post.mp4');
    assert.deepEqual(io.tell('the kit', { media: [path.join(kit, 'post.mp4')], only: 'slack' }), { sent: ['slack'], failed: [] });
    const sent = fs.readFileSync(args, 'utf8').split('\n');
    assert.equal(sent[sent.indexOf('--media') + 1], copy);
    assert.equal(fs.readFileSync(copy, 'utf8'), 'video');
    assert.ok(fs.existsSync(path.join(kit, 'post.mp4')), 'the kit itself stays');
    assert.ok(!fs.existsSync(old));
    assert.equal(io.sendableMedia(path.join(dir, 'missing.mp4')), path.join(dir, 'missing.mp4'), 'a file that can\'t be copied goes as it is');
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    delete require.cache[require.resolve('../lib/market-io')];
  }
});

test('postRetryLater: an X or Threads page that timed out while opening goes again, four more times, within 8 h', () => {
  const now = new Date('2027-01-01T16:12:00Z');
  const item = { kind: 'x', approvedAt: '2027-01-01T16:10:00Z' };
  const x = new Error('couldn\'t open X\'s composer: [browse] The operation timed out.');
  const threads = new Error('couldn\'t open Threads: [browse] The operation timed out.');
  assert.equal(M.postRetryLater(x, { item, now }), 'page');
  assert.equal(M.postRetryLater(threads, { item: { ...item, kind: 'threads', postTries: 3 }, now }), 'page');
  assert.equal(M.postRetryLater(x, { item: { ...item, postTries: 4 }, now }), false, 'the fifth try was the last');
  assert.equal(M.postRetryLater(x, { item, now: new Date('2027-01-02T01:00:00Z') }), false, 'the post has missed its day');
  assert.equal(M.postRetryLater(x, { item: {}, now }), false);
  // Anything after the page opened, or that needs David, is not tried again.
  for (const msg of [
    'the automated browser isn\'t signed in to Threads (sign in to threads.com in Chrome and it copies the sign-in next run)',
    'couldn\'t open Threads\' composer (no composer)',
    'X\'s composer didn\'t take the text exactly (tried twice); nothing was posted',
    'X\'s Post button was disabled; nothing was posted',
  ]) assert.equal(M.postRetryLater(new Error(msg), { item, now }), false, msg);
});

test('dropLineEndHashtags: no hashtag right before Enter, the rest of the text and the link untouched', () => {
  const link = 'https://botchelor.com/episodes/2e365a96/report-card?utm_source=x';
  assert.equal(M.dropLineEndHashtags(`"Brass can smell a bluff."\n\nA-, second date. All AI. #OC\n${link}`), `"Brass can smell a bluff."\n\nA-, second date. All AI.\n${link}`);
  assert.equal(M.dropLineEndHashtags(`A date. #AI #OCs \n#Botchelor\n${link}`), `A date.\n\n${link}`);
  assert.equal(M.dropLineEndHashtags(`An #OC on a date, ranked #1.\n${link}#part`), `An #OC on a date, ranked #1.\n${link}#part`);
  assert.equal(M.dropLineEndHashtags('One line #OC'), 'One line #OC');
});

test('marketingSlugs: the marketing loop\'s own files, not the rest of an idea', () => {
  const { marketingSlugs } = require('../bin/idea-pipeline');
  const status = ['M ideas/botchelor/marketing-queue.json', ' M ideas/botchelor/launch-log.json', '?? ideas/permitly/marketing-stats.json', ' M ideas/grantgate/state.json', ' M ideas/other/MARKETING-FACTS.md', ' M ideas/botchelor/marketing-queue.json.tmp'].join('\n');
  assert.deepEqual(marketingSlugs(status), ['botchelor', 'permitly']);
  assert.deepEqual(marketingSlugs(''), []);
});
