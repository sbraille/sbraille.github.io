import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { registerPWAUpdateController } from './hooks/usePWAInstall';
import './index.css';

// When running inside the native Android/iOS Capacitor shell, forward relative /api/*
// calls to the live SBraille cloud server so sign-in, daily verification, and sync work natively.
const SBRAILLE_CLOUD_ORIGIN = 'https://ais-pre-e4cqysxmsd7opizot36qx3-370675377750.asia-east1.run.app';
if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  const isCapacitorNative =
    Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) ||
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && !window.location.port);
  if (isCapacitorNative) {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        return originalFetch(`${SBRAILLE_CLOUD_ORIGIN}${input}`, init);
      }
      if (input instanceof URL && input.origin === window.location.origin && input.pathname.startsWith('/api/')) {
        return originalFetch(`${SBRAILLE_CLOUD_ORIGIN}${input.pathname}${input.search}`, init);
      }
      return originalFetch(input, init);
    };
  }
}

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
