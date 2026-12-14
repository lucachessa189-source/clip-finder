import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useWorkspace } from '../lib/workspace.jsx';
import { timeAgo } from '../lib/format.js';

const ROLE_TEXT = {
  owner: 'Owner',
  admin: 'Admin: can invite, remove people and delete anything',
  member: 'Member: can upload, clip and log posts',
};

export default function TeamPage() {
  const { user } = useAuth();
  const { current, workspaces, isAdmin, reload, setCurrent, createWorkspace } = useWorkspace();
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [name, setName] = useState(current.name);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const m = await supabase.from('workspace_members').select('*').eq('workspace_id', current.id).order('joined_at');
    if (m.error) { setError(m.error.message); return; }
    setMembers(m.data);
    if (isAdmin) {
      const i = await supabase.from('workspace_invites').select('*').eq('workspace_id', current.id).order('created_at');
      if (!i.error) setInvites(i.data);
    }
  }, [current.id, isAdmin]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    setError(''); setNotice('');
    try {
      const { error: err } = await fn();
      if (err) throw err;
      if (ok) setNotice(ok);
      await load();
      return true;
    } catch (err) {
      setError(err.message?.includes('duplicate') ? 'That email is already invited.' : err.message);
      return false;
    }
  };

  const invite = async (e) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (members.some((m) => m.email === clean)) { setError('That person is already in this workspace.'); return; }
    const ok = await run(() => supabase.from('workspace_invites').insert({ workspace_id: current.id, email: clean, role, invited_by: user.id }),
      `Invited ${clean}. Ask them to sign up or sign in at Gen Studio with that email; they join automatically.`);
    if (ok) setEmail('');
  };

  const rename = (e) => {
    e.preventDefault();
    run(() => supabase.from('workspaces').update({ name: name.trim() }).eq('id', current.id), 'Workspace renamed.').then(reload);
  };

  const leave = async () => {
    if (!confirm(`Leave ${current.name}? You will lose access to its videos and clips.`)) return;
    const { error: err } = await supabase.from('workspace_members').delete().eq('workspace_id', current.id).eq('user_id', user.id);
    if (err) { setError(err.message); return; }
    await reload();
  };

  const deleteWorkspace = async () => {
    const typed = prompt(`This deletes ${current.name} with every video, clip, campaign and post in it. Type the workspace name to confirm.`);
    if (typed !== current.name) return;
    // Remove stored files first; rows go with the workspace.
    for (const bucket of ['videos', 'clips']) {
      const { data: folders } = await supabase.storage.from(bucket).list(current.id, { limit: 1000 });
      for (const f of folders ?? []) {
        const { data: files } = await supabase.storage.from(bucket).list(`${current.id}/${f.name}`, { limit: 1000 });
        if (files?.length) await supabase.storage.from(bucket).remove(files.map((x) => `${current.id}/${f.name}/${x.name}`));
      }
    }
    const { error: err } = await supabase.from('workspaces').delete().eq('id', current.id);
    if (err) { setError(err.message); return; }
    await reload();
  };

  const create = async (e) => {
    e.preventDefault();
    try {
      await createWorkspace(newName.trim());
      setNewName('');
    } catch (err) {
      setError(err.message);
    }
  };

  const isOwner = current.role === 'owner';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Team</h1>
          <p className="muted">Everyone in <strong>{current.name}</strong> shares its videos, clips and campaigns.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <div className="two-col">
        <section className="card">
          <h2>Members <span className="count">{members.length}</span></h2>
          <ul className="member-list">
            {members.map((m) => (
              <li key={m.user_id}>
                <div>
                  <strong>{m.email}</strong>{m.user_id === user.id && <span className="muted small"> (you)</span>}
                  <div className="muted small">Joined {timeAgo(m.joined_at)}</div>
                </div>
                {isAdmin && m.role !== 'owner' && m.user_id !== user.id ? (
                  <div className="member-actions">
                    <select className="mini-select" value={m.role} aria-label={`Role for ${m.email}`}
                      onChange={(e) => run(() => supabase.from('workspace_members').update({ role: e.target.value })
                        .eq('workspace_id', current.id).eq('user_id', m.user_id))}>
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                    <button className="btn ghost small danger" onClick={() => confirm(`Remove ${m.email}?`) && run(() =>
                      supabase.from('workspace_members').delete().eq('workspace_id', current.id).eq('user_id', m.user_id))}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <span className={`badge ${m.role}`} title={ROLE_TEXT[m.role]}>{m.role}</span>
                )}
              </li>
            ))}
            {invites.map((i) => (
              <li key={i.id} className="pending-invite">
                <div>
                  <strong>{i.email}</strong>
                  <div className="muted small">Invited {timeAgo(i.created_at)} as {i.role}; joins when they sign in</div>
                </div>
                <button className="btn ghost small" onClick={() => run(() => supabase.from('workspace_invites').delete().eq('id', i.id))}>
                  Cancel invite
                </button>
              </li>
            ))}
          </ul>

          {isAdmin ? (
            <form className="invite-form" onSubmit={invite}>
              <input type="email" required placeholder="clipper@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
                aria-label="Email to invite" />
              <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button className="btn primary">Invite</button>
            </form>
          ) : (
            <p className="muted small">Only owners and admins can invite people.</p>
          )}
          <p className="muted small">
            Members can upload, clip and log posts. Admins can also invite and remove people and delete anyone's work.
          </p>
        </section>

        <section className="card">
          <h2>Workspace</h2>
          {isAdmin && (
            <form className="inline-form" onSubmit={rename}>
              <label className="grow">
                Name
                <input maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="btn" disabled={!name.trim() || name.trim() === current.name}>Rename</button>
            </form>
          )}

          <h2>Your workspaces</h2>
          <ul className="ws-list">
            {workspaces.map((w) => (
              <li key={w.id}>
                <span>{w.name} <span className="muted small">· {w.role}</span></span>
                {w.id === current.id
                  ? <span className="badge done">current</span>
                  : <button className="btn ghost small" onClick={() => setCurrent(w.id)}>Switch</button>}
              </li>
            ))}
          </ul>
          <form className="inline-form" onSubmit={create}>
            <label className="grow">
              New workspace
              <input maxLength={80} placeholder="e.g. Acme Clipping Agency" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </label>
            <button className="btn" disabled={!newName.trim()}>Create</button>
          </form>

          <div className="danger-zone">
            {isOwner
              ? <button className="btn ghost small danger" onClick={deleteWorkspace}>Delete this workspace</button>
              : <button className="btn ghost small danger" onClick={leave}>Leave this workspace</button>}
          </div>
        </section>
      </div>
    </>
  );
}
