import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useWorkspace } from '../lib/workspace.jsx';
import { fileExtension, readVideoFile, resumableUpload } from '../lib/upload.js';
import { formatBytes } from '../lib/format.js';

const isVideo = (f) => f.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(f.name);

/**
 * Drag-and-drop upload for one or many videos. Files upload one after another into the
 * current workspace. Calls onUploaded(videoRow, { single }) as each one is ready.
 */
export default function UploadZone({ onUploaded }) {
  const { session } = useAuth();
  const { current } = useWorkspace();
  const inputRef = useRef(null);
  const cancelled = useRef(false);
  const [dragging, setDragging] = useState(false);
  // Each item: { key, name, size, stage, progress, error }
  const [queue, setQueue] = useState([]);
  const [active, setActive] = useState(null); // { abort }
  const [error, setError] = useState('');

  const update = (key, patch) => setQueue((q) => q.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  const uploadOne = async (file, key) => {
    const videoId = crypto.randomUUID();
    const folder = `${current.id}/${videoId}`;
    const sourcePath = `${folder}/source.${fileExtension(file.name)}`;
    const thumbPath = `${folder}/thumb.jpg`;
    let uploaded = false;
    try {
      update(key, { stage: 'Reading video…' });
      const meta = await readVideoFile(file);
      const upload = resumableUpload({
        file, bucket: 'videos', path: sourcePath, accessToken: session.access_token,
        onProgress: (p) => update(key, { progress: p }),
      });
      update(key, { stage: 'Uploading' });
      setActive({ abort: upload.abort });
      await upload.promise;
      uploaded = true;
      setActive(null);

      update(key, { stage: 'Finishing…', progress: 1 });
      if (meta.thumb) {
        await supabase.storage.from('videos').upload(thumbPath, meta.thumb, { contentType: 'image/jpeg' });
      }
      const { data, error: err } = await supabase.from('videos').insert({
        id: videoId,
        workspace_id: current.id,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 200) || 'Untitled video',
        storage_path: sourcePath,
        thumb_path: meta.thumb ? thumbPath : null,
        duration: meta.duration,
        width: meta.width,
        height: meta.height,
        size_bytes: file.size,
      }).select().single();
      if (err) throw err;
      update(key, { stage: 'Done' });
      return data;
    } catch (err) {
      setActive(null);
      if (uploaded) await supabase.storage.from('videos').remove([sourcePath, thumbPath]);
      update(key, { stage: 'Failed', error: cancelled.current ? 'Cancelled' : (err.message || String(err)) });
      return null;
    }
  };

  const start = async (fileList) => {
    const files = [...(fileList || [])];
    if (!files.length) return;
    const good = files.filter(isVideo);
    setError(good.length < files.length ? `${files.length - good.length} file(s) skipped: not a video.` : '');
    if (!good.length) return;
    cancelled.current = false;
    const items = good.map((f) => ({ key: crypto.randomUUID(), name: f.name, size: f.size, stage: 'Waiting', progress: 0 }));
    setQueue(items);
    for (let i = 0; i < good.length; i++) {
      if (cancelled.current) { update(items[i].key, { stage: 'Failed', error: 'Cancelled' }); continue; }
      const row = await uploadOne(good[i], items[i].key);
      if (row) onUploaded?.(row, { single: good.length === 1 });
    }
    // Keep failures on screen; clear the list when everything went through.
    setQueue((q) => (q.some((it) => it.error) ? q : []));
  };

  const cancelAll = () => { cancelled.current = true; active?.abort(); };
  const busy = queue.some((it) => !['Done', 'Failed'].includes(it.stage));

  if (queue.length) {
    const done = queue.filter((it) => it.stage === 'Done').length;
    return (
      <div className="upload-zone busy">
        <div className="upload-status">
          <strong>{busy ? `Uploading ${Math.min(done + 1, queue.length)} of ${queue.length}` : 'Uploads finished'}</strong>
          {busy
            ? <button className="btn ghost small" onClick={cancelAll}>Cancel</button>
            : <button className="btn ghost small" onClick={() => setQueue([])}>Close</button>}
        </div>
        <ul className="upload-list">
          {queue.map((it) => (
            <li key={it.key}>
              <div className="upload-file">
                <span className="truncate">{it.name}</span>
                <span className="muted small">
                  {it.error ? <span className="error small">{it.error}</span>
                    : <>{it.stage}{it.stage === 'Uploading' ? ` ${Math.round(it.progress * 100)}%` : ''} · {formatBytes(it.size)}</>}
                </span>
              </div>
              <div className="progress thin"><div style={{ width: `${Math.round(it.progress * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div
      className={`upload-zone ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); start(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="video/*" multiple hidden
        onChange={(e) => { start(e.target.files); e.target.value = ''; }} />
      <div className="upload-icon" aria-hidden>⤒</div>
      <strong>Drop videos here, or click to choose</strong>
      <span className="muted small">Pick several at once. MP4, MOV or WebM; large files upload in resumable chunks.</span>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
