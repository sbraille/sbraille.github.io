import React, { useMemo, useState } from 'react';
import {
  Download,
  RefreshCw,
  ExternalLink,
  Monitor,
  Smartphone,
  Laptop,
  Globe,
  Clock,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import {
  SBRAILLE_DOWNLOADS_PAGE_URL,
  SBRAILLE_RELEASES_LATEST_URL,
  SBRAILLE_WEBSITE_URL,
  resolveInstallerDownload,
  useLatestReleaseInfo,
} from '../hooks/useLatestReleaseInfo';
import { PlatformInstallHub } from './PlatformInstallHub';
import { TourLanguage } from '../data/sbrailleTourData';
import { screenReader } from '../utils/screenReaderAssistant';

interface NativeDownloadsPanelProps {
  isOnline: boolean;
  language?: TourLanguage;
  compact?: boolean;
  showBackButton?: boolean;
  backLabel?: string;
  onBack?: () => void;
  onOpenUserGuide?: (chapterId?: string) => void;
}

function detectUserOsLabel(): string {
  if (typeof navigator === 'undefined') return '';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'Android detected — recommended: Android APK (.apk)';
  if (ua.includes('iphone') || ua.includes('ipad'))
    return 'iPhone or iPad detected — recommended: Safari Add to Home Screen';
  if (ua.includes('win')) return 'Windows detected — recommended: Windows Setup (.exe)';
  if (ua.includes('mac')) return 'macOS detected — recommended: Safari Add to Dock or Releases (.dmg)';
  if (ua.includes('linux') && !ua.includes('cros'))
    return 'Linux detected — recommended: .deb or .AppImage';
  return '';
}

export const NativeDownloadsPanel: React.FC<NativeDownloadsPanelProps> = ({
  isOnline,
  language = 'en',
  compact = false,
  showBackButton = false,
  backLabel = 'Back to Welcome',
  onBack,
  onOpenUserGuide,
}) => {
  const { releaseInfo, loading, error, lastCheckedLabel, refresh } = useLatestReleaseInfo(isOnline);
  const [refreshAnnouncement, setRefreshAnnouncement] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSetupGuides, setShowSetupGuides] = useState<boolean>(!compact);
  const detectedLine = useMemo(() => detectUserOsLabel(), []);

  const winSetupDl = resolveInstallerDownload(releaseInfo, 'windowsSetup');
  const winPortableDl = resolveInstallerDownload(releaseInfo, 'windowsPortable');
  const androidApkDl = resolveInstallerDownload(releaseInfo, 'androidApk');
  const linuxDebDl = resolveInstallerDownload(releaseInfo, 'linuxDeb');
  const linuxAppImageDl = resolveInstallerDownload(releaseInfo, 'linuxAppImage');
  const macDmgDl = resolveInstallerDownload(releaseInfo, 'macDmg');

  const winSetup = winSetupDl.asset;
  const winPortable = winPortableDl.asset;
  const androidApk = androidApkDl.asset;
  const linuxDeb = linuxDebDl.asset;
  const linuxAppImage = linuxAppImageDl.asset;
  const macDmg = macDmgDl.asset;

  const announceDownloadStart = (platformName: string, fileName: string) => {
    screenReader.announce(`Downloading ${platformName}: ${fileName}.`, 'polite');
  };

  const handleCopyDownloadLink = async (key: string, url: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      const msg = `${label} direct download link copied.`;
      setRefreshAnnouncement(msg);
      screenReader.announce(msg, 'polite');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2500);
    } catch {
      const msg = `Direct download link: ${url}`;
      setRefreshAnnouncement(msg);
      screenReader.announce(msg, 'polite');
    }
  };

  const handleRefreshBuildInfo = async () => {
    setRefreshAnnouncement('Checking latest installer build info…');
    screenReader.announce('Checking latest SBraille installer build info.', 'polite');
    const next = await refresh();
    const msg =
      next.source === 'fallback'
        ? `Could not check for the latest release right now. Showing last recorded build: ${next.builtAtDisplayPkt}.`
        : `Latest installer build updated: ${next.builtAtDisplayPkt} (${next.tag}).`;
    setRefreshAnnouncement(msg);
    screenReader.announce(msg, 'polite');
  };

  const formatMetaRow = (
    primary?: { tag?: string; sizeLabel?: string; updatedAtPkt?: string },
    secondary?: { label: string; tag?: string; sizeLabel?: string; updatedAtPkt?: string }
  ): string => {
    const parts: string[] = [];
    const primaryTag = primary?.tag;
    if (primaryTag && primaryTag !== releaseInfo.tag) parts.push(primaryTag);
    if (primary?.sizeLabel) parts.push(primary.sizeLabel);
    if (secondary?.sizeLabel) {
      const secTag = secondary.tag && secondary.tag !== primaryTag && secondary.tag !== releaseInfo.tag ? ` (${secondary.tag})` : '';
      parts.push(`${secondary.label}${secTag}: ${secondary.sizeLabel}`);
    }
    const latestPkt = primary?.updatedAtPkt || secondary?.updatedAtPkt || releaseInfo.builtAtDisplayPkt;
    if (latestPkt) parts.push(`Updated ${latestPkt}`);
    return parts.join(' · ');
  };

  return (
    <section
      aria-labelledby="sbraille-downloads-heading"
      className={compact ? 'space-y-4' : 'space-y-6'}
    >
      {/* Top Heading & Live Build Timestamp Bar */}
      <div className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            {showBackButton && onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer mb-1 min-h-[36px]"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{backLabel}</span>
              </button>
            )}
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Version {releaseInfo.version} · Official Release ({releaseInfo.tag}) · Offline Standalone Installers
            </p>
            <h2
              id="sbraille-downloads-heading"
              className={`${
                compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
              } font-extrabold text-white tracking-tight leading-tight font-display`}
            >
              Download SBraille for every device
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Every installer includes SBraille&rsquo;s 372 Braille tables, 260 embosser profiles, natural welcome voices, and full offline support — crafted for NVDA, JAWS, Narrator, TalkBack, VoiceOver, and Orca. Whenever a new version is released, the build date and time below updates automatically.
            </p>
            {detectedLine && (
              <p className="text-xs font-semibold text-emerald-300" aria-live="polite">
                {detectedLine}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefreshBuildInfo()}
              disabled={loading || !isOnline}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-55 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[44px] transition cursor-pointer whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{loading ? 'Checking Build…' : 'Refresh Build Info'}</span>
            </button>
            <a
              href={SBRAILLE_DOWNLOADS_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition whitespace-nowrap"
            >
              <span>Official Download Page</span>
              <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Live Latest Installer Build Metadata Row */}
        <div
          role="status"
          aria-live="polite"
          className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs sm:text-sm"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-200 tabular-nums">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              Latest installer build:{' '}
              <strong className="text-white font-extrabold">
                {releaseInfo.builtAtDisplayPkt}
              </strong>
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-400 font-mono text-xs">{releaseInfo.builtAtDisplayUtc}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {releaseInfo.source === 'fallback'
                ? 'Last saved release info'
                : 'Synced with latest official release'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
            {lastCheckedLabel && <span>Checked {lastCheckedLabel}</span>}
            <a
              href={releaseInfo.releaseUrl || SBRAILLE_RELEASES_LATEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 hover:text-sky-200 font-bold underline inline-flex items-center gap-1"
            >
              <span>Browse all installer files</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {(error || refreshAnnouncement) && (
          <p
            role="status"
            aria-live="polite"
            className={`text-xs font-semibold ${error ? 'text-amber-300' : 'text-emerald-300'}`}
          >
            {refreshAnnouncement || error}
          </p>
        )}
      </div>

      {/* Native Installer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Windows */}
        <article className="p-5 rounded-2xl bg-slate-950 border border-amber-400/50 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-300">
                Windows 10 &amp; 11 (64-bit) · NVDA, JAWS &amp; Narrator
              </span>
              <Monitor className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-extrabold text-white font-display">
              Windows Installer &amp; Portable (.exe)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Accessible setup wizard creating Desktop and Start Menu shortcuts while keeping your offline files across upgrades. Enables Chromium UIA/MSAA accessibility automatically, with <kbd className="text-amber-300 font-mono">Ctrl</kbd>+<kbd className="text-amber-300 font-mono">+</kbd>/<kbd className="text-amber-300 font-mono">-</kbd>/<kbd className="text-amber-300 font-mono">0</kbd> low-vision zoom.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {formatMetaRow(
                winSetup
                  ? { tag: winSetup.tag, sizeLabel: `Setup ${winSetup.sizeLabel}`, updatedAtPkt: winSetup.updatedAtPkt }
                  : undefined,
                winPortable
                  ? { label: 'Portable', tag: winPortable.tag, sizeLabel: winPortable.sizeLabel, updatedAtPkt: winPortable.updatedAtPkt }
                  : undefined
              )}
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/download-installer/windows-setup"
                download={winSetupDl.fileName}
                onClick={() => announceDownloadStart('Windows Setup', winSetupDl.fileName)}
                aria-label={`Download Windows Setup (${winSetupDl.fileName}${winSetup?.sizeLabel ? `, ${winSetup.sizeLabel}` : ''})`}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Setup (.exe)</span>
              </a>
              <a
                href="/api/download-installer/windows-portable"
                download={winPortableDl.fileName}
                onClick={() => announceDownloadStart('Windows Portable', winPortableDl.fileName)}
                aria-label={`Download Windows Portable (${winPortableDl.fileName}${winPortable?.sizeLabel ? `, ${winPortable.sizeLabel}` : ''})`}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <Download className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Portable (.exe)</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <a
                href={winSetupDl.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-sky-200 underline inline-flex items-center gap-1"
              >
                <span>GitHub Mirror (Setup)</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={winPortableDl.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-sky-200 underline inline-flex items-center gap-1"
              >
                <span>GitHub Mirror (Portable)</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </article>

        {/* Android */}
        <article className="p-5 rounded-2xl bg-slate-950 border border-emerald-400/50 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-300">
                Android 8+ · TalkBack, BrailleNote Touch Plus &amp; Braille Sense 6
              </span>
              <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-extrabold text-white font-display">
              Android Standalone App (.apk)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Direct standalone APK for Android phones, tablets, BrailleNote Touch Plus, and Braille Sense 6. Uses native Android text input so TalkBack, Braille Screen Input, Gboard, and KeySoft work cleanly inside every editor.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {formatMetaRow(
                androidApk
                  ? { tag: androidApk.tag, sizeLabel: androidApk.sizeLabel, updatedAtPkt: androidApk.updatedAtPkt }
                  : undefined
              )}
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/download-installer/android"
                download={androidApkDl.fileName}
                onClick={() => announceDownloadStart('Android APK', androidApkDl.fileName)}
                aria-label={`Download Android APK (${androidApkDl.fileName}${androidApk?.sizeLabel ? `, ${androidApk.sizeLabel}` : ''})`}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Android (.apk)</span>
              </a>
              <a
                href={androidApkDl.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-200 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>GitHub Mirror (.apk)</span>
              </a>
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => onOpenUserGuide('talkback-android')}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition cursor-pointer"
                >
                  <span>TalkBack Setup Guide</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleCopyDownloadLink('android', androidApkDl.downloadUrl, 'Android APK')}
              className="text-xs text-sky-300 hover:text-sky-200 underline cursor-pointer font-semibold"
            >
              {copiedKey === 'android'
                ? 'Copied! Paste into Chrome if your browser blocked the download.'
                : 'Copy direct APK link for Chrome'}
            </button>
          </div>
        </article>

        {/* Linux */}
        <article className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-300">
                Linux (64-bit) · Orca Screen Reader
              </span>
              <Globe className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-extrabold text-white font-display">
              Linux Packages (.deb &amp; .AppImage)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Install the <span className="font-mono">.deb</span> package on Ubuntu or Debian for an Applications menu shortcut, or run the portable <span className="font-mono">.AppImage</span> on any modern Linux desktop with full offline resources.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {formatMetaRow(
                linuxDeb
                  ? { tag: linuxDeb.tag, sizeLabel: `.deb ${linuxDeb.sizeLabel}`, updatedAtPkt: linuxDeb.updatedAtPkt }
                  : undefined,
                linuxAppImage
                  ? { label: 'AppImage', tag: linuxAppImage.tag, sizeLabel: linuxAppImage.sizeLabel, updatedAtPkt: linuxAppImage.updatedAtPkt }
                  : undefined
              )}
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/download-installer/linux-deb"
                download={linuxDebDl.fileName}
                onClick={() => announceDownloadStart('Linux deb package', linuxDebDl.fileName)}
                aria-label={`Download Linux .deb (${linuxDebDl.fileName}${linuxDeb?.sizeLabel ? `, ${linuxDeb.sizeLabel}` : ''})`}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <Download className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Download .deb</span>
              </a>
              <a
                href="/api/download-installer/linux-appimage"
                download={linuxAppImageDl.fileName}
                onClick={() => announceDownloadStart('Linux AppImage', linuxAppImageDl.fileName)}
                aria-label={`Download Linux AppImage (${linuxAppImageDl.fileName}${linuxAppImage?.sizeLabel ? `, ${linuxAppImage.sizeLabel}` : ''})`}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <Download className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Download .AppImage</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <a
                href={linuxDebDl.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-sky-200 underline inline-flex items-center gap-1"
              >
                <span>GitHub Mirror (.deb)</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={linuxAppImageDl.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-sky-200 underline inline-flex items-center gap-1"
              >
                <span>GitHub Mirror (.AppImage)</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </article>

        {/* Apple */}
        <article className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                iPhone, iPad &amp; Mac · VoiceOver &amp; BSI
              </span>
              <Laptop className="w-5 h-5 text-slate-300 shrink-0" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-extrabold text-white font-display">
              Apple Devices (Safari &amp; Releases)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              On iPhone and iPad, open SBraille in Safari and choose <strong>Share → Add to Home Screen</strong> for the official offline app. On macOS, use Safari <strong>File → Add to Dock…</strong> or download the optional <span className="font-mono">.dmg</span> release when published.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {macDmg
                ? formatMetaRow({ sizeLabel: `.dmg ${macDmg.sizeLabel}`, updatedAtPkt: macDmg.updatedAtPkt })
                : `Safari offline install ready · Last checked release ${releaseInfo.builtAtDisplayPkt}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {macDmg ? (
              <>
                <a
                  href="/api/download-installer/macos-dmg"
                  download={macDmgDl.fileName}
                  onClick={() => announceDownloadStart('macOS dmg installer', macDmgDl.fileName)}
                  aria-label={`Download macOS installer (${macDmgDl.fileName}${macDmg.sizeLabel ? `, ${macDmg.sizeLabel}` : ''})`}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download macOS (.dmg)</span>
                </a>
                <a
                  href={macDmgDl.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
                >
                  <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>GitHub Mirror</span>
                </a>
              </>
            ) : (
              <a
                href={releaseInfo.releaseUrl || SBRAILLE_RELEASES_LATEST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
              >
                <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>View Release Archive</span>
              </a>
            )}
            <a
              href={SBRAILLE_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition"
            >
              <span>Official Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </article>
      </div>

      {/* Automatic Updates & Online Check Note (Clean flat hairline box, no thick left border) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="space-y-1 text-slate-300 leading-relaxed">
          <div className="font-bold text-white">Automatic updates &amp; daily sign-in check</div>
          <p>
            Whenever a new SBraille update is released, the Windows, Android, and Linux installers are refreshed automatically, along with the build date and time shown here and on the official SBraille website. Installed apps let you know as soon as a newer version is ready. Pro features verify your account online once every 24 hours (no grace period), while Personal mode stays ready offline.
          </p>
        </div>
        {compact && (
          <button
            type="button"
            onClick={() => setShowSetupGuides((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold text-xs min-h-[44px] shrink-0 cursor-pointer"
          >
            {showSetupGuides ? 'Hide OS Setup Guides' : 'Show OS Setup Guides'}
          </button>
        )}
      </div>

      {/* Step-by-Step Interactive Screen-Reader Install Guides & Launchers */}
      {showSetupGuides && <PlatformInstallHub language={language} />}
    </section>
  );
};
