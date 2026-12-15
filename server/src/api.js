/**
 * The small web API the app talks to for linking TikTok and Instagram accounts.
 * Serve it at PUBLIC_API_URL (for example https://app.gen-studio.app with /api routed here).
 *
 *   GET  /api/health                         -> { ok, platforms: { tiktok, instagram } }
 *   POST /api/social/connect                 -> { url }   body { workspace_id, platform }, signed-in admin
 *   GET  /api/social/callback/:platform      <- the platform sends the user back here after sign-in
 *
 * Unlinking needs no server: admins delete the account row, and its tokens go with it.
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { authorizeUrl, configured, exchangeCode, PLATFORMS } from './social.js';

export function startApi({ supabase, log, port }) {
  const appUrl = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const allowed = new Set([appUrl, ...(process.env.EXTRA_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)]);

  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
    res.end(JSON.stringify(body));
  };
  const backToApp = (res, params) => {
    res.writeHead(302, { Location: `${appUrl}/accounts?${new URLSearchParams(params)}` });
    res.end();
  };

  async function readJson(req) {
    let size = 0;
    const chunks = [];
    for await (const c of req) {
      size += c.length;
      if (size > 10_000) throw Object.assign(new Error('Body too large'), { status: 413 });
      chunks.push(c);
    }
    try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { throw Object.assign(new Error('Send JSON'), { status: 400 }); }
  }

  async function connect(req, res, cors) {
    const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { data: auth, error: aErr } = jwt ? await supabase.auth.getUser(jwt) : { data: null, error: true };
    if (aErr || !auth?.user) return send(res, 401, { error: 'Sign in first.' }, cors);

    const { workspace_id: workspaceId, platform } = await readJson(req);
    if (!PLATFORMS[platform]) return send(res, 400, { error: 'Unknown platform.' }, cors);
    if (!configured()[platform]) {
      return send(res, 503, { error: `${PLATFORMS[platform].name} linking is not set up on this server yet.` }, cors);
    }
    const { data: member } = await supabase.from('workspace_members').select('role')
      .eq('workspace_id', workspaceId).eq('user_id', auth.user.id).maybeSingle();
    if (!member || !['owner', 'admin'].includes(member.role)) {
      return send(res, 403, { error: 'Only workspace owners and admins can link accounts.' }, cors);
    }

    const state = crypto.randomBytes(24).toString('base64url');
    const { error } = await supabase.from('oauth_states').insert({ state, user_id: auth.user.id, workspace_id: workspaceId, platform });
    if (error) throw error;
    return send(res, 200, { url: authorizeUrl(platform, state) }, cors);
  }

  async function callback(req, res, platform, url) {
    if (!PLATFORMS[platform]) return backToApp(res, { error: 'Unknown platform.' });
    const state = url.searchParams.get('state') || '';
    // One use only: the state row is deleted as it is read.
    const { data: rows } = await supabase.from('oauth_states').delete().eq('state', state).select();
    const st = rows?.[0];
    if (!st || st.platform !== platform || Date.now() - new Date(st.created_at).getTime() > 15 * 60_000) {
      return backToApp(res, { error: 'That sign-in link expired. Press Connect again.' });
    }
    if (url.searchParams.get('error')) {
      return backToApp(res, { error: `${PLATFORMS[platform].name} sign-in was cancelled.` });
    }
    const code = url.searchParams.get('code');
    if (!code) return backToApp(res, { error: 'No sign-in code came back.' });

    const acct = await exchangeCode(platform, code);
    if (!acct.external_id) throw new Error('The platform did not say which account signed in.');
    const { data: saved, error } = await supabase.from('social_accounts').upsert({
      workspace_id: st.workspace_id, platform, external_id: acct.external_id,
      username: acct.username.slice(0, 100), avatar_url: acct.avatar_url?.slice(0, 1000) ?? null,
      status: 'connected', connected_by: st.user_id,
    }, { onConflict: 'workspace_id,platform,external_id' }).select('id').single();
    if (error) throw error;
    const { error: tErr } = await supabase.from('social_tokens')
      .upsert({ account_id: saved.id, ...acct.tokens, updated_at: new Date().toISOString() });
    if (tErr) throw tErr;
    log(`Linked ${platform} account ${acct.username} to workspace ${st.workspace_id}`);
    return backToApp(res, { connected: platform });
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const origin = req.headers.origin;
    const cors = origin && allowed.has(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST', Vary: 'Origin' }
      : {};
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
      if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok: true, platforms: configured() }, cors);
      if (req.method === 'POST' && url.pathname === '/api/social/connect') return await connect(req, res, cors);
      const m = url.pathname.match(/^\/api\/social\/callback\/([a-z]+)$/);
      if (req.method === 'GET' && m) {
        try { return await callback(req, res, m[1], url); } catch (err) {
          log('Sign-in callback failed:', err.message);
          return backToApp(res, { error: 'Linking the account failed. Please try again.' });
        }
      }
      return send(res, 404, { error: 'Not found' }, cors);
    } catch (err) {
      log('API error:', err.message);
      return send(res, err.status || 500, { error: err.status ? err.message : 'Something went wrong.' }, cors);
    }
  });
  server.listen(port, () => log(`API listening on :${port}`));
  return server;
}
