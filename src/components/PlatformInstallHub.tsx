import React, { useState } from 'react';
import {
  Smartphone,
  Monitor,
  Laptop,
  Tablet,
  Globe,
  Download,
  CheckCircle2,
  HardDriveDownload,
  WifiOff,
  Loader2,
  ExternalLink,
  Tv,
  Copy,
  Check,
  FileCode2,
  Bookmark,
} from 'lucide-react';
import { usePWAInstall, DetectedPlatform } from '../hooks/usePWAInstall';
import { SBRAILLE_TOUR_SLIDES, TOUR_IMAGES, TourLanguage } from '../data/sbrailleTourData';
import { triggerBlobDownload } from '../utils/tourPackageExporter';
import { screenReader } from '../utils/screenReaderAssistant';

interface PlatformInstallHubProps {
  language: TourLanguage;
}

type InstallPlatformId = 'braille-device' | 'android' | 'windows' | 'ios' | 'macos' | 'chromeos';

interface PlatformCardMeta {
  id: InstallPlatformId;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  screenReaderNoteEn: string;
  screenReaderNoteUr: string;
  stepsEn: string[];
  stepsUr: string[];
  shortcutType?: 'windows-url' | 'mac-webloc' | 'linux-desktop';
}

const PLATFORM_CARDS: PlatformCardMeta[] = [
  {
    id: 'braille-device',
    icon: Tv,
    titleEn: 'Braille Displays & Notetakers',
    titleUr: 'بریل ڈسپلے اور نوٹ ٹیکرز',
    subtitleEn: 'BrailleNote Touch Plus, Braille Sense 6, ElBraille & More',
    subtitleUr: 'بریل نوٹ ٹچ پلس، بریل سینس ۶، ایل بریل وغیرہ',
    screenReaderNoteEn: 'KeySoft / KeyWeb, HIMS Polaris, Windows JAWS, InsideOne & APH Monarch',
    screenReaderNoteUr: 'کی سافٹ / کی ویب، بریل سینس، ایل بریل اور مونارک کے لیے خاص رہنمائی',
    stepsEn: [
      'If SBraille opened inside KeyWeb, WhatsApp, or an embedded browser, copy the link below and open it directly in Google Chrome or Microsoft Edge.',
      'On BrailleNote Touch Plus & Braille Sense 6: press the browser menu (⋮) in Chrome and select "Install app" or "Add to Home screen" so it appears in All Applications.',
      'On ElBraille or InsideOne (Windows): open SBraille in Edge or Chrome and select Apps -> "Install SBraille".',
      'If your built-in browser blocks Home screen icons, tap "Save Offline Cache" above so SBraille works offline directly inside the browser.',
    ],
    stepsUr: [
      'اگر ایس بریل کی ویب یا کسی ایپ کے اندر براؤزر میں کھلا ہے تو نیچے "لنک کاپی کریں" دبائیں اور گوگل کروم یا ایج میں کھولیں۔',
      'بریل نوٹ ٹچ پلس اور بریل سینس ۶ پر: کروم مینو (⋮) کھول کر "Install app" یا "Add to Home screen" منتخب کریں۔',
      'ایل بریل یا ان سائیڈ ون (ونڈوز) پر: مائیکروسافٹ ایج یا کروم میں Apps → "Install SBraille" دبائیں۔',
      'اگر بلٹ ان براؤزر آئیکن انسٹال نہ ہونے دے تو اوپر "آف لائن ڈیٹا محفوظ کریں" دبائیں تاکہ یہ آف لائن چلے۔',
    ],
  },
  {
    id: 'android',
    icon: Smartphone,
    titleEn: 'Install on Android',
    titleUr: 'اینڈرائیڈ پر انسٹال کریں',
    subtitleEn: 'Phones, Tablets & BrailleNote Touch Plus',
    subtitleUr: 'فونز، ٹیبلیٹس اور بریل نوٹ ٹچ پلس',
    screenReaderNoteEn: 'Works cleanly with Android 8–17 TalkBack & Braille Display',
    screenReaderNoteUr: 'اینڈرائیڈ ۸ تا ۱۷ ٹاک بیک اور بریل ڈسپلے کے ساتھ مکمل ہم آہنگ',
    stepsEn: [
      'Open SBraille in Google Chrome, Microsoft Edge, or Samsung Internet.',
      'Tap the button below — or open the browser menu (⋮) and tap "Install app" or "Add to Home screen".',
      'Confirm "Install" — SBraille appears as a full standalone app on your home screen and works 100% offline.',
    ],
    stepsUr: [
      'گوگل کروم، مائیکروسافٹ ایج، یا سیمسنگ انٹرنیٹ میں ایس بریل کھولیں۔',
      'نیچے موجود انسٹال بٹن دبائیں — یا براؤزر مینو (⋮) کھول کر "Install app" یا "Add to Home screen" منتخب کریں۔',
      '"Install" کی تصدیق کریں — ایس بریل آپ کی ہوم اسکرین پر مکمل ایپ بن جائے گا اور آف لائن بھی چلے گا۔',
    ],
  },
  {
    id: 'windows',
    icon: Monitor,
    titleEn: 'Install on Windows',
    titleUr: 'ونڈوز پر انسٹال کریں',
    subtitleEn: 'Windows 10 & 11 (Edge / Chrome)',
    subtitleUr: 'ونڈوز ۱۰ اور ۱۱ (ایج / کروم)',
    screenReaderNoteEn: 'Full Start Menu & Desktop App — NVDA, JAWS & Narrator ready',
    screenReaderNoteUr: 'اسٹارٹ مینو اور ڈیسک ٹاپ ایپ — این وی ڈی اے، جاز اور نیریٹر کے لیے بہترین',
    stepsEn: [
      'Open SBraille in Microsoft Edge or Google Chrome on Windows.',
      'Click "Install Now" below — or press Alt + F (Edge) → Apps → "Install SBraille", or click the Install icon in the address bar.',
      'Pin SBraille to your Taskbar or Desktop for instant offline launching with no browser clutter.',
    ],
    stepsUr: [
      'ونڈوز پر مائیکروسافٹ ایج یا گوگل کروم میں ایس بریل کھولیں۔',
      'نیچے "ابھی انسٹال کریں" بٹن دبائیں — یا ایڈریس بار میں انسٹال آئیکن یا ایج مینو (Apps → Install SBraille) منتخب کریں۔',
      'فوری آف لائن استعمال کے لیے ایس بریل کو ٹاسک بار یا ڈیسک ٹاپ پر پن کر لیں۔',
    ],
    shortcutType: 'windows-url',
  },
  {
    id: 'ios',
    icon: Tablet,
    titleEn: 'Install on iPhone & iPad',
    titleUr: 'آئی فون اور آئی پیڈ پر انسٹال کریں',
    subtitleEn: 'iOS & iPadOS Safari (Offline App)',
    subtitleUr: 'آئی او ایس سفاری (آف لائن ایپ)',
    screenReaderNoteEn: 'VoiceOver & Braille Screen Input (BSI) ready',
    screenReaderNoteUr: 'وائس اوور اور بریل اسکرین ان پٹ کے ساتھ مکمل ہم آہنگ',
    stepsEn: [
      'Open SBraille in Apple Safari on your iPhone or iPad.',
      'Tap the Share button (square with upward arrow) in the Safari toolbar (VoiceOver announces "Share").',
      'Swipe down and double-tap "Add to Home Screen", then tap "Add" — SBraille opens full-screen offline like a native app.',
    ],
    stepsUr: [
      'اپنے آئی فون یا آئی پیڈ پر ایپل سفاری (Safari) میں ایس بریل کھولیں۔',
      'سفاری ٹول بار میں "Share" بٹن (اوپر تیر والا مربع آئیکن) دبائیں۔',
      'نیچے سکرول کر کے "Add to Home Screen" منتخب کریں اور "Add" دبا دیں — ایس بریل آف لائن ایپ کے طور پر شامل ہو جائے گا۔',
    ],
  },
  {
    id: 'macos',
    icon: Laptop,
    titleEn: 'Install on Mac',
    titleUr: 'میک (macOS) پر انسٹال کریں',
    subtitleEn: 'macOS Safari 17+, Chrome & Edge',
    subtitleUr: 'میک او ایس سفاری، کروم اور ایج',
    screenReaderNoteEn: 'Adds SBraille straight to your Mac Dock with VoiceOver',
    screenReaderNoteUr: 'وائس اوور کے ساتھ براہِ راست میک ڈاک (Dock) میں شامل کریں',
    stepsEn: [
      'In Safari (macOS Sonoma or newer): Click File → "Add to Dock…" in the top menu bar, then click Add.',
      'In Chrome or Edge: Click "Install Now" below or click the Install icon in the address bar.',
      'Launch SBraille anytime directly from your Mac Dock or Applications folder, even without internet.',
    ],
    stepsUr: [
      'سفاری (macOS Sonoma یا جدید) میں اوپر مینو سے File → "Add to Dock…" پر کلک کریں۔',
      'کروم یا ایج میں نیچے "ابھی انسٹال کریں" بٹن یا ایڈریس بار کا انسٹال آئیکن دبائیں۔',
      'اب آپ انٹرنیٹ کے بغیر بھی براہِ راست میک ڈاک سے ایس بریل کھول سکتے ہیں۔',
    ],
    shortcutType: 'mac-webloc',
  },
  {
    id: 'chromeos',
    icon: Globe,
    titleEn: 'Chromebook & Linux',
    titleUr: 'کروم بُک اور لینکس',
    subtitleEn: 'ChromeOS & Linux Desktop (Chrome / Brave / Edge)',
    subtitleUr: 'کروم او ایس اور لینکس ڈیسک ٹاپ',
    screenReaderNoteEn: 'Works with ChromeVox and Orca screen readers offline',
    screenReaderNoteUr: 'کروم ووکس اور اورکا اسکرین ریڈر کے ساتھ آف لائن چلتا ہے',
    stepsEn: [
      'Open SBraille in Chrome, Brave, or Edge.',
      'Click "Install Now" below or click the Install SBraille icon on the right side of the address bar.',
      'SBraille installs to your App Launcher with complete offline Braille fonts, sound packs, and tables.',
    ],
    stepsUr: [
      'کروم، بریو، یا ایج میں ایس بریل کھولیں۔',
      'نیچے "ابھی انسٹال کریں" بٹن یا ایڈریس بار میں موجود انسٹال آئیکن دبائیں۔',
      'ایس بریل تمام آف لائن بریل فونٹس، آوازوں اور جدولوں سمیت آپ کے ایپ لانچر میں انسٹال ہو جائے گا۔',
    ],
    shortcutType: 'linux-desktop',
  },
];

