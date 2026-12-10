#!/usr/bin/env node
// tiktok-auth.js — sign the marketing loop in to TikTok's Content Posting API (upload to inbox: drafts) as @botchelorcom,
// once (David 2026-12-10: "get it all the way into a draft and then I log into the mobile app and post"). Afterwards
// bin/idea-market.js sends each day's video kit to @botchelorcom's TikTok inbox (channel tiktok_inbox); David opens the
// notification in the app, pastes the caption the loop sent him, turns on the AI-generated label and posts.
//
//   node bin/tiktok-auth.js [scope]      scope defaults to vault/botchelor
//
// App "Botchelor Clips" (developers.tiktok.com app 7717794452873644040), sandbox "botchelor-drafts": Login Kit (desktop
// redirect http://localhost:8790/tiktok-callback) + Content Posting API (video.upload). @botchelorcom must be a sandbox
// target user. Needs <scope>/TIKTOK_CLIENT_KEY and <scope>/TIKTOK_CLIENT_SECRET (the sandbox's credentials) in the
// keychain. Stores <scope>/TIKTOK_REFRESH_TOKEN. Nothing secret is printed.
const http = require('http');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const io = require('../lib/market-io');

const scope = process.argv[2] || 'vault/botchelor';
const PORT = 8790;
const REDIRECT = `http://localhost:${PORT}/tiktok-callback`;

async function main() {
  const key = io.secret(`${scope}/TIKTOK_CLIENT_KEY`);
  const sec = io.secret(`${scope}/TIKTOK_CLIENT_SECRET`);
  if (!key || !sec) throw new Error('store the sandbox credentials first: ~/ai-stack/bin/secrets add botchelor TIKTOK_CLIENT_KEY, then TIKTOK_CLIENT_SECRET');
  const state = crypto.randomBytes(16).toString('hex');
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('hex'); // TikTok desktop: hex, not base64url
  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, REDIRECT);
      if (u.pathname !== '/tiktok-callback') { res.writeHead(404).end(); return; }
      const ok = u.searchParams.get('state') === state && u.searchParams.get('code');
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(ok ? 'Signed in to TikTok. You can close this tab.' : `Sign-in failed: ${u.searchParams.get('error_description') || u.searchParams.get('error') || 'state mismatch'}`);
      server.close();
      ok ? resolve(u.searchParams.get('code')) : reject(new Error(u.searchParams.get('error_description') || u.searchParams.get('error') || 'state mismatch'));
    });
    server.listen(PORT, '127.0.0.1', () => {
      const url = new URL('https://www.tiktok.com/v2/auth/authorize/');
      url.search = new URLSearchParams({ client_key: key, scope: 'user.info.basic,video.upload', response_type: 'code', redirect_uri: REDIRECT, state, code_challenge: challenge, code_challenge_method: 'S256' }).toString();
      console.log('Opening TikTok in your browser: sign in as @botchelorcom and tap Authorize.');
      try { execFileSync('open', [url.toString()]); } catch { console.log(url.toString()); }
    });
    setTimeout(() => { server.close(); reject(new Error('no answer from the browser within 5 minutes')); }, 300_000).unref();
  });
  const r = await fetch('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_key: key, client_secret: sec, code, grant_type: 'authorization_code', redirect_uri: REDIRECT, code_verifier: verifier }) });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) throw new Error(`TikTok refused the sign-in (${j.error || r.status}: ${j.error_description || ''})`);
  io.storeSecret(`${scope}/TIKTOK_REFRESH_TOKEN`, j.refresh_token);
  const me = await (await fetch('https://open.tiktokapis.com/v2/user/info/?fields=display_name', { headers: { authorization: `Bearer ${j.access_token}` } })).json().catch(() => ({}));
  console.log(`Done: the loop can send drafts to ${me.data?.user?.display_name || 'the account you picked'}'s TikTok inbox (scopes: ${j.scope}).`);
}

main().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
