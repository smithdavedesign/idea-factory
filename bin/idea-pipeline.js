#!/usr/bin/env node
// idea-pipeline.js — runs the idea lifecycle (lib/pipeline.js) end to end. launchd: every 15 minutes.
//
//   node bin/idea-pipeline.js tick            # cheap steps every time; the daily steps once a day after 09:30
//   node bin/idea-pipeline.js tick --daily    # force the daily steps now
//
// Every tick (no model calls):
//   0. Decisions from RepoHQ's Ideas page (Build, Demand test, Pass) → state: David's call wins over any
//      verdict (applyDecision). New ideas typed there → the research queue (seeds.jsonl, like "idea: …"
//      on Slack/WhatsApp) (lib/repohq.js).
//  0c. Ideas David sent are researched and reviewed now (Claude Pro, policy.research.seeded), and the
//      verdict goes back where he sent it (lib/seeds.js). The one model call outside the daily steps.
//   2. Demand signals from RepoHQ (idea_signals) → state; each built product's funnel (visits,
//      activations, Buy clicks, sources) → state.funnel (lib/growth.js).
//   3. Validation decisions (policy.json): build / pass / extend.
//   4. Promote: ideas at stage "build" get their private repo (stage repo).
//   5. Revenue: MRR and lifecycle of idea repos from RepoHQ; RepoHQ marks new idea repos "building".
//   6. Commit the record.
//   7. The record → RepoHQ (ideas, idea_pipeline) for the Ideas page, which is the board (no Notion
//      since 2026-10-12).
// An idea David approves is built on the tick that creates its repo, not at the next daily run.
//  4a. Milestone PRs merged or closed since the last tick (every tick, so "Build M2 now" appears right away).
//  5b. The launch checklist for every idea with a repo (lib/revenue.js): RepoHQ's repo row (homepage,
//      Stripe product, MRR), a live-URL probe, legal pages in the repo, launch posts, signups. And the
//      road-to-revenue plan (bin/idea-revenue.js) once M1 is merged, at most policy.revenue.maxPerDay.
//      Build queues are ordered by revenueScore: the idea closest to its first dollar goes first.
//      policy.build.mode "mvp": approving a build builds the whole roadmap in one run (buildOne({mvp})).
//  Go-live (lib/golive.js): once an MVP is complete, a go-live build makes it launch-ready (SEO basics,
//      privacy and terms, payment link, visit beacon, Vercel project); after it merges, the production
//      URL becomes the repo's homepage and the live site is audited every 6 hours (checklist step
//      "launchReady"). Also "Get it launch-ready" on the Ideas page (idea_build_requests "GOLIVE").
//  4c. "Start build now" on the Ideas page (idea_build_requests) builds the next milestone, oldest
//      request first, each as soon as a build slot is free. The result goes back to the request row and
//      to Slack.
//  Builds run in their own processes (bin/idea-build-job.js, lib/build-slots.js): up to
//      policy.build.concurrency.max at once, each only while Docker and the Mac have the memory for it,
//      with no daily or weekly cap (David's call on 2026-10-13). Builds the pipeline starts by itself
//      (go-lives, first builds, the rest of a started MVP) leave a slot for requests and aren't retried
//      within retryAfterHours of a failure. The tick never writes the record of an idea that's building.
//  4a0. Autonomy (lib/autonomy.js, policy.autonomy): the pipeline merges its own PRs once tests and checks
//      are green, closes failed growth PRs (retried the next day), leaves the rest for David; a merge that
//      breaks the live site's launch checks is reverted (5b).
//  5d. The growth loop (lib/growth.js, policy.growth): each focus product's growth record every tick; once a
//      day per product, the funnel's bottleneck starts one mission: a growth build (draft PR) or a launch
//      kit (bin/idea-growth.js, posts David publishes). A merged growth PR starts its experiment (4a).
//      When its window ends, the experiment is judged: LEARNINGS.md, a PLAYBOOK.md proposal, or a revert.
//      The feature loop (lib/plan.js, bin/idea-plan.js): once a week at night, each focus product gets a plan of
//      2–3 features (PLAN.md); one is built a night as a "feature" mission on Opus, checked against its acceptance
//      criteria, smoke-tested on its preview before it merges itself, and judged like any experiment.
//  Schedule (lib/schedule.js, policy.schedule): what the pipeline starts by itself (builds, plans, kits) starts
//      mostly at night (22:00–07:00), some in the day window (12:00–17:00), nothing in quiet hours.
//      "Start build now" requests start whenever a slot is free.
// Daily (Claude Pro subscription, capped by policy):
//   a. Review new ideas with the gstack frameworks (bin/idea-review.js) → Validate or Pass.
//   b. Landing page for each new Validate idea (pages/<slug>/), deployed to the free pages host (policy.pagesHost).
// (Builds aren't daily steps any more: they start on any tick with a free slot.)
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const P = require('../lib/pipeline');
const pub = require('./idea-publish');
const { emit } = require('../lib/events');
const R = require('../lib/repohq');
const S = require('../lib/seeds');
const REV = require('../lib/revenue');
const LF = require('../lib/launch-facts');
const GL = require('../lib/golive');
const A = require('../lib/autonomy');
const PG = require('../lib/plan-gate');
const { commitAuthor } = require('../lib/author');
const G = require('../lib/growth');
const BS = require('../lib/build-slots');
const SCH = require('../lib/schedule');
const PL = require('../lib/plan');
const UL = require('../lib/usage-limit');
const PC = require('../lib/pacing');

const ROOT = path.resolve(__dirname, '..');
// The record and the pipeline's own files. IDEA_PIPELINE_DATA points them elsewhere (the tick tests).
const DATA = process.env.IDEA_PIPELINE_DATA || ROOT;
const IDEAS = path.join(DATA, 'ideas');
const PAGES = path.join(DATA, 'pages');
const LOCK = path.join(DATA, '.pipeline.lock');
const STATE_FILE = path.join(DATA, '.pipeline-state.json');
const LOG = path.join(DATA, 'pipeline.log');
// Running builds' slots, their job files and logs, and finished builds' results (lib/build-slots.js).
const SLOTS = path.join(DATA, '.builds');
const policy = JSON.parse(fs.readFileSync(path.join(ROOT, 'policy.json'), 'utf8'));
const OWNER = process.env.IDEA_GH_OWNER || 'smithdavedesign';

/**
 * What a decision from RepoHQ's Ideas page does to an idea (pure): {state, what}, or {error} when the
 * idea moved on since RepoHQ checked it (RepoHQ's checkDecision is the same rules).
 *   build: an idea, demand test or passed idea goes to "build" (its repo is created on this tick); an
 *     approved idea whose repo exists has its M1 build approved.
 *   validate: a reviewed idea or passed idea goes to a demand test. Its landing page needs the review's
 *     copy, so an unreviewed idea can't; one that ran a test before gets a fresh window.
 *   pass: anything not passed yet is passed.
 * A decision matching where the idea already is (agreeing with the review's pass) is recorded, so the
 * Ideas page and the morning report stop asking.
 */
function applyDecision(state, d, { reviewed = true, now = new Date() } = {}) {
  const ownerDecision = { decision: d.decision, at: now.toISOString(), source: 'repohq', ...(d.note ? { note: d.note } : {}) };
  const stage = state.stage || 'idea';
  if (d.decision === 'pass') {
    return stage === 'pass'
      ? { state: { ...state, ownerDecision }, what: 'owner confirmed Pass (RepoHQ Ideas page)' }
      : { state: { ...state, stage: 'pass', passReason: 'owner', ownerDecision }, what: 'owner set Pass (RepoHQ Ideas page)' };
  }
  if (d.decision === 'build') {
    if (['idea', 'validate', 'pass'].includes(stage)) return { state: { ...state, stage: 'build', ownerApproved: true, ownerDecision }, what: 'owner set Build (RepoHQ Ideas page)' };
    if (stage === 'build') return { state: { ...state, ownerApproved: true, ownerDecision }, what: 'owner confirmed Build (RepoHQ Ideas page)' };
    if (stage === 'repo' && !state.ownerApproved) return { state: { ...state, ownerApproved: true, ownerDecision }, what: 'owner approved the M1 build (RepoHQ Ideas page)' };
    return { error: stage === 'live' ? 'already live' : 'already approved and past the build decision' };
  }
  if (d.decision === 'validate') {
    if (stage === 'validate') return { state: { ...state, ownerDecision }, what: 'owner confirmed the demand test (RepoHQ Ideas page)' };
    if (!['idea', 'pass'].includes(stage)) return { error: 'only an idea that is not yet being built can go to a demand test' };
    if (!reviewed) return { error: "a demand test needs the review's landing-page copy; the review runs daily at 09:30" };
    return {
      state: { ...state, stage: 'validate', ownerDecision, ...(state.page ? { validation: P.startValidation(now, policy) } : {}) },
      what: 'owner set Validate (RepoHQ Ideas page)',
    };
  }
  return { error: `unknown decision "${d.decision}"` };
}

/**
 * An idea gets an M1 build when its repo exists, it hasn't been built, and either the review didn't
 * say pass or David approved it himself (Build on the Ideas page). Ideas made repos by the old
 * pipeline, before reviews existed, wait for one of those.
 */
function buildable(s) {
  if (s.stage !== 'repo' || (s.build && !['failed', 'paused'].includes(s.build.status))) return false;
  if (s.build?.status === 'failed' && s.build.retried) return false;
  return s.ownerApproved === true || s.validation?.decision === 'build' || (!!s.review && s.review.verdict !== 'pass');
}

/** Daily steps run once per local day, after 09:30 (the research run is at 09:00). */
function dailyDue(lastDaily, now) {
  const today = now.toLocaleDateString('en-CA'); // YYYY-MM-DD, local
  const afterStart = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() >= 30);
  return afterStart && lastDaily !== today;
}

