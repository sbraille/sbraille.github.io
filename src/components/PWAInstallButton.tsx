import React, { useState, useEffect } from 'react';
import { Download, RefreshCw, Share, X, CheckCircle2, Smartphone, Monitor, Copy, Check, HardDriveDownload, Loader2, Keyboard } from 'lucide-react';
import { usePWAInstall, getPlatformInstallGuide } from '../hooks/usePWAInstall';
import { screenReader } from '../utils/screenReaderAssistant';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = () => {
  return null;
};

const _UnusedPWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const {
    isInstallable,
    isInstalled,
    platform,
    isBrailleNotetaker,
    detectedNotetakerName,
    isEmbeddedWebView,
    isAndroidWebView,
    isIframe,
    install,
    saveOfflineAppCache,
    needRefresh,
    latestReleasePKT,
    applyOfflineUpdate
  } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [offlineState, setOfflineState] = useState<{ busy: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!showInstallGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowInstallGuide(false);
        screenReader.announce('Closed install instructions dialog', 'polite');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showInstallGuide]);

  // If already installed as a standalone offline app:
  // Show a prominent Update Ready button when a new offline build is waiting; otherwise keep header clean.
  if (isInstalled) {
    if (!needRefresh) return null;
    return (
      <button
        type="button"
        onClick={() => {
          screenReader.announce(
            `Applying latest SBraille offline update from ${latestReleasePKT} and reloading`,
            'assertive'
          );
          void applyOfflineUpdate();
        }}
        aria-label={`New SBraille offline update ready (latest updated ${latestReleasePKT}). Activate to apply update and reload.`}
        title={`Latest SBraille update: ${latestReleasePKT}`}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-amber-200 text-slate-950 font-bold text-xs sm:text-sm transition min-h-[48px] cursor-pointer shadow-sm whitespace-nowrap"
      >
        <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Update' : 'Update Ready'}</span>
      </button>
    );
  }

  const guide = getPlatformInstallGuide(platform, {
    isBrailleNotetaker,
    detectedNotetakerName,
    isEmbeddedWebView,
    isAndroidWebView,
    isIframe
  });

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        screenReader.announce('SBraille app installed successfully for offline use', 'assertive');
      } else if (outcome === 'unavailable') {
        setShowInstallGuide(true);
        screenReader.announce(`Opened ${guide.heading} instructions`, 'polite');
      } else {
        screenReader.announce('App installation dismissed', 'polite');
      }
      return;
    }

    // Native browser install prompt not available on this device/browser (BrailleNote KeyWeb, WebView, iOS, Safari, Firefox, iframe, etc.)
    // Always open accessible step-by-step device instructions so Install works on EVERY device!
    setShowInstallGuide(true);
    screenReader.announce(`Opened ${guide.heading} instructions`, 'polite');
  };

  const handleCopyAppLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin + '/' : '';
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('textarea');
        el.value = url;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setLinkCopied(true);
      screenReader.announce('SBraille link copied. Open Google Chrome or Edge and paste it to install.', 'assertive');
      window.setTimeout(() => setLinkCopied(false), 3000);
    } catch {
      screenReader.announce(`Copy failed. Please manually visit ${url} in Chrome or Edge.`, 'assertive');
    }
  };

  const handleSaveOfflineNow = async () => {
    setOfflineState({ busy: true, message: 'Saving SBraille for offline use...' });
    const res = await saveOfflineAppCache((_pct, msg) => {
      setOfflineState({ busy: true, message: msg });
    });
    const doneMsg = res.ok
      ? `Saved ${res.saved}/${res.total} core app files for offline use on this device.`
      : 'Offline caching is unavailable in this browser view.';
    setOfflineState({ busy: false, message: doneMsg });
    screenReader.announce(doneMsg, 'assertive');
  };

  const isMobilePlatform = platform === 'ios' || platform === 'android' || isBrailleNotetaker;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          void handleInstallClick();
        }}
        aria-label="Install SBraille App for offline use on this device"
        title="Install SBraille App (Offline Ready — works on BrailleNote Touch Plus, phones & PCs)"
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-200 text-slate-950 font-extrabold text-xs sm:text-sm transition min-h-[48px] cursor-pointer shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sbraille-install-guide-title"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="bg-slate-900 border-2 border-emerald-400/80 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                  {isMobilePlatform ? (
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Monitor className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h2 id="sbraille-install-guide-title" className="text-base sm:text-lg font-bold text-white leading-tight">
                    {guide.heading}
                  </h2>
                  <p className="text-xs text-emerald-300 font-medium mt-0.5">
                    {isEmbeddedWebView
                      ? 'Built-in browser detected — follow steps below to pin offline'
                      : 'Works offline once saved on your device'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                aria-label="Close install instructions"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{guide.summary}</p>

            {/* Quick actions for Braille displays / KeyWeb / WebView users */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyAppLink()}
                className="flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
              >
                {linkCopied ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{linkCopied ? 'Link Copied!' : 'Copy Link for Chrome'}</span>
              </button>

              <button
                type="button"
                disabled={Boolean(offlineState?.busy)}
                onClick={() => void handleSaveOfflineNow()}
                className="flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-50 border border-amber-400/60 text-amber-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
              >
                {offlineState?.busy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <HardDriveDownload className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>Save Offline Now</span>
              </button>
            </div>

            {offlineState && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-semibold text-emerald-300 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
              >
                {offlineState.message}
              </p>
            )}

            <ol className="space-y-2.5 text-sm text-slate-100">
              {guide.steps.map((step, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                >
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">
                    {platform === 'ios' && index === 1 ? (
                      <>
                        Tap the <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-sky-300" aria-hidden="true" />{' '}
                        {step.replace(/^Tap the /, '')}
                      </>
                    ) : (
                      step
                    )}
                  </span>
                </li>
              ))}
            </ol>

            {guide.brailleTip && (
              <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 text-xs text-sky-200 flex items-start gap-2 leading-relaxed">
                <Keyboard className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{guide.brailleTip}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                Offline files saved in browser
              </span>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm min-h-[44px] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
