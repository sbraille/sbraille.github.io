import { useCallback, useEffect, useRef, useState } from 'react';
import { screenReader } from '../utils/screenReaderAssistant';

const DISMISSED_BUILD_STORAGE_KEY = 'sbraille_v1_dismissed_update_id';
const BUILD_INFO_URL = 'https://sbraille.github.io/build-info.json';
const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/sbraille/sbraille.github.io/releases/latest';
const DOWNLOADS_PAGE_URL = 'https://sbraille.github.io/downloads.html';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const NEWER_BUILD_THRESHOLD_MS = 5 * 60 * 1000;

export interface AvailableNativeUpdate {
  tag: string;
  buildNumber?: number;
  displayVersion: string;
  builtAtIso: string;
  builtAtLabel: string;
  platformLabel: string;
  downloadUrl: string;
  sizeLabel: string;
}

function detectPlatformDownload(): {
  label: string;
  assetPattern: RegExp | null;
  fallbackUrl: string;
} {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  if (ua.includes('android')) {
    return {
      label: 'Android',
      assetPattern: /^SBraille-.*-Android\.apk$/i,
      fallbackUrl: DOWNLOADS_PAGE_URL,
    };
  }
  if (ua.includes('win')) {
    return {
      label: 'Windows',
      assetPattern: /^SBraille-nsis-.*-Windows\.exe$/i,
      fallbackUrl: DOWNLOADS_PAGE_URL,
    };
  }
  if (ua.includes('linux') && !ua.includes('cros')) {
    return {
      label: 'Linux',
      assetPattern: /^SBraille-.*-Linux\.AppImage$/i,
      fallbackUrl: DOWNLOADS_PAGE_URL,
    };
  }
  return {
    label: 'SBraille',
    assetPattern: null,
    fallbackUrl: DOWNLOADS_PAGE_URL,
  };
}

export function isRunningAsInstalledNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
  if (window.location.protocol === 'capacitor:') return true;
  if (window.location.hostname === 'localhost' && !window.location.port) return true;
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

export function getLocalBuildInfo(): {
  version: string;
  buildNumber: number;
  displayVersion: string;
} {
  const version = typeof __SBRAILLE_APP_VERSION__ !== 'undefined' ? __SBRAILLE_APP_VERSION__ : '1.0';
  const rawBuild = typeof __SBRAILLE_BUILD_NUMBER__ !== 'undefined' ? __SBRAILLE_BUILD_NUMBER__ : '1';
  const parsed = parseInt(rawBuild, 10);
  const buildNumber = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  return {
    version,
    buildNumber,
    displayVersion: `v${version} Build ${buildNumber}`,
  };
}

