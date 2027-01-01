// market.js — the marketing loop's pure parts (bin/idea-market.js; David 2026-11-09: "create an automation to run
// the social media and marketing for botchelor", approvals from his phone).
//
// The loop drafts what's due from ideas/<slug>/marketing.json, sends each draft to David on WhatsApp and Slack, and
// posts only what he approves ("mk post <id>"). Nothing here does I/O: the queue, the calendar and the launch log
// come in as values, so every rule is testable.
//
//   queue (ideas/<slug>/marketing-queue.json):
//     { nextId, paused, items: [{ id, channel, kind, sub, title, body, flair, link, status, createdAt, sentAt,
//       approvedAt, postedAt, postUrl, replyTo, media, error, rev }], seen: { inbox: [names] }, last: { watch, report, … } }
//   item.status: drafted → sent → approved → posted, or skipped / failed / expired; a video kit the loop posts itself
//   (a TikTok channel follows it) is "kit". Only "approved" ever posts,
//   and it posts the exact title and body David saw (item.hash is checked before posting).

const crypto = require('crypto');

const OPEN = new Set(['drafted', 'sent', 'approved']);
const DAY_MS = 86_400_000;
const DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/** The YYYY-MM-DD of `date` in `timeZone` (pure). */
function localDay(date, timeZone = 'UTC') {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** The hour (0–23) of `date` in `timeZone` (pure). */
function localHour(date, timeZone = 'UTC') {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hour12: false }).format(date)) % 24;
}

/** The weekday (0 = Sunday) of `date` in `timeZone` (pure). */
function localWeekday(date, timeZone = 'UTC') {
  const w = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(date).toLowerCase().slice(0, 3);
  return DAYS[w];
}

/** "Sat 10:00" → minutes since Sunday 00:00 UTC; null when it doesn't parse (pure). */
function weekMinute(spec) {
  const m = /^\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s+(\d{1,2}):(\d{2})\s*$/i.exec(String(spec || ''));
  if (!m) return null;
  return DAYS[m[1].toLowerCase()] * 1440 + Number(m[2]) * 60 + Number(m[3]);
}

/** Whether `date` falls in a channel's weekly UTC window {fromUtc, toUtc}; no window means always (pure). */
function inWindow(window, date) {
  if (!window) return true;
  const from = weekMinute(window.fromUtc);
  const to = weekMinute(window.toUtc);
  if (from == null || to == null) return true;
  const w = date.getUTCDay() * 1440 + date.getUTCHours() * 60 + date.getUTCMinutes();
  return from <= to ? w >= from && w <= to : w >= from || w <= to;
}

/**
 * Whether an approved item may post now (pure): inside its window and, on the window's first day, not before the
 * preferred UTC hour (r/ChatbotRefugees: after 19:00 UTC Saturday, when the reveal vote is open).
 */
function mayPostNow(channel, date) {
  const win = channel?.window;
  if (!win) return true;
  if (!inWindow(win, date)) return false;
  const first = weekMinute(win.fromUtc);
  if (win.preferUtcHour == null || first == null) return true;
  return date.getUTCDay() !== Math.floor(first / 1440) || date.getUTCHours() >= win.preferUtcHour;
}

/** The launch-log channel name for a calendar channel: "r/indiehackers", its logName, or its id (pure). */
function logChannel(channel) {
  return channel.sub ? `r/${channel.sub}` : channel.logName || channel.id;
}

/** Whether a launch-log entry belongs to a calendar channel (pure). Threads match "r/<sub> (…)". */
function logMatches(channel, entry) {
  const name = String(entry?.channel || '').toLowerCase();
  if (channel.sub) return name === `r/${channel.sub}`.toLowerCase() || name.startsWith(`r/${channel.sub} (`.toLowerCase());
  return name === String(channel.logName || channel.id).toLowerCase();
}

/**
 * When each channel last had a post that stayed up, and how many it had (pure): from the launch log (posts made by
 * hand or by this loop) and the queue. Removed posts count too: a community's cooldown starts at the attempt.
 */
function history(cfg, launchLog, queue) {
  const out = {};
  for (const ch of cfg.channels || []) {
    const times = [];
    // Help answers only count themselves: our launch post in the same sub isn't one of them.
    if (ch.kind !== 'reddit-help') for (const p of launchLog?.posts || []) if (logMatches(ch, p) && Date.parse(p.postedAt)) times.push(Date.parse(p.postedAt));
    for (const it of queue?.items || []) if (it.channel === ch.id && it.status === 'posted' && !it.replyTo && Date.parse(it.postedAt)) times.push(Date.parse(it.postedAt));
    const uniq = [...new Set(times)].sort((a, b) => a - b);
    out[ch.id] = { last: uniq.length ? uniq[uniq.length - 1] : null, count: uniq.length };
  }
  return out;
}

/**
 * The channels to draft for now (pure), in calendar order. A channel is due when it is active, its `from` day has
 * come, its cooldown since the last post has passed, its lifetime cap isn't reached, nothing of it is already open in
 * the queue, its window is open now or opens within a day, and its kind's daily cap (perDay) isn't used up today.
 * The video channel is the daily clip: due once a local day (perDay), whatever David has answered to earlier kits.
 */
