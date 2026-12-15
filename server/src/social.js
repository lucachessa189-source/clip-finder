/**
 * TikTok and Instagram: sign-in (OAuth), token refresh and posting.
 *
 * Gen Studio has ONE developer app per platform (keys in the server's environment). Each
 * workspace links its own accounts through it; the tokens land in public.social_tokens, which
 * only the service role can read.
 *
 *   TikTok    : Login Kit + Content Posting API (scopes user.info.basic, video.publish, video.upload)
 *   Instagram : Instagram API with Instagram Login (professional accounts: Business or Creator)
 */

const TT_AUTH = 'https://www.tiktok.com/v2/auth/authorize/';
const TT_API = 'https://open.tiktokapis.com/v2';
const IG_AUTH = 'https://www.instagram.com/oauth/authorize';
const IG_TOKEN = 'https://api.instagram.com/oauth/access_token';
const IG_GRAPH = 'https://graph.instagram.com';
const IG_VERSION = 'v21.0';

export const PLATFORMS = {
  tiktok: { name: 'TikTok', scope: 'user.info.basic,video.publish,video.upload' },
  instagram: { name: 'Instagram', scope: 'instagram_business_basic,instagram_business_content_publish' },
};

const env = () => ({
  tiktokKey: process.env.TIKTOK_CLIENT_KEY,
  tiktokSecret: process.env.TIKTOK_CLIENT_SECRET,
  igId: process.env.INSTAGRAM_APP_ID,
  igSecret: process.env.INSTAGRAM_APP_SECRET,
  apiUrl: (process.env.PUBLIC_API_URL || '').replace(/\/$/, ''),
});

/** Which platforms have keys set on this server. */
export function configured() {
  const e = env();
  return { tiktok: Boolean(e.tiktokKey && e.tiktokSecret), instagram: Boolean(e.igId && e.igSecret) };
}

export const redirectUri = (platform) => `${env().apiUrl}/api/social/callback/${platform}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(url, opts = {}, what = 'request') {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(opts.timeout ?? 60_000) });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text.slice(0, 300) }; }
  const ttErr = body?.error && typeof body.error === 'object' && body.error.code && body.error.code !== 'ok';
  if (!res.ok || ttErr) {
    const msg = body?.error?.message || body?.error_description || body?.error_message
      || (typeof body?.error === 'string' ? body.error : '') || body?.raw || res.statusText;
    const err = new Error(`${what} failed (${res.status}): ${msg}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

const form = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString();
const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' };

// ---------------------------------------------------------------------------
// Sign-in
// ---------------------------------------------------------------------------

export function authorizeUrl(platform, state) {
  const e = env();
  if (platform === 'tiktok') {
    return `${TT_AUTH}?${form({
      client_key: e.tiktokKey, response_type: 'code', scope: PLATFORMS.tiktok.scope,
      redirect_uri: redirectUri('tiktok'), state,
    })}`;
  }
  if (platform === 'instagram') {
    return `${IG_AUTH}?${form({
      client_id: e.igId, response_type: 'code', scope: PLATFORMS.instagram.scope,
      redirect_uri: redirectUri('instagram'), state,
    })}`;
  }
  throw new Error('Unknown platform');
}

const inSeconds = (s, fallback) => new Date(Date.now() + (Number(s) || fallback) * 1000).toISOString();

/**
 * Trades the code from the callback for tokens and the account's identity.
 * Returns { external_id, username, avatar_url, tokens: { access_token, refresh_token, expires_at, refresh_expires_at } }.
 */
