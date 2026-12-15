// Demo build only (npm run build:demo). Replaces lib/supabase.js with the real supabase-js
// client pointed at an in-memory backend, so the app can be clicked through with sample
// data and no network. Nothing is saved; rendering is simulated.
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://demo.gen-studio.invalid';
export const SUPABASE_ANON_KEY = 'demo';
export const isConfigured = true;

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const ago = (mins) => new Date(Date.now() - mins * 60000).toISOString();

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------
const ME = { id: uid(), email: 'demo@gen-studio.app' };
const WS = uid();
const WS_PERSONAL = uid();
const V1 = uid();
const V2 = uid();
const CA = uid();
const CB = uid();
const MAYA = uid();
const LEO = uid();

const db = {
  workspaces: [
    { id: WS, name: 'Northside Clips', created_by: ME.id, created_at: ago(60 * 24 * 30) },
    { id: WS_PERSONAL, name: 'Personal', created_by: ME.id, created_at: ago(60 * 24 * 29) },
  ],
  workspace_members: [
    { workspace_id: WS, user_id: ME.id, role: 'owner', email: ME.email, joined_at: ago(60 * 24 * 30) },
    { workspace_id: WS, user_id: MAYA, role: 'admin', email: 'maya@northsideclips.com', joined_at: ago(60 * 24 * 21) },
    { workspace_id: WS, user_id: LEO, role: 'member', email: 'leo.clips@gmail.com', joined_at: ago(60 * 20) },
    { workspace_id: WS_PERSONAL, user_id: ME.id, role: 'owner', email: ME.email, joined_at: ago(60 * 24 * 31) },
  ],
  workspace_invites: [
    { id: uid(), workspace_id: WS, email: 'sam@northsideclips.com', role: 'member', invited_by: ME.id, created_at: ago(90) },
  ],
  videos: [
    { id: V1, workspace_id: WS, uploaded_by: ME.id, title: 'Podcast X – Episode 118 (full)', storage_path: `${WS}/${V1}/source.mp4`,
      thumb_path: `${WS}/${V1}/thumb.jpg`, duration: 90, width: 768, height: 432, size_bytes: 964934, created_at: ago(120) },
    { id: V2, workspace_id: WS, uploaded_by: MAYA, title: 'Podcast X – Episode 117 (full)', storage_path: `${WS}/${V2}/source.mp4`,
      thumb_path: `${WS}/${V2}/thumb.jpg`, duration: 90, width: 768, height: 432, size_bytes: 964934, created_at: ago(60 * 26) },
  ],
  campaigns: [
    { id: CA, workspace_id: WS, name: 'Podcast X: Season 3', marketplace: 'Content Rewards', cpm_usd: 1.5,
      source_url: 'https://example.com/podcast-x-brief', status: 'active', notes: null, created_by: ME.id, created_at: ago(60 * 24 * 12), updated_at: ago(60) },
    { id: CB, workspace_id: WS, name: 'Energy drink launch', marketplace: 'Whop', cpm_usd: 2,
      source_url: null, status: 'active', notes: null, created_by: MAYA, created_at: ago(60 * 24 * 5), updated_at: ago(60) },
  ],
  clips: [],
  clip_posts: [],
  social_accounts: [
    { id: uid(), workspace_id: WS, platform: 'tiktok', external_id: 'tt-demo', username: '@podx.clips', avatar_url: null,
      status: 'connected', connected_by: ME.id, created_at: ago(60 * 24 * 9), updated_at: ago(60 * 24 * 9) },
    { id: uid(), workspace_id: WS, platform: 'instagram', external_id: 'ig-demo', username: '@podx.daily', avatar_url: null,
      status: 'connected', connected_by: ME.id, created_at: ago(60 * 24 * 8), updated_at: ago(60 * 24 * 8) },
  ],
  publications: [],
  video_imports: [],
};

