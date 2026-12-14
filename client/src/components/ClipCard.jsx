import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { createClip, deleteClip } from '../lib/useClips.js';
import { formatBytes, formatLabel, formatTime, timeAgo } from '../lib/format.js';

const STATUS_TEXT = { queued: 'Waiting', processing: 'Rendering', done: 'Ready', error: 'Failed' };

const safeName = (s) => (s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'clip').slice(0, 100);

export default function ClipCard({ clip, showSource, onRemoved }) {
  const [url, setUrl] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (clip.status !== 'done' || !clip.storage_path) return;
    let cancelled = false;
    supabase.storage.from('clips').createSignedUrl(clip.storage_path, 3600)
      .then(({ data }) => { if (!cancelled) setUrl(data?.signedUrl ?? null); });
    return () => { cancelled = true; };
  }, [clip.status, clip.storage_path]);

  const download = async () => {
    const { data, error } = await supabase.storage.from('clips')
      .createSignedUrl(clip.storage_path, 60, { download: `${safeName(clip.title)}.mp4` });
    if (error) return alert(error.message);
    window.location.href = data.signedUrl;
  };

  const remove = async () => {
    if (!confirm(`Delete the clip "${clip.title}"?`)) return;
    setBusy(true);
    try {
      await deleteClip(clip);
      onRemoved?.(clip.id);
    } catch (err) {
      alert(err.message);
      setBusy(false);
    }
  };

  // A failed clip is queued again as a new job with the same settings.
  const retry = async () => {
    setBusy(true);
    try {
      await createClip({
        video_id: clip.video_id, title: clip.title, start_sec: clip.start_sec,
        end_sec: clip.end_sec, format: clip.format, crop_x: clip.crop_x,
      });
      await deleteClip(clip);
      onRemoved?.(clip.id);
    } catch (err) {
      alert(err.message);
      setBusy(false);
    }
  };

  const pending = clip.status === 'queued' || clip.status === 'processing';
  const shape = clip.format === 'square' ? 'square' : clip.format.startsWith('vertical') ? 'vertical' : 'wide';

  return (
    <article className={`clip-card ${shape}`}>
      <div className="clip-media">
        {clip.status === 'done' && url ? (
          <video src={url} controls preload="metadata" playsInline />
        ) : (
          <div className={`clip-placeholder ${clip.status}`}>
            {pending && <div className="spinner small" />}
            <span>{STATUS_TEXT[clip.status]}</span>
            {clip.status === 'processing' && <span className="small">{Math.round(clip.progress * 100)}%</span>}
          </div>
        )}
      </div>
      <div className="clip-body">
        <div className="clip-title-row">
          <strong className="clip-title" title={clip.title}>{clip.title}</strong>
          <span className={`badge ${clip.status}`}>{STATUS_TEXT[clip.status]}</span>
        </div>
        {showSource && clip.videos && (
          <Link className="muted small source-link" to={`/videos/${clip.video_id}`}>from {clip.videos.title}</Link>
        )}
        <div className="muted small">
          {formatTime(clip.start_sec)} – {formatTime(clip.end_sec)} · {formatLabel(clip.format)}
          {clip.size_bytes ? ` · ${formatBytes(clip.size_bytes)}` : ''} · {timeAgo(clip.created_at)}
        </div>
        {clip.status === 'processing' && (
          <div className="progress thin"><div style={{ width: `${Math.round(clip.progress * 100)}%` }} /></div>
        )}
        {clip.status === 'error' && <p className="error small">{clip.error || 'Rendering failed.'}</p>}
        <div className="clip-actions">
          {clip.status === 'done' && <button className="btn primary small" onClick={download}>Download</button>}
          {clip.status === 'error' && <button className="btn small" disabled={busy} onClick={retry}>Try again</button>}
          <button className="btn ghost small danger" disabled={busy} onClick={remove}>Delete</button>
        </div>
      </div>
    </article>
  );
}
