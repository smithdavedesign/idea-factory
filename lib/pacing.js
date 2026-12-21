// pacing.js — spread the Claude subscription's weekly allowance across the week, instead of spending it in the
// first days and stalling until the reset. On 2026-12-20 the weekly limit was used up four days before it reset
// (Dec 24): every automatic build was held, and so was everything else on the subscription (cc-bridge's forwarder,
// David's own sessions). The usage hold (lib/usage-limit.js) stops work once the limit is hit; this keeps the
// pipeline from getting there.
//
// How: the pipeline counts the Claude runs it starts by itself (builds, weekly plans). The weekly pace is
// policy.pacing.weeklyStarts when David sets one. Otherwise it is learned: when a run stops at the *weekly* limit,
// the starts of the 7 days before it are what the week could not carry, and the pace becomes `headroom` of that.
// Nothing is paced until one of the two is known. Then at most a seventh of the pace starts per day (never fewer
// than minPerDay), and never more than the pace in any 7 days. "Start build now" requests are never paced.
//
// It only paces the pipeline: David's own sessions share the same allowance and aren't counted here.

const DAY = 86_400_000;
const DEFAULTS = { enabled: true, weeklyStarts: null, headroom: 0.85, minPerDay: 2, minDaysCounted: 5 };
const KEEP_DAYS = 14;
const KEEP_LIMITS = 4;
const SAME_HIT_DAYS = 3; // further limit messages within this long are the same week's hit

const cfgOf = (cfg) => ({ ...DEFAULTS, ...(cfg || {}) });
const ms = (v) => new Date(v).getTime();

/** True when a usage-limit message is about the weekly allowance, not the 5-hour window (pure). */
function isWeekly(reason) {
  return /week/i.test(String(reason || ''));
}

/** How many counted starts fall in [from, to) (pure). */
function startsIn(state, from, to) {
  return (state?.starts || []).filter((s) => ms(s) >= ms(from) && ms(s) < ms(to)).length;
}

/** The state after one more automatic Claude start at `now` (pure). `since` is when counting began. */
function recordStart(state, now = new Date()) {
  const t = ms(now);
  const starts = [...(state?.starts || []).filter((s) => t - ms(s) < KEEP_DAYS * DAY), new Date(t).toISOString()];
  return { since: state?.since || new Date(t).toISOString(), starts, limits: state?.limits || [] };
}

/**
 * The state after `results` (pure): a result that stopped at the weekly limit records how many starts the 7 days
 * before it held, and for how many days starts had been counted by then. One record per hit: the daily retries
 * during a held week add nothing.
 */
function recordLimit(state, results = [], now = new Date()) {
  const hit = results.find((r) => r && r.usageLimited && isWeekly(r.reason));
  if (!hit) return state || null;
  const limits = state?.limits || [];
  const last = limits[limits.length - 1];
  if (last && ms(now) - ms(last.at) < SAME_HIT_DAYS * DAY) return state;
  const since = state?.since || new Date(ms(now)).toISOString();
  const entry = {
    at: new Date(ms(now)).toISOString(),
    used: startsIn(state, new Date(ms(now) - 7 * DAY), new Date(ms(now) + 1)),
    daysCounted: Math.floor((ms(now) - ms(since)) / DAY),
  };
  return { since, starts: state?.starts || [], limits: [...limits, entry].slice(-KEEP_LIMITS) };
}

/**
 * The weekly pace in automatic starts (pure), or null when none is known yet: policy's number, else `headroom`
 * of what the last weekly hit showed was too many (only a hit after minDaysCounted days of counting teaches).
 */
function budget(cfg, state) {
  const c = cfgOf(cfg);
  if (Number.isFinite(c.weeklyStarts) && c.weeklyStarts > 0) return Math.floor(c.weeklyStarts);
  const learned = [...(state?.limits || [])].reverse().find((l) => l.daysCounted >= c.minDaysCounted && l.used > 0);
  if (!learned) return null;
  return Math.max(c.minPerDay * 7, Math.floor(learned.used * c.headroom));
}

/** Whether the pipeline may start one more Claude run by itself now (pure). → {ok, reason, budget, perDay, week, day}. */
function mayStart(cfg, state, now = new Date()) {
  const c = cfgOf(cfg);
  const b = c.enabled === false ? null : budget(c, state);
  if (b === null) return { ok: true, reason: null, budget: null };
  const perDay = Math.max(c.minPerDay, Math.ceil(b / 7));
  const end = new Date(ms(now) + 1);
  const week = startsIn(state, new Date(ms(now) - 7 * DAY), end);
  const day = startsIn(state, new Date(ms(now) - DAY), end);
  const base = { budget: b, perDay, week, day };
  if (week >= b) return { ...base, ok: false, reason: `paced: ${week} automatic Claude runs in the last 7 days, and the weekly pace is ${b} (policy.pacing)` };
  if (day >= perDay) return { ...base, ok: false, reason: `paced: ${day} automatic Claude runs in the last 24 hours, and the pace is ${perDay} a day so the week's allowance lasts (policy.pacing)` };
  return { ...base, ok: true, reason: null };
}

module.exports = { DEFAULTS, isWeekly, startsIn, recordStart, recordLimit, budget, mayStart };