const clip = (fields) => {
  const row = {
    id: uid(), workspace_id: WS, user_id: ME.id, video_id: V1, campaign_id: CA, format: 'vertical', crop_x: 0.5,
    status: 'done', progress: 1, error: null, storage_path: null, size_bytes: null, attempts: 1, claimed_at: null,
    created_at: ago(30), updated_at: ago(29), ...fields,
  };
  if (row.status === 'done') {
    row.storage_path = `${row.workspace_id}/${row.video_id}/${row.id}.mp4`;
    row.size_bytes = Math.round((row.end_sec - row.start_sec) * 420000);
  }
  db.clips.push(row);
  return row;
};
const k1 = clip({ title: 'AI will not take your job. This will.', start_sec: 36, end_sec: 50, crop_x: 0.2, created_at: ago(300) });
const k2 = clip({ title: 'The one habit that changed everything', start_sec: 18, end_sec: 33, format: 'vertical_blur', created_at: ago(280) });
const k3 = clip({ title: 'How I got my first 1,000 customers', start_sec: 55, end_sec: 70, crop_x: 0.85, created_at: ago(200) });
const k4 = clip({ title: 'Advice for my 20-year-old self', start_sec: 73, end_sec: 88, video_id: V2, campaign_id: CB, format: 'square', created_at: ago(100) });
const k5 = clip({ title: 'Why most startups fail early', start_sec: 2, end_sec: 15, crop_x: 0.2, status: 'queued', progress: 0, created_at: ago(1) });

const post = (clipRow, fields) => db.clip_posts.push({
  id: uid(), workspace_id: WS, clip_id: clipRow.id, account: null, url: null, posted_at: ago(600), views: 0,
  earnings_usd: 0, status: 'posted', created_by: ME.id, created_at: ago(600), updated_at: ago(60), ...fields,
});
post(k1, { platform: 'tiktok', account: '@podx.clips', url: 'https://www.tiktok.com/', views: 184000, earnings_usd: 276, status: 'paid' });
post(k1, { platform: 'youtube', account: 'PodX Shorts', views: 52300, earnings_usd: 78.45, status: 'approved', created_by: LEO });
post(k2, { platform: 'instagram', account: '@podx.daily', views: 23800, earnings_usd: 0, status: 'submitted' });
post(k3, { platform: 'tiktok', account: '@podx.clips', views: 9100, earnings_usd: 0, status: 'posted' });

// ---------------------------------------------------------------------------
// Files ("storage") and sample media
// ---------------------------------------------------------------------------
const files = new Map(); // "bucket/path" -> Blob, or { source, start, end } for rendered clips
const blobUrls = new WeakMap();
// The single-file build (build-demo-file.py) embeds the media in window.__DEMO_ASSETS.
const assetUrl = (f) => window.__DEMO_ASSETS?.[f] ?? `./demo/${f}`;
// Real footage: Intel IoT DevKit sample videos (CC BY 4.0), colour-graded and titled.
let finishedK5 = null; // the queued sample clip gets its finished render when it is done
const MEDIA = ['sample.mp4', 'thumb.jpg', 'sample2.mp4', 'thumb2.jpg', 'clip-c1.mp4', 'clip-c2.mp4', 'clip-c3.mp4', 'clip-c4.mp4', 'clip-c5.mp4'];
const assets = Promise.all(MEDIA.map((f) => fetch(assetUrl(f)).then((r) => r.blob())))
  .then(([video, thumb, video2, thumb2, ...finished]) => {
    for (const v of db.videos) {
      const second = v.id === V2;
      files.set(`videos/${v.storage_path}`, second ? video2 : video);
      files.set(`videos/${v.thumb_path}`, second ? thumb2 : thumb);
    }
    for (const c of db.clips) if (c.storage_path) files.set(`clips/${c.storage_path}`, { source: `videos/${videoOf(c).storage_path}`, start: c.start_sec, end: c.end_sec });
    // The sample clips come as finished renders: cropped, captioned, ready to post.
    [k1, k2, k3, k4].forEach((c, i) => files.set(`clips/${c.storage_path}`, finished[i]));
    finishedK5 = finished[4];
  })
  .catch(() => {});

const videoOf = (c) => db.videos.find((v) => v.id === c.video_id);
const urlOf = (blob) => {
  if (!blobUrls.has(blob)) blobUrls.set(blob, URL.createObjectURL(blob));
  return blobUrls.get(blob);
};

async function signedUrl(bucket, path) {
  await assets;
  const f = files.get(`${bucket}/${path}`);
  if (!f) return null;
  if (f instanceof Blob) return urlOf(f);
  // A "rendered" clip plays the chosen stretch of its source video.
  const src = files.get(f.source);
  return src ? `${urlOf(src)}#t=${f.start},${f.end}` : null;
}

export const demoStore = {
  putFile(bucket, path, blob) { files.set(`${bucket}/${path}`, blob); },
};