export function useNativeUpdateCheck(isOnline: boolean): {
  availableUpdate: AvailableNativeUpdate | null;
  dismissUpdate: () => void;
  checkForNativeUpdate: () => Promise<void>;
  localDisplayVersion: string;
} {
  const [availableUpdate, setAvailableUpdate] = useState<AvailableNativeUpdate | null>(null);
  const announcedIdRef = useRef<string>('');

  const isNative = isRunningAsInstalledNativeApp();
  const localInfo = getLocalBuildInfo();
  const localBuildIso =
    typeof __SBRAILLE_BUILD_TIME__ !== 'undefined' ? __SBRAILLE_BUILD_TIME__ : '';
  const localBuildMs = localBuildIso ? new Date(localBuildIso).getTime() : NaN;

  const checkForNativeUpdate = useCallback(async () => {
    if (!isNative || !isOnline) return;

    const platform = detectPlatformDownload();
    let remoteIso = '';
    let remoteTag = `v${localInfo.version}.${localInfo.buildNumber}`;
    let remoteBuildNumber: number | undefined;
    let remoteDisplayVersion = '';
    let remoteLabel = '';
    let sizeLabel = '';
    let downloadUrl = platform.fallbackUrl;

    try {
      const res = await fetch(`${BUILD_INFO_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const info = (await res.json()) as {
          version?: string;
          buildNumber?: number | string;
          displayVersion?: string;
          tag?: string;
          builtAtIso?: string;
          builtAtDisplayPkt?: string;
          releaseUrl?: string;
          assets?: Record<string, { size?: string; updatedAt?: string; downloadUrl?: string }>;
        };
        if (info.builtAtIso) remoteIso = info.builtAtIso;
        if (info.tag) remoteTag = info.tag;
        if (info.builtAtDisplayPkt) remoteLabel = info.builtAtDisplayPkt;
        if (info.buildNumber !== undefined && info.buildNumber !== null) {
          const parsedBuild = parseInt(String(info.buildNumber), 10);
          if (Number.isFinite(parsedBuild) && parsedBuild > 0) {
            remoteBuildNumber = parsedBuild;
          }
        }
        remoteDisplayVersion =
          info.displayVersion ||
          (remoteBuildNumber ? `v${info.version || '1.0'} Build ${remoteBuildNumber}` : remoteTag);

        if (platform.assetPattern && info.assets) {
          const matchedEntry = Object.entries(info.assets).find(([name]) =>
            platform.assetPattern!.test(name)
          );
          if (matchedEntry) {
            const [assetName, assetMeta] = matchedEntry;
            if (assetMeta.size) sizeLabel = assetMeta.size;
            if (assetMeta.downloadUrl) {
              downloadUrl = assetMeta.downloadUrl;
            } else if (info.tag) {
              downloadUrl = `https://github.com/sbraille/sbraille.github.io/releases/download/${info.tag}/${assetName}`;
            }
          }
        }
      }
    } catch {
      // Fallback to GitHub Releases API below
    }

    if (!remoteIso && remoteBuildNumber === undefined) {
      try {
        const ghRes = await fetch(
          'https://api.github.com/repos/sbraille/sbraille.github.io/releases?per_page=10',
          {
            cache: 'no-store',
            headers: { Accept: 'application/vnd.github+json' },
          }
        );
        if (ghRes.ok) {
          const list = (await ghRes.json()) as Array<{
            draft?: boolean;
            prerelease?: boolean;
            tag_name?: string;
            name?: string;
            published_at?: string;
            assets?: Array<{ name?: string; size?: number; updated_at?: string; browser_download_url?: string }>;
          }>;
          const rel = Array.isArray(list)
            ? list.find((r) => {
                if (r.draft || r.prerelease) return false;
                if (!platform.assetPattern) return true;
                return Array.isArray(r.assets) && r.assets.some((a) => a.name && platform.assetPattern!.test(a.name));
              })
            : undefined;
          if (!rel) return;

          remoteTag = rel.tag_name || remoteTag;
          remoteIso = rel.published_at || '';
          const tagBuildMatch = remoteTag.match(/^v\d+\.\d+\.(\d+)$/i);
          if (tagBuildMatch) {
            const parsed = parseInt(tagBuildMatch[1], 10);
            if (Number.isFinite(parsed) && parsed > 0) remoteBuildNumber = parsed;
          }
          remoteDisplayVersion =
            remoteBuildNumber ? `v1.0 Build ${remoteBuildNumber}` : rel.name || remoteTag;

          const assets = Array.isArray(rel.assets) ? rel.assets : [];
          for (const asset of assets) {
            if (
              asset.updated_at &&
              (!remoteIso || new Date(asset.updated_at).getTime() > new Date(remoteIso).getTime())
            ) {
              remoteIso = asset.updated_at;
            }
            if (platform.assetPattern && asset.name && platform.assetPattern.test(asset.name)) {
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

    // Primary check: sequential Build Number (e.g. Build 2 > Build 1)
    let isNewer = false;
    if (remoteBuildNumber !== undefined) {
      isNewer = remoteBuildNumber > localInfo.buildNumber;
    } else if (remoteIso && Number.isFinite(localBuildMs)) {
      const remoteMs = new Date(remoteIso).getTime();
      isNewer = Number.isFinite(remoteMs) && remoteMs > localBuildMs + NEWER_BUILD_THRESHOLD_MS;
    }

    if (!isNewer) {
      setAvailableUpdate(null);
      return;
    }

    const updateId = remoteBuildNumber ? `build-${remoteBuildNumber}` : remoteIso || remoteTag;
    try {
      if (localStorage.getItem(DISMISSED_BUILD_STORAGE_KEY) === updateId) {
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const builtAtLabel = remoteLabel || (remoteIso ? formatPktDate(remoteIso) : remoteDisplayVersion);
    const next: AvailableNativeUpdate = {
      tag: remoteTag,
      buildNumber: remoteBuildNumber,
      displayVersion: remoteDisplayVersion || remoteTag,
      builtAtIso: remoteIso || updateId,
      builtAtLabel,
      platformLabel: platform.label,
      downloadUrl,
      sizeLabel,
    };
    setAvailableUpdate(next);

    if (announcedIdRef.current !== updateId) {
      announcedIdRef.current = updateId;
      screenReader.announce(
        `New SBraille update available: ${next.displayVersion}, built ${builtAtLabel}. Use Download Update to install the latest ${platform.label} version.`,
        'polite'
      );
    }
  }, [isNative, isOnline, localBuildMs, localInfo.buildNumber, localInfo.version]);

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
    const updateId = availableUpdate?.buildNumber
      ? `build-${availableUpdate.buildNumber}`
      : availableUpdate?.builtAtIso || availableUpdate?.tag || '';
    if (updateId) {
      try {
        localStorage.setItem(DISMISSED_BUILD_STORAGE_KEY, updateId);
      } catch {
        // Ignore storage errors
      }
    }
    setAvailableUpdate(null);
    screenReader.announce('Update notice dismissed for this build.', 'polite');
  }, [availableUpdate]);

  return {
    availableUpdate,
    dismissUpdate,
    checkForNativeUpdate,
    localDisplayVersion: localInfo.displayVersion,
  };
}
