import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { signedUrls } from '../lib/upload.js';
import { formatBytes, formatTime, timeAgo } from '../lib/format.js';
import UploadZone from '../components/UploadZone.jsx';

/** Deletes a video's files (source, thumbnail, rendered clips) and its row. */
async function deleteVideo(userId, video) {
  const folder = `${userId}/${video.id}`;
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
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [thumbs, setThumbs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('videos')
        .select('*, clips(count)')
        .order('created_at', { ascending: false });
      if (err) { setError(err.message); setLoading(false); return; }
      setVideos(data);
      setLoading(false);
      try {
        setThumbs(await signedUrls('videos', data.map((v) => v.thumb_path)));
      } catch { /* thumbnails are optional */ }
    })();
  }, []);

  const remove = async (video) => {
    if (!confirm(`Delete "${video.title}" and all of its clips? This cannot be undone.`)) return;
    try {
      await deleteVideo(user.id, video);
      setVideos((list) => list.filter((v) => v.id !== video.id));
    } catch (err) {
      alert(`Could not delete: ${err.message}`);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Your videos</h1>
          <p className="muted">Upload a long video, then open it to cut clips.</p>
        </div>
      </div>

      <UploadZone onUploaded={(v) => navigate(`/videos/${v.id}`)} />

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
                <button className="btn ghost small danger" onClick={() => remove(v)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