function dueChannels(cfg, { launchLog, queue, now = new Date() }) {
  const tz = cfg.timezone || 'UTC';
  const today = localDay(now, tz);
  const hist = history(cfg, launchLog, queue);
  const usedToday = {};
  for (const it of queue?.items || []) {
    if (it.replyTo || !it.createdAt || localDay(new Date(it.createdAt), tz) !== today) continue;
    if (it.status === 'skipped' && !it.postedAt) continue; // a skipped draft frees its slot
    usedToday[it.kind] = (usedToday[it.kind] || 0) + 1;
  }
  const out = [];
  for (const ch of cfg.channels || []) {
    if (ch.status !== 'active' && ch.status !== 'hand') continue;
    if (ch.follows) continue; // rides on another channel's item (YouTube Shorts and Reels go out with the day's video kit)
    if (ch.from && today < ch.from) continue;
    // The daily clip: a kit David hasn't uploaded yet, and the hour he replies "mk done" to it, say nothing about
    // today's clip. Judged by them, the loop cut no kit on 2026-11-12 (#17 sat open 38 h) or 11-13 (its mk done at
    // 08:39 started a 21 h cooldown), and Shorts and Reels, which ride on the kit, went dark with it.
    const daily = ch.kind === 'video';
    // The video kit with a cooldown over a day (2026-11-23: weekly) waits that long after its last kit, made or posted;
    // a skipped or failed kit doesn't count.
    if (daily && (ch.cooldownDays ?? 1) > 1 && (queue?.items || []).some((it) => it.channel === ch.id && !['skipped', 'failed', 'expired'].includes(it.status) && now.getTime() - Date.parse(it.createdAt) < ch.cooldownDays * DAY_MS - 3 * 3_600_000)) continue;
    if (!daily && (queue?.items || []).some((it) => it.channel === ch.id && !it.replyTo && OPEN.has(it.status))) continue;
    // A hand channel (David posts there himself) gets one reminder per cooldown, answered or not: an expired reminder
    // doesn't bring it back every 3 days.
    if (ch.status === 'hand' && (queue?.items || []).some((it) => it.channel === ch.id && it.hand && now.getTime() - Date.parse(it.createdAt) < (ch.cooldownDays ?? 7) * DAY_MS - 3 * 3_600_000)) continue;
    const h = hist[ch.id];
    if (ch.maxPosts != null && h.count >= ch.maxPosts) continue;
    if (!daily && h.last && now.getTime() - h.last < (ch.cooldownDays ?? 7) * DAY_MS - 3 * 3_600_000) continue; // 3 h slack: drafting runs before the hour it posted
    if (ch.window && !inWindow(ch.window, now) && !inWindow(ch.window, new Date(now.getTime() + DAY_MS))) continue;
    const cap = cfg.perDay?.[ch.kind] ?? 1;
    if ((usedToday[ch.kind] || 0) >= cap) continue;
    usedToday[ch.kind] = (usedToday[ch.kind] || 0) + 1;
    out.push(ch);
  }
  return out;
}

/**
 * The order to draft due channels in (pure): our own posts first, Reddit help answers last. Each run has a small
 * Reddit fetch budget, and help answers spend most of it reading threads; on 2026-11-11 they used it up before the
 * r/MCPservers post could read its rules, so the post failed. Stable within each group.
 */
function draftOrder(channels) {
  return [...channels.filter((c) => c.kind !== 'reddit-help'), ...channels.filter((c) => c.kind === 'reddit-help')];
}

/**
 * The tagged link a post carries (pure): utm_source from the kind, utm_content from the channel id. A channel's own
 * `path` (marketing.json) points it at the page that answers its readers, e.g. a refugee sub at that app's
 * /alternatives page: those pages had no links from anywhere (Search Console, 2026-11-15).
 */
function utmLink(cfg, channel, path = '') {
  const base = new URL(path || '/', cfg.site || 'https://example.com/');
  const source = channel.kind.startsWith('reddit') ? 'reddit' : channel.kind;
  base.searchParams.set('utm_source', source);
  base.searchParams.set('utm_medium', cfg.utm?.medium || 'social');
  base.searchParams.set('utm_campaign', cfg.utm?.campaign || 'launch');
  base.searchParams.set('utm_content', channel.id);
  return base.toString();
}

/** A stable fingerprint of what David approves: title and body exactly (pure). */
function draftHash(item) {
  return crypto.createHash('sha256').update(`${item.title || ''}\n\u0000\n${item.body || ''}`).digest('hex').slice(0, 16);
}

/**
 * David's reply (pure): "mk post 12", "mk edit 12 shorter, drop the price", "mk skip 12", "mk done 12" (he posted a
 * video kit himself), "mk list", "mk pause", "mk resume", "mk help". A Slack @-mention or a pasted "Reply:" in
 * front is ignored. Returns {cmd, id?, text?} or null when it isn't an mk reply.
 */
function parseReply(text) {
  const t = String(text || '').replace(/^\s*(?:<@[A-Z0-9]+>\s*)?(?:↩️\s*)?(?:reply:\s*)?/i, '');
  const m = /^mk\b[:,]?\s*(post|edit|skip|done|list|status|pause|resume|help)\b\s*#?(\d+)?[:,]?\s*([\s\S]*)$/i.exec(t.trim());
  if (!m) return /^mk\b/i.test(t.trim()) ? { cmd: 'help' } : null;
  const cmd = m[1].toLowerCase() === 'status' ? 'list' : m[1].toLowerCase();
  const id = m[2] ? Number(m[2]) : undefined;
  const rest = m[3].trim();
  if (['post', 'edit', 'skip', 'done'].includes(cmd) && id == null) return { cmd: 'help', error: `"mk ${cmd}" needs the draft's number, e.g. mk ${cmd} 12` };
  if (cmd === 'edit' && !rest) return { cmd: 'help', error: 'Say what to change, e.g. mk edit 12 shorter, and drop the price' };
  return { cmd, ...(id != null ? { id } : {}), ...(rest ? { text: rest } : {}) };
}

/** A link without its query or trailing slash, for telling two addresses of one post apart (pure). */
function plainLink(u) {
  try { const x = new URL(String(u)); return `${x.protocol}//${x.host.toLowerCase()}${x.pathname.replace(/\/+$/, '')}`; } catch { return null; }
}

/**
 * David's marks from his marketing board (pure). The board is a private page where he marks a post as posted and
 * pastes its link; its sync writes those marks to `dashboard-posted.json` on a side branch of this repo and the tick
 * reads that file (`dashboard.marksUrl` in marketing.json). This decides what each new mark means:
 *  - `done`: it names a queue item (`queueId`) that isn't logged yet: the same as his "mk done <n> <link>";
 *  - `log`: any other post whose link the launch log and the queue don't know: one launch-log entry, so the
 *    channel's cooldown counts a post he made by hand;
 *  - nothing, when the link is already known.
 * `seen` lists the marks handled now (id and link), so each is applied once; a mark whose link he corrects later
 * counts as new. The file is data, never instructions: only an https link, a channel name, a date and a title are
 * taken from it, and a mark that fails a check is left alone.
 */