// ---------------------------------------------------------------------------
// Simulated render worker: picks up queued clips and "renders" them.
// ---------------------------------------------------------------------------
setInterval(() => {
  const working = db.clips.filter((c) => c.status === 'processing');
  for (const c of working) {
    c.progress = Math.min(1, c.progress + 0.12 + Math.random() * 0.1);
    c.updated_at = now();
    if (c.progress >= 1) {
      Object.assign(c, { status: 'done', progress: 1, storage_path: `${c.workspace_id}/${c.video_id}/${c.id}.mp4`,
        size_bytes: Math.round((c.end_sec - c.start_sec) * 420000) });
      files.set(`clips/${c.storage_path}`, c.id === k5.id && finishedK5 ? finishedK5
        : { source: `videos/${videoOf(c)?.storage_path}`, start: c.start_sec, end: c.end_sec });
    }
  }
  const queued = db.clips.filter((c) => c.status === 'queued').sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const c of queued.slice(0, Math.max(0, 2 - working.length))) {
    Object.assign(c, { status: 'processing', progress: 0.02, claimed_at: now(), attempts: c.attempts + 1 });
  }

  // Simulated YouTube import: "downloads" the sample video under a new id.
  for (const job of db.video_imports) {
    if (job.status === 'queued') Object.assign(job, { status: 'downloading', progress: 0.02, attempts: 1, updated_at: now() });
    else if (job.status === 'downloading') {
      if (!job.title) job.title = 'YouTube video (demo copy of the sample)';
      job.progress = Math.min(1, job.progress + 0.12 + Math.random() * 0.08);
      job.updated_at = now();
      if (job.progress >= 1) {
        const id = uid();
        const v = { id, workspace_id: job.workspace_id, uploaded_by: job.created_by, title: job.title,
          storage_path: `${job.workspace_id}/${id}/source.mp4`, thumb_path: `${job.workspace_id}/${id}/thumb.jpg`,
          duration: 90, width: 768, height: 432, size_bytes: 964934, created_at: now() };
        const src = db.videos.find((x) => files.has(`videos/${x.storage_path}`));
        if (src) {
          files.set(`videos/${v.storage_path}`, files.get(`videos/${src.storage_path}`));
          files.set(`videos/${v.thumb_path}`, files.get(`videos/${src.thumb_path}`));
        }
        db.videos.push(v);
        Object.assign(job, { status: 'done', progress: 1, video_id: id });
      }
    }
  }

  // Simulated posting: a queued post goes out once its clip has rendered.
  for (const pub of db.publications) {
    const c = db.clips.find((x) => x.id === pub.clip_id);
    if (pub.status === 'queued' && c?.status === 'error') Object.assign(pub, { status: 'failed', error: 'The clip failed to render.', updated_at: now() });
    else if (pub.status === 'queued' && c?.status === 'done') Object.assign(pub, { status: 'publishing', updated_at: now(), ticks: 0 });
    else if (pub.status === 'publishing' && (pub.ticks = (pub.ticks ?? 0) + 1) > 3) {
      const acc = db.social_accounts.find((a) => a.id === pub.account_id);
      const draft = pub.privacy === 'draft';
      const url = acc?.platform === 'instagram' ? 'https://www.instagram.com/' : 'https://www.tiktok.com/';
      Object.assign(pub, {
        status: 'published', result_url: draft ? null : url, updated_at: now(),
        message: draft ? 'Sent to your TikTok inbox to finish in the app.' : 'Demo: nothing was really posted.',
      });
      if (!draft) {
        const row = { ...DEFAULTS.clip_posts(), workspace_id: pub.workspace_id, clip_id: pub.clip_id, account: acc?.username ?? null, url };
        db.clip_posts.push(row);
        pub.post_id = row.id;
      }
    }
  }
}, 900);

