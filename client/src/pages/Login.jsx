import { useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function Login() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: window.location.origin },
        });
        if (err) throw err;
        if (!data.session) setNotice('Check your email for a link to confirm your account, then sign in.');
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (err) throw err;
        setNotice('If that email has an account, a reset link is on its way.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const titles = { signin: 'Welcome back', signup: 'Create your account', reset: 'Reset your password' };

  return (
    <div className="auth-screen">
      <div className="auth-pitch">
        <div className="brand big"><span className="brand-mark" aria-hidden>&#x25B6;&#xFE0E;</span> Gen Studio</div>
        <h1>The clipping studio for clippers and agencies.</h1>
        <p>Upload long videos, cut a whole batch of clips in one pass, and track the views and
          earnings of every campaign you clip for.</p>
        <ul className="pitch-points">
          <li>Bulk clipping: queue ten clips from one video at once</li>
          <li>9:16 crop, blur fill and square exports</li>
          <li>Campaign tracker for views, posts and earnings</li>
          <li>Shared workspaces for your clipping team</li>
        </ul>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>{titles[mode]}</h2>
        <label>
          Email
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== 'reset' && (
          <label>
            Password
            <input type="password" required minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}
        <button className="btn primary wide" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Sign up' : 'Send reset link'}
        </button>
        <div className="auth-links">
          {mode === 'signin' ? (
            <>
              <button type="button" className="link" onClick={() => setMode('signup')}>Create an account</button>
              <button type="button" className="link" onClick={() => setMode('reset')}>Forgot password?</button>
            </>
          ) : (
            <button type="button" className="link" onClick={() => setMode('signin')}>Back to sign in</button>
          )}
        </div>
      </form>
    </div>
  );
}
