import './index.css';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ConfirmProvider, ToastProvider } from './components/ui';
import { StoreProvider } from './store';

// Apply the saved theme before the first paint (no flash).
const savedTheme = localStorage.getItem('apex-aora:theme');
if (savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches) {
  document.documentElement.classList.add('dark');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StoreProvider>
    <ToastProvider>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </ToastProvider>
  </StoreProvider>
);
