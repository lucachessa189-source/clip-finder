import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { useAuth } from './auth.jsx';
import { store } from './store.js';

const WorkspaceContext = createContext(null);
const STORE_KEY = 'gs.workspace';

/**
 * Loads the workspaces the user belongs to. On first sign-in, bootstrap() accepts any
 * pending invites and creates a personal workspace, so there is always at least one.
 */
export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [currentId, setCurrentId] = useState(() => store.get(STORE_KEY));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!user) return;
    const { error: bootErr } = await supabase.rpc('bootstrap');
    if (bootErr) { setError(bootErr.message); setLoading(false); return; }
    const { data, error: err } = await supabase
      .from('workspace_members')
      .select('role, workspaces(id, name, created_at)')
      .eq('user_id', user.id);
    if (err) { setError(err.message); setLoading(false); return; }
    const list = data
      .filter((m) => m.workspaces)
      .map((m) => ({ ...m.workspaces, role: m.role }))
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    setWorkspaces(list);
    setCurrentId((id) => (list.some((w) => w.id === id) ? id : list[0]?.id ?? null));
    setError('');
    setLoading(false);
  }, [user]);

  useEffect(() => { setLoading(true); reload(); }, [reload]);
  useEffect(() => { if (currentId) store.set(STORE_KEY, currentId); }, [currentId]);

  const createWorkspace = async (name) => {
    const { data, error: err } = await supabase.rpc('create_workspace', { ws_name: name });
    if (err) throw err;
    await reload();
    setCurrentId(data);
    return data;
  };

  const current = workspaces.find((w) => w.id === currentId) ?? null;
  const value = {
    workspaces, current, loading, error, reload, createWorkspace,
    setCurrent: setCurrentId,
    isAdmin: current?.role === 'owner' || current?.role === 'admin',
  };
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export const useWorkspace = () => useContext(WorkspaceContext);
