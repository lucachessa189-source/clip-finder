import { Link } from 'react-router-dom';
import { SOCIAL, connectedAccounts, useSocial } from '../lib/social.jsx';

/**
 * "Post to" picker: which linked accounts a clip goes to, the caption and the privacy.
 * value = { accountIds: [], caption: '', privacy: 'public' }
 */
export default function PostTargets({ value, onChange, captionPlaceholder, compact }) {
  const { accounts } = useSocial();
  const linked = connectedAccounts(accounts);
  const set = (patch) => onChange({ ...value, ...patch });
  const toggle = (id) => set({
    accountIds: value.accountIds.includes(id) ? value.accountIds.filter((x) => x !== id) : [...value.accountIds, id],
  });
  const chosen = linked.filter((a) => value.accountIds.includes(a.id));
  const tiktokOnly = chosen.length > 0 && chosen.every((a) => a.platform === 'tiktok');

  if (linked.length === 0) {
    return (
      <div className="post-targets empty">
        <span className="len-label">Post to</span>
        <p className="muted small">
          <Link to="/accounts">Link your TikTok or Instagram</Link> to post clips straight from Gen Studio.
          You can always download a clip and post it yourself.
        </p>
      </div>
    );
  }

  return (
    <div className={`post-targets ${compact ? 'compact' : ''}`}>
      <span className="len-label">Post to</span>
      <div className="chips">
        {linked.map((a) => (
          <label key={a.id} className={`chip account ${value.accountIds.includes(a.id) ? 'on' : ''}`}>
            <input type="checkbox" checked={value.accountIds.includes(a.id)} onChange={() => toggle(a.id)} />
            <span className={`pf pf-${a.platform}`} aria-hidden>{a.platform === 'tiktok' ? 'TT' : 'IG'}</span>
            {a.username}
          </label>
        ))}
      </div>
      {value.accountIds.length > 0 && (
        <>
          <label className="small-label">
            Caption
            <textarea rows={compact ? 2 : 3} maxLength={2200} value={value.caption}
              placeholder={captionPlaceholder || 'Caption and hashtags (the clip title if left empty)'}
              onChange={(e) => set({ caption: e.target.value })} />
          </label>
          <label className="small-label">
            Visibility
            <select value={value.privacy} onChange={(e) => set({ privacy: e.target.value })}>
              <option value="public">Public</option>
              <option value="private">Private (only me)</option>
              {tiktokOnly && <option value="draft">TikTok draft: finish it in the TikTok app</option>}
            </select>
          </label>
          <p className="muted small">
            Posts go out as soon as each clip finishes rendering, and show up in your campaign tracker.
          </p>
        </>
      )}
      {chosen.some((a) => a.platform === 'tiktok') && value.privacy !== 'draft' && (
        <p className="muted small">{SOCIAL.tiktok.label} keeps posts private until Gen Studio’s app is approved by TikTok.</p>
      )}
    </div>
  );
}

export const EMPTY_TARGETS = { accountIds: [], caption: '', privacy: 'public' };