// ---------------------------------------------------------------------------
// A tiny PostgREST look-alike for the requests the app makes
// ---------------------------------------------------------------------------
const DEFAULTS = {
  workspace_invites: () => ({ id: uid(), role: 'member', invited_by: ME.id, created_at: now() }),
  videos: () => ({ id: uid(), uploaded_by: ME.id, created_at: now() }),
  campaigns: () => ({ id: uid(), status: 'active', created_by: ME.id, created_at: now(), updated_at: now(),
    marketplace: null, cpm_usd: null, source_url: null, notes: null }),
  clips: () => ({ id: uid(), user_id: ME.id, campaign_id: null, format: 'original', crop_x: 0.5, status: 'queued', progress: 0,
    error: null, storage_path: null, size_bytes: null, attempts: 0, claimed_at: null, created_at: now(), updated_at: now() }),
  publications: () => ({ id: uid(), status: 'queued', result_url: null, message: null, error: null, post_id: null, attempts: 0,
    claimed_at: null, created_at: now(), updated_at: now() }),
  video_imports: () => ({ id: uid(), status: 'queued', progress: 0, title: null, error: null, video_id: null, attempts: 0,
    claimed_at: null, created_by: ME.id, created_at: now(), updated_at: now() }),
  social_accounts: () => ({ id: uid(), avatar_url: null, status: 'connected', connected_by: ME.id, created_at: now(), updated_at: now() }),
  clip_posts: () => ({ id: uid(), account: null, url: null, posted_at: now(), views: 0, earnings_usd: 0, status: 'posted',
    created_by: ME.id, created_at: now(), updated_at: now() }),
};

function campaignStats() {
  return db.campaigns.map((c) => {
    const cl = db.clips.filter((x) => x.campaign_id === c.id);
    const ps = db.clip_posts.filter((p) => cl.some((x) => x.id === p.clip_id));
    return {
      campaign_id: c.id, workspace_id: c.workspace_id, clips: cl.length,
      clips_ready: cl.filter((x) => x.status === 'done').length, posts: ps.length,
      views: ps.reduce((n, p) => n + Number(p.views), 0),
      earnings_usd: ps.reduce((n, p) => n + Number(p.earnings_usd), 0),
    };
  });
}

// Rows only from workspaces the demo user belongs to (like the real access rules).
const mine = () => new Set(db.workspace_members.filter((m) => m.user_id === ME.id).map((m) => m.workspace_id));

function rowsOf(table) {
  if (table === 'campaign_stats') return campaignStats();
  const ws = mine();
  if (table === 'workspaces') return db.workspaces.filter((w) => ws.has(w.id));
  return db[table].filter((r) => ws.has(r.workspace_id));
}

