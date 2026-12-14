import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useClips } from '../lib/useClips.js';
import { useWorkspace } from '../lib/workspace.jsx';
import { useCampaigns } from '../lib/campaigns.js';
import ClipCard from '../components/ClipCard.jsx';

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'done', label: 'Ready', test: (c) => c.status === 'done' },
  { id: 'pending', label: 'In progress', test: (c) => c.status === 'queued' || c.status === 'processing' },
  { id: 'error', label: 'Failed', test: (c) => c.status === 'error' },
];

export default function ClipsPage() {
  const { current } = useWorkspace();
  const { clips, loading, error, setClips } = useClips();
  const { campaigns } = useCampaigns(current.id);
  const [filter, setFilter] = useState('all');
  const [campaign, setCampaign] = useState('any');

  const inCampaign = (c) => campaign === 'any' || (campaign === 'none' ? !c.campaign_id : c.campaign_id === campaign);
  const scoped = clips.filter(inCampaign);
  const shown = scoped.filter(FILTERS.find((f) => f.id === filter).test);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clips</h1>
          <p className="muted">Every clip in {current.name}, newest first.</p>
        </div>
        <div className="head-tools">
          <select value={campaign} onChange={(e) => setCampaign(e.target.value)} aria-label="Filter by campaign">
            <option value="any">All campaigns</option>
            <option value="none">No campaign</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="tabs">
            {FILTERS.map((f) => (
              <button key={f.id} className={`tab ${filter === f.id ? 'active' : ''}`} onClick={() => setFilter(f.id)}>
                {f.label} <span className="count">{scoped.filter(f.test).length}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <div className="spinner" />
      ) : shown.length === 0 ? (
        <p className="empty">
          {clips.length === 0 ? <>No clips yet. <Link to="/">Open a video</Link> to make your first batch.</> : 'Nothing here.'}
        </p>
      ) : (
        <div className="clip-grid">
          {shown.map((c) => (
            <ClipCard key={c.id} clip={c} showSource campaigns={campaigns}
              onChanged={(next) => setClips((list) => list.map((x) => (x.id === next.id ? next : x)))}
              onRemoved={(id) => setClips((list) => list.filter((x) => x.id !== id))} />
          ))}
        </div>
      )}
    </>
  );
}
