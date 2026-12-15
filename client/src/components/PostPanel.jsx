import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { SOCIAL, queuePosts, removePost, useSocial } from '../lib/social.jsx';
import PostTargets, { EMPTY_TARGETS } from './PostTargets.jsx';

export const safeName = (s) => (s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'clip').slice(0, 100);

const STATE_TEXT = { queued: 'Waiting for render', publishing: 'Posting…', published: 'Posted', failed: 'Failed' };

/** One line per account this clip is going to (or went to). */
export function PostStatusList({ clip }) {
  const { accounts, publications, setPublications } = useSocial();
  const mine = publications.filter((p) => p.clip_id === clip.id);
  if (!mine.length) return null;
  const clear = async (p) => {
    try {
      await removePost(p.id);
      setPublications((list) => list.filter((x) => x.id !== p.id));
    } catch (err) { alert(err.message); }
  };
  return (
    <ul className="post-status">
      {mine.map((p) => {
        const a = accounts.find((x) => x.id === p.account_id);
        const waiting = p.status === 'queued' && clip.status === 'done' ? 'Queued' : STATE_TEXT[p.status];
        return (
          <li key={p.id} className={p.status}>
            <span className={`pf pf-${a?.platform}`} aria-hidden>{a?.platform === 'tiktok' ? 'TT' : 'IG'}</span>
            <span className="truncate">{a?.username ?? 'Unlinked account'}</span>
            <span className={`badge ${p.status === 'published' ? 'done' : p.status === 'failed' ? 'error' : 'processing'}`}>
              {p.privacy === 'draft' && p.status === 'published' ? 'In TikTok drafts' : waiting}
            </span>
            {p.result_url && <a href={p.result_url} target="_blank" rel="noreferrer noopener" className="small">View ↗</a>}
            {(p.status === 'queued' || p.status === 'failed') && (
              <button className="link small" onClick={() => clear(p)}>{p.status === 'queued' ? 'Cancel' : 'Clear'}</button>
            )}
            {(p.error || p.message) && <span className={`small post-note ${p.error ? 'error' : 'muted'}`}>{p.error || p.message}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Posting a finished clip: straight from Gen Studio to linked accounts, or by hand
 * (download, copy the caption, open the platform, or send it to a phone), then log it.
 */
export default function PostPanel({ clip, onClose, onLogged }) {
  const { user } = useAuth();
  const { publications, setPublications } = useSocial();
  const [tab, setTab] = useState('auto');
  const [targets, setTargets] = useState(EMPTY_TARGETS);
  const [caption, setCaption] = useState(clip.title);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [qr, setQr] = useState(null);
  const [logForm, setLogForm] = useState({ platform: 'tiktok', url: '' });

  useEffect(() => { setMsg(''); }, [tab]);

  const post = async () => {
    setBusy(true); setMsg('');
    try {
      const made = await queuePosts({
        workspaceId: clip.workspace_id, userId: user.id, clipIds: [clip.id], accountIds: targets.accountIds,
        caption: targets.caption.trim() || clip.title, privacy: targets.privacy, existing: publications,
      });
      setPublications((list) => [...made, ...list]);
      setMsg(made.length ? 'On its way.' : 'Already posted to those accounts.');
      setTargets(EMPTY_TARGETS);
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };

  const signed = async (seconds) => {
    const { data, error } = await supabase.storage.from('clips')
      .createSignedUrl(clip.storage_path, seconds, { download: `${safeName(clip.title)}.mp4` });
    if (error) throw error;
    return data.signedUrl;
  };

  const download = async () => {
    try { window.location.href = await signed(60); } catch (err) { setMsg(err.message); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(caption); setMsg('Caption copied.'); } catch { setMsg('Select the caption and copy it.'); }
  };

  const toPhone = async () => {
    try {
      // A private link that works for 24 hours: scan it, download, post from the phone.
      const url = await signed(24 * 3600);
      setQr({ url, img: await QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: '#0a0d0b', light: '#ffffff' } }) });
    } catch (err) { setMsg(err.message); }
  };

  const logPost = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { data, error } = await supabase.from('clip_posts').insert({
      workspace_id: clip.workspace_id, clip_id: clip.id, platform: logForm.platform,
      url: logForm.url.trim() || null, created_by: user.id,
    }).select().single();
    setBusy(false);
    if (error) return setMsg(error.message);
    setMsg('Logged. Add views and earnings on the campaign page.');
    setLogForm({ ...logForm, url: '' });
    onLogged?.(data);
  };

  return (
    <div className="post-panel">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'auto'} className={tab === 'auto' ? 'on' : ''} onClick={() => setTab('auto')}>Post from Gen Studio</button>
        <button role="tab" aria-selected={tab === 'manual'} className={tab === 'manual' ? 'on' : ''} onClick={() => setTab('manual')}>Post it yourself</button>
        <button className="link small close" onClick={onClose} aria-label="Close">✕</button>
      </div>

      {tab === 'auto' ? (
        <div className="post-pane">
          <PostTargets compact value={targets} onChange={setTargets} captionPlaceholder={clip.title} />
          {targets.accountIds.length > 0 && (
            <button className="btn primary small" disabled={busy} onClick={post}>
              {busy ? 'Queuing…' : `Post to ${targets.accountIds.length} account${targets.accountIds.length === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
      ) : (
        <div className="post-pane">
          <label className="small-label">
            Caption
            <textarea rows={2} value={caption} maxLength={2200} onChange={(e) => setCaption(e.target.value)} />
          </label>
          <div className="manual-actions">
            <button className="btn primary small" onClick={download}>Download MP4</button>
            <button className="btn small" onClick={copy}>Copy caption</button>
            <button className="btn small" onClick={toPhone}>Send to phone</button>
          </div>
          <div className="manual-actions">
            {Object.entries(SOCIAL).map(([id, p]) => (
              <a key={id} className="btn ghost small" href={p.upload} target="_blank" rel="noreferrer noopener">Open {p.label} ↗</a>
            ))}
          </div>
          {qr && (
            <div className="qr">
              <img src={qr.img} width="150" height="150" alt="QR code that opens the clip download on a phone" />
              <p className="muted small">
                Scan with your phone camera to download the clip, then post it from the TikTok or Instagram app.
                The link works for 24 hours; don’t share it.
              </p>
            </div>
          )}
          <form className="log-post" onSubmit={logPost}>
            <span className="len-label">Posted it? Log it for the tracker</span>
            <div className="inline-form">
              <select className="mini-select" value={logForm.platform} aria-label="Platform"
                onChange={(e) => setLogForm({ ...logForm, platform: e.target.value })}>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="x">X</option>
                <option value="facebook">Facebook</option>
                <option value="other">Other</option>
              </select>
              <input className="grow" type="url" placeholder="Link to the post (optional)" value={logForm.url}
                onChange={(e) => setLogForm({ ...logForm, url: e.target.value })} />
              <button className="btn small" disabled={busy}>Mark posted</button>
            </div>
          </form>
        </div>
      )}
      {msg && <p className="small muted post-msg" role="status">{msg}</p>}
    </div>
  );
}
