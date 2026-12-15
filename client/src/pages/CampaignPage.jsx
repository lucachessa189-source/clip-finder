import { useSocial } from '../lib/social.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useWorkspace } from '../lib/workspace.jsx';
import { useClips } from '../lib/useClips.js';
import {
  CAMPAIGN_STATUSES, PLATFORMS, POST_STATUSES, formatMoney, formatViews, platformLabel, projectedEarnings,
} from '../lib/campaigns.js';
import ClipCard from '../components/ClipCard.jsx';
import { CampaignFields, toCampaignRow } from './CampaignsPage.jsx';

const NEW_POST = { platform: 'tiktok', account: '', url: '', views: '', earnings_usd: '' };

/** Where one clip was posted, with views and earnings you can update in place. */
function PostList({ clip, posts, onChange }) {
  const { user } = useAuth();
  const { isAdmin } = useWorkspace();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');

  const add = async (e) => {
    e.preventDefault();
    setError('');
    const { data, error: err } = await supabase.from('clip_posts').insert({
      workspace_id: clip.workspace_id,
      clip_id: clip.id,
      platform: form.platform,
      account: form.account.trim() || null,
      url: form.url.trim() || null,
      views: Number(form.views) || 0,
      earnings_usd: Number(form.earnings_usd) || 0,
    }).select().single();
    if (err) { setError(err.message); return; }
    onChange([...posts, data]);
    setForm(null);
  };

  const save = async (post, patch) => {
    const { data, error: err } = await supabase.from('clip_posts').update(patch).eq('id', post.id).select().single();
    if (err) { setError(err.message); return; }
    onChange(posts.map((p) => (p.id === post.id ? data : p)));
  };

  const remove = async (post) => {
    if (!confirm('Remove this post from the tracker?')) return;
    const { error: err } = await supabase.from('clip_posts').delete().eq('id', post.id);
    if (err) { setError(err.message); return; }
    onChange(posts.filter((p) => p.id !== post.id));
  };

  return (
    <div className="posts">
      {posts.map((p) => (
        <div key={p.id} className="post-row">
          <div className="post-where">
            <strong className="small">{platformLabel(p.platform)}</strong>
            {p.url
              ? <a className="muted small truncate" href={p.url} target="_blank" rel="noreferrer noopener">{p.account || 'Open post'} ↗</a>
              : p.account && <span className="muted small truncate">{p.account}</span>}
          </div>
          <label className="mini">
            <span>Views</span>
            <input type="number" min="0" defaultValue={p.views}
              onBlur={(e) => Number(e.target.value) !== Number(p.views) && save(p, { views: Number(e.target.value) || 0 })} />
          </label>
          <label className="mini">
            <span>Earned $</span>
            <input type="number" min="0" step="0.01" defaultValue={p.earnings_usd}
              onBlur={(e) => Number(e.target.value) !== Number(p.earnings_usd) && save(p, { earnings_usd: Number(e.target.value) || 0 })} />
          </label>
          <select className="mini-select" value={p.status} onChange={(e) => save(p, { status: e.target.value })} aria-label="Post status">
            {POST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {(isAdmin || p.created_by === user.id) && (
            <button className="btn ghost small" aria-label="Remove post" onClick={() => remove(p)}>✕</button>
          )}
        </div>
      ))}
      {form ? (
        <form className="post-form" onSubmit={add}>
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} aria-label="Platform">
            {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <input placeholder="@account" maxLength={100} value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })} />
          <input type="url" placeholder="Post link" maxLength={500} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <input type="number" min="0" placeholder="Views" value={form.views} onChange={(e) => setForm({ ...form, views: e.target.value })} />
          <input type="number" min="0" step="0.01" placeholder="Earned $" value={form.earnings_usd} onChange={(e) => setForm({ ...form, earnings_usd: e.target.value })} />
          <div className="button-row">
            <button type="button" className="btn ghost small" onClick={() => setForm(null)}>Cancel</button>
            <button className="btn primary small">Save post</button>
          </div>
        </form>
      ) : (
        <button className="btn small" onClick={() => setForm(NEW_POST)}>+ Log a post</button>
      )}
      {error && <p className="error small">{error}</p>}
    </div>
  );
}

