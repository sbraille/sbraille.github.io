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
  source: 'build-info' | 'github-api' | 'fallback';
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
): { fileName: string; downloadUrl: string; asset?: ReleaseAssetInfo } {
  const asset = findReleaseAsset(releaseInfo.assets, kind);
  if (asset) {
    return {
      fileName: asset.name,
      downloadUrl: asset.downloadUrl || buildReleaseAssetUrl(releaseInfo.tag, asset.name),
      asset,
    };
  }
  const fileName = buildInstallerFileName(kind, releaseInfo.tag);
  return {
    fileName,
    downloadUrl: buildReleaseAssetUrl(releaseInfo.tag, fileName),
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

    // 1. Live build-info.json written automatically on every GitHub Actions installer release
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
        if (json.tag) mergedTag = json.tag;
        if (json.version) mergedVersion = json.version;
        if (json.builtAtIso) {
          mergedBuiltIso = json.builtAtIso;
          mergedPkt = json.builtAtDisplayPkt || formatReleaseDatePkt(json.builtAtIso);
          mergedUtc = json.builtAtDisplayUtc || formatReleaseDateUtc(json.builtAtIso);
          source = 'build-info';
        }
        if (json.releaseUrl) mergedReleaseUrl = json.releaseUrl;
        if (json.assets && typeof json.assets === 'object') {
          for (const [name, meta] of Object.entries(json.assets)) {
            if (!meta || typeof meta !== 'object') continue;
            const updatedIso = meta.updatedAt || mergedBuiltIso || '';
            assets[name] = {
              name,
              sizeLabel: meta.size || formatBytesMb(meta.sizeBytes),
              sizeBytes: meta.sizeBytes,
              updatedAtIso: updatedIso,
              updatedAtPkt: updatedIso ? formatReleaseDatePkt(updatedIso) : '',
              downloadUrl: meta.downloadUrl || buildReleaseAssetUrl(mergedTag, name),
            };
          }
        }
      }
    } catch {
      // Fall through to GitHub Releases API
    }

    // 2. Also query GitHub Releases latest API for exact live asset timestamps & byte sizes
    try {
      const ghRes = await fetch(SBRAILLE_GITHUB_RELEASE_API, {
        cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (ghRes.ok) {
        const rel = (await ghRes.json()) as {
          tag_name?: string;
          html_url?: string;
          published_at?: string;
          assets?: Array<{
            name?: string;
            size?: number;
            updated_at?: string;
            browser_download_url?: string;
          }>;
        };
        const buildInfoMs = mergedBuiltIso ? new Date(mergedBuiltIso).getTime() : 0;
        const ghPubMs = rel.published_at ? new Date(rel.published_at).getTime() : 0;
        const ghTagMatches = !rel.tag_name || rel.tag_name === mergedTag;
        const ghIsNewerTag =
          Boolean(rel.tag_name) &&
          rel.tag_name !== mergedTag &&
          Array.isArray(rel.assets) &&
          rel.assets.length > 0 &&
          (!buildInfoMs || (Number.isFinite(ghPubMs) && ghPubMs >= buildInfoMs));

        if (!ghTagMatches && !ghIsNewerTag && Object.keys(assets).length > 0) {
          // build-info.json is newer than GitHub's cached latest response; keep build-info.json assets
        } else {
          if (ghIsNewerTag) {
            for (const key of Object.keys(assets)) {
              delete assets[key];
            }
            mergedBuiltIso = '';
          }
          if (rel.tag_name) mergedTag = rel.tag_name;
          if (rel.html_url) mergedReleaseUrl = rel.html_url;
          let newestAssetMs = mergedBuiltIso ? new Date(mergedBuiltIso).getTime() : 0;

          if (rel.published_at) {
            const pubMs = new Date(rel.published_at).getTime();
            if (Number.isFinite(pubMs) && pubMs > newestAssetMs) {
              newestAssetMs = pubMs;
              mergedBuiltIso = rel.published_at;
            }
          }

          if (Array.isArray(rel.assets)) {
            for (const asset of rel.assets) {
              if (!asset.name) continue;
              const updatedIso = asset.updated_at || rel.published_at || mergedBuiltIso || '';
              const assetMs = updatedIso ? new Date(updatedIso).getTime() : 0;
              if (Number.isFinite(assetMs) && assetMs > newestAssetMs) {
                newestAssetMs = assetMs;
                mergedBuiltIso = updatedIso;
              }
              const existing = assets[asset.name];
              assets[asset.name] = {
                name: asset.name,
                sizeLabel: formatBytesMb(asset.size) || existing?.sizeLabel || '',
                sizeBytes: asset.size ?? existing?.sizeBytes,
                updatedAtIso: updatedIso || existing?.updatedAtIso || '',
                updatedAtPkt: updatedIso
                  ? formatReleaseDatePkt(updatedIso)
                  : existing?.updatedAtPkt || '',
                downloadUrl:
                  asset.browser_download_url ||
                  existing?.downloadUrl ||
                  buildReleaseAssetUrl(mergedTag, asset.name),
              };
            }
          }

          if (mergedBuiltIso) {
            mergedPkt = formatReleaseDatePkt(mergedBuiltIso);
            mergedUtc = formatReleaseDateUtc(mergedBuiltIso);
            source = source === 'build-info' ? 'build-info' : 'github-api';
          }
        }
      }
    } catch {
      // Keep build-info.json or fallback
    }

    const next: LatestReleaseInfo = mergedBuiltIso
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
