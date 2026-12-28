import { useCallback, useEffect, useState } from 'react';

export const SBRAILLE_WEBSITE_URL = 'https://sbraille.github.io/';
export const SBRAILLE_DOWNLOADS_PAGE_URL = 'https://sbraille.github.io/downloads.html';
export const SBRAILLE_BUILD_INFO_URL = 'https://sbraille.github.io/build-info.json';
export const SBRAILLE_RELEASES_LATEST_URL =
  'https://github.com/sbraille/sbraille.github.io/releases/latest';
export const SBRAILLE_GITHUB_RELEASE_API =
  'https://api.github.com/repos/sbraille/sbraille.github.io/releases/latest';
export const SBRAILLE_GITHUB_REPO_URL = 'https://github.com/sbraille/sbraille.github.io';

export const INSTALLER_ASSET_PATTERNS = {
  windowsSetup: /^SBraille-nsis-.*-Windows\.exe$/i,
  windowsPortable: /^SBraille-portable-.*-Windows\.exe$/i,
  androidApk: /^SBraille-.*-Android\.apk$/i,
  linuxDeb: /^SBraille-.*-Linux\.deb$/i,
  linuxAppImage: /^SBraille-.*-Linux\.AppImage$/i,
  macDmg: /^SBraille-.*-macOS\.dmg$/i,
} as const;

export type InstallerAssetKey = keyof typeof INSTALLER_ASSET_PATTERNS;

const DEFAULT_FALLBACK_TAG = 'v1.0.6';

export function getVersionFromTag(tag?: string): string {
  const cleaned = (tag || DEFAULT_FALLBACK_TAG).trim().replace(/^v/i, '');
  return cleaned || '1.0.6';
}

export function buildInstallerFileName(kind: InstallerAssetKey, tag?: string): string {
  const ver = getVersionFromTag(tag);
  switch (kind) {
    case 'windowsSetup':
      return `SBraille-nsis-${ver}-Windows.exe`;
    case 'windowsPortable':
      return `SBraille-portable-${ver}-Windows.exe`;
    case 'androidApk':
      return `SBraille-${ver}-Android.apk`;
    case 'linuxDeb':
      return `SBraille-${ver}-Linux.deb`;
    case 'linuxAppImage':
      return `SBraille-${ver}-Linux.AppImage`;
    case 'macDmg':
      return `SBraille-${ver}-macOS.dmg`;
  }
}

export const INSTALLER_FILES = {
  windowsSetup: buildInstallerFileName('windowsSetup', DEFAULT_FALLBACK_TAG),
  windowsPortable: buildInstallerFileName('windowsPortable', DEFAULT_FALLBACK_TAG),
  androidApk: buildInstallerFileName('androidApk', DEFAULT_FALLBACK_TAG),
  linuxDeb: buildInstallerFileName('linuxDeb', DEFAULT_FALLBACK_TAG),
  linuxAppImage: buildInstallerFileName('linuxAppImage', DEFAULT_FALLBACK_TAG),
  macDmg: buildInstallerFileName('macDmg', DEFAULT_FALLBACK_TAG),
} as const;

export function buildReleaseAssetUrl(tag: string, fileName: string): string {
  return `https://github.com/sbraille/sbraille.github.io/releases/download/${encodeURIComponent(tag || DEFAULT_FALLBACK_TAG)}/${encodeURIComponent(fileName)}`;
}

export interface ReleaseAssetInfo {
  name: string;
  tag?: string;
  releaseUrl?: string;
  sizeLabel: string;
  sizeBytes?: number;
  updatedAtIso: string;
  updatedAtPkt: string;
  downloadUrl: string;
}

export interface LatestReleaseInfo {
  version: string;
  tag: string;
  builtAtIso: string;
  builtAtDisplayPkt: string;
  builtAtDisplayUtc: string;
  releaseUrl: string;
  assets: Record<string, ReleaseAssetInfo>;
  source: 'server-api' | 'build-info' | 'github-api' | 'fallback';
}

export function findReleaseAsset(
  assets: Record<string, ReleaseAssetInfo>,
  kind: InstallerAssetKey
): ReleaseAssetInfo | undefined {
  const pattern = INSTALLER_ASSET_PATTERNS[kind];
  const entries = Object.values(assets);
  return entries.find((asset) => pattern.test(asset.name));
}