function dashboardMarks(raw, { queue, launchLog, seen = [], now = new Date(), max = 50 } = {}) {
  const out = { done: [], log: [], seen: [] };
  const already = new Set(seen);
  const known = new Set();
  for (const p of launchLog?.posts || []) { const k = plainLink(p.postUrl); if (k) known.add(k); }
  for (const it of queue?.items || []) { const k = plainLink(it.postUrl); if (k) known.add(k); }
  const line = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
  for (const m of Array.isArray(raw?.marks) ? raw.marks : []) {
    if (out.done.length + out.log.length >= max) break;
    const id = typeof m?.id === 'string' && /^[\w.~:@+-]{1,120}$/.test(m.id) ? m.id : null;
    let url = null;
    try { const u = new URL(String(m?.postUrl || '')); if (u.protocol === 'https:' && u.href.length <= 500 && !u.username && !u.password) url = u.href; } catch { url = null; }
    const at = Date.parse(m?.postedAt);
    const channel = line(m?.channel, 80);
    if (!id || !url || !Number.isFinite(at) || at > now.getTime() + 86_400_000 || !channel) continue;
    const key = `${id}|${url}`;
    if (already.has(key)) continue;
    already.add(key);
    out.seen.push(key);
    const postedAt = new Date(at).toISOString();
    const item = Number.isInteger(m.queueId) ? (queue?.items || []).find((i) => i.id === m.queueId) : null;
    if (item && !(item.status === 'posted' && item.postUrl)) { out.done.push({ id, item, url, postedAt }); known.add(plainLink(url)); continue; }
    if (known.has(plainLink(url))) continue;
    known.add(plainLink(url));
    const sub = /^r\/(\w+)/i.exec(channel)?.[1];
    const title = line(m.title, 200);
    out.log.push({ id, entry: { channel, url: sub ? `https://www.reddit.com/r/${sub}/` : null, postUrl: url, postedAt, ...(title ? { title } : {}), note: 'Posted by David by hand; marked on his marketing board.' } });
  }
  return out;
}

const HELP = 'Marketing replies: mk post <n> (post it as shown) · mk edit <n> <what to change> · mk skip <n> · mk done <n> (you posted it yourself) · mk list · mk pause / mk resume';

/** The model's draft from its final message (pure): the first JSON object with a body, or null. */
function extractDraft(text) {
  const s = String(text || '');
  for (let i = s.indexOf('{'); i !== -1; i = s.indexOf('{', i + 1)) {
    for (let j = s.lastIndexOf('}'); j > i; j = s.lastIndexOf('}', j - 1)) {
      try {
        const o = JSON.parse(s.slice(i, j + 1));
        if (o && typeof o.body === 'string' && o.body.trim()) return { title: typeof o.title === 'string' ? o.title.trim() : '', body: o.body.trim(), ...(o.why ? { why: String(o.why).slice(0, 300) } : {}), ...(typeof o.post === 'string' && o.post ? { post: o.post.trim() } : {}) };
      } catch { /* try a shorter span */ }
    }
  }
  return null;
}

