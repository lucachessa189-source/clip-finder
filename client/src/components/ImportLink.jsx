import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useWorkspace } from '../lib/workspace.jsx';

const YOUTUBE = /^https:\/\/([a-z0-9-]+\.)?(youtube\.com|youtu\.be)\//i;

/** Pulls YouTube links out of pasted text: one or many, with or without https://. */
export function parseLinks(text) {
  const found = [];
  for (let word of String(text).split(/[\s,]+/)) {
    word = word.trim().replace(/^http:\/\//i, 'https://');
    if (!word) continue;
    if (!/^https:\/\//i.test(word)) word = `https://${word}`;
    if (YOUTUBE.test(word) && word.length <= 500 && !found.includes(word)) found.push(word);
  }
  return found;
}

const STATE = { queued: 'Waiting', downloading: 'Downloading' };

/**
 * Paste YouTube links instead of uploading files. The server downloads each video into the
 * workspace; it then shows up in the list like any upload. Calls onImported() when one is ready.
 */
export default function ImportLink({ onImported }) {
  const { current } = useWorkspace();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [jobs, setJobs] = useState([]);
  const waiting = useRef(new Set()); // ids still on their way
  const notify = useRef(onImported);
  notify.current = onImported;

  // Lists imports that are not finished. One that was waiting and has left the list is done.
  const load = useCallback(async () => {
    const { data } = await supabase.from('video_imports').select('*')
      .eq('workspace_id', current.id).neq('status', 'done').order('created_at', { ascending: false }).limit(50);
    if (!data) return;
    const still = new Set(data.filter((j) => j.status !== 'failed').map((j) => j.id));
    if ([...waiting.current].some((id) => !still.has(id))) notify.current?.();
    waiting.current = still;
    setJobs(data);
  }, [current.id]);

  useEffect(() => { setJobs([]); load(); }, [load]);

  // Live progress; a poll as a fallback while anything is still on its way.
  useEffect(() => {
    const channel = supabase
      .channel(`imports-${current.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'video_imports', filter: `workspace_id=eq.${current.id}` },
        () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [current.id, load]);

  const pending = jobs.some((j) => j.status === 'queued' || j.status === 'downloading');
  useEffect(() => {
    if (!pending) return undefined;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [pending, load]);

  const submit = async (e) => {
    e.preventDefault();
    const links = parseLinks(text);
    if (!links.length) { setError('Paste a YouTube link, like https://www.youtube.com/watch?v=…'); return; }
    setBusy(true); setError('');
    const { error: err } = await supabase.from('video_imports')
      .insert(links.map((url) => ({ workspace_id: current.id, url })));
    setBusy(false);
    if (err) {
      setError(/row-level security|policy/i.test(err.message)
        ? 'Too many links are waiting already (20 at a time). Try again once some have finished.'
        : err.message);
      return;
    }
    setText('');
    load();
  };

  const remove = async (job) => {
    waiting.current.delete(job.id);
    await supabase.from('video_imports').delete().eq('id', job.id);
    setJobs((list) => list.filter((j) => j.id !== job.id));
  };

  return (
    <div className="import-link">
      <form onSubmit={submit} className="import-form">
        <span className="import-or" aria-hidden>or</span>
        <input
          type="text" inputMode="url" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Paste a YouTube link (or several)"
          aria-label="YouTube link"
          onPaste={(e) => {
            // Pasting several lines into a one-line box: keep them all.
            const t = e.clipboardData.getData('text');
            if (/\n/.test(t)) { e.preventDefault(); setText((v) => `${v} ${t.replace(/\s+/g, ' ')}`.trim()); }
          }}
        />
        <button className="btn primary" disabled={busy || !text.trim()}>{busy ? 'Adding…' : 'Import'}</button>
      </form>
      {error && <p className="error small">{error}</p>}
      {jobs.length > 0 && (
        <ul className="upload-list import-list">
          {jobs.map((j) => (
            <li key={j.id}>
              <div className="upload-file">
                <span className="truncate">{j.title || j.url}</span>
                <span className="muted small">
                  {j.status === 'failed'
                    ? <><span className="error small">{j.error || 'Failed'}</span>{' '}<button className="link small" onClick={() => remove(j)}>Clear</button></>
                    : <>{STATE[j.status]}{j.status === 'downloading' ? ` ${Math.round(j.progress * 100)}%` : ''}
                      {j.status === 'queued' && <>{' · '}<button className="link small" onClick={() => remove(j)}>Cancel</button></>}</>}
                </span>
              </div>
              {j.status !== 'failed' && <div className="progress thin"><div style={{ width: `${Math.round(j.progress * 100)}%` }} /></div>}
            </li>
          ))}
        </ul>
      )}
      <p className="muted small import-note">
        The server downloads each video for you (up to 4 hours long), then it shows up below ready to clip.
        Only import videos you have the rights to clip, like a campaign’s source videos.
      </p>
    </div>
  );
}
