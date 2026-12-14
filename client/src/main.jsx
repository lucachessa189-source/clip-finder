import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './lib/auth.jsx';
import { WorkspaceProvider } from './lib/workspace.jsx';
import { isConfigured } from './lib/supabase.js';
import SetupNotice from './pages/SetupNotice.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isConfigured ? (
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    ) : (
      <SetupNotice />
    )}
  </StrictMode>,
);