export async function exchangeCode(platform, code) {
  const e = env();
  if (platform === 'tiktok') {
    const t = await call(`${TT_API}/oauth/token/`, {
      method: 'POST', headers: FORM,
      body: form({ client_key: e.tiktokKey, client_secret: e.tiktokSecret, code,
        grant_type: 'authorization_code', redirect_uri: redirectUri('tiktok') }),
    }, 'TikTok sign-in');
    if (!t.access_token) throw new Error('TikTok did not return a token.');
    const u = await call(`${TT_API}/user/info/?fields=open_id,display_name,avatar_url`, {
      headers: { Authorization: `Bearer ${t.access_token}` },
    }, 'TikTok profile');
    const user = u.data?.user ?? {};
    return {
      external_id: t.open_id || user.open_id,
      username: user.display_name || 'TikTok account',
      avatar_url: user.avatar_url ?? null,
      tokens: {
        access_token: t.access_token, refresh_token: t.refresh_token ?? null,
        expires_at: inSeconds(t.expires_in, 86400), refresh_expires_at: inSeconds(t.refresh_expires_in, 365 * 86400),
      },
    };
  }
  if (platform === 'instagram') {
    const short = await call(IG_TOKEN, {
      method: 'POST', headers: FORM,
      body: form({ client_id: e.igId, client_secret: e.igSecret, code,
        grant_type: 'authorization_code', redirect_uri: redirectUri('instagram') }),
    }, 'Instagram sign-in');
    // Short-lived tokens last an hour; swap for a 60-day one.
    const long = await call(`${IG_GRAPH}/access_token?${form({
      grant_type: 'ig_exchange_token', client_secret: e.igSecret, access_token: short.access_token,
    })}`, {}, 'Instagram token');
    const me = await call(`${IG_GRAPH}/${IG_VERSION}/me?${form({
      fields: 'user_id,username,profile_picture_url', access_token: long.access_token,
    })}`, {}, 'Instagram profile');
    return {
      external_id: String(me.user_id ?? short.user_id),
      username: `@${me.username ?? 'instagram'}`,
      avatar_url: me.profile_picture_url ?? null,
      tokens: { access_token: long.access_token, refresh_token: null,
        expires_at: inSeconds(long.expires_in, 60 * 86400), refresh_expires_at: null },
    };
  }
  throw new Error('Unknown platform');
}

/**
 * A usable access token for an account, refreshed when it is close to expiring.
 * `save(tokens)` stores refreshed tokens. Throws with err.expired = true when the user must
 * connect the account again.
 */
export async function freshToken(platform, tok, save) {
  const left = tok.expires_at ? new Date(tok.expires_at).getTime() - Date.now() : Infinity;
  if (platform === 'tiktok') {
    if (left > 10 * 60_000) return tok.access_token;
    if (!tok.refresh_token) throw Object.assign(new Error('TikTok sign-in expired. Connect the account again.'), { expired: true });
    const e = env();
    try {
      const t = await call(`${TT_API}/oauth/token/`, {
        method: 'POST', headers: FORM,
        body: form({ client_key: e.tiktokKey, client_secret: e.tiktokSecret,
          grant_type: 'refresh_token', refresh_token: tok.refresh_token }),
      }, 'TikTok token refresh');
      await save({ access_token: t.access_token, refresh_token: t.refresh_token ?? tok.refresh_token,
        expires_at: inSeconds(t.expires_in, 86400), refresh_expires_at: inSeconds(t.refresh_expires_in, 365 * 86400) });
      return t.access_token;
    } catch (err) {
      throw Object.assign(new Error(`TikTok sign-in expired. Connect the account again. (${err.message})`), { expired: true });
    }
  }
  if (platform === 'instagram') {
    // Long-lived tokens can be refreshed once they are a day old; do it in the last 10 days.
    if (left > 10 * 86400_000) return tok.access_token;
    if (left <= 0) throw Object.assign(new Error('Instagram sign-in expired. Connect the account again.'), { expired: true });
    try {
      const t = await call(`${IG_GRAPH}/refresh_access_token?${form({
        grant_type: 'ig_refresh_token', access_token: tok.access_token,
      })}`, {}, 'Instagram token refresh');
      await save({ access_token: t.access_token, refresh_token: null,
        expires_at: inSeconds(t.expires_in, 60 * 86400), refresh_expires_at: null });
      return t.access_token;
    } catch {
      return tok.access_token; // still valid for a few more days; try again next time
    }
  }
  throw new Error('Unknown platform');
}

// ---------------------------------------------------------------------------
// Posting
// ---------------------------------------------------------------------------

/**
 * Posts a rendered clip.
 *   file      : { bytes: Buffer } of the MP4 (TikTok uploads the file)
 *   fileUrl   : a short-lived public URL of the same MP4 (Instagram fetches it)
 * Returns { url, message }.
 */
export async function publish(platform, { token, accountId, caption, privacy, file, fileUrl, log = () => {} }) {
  if (platform === 'tiktok') return publishTikTok({ token, caption, privacy, file, log });
  if (platform === 'instagram') return publishInstagram({ token, accountId, caption, fileUrl, log });
  throw new Error('Unknown platform');
}

