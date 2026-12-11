// The daily video kit never cuts a date that already has a kit folder, even one made by hand (lib/market-io.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

test('madeKitEpisodes + newestClip skip dates that already have a kit', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kits-'));
  const A = '4c6e9916-37e3-4bdf-9fba-239935193122';
  const B = '11111111-2222-3333-4444-555555555555';
  fs.mkdirSync(path.join(dir, 'posts', 'made-by-hand'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'posts', 'made-by-hand', 'checklist.md'), `Episode: https://botchelor.com/episodes/${A.toUpperCase()}\n`);
  fs.mkdirSync(path.join(dir, 'posts', 'no-checklist'));
  fs.writeFileSync(path.join(dir, '2026-11-11-a.txt'), `https://botchelor.com/episodes/${A}\n`);
  fs.writeFileSync(path.join(dir, '2026-11-10-b.txt'), `https://botchelor.com/episodes/${B}\n`);
  process.env.CLIPS_DIR = dir;
  delete require.cache[require.resolve('../lib/market-io')];
  const io = require('../lib/market-io');
  const made = io.madeKitEpisodes();
  assert.deepEqual([...made], [A]);
  assert.equal(io.newestClip(made).episode, B);
  assert.equal(io.newestClip(new Set([A, B])), null);
  delete process.env.CLIPS_DIR;
  delete require.cache[require.resolve('../lib/market-io')];
});

test('s3Sign: a presigned GET for the media bucket is deterministic and carries the SigV4 query', () => {
  const io = require('../lib/market-io.js');
  const cfg = { endpoint: 'https://store.example', bucket: 'botchelor-media', region: 'us-east-1' };
  const args = { method: 'GET', key: 'marketing/reels/a b.mp4', cfg, keyId: 'AKID', secretKey: 'SECRET', presignSeconds: 3600, now: new Date('2026-11-11T20:00:00Z') };
  const a = io.s3Sign(args).url;
  const u = new URL(a);
  assert.equal(u.pathname, '/botchelor-media/marketing/reels/a%20b.mp4');
  assert.equal(u.searchParams.get('X-Amz-Credential'), 'AKID/20261111/us-east-1/s3/aws4_request');
  assert.equal(u.searchParams.get('X-Amz-Expires'), '3600');
  assert.match(u.searchParams.get('X-Amz-Signature'), /^[0-9a-f]{64}$/);
  assert.equal(io.s3Sign(args).url, a);
  assert.notEqual(io.s3Sign({ ...args, secretKey: 'OTHER' }).url, a);
  const put = io.s3Sign({ ...args, method: 'PUT', presignSeconds: 0, payloadHash: 'abc' });
  assert.match(put.headers.authorization, /^AWS4-HMAC-SHA256 Credential=AKID\/20261111\/us-east-1\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/);
});

test('shortKitPost: hook, a real https link and the AI line, under the limit (Bluesky/Threads video posts)', () => {
  const M2 = require('../lib/market');
  const cap = "Botchelor Day 3: how did Teo and Larissa's date end? Second date, just friends, or disaster?\nLast episode's answer: x\n\nCan't wait? The whole date: botchelor.com/episodes/ab225833?s=tiktok\nEvery character is AI.\n\n#botchelor #aidrama";
  const { body } = M2.kitPost(cap, 'bluesky', 'bluesky');
  assert.ok(body.startsWith("Botchelor Day 3: how did Teo"));
  assert.ok(body.includes('https://botchelor.com/episodes/ab225833?s=bluesky'));
  assert.ok(!body.includes('#'));
  assert.ok(body.length <= 300);
  const long = M2.shortKitPost('x '.repeat(400) + '\nbotchelor.com/a', 300);
  assert.ok(long.length <= 300 && long.includes('https://botchelor.com/a'));
});

test('kitPost for x: no URL at all (X API charges $0.20 for a post with one), under 280', () => {
  const M3 = require('../lib/market');
  const { body } = M3.kitPost('Who should Teo keep Sunday? Nell or Kaz?\nThe whole date: botchelor.com/episodes/1?s=tiktok\n#botchelor', 'x', 'x');
  assert.ok(!/botchelor\.com|https?:/.test(body));
  assert.ok(body.startsWith('Who should Teo keep Sunday?'));
  assert.ok(body.length <= 280);
});

test('kitPost tiktok-inbox: the tracked links become one plain botchelor.com line', () => {
  const cap = 'Day 4: how did it end?\nVote: botchelor.com/watch?s=tiktok\nText Teo: botchelor.com/text/teo?s=tiktok\nEvery character is AI.\n\n#botchelor';
  const { body } = require('../lib/market').kitPost(cap, 'tiktok', 'tiktok-inbox');
  assert.equal(body, 'Day 4: how did it end?\nVote, text the cast, or watch the whole date: botchelor.com\nEvery character is AI.\n\n#botchelor');
});