function matches(row, params) {
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns', 'on_conflict'].includes(k)) continue;
    const [op, ...rest] = v.split('.');
    const val = rest.join('.');
    const cell = row[k] == null ? 'null' : String(row[k]);
    if (op === 'eq' && cell !== val) return false;
    if (op === 'neq' && cell === val) return false;
    if (op === 'is' && cell !== val) return false;
    if (op === 'in' && !val.slice(1, -1).split(',').map((x) => x.replace(/"/g, '')).includes(cell)) return false;
  }
  return true;
}

function embed(table, row, select) {
  const out = { ...row };
  if (/clips\(count\)/.test(select)) out.clips = [{ count: db.clips.filter((c) => c.video_id === row.id).length }];
  if (/videos\(/.test(select) && table === 'clips') out.videos = (({ title }) => ({ title }))(videoOf(row) ?? { title: '' });
  if (/campaigns\(/.test(select) && table === 'clips') {
    const c = db.campaigns.find((x) => x.id === row.campaign_id);
    out.campaigns = c ? { name: c.name } : null;
  }
  if (/workspaces\(/.test(select) && table === 'workspace_members') {
    const w = db.workspaces.find((x) => x.id === row.workspace_id);
    out.workspaces = w ? { id: w.id, name: w.name, created_at: w.created_at } : null;
  }
  return out;
}

function order(rows, spec) {
  if (!spec) return rows;
  const [col, dir] = spec.split(',')[0].split('.');
  const sign = dir === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => (String(a[col]) > String(b[col]) ? sign : String(a[col]) < String(b[col]) ? -sign : 0));
}

function removeCascade(table, row) {
  db[table] = db[table].filter((r) => r !== row);
  if (table === 'workspaces') {
    for (const t of ['workspace_members', 'workspace_invites', 'videos', 'campaigns', 'clips', 'clip_posts', 'social_accounts', 'publications', 'video_imports']) {
      db[t] = db[t].filter((r) => r.workspace_id !== row.id);
    }
  }
  if (table === 'videos') for (const c of db.clips.filter((x) => x.video_id === row.id)) removeCascade('clips', c);
  if (table === 'clips') {
    db.clip_posts = db.clip_posts.filter((p) => p.clip_id !== row.id);
    db.publications = db.publications.filter((p) => p.clip_id !== row.id);
  }
  if (table === 'social_accounts') db.publications = db.publications.filter((p) => p.account_id !== row.id);
  if (table === 'campaigns') for (const c of db.clips) if (c.campaign_id === row.id) c.campaign_id = null;
}

const json = (body, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json' },
});

function rpc(name, args) {
  if (name === 'bootstrap') {
    if (!db.workspace_members.some((m) => m.user_id === ME.id)) {
      const id = uid();
      db.workspaces.push({ id, name: 'Personal', created_by: ME.id, created_at: now() });
      db.workspace_members.push({ workspace_id: id, user_id: ME.id, role: 'owner', email: ME.email, joined_at: now() });
    }
    return json([...mine()]);
  }
  if (name === 'create_workspace') {
    const id = uid();
    db.workspaces.push({ id, name: String(args.ws_name).trim(), created_by: ME.id, created_at: now() });
    db.workspace_members.push({ workspace_id: id, user_id: ME.id, role: 'owner', email: ME.email, joined_at: now() });
    return json(id);
  }
  return json({ message: `Unknown function ${name}` }, 404);
}

async function rest(req, url, table) {
  const params = [...url.searchParams];
  const select = url.searchParams.get('select') || '*';
  const wantsObject = (req.headers.get('Accept') || '').includes('vnd.pgrst.object');
  const returnRows = (req.headers.get('Prefer') || '').includes('return=representation');
  const reply = (rows, status = 200) => {
    const out = rows.map((r) => embed(table, r, select));
    if (wantsObject) return out.length === 1 ? json(out[0], status) : json({ code: 'PGRST116', message: 'No rows found' }, 406);
    return json(out, status);
  };

  if (req.method === 'GET' || req.method === 'HEAD') {
    return reply(order(rowsOf(table).filter((r) => matches(r, params)), url.searchParams.get('order')));
  }
  const body = req.method === 'DELETE' ? null : await req.json();
  if (req.method === 'POST') {
    const list = (Array.isArray(body) ? body : [body]).map((b) => ({ ...(DEFAULTS[table]?.() ?? {}), ...b }));
    if (table === 'workspace_invites') {
      for (const r of list) {
        if (db.workspace_invites.some((i) => i.workspace_id === r.workspace_id && i.email === r.email)) {
          return json({ code: '23505', message: 'duplicate key value violates unique constraint' }, 409);
        }
      }
    }
    db[table].push(...list);
    return returnRows ? reply(list, 201) : json(undefined, 201);
  }
  const hit = rowsOf(table).filter((r) => matches(r, params));
  if (req.method === 'PATCH') {
    for (const r of hit) Object.assign(r, body, 'updated_at' in r ? { updated_at: now() } : {});
    return returnRows ? reply(hit) : json(undefined, 204);
  }
  if (req.method === 'DELETE') {
    for (const r of hit) removeCascade(table, r);
    return returnRows ? reply(hit) : json(undefined, 204);
  }
  return json({ message: 'Not supported in the demo' }, 405);
}

const session = () => ({
  access_token: 'demo-token', token_type: 'bearer', expires_in: 86400 * 365,
  expires_at: Math.floor(Date.now() / 1000) + 86400 * 365, refresh_token: 'demo-refresh',
  user: { id: ME.id, email: ME.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {},
    email_confirmed_at: ago(60 * 24 * 31), created_at: ago(60 * 24 * 31) },
});

async function demoFetch(input, init) {
  const req = new Request(input, init);
  const url = new URL(req.url);
  const p = url.pathname;
  await new Promise((r) => setTimeout(r, 60)); // feel like a network

  if (p.startsWith('/auth/v1/')) {
    if (p === '/auth/v1/token' || p === '/auth/v1/signup') {
      // Any email signs in as the demo user, so the sign-in screen can be tried too.
      try { const b = await req.json(); if (b.email) ME.email = String(b.email).toLowerCase(); } catch { /* refresh */ }
      return json(session());
    }
    if (p === '/auth/v1/user') return json(session().user);
    return json({});
  }
  if (p.startsWith('/rest/v1/rpc/')) {
    let args = {};
    try { args = await req.json(); } catch { /* no body */ }
    return rpc(p.slice('/rest/v1/rpc/'.length), args);
  }
  if (p.startsWith('/rest/v1/')) {
    const table = p.slice('/rest/v1/'.length);
    if (!db[table] && table !== 'campaign_stats') return json({ message: `No table ${table}` }, 404);
    return rest(req, url, table);
  }
  if (p.startsWith('/storage/v1/object/list/')) {
    const bucket = p.split('/')[5];
    const { prefix } = await req.json();
    const names = new Set();
    for (const key of files.keys()) {
      if (key.startsWith(`${bucket}/${prefix}/`)) names.add(key.slice(bucket.length + prefix.length + 2).split('/')[0]);
    }
    return json([...names].map((name) => ({ name })));
  }
  if (p.startsWith('/storage/v1/object/')) {
    const [bucket, ...rest] = p.slice('/storage/v1/object/'.length).split('/');
    if (req.method === 'DELETE') {
      const { prefixes = [] } = await req.json().catch(() => ({}));
      for (const x of prefixes) files.delete(`${bucket}/${x}`);
      return json(prefixes.map((name) => ({ name })));
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      let blob = await req.blob();
      if ((req.headers.get('Content-Type') || '').includes('multipart/form-data')) {
        const form = await new Request(input, init).formData();
        blob = [...form.values()].find((v) => v instanceof Blob) ?? blob;
      }
      files.set(`${bucket}/${decodeURIComponent(rest.join('/'))}`, blob);
      return json({ Key: `${bucket}/${rest.join('/')}` });
    }
  }
  return json({});
}

// Demo stand-in for the account-linking server (lib/social.jsx calls these in demo builds).
export const demoSocial = {
  status: () => ({ ok: true, platforms: { tiktok: true, instagram: true } }),
  connect(workspaceId, platform) {
    const name = platform === 'tiktok' ? '@your.tiktok' : '@your.instagram';
    const old = db.social_accounts.find((a) => a.workspace_id === workspaceId && a.platform === platform && a.external_id === 'demo-new');
    if (old) old.status = 'connected';
    else db.social_accounts.push({ ...DEFAULTS.social_accounts(), workspace_id: workspaceId, platform, external_id: 'demo-new', username: name });
  },
};

// ---------------------------------------------------------------------------
// The client the app uses
// ---------------------------------------------------------------------------
const memory = new Map([['gs-demo-auth', JSON.stringify(session())]]);
const real = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: demoFetch },
  auth: {
    storageKey: 'gs-demo-auth', persistSession: true, autoRefreshToken: false, detectSessionInUrl: false,
    storage: { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) },
  },
});

