import { useCallback, useEffect, useRef, useState } from 'react';
import { screenReader } from '../utils/screenReaderAssistant';

const DISMISSED_BUILD_STORAGE_KEY = 'sbraille_v1_dismissed_update_iso';
const BUILD_INFO_URL = 'https://sbraille.github.io/build-info.json';
const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/sbraille/sbraille.github.io/releases/latest';
const DOWNLOADS_PAGE_URL = 'https://sbraille.github.io/downloads.html';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
// Ignore tiny clock/packaging differences between Vite build and release stamp commit
const NEWER_BUILD_THRESHOLD_MS = 5 * 60 * 1000;

export interface AvailableNativeUpdate {
  tag: string;
  builtAtIso: string;
  builtAtLabel: string;
  platformLabel: string;
  downloadUrl: string;
  sizeLabel: string;
}

function detectPlatformDownload(): { label: string; assetName: string; fallbackUrl: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  if (ua.includes('android')) {
    return {
      label: 'Android',
      assetName: 'SBraille-1.0.0-Android.apk',
      fallbackUrl:
        'https://github.com/sbraille/sbraille.github.io/releases/download/v1.0.0/SBraille-1.0.0-Android.apk',
    };
  }
  if (ua.includes('win')) {
    return {
      label: 'Windows',
      assetName: 'SBraille-nsis-1.0.0-Windows.exe',
      fallbackUrl:
        'https://github.com/sbraille/sbraille.github.io/releases/download/v1.0.0/SBraille-nsis-1.0.0-Windows.exe',
    };
  }
  if (ua.includes('linux') && !ua.includes('cros')) {
    return {
      label: 'Linux',
      assetName: 'SBraille-1.0.0-Linux.AppImage',
      fallbackUrl:
        'https://github.com/sbraille/sbraille.github.io/releases/download/v1.0.0/SBraille-1.0.0-Linux.AppImage',
    };
  }
  return {
    label: 'SBraille',
    assetName: '',
    fallbackUrl: DOWNLOADS_PAGE_URL,
  };
}

function isRunningAsInstalledNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
  if (window.location.protocol === 'capacitor:') return true;
  if (window.location.hostname === 'localhost' && !window.location.port) return true;
  // Packaged Electron app serves from http://127.0.0.1:<ephemeral-port>
  if (window.location.hostname === '127.0.0.1' && window.location.port && window.location.port !== '3000') {
    return true;
  }
  return false;
}

function formatPktDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.toLocaleString('en-GB', {
      timeZone: 'Asia/Karachi',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })} PKT`;
  } catch {
    return iso;
  }
}

export function useNativeUpdateCheck(isOnline: boolean): {
  availableUpdate: AvailableNativeUpdate | null;
  dismissUpdate: () => void;
  checkForNativeUpdate: () => Promise<void>;
} {
  const [availableUpdate, setAvailableUpdate] = useState<AvailableNativeUpdate | null>(null);
  const announcedIsoRef = useRef<string>('');

  const isNative = isRunningAsInstalledNativeApp();
  const localBuildIso =
    typeof __SBRAILLE_BUILD_TIME__ !== 'undefined' ? __SBRAILLE_BUILD_TIME__ : '';
  const localBuildMs = localBuildIso ? new Date(localBuildIso).getTime() : NaN;

  const checkForNativeUpdate = useCallback(async () => {
    if (!isNative || !isOnline || !Number.isFinite(localBuildMs)) return;

    const platform = detectPlatformDownload();
    let remoteIso = '';
    let remoteTag = 'v1.0.0';
    let remoteLabel = '';
    let sizeLabel = '';
    let downloadUrl = platform.fallbackUrl;

    try {
      const res = await fetch(`${BUILD_INFO_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const info = (await res.json()) as {
          tag?: string;
          builtAtIso?: string;
          builtAtDisplayPkt?: string;
          assets?: Record<string, { size?: string; updatedAt?: string }>;
        };
        if (info.builtAtIso) {
          remoteIso = info.builtAtIso;
          remoteTag = info.tag || remoteTag;
          remoteLabel = info.builtAtDisplayPkt || '';
          const matched = platform.assetName ? info.assets?.[platform.assetName] : undefined;
          if (matched?.size) sizeLabel = matched.size;
        }
      }
    } catch {
      // Fallback to GitHub API below
    }

    if (!remoteIso) {
      try {
        const ghRes = await fetch(GITHUB_LATEST_RELEASE_API, {
          cache: 'no-store',
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (ghRes.ok) {
          const rel = (await ghRes.json()) as {
            tag_name?: string;
            published_at?: string;
            assets?: Array<{ name?: string; size?: number; updated_at?: string; browser_download_url?: string }>;
          };
          remoteTag = rel.tag_name || remoteTag;
          remoteIso = rel.published_at || '';
          const assets = Array.isArray(rel.assets) ? rel.assets : [];
          for (const asset of assets) {
            if (asset.updated_at && (!remoteIso || new Date(asset.updated_at).getTime() > new Date(remoteIso).getTime())) {
              remoteIso = asset.updated_at;
            }
            if (platform.assetName && asset.name === platform.assetName) {
              if (asset.browser_download_url) downloadUrl = asset.browser_download_url;
              if (typeof asset.size === 'number' && asset.size > 0) {
                sizeLabel = `${(asset.size / (1024 * 1024)).toFixed(1)} MB`;
              }
            }
          }
        }
      } catch {
        return;
      }
    }

    if (!remoteIso) return;
    const remoteMs = new Date(remoteIso).getTime();
    if (!Number.isFinite(remoteMs) || remoteMs <= localBuildMs + NEWER_BUILD_THRESHOLD_MS) {
      setAvailableUpdate(null);
      return;
    }

    try {
      if (localStorage.getItem(DISMISSED_BUILD_STORAGE_KEY) === remoteIso) {
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const builtAtLabel = remoteLabel || formatPktDate(remoteIso);
    const next: AvailableNativeUpdate = {
      tag: remoteTag,
      builtAtIso: remoteIso,
      builtAtLabel,
      platformLabel: platform.label,
      downloadUrl,
      sizeLabel,
    };
    setAvailableUpdate(next);

    if (announcedIsoRef.current !== remoteIso) {
      announcedIsoRef.current = remoteIso;
      screenReader.announce(
        `New SBraille update available, built ${builtAtLabel}. Use the Download Update button to install the latest ${platform.label} version.`,
        'polite'
      );
    }
  }, [isNative, isOnline, localBuildMs]);

  useEffect(() => {
    if (!isNative || !isOnline) return;
    const initial = window.setTimeout(() => {
      void checkForNativeUpdate();
    }, 3500);
    const interval = window.setInterval(() => {
      void checkForNativeUpdate();
    }, CHECK_INTERVAL_MS);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [isNative, isOnline, checkForNativeUpdate]);

  const dismissUpdate = useCallback(() => {
    if (availableUpdate?.builtAtIso) {
      try {
        localStorage.setItem(DISMISSED_BUILD_STORAGE_KEY, availableUpdate.builtAtIso);
      } catch {
        // Ignore storage errors
      }
    }
    setAvailableUpdate(null);
    screenReader.announce('Update notice dismissed for this build.', 'polite');
  }, [availableUpdate]);

  return { availableUpdate, dismissUpdate, checkForNativeUpdate };
}
