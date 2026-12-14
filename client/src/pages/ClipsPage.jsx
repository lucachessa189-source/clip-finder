import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useClips } from '../lib/useClips.js';
import ClipCard from '../components/ClipCard.jsx';

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'done', label: 'Ready', test: (c) => c.status === 'done' },
  { id: 'pending', label: 'In progress', test: (c) => c.status === 'queued' || c.status === 'processing' },
  { id: 'error', label: 'Failed', test: (c) => c.status === 'error' },
];

export default function ClipsPage() {
  const { clips, loading, error, setClips } = useClips();
  const [filter, setFilter] = useState('all');
  const shown = clips.filter(FILTERS.find((f) => f.id === filter).test);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My clips</h1>
          <p className="muted">Every clip you have made, newest first.</p>
        </div>
        <div className="tabs">
          {FILTERS.map((f) => (
            <button key={f.id} className={`tab ${filter === f.id ? 'active' : ''}`} onClick={() => setFilter(f.id)}>
              {f.label} <span className="count">{clips.filter(f.test).length}</span>
            </button>
          ))}
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <div className="spinner" />
      ) : shown.length === 0 ? (
        <p className="empty">
          {clips.length === 0 ? <>No clips yet. <Link to="/">Open a video</Link> to make your first one.</> : 'Nothing here.'}
        </p>
      ) : (
        <div className="clip-grid">
          {shown.map((c) => (
            <ClipCard key={c.id} clip={c} showSource
              onRemoved={(id) => setClips((list) => list.filter((x) => x.id !== id))} />
          ))}
        </div>
      )}
    </>
  );
}
