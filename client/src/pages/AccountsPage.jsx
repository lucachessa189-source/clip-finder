import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../lib/workspace.jsx';
import { SOCIAL, connectAccount, serverStatus, unlinkAccount, useSocial } from '../lib/social.jsx';

const NOTES = {
  tiktok: 'Posts go out from Gen Studio’s TikTok app. Until TikTok approves it, posts are private; you can also send clips to your TikTok drafts and finish them on your phone.',
  instagram: 'Needs an Instagram professional account (Business or Creator). Clips post as Reels.',
};

export default function AccountsPage() {
  const { current, isAdmin } = useWorkspace();
  const { accounts, publications, refresh } = useSocial();
  const location = useLocation();
  const navigate = useNavigate();
  const [server, setServer] = useState(undefined);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const params = new URLSearchParams(location.search);
  const connected = params.get('connected');
  const returnedError = params.get('error');

  useEffect(() => { serverStatus().then(setServer); refresh(); }, [refresh]);

  const connect = async (platform) => {
    setBusy(platform); setError('');
    try {
      await connectAccount(current.id, platform, navigate);
      // Demo builds link instantly instead of leaving for the platform's sign-in page.
      await refresh(); setBusy('');
    } catch (err) { setError(err.message); setBusy(''); }
  };
  const unlink = async (a) => {
    if (!confirm(`Unlink ${a.username}? Posts waiting to go to it are cancelled.`)) return;
    try { await unlinkAccount(a.id); await refresh(); } catch (err) { setError(err.message); }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Accounts</h1>
          <p className="muted">TikTok and Instagram accounts linked to <strong>{current.name}</strong>. Everyone in the workspace can post to them.</p>
        </div>
      </div>

      {connected && (
        <p className="banner ok" role="status">
          {SOCIAL[connected]?.label ?? 'Account'} linked. Pick it under “Post to” when you make clips.
          <button className="link small" onClick={() => navigate('/accounts', { replace: true })}>Dismiss</button>
        </p>
      )}
      {returnedError && (
        <p className="banner err" role="alert">
          {returnedError}
          <button className="link small" onClick={() => navigate('/accounts', { replace: true })}>Dismiss</button>
        </p>
      )}
      {error && <p className="banner err" role="alert">{error}</p>}
      {server === null && (
        <p className="banner" role="note">
          The Gen Studio posting server isn’t reachable, so new accounts can’t be linked right now. You can still download
          clips and post them yourself.
        </p>
      )}

      <div className="accounts-grid">
        {Object.entries(SOCIAL).map(([id, p]) => {
          const mine = accounts.filter((a) => a.platform === id);
          const off = server && server.platforms && !server.platforms[id];
          return (
            <section key={id} className="card account-card">
              <div className="account-head">
                <span className={`pf big pf-${id}`} aria-hidden>{id === 'tiktok' ? 'TT' : 'IG'}</span>
                <h2>{p.label}</h2>
              </div>
              <p className="muted small">{NOTES[id]}</p>
              {mine.length > 0 && (
                <ul className="member-list">
                  {mine.map((a) => {
                    const posts = publications.filter((x) => x.account_id === a.id && x.status === 'published').length;
                    return (
                      <li key={a.id}>
                        <div>
                          <strong>{a.username}</strong>
                          <div className="muted small">{posts} post{posts === 1 ? '' : 's'} from Gen Studio</div>
                        </div>
                        <div className="row-actions">
                          {a.status === 'expired'
                            ? <span className="badge error">Sign-in expired</span>
                            : <span className="badge done">Linked</span>}
                          {isAdmin && a.status === 'expired' && (
                            <button className="btn small" disabled={!!busy || off} onClick={() => connect(id)}>Reconnect</button>
                          )}
                          {isAdmin && <button className="btn ghost small danger" onClick={() => unlink(a)}>Unlink</button>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {isAdmin ? (
                <button className="btn primary" disabled={!!busy || off || server === null} onClick={() => connect(id)}>
                  {busy === id ? 'Opening…' : mine.length ? `Link another ${p.label} account` : `Connect ${p.label}`}
                </button>
              ) : (
                <p className="muted small">Ask a workspace admin to link accounts.</p>
              )}
              {off && <p className="muted small">{p.label} posting isn’t switched on for this server yet.</p>}
            </section>
          );
        })}
      </div>

      <section className="card narrow-left manual-note">
        <h2>Prefer to post yourself?</h2>
        <p className="muted small">
          Every finished clip has <strong>Post → Post it yourself</strong>: download the MP4, copy the caption, open
          TikTok or Instagram, or scan a QR code to get the clip on your phone. Then mark it posted so it counts in your
          campaign tracker.
        </p>
      </section>
    </>
  );
}