async function publishTikTok({ token, caption, privacy, file, log }) {
  const h = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' };
  const size = file.bytes.length;
  // TikTok takes 5-64 MB chunks; the last chunk carries the remainder (up to 128 MB).
  const MB = 1024 * 1024;
  const chunk = size <= 64 * MB ? size : 10 * MB;
  const count = Math.max(1, Math.floor(size / chunk));
  const source_info = { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count };

  let init;
  let note = '';
  if (privacy === 'draft') {
    init = await call(`${TT_API}/post/publish/inbox/video/init/`, {
      method: 'POST', headers: h, body: JSON.stringify({ source_info }),
    }, 'TikTok upload');
  } else {
    const info = await call(`${TT_API}/post/publish/creator_info/query/`, {
      method: 'POST', headers: h, body: '{}',
    }, 'TikTok account check');
    const allowed = info.data?.privacy_level_options ?? ['SELF_ONLY'];
    let level = privacy === 'private' ? 'SELF_ONLY' : 'PUBLIC_TO_EVERYONE';
    if (!allowed.includes(level)) {
      // Until TikTok approves the app, posts can only be private.
      note = 'Posted as private: TikTok only allows public posts from approved apps.';
      level = allowed.includes('SELF_ONLY') ? 'SELF_ONLY' : allowed[allowed.length - 1];
    }
    init = await call(`${TT_API}/post/publish/video/init/`, {
      method: 'POST', headers: h,
      body: JSON.stringify({ post_info: { title: caption.slice(0, 2200), privacy_level: level }, source_info }),
    }, 'TikTok upload');
  }

  const { upload_url: uploadUrl, publish_id: publishId } = init.data;
  log('TikTok: sending video');
  for (let i = 0; i < count; i += 1) {
    const a = i * chunk;
    const b = i === count - 1 ? size - 1 : a + chunk - 1;
    const part = file.bytes.subarray(a, b + 1);
    const res = await fetch(uploadUrl, {
      method: 'PUT', body: part, signal: AbortSignal.timeout(10 * 60_000),
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(part.length), 'Content-Range': `bytes ${a}-${b}/${size}` },
    });
    if (!res.ok) throw new Error(`TikTok upload failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }

  for (let i = 0; i < 90; i += 1) {
    const s = (await call(`${TT_API}/post/publish/status/fetch/`, {
      method: 'POST', headers: h, body: JSON.stringify({ publish_id: publishId }),
    }, 'TikTok status')).data ?? {};
    if (s.status === 'SEND_TO_USER_INBOX') return { url: null, message: 'Sent to the TikTok app inbox: open TikTok on your phone to finish posting.' };
    if (s.status === 'PUBLISH_COMPLETE') {
      const id = s.publicaly_available_post_id?.[0] ?? s.publicly_available_post_id?.[0];
      return { url: id ? `https://www.tiktok.com/video/${id}` : null, message: note || 'Posted to TikTok.' };
    }
    if (s.status === 'FAILED') throw new Error(`TikTok rejected the video: ${s.fail_reason || 'no reason given'}`);
    await sleep(5000);
  }
  return { url: null, message: 'Uploaded to TikTok; it is still processing there.' };
}

async function publishInstagram({ token, accountId, caption, fileUrl, log }) {
  const base = `${IG_GRAPH}/${IG_VERSION}`;
  // Instagram downloads the video itself from the short-lived link.
  const container = await call(`${base}/${accountId}/media`, {
    method: 'POST', headers: FORM,
    body: form({ media_type: 'REELS', video_url: fileUrl, caption: caption.slice(0, 2200), access_token: token }),
  }, 'Instagram upload');
  log('Instagram: processing reel');
  for (let i = 0; i < 120; i += 1) {
    const s = await call(`${base}/${container.id}?${form({ fields: 'status_code,status', access_token: token })}`, {}, 'Instagram status');
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') {
      throw new Error(`Instagram could not process the video: ${s.status || s.status_code}`);
    }
    if (i === 119) throw new Error('Instagram took too long to process the video. Try again later.');
    await sleep(5000);
  }
  const posted = await call(`${base}/${accountId}/media_publish`, {
    method: 'POST', headers: FORM, body: form({ creation_id: container.id, access_token: token }),
  }, 'Instagram publish');
  const info = await call(`${base}/${posted.id}?${form({ fields: 'permalink', access_token: token })}`, {}, 'Instagram link')
    .catch(() => ({}));
  return { url: info.permalink ?? null, message: 'Posted to Instagram.' };
}