const log = (entry) => fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
// Every idea in the record. Inside a tick, ideaDirs() leaves out the ideas that are building.
const allIdeaDirs = () => (fs.existsSync(IDEAS) ? fs.readdirSync(IDEAS).filter((s) => fs.existsSync(path.join(IDEAS, s, 'idea.json'))) : []);

function lock() {
  if (fs.existsSync(LOCK)) {
    const pid = Number(fs.readFileSync(LOCK, 'utf8'));
    try { process.kill(pid, 0); return false; } catch { /* stale */ }
  }
  fs.writeFileSync(LOCK, String(process.pid));
  return true;
}

// The credential broker (ai-stack bin/provision): Cloudflare deploys with the token from the keychain.
const PROVISION = process.env.PROVISION_BIN || path.join(require('os').homedir(), 'ai-stack', 'bin', 'provision');

/**
 * Publish pages/. policy.pagesHost "cloudflare" (since 2026-10-31, when Vercel's soft block took the old
 * pages project down with a 402): the idea-factory Worker (wrangler.jsonc, worker/ideas.mjs) serves pages/
 * and the signal endpoint, deployed from this checkout by the broker. Otherwise the Vercel pages project.
 */
function deployPages() {
  if (policy.pagesHost === 'cloudflare') {
    const out = execFileSync(PROVISION, ['cloudflare', 'deploy', 'idea-factory', DATA], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900_000 });
    return /deployed/.test(out);
  }
  const out = execFileSync('vercel', ['deploy', '--prod', '--yes', '--scope', policy.vercelScope], { cwd: PAGES, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300_000 });
  return /Aliased|ready/.test(out);
}

/**
 * RepoHQ's preview smoke test of a PR (its factory/bin/smoke.ts, from the deployed factory checkout): the preview
 * in a real browser next to production, and a comment on the PR. → {verdict: pass | fail | skipped, reasons, error?}.
 * When it can't run at all, the PR isn't held forever: it's "skipped" with why, and the system log says so.
 */
function runSmoke(prUrl) {
  const app = process.env.REPOHQ_FACTORY_APP || path.join(require('os').homedir(), '.repohq-factory', 'app');
  const tsx = path.join(app, 'node_modules', '.bin', 'tsx');
  if (!fs.existsSync(tsx)) return { verdict: 'skipped', reasons: ['the RepoHQ factory checkout is not installed'], error: `no ${tsx}` };
  try {
    const out = execFileSync(tsx, ['factory/bin/smoke.ts', prUrl, '--comment'], { cwd: app, encoding: 'utf8', timeout: 8 * 60_000, stdio: ['ignore', 'pipe', 'pipe'] });
    const r = JSON.parse(out.slice(out.indexOf('{')));
    return { verdict: ['pass', 'fail', 'skipped'].includes(r.verdict) ? r.verdict : 'skipped', reasons: (r.reasons || []).map(String).slice(0, 5), ...(r.previewUrl ? { previewUrl: r.previewUrl } : {}) };
  } catch (e) {
    const why = String(e.stderr || e.message || e).trim().split('\n').pop().slice(0, 200);
    return { verdict: 'skipped', reasons: [`the smoke test couldn't run: ${why}`], error: why };
  }
}

/**
 * The ideas whose marketing records changed on disk (pure), from `git status --porcelain`. The marketing loop writes
 * them and never commits. They used to wait for an idea's state to change too: on 2026-12-30 RepoHQ's database was
 * over its quota, no state changed, and a day of the loop's work never reached the repo.
 */
