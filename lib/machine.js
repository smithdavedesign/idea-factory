// machine.js — get the Mac ready for a sandboxed build (David's call, 2026-10-31: "really push the PC" at night).
//
// ensureDocker: on 2026-10-30 at 22:24 botchelor's go-live couldn't start because Docker Desktop wasn't
// running, and nothing started it. Now a build starts it (`docker desktop start`, else `open -a Docker`) and
// waits for the engine. Docker's own "start at login" and its memory cap are GUI settings (ai-stack CLAUDE.md:
// editing settings-store.json gets clobbered), so they aren't touched here.
//
// freeOllama: on a 16 GB Mac a warm local model (about 6 GB, kept 70 min by LiteLLM's keep_alive) and a
// build's sandbox don't fit together; swap ran 12.9 of 14 GB. A build asks Ollama to unload its idle models
// first (keep_alive 0, the same request media-gen makes); the next local request loads them again.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const run = (cmd, args, timeout = 30_000) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dockerUp(exec = run) {
  try { exec('docker', ['info', '--format', '{{.ServerVersion}}']); return true; } catch { return false; }
}

/** Docker's engine answering: started if it isn't, waited for up to `waitMs`. → {ok, started, reason}. */
async function ensureDocker({ exec = run, waitMs = 180_000, pollMs = 5_000, wait = sleep } = {}) {
  if (dockerUp(exec)) return { ok: true, started: false };
  let how = null;
  try { exec('docker', ['desktop', 'start', '--detach'], 60_000); how = 'docker desktop start'; } catch {
    try { exec('open', ['-a', 'Docker']); how = 'open -a Docker'; } catch { return { ok: false, started: false, reason: "Docker isn't running and couldn't be started" }; }
  }
  for (let waited = 0; waited < waitMs; waited += pollMs) {
    await wait(pollMs);
    if (dockerUp(exec)) return { ok: true, started: true, how };
  }
  return { ok: false, started: true, how, reason: `Docker was started (${how}) but its engine didn't answer within ${Math.round(waitMs / 1000)}s` };
}

/** Unloads the models Ollama has loaded. → names unloaded ([] if none, or Ollama is down). */
async function freeOllama({ base = process.env.OLLAMA_HOST_URL || 'http://127.0.0.1:11434', fetchFn = globalThis.fetch } = {}) {
  if (!fetchFn) return [];
  try {
    const ps = await (await fetchFn(`${base}/api/ps`, { signal: AbortSignal.timeout(5_000) })).json();
    const names = (ps.models || []).map((m) => m.name || m.model).filter(Boolean);
    for (const model of names) {
      await fetchFn(`${base}/api/generate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, keep_alive: 0 }), signal: AbortSignal.timeout(30_000) }).catch(() => {});
    }
    return names;
  } catch { return []; }
}

/** How long a media-gen marker counts: a render is stopped after 90 min and a wait gives up after 2 h. */
const MEDIA_MARKER_MAX_MS = 3 * 3_600_000;

/**
 * Whether ai-stack's media-gen has an image or video rendering or waiting for memory (its markers in
 * ~/.local/state). One heavy job at a time on 16 GB (2026-12-21): a diffusion model needs 6 to 9 GB, which a
 * build's sandbox takes, so image jobs failed on memory while builds ran back to back. The pipeline starts no
 * new build by itself while a marker is there; the builds already running finish, and the image gets its turn.
 * A marker older than MEDIA_MARKER_MAX_MS is one its worker left behind, and is ignored. → {state, kind} or null.
 */
function mediaBusy({ dir = path.join(process.env.HOME || '', '.local', 'state'), now = Date.now(), fsx = fs } = {}) {
  for (const state of ['rendering', 'waiting']) {
    const file = path.join(dir, `media-gen.${state}`);
    try {
      if (now - fsx.statSync(file).mtimeMs > MEDIA_MARKER_MAX_MS) continue;
      let kind = 'image or video';
      try { kind = JSON.parse(fsx.readFileSync(file, 'utf8')).kind || kind; } catch { /* the marker alone is enough */ }
      return { state, kind };
    } catch { /* no marker */ }
  }
  return null;
}

module.exports = { ensureDocker, freeOllama, dockerUp, mediaBusy, MEDIA_MARKER_MAX_MS };