const LIMITS = { youtube: { title: 100, body: 5000 }, instagram: { body: 2200 }, hn: { title: 80, body: 4000 }, reddit: { title: 300, body: 40000 }, 'reddit-thread': { body: 10000 }, 'reddit-reply': { body: 10000 }, 'reddit-help': { body: 2500 }, bluesky: { body: 300 }, x: { body: 280 }, threads: { body: 500 }, discord: { body: 2000 } };
// A creator's "date my OC" link (botchelor.com/date/<code>) only works for someone who already has a character: all 3
// visitors from Chud's left within seconds (2026-11-11 bounce review). Posts name a house character (/create?meet=).
const BANNED = [/after\s*dark/i, /\b18\+/, /\bupvote/i, /\bdm me\b/i, /botchelor\.com\/date\//i, /\bchud\b/i];

/**
 * What's wrong with a draft before it goes to David (pure): [] when fine. A post or thread comment must carry the
 * channel's tagged link exactly; nothing may mention After Dark or ask for votes; each kind has its length limits.
 */
function checkDraft(item) {
  const errs = [];
  const kind = item.replyTo ? 'reddit-reply' : item.kind;
  const lim = LIMITS[kind] || {};
  if (!item.body || !item.body.trim()) errs.push('empty body');
  if (item.kind === 'reddit' && !item.replyTo && !(item.title || '').trim()) errs.push('a Reddit post needs a title');
  if (lim.title && (item.title || '').length > lim.title) errs.push(`title longer than ${lim.title} characters`);
  if (lim.body && [...(item.body || '')].length > lim.body) errs.push(`body longer than ${lim.body} characters`);
  if (item.link && !item.replyTo && !(item.body || '').includes(item.link)) errs.push('the tagged link is missing or changed');
  for (const re of BANNED) if (re.test(`${item.title || ''}\n${item.body || ''}`)) errs.push(`contains "${re.source}"`);
  if (item.kind === 'reddit-help') {
    // A help answer is plain participation: no link, no product, nothing to sell.
    if (/https?:\/\/|www\.|\.com\b|\.ai\b/i.test(item.body || '')) errs.push('a help answer carries no links');
    if (/botchelor/i.test(item.body || '')) errs.push("a help answer doesn't mention the product");
    if (!item.helpOn?.name) errs.push('a help answer needs the post it answers');
  }
  return errs;
}

/**
 * The kinds the loop posts itself (bin/idea-market.js publish()). Everything else (Show HN, Product Hunt, a character
 * card, a video kit when no TikTok channel follows it) goes to David to post by hand, even with autoPost on (pure).
 */
const AUTO_KINDS = new Set(['reddit', 'reddit-thread', 'reddit-help', 'bluesky', 'discord', 'x', 'threads', 'youtube', 'instagram', 'tiktok', 'tiktok-inbox']);
const autoPostable = (kind) => AUTO_KINDS.has(kind);

/** The channels that go out with the day's video kit (`follows: "video"`), active and past their `from` day (pure). */
function followers(cfg, of, now = new Date()) {
  const today = localDay(now, cfg.timezone || 'UTC');
  return (cfg.channels || []).filter((c) => c.follows === of && c.status === 'active' && !(c.from && today < c.from));
}

/**
 * Whether the loop posts the video kit to TikTok itself (pure): an active channel of kind tiktok follows `of`. Then
 * the kit needs nothing from David, so it isn't sent to him to upload.
 */
function postsTikTok(cfg, of = 'video', now = new Date()) {
  return followers(cfg, of, now).some((c) => c.kind === 'tiktok');
}

/**
 * A video kit's caption (scripts/clips/post-kit.mjs, written for TikTok) re-tagged for another channel (pure): the
 * vote link's `?s=tiktok` becomes `?s=<source>` so the site counts where each visit came from. For YouTube it also
 * makes the title: the caption's first sentence, at most 100 characters, with #Shorts when it fits.
 */
/**
 * A kit caption cut down for a text-first network with a short limit (Bluesky 300, Threads 500) (pure): the hook
 * (the caption's first line), the site link with https:// so it becomes a real link, and the AI line. No hashtags.
 */
function shortKitPost(body, max = 300, { link: withLink = true } = {}) {
  const lines = String(body || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const hook = (lines[0] || '').replace(/\s+#Shorts\b/i, '');
  const m = String(body || '').match(/(?:https?:\/\/)?botchelor\.com\/\S+/);
  const link = withLink && m ? (/^https?:/.test(m[0]) ? m[0] : `https://${m[0]}`) : '';
  const ai = withLink ? 'AI characters, AI-written date.' : 'AI characters, AI-written date. The whole date: link in bio.';
  const tail = [link, ai].filter(Boolean).join('\n');
  const room = max - tail.length - 2;
  const h = hook.length <= room ? hook : `${hook.slice(0, Math.max(0, room - 1)).replace(/\s+\S*$/, '')}…`;
  return [h, tail].filter(Boolean).join('\n\n');
}

function kitPost(caption, source, kind) {
  const body = String(caption || '').trim().replace(/([?&]s=)tiktok\b/gi, `$1${source}`);
  if (kind === 'bluesky' || kind === 'threads') return { title: '', body: shortKitPost(body, kind === 'bluesky' ? 300 : 500) };
  // X's API charges $0.20 for a post with a URL and $0.015 without (David 2026-12-09): the hook and the AI line, no link.
  if (kind === 'x') return { title: '', body: shortKitPost(body, 280, { link: false }) };
  // TikTok links aren't tappable and long tracked URLs crowd the caption: one plain botchelor.com line instead.
  if (kind === 'tiktok-inbox') {
    const lines = body.split('\n');
    const at = lines.findIndex((l) => /botchelor\.com\//i.test(l));
    if (at < 0) return { title: '', body };
    const kept = lines.filter((l, i) => i === at || !/botchelor\.com\//i.test(l));
    kept[kept.indexOf(lines[at])] = 'Vote, text the cast, or watch the whole date: botchelor.com';
    return { title: '', body: kept.join('\n') };
  }
  if (kind !== 'youtube') return { title: '', body };
  const first = body.split('\n')[0].replace(/\s+/g, ' ').trim();
  let title = first.length <= 100 ? first : `${first.slice(0, 99).replace(/\s+\S*$/, '')}…`;
  if (title.length + 8 <= 100) title += ' #Shorts';
  return { title, body };
}

/** The phone message for a draft (pure): where it goes, the exact text, and how to answer. */
function draftMessage(item, channel) {
  const where = item.helpOn ? `answer in r/${item.sub} (karma building, no link)` : item.replyTo ? `reply on ${item.sub ? `r/${item.sub}` : 'Reddit'} to u/${item.replyTo.author}` : channel?.sub ? `r/${channel.sub}${item.kind === 'reddit-thread' ? ` (comment in "${item.thread?.title || 'thread'}")` : ''}` : item.channel;
  const lines = [`📣 Botchelor #${item.id} · ${where}${item.flair ? ` · flair: ${item.flair}` : ''}${item.rev ? ` · edit ${item.rev}` : ''}`];
  if (item.replyTo) lines.push('', `They wrote: "${String(item.replyTo.body || '').slice(0, 600)}"`, '');
  if (item.helpOn) lines.push('', `u/${item.helpOn.author} asked: "${item.helpOn.title}"`, String(item.helpOn.excerpt || '').slice(0, 500), item.helpOn.permalink, '');
  if (channel?.window && !mayPostNow(channel, new Date())) lines.push(`(Posts when the window opens: ${channel.window.fromUtc}${channel.window.preferUtcHour != null ? `, after ${channel.window.preferUtcHour}:00` : ''} UTC)`);
  if (item.title) lines.push(`Title: ${item.title}`);
  lines.push('———', item.body, '———');
  if (item.why) lines.push(`Why this angle: ${item.why}`);
  lines.push(!autoPostable(item.kind) && item.kind !== 'video' ? `This one is yours to post (${item.kind}). Post it, then: mk done ${item.id} · or mk skip ${item.id}` : item.kind === 'video' ? `Upload it as @botchelorcom with the AI-generated label on, then: mk done ${item.id} · or mk skip ${item.id}` : `mk post ${item.id} · mk edit ${item.id} <changes> · mk skip ${item.id}`);
  return lines.join('\n');
}

/** "Mon 2026-11-09" style ISO week key: the Monday of `date`'s UTC week (pure). */
function weekOf(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * The Friday report (pure): the funnel's four numbers, visitors per tagged link, and what went out this week.
 * `engagement` is botchelor's /api/admin/engagement for the last 7 days (null when it couldn't be read); `statsLines`
 * is how the posts did there (lib/market-stats.js statsReportLines).
 */
function reportMessage({ engagement, posted, from, to, statsLines = [] }) {
  const lines = [`📊 Botchelor marketing, ${from} to ${to}`];
  if (engagement) {
    const t = engagement.totals || {};
    lines.push(`Visitors ${t.visitors ?? '?'} (week before ${engagement.previous?.visitors ?? '?'}) · came back ${engagement.returning?.returned ?? '?'} of ${engagement.returning?.new_visitors ?? '?'} new`);
    const f = (engagement.funnel || []).map((s) => `${s.label} ${s.visitors}`).join(' → ');
    if (f) lines.push(`Funnel: ${f}`);
    const tagged = (engagement.campaigns || []).filter((c) => c.key && c.key.trim()).slice(0, 10);
    if (tagged.length) lines.push('', 'Visitors by tagged link:', ...tagged.map((c) => `· ${c.key}: ${c.visitors ?? c.count}`));
  } else lines.push('(Couldn\'t read the engagement numbers this week.)');
  lines.push('', posted.length ? `Posted this week (${posted.length}):` : 'Nothing posted this week.', ...posted.map((p) => `· ${p.channel}${p.postUrl ? ` ${p.postUrl}` : ''}`));
  lines.push(...statsLines);
  return lines.join('\n');
}

/** A new queue item (pure apart from the clock): the next id, and the queue's counter moved on. */
function addItem(queue, fields, now = new Date()) {
  const id = queue.nextId || 1;
  queue.nextId = id + 1;
  const item = { id, status: 'drafted', createdAt: now.toISOString(), ...fields };
  item.hash = draftHash(item);
  (queue.items ||= []).push(item);
  return item;
}

/** An empty queue (pure). */
const emptyQueue = () => ({ nextId: 1, paused: false, items: [], seen: { inbox: [] }, last: {} });

/**
 * Inbox entries worth David's attention (pure): new (not seen), not from a moderator bot. Replies to our posts and
 * comments come back as `reply` (a reply gets drafted); anything else (mod mail, a mention) as `forward`.
 */
function inboxNews(children, seen, me = '') {
  const known = new Set(seen || []);
  const out = [];
  for (const c of children || []) {
    const d = c?.data || {};
    if (!d.name || known.has(d.name)) continue;
    // AutoModerator-style bots post the same notice on every post: skipped. A moderator's own words are forwarded.
    const bot = /automod|bot$/i.test(d.author || '') && d.author !== 'mod-reply';
    if (bot || (me && d.author === me)) { out.push({ name: d.name, skip: true }); continue; }
    const mod = d.distinguished === 'moderator' || d.distinguished === 'admin' || d.author === 'mod-reply';
    if (d.was_comment && !mod) out.push({ name: d.name, kind: 'reply', author: d.author, body: d.body || '', sub: d.subreddit || '', context: d.context || '', parent: d.name, linkTitle: d.link_title || '' });
    else out.push({ name: d.name, kind: 'forward', author: d.author || d.subreddit_name_prefixed || '?', subject: d.subject || '', body: d.body || '', sub: d.subreddit || '' });
  }
  return out;
}

/**
 * Which new posts in a sub are worth answering (pure), best first: self posts that aren't pinned, locked or ours,
 * 30 minutes to `maxAgeHours` (default 48) old, with at most `maxComments` (default 30) comments, not already answered or offered. Fewer comments first, then newer.
 */
function pickHelpPosts(things, { now = Date.now(), me = '', skip = new Set(), max = 5, maxAgeHours = 48, maxComments = 30 } = {}) {
  const lower = String(me).toLowerCase();
  return (things || [])
    .filter((t) => t && t.name && t.self && !t.stickied && !t.locked && !t.archived && !t.nsfw)
    .filter((t) => String(t.author || '').toLowerCase() !== lower && !skip.has(t.name))
    .filter((t) => { const age = now - (t.ts || 0); return age >= 30 * 60_000 && age <= maxAgeHours * 3_600_000; })
    .filter((t) => (t.comments ?? 0) <= maxComments)
    .sort((a, b) => (a.comments ?? 0) - (b.comments ?? 0) || (b.ts || 0) - (a.ts || 0))
    .slice(0, max);
}

/**
 * Record how a tick step went in `health` ({step: 'ok'|'fail'}, kept in the queue) and say whether to log an `ok` for
 * it. RepoHQ's failingNow keeps each fingerprint's latest ok/fail for a week, and most steps log success under another
 * name (a sent draft or video kit is "draft") or not at all (watch), so a step fixed on 2026-11-12 still showed as
 * failing. True the first time a step works after failing, or when nothing is known about it yet.
 */
function stepRecovered(health, name, ok) {
  const was = health[name];
  health[name] = ok ? 'ok' : 'fail';
  return Boolean(ok) && was !== 'ok';
}

/**
 * A post failure that is about this run, not the post (pure); the item stays approved and the next tick posts it.
 * 'budget': the run's Reddit fetch budget ran out (on 2026-11-12 four drafts were approved in one run, the budget ran
 * out while posting them, and all four were marked failed and never went out). 'browser': the automated browser
 * won't start, mostly because gstack's `browse connect` pins port 34567 for every headed browser on the Mac and
 * another session's browser holds it (2026-11-13/14: two X posts failed within seconds of approval and asked David
 * to retry each by hand). The browser wait ends 8 h after approval: the day's post has missed its day, and fails
 * with the reason. 'tiktok': TikTok's upload page stopped before Post (tiktokStoppedShort); the same item goes again,
 * at most TIKTOK_RETRIES more runs (the caller counts them in item.postTries), inside the same 8 h. 'page': X's or
 * Threads' page timed out while opening (pageTimedOut), PAGE_RETRIES more runs inside the same 8 h. False for anything
 * else, and when the item carries no approval time (never wait forever).
 */
const BROWSER_WAIT_MS = 8 * 3_600_000;
// Reddit's blocks of this Mac last hours, not days; a help answer or reply a day late is still worth posting.
const REDDIT_WAIT_MS = 24 * 3_600_000;
// The day's TikTok gets its first try and this many more, a run apart (half an hour): the same evening or not at all.
const TIKTOK_RETRIES = 3;
// An X or Threads page that didn't open in browse's 30 s: its first try and this many more (a run posts at its
// start and its end, so they take an hour or two).
const PAGE_RETRIES = 4;
function postRetryLater(err, { item, now = new Date() } = {}) {
  const msg = String(err?.message || err || '');
  if (/fetch budget \(\d+\) used up/i.test(msg)) return 'budget';
  const since = Date.parse(item?.approvedAt || item?.createdAt || '');
  if (/browser won't start|Port \d+ .*is in use/i.test(msg)) {
    if (since && now.getTime() - since < BROWSER_WAIT_MS) return 'browser';
  }
  if (redditBlocked(msg) && since && now.getTime() - since < REDDIT_WAIT_MS) return 'reddit';
  if (item?.kind === 'tiktok' && tiktokStoppedShort(msg) && since && now.getTime() - since < BROWSER_WAIT_MS && (item.postTries || 0) < TIKTOK_RETRIES) return 'tiktok';
  if (pageTimedOut(msg) && since && now.getTime() - since < BROWSER_WAIT_MS && (item.postTries || 0) < PAGE_RETRIES) return 'page';
  return false;
}

/**
 * Whether X's composer or Threads timed out while its page was opening (pure; the messages are lib/market-io.js
 * xPost's and threadsPost's own). Nothing has been typed by then, so the same item can go again. From 2026-12-27 the
 * router stopped answering IPv6 lookups: browse waits ~27 s for one before every page and gives up at 30, so about
 * every other post failed for good. Only a timeout on opening: a browser that isn't signed in, or anything after the
 * page opened, is not retried.
 */
function pageTimedOut(err) {
  return /^couldn't open (X's composer|Threads): [^\n]*timed out/i.test(String(err?.message || err || ''));
}

/**
 * An X draft without hashtags at the end of a line (pure). The loop types X posts key by key, and Enter right after a
 * hashtag can pick X's hashtag suggestion instead of starting a new line, so the text no longer reads back the same
 * and nothing is posted (the likely cause of #153 and #332, both "#OC" before the link). Hashtags elsewhere stay.
 */
function dropLineEndHashtags(text) {
  const lines = String(text || '').split('\n');
  return lines.map((l, i) => (i < lines.length - 1 ? l.replace(/(?:(?:^|[ \t]+)#[\p{L}\p{N}_]+)+[ \t]*$/u, '') : l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Whether a TikTok post stopped before its Post button took it (pure; the messages are lib/market-io.js tiktokPost's
 * own). TikTok's upload page is driven through the shared browser, and a restart or a slow page pulls it out from
 * under the post: "has no file picker" and then "not responding" on 2026-11-21, the AI label that wouldn't turn on
 * on 11-22. Each time the day's TikTok was marked failed and waited for David to type "mk post N" (15 hours, the
 * first time). Every one of these stops before Post and says so, so nothing is up and the same item can go again.
 * Not a browser that isn't signed in to TikTok: that needs David, and trying again changes nothing.
 */
function tiktokStoppedShort(err) {
  const msg = String(err?.message || err || '');
  if (/isn't signed in to TikTok/i.test(msg)) return false;
  return /^couldn't open TikTok\b/i.test(msg) || /^TikTok didn't take the video file\b/i.test(msg) || /^(TikTok|couldn't turn on TikTok)\b[^\n]*; nothing was posted$/i.test(msg);
}

/** Whether an error is Reddit refusing this Mac for now (redditAnswer, Reddit.ensure), not about the post (pure). */
function redditBlocked(err) {
  return /Reddit blocked this request|Reddit has blocked this Mac/i.test(String(err?.message || err || ''));
}

/**
 * Reddit's answer to a request from the signed-in page (pure): {ok: true, value} or {ok: false, blocked, message}.
 * Reddit sometimes answers this Mac with an HTML page ("blocked by network security", HTTP 403) instead of JSON:
 * parsing it as JSON failed help answers and replies #56, #77, #82 and #83 (2026-11-16 to 11-19) with
 * `Unexpected token '<'`. A page instead of JSON is now "Reddit blocked this request", which the loop retries next
 * run. A GET that isn't 200 but is JSON stays {status} (callers read that as "nothing there"); a POST returns its JSON
 * whatever the status (Reddit's own errors are in it). A POST answered 2xx with a page is not retried: it may have
 * gone through.
 */
function redditAnswer(status, text, { post = false } = {}) {
  const t = String(text ?? '');
  let value;
  let json = false;
  try { value = JSON.parse(t); json = true; } catch { /* not JSON */ }
  if (json) return { ok: true, value: post || status === 200 ? value : { status } };
  const security = /blocked by network security/i.test(t);
  if (post && status >= 200 && status < 300 && !security) {
    return { ok: false, blocked: false, message: `Reddit answered HTTP ${status} with a web page instead of JSON, so it's unclear whether this went through; check before posting it again` };
  }
  return { ok: false, blocked: true, message: `Reddit blocked this request (HTTP ${status}${security ? ', "blocked by network security"' : ', a web page instead of JSON'}); waiting for the next run` };
}

// ─── report cards (botchelor #1896, David 2026-11-20: "point the marketing loop at report cards") ──────────────────

/** A date's report card page on the site (pure). */
const reportCardPath = (episodeId) => `/episodes/${encodeURIComponent(episodeId)}/report-card`;

/**
 * The dates a report card post may feature (pure): aired, with a box score, from the site's public feed (newest first),
 * not featured by any post in the last `days` days (so X, Bluesky and Threads each show a different date), at most `max`.
 */
function reportCardCandidates(feed, queue, { now = new Date(), days = 14, max = 8 } = {}) {
  const since = now.getTime() - days * DAY_MS;
  const used = new Set((queue?.items || []).filter((i) => i.reportCard?.episodeId && Date.parse(i.createdAt || i.sentAt || 0) >= since).map((i) => i.reportCard.episodeId));
  return (feed || []).filter((e) => e && e.id && e.revealed && e.box_score && !e.hidden && e.visibility !== 'private' && !used.has(e.id)).slice(0, max).map((e) => e.id);
}

/** The overall grade in a report card's og:title, "Ada × Bo got a B- on their AI blind date (just friends)" (pure), or null. */
function reportCardGrade(title) {
  const m = /\bgot an? ([A-DF][+-]?) on their\b/.exec(String(title || ''));
  return m ? m[1] : null;
}

/** How much a grade makes people look (pure): the ends of the scale beat the middle; an F most of all. */
const GRADE_PULL = { F: 6, D: 5, 'A+': 5, A: 4, 'C': 3, 'A-': 2, 'C+': 2, 'B+': 1, B: 0, 'B-': 0 };

/**
 * Which report card to post (pure): from [{id, title, description, quotes}] in feed order, the most striking grade (an F
 * or an A+ before a B-), newest first among equals; never one whose words would fail the post's checks (BANNED: a
 * character the loop mustn't name). Null when none fits.
 */
function pickReportCard(cards) {
  const ok = (cards || []).filter((c) => c && reportCardGrade(c.title) && !BANNED.some((re) => re.test(`${c.title}\n${c.description || ''}\n${(c.quotes || []).join('\n')}`)));
  if (!ok.length) return null;
  return ok.map((c, i) => ({ c, i, pull: GRADE_PULL[reportCardGrade(c.title)] ?? 0 })).sort((x, y) => y.pull - x.pull || x.i - y.i)[0].c;
}

/** The lines a report card page quotes, its characters' verdicts and the quote of the night, as plain text (pure). */
function reportCardQuotes(html) {
  const out = [];
  for (const m of String(html || '').matchAll(/<q>([\s\S]*?)<\/q>/g)) {
    const t = m[1].replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    if (t) out.push(t);
  }
  return out;
}

/**
 * A sub rule that forbids how the loop posts: automated posting, or AI-written posts and recommendations (pure).
 * `rules` are the lines reddit.rules() gives ("3. Title: text"). Returns the first such line, or null.
 * 2026-11-23: r/ChatbotRefugees ("bots, scripts, or automated programs to post"), r/aichapp ("Accounts must be operated
 * by a human"), r/JanitorAI_Refuges ("No Automated Content") and r/CharacterAIrunaways (recommendations "generate[d]
 * via AI" are spam) had added such rules while the loop kept posting there. In these subs "bot" also means a chatbot
 * character ("Bot Promotion" flair), so a bare "bot" never counts: it takes automation with posting, or AI writing.
 */
const AUTOMATION_BANS = [
  /\bautomated\s+(programs?|scripts?|content|posts?|posting|comments?|accounts?|tools?)\b/i,
  /\b(bots|scripts)\b[^.]{0,60}\bto\s+(post|comment|reply)/i,
  /\boperated\s+by\s+(a\s+)?human/i,
  /\bgenerat\w*\s+(them\s+|it\s+|posts?\s+|comments?\s+|content\s+)?(via|by|with|using)\s+(an?\s+)?(AI|LLMs?|ChatGPT)\b/i,
  /\b(no|not allowed|prohibited|banned|removed)\b[^.]{0,30}\b(AI|LLM)[- ](generated|written)\s+(posts?|comments?|text|content|recommendations?|replies)\b/i,
  /\b(AI|LLM)[- ](generated|written)\s+(posts?|comments?|text|content|recommendations?|replies)\b[^.]{0,40}\b(not allowed|prohibited|banned|removed|will be removed|spam)\b/i,
  /\b(must|should)\s+be\s+(written\s+by\s+(a\s+)?humans?|human[- ]written)\b/i,
  /\bkeep\s+(this|the)\s+(subreddit|sub|community)\s+(mostly\s+)?human\b/i,
];
function automationRule(rules) {
  for (const line of rules || []) {
    const text = String(line || '');
    if (AUTOMATION_BANS.some((re) => re.test(text))) return text;
  }
  return null;
}

/**
 * The reminder for a hand channel (status "hand": the sub's rules forbid automated or AI-written posts, so David posts
 * there himself, in his own words). No draft: where, when, the rule, when he last posted, and how to log it (pure).
 */
/**
 * Reddit's new-post page for a sub (pure), with the draft's title and text filled in when there is one, so David taps,
 * checks it, picks the flair and posts. A draft too long for a link goes without the text (it comes as its own message).
 */
function redditSubmitLink(sub, item = {}) {
  const base = `https://www.reddit.com/r/${sub}/submit`;
  if (!item.title && !item.body) return base;
  const q = new URLSearchParams({ type: 'TEXT', ...(item.title ? { title: item.title } : {}) });
  if (item.body && encodeURIComponent(item.body).length < 1800) q.set('text', item.body);
  return `${base}?${q.toString()}`;
}

function handMessage(item, channel, { lastPostedAt = null, now = new Date() } = {}) {
  const sub = channel?.sub || item.sub;
  const lines = [`✍️ Botchelor #${item.id} · your turn on r/${sub} (by hand, in your own words)`];
  if (channel?.handWhy) lines.push(`Why by hand: ${channel.handWhy}`);
  if (channel?.window) lines.push(`Window: ${channel.window.fromUtc} to ${channel.window.toUtc} UTC${inWindow(channel.window, now) ? ' (open now)' : ''}`);
  if (channel?.flair) lines.push(`Flair: ${channel.flair}`);
  if (item.thread?.permalink || item.thread?.title) lines.push(`Comment in: ${item.thread.title || 'the thread'}${item.thread.permalink ? ` ${item.thread.permalink}` : ''}`);
  else lines.push(`Post here: ${redditSubmitLink(sub, item)}`);
  lines.push(lastPostedAt ? `Last post there: ${String(lastPostedAt).slice(0, 10)}` : 'No post there yet.');
  if (channel?.handTip) lines.push(`Tip: ${channel.handTip}`);
  lines.push('Facts to use: ideas/botchelor/REDDIT-HAND.md and MARKETING-FACTS.md. Say you made it; no After Dark.');
  lines.push(`Once it's up: mk done ${item.id} <link> · or mk skip ${item.id}`);
  return lines.join('\n');
}

/**
 * Fresh threads in a hand channel's sub where someone asks for an app or how to keep their characters (pure): the
 * place a disclosed reply by David is allowed and useful (r/CharacterAIrunaways rule 5: "directly responding to a post
 * asking for recommendations"). Same freshness filters as pickHelpPosts, newest first, at most `max`.
 */
const ASK_RE = /\b(alternatives?|recommend\w*|suggest\w*|looking for|where (do|should|can|will) (we|i|you|everyone) go|replacements?|similar (apps?|sites?)|shut(ting)?[- ]?down|wound down|bankrupt\w*|chapter 11|back ?up|export\w*|save my (chats?|bots?|characters?)|switch(ing)? (to|from)|moving (to|from)|other (apps?|sites?)|good (apps?|sites?))\b/i;
const NO_PITCH_RE = /\b(no (self[- ]?promo\w*|ads|advertis\w*|promo\w*)|not (looking for|interested in|trying) (new|random|your)|people advertising|stop (advertising|promoting|shilling)|(don'?t|do not) (pitch|advertise|promote|shill|recommend your)|(new|random) (sites?|apps?) made by)/i;
// "AI chatbot recs", "best AI companion app?", "fun chat sites", "any good dating sims", "apps like Nomi" (2026-12-12).
const ASK_APP_RE = /\b(recs?|dating sims?|(apps?|sites?) like|(best|fun|good|favou?rite|top)\b[^.?!]{0,30}\b(apps?|sites?|chat ?bots?|companions?|platforms?|girlfriends?|boyfriends?))\b/i;
function pickAskThreads(things, { now = Date.now(), me = '', skip = new Set(), max = 3, maxAgeHours = 12, maxComments = 40 } = {}) {
  return pickHelpPosts(things, { now, me, skip, max: 50, maxAgeHours, maxComments })
    .filter((t) => (ASK_RE.test(t.title || '') || ASK_APP_RE.test(t.title || '')) && !NO_PITCH_RE.test(t.title || ''))
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    .slice(0, max);
}
/** True when a thread's own text asks not to be pitched apps (pure). */
const refusesPitch = (text) => NO_PITCH_RE.test(String(text || ''));

/** David's alert for those threads (pure): links, age, comment count, the sub's rule and the tip. */
function asksMessage(channel, threads, now = Date.now()) {
  const lines = [`👀 Botchelor: ${threads.length === 1 ? 'a new thread' : `${threads.length} new threads`} in r/${channel.sub} where someone asks for an app or how to keep their characters. Reply by hand if it fits, saying you made it.`];
  for (const t of threads) {
    const h = Math.max(1, Math.round((now - (t.ts || now)) / 3_600_000));
    lines.push(`• "${String(t.title || '').slice(0, 140)}" (${h} h ago, ${t.comments ?? 0} comments) https://www.reddit.com${t.permalink}`);
  }
  if (channel.handWhy) lines.push(`Rule: ${channel.handWhy}`);
  if (channel.handTip) lines.push(`Tip: ${channel.handTip}`);
  if (channel.askTip) lines.push(channel.askTip);
  lines.push('Nothing waits on this: reply if one fits, or ignore it.');
  return lines.join('\n');
}

/**
 * A sub rule that bans AI-written text itself (pure), not just bots posting: there the weekly ask watch sends the
 * link without a draft, and David writes the reply himself.
 */
function aiTextRule(rules) {
  return (rules || []).map(String).find((line) => AUTOMATION_BANS.slice(3).some((re) => re.test(line))) || null;
}

/**
 * The weekly ask watch's note to David for one thread (pure): where, how old, and the reply to change and post
 * himself (the reply also comes alone, as its own message, for a one-tap copy). Never posted by the loop.
 */
function askMessage(sub, thread, { draft = '', why = '', noDraft = '', now = Date.now() } = {}) {
  const age = Math.max(1, Math.round((now - (thread.ts || now)) / 3_600_000));
  const lines = [`🙋 Botchelor: someone in r/${sub} asks for an app (${age < 48 ? `${age} h` : `${Math.round(age / 24)} days`} ago, ${thread.comments ?? 0} comments):`,
    `"${String(thread.title || '').slice(0, 160)}"`, `https://www.reddit.com${thread.permalink}`];
  if (draft) lines.push('———', 'A reply to change as you like and post yourself (it comes again alone, to copy):', '', draft, '———');
  else lines.push(noDraft ? `No draft: ${noDraft}. Reply in your own words if it fits.` : 'Reply in your own words if it fits.');
  if (why) lines.push(`Why this one: ${why}`);
  lines.push('Read the post and the sub\'s rules first; say you made it. Ignore it if it doesn\'t fit.');
  return lines.join('\n');
}

/** The items of an RSS feed as [{title, link, date}] (pure; enough for Ghost and WordPress feeds). */
function rssItems(xml) {
  const un = (t) => String(t || '').replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&#x2019;|&#8217;/g, '’').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  const out = [];
  for (const m of String(xml || '').matchAll(/<item\b[\s\S]*?<\/item>/g)) {
    const get = (tag) => un((new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`).exec(m[0]) || [])[1]);
    const link = get('link') || get('guid');
    if (link) out.push({ title: get('title'), link, date: get('pubDate') });
  }
  return out;
}

/**
 * A watched feed posted something (queue.newsHold, set by the loop): until MARKETING-FACTS.md is edited after that
 * moment, drafts say nothing about the watched topic (pure). Null when there's no hold or the facts are newer.
 */
function newsHoldLine(hold, factsChangedAt) {
  if (!hold?.since) return null;
  if (factsChangedAt && factsChangedAt > Date.parse(hold.since)) return null;
  return `News changed: ${hold.name} posted "${hold.title}" (${hold.link}) on ${String(hold.since).slice(0, 10)}, after the facts file was last checked. ` +
    `Until the facts file is updated, say NOTHING about ${hold.topic || hold.name}'s situation, sale, shutdown or future, and don't link pages about it. Write about the product instead.`;
}

/**
 * A hand channel's ready draft, appended to its reminder (pure): David reads it, changes what he likes and posts it
 * himself from his own account. Only for subs whose rules ban automated posting, not AI-assisted writing
 * (`handDraft: true` in marketing.json); where a rule bans AI-written text, the reminder carries no draft.
 */
function handDraftBlock(item, { error = null } = {}) {
  if (error) return `(No draft this time: ${String(error).slice(0, 200)}. Write a few lines yourself.)`;
  if (!item?.body) return '';
  const lines = [`———`, `A draft to change as you like and post yourself${item.flair ? ` (flair: ${item.flair})` : ''}:`];
  if (item.title) lines.push(`Title: ${item.title}`);
  lines.push('', item.body, '———', `Redraft: mk edit ${item.id} <what to change>`);
  return lines.join('\n');
}

/**
 * The hand channel for a sub, if David posts there himself (pure, case-insensitive): replies to comments in that sub
 * go to him too, never out through the loop.
 */
function handChannelFor(cfg, sub) {
  const s = String(sub || '').toLowerCase();
  return s ? (cfg.channels || []).find((c) => c.status === 'hand' && String(c.sub || '').toLowerCase() === s) || null : null;
}

/** David's note for a comment he answers by hand (pure): who said what, where, why by hand, and a draft if allowed. */
function handReplyMessage(n, { why = '', draft = '' } = {}) {
  const lines = [`💬 u/${n.author} replied in r/${n.sub}: "${String(n.body || '').slice(0, 600)}"`, `https://www.reddit.com${n.context || ''}`,
    `This one is yours to answer by hand${why ? ` (${why})` : ''}; the loop won't reply there.`];
  if (draft) lines.push('———', 'A draft to change as you like and post yourself:', '', draft, '———');
  return lines.join('\n');
}

module.exports = { shortKitPost,
  OPEN, HELP, plainLink, dashboardMarks, localDay, localHour, localWeekday, weekMinute, inWindow, mayPostNow, logChannel, logMatches, history, dueChannels,
  AUTO_KINDS, autoPostable, followers, postsTikTok, kitPost, draftOrder, utmLink, draftHash, parseReply, extractDraft, checkDraft, draftMessage, weekOf, reportMessage, addItem, emptyQueue, inboxNews, pickHelpPosts, stepRecovered, postRetryLater,
  redditBlocked, tiktokStoppedShort, TIKTOK_RETRIES, pageTimedOut, PAGE_RETRIES, dropLineEndHashtags, redditAnswer, reportCardPath, reportCardCandidates, reportCardGrade, pickReportCard, reportCardQuotes, automationRule, handMessage, redditSubmitLink, pickAskThreads, refusesPitch, asksMessage, aiTextRule, askMessage, rssItems, newsHoldLine, handDraftBlock, handChannelFor, handReplyMessage,
};