function marketingSlugs(porcelain) {
  return [...new Set([...String(porcelain || '').matchAll(/ideas\/([^/\s"]+)\/(?:marketing[\w-]*|launch-log)\.json"?$/gm)].map((m) => m[1]))];
}

function commitRecord(message) {
  try {
    // PLAYBOOK.md: the growth loop proposes rules there from kept experiments.
    pub.git(['add', '--', 'ideas', 'pages', ...(fs.existsSync(path.join(DATA, 'PLAYBOOK.md')) ? ['PLAYBOOK.md'] : [])]);
    pub.git(['commit', '-q', '-m', message]);
  } catch { return null; } // nothing to commit
  try { pub.git(['pull', '-q', '--rebase', '--autostash']); } catch {}
  pub.git(['push', '-q']);
  return pub.git(['rev-parse', '--short', 'HEAD']);
}

/** `forceGrowth`: the growth step (5d) ignores policy.growth.notBefore; its caps still hold (`--growth`). */
async function tick({ forceDaily = false, forceGrowth = false } = {}) {
  const now = new Date();
  const out = { at: now.toISOString(), changes: [], errors: [] };
  const note = (slug, what) => out.changes.push(`${slug}: ${what}`);
  const fail = (step, e) => out.errors.push(`${step}: ${String(e && (e.stderr || e.message) || e).slice(0, 300)}`);
  const changed = new Set();
  // An idea that's building belongs to its build job until the job finishes: the tick never writes its
  // record meanwhile, or the build's own result could be overwritten with what the tick read before it.
  const save = (slug, state, what) => {
    if (busy.has(slug)) { note(slug, `left alone while it builds: ${what}`); return; }
    P.writeState(path.join(IDEAS, slug), state, now); changed.add(slug); note(slug, what);
  };
  /**
   * Undo a PR an agent merged (lib/autonomy.js revertSteps, policy.autonomy.revert): a revert commit on a
   * branch, a PR that says why, merged. {ok, url} or {ok: false}. A revert because the live site broke
   * (`breakage`) is logged as a failure, so Slack hears of it, and as recovered once the site passes its
   * launch checks again (5b); one the judge decided on is news for the morning email only.
   */
  const revertMerged = (slug, prUrl, reason, { breakage = false } = {}) => {
    const full = P.readState(path.join(IDEAS, slug)).repo.replace('https://github.com/', '');
    const work = path.join(DATA, 'work', `revert-${slug}`);
    const gh = (args) => String(execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120_000 }));
    try {
      const pr = JSON.parse(gh(['pr', 'view', prUrl, '--json', 'number,title,mergeCommit']));
      const sha = pr.mergeCommit?.oid;
      if (!sha) throw new Error(`${prUrl} has no merge commit`);
      const parents = Number(gh(['api', `repos/${full}/commits/${sha}`, '--jq', '.parents | length']).trim()) || 1;
      fs.rmSync(work, { recursive: true, force: true });
      let url = null;
      for (const [cmd, args, cwd] of A.revertSteps({ repoFull: full, prUrl, number: pr.number, title: pr.title, sha, parents, reason, work, author: commitAuthor({ exec: execFileSync }) })) {
        const out = String(execFileSync(cmd, args, { cwd: cwd || DATA, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180_000 }));
        if (cmd === 'gh' && args[0] === 'pr' && args[1] === 'create') url = out.trim() || null;
      }
      emit({ component: 'autonomy', event: 'revert', status: breakage ? 'fail' : 'info', subject: { idea: slug, pr: prUrl }, message: `${slug}: reverted ${prUrl}: ${reason}${url ? ` (${url})` : ''}` });
      return { ok: true, url };
    } catch (e) { fail(`revert ${slug} ${prUrl}`, e); return { ok: false }; }
    finally { fs.rmSync(work, { recursive: true, force: true }); }
  };
  let sql = null;
  try { sql = R.connect(); } catch (e) { fail('database', e); }
  const pstate = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : {};
  const writePstate = () => fs.writeFileSync(STATE_FILE, JSON.stringify(pstate));

  // Builds (lib/build-slots.js). The tick tests run jobs in-process (IDEA_BUILD_INLINE), where a slot
  // counts as running while its pid is alive; here it must be an idea-build-job.js process.
  const inline = process.env.IDEA_BUILD_INLINE === '1';
  const cc = BS.settings(policy);
  const slots = BS.readSlots(SLOTS, { running: inline ? BS.isAlive : BS.isJob });
  const busy = new Set(slots.live.map((s) => s.slug));
  const ideaDirs = () => allIdeaDirs().filter((slug) => !busy.has(slug));
  /** Finished builds since the last look: logged, and their records committed by this tick. */
  const takeResults = () => {
    const done = BS.takeResults(SLOTS);
    for (const x of done) {
      changed.add(x.slug);
      if (x.usageLimited) {
        note(x.slug, `${x.milestone} paused at the Claude usage limit, resumes after ${x.resumeAt}`);
        // A paused growth build doesn't use up its product's mission for the day: it goes again after the reset.
        if (x.kind === 'growth' && pstate.growth?.slugs?.includes(x.slug)) {
          pstate.growth = { ...pstate.growth, slugs: pstate.growth.slugs.filter((s) => s !== x.slug), features: Math.max(0, (pstate.growth.features ?? 0) - 1) };
        }
        continue;
      }
      if (x.ok) note(x.slug, `${x.milestone} PR ${x.prUrl} (tests ${x.testsPassing ? 'passing' : 'failing'}, ${x.engine === 'free' ? 'free-pool backup' : `Claude subscription${x.model ? ` ${x.model}` : ''}`}${x.kind === 'request' ? ', started from the Ideas page' : ''})`);
      else fail(`build ${x.slug} ${x.milestone}`, x.reason);
      for (const e of x.errors || []) fail(`build ${x.slug}`, e);
    }
    // The subscription is at its usage limit: hold the builds this pipeline starts itself until it resets.
    const hold = UL.holdAfter(pstate.usageHold, done);
    // A weekly limit also teaches the pace for the weeks after it (lib/pacing.js).
    if (done.some((x) => x.usageLimited)) { pstate.usageHold = hold; pstate.pacing = PC.recordLimit(pstate.pacing, done, new Date()); writePstate(); }
    return done;
  };
  const finished = takeResults();
  // A slot whose process is gone without a result is a build that died (the Mac restarted, the process
  // was killed): recorded as failed, its request answered, so nothing shows "running" forever.
  for (const s of slots.stale) {
    BS.removeSlot(SLOTS, s.slug);
    if (finished.some((x) => x.slug === s.slug)) continue;
    const dir = path.join(IDEAS, s.slug);
    if (!fs.existsSync(path.join(dir, 'state.json'))) continue;
    const st = P.readState(dir);
    if (st.build?.status !== 'running') continue;
    const reason = 'the build process stopped before it finished (the Mac restarted, or it was killed)';
    save(s.slug, { ...st, stage: st.stage === 'live' ? 'live' : (st.milestonesDone || []).length ? 'building' : 'repo', build: { ...st.build, status: 'failed', reason } }, `${s.milestone} build failed: ${reason}`);
    emit({ component: 'build', event: s.milestone, status: 'fail', subject: { idea: s.slug }, message: `${s.slug}: ${reason}` });
    if (sql && s.requestId) await R.finishBuildRequest(sql, s.requestId, 'failed', { result: reason }).catch((e) => fail(`build request ${s.requestId}`, R.explain(e)));
    fail(`build ${s.slug} ${s.milestone}`, reason);
  }
  // A build still running long after any build's time limit is stuck: stopped, and recorded as failed on
  // the next tick, when its slot is stale.
  for (const s of slots.live) {
    if (now - new Date(s.startedAt) < cc.hungAfterHours * 3_600_000) continue;
    try { process.kill(-s.pid, 'SIGTERM'); } catch { try { process.kill(s.pid, 'SIGTERM'); } catch { /* gone */ } }
    fail(`build ${s.slug} ${s.milestone}`, `still running after ${cc.hungAfterHours} hours: stopped`);
  }

  /** Landing pages for Validate ideas without one, within policy.validation.maxValidating. Returns [{slug, url}]. */
  const landingPages = () => {
    const states = ideaDirs().map((slug) => [slug, P.readState(path.join(IDEAS, slug))]);
    let live = states.filter(([, s]) => s.stage === 'validate' && s.page).length;
    const newPages = [];
    for (const [slug, state] of states) {
      if (state.stage !== 'validate' || state.page || live >= policy.validation.maxValidating) continue;
      try {
        const review = JSON.parse(fs.readFileSync(path.join(IDEAS, slug, 'review.json'), 'utf8'));
        fs.mkdirSync(path.join(PAGES, slug), { recursive: true });
        fs.writeFileSync(path.join(PAGES, slug, 'index.html'), P.renderLanding({ slug, landing: review.landing, signalUrl: policy.signalUrl }));
        const url = `${policy.pagesBaseUrl}/${slug}/`;
        fs.writeFileSync(path.join(IDEAS, slug, 'LAUNCH.md'), `# Launch post for ${slug}\n\nPage: ${url}\n\nWhere to post:\n${review.launch.channels.map((c) => `- ${c.name}${c.url ? ` (${c.url})` : ''}${c.why ? `: ${c.why}` : ''}`).join('\n')}\n\nPost:\n\n${review.launch.post.replace(/\{url\}/g, url)}\n`);
        newPages.push({ slug, url });
        live++;
      } catch (e) { fail(`page ${slug}`, e); }
    }
    // Pages already up, after a host or signal-URL move: re-rendered with the current signal URL, and
    // their recorded address follows pagesBaseUrl. Their demand-test window isn't restarted.
    const moved = [];
    for (const [slug, state] of states) {
      if (state.stage !== 'validate' || !state.page) continue;
      try {
        const file = path.join(PAGES, slug, 'index.html');
        const stale = P.pageStale(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', state.page.url, { slug, signalUrl: policy.signalUrl, baseUrl: policy.pagesBaseUrl });
        if (!stale.html && !stale.url) continue;
        if (stale.html) {
          const review = JSON.parse(fs.readFileSync(path.join(IDEAS, slug, 'review.json'), 'utf8'));
          fs.mkdirSync(path.join(PAGES, slug), { recursive: true });
          fs.writeFileSync(file, P.renderLanding({ slug, landing: review.landing, signalUrl: policy.signalUrl }));
        }
        moved.push({ slug, url: `${policy.pagesBaseUrl}/${slug}/`, newUrl: stale.url });
      } catch (e) { fail(`page ${slug}`, e); }
    }
    if (!newPages.length && !moved.length) return [];
    try {
      deployPages();
      for (const { slug, url } of newPages) save(slug, { ...P.readState(path.join(IDEAS, slug)), page: { url, deployedAt: now.toISOString() }, validation: P.startValidation(now, policy) }, `landing page ${url}`);
      for (const { slug, url, newUrl } of moved) {
        const st = P.readState(path.join(IDEAS, slug));
        // A new address means the old one was down (Vercel's 402 from 2026-10-31): the test restarts at the new one.
        const validation = newUrl && st.validation ? P.restartAfterMove(st.validation, now, policy) : st.validation;
        save(slug, { ...st, page: { ...st.page, url, deployedAt: now.toISOString(), ...(newUrl ? { previousUrl: st.page.url } : {}) }, ...(validation ? { validation } : {}) }, newUrl ? `landing page moved to ${url}; its demand test runs ${policy.validation.days} days from now` : `landing page re-rendered for the new signal URL`);
      }
      return newPages;
    } catch (e) { fail('deploy pages', e); return []; }
  };

  // 0. Decisions from RepoHQ's Ideas page apply on this tick: David's call wins over any verdict.
  if (sql) {
    try {
      for (const d of await R.pendingDecisions(sql)) {
        if (busy.has(d.slug)) continue; // applied once its build finishes
        const dir = path.join(IDEAS, d.slug);
        if (!fs.existsSync(path.join(dir, 'idea.json'))) { await R.finishDecision(sql, d.id, 'failed', 'no such idea in the record'); continue; }
        const r = applyDecision(P.readState(dir), d, { reviewed: fs.existsSync(path.join(dir, 'review.json')), now });
        if (r.error) { await R.finishDecision(sql, d.id, 'failed', r.error); continue; }
        if (!(await R.claimDecision(sql, d.id, r.what))) continue; // withdrawn meanwhile
        save(d.slug, r.state, r.what);
      }
    } catch (e) { fail('decisions', R.explain(e)); }
  }

  // 0b. New ideas from the Ideas page → the research queue; researched ones marked with their slug.
  if (sql) {
    try {
      const slugForSeed = (id) => allIdeaDirs().find((slug) => {
        try { return JSON.parse(fs.readFileSync(path.join(IDEAS, slug, 'idea.json'), 'utf8')).seedId === id; } catch { return false; }
      }) || null;
      for (const n of await R.syncSeeds(sql, { seed: (text) => pub.seed(text, { source: 'page' }), seeds: pub.readSeeds(), slugForSeed })) note('seeds', n);
    } catch (e) { fail('seeds', R.explain(e)); }
  }

  // 0c. An idea David sent is researched and reviewed now, oldest first, and the verdict goes back where
  // he sent it. Claude Pro only: a failed run leaves the seed queued for a later tick (no free-model fallback).
  const rules = policy.research?.seeded;
  const queued = pub.readSeeds().filter((s) => s.status === 'queued');
  const due = rules ? S.seededDue({ queued: queued.length, seeded: pstate.seeded, now, rules }) : { due: false };
  if (due.due) {
    const oldest = queued[0];
    const { research } = require('./idea-research');
    const r = await research({ trigger: 'seed' });
    if (r.busy) note('seeds', 'research already running; next tick');
    else {
      const seedNow = pub.readSeeds().find((s) => s.id === oldest.id) || oldest;
      const slug = r.recorded?.[0];
      pstate.seeded = S.countRun(pstate.seeded, now, { failed: !slug && seedNow.status !== 'done' });
      writePstate();
      if (slug) {
        // A recorded idea: review it now, give a Validate its page, and reply.
        const dir = path.join(IDEAS, slug);
        const idea = JSON.parse(fs.readFileSync(path.join(dir, 'idea.json'), 'utf8'));
        const source = (pub.readSeeds().find((s) => s.id === idea.seedId) || seedNow).source;
        changed.add(slug); note(slug, `researched now (seed ${idea.seedId || oldest.id})`);
        const { reviewOne } = require('./idea-review');
        const rv = await reviewOne(slug);
        let pageUrl = null;
        if (rv.ok) {
          note(slug, `reviewed now: ${rv.review.verdict} ${rv.review.score}/10`);
          if (P.readState(dir).stage === 'validate') pageUrl = landingPages().find((p) => p.slug === slug)?.url ?? null;
        } else fail(`review ${slug}`, rv.reason);
        try {
          const to = S.notify(source, S.seedMessage({ idea, slug, review: rv.ok ? rv.review : null, reviewError: rv.reason, pageUrl }));
          note(slug, `verdict sent to ${to.channel}`);
        } catch (e) { fail(`notify ${slug}`, e); }
      } else if (seedNow.status === 'done' && seedNow.slug) {
        // Research found it's already recorded (idea-publish marks the seed with that idea's slug).
        try { S.notify(seedNow.source, `💡 That idea is already recorded: ${S.IDEAS_PAGE}/${seedNow.slug}`); } catch (e) { fail('notify seed', e); }
        note('seeds', `${oldest.id} already recorded as ${seedNow.slug}`);
      } else {
        // research.js logged and alerted the failure; the seed waits policy.research.seeded.retryMinutes.
        note('seeds', `${oldest.id} not researched yet: ${String(r.reason).slice(0, 160)}`);
      }
    }
  }

  // 2–3. Demand signals and validation decisions, and each built product's funnel (lib/growth.js).
  let signals = new Map();
  // Bursts of referrer-less visitors who do nothing are left out of every count (lib/repohq.js cleanSignals),
  // except in the hours after a logged launch post.
  const burst = {
    min: policy.growth?.burstMinVisitors ?? 8,
    exempt: G.burstExempt(Object.fromEntries(ideaDirs().map((slug) => {
      try { return [slug, JSON.parse(fs.readFileSync(path.join(IDEAS, slug, 'launch-log.json'), 'utf8')).posts]; } catch { return [slug, []]; }
    })), policy.growth?.burstExemptHours ?? 48),
  };
  if (sql) {
    try {
      const funnels = await R.funnelBySlug(sql, burst);
      signals = new Map([...funnels].map(([slug, row]) => [slug, G.signalsOf(row)]));
      for (const slug of ideaDirs()) {
        const dir = path.join(IDEAS, slug);
        const state = P.readState(dir);
        if (G.tracksFunnel(state, funnels.get(slug))) {
          const funnel = G.funnelOf(funnels.get(slug), state);
          if (!G.sameFunnel(state.funnel, funnel)) save(slug, { ...state, funnel: { at: now.toISOString(), ...funnel } }, `funnel: ${G.funnelText(funnel)}`);
          continue;
        }
        if (state.stage !== 'validate' || !state.page) continue;
        const s = signals.get(slug) ?? { views: 0, uniqueVisitors: 0, signups: 0 };
        const prev = state.signals;
        let next = { ...state, signals: { ...s, updatedAt: now.toISOString() } };
        const d = P.decideValidation(next, s, policy, now);
        if (d.decision === 'build') next = { ...next, stage: 'build', validation: { ...next.validation, decision: 'build', reason: d.reason } };
        else if (d.decision === 'pass') next = { ...next, stage: 'pass', validation: { ...next.validation, decision: 'pass', reason: d.reason } };
        else if (d.decision === 'extend') next = { ...next, validation: { ...P.extendValidation(next.validation, now, policy), decision: 'extend', reason: d.reason } };
        if (d.decision !== 'wait' || JSON.stringify(prev) !== JSON.stringify({ ...s, updatedAt: prev?.updatedAt })) save(slug, next, d.decision === 'wait' ? `signals ${s.uniqueVisitors}/${s.signups}` : `${d.decision}: ${d.reason}`);
      }
    } catch (e) { fail('signals', e); }
  }

  // 4. Promote: ideas at stage "build" (approved this tick or by a demand test) → private repo.
  try {
    const res = await pub.promote();
    for (const p of res.promoted) {
      const dir = path.join(IDEAS, p.slug);
      if (fs.existsSync(dir)) save(p.slug, { ...P.readState(dir), stage: 'repo', repo: p.repoUrl }, `repo created ${p.repoUrl}`);
    }
    for (const e of res.errors) fail(`promote ${e.slug}`, e.error);
  } catch (e) { fail('promote', e); }

  // 5. Revenue and lifecycle from RepoHQ.
  const repoRows = new Map();
  if (sql) {
    try {
      const withRepo = ideaDirs().map((slug) => [slug, P.readState(path.join(IDEAS, slug))]).filter(([, s]) => s.repo);
      if (withRepo.length) {
        const names = withRepo.map(([, s]) => s.repo.replace('https://github.com/', ''));
        const repos = await sql`SELECT full_name, mrr, lifecycle_status, homepage, stripe_product_id FROM repositories WHERE full_name = ANY(${names})`;
        for (const r of repos) repoRows.set(r.full_name.toLowerCase(), r);
        for (const [slug, state] of withRepo) {
          const r = repos.find((x) => x.full_name.toLowerCase() === state.repo.replace('https://github.com/', '').toLowerCase());
          if (!r) continue; // RepoHQ hasn't synced the repo yet
          if (['maintaining', 'idea'].includes(r.lifecycle_status) && ['repo', 'building'].includes(state.stage)) {
            await sql`UPDATE repositories SET lifecycle_status = 'building', purpose = COALESCE(purpose, 'Revenue') WHERE full_name = ${r.full_name}`;
          }
          const mrr = Number(r.mrr ?? 0);
          const live = ['beta', 'production', 'growing'].includes(r.lifecycle_status);
          const next = { ...state, revenue: { mrr, updatedAt: now.toISOString() }, ...(live && state.stage !== 'live' ? { stage: 'live' } : {}) };
          if (mrr !== (state.revenue?.mrr ?? -1) || next.stage !== state.stage) save(slug, next, `revenue $${mrr}${next.stage !== state.stage ? ', live' : ''}`);
        }
      }
    } catch (e) { fail('revenue', e); }
  }

  // 5b. The launch checklist (lib/revenue.js), for every idea with a repo. Live checks are cached.
  const { readPlan } = require('./idea-revenue');
  pstate.live = pstate.live || {};
  pstate.legal = pstate.legal || {};
  for (const slug of ideaDirs()) {
    const dir = path.join(IDEAS, slug);
    const state = P.readState(dir);
    if (!state.repo || state.stage === 'pass') continue;
    try {
      const fresh = (c, hours) => c && now.getTime() - new Date(c.at).getTime() < hours * 3_600_000;
      let full = state.repo.replace('https://github.com/', '');
      // A repo renamed on GitHub (dawnlog's became overnight-receipts): GitHub follows the old name, but the
      // product's Worker, RepoHQ's row and the revenue sync (5a) go by the new one, so the record takes it.
      // Asked once a day; `state` is updated in place, so this tick's saves below keep the new name.
      pstate.repoName = pstate.repoName || {};
      if (!fresh(pstate.repoName[slug], 24)) pstate.repoName[slug] = { at: now.toISOString(), full: LF.currentRepo(full) };
      const renamed = pstate.repoName[slug].full;
      if (renamed && renamed.toLowerCase() !== full.toLowerCase()) {
        state.repo = `https://github.com/${renamed}`;
        save(slug, state, `repo renamed on GitHub: ${full} → ${renamed}`);
        full = renamed;
      }
      const row = repoRows.get(full.toLowerCase()) || null;
      // The product's own production URL (its Vercel project in the owner's team), once it has deployed.
      pstate.prod = pstate.prod || {};
      // Vercel's production URL, or the product's Worker when that's the one answering (lib/golive.js pickProduction).
      if (!fresh(pstate.prod[slug], 1)) {
        const name = full.split('/')[1];
        const worker = policy.workersSubdomain ? LF.workerUrl(name, policy.workersSubdomain) : null;
        const vercelUrl = GL.productionUrl(name, policy.vercelScope);
        pstate.prod[slug] = { at: now.toISOString(), url: await GL.pickProduction([vercelUrl, worker], { fallback: vercelUrl }) };
      }
      const prodUrl = pstate.prod[slug].url;
      // A repo without a homepage gets its production URL, so RepoHQ (and everyone) knows where it lives.
      // RepoHQ may not have synced a new repo yet: then ask GitHub. A homepage that's set is never
      // overwritten, except one of the project's own Vercel addresses that isn't its production URL: a
      // team or deployment address behind Vercel's login (codespend's, 2026-10-12).
      const ghHomepage = () => { try { return JSON.parse(execFileSync('gh', ['repo', 'view', full, '--json', 'homepageUrl'], { encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'ignore'] })).homepageUrl || ''; } catch { return null; } };
      // RepoHQ's copy can lag GitHub (a homepage set minutes ago reads as ''), so only a non-empty
      // homepage there counts; otherwise GitHub decides. (2026-10-12: tiebreak's was overwritten.)
      const homepageNow = () => (row?.homepage ? row.homepage : ghHomepage());
      const project = full.split('/')[1];
      const misplaced = (h) => !!h && h !== prodUrl && GL.ownVercelAddress(h, project);
      let homepage = prodUrl ? homepageNow() : null;
      // RepoHQ's copy of a homepage the pipeline just moved stays old for hours: GitHub has the last word.
      if (misplaced(homepage) && row?.homepage) homepage = ghHomepage();
      if (prodUrl && ((!pstate.prod[slug].homepageSet && homepage === '') || misplaced(homepage))) {
        try {
          execFileSync('gh', ['repo', 'edit', full, '--homepage', prodUrl], { stdio: 'ignore', timeout: 30_000 });
          pstate.prod[slug].homepageSet = true;
          note(slug, misplaced(homepage) ? `homepage moved to ${prodUrl} (${homepage} is behind Vercel's login)` : `homepage set to ${prodUrl}`);
        } catch (e) { fail(`homepage ${slug}`, e); }
      }
      // RepoHQ's row can lack the homepage (a product off Vercel, like botchelor.com on DigitalOcean since
      // 2026-10-30, has no production URL here to set it from): GitHub's homepage counts then.
      if (!fresh(pstate.live[slug], 1)) pstate.live[slug] = { at: now.toISOString(), url: await LF.liveUrl([...new Set([...(prodUrl ? [prodUrl] : []), ...LF.urlCandidates(row?.homepage || ghHomepage(), full.split('/')[1], { workersSubdomain: policy.workersSubdomain })])], { owned: (u) => u === prodUrl || LF.ownedByTeam(u, policy.vercelScope) }) };
      pstate.audit = pstate.audit || {};
      const liveNow = pstate.live[slug].url;
      if (liveNow && (!fresh(pstate.audit[slug], 6) || pstate.audit[slug].url !== liveNow)) {
        const was = pstate.audit[slug]?.result?.ready;
        const result = await GL.auditLaunch(liveNow);
        pstate.audit[slug] = { at: now.toISOString(), url: liveNow, result };
        // Log a change, not every audit: newly launch-ready, or a check that used to pass now failing.
        if (result.ready && was !== true) note(slug, `launch-ready: ${result.passed}/${result.total} launch checks pass on ${liveNow}`);
        // The site passes again after a breakage revert: the revert's Slack alert is closed ("recovered").
        if (result.ready && pstate.revertAlerts?.[slug]) {
          emit({ component: 'autonomy', event: 'revert', status: 'ok', subject: { idea: slug }, message: `${slug}: the live site passes its launch checks again after the revert of ${pstate.revertAlerts[slug].prUrl}` });
          note(slug, 'the live site passes its launch checks again after the revert');
          delete pstate.revertAlerts[slug];
        }
        if (!result.ready && was === true) {
          note(slug, `launch checks regressed on ${liveNow}: missing ${result.missing.join(', ')}`);
          // An agent's merge in the last day broke the live site: undo it (policy.autonomy.revert).
          const b = state.build || {};
          // Not when the host is down for the whole account (Vercel's 402 DEPLOYMENT_DISABLED on 2026-10-31):
          // every site fails then, and reverting would undo good merges.
          const hostBlocked = await GL.hostBlocked(liveNow);
          if (hostBlocked) {
            note(slug, `launch checks failed because the host is blocked for the account (${hostBlocked}), not the code: no revert`);
            emit({ component: 'autonomy', event: 'host-blocked', status: 'fail', subject: { idea: slug }, message: `${slug}: ${liveNow} answers ${hostBlocked}: the hosting account is blocked, so no merge was reverted` });
          } else if (policy.autonomy?.revert && b.mergedBy === 'agent' && b.prUrl && !b.reverted && now - new Date(b.mergedAt) < 24 * 3_600_000) {
            const reason = `the live site's launch checks failed after it merged (missing ${result.missing.join(', ')})`;
            const r = revertMerged(slug, b.prUrl, reason, { breakage: true });
            if (r.ok) {
              // Watched until the site passes again (above); audited again on the next tick, after the redeploy.
              pstate.revertAlerts = { ...(pstate.revertAlerts || {}), [slug]: { at: now.toISOString(), prUrl: b.prUrl } };
              pstate.audit[slug].at = '1970-01-01T00:00:00.000Z';
              const cur = P.readState(dir);
              save(slug, { ...cur, build: { ...cur.build, reverted: { at: now.toISOString(), url: r.url, reason } }, ...(cur.growth ? { growth: G.markReverted(cur.growth, b.prUrl, { url: r.url, reason, now }) } : {}) }, `reverted its own merge ${b.prUrl}: ${reason}`);
            }
          }
        }
      }
      if (!liveNow) delete pstate.audit[slug];
      if (!fresh(pstate.legal[slug], 6)) pstate.legal[slug] = { at: now.toISOString(), found: LF.legalPages(full) };
      const launchLog = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'launch-log.json'), 'utf8')); } catch { return null; } })();
      const checklist = REV.launchChecklist(state, {
        plan: readPlan(dir),
        roadmap: fs.existsSync(path.join(dir, 'ROADMAP.md')) ? fs.readFileSync(path.join(dir, 'ROADMAP.md'), 'utf8') : '',
        repo: row && { homepage: row.homepage, stripeProductId: row.stripe_product_id, mrr: Number(row.mrr ?? 0) },
        liveUrl: pstate.live[slug].url, legal: pstate.legal[slug].found,
        launchPosts: Array.isArray(launchLog?.posts) ? launchLog.posts.length : 0,
        signups: signals.get(slug)?.signups ?? state.signals?.signups ?? 0,
        activations: state.funnel?.all?.activate ?? 0,
        audit: pstate.audit[slug]?.result ?? null,
      });
      if (!REV.sameChecklist(state.launch, checklist)) save(slug, { ...P.readState(dir), launch: { ...checklist, updatedAt: now.toISOString() } }, `launch checklist ${checklist.done}/${checklist.total}${checklist.next ? `, next: ${checklist.next.label}` : ''}`);
    } catch (e) { fail(`launch checklist ${slug}`, e); }
  }
  writePstate();

  /** Ideas ordered by how close they are to money (lib/revenue.js revenueScore). */
  const byRevenue = (entries) => REV.rankByRevenue(entries.map(([slug, s]) => [slug, s, { plan: readPlan(path.join(IDEAS, slug)), signups: signals.get(slug)?.signups ?? 0 }]));
  const mvpMode = (policy.build.mode || 'milestone') === 'mvp';

  // The record → RepoHQ's Ideas page (only ideas whose content changed), and the heartbeat.
  const syncRepoHQ = async () => {
    if (!sql) return;
    try {
      // Every idea, the building ones too (reading a record is safe; writes are atomic, lib/pipeline.js).
      const synced = await R.syncIdeas(sql, allIdeaDirs().map((slug) => R.ideaRecord(path.join(IDEAS, slug), slug)));
      if (synced.length) out.synced = [...new Set([...(out.synced || []), ...synced])];
    } catch (e) { fail('repohq sync', R.explain(e)); }
    await R.heartbeat(sql, { at: new Date().toISOString(), ok: out.errors.length === 0, errors: out.errors, policy }).catch(() => {});
  };

  // How many builds may start: measured once per tick (lib/build-slots.js capacity); each one started
  // this tick counts against it. IDEA_BUILD_PROBE (JSON) stands in for the measurement in the tick tests.
  let probed = null;
  let launched = 0;
  const capacityNow = () => {
    const c = BS.capacity({ running: busy.size, pending: launched, cfg: cc,
      probe: probed || (probed = process.env.IDEA_BUILD_PROBE ? JSON.parse(process.env.IDEA_BUILD_PROBE) : BS.probe()) });
    // At the Claude usage limit only David's requests start (lib/usage-limit.js).
    if (UL.holdActive(pstate.usageHold, new Date())) return { ...c, automatic: 0, autoReason: `the Claude subscription is at its usage limit until ${pstate.usageHold.until}` };
    // Paced so the week's allowance lasts the week (lib/pacing.js); David's requests aren't.
    const pace = PC.mayStart(policy.pacing, pstate.pacing, new Date());
    return pace.ok ? c : { ...c, automatic: 0, autoReason: pace.reason };
  };

  /** Starts a build job detached (bin/idea-build-job.js) and records its slot; in the tick tests, runs it here. */
  const startJob = async (job) => {
    if (inline) {
      await require('./idea-build-job').runJob(job, { sql });
      return;
    }
    fs.mkdirSync(SLOTS, { recursive: true });
    const jobFile = path.join(SLOTS, `job-${job.slug}.json`);
    fs.writeFileSync(jobFile, JSON.stringify(job));
    // Its own process group (detached), so it outlives this tick and launchd doesn't stop it with the tick.
    const logFd = fs.openSync(path.join(SLOTS, `${job.slug}.log`), 'a');
    const child = spawn(process.execPath, [path.join(__dirname, 'idea-build-job.js'), jobFile], { cwd: ROOT, detached: true, stdio: ['ignore', logFd, logFd], env: process.env });
    child.unref();
    fs.closeSync(logFd);
    BS.writeSlot(SLOTS, { slug: job.slug, milestone: job.milestone, kind: job.kind, requestId: job.requestId, pid: child.pid, startedAt: job.startedAt });
  };

  /**
   * Starts a build of `slug` if a slot is free: kind "request" ("Start build now"), "growth", or "auto"
   * (go-lives and roadmap builds the pipeline starts itself). → {started, reason}.
   */
  const launchBuild = async (slug, milestone, opts = {}, { kind = 'auto', requestId = null, sched = 'auto' } = {}) => {
    if (busy.has(slug)) return { started: false, reason: `${slug} is building now` };
    // What the pipeline starts by itself waits for its window (policy.schedule); David's requests don't.
    const gate = kind === 'request' ? { ok: true } : SCH.mayStart(sched, now, pstate.schedule, policy.schedule);
    if (!gate.ok) return { started: false, reason: gate.reason };
    const c = capacityNow();
    if ((kind === 'request' ? c.requests : c.automatic) < 1) return { started: false, reason: kind === 'request' ? c.reason : c.autoReason };
    if (kind !== 'request') { pstate.schedule = SCH.counted(sched, now, pstate.schedule, policy.schedule); pstate.pacing = PC.recordStart(pstate.pacing, new Date()); writePstate(); }
    busy.add(slug);
    launched++;
    await startJob({ slug, milestone, opts, kind, requestId, startedAt: new Date().toISOString() });
    if (!inline) note(slug, `${milestone} build started (${busy.size} running, the limit is ${cc.max})`);
    return { started: true };
  };

  /** 4c. "Start build now" requests, oldest first: each starts as soon as a slot is free; the rest wait, with why on their row. */
  const runBuildRequests = async () => {
    const { manualBuildTarget, mvpMilestones } = require('./idea-build');
    for (const req of await R.pendingBuildRequests(sql)) {
      const dir = path.join(IDEAS, req.slug);
      if (!fs.existsSync(path.join(dir, 'idea.json'))) { await R.finishBuildRequest(sql, req.id, 'failed', { result: 'no such idea in the record' }); continue; }
      if (busy.has(req.slug)) { await R.noteBuildRequest(sql, req.id, `waiting: ${req.slug} is building now; this starts once that build is done`); continue; }
      // Its last PR is still open: it merges itself once its checks pass (policy.autonomy), so the request
      // waits for it instead of being refused (tiebreak's go-live behind its growth PR, 2026-10-13).
      const last = P.readState(dir).build || {};
      if (last.status === 'pr-open') { await R.noteBuildRequest(sql, req.id, `waiting: ${req.slug}'s ${last.milestone || 'last'} PR is open; this starts once it's merged or closed`); continue; }
      const roadmap = fs.existsSync(path.join(dir, 'ROADMAP.md')) ? fs.readFileSync(path.join(dir, 'ROADMAP.md'), 'utf8') : '';
      // milestone "MVP" on the request: build every remaining milestone in one run.
      // "GOLIVE": make it launch-ready (lib/golive.js).
      const target = req.milestone === 'MVP' ? mvpMilestones(P.readState(dir), roadmap, policy.build.mvp?.maxMilestones ?? 6)
        : req.milestone === 'GOLIVE' ? GL.goLiveTarget(P.readState(dir)) : manualBuildTarget(P.readState(dir), roadmap);
      if (!target.ok) {
        await R.finishBuildRequest(sql, req.id, 'failed', { result: `can't build: ${target.reason}` });
        note(req.slug, `build request refused: ${target.reason}`);
        continue;
      }
      const c = capacityNow();
      if (c.requests < 1) { await R.noteBuildRequest(sql, req.id, `waiting: ${c.reason}`); continue; }
      if (!(await R.claimBuildRequest(sql, req.id, target.milestone))) continue; // withdrawn meanwhile
      await launchBuild(req.slug, target.milestone, { manual: true, note: req.note || '', ...(target.milestone === 'MVP' ? { mvp: true } : {}), ...(target.milestone === 'GOLIVE' ? { golive: true } : {}) }, { kind: 'request', requestId: req.id });
    }
  };

  // Daily steps.
  const dailyNow = forceDaily || dailyDue(pstate.lastDaily, now);

  // 4a0. Autonomy (lib/autonomy.js, policy.autonomy, David's call on 2026-10-12): the pipeline merges its
  // own PRs once its tests and every check are green. A growth PR that failed is closed, and its mission
  // is tried again the next day. A failed roadmap build, or a PR touching a protected path, waits for
  // David's morning review. After a merge the live site is audited again on the next tick (5b reverts a
  // regression).
  const auto = policy.autonomy || {};
  if (auto.merge) {
    const gh = (args) => String(execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120_000 }));
    for (const slug of ideaDirs()) {
      const s = P.readState(path.join(IDEAS, slug));
      const b = s.build || {};
      if (b.status !== 'pr-open' || !b.prUrl || b.planOnly) continue; // a plan PR waits for David, below
      let pr;
      try { pr = JSON.parse(gh(['pr', 'view', b.prUrl, '--json', 'state,mergeable,statusCheckRollup,files,createdAt,headRefOid'])); } catch { continue; }
      // A check run that failed within seconds may be a job GitHub never started (account billing): its
      // annotations say so, and then it doesn't count against the PR (lib/autonomy.js accountBlocked).
      for (const c of pr.statusCheckRollup || []) {
        const job = String(c.detailsUrl || '').match(/github\.com\/([^/]+\/[^/]+)\/actions\/runs\/\d+\/job\/(\d+)/);
        const secs = (new Date(c.completedAt || 0) - new Date(c.startedAt || 0)) / 1000;
        if (!job || A.checkState(c) !== 'fail' || !(secs >= 0 && secs < 30)) continue;
        try { c.blocked = A.ACCOUNT_BLOCK.test(gh(['api', `repos/${job[1]}/check-runs/${job[2]}/annotations`, '--jq', '[.[].message] | join(" ")'])); } catch { /* unknown: counts as failed */ }
      }
      const decide = (smoke) => A.mergeDecision({ pr, build: b, protectedPaths: auto.protectedPaths || [], ownerOnlyPatterns: auto.ownerOnlyPatterns || [], highStakesPatterns: auto.highStakesPatterns || [], live: s.stage === 'live', smoke, now });
      let d = decide(b.smoke || null);
      // A green feature PR's preview is smoke-tested against production first (RepoHQ's factory:smoke), once per commit.
      if (d.action === 'smoke') {
        const smoke = { ...runSmoke(b.prUrl), sha: pr.headRefOid || null, at: now.toISOString() };
        save(slug, { ...s, build: { ...b, smoke } }, `preview smoke test of ${b.prUrl}: ${smoke.verdict}${smoke.reasons?.length ? ` (${smoke.reasons.slice(0, 2).join('; ').slice(0, 200)})` : ''}`);
        if (smoke.error) emit({ component: 'autonomy', event: 'smoke', status: 'fail', subject: { idea: slug, pr: b.prUrl }, message: `${slug}: the preview smoke test couldn't run: ${smoke.error}` });
        Object.assign(b, { smoke });
        d = decide(smoke);
        if (d.action === 'smoke') continue;
      }
      if (d.action === 'merge') {
        try {
          gh(['pr', 'ready', b.prUrl]);
          try { gh(['pr', 'merge', b.prUrl, '--squash', '--delete-branch']); } catch { gh(['pr', 'merge', b.prUrl, '--merge', '--delete-branch']); }
        } catch (e) { fail(`merge ${slug} ${b.prUrl}`, e); continue; }
        save(slug, { ...s, build: { ...b, mergedBy: 'agent', mergedAt: now.toISOString() } }, `merged its own PR ${b.prUrl} (${d.reason})`);
        emit({ component: 'autonomy', event: 'merge', status: 'info', subject: { idea: slug, pr: b.prUrl }, message: `${slug}: merged ${b.prUrl} (${d.reason})` });
        if (pstate.audit?.[slug]) { pstate.audit[slug].at = '1970-01-01T00:00:00.000Z'; writePstate(); }
      } else if (d.blocked) {
        // Said once per PR: the morning email's Ops section shows it until the account is sorted out.
        if (b.held !== d.reason) {
          save(slug, { ...s, build: { ...b, held: d.reason } }, `PR waiting, not closed: ${d.reason} (${b.prUrl})`);
          emit({ component: 'autonomy', event: 'ci-blocked', status: 'fail', subject: { idea: slug, pr: b.prUrl }, message: `${slug}: ${d.reason} (${b.prUrl})` });
        }
      } else if (d.action === 'fail' && b.milestone === 'GROWTH') {
        try { gh(['pr', 'close', b.prUrl, '--comment', `Closed by the growth loop: ${d.reason}. The mission is tried again tomorrow.`]); } catch (e) { fail(`close ${slug} ${b.prUrl}`, e); continue; }
        const growth = { ...s.growth, experiments: (s.growth?.experiments || []).map((e) => (e.id === b.experiment ? { ...e, status: 'abandoned', failed: true, reason: d.reason, updatedAt: now.toISOString() } : e)) };
        save(slug, { ...s, build: { ...b, status: 'closed' }, growth }, `closed its growth PR ${b.prUrl} (${d.reason}); tried again tomorrow`);
      } else if ((d.action === 'fail' || d.action === 'leave') && b.held !== d.reason) {
        // Recorded once; the morning email lists it under what needs David.
        save(slug, { ...s, build: { ...b, held: d.reason } }, `PR left for David: ${d.reason} (${b.prUrl})`);
      }
    }
  }

  // 4a. Milestone PRs merged or closed (every tick, so the next build is offered right away). A merge
  // marks the milestones that build completed as done (an MVP run's `milestones`, else its milestone).
  // Live products too: step 5 keeps them "live" while a go-live or growth PR is open.
  for (const slug of ideaDirs()) {
    const s = P.readState(path.join(IDEAS, slug));
    if (!['building', 'live'].includes(s.stage) || s.build?.status !== 'pr-open' || !s.build.prUrl) continue;
    let prState = null;
    let prLabels = [];
    try { ({ state: prState, labels: prLabels = [] } = JSON.parse(execFileSync('gh', ['pr', 'view', s.build.prUrl, '--json', 'state,labels'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))); } catch { continue; }
    // A plan PR (lib/plan-gate.js): David's plan-approved label closes it and queues the plan item to be built.
    if (s.build.planOnly && prState === 'OPEN') {
      if (PG.planReviewDecision({ state: prState, labels: prLabels }).action !== 'approve') continue;
      try { execFileSync('gh', ['pr', 'close', s.build.prUrl, '--comment', 'Plan approved: the pipeline builds it on its next feature run, in a new PR that carries this plan.'], { stdio: 'pipe' }); } catch (e) { fail(`close plan ${slug} ${s.build.prUrl}`, e); continue; }
      save(slug, PG.withApprovedPlan(s, s.build, now), `plan approved for ${s.build.item}: built on the next feature run`);
      continue;
    }
    const m = s.build.milestone || 'M1';
    const doneNow = (Array.isArray(s.build.milestones) ? s.build.milestones : [m]).filter((x) => P.isRoadmapBuild(x) && x !== 'MVP');
    // A growth PR merged starts its experiment's window; closed, the experiment is abandoned (lib/growth.js).
    if (m === 'GROWTH' && (prState === 'MERGED' || prState === 'CLOSED')) {
      const merged = prState === 'MERGED';
      const growth = merged ? G.onMerge(s.growth, s.build.experiment, now) : G.onClose(s.growth, s.build.experiment, now);
      const e = (growth?.experiments || []).find((x) => x.id === s.build.experiment);
      save(slug, { ...s, build: { ...s.build, status: merged ? 'merged' : 'closed' }, growth },
        merged ? `growth PR merged: the ${e?.kind || 'growth'} experiment runs until ${e?.endsAt?.slice(0, 10) || '?'}` : `growth PR closed: the ${e?.kind || 'growth'} experiment is abandoned`);
      if (merged) emit({ component: 'build', event: 'GROWTH', status: 'ok', subject: { idea: slug }, message: `${slug}: growth PR merged ${s.build.prUrl}` });
      continue;
    }
    // A go-live built with the funnel beacon (build.beacon, goLivePrompt step 4) says so: the growth loop
    // doesn't wait for the first visit to know the product is measured (lib/growth.js beaconLive).
    if (prState === 'MERGED' && m === 'GOLIVE') save(slug, { ...s, build: { ...s.build, status: 'merged' }, golive: { mergedAt: now.toISOString(), prUrl: s.build.prUrl, ...(s.build.beacon ? { beacon: s.build.beacon } : {}) } }, 'go-live merged: launch-ready changes are in; the live audit takes it from here');
    else if (prState === 'MERGED') save(slug, { ...s, build: { ...s.build, status: 'merged' }, milestonesDone: [...new Set([...(s.milestonesDone || []), ...doneNow])] }, `${m === 'MVP' ? `MVP (${doneNow.join(', ')})` : m} merged`);
    // A merged PR settles its build: a "tests failing" failure logged when it opened would otherwise
    // stay "failing now" in RepoHQ until some other build of that milestone succeeded (tiebreak, 2026-10-12).
    if (prState === 'MERGED') emit({ component: 'build', event: m, status: 'ok', subject: { idea: slug }, message: `${slug}: ${m === 'MVP' ? `MVP (${doneNow.join(', ')})` : m === 'GOLIVE' ? 'go-live' : m} PR merged ${s.build.prUrl}` });
    else if (prState === 'CLOSED') save(slug, { ...s, build: { ...s.build, status: 'closed' } }, `${m} PR closed without merging`);
  }

  // 4c. "Start build now" requests take free slots first.
  if (sql) {
    try { await runBuildRequests(); } catch (e) { fail('build requests', R.explain(e)); }
  }

  // Builds the pipeline starts by itself, in the slots requests leave (policy.build.concurrency): go-lives
  // first (a complete MVP is the closest to money), then first builds and the rest of started MVPs, closest
  // to money first. An idea David approved (Build on the Ideas page) starts on the tick that makes its
  // repo; while new builds are held (policy.build.startNew, P.newBuildsHeld), only ideas already being
  // built carry on. One whose last build failed, or whose PR was closed, waits retryAfterHours.
  const idleStates = () => ideaDirs().map((slug) => [slug, P.readState(path.join(IDEAS, slug))]);
  if (policy.golive?.auto !== false) {
    for (const [slug] of byRevenue(idleStates().filter(([, s]) => GL.goLiveDue(s) && BS.retryDue(s, cc, now)))) {
      if (capacityNow().automatic < 1) break;
      await launchBuild(slug, 'GOLIVE', { golive: true });
    }
  }
  {
    const { nextMilestone } = require('./idea-build');
    const fresh = idleStates();
    const nextOf = (slug, s) => nextMilestone(fs.existsSync(path.join(IDEAS, slug, 'ROADMAP.md')) ? fs.readFileSync(path.join(IDEAS, slug, 'ROADMAP.md'), 'utf8') : '', s.milestonesDone || []);
    const firstBuilds = P.newBuildsHeld(policy, fresh, now) ? [] : fresh.filter(([, s]) => buildable(s));
    // A build paused at the usage limit goes again (it isn't merged, so its milestone is still next). So does
    // one that failed, once retryAfterHours has passed, as a first build does: lienclock's MVP build failed
    // when Docker couldn't start (2026-10-26) and was never tried again.
    const queue = byRevenue([...firstBuilds, ...fresh.filter(([slug, s]) => s.stage === 'building' && ['merged', 'paused', 'failed'].includes(s.build?.status) && nextOf(slug, s))])
      .filter(([, s]) => BS.retryDue(s, cc, now));
    for (const [slug, s] of queue) {
      if (capacityNow().automatic < 1) break;
      // An MVP run builds everything left, else the next milestone (M1 for a new repo).
      const milestone = mvpMode ? 'MVP' : (buildable(s) ? 'M1' : nextOf(slug, s));
      await launchBuild(slug, milestone, milestone === 'MVP' ? { mvp: true } : {});
    }
  }

  if (dailyNow) {
    out.daily = true;
    // a. Reviews.
    const { reviewOne, pendingSlugs } = require('./idea-review');
    for (const slug of pendingSlugs().slice(0, policy.review.maxPerDay)) {
      const r = await reviewOne(slug);
      if (!r.ok) { fail(`review ${slug}`, r.reason); continue; }
      changed.add(slug); note(slug, `reviewed: ${r.review.verdict} ${r.review.score}/10`);
    }
    // b. Landing pages for new Validate ideas, within the cap. (Builds start on any tick with a free slot, above.)
    landingPages();
    // In memory too: a later writePstate() (the revenue cap, the tick's failure flag) would otherwise write
    // the old date back, and the daily steps would run again on the next tick.
    pstate.lastDaily = now.toLocaleDateString('en-CA');
    writePstate();
  }

  // 5c. The road-to-revenue plan for an idea whose M1 is merged and that has none yet: one per tick (a
  // Claude run in this process), at most policy.revenue.maxPerDay. Builds run elsewhere, so they don't stop it.
  let planRan = false;
  {
    const cap = policy.revenue?.maxPerDay ?? 2;
    const today = now.toLocaleDateString('en-CA');
    const runsToday = pstate.revenue?.date === today ? pstate.revenue.runs : 0;
    const due = ideaDirs().find((slug) => {
      const s = P.readState(path.join(IDEAS, slug));
      return ['building', 'live'].includes(s.stage) && (s.milestonesDone || []).includes('M1') && !fs.existsSync(path.join(IDEAS, slug, 'revenue.json'));
    });
    if (due && runsToday < cap) {
      pstate.revenue = { date: today, runs: runsToday + 1 };
      writePstate();
      planRan = true;
      const { revenueOne } = require('./idea-revenue');
      const r = await revenueOne(due);
      changed.add(due);
      if (r.ok) note(due, `revenue plan: ${REV.priceText(r.plan.price)} · ${r.plan.buyer.slice(0, 80)}`); else fail(`revenue plan ${due}`, r.reason);
    }
  }

  // 5d. The growth loop (lib/growth.js, RepoHQ docs/growth-loop-prd.md). Every tick, each focus product's
  // growth record is kept current: a kit's experiment runs from its first post, stale proposals are dropped,
  // and the funnel's bottleneck picks the next mission. Once a day per product, on a tick that ran nothing
  // long and within policy.growth's caps, that mission starts: a growth build (a draft PR) or a launch kit
  // (posts David publishes). Owner missions go to the morning email's Today block. Nothing here posts,
  // spends or merges.
  const gp = policy.growth || {};
  const readText = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
  const readLog = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'launch-log.json'), 'utf8')); } catch { return null; } };
  // Phase 3: an experiment whose window has ended is judged against the window before it (lib/growth.js
  // judge). The lesson goes to the product's LEARNINGS.md; a kept one is proposed for PLAYBOOK.md; one that
  // made things clearly worse is reverted (policy.autonomy.revert).
  const judgeDue = async (slug, dir, s, experiments) => {
    const out = [];
    for (const e of experiments) {
      if (!['running', 'measuring'].includes(e.status) || !e.endsAt || new Date(e.endsAt) > now) { out.push(e); continue; }
      let r;
      try {
        const span = e.windowDays * 86_400_000;
        const before = await R.funnelWindow(sql, slug, new Date(new Date(e.startedAt).getTime() - span).toISOString(), e.startedAt, burst);
        const after = await R.funnelWindow(sql, slug, e.startedAt, e.endsAt, burst);
        r = G.judge(e, before, after, gp, { page: !!s.page });
      } catch (err) { fail(`judge ${e.id}`, err); out.push(e); continue; }
      if (r.decision === 'extend') {
        out.push({ ...e, status: 'measuring', endsAt: new Date(new Date(e.endsAt).getTime() + e.windowDays * 86_400_000).toISOString(), extensions: (e.extensions ?? 0) + 1, updatedAt: now.toISOString() });
        note(slug, `experiment ${e.id} extended: ${r.note}`);
        continue;
      }
      const alongside = G.ranWith(e, experiments);
      let decided = { ...e, status: 'decided', decision: r.decision, decidedAt: now.toISOString(), updatedAt: now.toISOString(),
        result: { lift: r.lift, value: r.value, before: r.before, sample: r.sample, ...(r.note ? { note: r.note } : {}), ...(alongside.length ? { ranWith: alongside } : {}) } };
      if (r.decision === 'revert' && auto.revert && e.prUrl) {
        const rv = revertMerged(slug, e.prUrl, `the ${G.KINDS[e.kind]?.label || e.kind} experiment made it worse: ${G.valueText(e.metric, r.before)} → ${G.valueText(e.metric, r.value)}`);
        if (rv.ok) decided = { ...decided, reverted: { at: now.toISOString(), url: rv.url } };
      }
      const entry = G.learningEntry(e, r, { now, alongside });
      const learnings = path.join(dir, 'LEARNINGS.md');
      fs.writeFileSync(learnings, G.withLearning(readText(learnings), slug, entry));
      if (r.decision === 'keep') {
        const playbook = path.join(DATA, 'PLAYBOOK.md');
        fs.writeFileSync(playbook, G.withProposal(readText(playbook), `- ${e.hypothesis} (kept on ${slug}, ${now.toISOString().slice(0, 10)}: ${G.valueText(e.metric, r.before ?? e.baseline)} → ${G.valueText(e.metric, r.value)})`));
      }
      emit({ component: 'growth', event: 'decided', status: 'info', subject: { idea: slug }, message: `${slug}: ${entry.slice(2, 400)}` });
      note(slug, `experiment decided: ${G.KINDS[e.kind]?.label || e.kind} → ${r.decision}`);
      changed.add(slug);
      out.push(decided);
    }
    return out;
  };
  for (const slug of gp.focus || []) {
    const dir = path.join(IDEAS, slug);
    if (busy.has(slug) || !fs.existsSync(path.join(dir, 'idea.json'))) continue;
    const s = P.readState(dir);
    const log = readLog(dir);
    let experiments = G.advance(s.growth?.experiments || [], { posts: log?.posts || [], now, gp, funnel: s.funnel });
    if (sql) experiments = await judgeDue(slug, dir, s, experiments);
    const b = G.bottleneck({ ...s, growth: { ...s.growth, experiments } }, { kit: G.kitFacts(readText(path.join(dir, 'LAUNCH-KIT.md')), log), gp, now });
    const growth = { ...(s.growth || {}), stage: b.stage, bottleneck: b.bottleneck, next: b.action, experiments };
    if (!G.sameGrowth(s.growth, growth)) save(slug, { ...s, growth: { ...growth, checkedAt: now.toISOString() } }, `growth: ${b.stage}, ${b.bottleneck}${b.action ? `; next: ${b.action.kind} (${b.action.executor})` : ''}`);
  }
  // The weekly plan (lib/plan.js, bin/idea-plan.js): at night, a focus product that's launch-ready and past
  // instrumenting gets 2–3 features to build, from its bottleneck and everything tried so far. One plan per tick
  // (it runs in this process); a failed one isn't retried for 12 hours.
  const pp = gp.plan || {};
  if (sql && pp.auto !== false && !planRan) {
    for (const slug of gp.focus || []) {
      const dir = path.join(IDEAS, slug);
      if (busy.has(slug) || !fs.existsSync(path.join(dir, 'idea.json'))) continue;
      const s = P.readState(dir);
      if (!s.growth || ['launch', 'instrument', 'park'].includes(s.growth.stage)) continue;
      if (s.growth.planFailedAt && now - new Date(s.growth.planFailedAt) < 12 * 3_600_000) continue;
      const due = PL.planDue(s.growth.plan, s.growth.experiments || [], { maxAgeDays: pp.maxAgeDays ?? 7, now });
      if (!due.due) continue;
      const gate = SCH.mayStart('plan', now, pstate.schedule, policy.schedule);
      if (!gate.ok) break;
      // A weekly plan is a Claude run too: paced and counted like a build (lib/pacing.js).
      if (!PC.mayStart(policy.pacing, pstate.pacing, new Date()).ok) break;
      pstate.schedule = SCH.counted('plan', now, pstate.schedule, policy.schedule);
      pstate.pacing = PC.recordStart(pstate.pacing, new Date());
      writePstate();
      const { planOne } = require('./idea-plan');
      let r;
      try { r = await planOne(slug, { bottleneck: `${s.growth.stage}: ${s.growth.bottleneck}`, funnel: s.funnel ? G.funnelText(s.funnel) : '' }); } catch (e) { r = { ok: false, reason: String(e.message || e).slice(0, 300) }; }
      const cur = P.readState(dir);
      if (r.ok) {
        save(slug, { ...cur, growth: { ...cur.growth, plan: { at: now.toISOString(), items: r.items, ...(r.errors?.length ? { errors: r.errors } : {}) }, planFailedAt: undefined } },
          `weekly plan (${due.reason}): ${r.items.map((i) => i.title).join('; ')}`);
      } else {
        save(slug, { ...cur, growth: { ...cur.growth, planFailedAt: now.toISOString() } }, `weekly plan failed: ${String(r.reason).slice(0, 200)}`);
        fail(`plan ${slug}`, r.reason);
      }
      planRan = true;
      break;
    }
  }

  // A growth build takes a slot like any build the pipeline starts itself; a kit runs in this process, so
  // not on a tick that already wrote a revenue plan or a weekly plan. Each mission waits for its window
  // (policy.schedule): features and growth builds mostly at night, kits in the day.
  if (!planRan && sql && G.growthDue(pstate.growth, now, gp, { force: forceGrowth })) {
    const today = now.toLocaleDateString('en-CA');
    const pg = pstate.growth?.date === today ? pstate.growth : { date: today, runs: 0, slugs: [], features: 0 };
    const weekBuilds = G.growthBuildsThisWeek(ideaDirs().map((slug) => P.readState(path.join(IDEAS, slug))), now);
    const fp = gp.feature || {};
    for (const slug of gp.focus || []) {
      const dir = path.join(IDEAS, slug);
      if (busy.has(slug) || pg.slugs.includes(slug) || !fs.existsSync(path.join(dir, 'idea.json'))) continue;
      const s = P.readState(dir);
      // The plan's next feature comes first once the product is measured; else the bottleneck's own mission.
      const item = fp.auto === false ? null : PL.nextItem(s.growth?.plan, s.growth?.experiments || [], now);
      const featureNow = !!item && !['launch', 'instrument', 'park'].includes(s.growth?.stage) && G.canStartBuild(s) && (pg.features ?? 0) < (fp.maxPerDay ?? 3);
      const next = featureNow ? { kind: 'feature', executor: 'build', metric: item.metric, item } : s.growth?.next;
      if (!next || next.executor === 'owner' || !G.KINDS[next.kind]) continue;
      if (!featureNow && !G.canStart(s)) continue;
      const sched = next.kind === 'feature' ? 'feature' : next.executor === 'build' ? 'growth' : 'kit';
      if (!SCH.mayStart(sched, now, pstate.schedule, policy.schedule).ok) continue;
      if (next.executor === 'build' && next.kind !== 'feature' && weekBuilds >= (gp.maxBuildsPerWeek ?? 2)) continue;
      // No free slot: the mission waits for a tick that has one (nothing is recorded yet).
      if (next.executor === 'build' && capacityNow().automatic < 1) continue;
      const exp = G.newExperiment(slug, next, s, gp, now);
      // Recorded before it starts, so a crash mid-run can't start it twice: the day's counter, then the proposed experiment.
      pstate.growth = { date: today, runs: pg.runs + 1, slugs: [...pg.slugs, slug], features: (pg.features ?? 0) + (featureNow ? 1 : 0) };
      writePstate();
      const growthNow = { ...s.growth, experiments: [...(s.growth?.experiments || []), exp], ...(featureNow ? { plan: PL.withAttempt(s.growth.plan, item.id, exp.id) } : {}) };
      save(slug, { ...s, growth: growthNow }, featureNow ? `feature build: ${item.title} (a PR that merges itself once it passes its checks): ${exp.hypothesis}`
        : `growth mission: ${G.KINDS[exp.kind].label} (${exp.executor === 'build' ? 'a draft PR' : 'posts for David'}): ${exp.hypothesis}`);
      const record = (change) => {
        const cur = P.readState(dir);
        P.writeState(dir, { ...cur, growth: { ...cur.growth, experiments: (cur.growth?.experiments || []).map((e) => (e.id === exp.id ? { ...e, ...change, updatedAt: new Date().toISOString() } : e)) } }, now);
        changed.add(slug);
      };
      if (exp.executor === 'build') {
        const task = featureNow ? G.featureTask(item) : G.missionTask(exp.kind, { slug, signalUrl: policy.signalUrl });
        // How the same kind of experiment went on other products: their records, never their visitors.
        const others = ideaDirs().filter((x) => x !== slug).flatMap((x) => (P.readState(path.join(IDEAS, x)).growth?.experiments || [])
          .filter((e) => e.kind === exp.kind && e.status !== 'proposed').map((e) => ({ slug: x, hypothesis: e.hypothesis, decision: e.decision, status: e.status, reason: e.reason })));
        const brief = G.brief({ slug, exp, state: s, task, learnings: readText(path.join(dir, 'LEARNINGS.md')), playbook: readText(path.join(DATA, 'PLAYBOOK.md')), others });
        // The build job records the PR on the experiment, or abandons it if the run failed (tried again the
        // next day, lib/growth.js failedRun; a PR David closes isn't).
        const r = await launchBuild(slug, 'GROWTH', { growth: { experiment: exp, task, brief, ...(featureNow ? { item } : {}) } }, { kind: 'growth', sched });
        if (!r.started) record({ status: 'abandoned', failed: true, reason: `no build slot: ${r.reason}` });
      } else {
        pstate.schedule = SCH.counted('kit', now, pstate.schedule, policy.schedule);
        writePstate();
        const { distributionKitOne } = require('./idea-growth');
        let r;
        try { r = await distributionKitOne(slug); } catch (e) { r = { ok: false, reason: String(e.message || e).slice(0, 300) }; }
        if (r.ok) { record({ artifact: 'LAUNCH-KIT.md', channels: r.channels.length }); note(slug, `launch kit ready for David: ${r.channels.join(', ')}`); }
        else { record({ status: 'abandoned', failed: true, reason: String(r.reason).slice(0, 300) }); fail(`growth kit ${slug}`, r.reason); }
      }
      break; // one mission per tick
    }
  }

  // Builds that finished while this tick ran (in the tick tests, the ones it ran in-process).
  takeResults();
  // What ran and how much memory there was, in pipeline.log: what the concurrency settings are tuned from.
  if (busy.size || launched) {
    out.builds = { running: [...busy], limit: cc.max, started: launched,
      ...(probed ? { mem: { macFreePct: probed.hostFreePct, dockerTotalMb: probed.dockerTotalMb, dockerUsedMb: (probed.containers || []).reduce((sum, c) => sum + c.mb, 0) } } : {}) };
  }

  // 6. Commit the record.
  try {
    const marketing = marketingSlugs(pub.git(['status', '--porcelain', '--', 'ideas'])).filter((s) => !changed.has(s));
    const what = [...changed, ...marketing.map((s) => `${s} marketing`)];
    if (what.length) out.commit = commitRecord(`pipeline: ${what.join(', ')}`);
  } catch (e) { fail('commit', e); } // a failed push goes out with the next commit

  // 7. The record → RepoHQ's Ideas page, and the heartbeat.
  await syncRepoHQ();
  out.ok = out.errors.length === 0;
  log(out);
  // Quiet ticks aren't logged (launchd's exit code covers liveness): only changes, daily runs and failures.
  // Quiet ticks aren't logged, except the first good one after a failure: RepoHQ shows the failure
  // as "failing now" until an ok tick arrives.
  const recovered = out.ok && pstate.tickFailed;
  if (!out.ok || out.changes.length || out.daily || recovered) emit({ component: 'pipeline', event: 'tick', status: out.ok ? 'ok' : 'fail', durationMs: Date.now() - now.getTime(),
    message: out.ok ? `${out.changes.length} change(s)${out.daily ? ', daily steps ran' : ''}${recovered ? '; recovered' : ''}` : out.errors.join('; ').slice(0, 1500),
    data: { changes: out.changes.slice(0, 20), daily: !!out.daily } });
  if (!!pstate.tickFailed !== !out.ok) { pstate.tickFailed = !out.ok; writePstate(); }
  return out;
}

// `policy` is exported so the tick tests can change a setting (policy.build.startNew) for one test.
module.exports = { applyDecision, dailyDue, buildable, tick, policy, marketingSlugs };

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd !== 'tick') { console.log(JSON.stringify({ ok: false, error: 'usage: idea-pipeline.js tick [--daily] [--growth]' })); process.exit(1); }
  if (!lock()) { console.log(JSON.stringify({ ok: true, skipped: 'another run is in progress' })); process.exit(0); }
  tick({ forceDaily: rest.includes('--daily'), forceGrowth: rest.includes('--growth') })
    .then((o) => { console.log(JSON.stringify(o)); if (!o.ok) process.exitCode = 1; })
    .catch((e) => { console.log(JSON.stringify({ ok: false, error: e.message })); process.exitCode = 1; })
    .finally(() => fs.rmSync(LOCK, { force: true }));
}
