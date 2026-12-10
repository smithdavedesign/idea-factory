#!/usr/bin/env node
// x-auth.js — sign the marketing loop in to X's official API as @botchelorLLC, once (David 2026-12-09: video posts on X
// through the API, about $0.015 a post, no link in the post: a post with a URL costs $0.20). Afterwards
// bin/idea-market.js posts each day's video kit to X itself (channel x_video).
//
//   node bin/x-auth.js [scope]      scope defaults to vault/botchelor
//
// The X app (console.x.com, app 33726831) is a Native app (public client, OAuth 2.0 with PKCE, no secret) with the
// callback http://127.0.0.1:8789/x-callback. Its Client ID is in marketing.json (x.clientId). This opens the browser:
// sign in as @botchelorLLC and authorize; it stores <scope>/X_REFRESH_TOKEN (X rotates it on every refresh; the loop
// stores each new one). Nothing secret is printed.
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const io = require('../lib/market-io');

const scope = process.argv[2] || 'vault/botchelor';
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ideas', 'botchelor', 'marketing.json'), 'utf8'));
const CLIENT_ID = cfg.x?.clientId;
const PORT = 8789;
const REDIRECT = `http://127.0.0.1:${PORT}/x-callback`;
const SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access'];

async function main() {
  if (!CLIENT_ID) throw new Error('no x.clientId in ideas/botchelor/marketing.json');
  const state = crypto.randomBytes(16).toString('hex');
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, REDIRECT);
      if (u.pathname !== '/x-callback') { res.writeHead(404).end(); return; }
      const ok = u.searchParams.get('state') === state && u.searchParams.get('code');
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(ok ? 'Signed in to X. You can close this tab.' : `Sign-in failed: ${u.searchParams.get('error') || 'state mismatch'}`);
      server.close();
      ok ? resolve(u.searchParams.get('code')) : reject(new Error(u.searchParams.get('error') || 'state mismatch'));
    });
    server.listen(PORT, '127.0.0.1', () => {
      const url = new URL('https://x.com/i/oauth2/authorize');
      url.search = new URLSearchParams({ response_type: 'code', client_id: CLIENT_ID, redirect_uri: REDIRECT, scope: SCOPES.join(' '), state, code_challenge: challenge, code_challenge_method: 'S256' }).toString();
      console.log('Opening X in your browser: sign in as @botchelorLLC and tap Authorize app.');
      try { execFileSync('open', [url.toString()]); } catch { console.log(url.toString()); }
    });
    setTimeout(() => { server.close(); reject(new Error('no answer from the browser within 5 minutes')); }, 300_000).unref();
  });
  const r = await fetch('https://api.x.com/2/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: verifier, client_id: CLIENT_ID }) });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) throw new Error(`X refused the sign-in (${j.error || r.status}: ${j.error_description || ''})`);
  io.storeSecret(`${scope}/X_REFRESH_TOKEN`, j.refresh_token);
  const me = await (await fetch('https://api.x.com/2/users/me', { headers: { authorization: `Bearer ${j.access_token}` } })).json();
  console.log(`Done: the loop can post to X as @${me.data?.username || '?'}.${me.data?.username && me.data.username.toLowerCase() !== 'botchelorllc' ? ' That is NOT @botchelorLLC: run this again signed in as @botchelorLLC.' : ''}`);
}

main().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
