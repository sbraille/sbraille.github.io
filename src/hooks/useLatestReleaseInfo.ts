import { useCallback, useEffect, useState } from 'react';

export const SBRAILLE_WEBSITE_URL = 'https://sbraille.github.io/';
export const SBRAILLE_DOWNLOADS_PAGE_URL = 'https://sbraille.github.io/downloads.html';
export const SBRAILLE_BUILD_INFO_URL = 'https://sbraille.github.io/build-info.json';
export const SBRAILLE_RELEASES_LATEST_URL =
  'https://github.com/sbraille/sbraille.github.io/releases/latest';
export const SBRAILLE_GITHUB_RELEASE_API =
  'https://api.github.com/repos/sbraille/sbraille.github.io/releases/latest';
export const SBRAILLE_GITHUB_REPO_URL = 'https://github.com/sbraille/sbraille.github.io';

export const INSTALLER_FILES = {
  windowsSetup: 'SBraille-nsis-1.0.0-Windows.exe',
  windowsPortable: 'SBraille-portable-1.0.0-Windows.exe',
  androidApk: 'SBraille-1.0.0-Android.apk',
  linuxDeb: 'SBraille-1.0.0-Linux.deb',
  linuxAppImage: 'SBraille-1.0.0-Linux.AppImage',
  macDmg: 'SBraille-1.0.0-macOS.dmg',
} as const;

export function buildReleaseAssetUrl(tag: string, fileName: string): string {
  return `https://github.com/sbraille/sbraille.github.io/releases/download/${encodeURIComponent(tag || 'v1.0.0')}/${encodeURIComponent(fileName)}`;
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

const DEFAULT_BUILT_ISO = '2026-12-23T17:05:00Z';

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

const FALLBACK_RELEASE_INFO: LatestReleaseInfo = {
  version: '1.0',
  tag: 'v1.0.0',
  builtAtIso: DEFAULT_BUILT_ISO,
  builtAtDisplayPkt: '23 Dec 2026, 10:05 PM PKT',
  builtAtDisplayUtc: '23 Dec 2026, 17:05 UTC',
  releaseUrl: SBRAILLE_RELEASES_LATEST_URL,
  assets: {},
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

    let mergedTag = cachedReleaseInfo?.tag || 'v1.0.0';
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