export function resolveInstallerDownload(
  releaseInfo: LatestReleaseInfo,
  kind: InstallerAssetKey
): { fileName: string; tag: string; downloadUrl: string; asset?: ReleaseAssetInfo } {
  const asset = findReleaseAsset(releaseInfo.assets, kind);
  if (asset) {
    const assetTag = asset.tag || releaseInfo.tag;
    return {
      fileName: asset.name,
      tag: assetTag,
      downloadUrl: asset.downloadUrl || buildReleaseAssetUrl(assetTag, asset.name),
      asset,
    };
  }
  const fallbackTag = DEFAULT_FALLBACK_TAG;
  const fileName = buildInstallerFileName(kind, fallbackTag);
  return {
    fileName,
    tag: fallbackTag,
    downloadUrl: buildReleaseAssetUrl(fallbackTag, fileName),
  };
}

const DEFAULT_BUILT_ISO = '2026-12-28T04:27:43.010Z';
const DEFAULT_BUILT_PKT = '28 Dec 2026, 09:27 am PKT';
const DEFAULT_BUILT_UTC = '28 Dec 2026, 04:27 UTC';

export function formatReleaseDatePkt(iso: string): string {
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

export function formatReleaseDateUtc(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.toLocaleString('en-GB', {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })} UTC`;
  } catch {
    return iso;
  }
}

function formatBytesMb(bytes?: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FALLBACK_ASSETS: Record<string, ReleaseAssetInfo> = {
  'SBraille-1.0.6-Android.apk': {
    name: 'SBraille-1.0.6-Android.apk',
    sizeLabel: '30.5 MB',
    sizeBytes: 31952210,
    updatedAtIso: DEFAULT_BUILT_ISO,
    updatedAtPkt: DEFAULT_BUILT_PKT,
    downloadUrl: buildReleaseAssetUrl(DEFAULT_FALLBACK_TAG, 'SBraille-1.0.6-Android.apk'),
  },
  'SBraille-nsis-1.0.6-Windows.exe': {
    name: 'SBraille-nsis-1.0.6-Windows.exe',
    sizeLabel: '106.6 MB',
    sizeBytes: 111758179,
    updatedAtIso: DEFAULT_BUILT_ISO,
    updatedAtPkt: DEFAULT_BUILT_PKT,
    downloadUrl: buildReleaseAssetUrl(DEFAULT_FALLBACK_TAG, 'SBraille-nsis-1.0.6-Windows.exe'),
  },
  'SBraille-portable-1.0.6-Windows.exe': {
    name: 'SBraille-portable-1.0.6-Windows.exe',
    sizeLabel: '106.4 MB',
    sizeBytes: 111609636,
    updatedAtIso: DEFAULT_BUILT_ISO,
    updatedAtPkt: DEFAULT_BUILT_PKT,
    downloadUrl: buildReleaseAssetUrl(DEFAULT_FALLBACK_TAG, 'SBraille-portable-1.0.6-Windows.exe'),
  },
  'SBraille-1.0.6-Linux.deb': {
    name: 'SBraille-1.0.6-Linux.deb',
    sizeLabel: '99.4 MB',
    sizeBytes: 104183778,
    updatedAtIso: DEFAULT_BUILT_ISO,
    updatedAtPkt: DEFAULT_BUILT_PKT,
    downloadUrl: buildReleaseAssetUrl(DEFAULT_FALLBACK_TAG, 'SBraille-1.0.6-Linux.deb'),
  },
  'SBraille-1.0.6-Linux.AppImage': {
    name: 'SBraille-1.0.6-Linux.AppImage',
    sizeLabel: '132.8 MB',
    sizeBytes: 139279600,
    updatedAtIso: DEFAULT_BUILT_ISO,
    updatedAtPkt: DEFAULT_BUILT_PKT,
    downloadUrl: buildReleaseAssetUrl(DEFAULT_FALLBACK_TAG, 'SBraille-1.0.6-Linux.AppImage'),
  },
};

const FALLBACK_RELEASE_INFO: LatestReleaseInfo = {
  version: '1.0',
  tag: DEFAULT_FALLBACK_TAG,
  builtAtIso: DEFAULT_BUILT_ISO,
  builtAtDisplayPkt: DEFAULT_BUILT_PKT,
  builtAtDisplayUtc: DEFAULT_BUILT_UTC,
  releaseUrl: SBRAILLE_RELEASES_LATEST_URL,
  assets: FALLBACK_ASSETS,
  source: 'fallback',
};

let cachedReleaseInfo: LatestReleaseInfo | null = null;

export function useLatestReleaseInfo(isOnline: boolean): {
  releaseInfo: LatestReleaseInfo;
  loading: boolean;
  error: string | null;
  lastCheckedLabel: string | null;
  refresh: () => Promise<LatestReleaseInfo>;
} {
  const [releaseInfo, setReleaseInfo] = useState<LatestReleaseInfo>(
    cachedReleaseInfo || FALLBACK_RELEASE_INFO
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCheckedLabel, setLastCheckedLabel] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<LatestReleaseInfo> => {
    if (!isOnline) {
      setError('You are offline. Showing the latest saved installer details.');
      return cachedReleaseInfo || FALLBACK_RELEASE_INFO;
    }

    setLoading(true);
    setError(null);

    let mergedTag = cachedReleaseInfo?.tag || DEFAULT_FALLBACK_TAG;
    let mergedVersion = cachedReleaseInfo?.version || '1.0';
    let mergedBuiltIso = '';
    let mergedPkt = '';
    let mergedUtc = '';
    let mergedReleaseUrl = SBRAILLE_RELEASES_LATEST_URL;
    let source: LatestReleaseInfo['source'] = 'fallback';
    const assets: Record<string, ReleaseAssetInfo> = {};
    const filledKinds = new Set<InstallerAssetKey>();

    const detectKind = (fileName: string): InstallerAssetKey | null => {
      for (const [k, pattern] of Object.entries(INSTALLER_ASSET_PATTERNS) as Array<
        [InstallerAssetKey, RegExp]
      >) {
        if (pattern.test(fileName)) return k;
      }
      return null;
    };

    const setAssetIfMissing = (asset: ReleaseAssetInfo) => {
      const k = detectKind(asset.name);
      if (k && filledKinds.has(k)) return;
      if (k) filledKinds.add(k);
      assets[asset.name] = asset;
    };

    // 1. Same-origin server API (single source of truth matching /api/download-installer/*)
    try {
      const srvRes = await fetch(`/api/latest-release?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (srvRes.ok) {
        const contentType = srvRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await srvRes.json()) as {
            tag?: string;
            version?: string;
            builtAtIso?: string;
            releaseUrl?: string;
            assets?: Array<{
              name?: string;
              tag?: string;
              downloadUrl?: string;
              sizeBytes?: number;
              updatedAt?: string;
              releaseUrl?: string;
            }>;
          };
          if (Array.isArray(data.assets) && data.assets.length > 0) {
            if (data.tag) mergedTag = data.tag;
            if (data.version) mergedVersion = data.version;
            if (data.releaseUrl) mergedReleaseUrl = data.releaseUrl;
            if (data.builtAtIso) mergedBuiltIso = data.builtAtIso;
            for (const a of data.assets) {
              if (!a.name || !a.downloadUrl) continue;
              const updatedIso = a.updatedAt || mergedBuiltIso || DEFAULT_BUILT_ISO;
              setAssetIfMissing({
                name: a.name,
                tag: a.tag || mergedTag,
                releaseUrl: a.releaseUrl || mergedReleaseUrl,
                sizeLabel: formatBytesMb(a.sizeBytes),
                sizeBytes: a.sizeBytes,
                updatedAtIso: updatedIso,
                updatedAtPkt: updatedIso ? formatReleaseDatePkt(updatedIso) : '',
                downloadUrl: a.downloadUrl,
              });
            }
            if (mergedBuiltIso) {
              mergedPkt = formatReleaseDatePkt(mergedBuiltIso);
              mergedUtc = formatReleaseDateUtc(mergedBuiltIso);
            }
            source = 'server-api';
          }
        }
      }
    } catch {
      // Static hosting or offline — fall through to GitHub API & build-info.json
    }

    // 2. Direct GitHub Releases list (picks newest non-draft release containing EACH platform asset)
    if (filledKinds.size < 4) {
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
            html_url?: string;
            published_at?: string;
            assets?: Array<{
              name?: string;
              size?: number;
              updated_at?: string;
              browser_download_url?: string;
            }>;
          }>;
          if (Array.isArray(list)) {
            for (const rel of list) {
              if (rel.draft || rel.prerelease) continue;
              if (!mergedBuiltIso && rel.tag_name) {
                mergedTag = rel.tag_name;
                mergedBuiltIso = rel.published_at || '';
                if (rel.html_url) mergedReleaseUrl = rel.html_url;
              }
              if (!Array.isArray(rel.assets)) continue;
              for (const asset of rel.assets) {
                if (!asset.name || !asset.browser_download_url) continue;
                const updatedIso = asset.updated_at || rel.published_at || mergedBuiltIso || '';
                setAssetIfMissing({
                  name: asset.name,
                  tag: rel.tag_name || mergedTag,
                  releaseUrl: rel.html_url || mergedReleaseUrl,
                  sizeLabel: formatBytesMb(asset.size),
                  sizeBytes: asset.size,
                  updatedAtIso: updatedIso,
                  updatedAtPkt: updatedIso ? formatReleaseDatePkt(updatedIso) : '',
                  downloadUrl: asset.browser_download_url,
                });
              }
            }
            if (mergedBuiltIso && source === 'fallback') {
              mergedPkt = formatReleaseDatePkt(mergedBuiltIso);
              mergedUtc = formatReleaseDateUtc(mergedBuiltIso);
              source = 'github-api';
            }
          }
        }
      } catch {
        // Fall through to build-info.json
      }
    }

    // 3. Fill any remaining missing platform slot from live build-info.json
    if (filledKinds.size < 5) {
      try {
        const res = await fetch(`${SBRAILLE_BUILD_INFO_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const json = (await res.json()) as {
            version?: string;
            tag?: string;
            builtAtIso?: string;
            builtAtDisplayPkt?: string;
            builtAtDisplayUtc?: string;
            releaseUrl?: string;
            assets?: Record<
              string,
              { size?: string; sizeBytes?: number; updatedAt?: string; downloadUrl?: string }
            >;
          };
          const infoTag = json.tag || DEFAULT_FALLBACK_TAG;
          if (!mergedBuiltIso) {
            mergedTag = infoTag;
            if (json.version) mergedVersion = json.version;
            if (json.builtAtIso) {
              mergedBuiltIso = json.builtAtIso;
              mergedPkt = json.builtAtDisplayPkt || formatReleaseDatePkt(json.builtAtIso);
              mergedUtc = json.builtAtDisplayUtc || formatReleaseDateUtc(json.builtAtIso);
            }
            if (json.releaseUrl) mergedReleaseUrl = json.releaseUrl;
            if (source === 'fallback' && mergedBuiltIso) source = 'build-info';
          }
          if (json.assets && typeof json.assets === 'object') {
            for (const [name, meta] of Object.entries(json.assets)) {
              if (!meta || typeof meta !== 'object') continue;
              const updatedIso = meta.updatedAt || json.builtAtIso || '';
              setAssetIfMissing({
                name,
                tag: infoTag,
                releaseUrl: json.releaseUrl || mergedReleaseUrl,
                sizeLabel: meta.size || formatBytesMb(meta.sizeBytes),
                sizeBytes: meta.sizeBytes,
                updatedAtIso: updatedIso,
                updatedAtPkt: updatedIso ? formatReleaseDatePkt(updatedIso) : '',
                downloadUrl: meta.downloadUrl || buildReleaseAssetUrl(infoTag, name),
              });
            }
          }
        }
      } catch {
        // Keep previously gathered assets or fallback
      }
    }

    const next: LatestReleaseInfo =
      mergedBuiltIso && Object.keys(assets).length > 0
        ? {
            version: mergedVersion,
            tag: mergedTag,
            builtAtIso: mergedBuiltIso,
            builtAtDisplayPkt: mergedPkt || formatReleaseDatePkt(mergedBuiltIso),
            builtAtDisplayUtc: mergedUtc || formatReleaseDateUtc(mergedBuiltIso),
            releaseUrl: mergedReleaseUrl,
            assets,
            source,
          }
        : cachedReleaseInfo || FALLBACK_RELEASE_INFO;

    if (next.source === 'fallback') {
      setError('Could not reach the release server right now. Showing last recorded build info.');
    } else {
      cachedReleaseInfo = next;
    }

    setReleaseInfo(next);
    setLastCheckedLabel(formatReleaseDatePkt(new Date().toISOString()));
    setLoading(false);
    return next;
  }, [isOnline]);

  useEffect(() => {
    if (!isOnline) return;
    void refresh();
  }, [isOnline, refresh]);

  return { releaseInfo, loading, error, lastCheckedLabel, refresh };
}
