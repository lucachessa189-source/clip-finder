import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import { supabase } from './lib/supabase.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Editor from './pages/Editor.jsx';
import ClipsPage from './pages/ClipsPage.jsx';
import NewPassword from './pages/NewPassword.jsx';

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
          <span className="brand-mark" aria-hidden>▶</span> ClipForge
        </NavLink>
        <nav>
          <NavLink to="/" end>Videos</NavLink>
          <NavLink to="/clips">My clips</NavLink>
        </nav>
        <div className="topbar-user">
          <span className="muted small">{user.email}</span>
          <button className="btn ghost small" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Shell>{children}</Shell>;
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
