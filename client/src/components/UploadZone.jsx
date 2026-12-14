import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { fileExtension, readVideoFile, resumableUpload } from '../lib/upload.js';
import { formatBytes } from '../lib/format.js';

/** Drag-and-drop upload. Calls onUploaded(videoRow) when a video is ready. */
export default function UploadZone({ onUploaded }) {
  const { session, user } = useAuth();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [job, setJob] = useState(null); // { name, size, stage, progress, abort }
  const [error, setError] = useState('');

  const start = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name)) {
      setError('That does not look like a video file.');
      return;
    }
    setError('');
    setJob({ name: file.name, size: file.size, stage: 'Reading video…', progress: 0 });

    const videoId = crypto.randomUUID();
    const folder = `${user.id}/${videoId}`;
    const sourcePath = `${folder}/source.${fileExtension(file.name)}`;
    const thumbPath = `${folder}/thumb.jpg`;
    let uploaded = false;

    try {
      const meta = await readVideoFile(file);

      const upload = resumableUpload({
        file,
        bucket: 'videos',
        path: sourcePath,
        accessToken: session.access_token,
        onProgress: (p) => setJob((j) => j && { ...j, progress: p }),
      });
      setJob((j) => ({ ...j, stage: 'Uploading', abort: upload.abort }));
      await upload.promise;
      uploaded = true;

      setJob((j) => ({ ...j, stage: 'Finishing…', abort: null }));
      if (meta.thumb) {
        await supabase.storage.from('videos').upload(thumbPath, meta.thumb, { contentType: 'image/jpeg' });
      }
      const { data, error: err } = await supabase.from('videos').insert({
        id: videoId,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 200) || 'Untitled video',
        storage_path: sourcePath,
        thumb_path: meta.thumb ? thumbPath : null,
        duration: meta.duration,
        width: meta.width,
        height: meta.height,
        size_bytes: file.size,
      }).select().single();
      if (err) throw err;
      setJob(null);
      onUploaded?.(data);
    } catch (err) {
      if (uploaded) await supabase.storage.from('videos').remove([sourcePath, thumbPath]);
      setJob(null);
      setError(err.message || String(err));
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    start(e.dataTransfer.files?.[0]);
  };

  if (job) {
    return (
      <div className="upload-zone busy">
        <div className="upload-file">
          <strong>{job.name}</strong>
          <span className="muted small">{formatBytes(job.size)}</span>
        </div>
        <div className="progress"><div style={{ width: `${Math.round(job.progress * 100)}%` }} /></div>
        <div className="upload-status">
          <span className="muted small">
            {job.stage}{job.stage === 'Uploading' ? ` ${Math.round(job.progress * 100)}%` : ''}
          </span>
          {job.abort && (
            <button className="btn ghost small" onClick={() => { job.abort(); setJob(null); }}>Cancel</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`upload-zone ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="video/*" hidden
        onChange={(e) => { start(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="upload-icon" aria-hidden>⤒</div>
      <strong>Drop a video here, or click to choose one</strong>
      <span className="muted small">MP4, MOV or WebM. Large files upload in resumable chunks.</span>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
