import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import { useWorkspace } from './lib/workspace.jsx';
import { supabase } from './lib/supabase.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Editor from './pages/Editor.jsx';
import ClipsPage from './pages/ClipsPage.jsx';
import CampaignsPage from './pages/CampaignsPage.jsx';
import CampaignPage from './pages/CampaignPage.jsx';
import TeamPage from './pages/TeamPage.jsx';
import AccountsPage from './pages/AccountsPage.jsx';
import { SocialProvider } from './lib/social.jsx';
import NewPassword from './pages/NewPassword.jsx';

function WorkspaceSwitcher() {
  const { workspaces, current, setCurrent } = useWorkspace();
  const navigate = useNavigate();
  if (!current) return null;
  return (
    <label className="ws-switch" title="Switch workspace">
      <span className="sr-only">Workspace</span>
      <select value={current.id} onChange={(e) => {
        if (e.target.value === '__manage') { navigate('/team'); return; }
        setCurrent(e.target.value);
        navigate('/');
      }}>
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        <option value="__manage">Manage workspaces…</option>
      </select>
    </label>
  );
}

function Shell({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark" aria-hidden>&#x25B6;&#xFE0E;</span> Gen Studio
        </NavLink>
        <WorkspaceSwitcher />
        <nav>
          <NavLink to="/" end>Videos</NavLink>
          <NavLink to="/clips">Clips</NavLink>
          <NavLink to="/campaigns">Campaigns</NavLink>
          <NavLink to="/accounts">Accounts</NavLink>
          <NavLink to="/team">Team</NavLink>
        </nav>
        <div className="topbar-user">
          <span className="muted small hide-narrow">{user.email}</span>
          <button className="btn ghost small" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  const ws = useWorkspace();
  if (loading) return <div className="center-screen"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (ws.error) {
    return <div className="center-screen"><div className="card narrow"><p className="error">{ws.error}</p>
      <button className="btn" onClick={ws.reload}>Try again</button></div></div>;
  }
  if (ws.loading || !ws.current) return <div className="center-screen"><div className="spinner" /></div>;
  // Remount pages when the workspace changes, so nothing from the last one lingers.
  return <SocialProvider key={ws.current.id}><Shell><div>{children}</div></Shell></SocialProvider>;
}

export default function App() {
  const { user, loading, recovering } = useAuth();
  if (recovering) return <NewPassword />;
  return (
    <Routes>
      <Route path="/login" element={!loading && user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/videos/:id" element={<Protected><Editor /></Protected>} />
      <Route path="/clips" element={<Protected><ClipsPage /></Protected>} />
      <Route path="/campaigns" element={<Protected><CampaignsPage /></Protected>} />
      <Route path="/campaigns/:id" element={<Protected><CampaignPage /></Protected>} />
      <Route path="/team" element={<Protected><TeamPage /></Protected>} />
      <Route path="/accounts" element={<Protected><AccountsPage /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
