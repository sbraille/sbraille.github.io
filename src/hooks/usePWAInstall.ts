import { useState, useEffect, useCallback } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type DetectedPlatform = 'android' | 'windows' | 'ios' | 'macos' | 'chromeos' | 'linux';

export interface BrailleDeviceEnv {
  isBrailleNotetaker: boolean;
  detectedNotetakerName: string | null;
  isAndroidWebView: boolean;
  isIframe: boolean;
  isEmbeddedWebView: boolean;
}

export interface InstallGuideOptions {
  isBrailleNotetaker?: boolean;
  detectedNotetakerName?: string | null;
  isEmbeddedWebView?: boolean;
  isAndroidWebView?: boolean;
  isIframe?: boolean;
}

export type OfflineUpdateStatus =
  | 'idle'
  | 'checking'
  | 'update-available'
  | 'up-to-date'
  | 'offline'
  | 'updating'
  | 'error';

export interface UpdateCheckResult {
  status: OfflineUpdateStatus;
  updateAvailable: boolean;
  message: string;
  userLastUpdatedPKT: string;
  latestReleasePKT: string;
  lastCheckedPKT: string;
  cachedAssetCount: number;
}

interface PersistedUpdateMeta {
  installedBuildId: string;
  userLastUpdatedAt: string;
  latestReleaseAt: string;
  latestReleaseVersion: string;
  latestReleaseBuildId: string;
  lastCheckedAt: string | null;
}

interface RemoteVersionManifest {
  version?: string;
  buildNumber?: number | string;
  displayVersion?: string;
  buildId?: string;
  updatedAt?: string;
  releaseNotes?: string;
}

interface SharedPWAUpdateState {
  swRegistered: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  updateStatus: OfflineUpdateStatus;
  updateMessage: string;
  appVersion: string;
  buildNumber: string;
  displayVersion: string;
  installedBuildId: string;
  userLastUpdatedAt: string;
  latestReleaseAt: string;
  latestReleaseVersion: string;
  latestReleaseNotes: string;
  lastCheckedAt: string | null;
  cachedAssetCount: number;
  storagePersisted: boolean;
}

const UPDATE_META_STORAGE_KEY = 'sbraille_offline_update_meta_v1';

const CURRENT_APP_VERSION: string =
  typeof __SBRAILLE_APP_VERSION__ !== 'undefined' ? __SBRAILLE_APP_VERSION__ : '1.0';
const CURRENT_BUILD_NUMBER: string =
  typeof __SBRAILLE_BUILD_NUMBER__ !== 'undefined' ? __SBRAILLE_BUILD_NUMBER__ : '1';
const CURRENT_DISPLAY_VERSION: string = `v${CURRENT_APP_VERSION} Build ${CURRENT_BUILD_NUMBER}`;
const CURRENT_BUILD_ID: string =
  typeof __SBRAILLE_BUILD_ID__ !== 'undefined' ? __SBRAILLE_BUILD_ID__ : '1.0.1-local';
const CURRENT_BUILD_TIME: string =
  typeof __SBRAILLE_BUILD_TIME__ !== 'undefined' ? __SBRAILLE_BUILD_TIME__ : new Date().toISOString();

const PKT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats an ISO timestamp or Date strictly in Pakistan Standard Time (PKT, Asia/Karachi, UTC+05:00),
 * e.g. "04 Dec 2026, 10:35 AM PKT".
 */
export function formatPakistanStandardTime(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return 'Not yet recorded';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return 'Not yet recorded';

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Karachi',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).formatToParts(date);

    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const day = get('day');
    const month = get('month');
    const year = get('year');
    const hour = get('hour');
    const minute = get('minute');
    const dayPeriod = (get('dayPeriod') || '').toUpperCase();
    if (day && month && year && hour && minute) {
      return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod} PKT`;
    }
  } catch {
    // Fall back to explicit UTC+05:00 calculation on legacy engines
  }

  const pktMs = date.getTime() + 5 * 60 * 60 * 1000;
  const pkt = new Date(pktMs);
  const dd = String(pkt.getUTCDate()).padStart(2, '0');
  const mon = PKT_MONTHS[pkt.getUTCMonth()];
  const yyyy = pkt.getUTCFullYear();
  const h24 = pkt.getUTCHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  const mm = String(pkt.getUTCMinutes()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy}, ${h12}:${mm} ${period} PKT`;
}

