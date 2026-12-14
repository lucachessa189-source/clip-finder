import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase.js';

export const PLATFORMS = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube Shorts' },
  { id: 'instagram', label: 'Instagram Reels' },
  { id: 'x', label: 'X' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'other', label: 'Other' },
];
export const platformLabel = (id) => PLATFORMS.find((p) => p.id === id)?.label ?? id;

export const POST_STATUSES = ['posted', 'submitted', 'approved', 'rejected', 'paid'];
export const CAMPAIGN_STATUSES = ['active', 'paused', 'ended'];

export const formatViews = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
export const formatMoney = (n) => new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' }).format(Number(n) || 0);

/** What the views would pay at the campaign's CPM (pay per 1,000 views). */
export const projectedEarnings = (views, cpm) => (cpm ? (Number(views) / 1000) * Number(cpm) : null);

/** The workspace's campaigns, each with its totals from the campaign_stats view. */
export function useCampaigns(workspaceId) {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    const [c, s] = await Promise.all([
      supabase.from('campaigns').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
      supabase.from('campaign_stats').select('*').eq('workspace_id', workspaceId),
    ]);
    const err = c.error || s.error;
    if (err) setError(err.message);
    else {
      const stats = Object.fromEntries(s.data.map((x) => [x.campaign_id, x]));
      setCampaigns(c.data.map((x) => ({ ...x, stats: stats[x.id] ?? { clips: 0, clips_ready: 0, posts: 0, views: 0, earnings_usd: 0 } })));
      setError('');
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { setLoading(true); refresh(); }, [refresh]);
  return { campaigns, loading, error, refresh };
}
