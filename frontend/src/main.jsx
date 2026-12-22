import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { AuthGate } from './components/AuthGate.jsx';

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <AuthGate>{(user, logout) => <App user={user} onLogout={logout} />}</AuthGate>
  </ErrorBoundary>
);
