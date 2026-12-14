import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useWorkspace } from '../lib/workspace.jsx';
import { formatMoney, formatViews, projectedEarnings, useCampaigns } from '../lib/campaigns.js';

/** The fields shared by the "new campaign" form here and the edit form on a campaign's page. */
export function CampaignFields({ values, onChange }) {
  const set = (k) => (e) => onChange({ ...values, [k]: e.target.value });
  return (
    <>
      <label>
        Name
        <input required maxLength={120} placeholder="e.g. Podcast X: Season 3" value={values.name} onChange={set('name')} />
      </label>
      <div className="field-row">
        <label>
          Where it runs
          <input maxLength={60} placeholder="Content Rewards, Whop, direct deal…" value={values.marketplace} onChange={set('marketplace')} />
        </label>
        <label>
          Pay per 1,000 views (USD)
          <input type="number" min="0" step="0.01" placeholder="e.g. 1.50" value={values.cpm_usd} onChange={set('cpm_usd')} />
        </label>
      </div>
      <label>
        Campaign or brief link
        <input type="url" maxLength={500} placeholder="https://…" value={values.source_url} onChange={set('source_url')} />
      </label>
    </>
  );
}

export const toCampaignRow = (v) => ({
  name: v.name.trim(),
  marketplace: v.marketplace.trim() || null,
  cpm_usd: v.cpm_usd === '' ? null : Number(v.cpm_usd),
  source_url: v.source_url.trim() || null,
});

const EMPTY = { name: '', marketplace: '', cpm_usd: '', source_url: '' };

export default function CampaignsPage() {
  const { current } = useWorkspace();
  const navigate = useNavigate();
  const { campaigns, loading, error } = useCampaigns(current.id);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [show, setShow] = useState('active');

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const { data, error: err } = await supabase.from('campaigns')
      .insert({ ...toCampaignRow(form), workspace_id: current.id }).select('id').single();
    setSaving(false);
    if (err) { setFormError(err.message); return; }
    navigate(`/campaigns/${data.id}`);
  };

  const shown = campaigns.filter((c) => show === 'all' || (show === 'active' ? c.status !== 'ended' : c.status === 'ended'));
  const totals = shown.reduce((t, c) => ({
    views: t.views + Number(c.stats.views),
    earned: t.earned + Number(c.stats.earnings_usd),
    posts: t.posts + Number(c.stats.posts),
  }), { views: 0, earned: 0, posts: 0 });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Campaigns</h1>
          <p className="muted">Track the clips, posts, views and payouts of each campaign you clip for.</p>
        </div>
        {!adding && <button className="btn primary" onClick={() => setAdding(true)}>+ New campaign</button>}
      </div>

      {adding && (
        <form className="card narrow-left" onSubmit={create}>
          <h2>New campaign</h2>
          <CampaignFields values={form} onChange={setForm} />
          {formError && <p className="error">{formError}</p>}
          <div className="button-row">
            <button type="button" className="btn ghost" onClick={() => { setAdding(false); setForm(EMPTY); }}>Cancel</button>
            <button className="btn primary" disabled={saving || !form.name.trim()}>{saving ? 'Saving…' : 'Create campaign'}</button>
          </div>
        </form>
      )}

      <div className="stat-row">
        <div className="stat"><span className="muted small">Views</span><strong>{formatViews(totals.views)}</strong></div>
        <div className="stat"><span className="muted small">Posts</span><strong>{totals.posts}</strong></div>
        <div className="stat"><span className="muted small">Earned</span><strong>{formatMoney(totals.earned)}</strong></div>
        <div className="tabs">
          {['active', 'ended', 'all'].map((k) => (
            <button key={k} className={`tab ${show === k ? 'active' : ''}`} onClick={() => setShow(k)}>
              {k === 'active' ? 'Running' : k === 'ended' ? 'Ended' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? <div className="spinner" /> : shown.length === 0 ? (
        <p className="empty">
          {campaigns.length === 0
            ? 'No campaigns yet. Add the campaigns you clip for, then pick one when you make clips.'
            : 'Nothing here.'}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Campaign</th><th>Status</th><th className="num">CPM</th><th className="num">Clips</th>
                <th className="num">Posts</th><th className="num">Views</th><th className="num">Earned</th>
                <th className="num">At CPM</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const projected = projectedEarnings(c.stats.views, c.cpm_usd);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/campaigns/${c.id}`} className="row-title">{c.name}</Link>
                      {c.marketplace && <div className="muted small">{c.marketplace}</div>}
                    </td>
                    <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                    <td className="num">{c.cpm_usd != null ? formatMoney(c.cpm_usd) : '–'}</td>
                    <td className="num">{c.stats.clips_ready}/{c.stats.clips}</td>
                    <td className="num">{c.stats.posts}</td>
                    <td className="num">{formatViews(c.stats.views)}</td>
                    <td className="num">{formatMoney(c.stats.earnings_usd)}</td>
                    <td className="num muted">{projected != null ? formatMoney(projected) : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