function loadAndSyncPersistedUpdateMeta(): PersistedUpdateMeta {
  const fallback: PersistedUpdateMeta = {
    installedBuildId: CURRENT_BUILD_ID,
    userLastUpdatedAt: CURRENT_BUILD_TIME,
    latestReleaseAt: CURRENT_BUILD_TIME,
    latestReleaseVersion: CURRENT_APP_VERSION,
    latestReleaseBuildId: CURRENT_BUILD_ID,
    lastCheckedAt: null
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(UPDATE_META_STORAGE_KEY);
    if (!raw) {
      const initial: PersistedUpdateMeta = {
        ...fallback,
        userLastUpdatedAt: new Date().toISOString()
      };
      window.localStorage.setItem(UPDATE_META_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedUpdateMeta>;
    // If the user is now running a newer build than last recorded, stamp userLastUpdatedAt automatically!
    const buildChanged = Boolean(parsed.installedBuildId && parsed.installedBuildId !== CURRENT_BUILD_ID);
    const nowIso = new Date().toISOString();

    const synced: PersistedUpdateMeta = {
      installedBuildId: CURRENT_BUILD_ID,
      userLastUpdatedAt: buildChanged
        ? nowIso
        : parsed.userLastUpdatedAt || nowIso,
      latestReleaseAt:
        parsed.latestReleaseAt && new Date(parsed.latestReleaseAt).getTime() > new Date(CURRENT_BUILD_TIME).getTime()
          ? parsed.latestReleaseAt
          : CURRENT_BUILD_TIME,
      latestReleaseVersion: parsed.latestReleaseVersion || CURRENT_APP_VERSION,
      latestReleaseBuildId: buildChanged
        ? CURRENT_BUILD_ID
        : parsed.latestReleaseBuildId || CURRENT_BUILD_ID,
      lastCheckedAt: parsed.lastCheckedAt || null
    };

    window.localStorage.setItem(UPDATE_META_STORAGE_KEY, JSON.stringify(synced));
    return synced;
  } catch {
    return fallback;
  }
}

function savePersistedUpdateMeta(patch: Partial<PersistedUpdateMeta>) {
  if (typeof window === 'undefined') return;
  try {
    const current = loadAndSyncPersistedUpdateMeta();
    const next: PersistedUpdateMeta = { ...current, ...patch };
    window.localStorage.setItem(UPDATE_META_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

const initialMeta = loadAndSyncPersistedUpdateMeta();

// Module-level shared store so Header, Settings, PlatformInstallHub, and main.tsx stay in sync
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedSWRegistration: ServiceWorkerRegistration | null = null;
let sharedUpdateRunner: ((reloadPage?: boolean) => Promise<void>) | null = null;

let sharedUpdateState: SharedPWAUpdateState = {
  swRegistered: false,
  offlineReady: false,
  needRefresh: false,
  updateStatus: 'idle',
  updateMessage: '',
  appVersion: CURRENT_APP_VERSION,
  buildNumber: CURRENT_BUILD_NUMBER,
  displayVersion: CURRENT_DISPLAY_VERSION,
  installedBuildId: initialMeta.installedBuildId,
  userLastUpdatedAt: initialMeta.userLastUpdatedAt,
  latestReleaseAt: initialMeta.latestReleaseAt,
  latestReleaseVersion: initialMeta.latestReleaseVersion,
  latestReleaseNotes: '',
  lastCheckedAt: initialMeta.lastCheckedAt,
  cachedAssetCount: 0,
  storagePersisted: false
};

const promptListeners = new Set<() => void>();
const updateListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach((fn) => fn());
}

function notifyUpdateListeners() {
  updateListeners.forEach((fn) => fn());
}

function setSharedUpdateState(patch: Partial<SharedPWAUpdateState>) {
  sharedUpdateState = { ...sharedUpdateState, ...patch };
  notifyUpdateListeners();
}

async function countCachedOfflineAssets(): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const cacheNames = await caches.keys();
    let total = 0;
    for (const name of cacheNames) {
      const cache = await caches.open(name);
      const keys = await cache.keys();
      total += keys.length;
    }
    return total;
  } catch {
    return 0;
  }
}

async function fetchRemoteVersionManifest(): Promise<RemoteVersionManifest | null> {
  if (typeof fetch === 'undefined') return null;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5500);
  try {
    const [verRes, cfgRes] = await Promise.allSettled([
      fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache'
        },
        signal: controller.signal
      }),
      fetch(`/api/public-config?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache'
        },
        signal: controller.signal
      })
    ]);

    let manifest: RemoteVersionManifest | null = null;
    if (verRes.status === 'fulfilled' && verRes.value.ok) {
      const data = (await verRes.value.json().catch(() => null)) as RemoteVersionManifest | null;
      if (data && typeof data === 'object') {
        manifest = data;
      }
    }

    if (cfgRes.status === 'fulfilled' && cfgRes.value.ok) {
      const cfgData = (await cfgRes.value.json().catch(() => null)) as {
        config?: { releaseInfo?: RemoteVersionManifest };
      } | null;
      const rel = cfgData?.config?.releaseInfo;
      if (rel && typeof rel === 'object') {
        if (
          !manifest ||
          (rel.updatedAt &&
            (!manifest.updatedAt ||
              new Date(rel.updatedAt).getTime() >= new Date(manifest.updatedAt).getTime()))
        ) {
          manifest = {
            version: rel.version || manifest?.version || CURRENT_APP_VERSION,
            buildId: rel.buildId || manifest?.buildId || CURRENT_BUILD_ID,
            updatedAt: rel.updatedAt || manifest?.updatedAt || CURRENT_BUILD_TIME,
            releaseNotes:
              (typeof rel.releaseNotes === 'string' && rel.releaseNotes.trim()) ||
              manifest?.releaseNotes ||
              ''
          };
        } else if (
          typeof rel.releaseNotes === 'string' &&
          rel.releaseNotes.trim() &&
          manifest &&
          !manifest.releaseNotes
        ) {
          manifest = {
            ...manifest,
            releaseNotes: rel.releaseNotes.trim()
          };
        }
      }
    }

    return manifest;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function registerPWAUpdateController(options: {
  updateSW?: (reloadPage?: boolean) => Promise<void>;
  registration?: ServiceWorkerRegistration | null;
  offlineReady?: boolean;
  needRefresh?: boolean;
}) {
  if (options.updateSW) {
    sharedUpdateRunner = options.updateSW;
  }
  if (options.registration) {
    sharedSWRegistration = options.registration;
  }
  const patch: Partial<SharedPWAUpdateState> = {};
  if (options.registration) {
    patch.swRegistered = true;
  }
  if (options.offlineReady) {
    patch.offlineReady = true;
  }
  if (options.needRefresh) {
    patch.needRefresh = true;
    patch.updateStatus = 'update-available';
    patch.updateMessage =
      'A new SBraille offline update is ready! Click "Apply Update & Reload" to switch to the latest version.';
  }
  if (Object.keys(patch).length > 0) {
    setSharedUpdateState(patch);
  }
}

export function detectIsStandaloneInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
    if (window.location.protocol === 'capacitor:') return true;
    if (window.location.hostname === 'localhost' && !window.location.port) return true;
    if (window.location.hostname === '127.0.0.1' && window.location.port && window.location.port !== '3000') {
      return true;
    }
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
    if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
    if ((window.navigator as Navigator & { standalone?: boolean }).standalone === true) return true;
    if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) return true;
  } catch {
    // ignore media query errors in restricted contexts
  }
  return false;
}

export function detectPlatform(): DetectedPlatform {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent || '';
  const isIOSDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOSDevice) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/CrOS/i.test(ua)) return 'chromeos';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (/Linux/i.test(ua)) return 'linux';
  return 'windows';
}

export function detectBrailleDeviceEnv(): BrailleDeviceEnv {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isBrailleNotetaker: false,
      detectedNotetakerName: null,
      isAndroidWebView: false,
      isIframe: false,
      isEmbeddedWebView: false
    };
  }
  const ua = navigator.userAgent || '';
  let detectedNotetakerName: string | null = null;
  if (/BrailleNote|BNTouch|KeySoft|KeyWeb/i.test(ua)) {
    detectedNotetakerName = 'BrailleNote Touch / Touch Plus';
  } else if (/BrailleSense|Polaris|Selvas/i.test(ua)) {
    detectedNotetakerName = 'HIMS Braille Sense';
  } else if (/ElBraille/i.test(ua)) {
    detectedNotetakerName = 'ElBraille';
  } else if (/InsideOne/i.test(ua)) {
    detectedNotetakerName = 'InsideOne';
  } else if (/b\.note|Eurobraille/i.test(ua)) {
    detectedNotetakerName = 'Eurobraille b.note';
  } else if (/APH\s*Monarch|Monarch/i.test(ua)) {
    detectedNotetakerName = 'APH Monarch';
  } else if (/Braille/i.test(ua)) {
    detectedNotetakerName = 'Braille Display Device';
  }

  // Android WebView (e.g., KeyWeb, WhatsApp in-app browser, older BrailleNote Touch Plus browsers)
  const isAndroidWebView =
    /Android/i.test(ua) &&
    (/;\s*wv\)/i.test(ua) || /Version\/\d+\.\d+\s+Chrome\//i.test(ua) || /KeyWeb/i.test(ua));

  let isIframe = false;
  try {
    isIframe = window.self !== window.top;
  } catch {
    isIframe = true;
  }

  return {
    isBrailleNotetaker: Boolean(detectedNotetakerName),
    detectedNotetakerName,
    isAndroidWebView,
    isIframe,
    isEmbeddedWebView: isAndroidWebView || isIframe
  };
}

/**
 * Caches core SBraille app shell, manifest, and icons explicitly into Cache Storage
 * so Braille display browsers without an automatic install banner (KeyWeb, WebView, Firefox)
 * can still run SBraille reliably offline.
 */
export async function saveOfflineAppCache(
  onProgress?: (percent: number, message: string) => void
): Promise<{ saved: number; total: number; ok: boolean }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    onProgress?.(0, 'Offline Cache Storage is not available in this browser.');
    return { saved: 0, total: 0, ok: false };
  }

  const urls = [
    '/',
    '/manifest.webmanifest',
    '/icon.svg',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/apple-touch-icon.png',
    '/welcome-audio/welcome-kore.wav',
    '/welcome-audio/welcome-puck.wav',
    '/welcome-audio/welcome-zephyr.wav',
    '/welcome-audio/welcome-charon.wav',
    '/welcome-audio/welcome-fenrir.wav',
    '/farewell-audio/farewell-kore.wav',
    '/farewell-audio/farewell-puck.wav',
    '/farewell-audio/farewell-zephyr.wav',
    '/farewell-audio/farewell-charon.wav',
    '/farewell-audio/farewell-fenrir.wav'
  ];

  try {
    const cache = await window.caches.open('sbraille-offline-shell-v1');
    let saved = 0;
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res.ok) {
          await cache.put(url, res.clone());
          saved++;
        }
      } catch {
        // Ignore individual missing assets gracefully
      }
      onProgress?.(
        Math.round(((i + 1) / urls.length) * 100),
        `Saving offline files (${i + 1}/${urls.length})...`
      );
    }
    const cachedCount = await countCachedOfflineAssets();
    setSharedUpdateState({
      offlineReady: saved > 0,
      cachedAssetCount: cachedCount
    });
    return { saved, total: urls.length, ok: saved > 0 };
  } catch {
    onProgress?.(0, 'Could not save offline files right now. Please try again while online.');
    return { saved: 0, total: urls.length, ok: false };
  }
}

export function getPlatformInstallGuide(
  platform: DetectedPlatform,
  options?: InstallGuideOptions
): {
  heading: string;
  summary: string;
  steps: string[];
  brailleTip?: string;
} {
  const isFirefox = typeof navigator !== 'undefined' && /Firefox|FxiOS/i.test(navigator.userAgent || '');

  if (options?.isBrailleNotetaker || options?.isAndroidWebView) {
    const deviceLabel = options.detectedNotetakerName || 'BrailleNote Touch Plus / Android Braille Display';
    return {
      heading: `Install SBraille on ${deviceLabel}`,
      summary: options.isAndroidWebView
        ? 'You appear to be inside a built-in browser view (such as KeyWeb or an in-app viewer), which hides the automatic Install popup. Follow these quick steps to pin SBraille offline.'
        : 'Use Chrome or Edge on your Braille device to add SBraille to the KeySoft / Home screen for offline use.',
      steps: [
        'Copy the SBraille link using the "Copy Link for Chrome" button below.',
        'Open Google Chrome (or Microsoft Edge) on your Braille device and paste the link into the address bar (press Enter).',
        'Open the Chrome menu (More options / three dots, press Enter) and choose "Add to Home screen" or "Install app".',
        'Confirm "Install" — SBraille now opens from your All Applications / Home screen without browser bars and works offline.',
        'If your device blocks Home screen icons (KeyWeb or older Android), tap "Save Offline Now" below or press Ctrl+D / menu to bookmark SBraille.'
      ],
      brailleTip:
        'Braille tips: Use Thumb Keys or P / N to step lines, Enter to open controls, and Space + Dots 1-2-3 to jump to the top.'
    };
  }

  switch (platform) {
    case 'ios':
      return {
        heading: 'Install SBraille on iPhone or iPad',
        summary: 'Install SBraille to your Home Screen via Safari for full offline access and VoiceOver support.',
        steps: [
          'Open SBraille in Safari on your iPhone or iPad.',
          'Tap the Share button (square with an upward arrow) in the Safari toolbar.',
          'Scroll down and tap "Add to Home Screen".',
          'Tap "Add" in the top-right corner to install SBraille offline.'
        ]
      };
    case 'android':
      return {
        heading: 'Install SBraille on Android & Braille Devices',
        summary: options?.isIframe
          ? 'SBraille is inside an embedded frame, so the automatic install popup is paused. Open it directly in Chrome to install offline.'
          : 'Install SBraille as an offline app on your Android phone, tablet, BrailleNote Touch Plus, or Braille Sense.',
        steps: [
          'If opened inside WhatsApp, KeyWeb, or a preview frame, copy the link below and open it in Google Chrome.',
          'Tap the browser menu button (three dots or lines) in Chrome, Edge, Samsung Internet, or Firefox.',
          'Tap "Install app" or "Add to Home screen".',
          'Confirm by tapping "Install".',
          'Open SBraille from your home screen or KeySoft All Applications anytime, even without internet.'
        ],
        brailleTip:
          'On BrailleNote Touch Plus or Braille Sense: use your Thumb Keys / Scroll keys or P and N to step through Braille lines.'
      };
    case 'macos':
      return {
        heading: 'Install SBraille on Mac',
        summary: 'Add SBraille directly to your Mac Dock or Applications folder as a standalone offline app.',
        steps: [
          'In Safari (macOS Sonoma+): open the "File" menu (or Share icon) and choose "Add to Dock...".',
          'In Chrome or Edge: click the Install icon in the right side of the address bar, or open menu -> "Apps" -> "Install SBraille".',
          'If SBraille is inside an embedded frame, open it in a full browser tab first, then install.'
        ]
      };
    case 'chromeos':
    case 'linux':
      return {
        heading: platform === 'chromeos' ? 'Install SBraille on Chromebook' : 'Install SBraille on Linux',
        summary: 'Install SBraille as an offline desktop app in your App Launcher.',
        steps: [
          isFirefox
            ? 'In Firefox on desktop, open SBraille in Chrome, Brave, or Edge to install as a standalone app (Firefox still caches SBraille offline in your tab).'
            : 'Click the Install icon in the right side of the address bar in Chrome, Brave, or Edge.',
          'Or open the browser menu -> "Cast, save, and share" (or "Apps") -> "Install SBraille".',
          'Launch SBraille anytime from your App Launcher, even without internet.'
        ]
      };
    case 'windows':
    default:
      return {
        heading: 'Install SBraille on Windows & ElBraille',
        summary: 'Install SBraille as a standalone offline Windows application compatible with NVDA, JAWS, Narrator, ElBraille, and InsideOne.',
        steps: [
          isFirefox
            ? 'Firefox desktop does not expose a web install popup — open SBraille in Microsoft Edge or Google Chrome to install as a Start Menu app.'
            : 'Click the Install icon in the right side of the Microsoft Edge or Google Chrome address bar.',
          'Or open the three-dot browser menu -> "Apps" -> "Install SBraille".',
          'If SBraille is open inside an embedded preview frame, open it in a full browser tab first, then click Install.'
        ]
      };
  }
}

let globalListenersAttached = false;

async function ensurePersistentOfflineStorageAndAssets(): Promise<{
  persisted: boolean;
  cachedCount: number;
}> {
  let persisted = false;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { persisted: false, cachedCount: 0 };
  }

  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const alreadyPersisted = await navigator.storage.persisted?.();
      if (alreadyPersisted) {
        persisted = true;
      } else {
        persisted = Boolean(await navigator.storage.persist());
      }
    }
  } catch {
    // Ignore storage persistence permission errors
  }

  // Warm up essential welcome & farewell voice clips + app shell in CacheStorage for 100% offline readiness
  if ('caches' in window && navigator.onLine) {
    try {
      const cache = await caches.open('sbraille-offline-media-cache');
      const coreOfflineUrls = [
        '/welcome-audio/welcome-kore.wav',
        '/welcome-audio/welcome-puck.wav',
        '/welcome-audio/welcome-zephyr.wav',
        '/welcome-audio/welcome-charon.wav',
        '/welcome-audio/welcome-fenrir.wav',
        '/farewell-audio/farewell-kore.wav',
        '/farewell-audio/farewell-puck.wav',
        '/farewell-audio/farewell-zephyr.wav',
        '/farewell-audio/farewell-charon.wav',
        '/farewell-audio/farewell-fenrir.wav'
      ];
      await Promise.all(
        coreOfflineUrls.map(async (url) => {
          try {
            const match = await cache.match(url);
            if (!match) {
              const res = await fetch(url, { cache: 'force-cache' });
              if (res && res.ok) {
                await cache.put(url, res);
              }
            }
          } catch {
            // ignore missing or offline clip fetch
          }
        })
      );
    } catch {
      // Ignore CacheStorage errors in restricted frames
    }
  }

  const cachedCount = await countCachedOfflineAssets();
  setSharedUpdateState({
    storagePersisted: persisted,
    cachedAssetCount: cachedCount,
    offlineReady: sharedUpdateState.offlineReady || cachedCount > 0
  });
  return { persisted, cachedCount };
}

async function runSilentBackgroundUpdateCheck(autoApplyOnLaunch = true) {
  if (typeof navigator === 'undefined' || !navigator.onLine) return;
  try {
    const previousMeta = loadAndSyncPersistedUpdateMeta();
    const checkedIso = new Date().toISOString();
    const manifest = await fetchRemoteVersionManifest();
    let hasRemoteUpdate = false;
    let latestReleaseAt = sharedUpdateState.latestReleaseAt;
    let latestReleaseVersion = sharedUpdateState.latestReleaseVersion;
    const remoteBuildId = manifest?.buildId || CURRENT_BUILD_ID;

    const remoteBuildNum = manifest?.buildNumber !== undefined ? Number(manifest.buildNumber) : NaN;
    const localBuildNum = Number(CURRENT_BUILD_NUMBER);
    if (Number.isFinite(remoteBuildNum) && Number.isFinite(localBuildNum) && remoteBuildNum > localBuildNum) {
      hasRemoteUpdate = true;
    }

    if (manifest?.updatedAt) {
      latestReleaseAt = manifest.updatedAt;
      latestReleaseVersion = manifest.version || CURRENT_APP_VERSION;
      if (
        (manifest.buildId && manifest.buildId !== previousMeta.latestReleaseBuildId) ||
        new Date(manifest.updatedAt).getTime() > new Date(previousMeta.latestReleaseAt || 0).getTime() + 1000
      ) {
        hasRemoteUpdate = true;
      }
    }

    let swWaiting = false;
    const reg = sharedSWRegistration || (await navigator.serviceWorker?.getRegistration?.()) || null;
    if (reg) {
      sharedSWRegistration = reg;
      await reg.update().catch(() => {});
      if (reg.installing) {
        await new Promise<void>((resolve) => {
          const worker = reg.installing;
          if (!worker) {
            resolve();
            return;
          }
          const timeout = window.setTimeout(() => resolve(), 6000);
          worker.addEventListener('statechange', () => {
            if (
              worker.state === 'installed' ||
              worker.state === 'activated' ||
              worker.state === 'redundant'
            ) {
              window.clearTimeout(timeout);
              resolve();
            }
          });
        });
      }
      if (reg.waiting) {
        swWaiting = true;
        hasRemoteUpdate = true;
      }
    }

    if (hasRemoteUpdate && autoApplyOnLaunch) {
      // Automatically apply the update on launch!
      const nowIso = new Date().toISOString();
      const { persisted, cachedCount } = await ensurePersistentOfflineStorageAndAssets();
      savePersistedUpdateMeta({
        installedBuildId: remoteBuildId,
        userLastUpdatedAt: nowIso,
        latestReleaseAt,
        latestReleaseVersion,
        latestReleaseBuildId: remoteBuildId,
        lastCheckedAt: checkedIso
      });

      setSharedUpdateState({
        needRefresh: false,
        updateStatus: 'up-to-date',
        userLastUpdatedAt: nowIso,
        latestReleaseAt,
        latestReleaseVersion,
        lastCheckedAt: checkedIso,
        cachedAssetCount: cachedCount,
        storagePersisted: persisted,
        updateMessage: `SBraille automatically checked for updates and updated to the latest release (${formatPakistanStandardTime(latestReleaseAt)}).`
      });

      if (swWaiting) {
        try {
          const sessionReloadGuardKey = `sbraille_auto_sw_reloaded_${remoteBuildId}`;
          if (sessionStorage.getItem(sessionReloadGuardKey) !== 'true') {
            sessionStorage.setItem(sessionReloadGuardKey, 'true');
            if (sharedUpdateRunner) {
              await sharedUpdateRunner(true);
              return;
            }
            if (reg?.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              window.setTimeout(() => {
                window.location.reload();
              }, 600);
              return;
            }
          }
        } catch {
          // Ignore sessionStorage restrictions
        }
      }
      return;
    }

    savePersistedUpdateMeta({
      latestReleaseAt,
      latestReleaseVersion,
      latestReleaseBuildId: remoteBuildId,
      lastCheckedAt: checkedIso
    });

    if (hasRemoteUpdate) {
      setSharedUpdateState({
        needRefresh: true,
        updateStatus: 'update-available',
        latestReleaseAt,
        latestReleaseVersion,
        lastCheckedAt: checkedIso,
        updateMessage: `A new SBraille update is available (latest updated ${formatPakistanStandardTime(latestReleaseAt)}).`
      });
    } else {
      setSharedUpdateState({
        needRefresh: false,
        updateStatus: 'up-to-date',
        latestReleaseAt,
        latestReleaseVersion,
        lastCheckedAt: checkedIso,
        updateMessage: `SBraille automatically checked for updates on launch and is up to date (${formatPakistanStandardTime(latestReleaseAt)}).`
      });
    }
  } catch {
    // Never disturb user on silent check failure
  }
}

function ensureGlobalPWAListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    sharedDeferredPrompt = null;
    const nowIso = new Date().toISOString();
    savePersistedUpdateMeta({
      installedBuildId: CURRENT_BUILD_ID,
      userLastUpdatedAt: nowIso
    });
    setSharedUpdateState({ userLastUpdatedAt: nowIso });
    notifyPromptListeners();
  });

  // Automatically check and apply updates when opening SBraille
  window.setTimeout(() => {
    void runSilentBackgroundUpdateCheck(true);
  }, 800);

  // Automatically check and apply updates silently in background when device reconnects online
  window.addEventListener('online', () => {
    window.setTimeout(() => {
      void runSilentBackgroundUpdateCheck(true);
    }, 1000);
  });

  // Request persistent storage and warm up core offline assets after initial render
  window.setTimeout(() => {
    void ensurePersistentOfflineStorageAndAssets();
  }, 1500);
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(sharedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectIsStandaloneInstalled());
  const [platform] = useState<DetectedPlatform>(() => detectPlatform());
  const [brailleDeviceEnv] = useState<BrailleDeviceEnv>(() => detectBrailleDeviceEnv());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [updateState, setUpdateState] = useState<SharedPWAUpdateState>(sharedUpdateState);

  useEffect(() => {
    ensureGlobalPWAListeners();

    const syncPrompt = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      setIsInstalled(detectIsStandaloneInstalled());
    };
    const syncUpdate = () => {
      setUpdateState({ ...sharedUpdateState });
    };
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    promptListeners.add(syncPrompt);
    updateListeners.add(syncUpdate);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then(async (reg) => {
          const cachedCount = await countCachedOfflineAssets();
          if (reg) {
            sharedSWRegistration = reg;
            const hasWaiting = Boolean(reg.waiting);
            setSharedUpdateState({
              swRegistered: true,
              offlineReady: true,
              cachedAssetCount: cachedCount,
              ...(hasWaiting
                ? {
                    needRefresh: true,
                    updateStatus: 'update-available',
                    updateMessage:
                      'A new SBraille offline update is ready! Click "Apply Update & Reload" to switch to the latest version.'
                  }
                : {})
            });
          } else if (cachedCount > 0) {
            setSharedUpdateState({ cachedAssetCount: cachedCount, offlineReady: true });
          }
        })
        .catch(() => {
          // ignore SW inspection error
        });
    }

    const mqStandalone = window.matchMedia?.('(display-mode: standalone)');
    const mqMinimal = window.matchMedia?.('(display-mode: minimal-ui)');
    const handleDisplayModeChange = () => setIsInstalled(detectIsStandaloneInstalled());

    // Compatible with modern Chromium AND Android 8.1 WebViews (BrailleNote Touch Plus)
    if (mqStandalone?.addEventListener) {
      mqStandalone.addEventListener('change', handleDisplayModeChange);
    } else if (mqStandalone && 'addListener' in mqStandalone) {
      (mqStandalone as MediaQueryList).addListener(handleDisplayModeChange);
    }
    if (mqMinimal?.addEventListener) {
      mqMinimal.addEventListener('change', handleDisplayModeChange);
    } else if (mqMinimal && 'addListener' in mqMinimal) {
      (mqMinimal as MediaQueryList).addListener(handleDisplayModeChange);
    }

    return () => {
      promptListeners.delete(syncPrompt);
      updateListeners.delete(syncUpdate);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (mqStandalone?.removeEventListener) {
        mqStandalone.removeEventListener('change', handleDisplayModeChange);
      } else if (mqStandalone && 'removeListener' in mqStandalone) {
        (mqStandalone as MediaQueryList).removeListener(handleDisplayModeChange);
      }
      if (mqMinimal?.removeEventListener) {
        mqMinimal.removeEventListener('change', handleDisplayModeChange);
      } else if (mqMinimal && 'removeListener' in mqMinimal) {
        (mqMinimal as MediaQueryList).removeListener(handleDisplayModeChange);
      }
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = sharedDeferredPrompt || deferredPrompt;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      sharedDeferredPrompt = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      notifyPromptListeners();
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const checkForOfflineUpdate = useCallback(async (): Promise<UpdateCheckResult> => {
    const checkedIso = new Date().toISOString();
    const checkedPKT = formatPakistanStandardTime(checkedIso);
    const userLastPKT = formatPakistanStandardTime(sharedUpdateState.userLastUpdatedAt);
    const knownLatestPKT = formatPakistanStandardTime(sharedUpdateState.latestReleaseAt);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cachedCount = await countCachedOfflineAssets();
      const message = `You are currently offline. Your cached offline copy is ready (last updated ${userLastPKT}). Connect to the internet to check for newer SBraille releases.`;
      savePersistedUpdateMeta({ lastCheckedAt: checkedIso });
      setSharedUpdateState({
        updateStatus: 'offline',
        updateMessage: message,
        lastCheckedAt: checkedIso,
        cachedAssetCount: cachedCount
      });
      return {
        status: 'offline',
        updateAvailable: false,
        message,
        userLastUpdatedPKT: userLastPKT,
        latestReleasePKT: knownLatestPKT,
        lastCheckedPKT: checkedPKT,
        cachedAssetCount: cachedCount
      };
    }

    setSharedUpdateState({
      updateStatus: 'checking',
      updateMessage: 'Checking SBraille server and verifying offline cache...'
    });

    try {
      // 1. Fetch live, uncached /version.json from server to know exact latest SBraille release timestamp
      const manifest = await fetchRemoteVersionManifest();
      const latestReleaseIso = manifest?.updatedAt || sharedUpdateState.latestReleaseAt || CURRENT_BUILD_TIME;
      const latestReleaseVersion = manifest?.version || CURRENT_APP_VERSION;
      const latestReleasePKT = formatPakistanStandardTime(latestReleaseIso);

      let remoteBuildNewer = false;
      const remoteBuildNum = manifest?.buildNumber !== undefined ? Number(manifest.buildNumber) : NaN;
      const localBuildNum = Number(CURRENT_BUILD_NUMBER);
      if (Number.isFinite(remoteBuildNum) && Number.isFinite(localBuildNum) && remoteBuildNum > localBuildNum) {
        remoteBuildNewer = true;
      } else if (manifest?.buildId && manifest.buildId !== CURRENT_BUILD_ID) {
        remoteBuildNewer = true;
      } else if (
        manifest?.updatedAt &&
        new Date(manifest.updatedAt).getTime() > new Date(CURRENT_BUILD_TIME).getTime() + 1000
      ) {
        remoteBuildNewer = true;
      }

      // 2. Trigger Service Worker update & wait for installing worker to finish downloading offline assets
      let swWaiting = false;
      let swRegistered = sharedUpdateState.swRegistered;
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        let reg = sharedSWRegistration || (await navigator.serviceWorker.getRegistration()) || null;
        if (reg) {
          swRegistered = true;
          sharedSWRegistration = reg;
          await reg.update().catch(() => {});

          if (reg.installing) {
            await new Promise<void>((resolve) => {
              const worker = reg!.installing;
              if (!worker) {
                resolve();
                return;
              }
              const timeout = window.setTimeout(() => resolve(), 9000);
              worker.addEventListener('statechange', () => {
                if (
                  worker.state === 'installed' ||
                  worker.state === 'activated' ||
                  worker.state === 'redundant'
                ) {
                  window.clearTimeout(timeout);
                  resolve();
                }
              });
            });
          }

          reg = (await navigator.serviceWorker.getRegistration()) || reg;
          swWaiting = Boolean(reg?.waiting);
        }
      }

      // 3. Ensure persistent storage & offline media cache are warmed up for seamless offline usage
      const { persisted, cachedCount } = await ensurePersistentOfflineStorageAndAssets();

      savePersistedUpdateMeta({
        latestReleaseAt: latestReleaseIso,
        latestReleaseVersion,
        latestReleaseBuildId: manifest?.buildId || CURRENT_BUILD_ID,
        lastCheckedAt: checkedIso
      });

      const updateAvailable = swWaiting || remoteBuildNewer || sharedUpdateState.needRefresh;

      if (updateAvailable) {
        const message = `New SBraille update is available! Latest release updated on ${latestReleasePKT}. Click "Apply Update & Reload" to install it for offline use.`;
        setSharedUpdateState({
          swRegistered,
          offlineReady: true,
          needRefresh: true,
          updateStatus: 'update-available',
          updateMessage: message,
          latestReleaseAt: latestReleaseIso,
          latestReleaseVersion,
          latestReleaseNotes: manifest?.releaseNotes || sharedUpdateState.latestReleaseNotes,
          lastCheckedAt: checkedIso,
          cachedAssetCount: cachedCount,
          storagePersisted: persisted
        });
        return {
          status: 'update-available',
          updateAvailable: true,
          message,
          userLastUpdatedPKT: userLastPKT,
          latestReleasePKT,
          lastCheckedPKT: checkedPKT,
          cachedAssetCount: cachedCount
        };
      }

      const message = `SBraille is already up to date! Latest release: ${latestReleasePKT}. Offline cache is verified and ready.`;
      setSharedUpdateState({
        swRegistered,
        offlineReady: true,
        needRefresh: false,
        updateStatus: 'up-to-date',
        updateMessage: message,
        latestReleaseAt: latestReleaseIso,
        latestReleaseVersion,
        latestReleaseNotes: manifest?.releaseNotes || sharedUpdateState.latestReleaseNotes,
        lastCheckedAt: checkedIso,
        cachedAssetCount: cachedCount,
        storagePersisted: persisted
      });
      return {
        status: 'up-to-date',
        updateAvailable: false,
        message,
        userLastUpdatedPKT: userLastPKT,
        latestReleasePKT,
        lastCheckedPKT: checkedPKT,
        cachedAssetCount: cachedCount
      };
    } catch {
      const cachedCount = await countCachedOfflineAssets();
      const message =
        'Could not reach the SBraille update server right now. Your saved offline version remains ready to use.';
      savePersistedUpdateMeta({ lastCheckedAt: checkedIso });
      setSharedUpdateState({
        updateStatus: 'error',
        updateMessage: message,
        lastCheckedAt: checkedIso,
        cachedAssetCount: cachedCount
      });
      return {
        status: 'error',
        updateAvailable: false,
        message,
        userLastUpdatedPKT: userLastPKT,
        latestReleasePKT: knownLatestPKT,
        lastCheckedPKT: checkedPKT,
        cachedAssetCount: cachedCount
      };
    }
  }, []);

  const applyOfflineUpdate = useCallback(async () => {
    const nowIso = new Date().toISOString();
    savePersistedUpdateMeta({
      userLastUpdatedAt: nowIso,
      lastCheckedAt: nowIso
    });
    setSharedUpdateState({
      updateStatus: 'updating',
      updateMessage: 'Applying latest SBraille offline update and reloading...',
      userLastUpdatedAt: nowIso
    });

    try {
      // Wait for new service worker to take control cleanly before reloading
      let reloaded = false;
      const triggerReload = () => {
        if (reloaded) return;
        reloaded = true;
        window.location.reload();
      };

      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('controllerchange', triggerReload, { once: true });
      }

      if (sharedUpdateRunner) {
        await sharedUpdateRunner(true);
        window.setTimeout(triggerReload, 900);
        return;
      }

      const reg = sharedSWRegistration || (await navigator.serviceWorker?.getRegistration?.());
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        window.setTimeout(triggerReload, 900);
        return;
      }

      triggerReload();
    } catch {
      window.location.reload();
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIOS: platform === 'ios',
    isOnline,
    platform,
    isBrailleNotetaker: brailleDeviceEnv.isBrailleNotetaker,
    detectedNotetakerName: brailleDeviceEnv.detectedNotetakerName,
    isAndroidWebView: brailleDeviceEnv.isAndroidWebView,
    isIframe: brailleDeviceEnv.isIframe,
    isEmbeddedWebView: brailleDeviceEnv.isEmbeddedWebView,
    install,
    saveOfflineAppCache,
    swRegistered: updateState.swRegistered,
    offlineReady: updateState.offlineReady,
    needRefresh: updateState.needRefresh,
    updateStatus: updateState.updateStatus,
    updateMessage: updateState.updateMessage,
    appVersion: updateState.appVersion,
    buildNumber: updateState.buildNumber,
    displayVersion: updateState.displayVersion,
    userLastUpdatedAt: updateState.userLastUpdatedAt,
    userLastUpdatedPKT: formatPakistanStandardTime(updateState.userLastUpdatedAt),
    latestReleaseAt: updateState.latestReleaseAt,
    latestReleasePKT: formatPakistanStandardTime(updateState.latestReleaseAt),
    latestReleaseNotes: updateState.latestReleaseNotes,
    lastCheckedAt: updateState.lastCheckedAt,
    lastCheckedPKT: formatPakistanStandardTime(updateState.lastCheckedAt),
    cachedAssetCount: updateState.cachedAssetCount,
    storagePersisted: updateState.storagePersisted,
    checkForOfflineUpdate,
    applyOfflineUpdate
  };
}