function mapDetectedToCard(detected: DetectedPlatform, isBrailleNotetaker?: boolean): InstallPlatformId {
  if (isBrailleNotetaker) return 'braille-device';
  if (detected === 'linux') return 'chromeos';
  return detected;
}

export const PlatformInstallHub: React.FC<PlatformInstallHubProps> = ({ language }) => {
  const isUr = language === 'ur';
  const {
    isInstallable,
    isInstalled,
    platform,
    isBrailleNotetaker,
    isEmbeddedWebView,
    isOnline,
    install
  } = usePWAInstall();
  const detectedCardId = mapDetectedToCard(platform, isBrailleNotetaker);

  const [selectedPlatform, setSelectedPlatform] = useState<InstallPlatformId>(detectedCardId);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [bookmarkCopied, setBookmarkCopied] = useState<boolean>(false);
  const [offlineCacheState, setOfflineCacheState] = useState<{
    busy: boolean;
    done: boolean;
    percent: number;
    message: string;
  } | null>(null);

  const readinessChecks = React.useMemo(() => {
    const hasWindow = typeof window !== 'undefined';
    const hasNav = typeof navigator !== 'undefined';
    return [
      {
        id: 'sw',
        label: isUr ? 'آف لائن سروس' : 'Service Worker',
        ok: hasNav && 'serviceWorker' in navigator,
      },
      {
        id: 'cache',
        label: isUr ? 'آف لائن کیش' : 'Offline Cache',
        ok: hasWindow && 'caches' in window,
      },
      {
        id: 'hid',
        label: 'USB-HID',
        ok: hasNav && 'hid' in navigator,
      },
      {
        id: 'serial',
        label: 'WebSerial',
        ok: hasNav && 'serial' in navigator,
      },
      {
        id: 'ble',
        label: 'Bluetooth LE',
        ok: hasNav && 'bluetooth' in navigator,
      },
    ];
  }, [isUr]);

  const activeMeta =
    PLATFORM_CARDS.find((p) => p.id === selectedPlatform) || PLATFORM_CARDS[0];

  const handleTriggerNativeInstall = async (targetPlatform: InstallPlatformId) => {
    setSelectedPlatform(targetPlatform);
    setInstallFeedback(null);

    if (isInstalled) {
      const msg = isUr
        ? 'ایس بریل پہلے ہی اس ڈیوائس پر آف لائن ایپ کے طور پر انسٹال ہے۔'
        : 'SBraille is already installed on this device for offline use.';
      setInstallFeedback(msg);
      screenReader.announce(msg, 'polite');
      return;
    }

    if (isInstallable && targetPlatform !== 'ios') {
      screenReader.announce(
        isUr ? 'ایس بریل انسٹالیشن ونڈو کھولی جا رہی ہے' : 'Opening SBraille install dialog',
        'assertive'
      );
      const accepted = await install();
      if (accepted) {
        const msg = isUr
          ? 'مبارک ہو! ایس بریل آپ کی ڈیوائس پر آف لائن استعمال کے لیے انسٹال ہو گیا ہے۔'
          : 'SBraille has been installed on your device for offline use!';
        setInstallFeedback(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }
    }

    const guideMsg = isUr
      ? `${activeMeta.titleUr} کے آسان مراحل نیچے دکھائے گئے ہیں۔`
      : `Step-by-step install guide opened for ${
          PLATFORM_CARDS.find((p) => p.id === targetPlatform)?.titleEn || targetPlatform
        }.`;
    setInstallFeedback(guideMsg);
    screenReader.announce(guideMsg, 'polite');
    document.getElementById('platform-install-instructions')?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCopyLinkForChrome = async () => {
    const appUrl = window.location.origin + '/';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(appUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = appUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setLinkCopied(true);
      const msg = isUr
        ? 'ایس بریل کا لنک کاپی ہو گیا۔ کروم یا ایج کھول کر پیسٹ کریں۔'
        : 'SBraille link copied. Open Google Chrome or Edge and paste it to install offline.';
      setInstallFeedback(msg);
      screenReader.announce(msg, 'assertive');
      window.setTimeout(() => setLinkCopied(false), 3000);
    } catch {
      setInstallFeedback(isUr ? `دستی طور پر کھولیں: ${appUrl}` : `Please open manually in Chrome: ${appUrl}`);
    }
  };

  const handleDownloadWindowsShortcut = () => {
    const appUrl = window.location.origin + '/';
    const content = `[InternetShortcut]\r\nURL=${appUrl}\r\nIconIndex=0\r\n`;
    const blob = new Blob([content], { type: 'application/internet-shortcut' });
    triggerBlobDownload(blob, 'SBraille_v1_Windows_Launcher.url');
    const msg = isUr
      ? 'ونڈوز ڈیسک ٹاپ لانچر شارٹ کٹ (.url) ڈاؤن لوڈ ہو گیا۔'
      : 'Windows desktop shortcut (.url) downloaded.';
    setInstallFeedback(msg);
    screenReader.announce(msg, 'polite');
  };

  const handleDownloadMacShortcut = () => {
    const appUrl = window.location.origin + '/';
    const content = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n  <key>URL</key>\n  <string>${appUrl}</string>\n</dict>\n</plist>\n`;
    const blob = new Blob([content], { type: 'application/xml' });
    triggerBlobDownload(blob, 'SBraille_v1_Mac_Launcher.webloc');
    const msg = isUr
      ? 'میک ڈیسک ٹاپ لانچر شارٹ کٹ (.webloc) ڈاؤن لوڈ ہو گیا۔'
      : 'macOS desktop shortcut (.webloc) downloaded.';
    setInstallFeedback(msg);
    screenReader.announce(msg, 'polite');
  };

  const handleDownloadLinuxDesktopLauncher = () => {
    const appUrl = window.location.origin + '/';
    const content = `[Desktop Entry]\nVersion=1.0\nType=Application\nName=SBraille\nGenericName=Braille Transcriber\nComment=Every Dot. Every Device. Everywhere.\nExec=xdg-open ${appUrl}\nIcon=applications-accessibility\nTerminal=false\nCategories=Accessibility;Utility;Office;\n`;
    const blob = new Blob([content], { type: 'application/x-desktop' });
    triggerBlobDownload(blob, 'SBraille.desktop');
    const msg = isUr
      ? 'لینکس ڈیسک ٹاپ لانچر (.desktop) ڈاؤن لوڈ ہو گیا۔'
      : 'Linux desktop launcher (.desktop) downloaded.';
    setInstallFeedback(msg);
    screenReader.announce(msg, 'polite');
  };

  const handleDownloadUniversalHtmlLauncher = () => {
    const appUrl = window.location.origin + '/';
    const safeUrl = appUrl.replace(/"/g, '&quot;');
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SBraille — Universal Launcher</title>
  <meta http-equiv="refresh" content="1;url=${safeUrl}" />
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #0f172a; color: #f8fafc; min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    main { max-width: 520px; width: 100%; background: #152036; border: 1px solid rgba(148,163,184,0.28); border-radius: 16px; padding: 28px; }
    h1 { margin: 0 0 10px; font-size: 1.5rem; }
    p { margin: 0 0 18px; color: #cbd5e1; line-height: 1.6; }
    a { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 10px 18px; border-radius: 10px; font-weight: 700; text-decoration: none; margin: 4px 8px 4px 0; }
    .primary { background: #f59e0b; color: #0f172a; }
    .secondary { background: #1e293b; color: #f8fafc; border: 1px solid rgba(148,163,184,0.35); }
  </style>
</head>
<body>
  <main>
    <h1>Opening SBraille…</h1>
    <p>Every Dot. Every Device. Everywhere. If SBraille does not open automatically, use the button below.</p>
    <a class="primary" href="${safeUrl}">Launch SBraille App</a>
    <a class="secondary" href="https://sbraille.github.io/">Visit sbraille.github.io</a>
  </main>
</body>
</html>
`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, 'SBraille_Universal_Launcher.html');
    const msg = isUr
      ? 'یونیورسل ایچ ٹی ایم ایل لانچر (.html) ڈاؤن لوڈ ہو گیا — کسی بھی ڈیوائس پر چلے گا۔'
      : 'Universal HTML Launcher (.html) downloaded — works on every device.';
    setInstallFeedback(msg);
    screenReader.announce(msg, 'polite');
  };

  const handleCopyBookmark = async () => {
    const appUrl = window.location.origin + '/';
    const text = `SBraille — Every Dot. Every Device. Everywhere. | ${appUrl}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setBookmarkCopied(true);
      const msg = isUr ? 'بک مارک کا نام اور لنک کاپی ہو گیا۔' : 'Bookmark title and URL copied.';
      setInstallFeedback(msg);
      screenReader.announce(msg, 'polite');
      window.setTimeout(() => setBookmarkCopied(false), 3000);
    } catch {
      setInstallFeedback(text);
    }
  };

  /**
   * Explicitly warms the browser's offline Cache Storage with SBraille app assets,
   * all tour images, and active-language studio WAV narrations for reliable offline playback.
   */
  const handleSaveOfflineReady = async () => {
    if (offlineCacheState?.busy) return;
    if (typeof window === 'undefined' || !('caches' in window)) {
      setOfflineCacheState({
        busy: false,
        done: false,
        percent: 0,
        message: isUr
          ? 'اس براؤزر میں آف لائن کیش API دستیاب نہیں۔'
          : 'Offline Cache Storage is not available in this browser.',
      });
      return;
    }

    const urlsToCache: string[] = [
      '/',
      '/manifest.webmanifest',
      '/pwa-192x192.png',
      '/pwa-512x512.png',
      '/apple-touch-icon.png',
      '/welcome-audio/welcome-kore.wav',
      '/farewell-audio/farewell-kore.wav',
      ...Object.values(TOUR_IMAGES),
      ...SBRAILLE_TOUR_SLIDES.map((s) => `/tour-audio/${language}/${s.id}.mp3`),
    ];

    setOfflineCacheState({
      busy: true,
      done: false,
      percent: 5,
      message: isUr ? 'آف لائن ڈیٹا محفوظ کیا جا رہا ہے...' : 'Saving SBraille & tour media for offline use...',
    });

    try {
      const cache = await window.caches.open('sbraille-offline-tour-v2');
      let saved = 0;
      for (let i = 0; i < urlsToCache.length; i++) {
        const u = urlsToCache[i];
        try {
          const res = await fetch(u);
          if (res.ok) {
            await cache.put(u, res.clone());
            saved++;
          }
        } catch {
          // Skip unavailable URL gracefully
        }
        const pct = Math.round(((i + 1) / urlsToCache.length) * 100);
        setOfflineCacheState({
          busy: true,
          done: false,
          percent: pct,
          message: isUr
            ? `آف لائن محفوظ کیا جا رہا ہے (${i + 1}/${urlsToCache.length})...`
            : `Caching offline resources (${i + 1}/${urlsToCache.length})...`,
        });
      }

      const doneMsg = isUr
        ? `مکمل! ${saved} فائلیں (ایپ، ویلکم آڈیو، تصاویر اور اردو ٹور وائس اوور) آف لائن استعمال کے لیے محفوظ ہو گئیں۔`
        : `Ready! ${saved} files (app shell, welcome audio, tour images & ${
            isUr ? 'Urdu' : 'English'
          } voiceovers) saved for offline use.`;
      setOfflineCacheState({ busy: false, done: true, percent: 100, message: doneMsg });
      screenReader.announce(doneMsg, 'polite');
    } catch {
      setOfflineCacheState({
        busy: false,
        done: false,
        percent: 0,
        message: isUr
          ? 'آف لائن محفوظ کرنے میں رکاوٹ آئی۔ دوبارہ کوشش کریں۔'
          : 'Could not cache all offline resources. Please retry while online.',
      });
    }
  };

  return (
    <section
      className="rounded-2xl border border-slate-700/90 bg-slate-900/90 p-4 sm:p-5 space-y-4"
      aria-labelledby="install-hub-heading"
    >
      {/* Header + Smart One-Tap Current Device Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1" dir={isUr ? 'rtl' : 'ltr'}>
          <h3
            id="install-hub-heading"
            className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2"
          >
            <HardDriveDownload className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              {isUr
                ? 'آف لائن استعمال کے لیے ایس بریل انسٹال کریں (تمام ڈیوائسز)'
                : 'Install SBraille for Offline Use — All Platforms'}
            </span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {isUr
              ? 'اینڈرائیڈ، ونڈوز، آئی فون، آئی پیڈ، میک اور کروم بُک پر ایس بریل کو آف لائن ایپ کے طور پر انسٹال کریں — ۳۷۲ بریل ٹیبلز، ۲۶۰ ایمبوسرز، ۷۳ بریل ڈسپلے اور تمام ٹولز بغیر انٹرنیٹ تیار۔'
              : 'Install SBraille directly onto Android, Windows, iPhone, iPad, Mac, Linux, or Chromebook so fonts, 372 Braille tables, 260 embosser profiles, 73 displays, welcome audio, and exports work offline.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isInstalled ? (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2 min-h-[48px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isUr ? 'اس ڈیوائس پر انسٹال ہے' : 'Installed on This Device'}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleTriggerNativeInstall(detectedCardId)}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 min-h-[48px] shadow transition cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isInstallable
                  ? isUr
                    ? 'اس ڈیوائس پر ابھی انسٹال کریں'
                    : 'Install on This Device Now'
                  : isUr
                  ? 'انسٹال ہدایات دیکھیں'
                  : 'Install App (Guide)'}
              </span>
            </button>
          )}

          {(isEmbeddedWebView || isBrailleNotetaker || !isInstallable) && !isInstalled && (
            <button
              type="button"
              onClick={() => void handleCopyLinkForChrome()}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs flex items-center gap-2 min-h-[48px] transition cursor-pointer"
            >
              {linkCopied ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              )}
              <span>
                {linkCopied
                  ? isUr
                    ? 'لنک کاپی ہو گیا'
                    : 'Link Copied'
                  : isUr
                  ? 'کروم کے لیے لنک کاپی کریں'
                  : 'Copy Link for Chrome'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(offlineCacheState?.busy) || !isOnline}
            onClick={() => void handleSaveOfflineReady()}
            className="px-3.5 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 border border-sky-400/45 text-sky-200 font-bold text-xs flex items-center gap-2 min-h-[48px] transition"
            aria-label="Save SBraille app and tour media for offline use"
          >
            {offlineCacheState?.busy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isUr ? 'آف لائن ڈیٹا محفوظ کریں' : 'Save Offline Cache'}
            </span>
          </button>
        </div>
      </div>

      {/* Honest Browser & Hardware Readiness Check */}
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 text-xs"
        aria-label={isUr ? 'اس براؤزر کی دستیاب صلاحیتیں' : 'Browser readiness check'}
      >
        <span className="font-bold text-slate-300">
          {isUr ? 'ڈیوائس کی تیاری:' : 'Device readiness:'}
        </span>
        {readinessChecks.map((item) => (
          <span
            key={item.id}
            className={item.ok ? 'text-emerald-300 font-semibold' : 'text-slate-400'}
          >
            {item.label}: {item.ok ? (isUr ? 'دستیاب' : 'Ready') : isUr ? 'غیر دستیاب' : 'Not supported here'}
          </span>
        ))}
      </div>

      {/* Offline Cache Progress Feedback */}
      {offlineCacheState && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 text-xs text-sky-200 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{offlineCacheState.message}</span>
            <span className="font-mono tabular-nums">{offlineCacheState.percent}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-200"
              style={{ width: `${offlineCacheState.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* All-Platform Dedicated Install Buttons Grid */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
        role="group"
        aria-label={isUr ? 'مختلف ڈیوائسز کے انسٹال بٹن' : 'Install SBraille by platform'}
      >
        {PLATFORM_CARDS.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedPlatform === card.id;
          const isCurrentDevice = detectedCardId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => void handleTriggerNativeInstall(card.id)}
              aria-pressed={isSelected}
              aria-controls="platform-install-instructions"
              className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between gap-2 min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isSelected
                  ? 'bg-amber-400/15 border-amber-400 text-white shadow'
                  : 'bg-slate-950/80 border-slate-800 text-slate-200 hover:bg-slate-800/80 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-400'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                {isCurrentDevice && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {isUr ? 'آپ کی ڈیوائس' : 'Your Device'}
                  </span>
                )}
              </div>

              <div dir={isUr ? 'rtl' : 'ltr'} className="w-full space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  {isUr ? card.titleUr : card.titleEn}
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  {isUr ? card.subtitleUr : card.subtitleEn}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Platform Guided Offline Installer Panel */}
      <div
        id="platform-install-instructions"
        role="region"
        aria-live="polite"
        dir={isUr ? 'rtl' : 'ltr'}
        className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-amber-300">
              {isUr ? activeMeta.titleUr : activeMeta.titleEn}
            </h4>
            <p className="text-xs text-slate-400">
              {isUr ? activeMeta.screenReaderNoteUr : activeMeta.screenReaderNoteEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isInstallable && activeMeta.id !== 'ios' && !isInstalled && (
              <button
                type="button"
                onClick={() => void handleTriggerNativeInstall(activeMeta.id)}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 min-h-[42px]"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isUr ? 'ابھی انسٹال کریں' : 'Install App Now'}</span>
              </button>
            )}

            {activeMeta.shortcutType === 'windows-url' && (
              <button
                type="button"
                onClick={handleDownloadWindowsShortcut}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 min-h-[42px]"
              >
                <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>
                  {isUr ? 'ونڈوز ڈیسک ٹاپ شارٹ کٹ (.url)' : 'Download Windows Shortcut (.url)'}
                </span>
              </button>
            )}

            {activeMeta.shortcutType === 'mac-webloc' && (
              <button
                type="button"
                onClick={handleDownloadMacShortcut}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 min-h-[42px]"
              >
                <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>
                  {isUr ? 'میک ڈیسک ٹاپ شارٹ کٹ (.webloc)' : 'Download Mac Shortcut (.webloc)'}
                </span>
              </button>
            )}

            {activeMeta.shortcutType === 'linux-desktop' && (
              <button
                type="button"
                onClick={handleDownloadLinuxDesktopLauncher}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 min-h-[42px]"
              >
                <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>
                  {isUr ? 'لینکس ڈیسک ٹاپ لانچر (.desktop)' : 'Download Linux Launcher (.desktop)'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadUniversalHtmlLauncher}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 min-h-[42px]"
            >
              <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                {isUr ? 'یونیورسل لانچر (.html)' : 'Universal Launcher (.html)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyBookmark()}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 min-h-[42px]"
            >
              {bookmarkCopied ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              )}
              <span>
                {bookmarkCopied
                  ? isUr
                    ? 'بک مارک کاپی ہو گیا'
                    : 'Bookmark Copied'
                  : isUr
                  ? 'بک مارک کاپی کریں'
                  : 'Copy Bookmark'}
              </span>
            </button>
          </div>
        </div>

        <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {(isUr ? activeMeta.stepsUr : activeMeta.stepsEn).map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        {installFeedback && (
          <p role="status" aria-live="polite" className="text-xs font-semibold text-emerald-300 pt-1">
            {installFeedback}
          </p>
        )}
      </div>
    </section>
  );
};
