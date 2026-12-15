import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './lib/auth.jsx';
import { WorkspaceProvider } from './lib/workspace.jsx';
import { isConfigured } from './lib/supabase.js';
import SetupNotice from './pages/SetupNotice.jsx';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';

// The demo build runs inside a viewer frame, where the address bar can't be used for routes.
const Router = import.meta.env.VITE_DEMO ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isConfigured ? (
      <AuthProvider>
        <WorkspaceProvider>
          <Router>
            <App />
          </Router>
        </WorkspaceProvider>
      </AuthProvider>
    ) : (
      <SetupNotice />
    )}
  </StrictMode>,
);