// No live connection in the demo: the app's 4-second refresh keeps progress moving.
const fakeChannel = { on() { return this; }, subscribe() { return this; } };

const storage = {
  from(bucket) {
    const api = real.storage.from(bucket);
    api.createSignedUrl = async (path, _expires, opts) => {
      if (opts?.download) {
        showToast('Downloads are turned off in this demo. In the real app the MP4 file downloads here.');
        return { data: { signedUrl: '#' }, error: null };
      }
      const signed = await signedUrl(bucket, path);
      return signed ? { data: { signedUrl: signed }, error: null } : { data: null, error: { message: 'File not found' } };
    };
    api.createSignedUrls = async (paths) => ({
      data: await Promise.all(paths.map(async (path) => ({ path, signedUrl: await signedUrl(bucket, path), error: null }))),
      error: null,
    });
    return api;
  },
};

export const supabase = new Proxy(real, {
  get(target, key) {
    if (key === 'storage') return storage;
    if (key === 'channel') return () => fakeChannel;
    if (key === 'removeChannel') return () => Promise.resolve('ok');
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});

// ---------------------------------------------------------------------------
// Viewer frames block alert/confirm/prompt: show messages in the page instead.
// ---------------------------------------------------------------------------
function showToast(text) {
  const el = document.createElement('div');
  el.className = 'demo-toast';
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), 4200);
}
window.alert = (msg) => showToast(String(msg));
window.confirm = () => true;
window.prompt = () => null;

const banner = document.createElement('div');
banner.className = 'demo-banner';
banner.textContent = 'Demo with sample data: nothing is saved and rendering is simulated. Open a video and press B to build a batch of clips. Footage: Intel sample videos, CC BY 4.0. (Click to hide)';
banner.addEventListener('click', () => banner.remove());
document.body.append(banner);