export default function CampaignPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { current, isAdmin } = useWorkspace();
  const [campaign, setCampaign] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [posts, setPosts] = useState({}); // clip id -> posts
  const { clips, loading, setClips } = useClips(undefined, id);

  useEffect(() => {
    supabase.from('campaigns').select('*').eq('id', id).eq('workspace_id', current.id).maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) setLoadError(error?.message || 'Campaign not found in this workspace.');
        else setCampaign(data);
      });
  }, [id, current.id]);

  const clipIds = clips.map((c) => c.id).join(',');
  const loadPosts = useCallback(async () => {
    if (!clipIds) { setPosts({}); return; }
    const { data } = await supabase.from('clip_posts').select('*').in('clip_id', clipIds.split(',')).order('posted_at');
    const byClip = {};
    for (const p of data ?? []) (byClip[p.clip_id] ||= []).push(p);
    setPosts(byClip);
  }, [clipIds]);
  // Posts made by Gen Studio land in clip_posts too: reload when one goes out.
  const { publications } = useSocial();
  const publishedCount = publications.filter((p) => p.status === 'published').length;
  useEffect(() => { loadPosts(); }, [loadPosts, publishedCount]);

  if (loadError) return <div className="card narrow"><p className="error">{loadError}</p><Link to="/campaigns">Back to campaigns</Link></div>;
  if (!campaign) return <div className="spinner" />;

  const all = Object.values(posts).flat();
  const views = all.reduce((n, p) => n + Number(p.views), 0);
  const earned = all.reduce((n, p) => n + Number(p.earnings_usd), 0);
  const projected = projectedEarnings(views, campaign.cpm_usd);

  const update = async (patch) => {
    const { data, error } = await supabase.from('campaigns').update(patch).eq('id', id).select().single();
    if (error) { alert(error.message); return false; }
    setCampaign(data);
    return true;
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (await update(toCampaignRow(editing))) setEditing(null);
  };

  const remove = async () => {
    if (!confirm(`Delete "${campaign.name}"? The clips and their posts are kept; they just leave the campaign.`)) return;
    const { error } = await supabase.from('campaigns').delete().eq('id', id);
    if (error) alert(error.message); else navigate('/campaigns');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/campaigns" className="muted small">← All campaigns</Link>
          <h1 className="truncate">{campaign.name}</h1>
          <p className="muted small">
            {[campaign.marketplace, campaign.cpm_usd != null && `${formatMoney(campaign.cpm_usd)} per 1,000 views`].filter(Boolean).join(' · ')}
            {campaign.source_url && <> · <a href={campaign.source_url} target="_blank" rel="noreferrer noopener">Brief ↗</a></>}
          </p>
        </div>
        <div className="head-tools">
          <select value={campaign.status} onChange={(e) => update({ status: e.target.value })} aria-label="Campaign status">
            {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button className="btn small" onClick={() => setEditing({
            name: campaign.name, marketplace: campaign.marketplace ?? '',
            cpm_usd: campaign.cpm_usd ?? '', source_url: campaign.source_url ?? '',
          })}>Edit</button>
          {(isAdmin || campaign.created_by === user.id) && (
            <button className="btn ghost small danger" onClick={remove}>Delete</button>
          )}
        </div>
      </div>

      {editing && (
        <form className="card narrow-left" onSubmit={saveEdit}>
          <h2>Edit campaign</h2>
          <CampaignFields values={editing} onChange={setEditing} />
          <div className="button-row">
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn primary" disabled={!editing.name.trim()}>Save</button>
          </div>
        </form>
      )}

      <div className="stat-row">
        <div className="stat"><span className="muted small">Clips</span><strong>{clips.length}</strong></div>
        <div className="stat"><span className="muted small">Posts</span><strong>{all.length}</strong></div>
        <div className="stat"><span className="muted small">Views</span><strong>{formatViews(views)}</strong></div>
        <div className="stat"><span className="muted small">Earned</span><strong>{formatMoney(earned)}</strong></div>
        {projected != null && (
          <div className="stat"><span className="muted small">Views × CPM</span><strong>{formatMoney(projected)}</strong></div>
        )}
      </div>

      {loading ? <div className="spinner" /> : clips.length === 0 ? (
        <p className="empty">No clips in this campaign yet. Pick it in the editor's <strong>Campaign</strong> box when you make clips.</p>
      ) : (
        <div className="clip-grid">
          {clips.map((c) => (
            <ClipCard key={c.id} clip={c} showSource
              onRemoved={(cid) => setClips((list) => list.filter((x) => x.id !== cid))}
              onLogged={(p) => setPosts((m) => ({ ...m, [c.id]: [...(m[c.id] ?? []), p] }))}>
              <PostList clip={c} posts={posts[c.id] ?? []}
                onChange={(list) => setPosts((m) => ({ ...m, [c.id]: list }))} />
            </ClipCard>
          ))}
        </div>
      )}
    </>
  );
}
