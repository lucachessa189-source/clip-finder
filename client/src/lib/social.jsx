import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase.js';
import { useWorkspace } from './workspace.jsx';

/**
 * Linked TikTok / Instagram accounts and the posts Gen Studio makes to them, for the current
 * workspace. One provider loads both and keeps them live, so every clip card can show its
 * posting status without its own subscription.
 */

export const SOCIAL = {
  tiktok: { label: 'TikTok', upload: 'https://www.tiktok.com/tiktokstudio/upload', privacyDraft: true },
  instagram: { label: 'Instagram', upload: 'https://www.instagram.com/', privacyDraft: false },
};

// The account-linking API (server/src/api.js). Same origin by default: app.gen-studio.app/api.
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const SocialContext = createContext(null);

export function SocialProvider({ children }) {
  const { current } = useWorkspace();
  const wsId = current?.id;
  const [accounts, setAccounts] = useState([]);
  const [publications, setPublications] = useState([]);

  const refresh = useCallback(async () => {
    if (!wsId) return;
    const [a, p] = await Promise.all([
      supabase.from('social_accounts').select('*').eq('workspace_id', wsId).order('created_at'),
      supabase.from('publications').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }).limit(1000),
    ]);
    if (!a.error) setAccounts(a.data);
    if (!p.error) setPublications(p.data);
  }, [wsId]);

  useEffect(() => { setAccounts([]); setPublications([]); refresh(); }, [refresh]);

  useEffect(() => {
    if (!wsId) return undefined;
    const channel = supabase
      .channel(`publications-${wsId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'publications', filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setPublications((list) => list.map((x) => (x.id === payload.new.id ? { ...x, ...payload.new } : x)));
          } else refresh();
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [wsId, refresh]);

  // Fallback poll while anything is still on its way out.
  const pending = publications.some((p) => p.status === 'queued' || p.status === 'publishing');
  useEffect(() => {
    if (!pending) return undefined;
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }, [pending, refresh]);

  const value = useMemo(() => ({ accounts, publications, refresh, setPublications }), [accounts, publications, refresh]);
  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export const useSocial = () => useContext(SocialContext);

export const connectedAccounts = (accounts) => accounts.filter((a) => a.status === 'connected');
export const accountLabel = (a) => `${SOCIAL[a.platform]?.label ?? a.platform} ${a.username}`;

/** Starts linking an account: the server returns the platform's sign-in page. */
export async function connectAccount(workspaceId, platform, navigate) {
  if (import.meta.env.MODE === 'demo') {
    const { demoSocial } = await import('./supabase.js');
    demoSocial.connect(workspaceId, platform);
    navigate?.(`/accounts?connected=${platform}`);
    return;
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in again first.');
  let res;
  try {
    res = await fetch(`${API_URL}/api/social/connect`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspace_id: workspaceId, platform }),
    });
  } catch {
    throw new Error('Could not reach the Gen Studio server. Is it running?');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `The server said ${res.status}.`);
  window.location.assign(body.url);
}

/** Is the linking server up, and which platforms is it set up for? */
export async function serverStatus() {
  if (import.meta.env.MODE === 'demo') return (await import('./supabase.js')).demoSocial.status();
  try {
    const res = await fetch(`${API_URL}/api/health`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function unlinkAccount(id) {
  const { error } = await supabase.from('social_accounts').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Queues posts: every clip to every chosen account. The server posts each one as soon as its
 * clip has rendered. Pairs that are already queued or posted are skipped.
 */
export async function queuePosts({ workspaceId, userId, clipIds, accountIds, caption, captionFor, privacy, existing = [] }) {
  const rows = [];
  for (const clipId of clipIds) {
    for (const accountId of accountIds) {
      if (existing.some((p) => p.clip_id === clipId && p.account_id === accountId)) continue;
      rows.push({
        workspace_id: workspaceId, clip_id: clipId, account_id: accountId, created_by: userId,
        caption: ((captionFor ? captionFor(clipId) : caption) || '').slice(0, 2200), privacy,
      });
    }
  }
  if (!rows.length) return [];
  const { data, error } = await supabase.from('publications').insert(rows).select();
  if (error) throw error;
  return data;
}

export async function removePost(id) {
  const { error } = await supabase.from('publications').delete().eq('id', id);
  if (error) throw error;
}
