import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useWorkspace } from '../lib/workspace.jsx';
import { signedUrls } from '../lib/upload.js';
import { formatBytes, formatTime, timeAgo } from '../lib/format.js';
import UploadZone from '../components/UploadZone.jsx';
import ImportLink from '../components/ImportLink.jsx';

/** Deletes a video's files (source, thumbnail, rendered clips) and its row. */
async function deleteVideo(video) {
  const folder = `${video.workspace_id}/${video.id}`;
  const { data: clipFiles } = await supabase.storage.from('clips').list(folder, { limit: 1000 });
  if (clipFiles?.length) {
    await supabase.storage.from('clips').remove(clipFiles.map((f) => `${folder}/${f.name}`));
  }
  await supabase.storage.from('videos').remove([video.storage_path, video.thumb_path].filter(Boolean));
  const { error } = await supabase.from('videos').delete().eq('id', video.id);
  if (error) throw error;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { current, isAdmin } = useWorkspace();
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [thumbs, setThumbs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('videos')
        .select('*, clips(count)')
        .eq('workspace_id', current.id)
        .order('created_at', { ascending: false });
      if (err) { setError(err.message); setLoading(false); return; }
      setVideos(data);
      setLoading(false);
      try {
        setThumbs(await signedUrls('videos', data.map((v) => v.thumb_path)));
      } catch { /* thumbnails are optional */ }
    })();
  }, [current.id, reload]);

  const remove = async (video) => {
    if (!confirm(`Delete "${video.title}" and all of its clips? This cannot be undone.`)) return;
    try {
      await deleteVideo(video);
      setVideos((list) => list.filter((v) => v.id !== video.id));
    } catch (err) {
      alert(`Could not delete: ${err.message}`);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Videos</h1>
          <p className="muted">Upload long videos to <strong>{current.name}</strong> or paste a YouTube link, then open one to cut a batch of clips.</p>
        </div>
      </div>

      <UploadZone onUploaded={(v, { single }) => {
        if (single) { navigate(`/videos/${v.id}`); return; }
        setVideos((list) => [{ ...v, clips: [{ count: 0 }] }, ...list]);
        signedUrls('videos', [v.thumb_path]).then((t) => setThumbs((m) => ({ ...m, ...t }))).catch(() => {});
      }} />
      <ImportLink onImported={() => setReload((n) => n + 1)} />

      {error && <p className="error">{error}</p>}
      {loading ? (
        <div className="spinner" />
      ) : videos.length === 0 ? (
        <p className="empty">No videos yet. Your uploads will show up here.</p>
      ) : (
        <div className="grid">
          {videos.map((v) => (
            <article key={v.id} className="video-card">
              <Link to={`/videos/${v.id}`} className="thumb">
                {thumbs[v.thumb_path] ? <img src={thumbs[v.thumb_path]} alt="" /> : <div className="thumb-empty">▶</div>}
                <span className="duration">{formatTime(v.duration, 0)}</span>
              </Link>
              <div className="video-card-body">
                <Link to={`/videos/${v.id}`} className="video-title">{v.title}</Link>
                <div className="muted small">
                  {v.clips?.[0]?.count ?? 0} clips · {formatBytes(v.size_bytes)} · {timeAgo(v.created_at)}
                </div>
              </div>
              <div className="video-card-actions">
                <Link to={`/videos/${v.id}`} className="btn small">Clip it</Link>
                {(isAdmin || v.uploaded_by === user.id) && (
                  <button className="btn ghost small danger" onClick={() => remove(v)}>Delete</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
