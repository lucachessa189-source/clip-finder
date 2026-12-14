import { useState, type FormEvent } from 'react';
import { FOUNDING } from '../config';

const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;

const ROLES = [
  { value: 'clipper', label: 'I clip campaigns myself' },
  { value: 'agency', label: 'I run a clipping agency or team' },
  { value: 'creator', label: 'I hire clippers for my content' },
  { value: 'other', label: 'Something else' },
];

const VOLUMES = [
  { value: '0-50', label: 'Under 50' },
  { value: '50-200', label: '50 to 200' },
  { value: '200-1000', label: '200 to 1,000' },
  { value: '1000+', label: 'Over 1,000' },
];

type Status = 'idle' | 'sending' | 'done' | 'error';

/** Where the visitor came from, for working out which channels bring sign-ups. */
function attribution() {
  const params = new URLSearchParams(window.location.search);
  const utm = ['utm_source', 'utm_medium', 'utm_campaign']
    .map((k) => params.get(k))
    .filter(Boolean)
    .join(' / ');
  return {
    source: (utm || null)?.slice(0, 200) ?? null,
    referrer: document.referrer ? document.referrer.slice(0, 500) : null,
  };
}

export default function WaitlistForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // Bots fill every field, people never see this one.
    if (form.get('website')) {
      setStatus('done');
      return;
    }
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setStatus('error');
      setError('The waitlist is not connected yet. Please email us instead.');
      return;
    }

    setStatus('sending');
    setError('');
    const row = {
      email: String(form.get('email') || '').trim().toLowerCase(),
      role: form.get('role'),
      clips_per_month: form.get('volume') || null,
      platforms: String(form.get('platforms') || '').trim().slice(0, 200) || null,
      pain: String(form.get('pain') || '').trim().slice(0, 1000) || null,
      founding_interest: form.get('founding') === 'on',
      interview_ok: form.get('interview') === 'on',
      ...attribution(),
    };

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/waitlist`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(row),
      });
      // 409 means this email is already on the list, which is fine.
      if (res.ok || res.status === 409) {
        setStatus('done');
        (window as any).plausible?.('Waitlist', { props: { role: row.role, founding: row.founding_interest } });
        return;
      }
      throw new Error(`Status ${res.status}`);
    } catch {
      setStatus('error');
      setError('Something went wrong. Please try again in a moment.');
    }
  };

  if (status === 'done') {
    return (
      <div className="form-card success" role="status">
        <h3>You are on the list</h3>
        <p className="muted">
          Thanks. We will email you when your beta access is ready. If you said yes to a call, expect a short email
          from the founder to find a time.
        </p>
      </div>
    );
  }

  return (
    <form className="form-card" onSubmit={submit} noValidate={false}>
      <label>
        Email
        <input type="email" name="email" required autoComplete="email" placeholder="you@example.com" maxLength={254} />
      </label>

      <label>
        What describes you best?
        <select name="role" required defaultValue="">
          <option value="" disabled>Choose one</option>
          {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </label>

      <div className="form-row">
        <label>
          Clips you post a month
          <select name="volume" defaultValue="">
            <option value="">Prefer not to say</option>
            {VOLUMES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
        </label>
        <label>
          Where you clip for
          <input name="platforms" placeholder="e.g. Whop, Content Rewards" maxLength={200} />
        </label>
      </div>

      <label>
        What slows your clipping down most? <span className="muted">(optional)</span>
        <textarea name="pain" rows={3} maxLength={1000} placeholder="The part of your workflow you would happily pay to fix" />
      </label>

      <label className="check">
        <input type="checkbox" name="founding" />
        <span>I would pay ${FOUNDING.price}/month to lock in founding pricing</span>
      </label>
      <label className="check">
        <input type="checkbox" name="interview" />
        <span>I am happy to do a 15-minute call about how I clip</span>
      </label>

      {/* Honeypot: hidden from people, filled in by bots. */}
      <label className="hp" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      {status === 'error' && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary wide" disabled={status === 'sending'}>
        {status === 'sending' ? 'Joining…' : 'Join the waitlist'}
      </button>
      <p className="muted small">
        We only use your email to contact you about Gen Studio. See the <a href="/privacy">privacy policy</a>.
      </p>
    </form>
  );
}
