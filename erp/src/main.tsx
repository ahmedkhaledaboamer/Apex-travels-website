import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from './i18n';
import { AuthProvider, useAuth } from './lib/auth';
import { Login } from './pages/Login';
import { StoreProvider } from './store';
import { ToastProvider } from './components/ui';
import './index.css';

/** The ERP after sign-in; the login page before. */
function Root() {
  const { user } = useAuth();
  return user ? <App /> : <Login />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <StoreProvider>
        <AuthProvider>
          <ToastProvider>
            <Root />
          </ToastProvider>
        </AuthProvider>
      </StoreProvider>
    </I18nProvider>
  </React.StrictMode>
);
