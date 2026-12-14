import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { useWorkspace } from './workspace.jsx';

const CLIP_SELECT = '*, videos(title), campaigns(name)';

/**
 * Loads the workspace's clips (optionally for one video or campaign) and keeps them current:
 * Realtime pushes status changes, and a poll runs as a fallback while any
 * clip is still waiting or rendering.
 */
export function useClips(videoId, campaignId) {
  const { current } = useWorkspace();
  const wsId = current?.id;
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!wsId) return;
    let query = supabase
      .from('clips')
      .select(CLIP_SELECT)
      .eq('workspace_id', wsId)
      .order('created_at', { ascending: false });
    if (videoId) query = query.eq('video_id', videoId);
    if (campaignId) query = query.eq('campaign_id', campaignId);
    const { data, error: err } = await query;
    if (err) setError(err.message);
    else { setClips(data); setError(''); }
    setLoading(false);
  }, [wsId, videoId, campaignId]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!wsId) return undefined;
    const channel = supabase
      .channel(`clips-${wsId}-${videoId ?? 'all'}-${campaignId ?? 'all'}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'clips', filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          // Merge progress updates in place; reload for inserts and deletes.
          if (payload.eventType === 'UPDATE') {
            setClips((list) => list.map((c) => (c.id === payload.new.id
              ? { ...c, ...payload.new, campaigns: payload.new.campaign_id === c.campaign_id ? c.campaigns : null }
              : c)));
          } else {
            refresh();
          }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [wsId, videoId, campaignId, refresh]);

  const pending = clips.some((c) => c.status === 'queued' || c.status === 'processing');
  useEffect(() => {
    if (!pending) return undefined;
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [pending, refresh]);

  return { clips, loading, error, refresh, setClips };
}

/** Removes a clip's file and row. */
export async function deleteClip(clip) {
  if (clip.storage_path) await supabase.storage.from('clips').remove([clip.storage_path]);
  const { error } = await supabase.from('clips').delete().eq('id', clip.id);
  if (error) throw error;
}

/** Queues one clip, or several at once when given an array (bulk clipping). */
export async function createClip(fields) {
  const many = Array.isArray(fields);
  const { data, error } = await supabase.from('clips').insert(many ? fields : [fields]).select(CLIP_SELECT);
  if (error) throw error;
  return many ? data : data[0];
}

/** Puts a clip in a campaign, or takes it out (null). */
export async function setClipCampaign(clipId, campaignId) {
  const { error } = await supabase.from('clips').update({ campaign_id: campaignId }).eq('id', clipId);
  if (error) throw error;
}
