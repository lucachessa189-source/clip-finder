import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { useAuth } from './auth.jsx';

/**
 * Loads the user's clips (optionally for one video) and keeps them current:
 * Realtime pushes status changes, and a poll runs as a fallback while any
 * clip is still waiting or rendering.
 */
export function useClips(videoId) {
  const { user } = useAuth();
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    let query = supabase
      .from('clips')
      .select('*, videos(title)')
      .order('created_at', { ascending: false });
    if (videoId) query = query.eq('video_id', videoId);
    const { data, error: err } = await query;
    if (err) setError(err.message);
    else { setClips(data); setError(''); }
    setLoading(false);
  }, [videoId]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!user) return undefined;
    const channel = supabase
      .channel(`clips-${user.id}-${videoId ?? 'all'}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'clips', filter: `user_id=eq.${user.id}` },
        (payload) => {
          // Merge progress updates in place; reload for inserts and deletes.
          if (payload.eventType === 'UPDATE') {
            setClips((list) => list.map((c) => (c.id === payload.new.id ? { ...c, ...payload.new } : c)));
          } else {
            refresh();
          }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, videoId, refresh]);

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

/** Queues a new clip. */
export async function createClip(fields) {
  const { data, error } = await supabase.from('clips').insert(fields).select('*, videos(title)').single();
  if (error) throw error;
  return data;
}
