import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { registerPWAUpdateController } from './hooks/usePWAInstall';
import './index.css';

// Register Service Worker so SBraille works 100% offline and can check/fetch updates on demand
try {
  const updateSW = registerSW({
    immediate: false,
    onRegisteredSW(_swUrl, registration) {
      registerPWAUpdateController({
        updateSW,
        registration: registration || null,
        offlineReady: true
      });
    },
    onOfflineReady() {
      registerPWAUpdateController({
        updateSW,
        offlineReady: true
      });
    },
    onNeedRefresh() {
      registerPWAUpdateController({
        updateSW,
        needRefresh: true
      });
    }
  });
  registerPWAUpdateController({ updateSW });
} catch {
  // Ignore SW registration failure in unsupported preview frames
}

// Clear stale hash fragments if any exist from older sessions
if (typeof window !== 'undefined' && window.location.hash) {
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    // Ignore restricted history API in sandboxed contexts
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
