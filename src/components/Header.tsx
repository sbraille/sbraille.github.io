import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Menu,
  Home,
  ArrowLeft,
  Layers,
  WifiOff,
  ShieldCheck,
  Eye,
  ChevronDown,
  MessageCircle,
  Mail,
  Check,
  Maximize2,
  Square,
  ZoomIn,
  Contrast,
  X
} from 'lucide-react';
import { LiblouisTableId } from '../types/braille';
import { getTableMetaById } from '../utils/liblouisTables';
import { PWAInstallButton } from './PWAInstallButton';
import { SpeechMode } from '../utils/screenReaderAssistant';
import {
  getTextScaleMeta,
  getVisionThemeMeta,
  TEXT_SCALES,
  TextScaleId,
  VISION_THEMES,
  VisionThemeId
} from '../utils/visionTheme';

export type AppWindowId = 'home' | 'workspace' | 'reader' | 'tables' | 'settings' | 'export' | 'emboss' | 'guide';

interface HeaderProps {
  activeWindow: AppWindowId;
  onNavigateWindow: (win: AppWindowId) => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  documentTitle: string;
  hasActiveDocument: boolean;
  currentTableId: LiblouisTableId;
  speechMode: SpeechMode;
  onCycleSpeechMode: () => void;
  visionTheme: VisionThemeId;
  onChangeVisionTheme: (theme: VisionThemeId) => void;
  textScale?: TextScaleId;
  onChangeTextScale?: (scale: TextScaleId) => void;
  boldOutlines?: boolean;
  onToggleBoldOutlines?: () => void;
  largeBrailleBar?: boolean;
  onToggleLargeBrailleBar?: () => void;
  isOnline: boolean;
}

const WINDOW_LABELS: Record<AppWindowId, string> = {
  home: 'Start Menu',
  workspace: 'Braille Composer',
  reader: 'Reading Mode',
  tables: 'Braille Tables',
  settings: 'Settings',
  export: 'Save & Export',
  emboss: 'Direct Emboss',
  guide: 'User Guide',
};

const SPEECH_MODE_LABELS: Record<SpeechMode, { short: string; aria: string }> = {
  silent: {
    short: 'App Speech: Off',
    aria: 'In-app speech is Off (best for screen readers so TalkBack, VoiceOver, NVDA, and JAWS never speak double). Tap to switch to ARIA Cues or Built-in App Voice (Alt + V).',
  },
  'screen-reader': {
    short: 'ARIA Cues',
    aria: 'Audio mode: Extra ARIA Live Cues. Tap to switch to Built-in App Voice or App Speech Off (Alt + V).',
  },
  'self-voicing': {
    short: 'App Voice: On',
    aria: 'Audio mode: Built-in S Braille App Voice On. Tap to turn In-App Speech Off for screen readers (Alt + V).',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeWindow,
  onNavigateWindow,
  menuOpen,
  onToggleMenu,
  hasActiveDocument,
  currentTableId,
  speechMode,
  onCycleSpeechMode,
  visionTheme,
  onChangeVisionTheme,
  textScale = 'normal',
  onChangeTextScale,
  boldOutlines = true,
  onToggleBoldOutlines,
  largeBrailleBar = false,
  onToggleLargeBrailleBar,
  isOnline,
}) => {
  const [lowVisionOpen, setLowVisionOpen] = useState(false);
  const lowVisionContainerRef = useRef<HTMLDivElement>(null);
  const lowVisionTriggerRef = useRef<HTMLButtonElement>(null);

  const currentTable = getTableMetaById(currentTableId);
  const speechMeta = SPEECH_MODE_LABELS[speechMode];
  const themeMeta = getVisionThemeMeta(visionTheme);
  const scaleMeta = getTextScaleMeta(textScale);

  // Close unified Low-Vision menu on outside click or Escape
  useEffect(() => {
    if (!lowVisionOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        lowVisionContainerRef.current &&
        !lowVisionContainerRef.current.contains(e.target as Node)
      ) {
        setLowVisionOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLowVisionOpen(false);
        window.setTimeout(() => lowVisionTriggerRef.current?.focus(), 0);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lowVisionOpen]);

  return (
    <header
      className="sticky top-0 z-40 bg-slate-900 border-b-2 border-slate-700 text-white shrink-0"
      role="banner"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Large Menu Toggle + Home/Back + Crisp Brand Wordmark */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="sbraille-window-menu"
            aria-label={menuOpen ? 'Close navigation menu (Alt + M)' : 'Open navigation menu (Alt + M)'}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-sm font-bold transition min-h-[48px] min-w-[48px] justify-center shrink-0 ${
              menuOpen
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-500'
            }`}
          >
            <Menu className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline whitespace-nowrap">Menu</span>
          </button>

          {activeWindow !== 'home' && (
            <button
              type="button"
              onClick={() => onNavigateWindow(activeWindow === 'workspace' ? 'home' : hasActiveDocument ? 'workspace' : 'home')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-2 border-slate-600 text-sm font-bold transition min-h-[48px] min-w-[48px] justify-center shrink-0"
              aria-label={activeWindow === 'workspace' ? 'Return to Start Menu' : 'Back to previous window'}
            >
              {activeWindow === 'workspace' ? (
                <Home className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowLeft className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden lg:inline whitespace-nowrap">
                {activeWindow === 'workspace' ? 'Home' : 'Back'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigateWindow('home')}
            className="flex items-center gap-2 text-left min-h-[48px] px-1.5 rounded-xl hover:bg-slate-800 transition min-w-0"
            aria-label={`SBraille version 1.0, currently in ${WINDOW_LABELS[activeWindow]} window${!isOnline ? ', Offline ready' : ''}. Tap for Start Menu.`}
          >
            <span
              className="w-10 h-10 rounded-xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 font-mono font-bold text-xl shrink-0 braille-font"
              aria-hidden="true"
            >
              ⠎⠃
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
                  SBraille
                </span>
                <span className="text-xs font-bold text-amber-300">v1.0</span>
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-slate-300 truncate">
                {WINDOW_LABELS[activeWindow]}
              </div>
            </div>
          </button>
        </div>

        {/* Right: Unified Low Vision Menu, Table, Speech, Welcome & Direct Contact Buttons (WhatsApp + Email) */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          {/* UNIFIED LOW-VISION OPTIONS MENU (Colors, Text Size, Braille Size & Bold Borders in One Place) */}
          <div ref={lowVisionContainerRef} className="relative">
            <button
              ref={lowVisionTriggerRef}
              type="button"
              onClick={() => setLowVisionOpen(prev => !prev)}
              aria-expanded={lowVisionOpen}
              aria-haspopup="dialog"
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-sm font-extrabold transition min-h-[48px] justify-center whitespace-nowrap ${
                lowVisionOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400 text-amber-200'
              }`}
              aria-label={`Low Vision Options menu. Current theme: ${themeMeta.label}, text size ${scaleMeta.shortLabel}. Tap to adjust colors, text size, Braille size, and bold borders.`}
              title="Unified Low-Vision Options (Colors, Text Size, Braille Size, Bold Borders)"
            >
              <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Low Vision</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${lowVisionOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {lowVisionOpen && (
              <div
                role="dialog"
                aria-label="Unified Low-Vision Settings"
                className="fixed sm:absolute right-2 sm:right-0 left-2 sm:left-auto top-[68px] sm:top-full sm:mt-2 z-50 sm:w-[360px] max-h-[80vh] overflow-y-auto bg-slate-900 border-2 border-amber-400 rounded-2xl shadow-2xl p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-700">
                  <div className="flex items-center gap-2">
                    <Contrast className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-white">Low-Vision Options</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLowVisionOpen(false)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 min-h-[40px] min-w-[40px] flex items-center justify-center"
                    aria-label="Close Low Vision Options"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                {/* 1. Color Contrast Themes */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    High-Contrast Color Theme
                  </div>
                  <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Low-vision color contrast theme">
                    {VISION_THEMES.map((theme) => {
                      const isSelected = visionTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => onChangeVisionTheme(theme.id)}
                          className={`w-full px-3 py-2.5 rounded-xl border-2 text-left text-sm font-bold min-h-[46px] flex items-center justify-between gap-2 transition ${
                            isSelected
                              ? 'bg-amber-400 text-slate-950 border-amber-200'
                              : 'bg-slate-950 text-white border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-5 h-5 rounded-full border-2 border-slate-500 flex items-center justify-center shrink-0"
                              style={{ backgroundColor: theme.swatchBg }}
                              aria-hidden="true"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: theme.swatchAccent }}
                              />
                            </span>
                            <span className="truncate">{theme.label}</span>
                          </span>
                          {isSelected && <Check className="w-5 h-5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. System-Wide Text Size */}
                {onChangeTextScale && (
                  <div className="space-y-2 pt-2 border-t border-slate-700">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      <ZoomIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Text Size Across All Pages</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Text magnification size">
                      {TEXT_SCALES.map((scale) => {
                        const active = textScale === scale.id;
                        return (
                          <button
                            key={scale.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onChangeTextScale(scale.id)}
                            className={`px-2 py-2.5 rounded-xl border-2 text-sm font-extrabold min-h-[46px] tabular-nums transition ${
                              active
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : 'bg-slate-950 text-white border-slate-700 hover:border-amber-400'
                            }`}
                          >
                            {scale.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Braille Cell Magnification & Bold Outlines */}
                <div className="space-y-2 pt-2 border-t border-slate-700">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Braille Dots &amp; Outlines
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {onToggleLargeBrailleBar && (
                      <button
                        type="button"
                        onClick={onToggleLargeBrailleBar}
                        aria-pressed={largeBrailleBar}
                        className={`w-full px-3 py-2.5 rounded-xl border-2 text-sm font-bold min-h-[46px] flex items-center justify-between gap-2 transition ${
                          largeBrailleBar
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-slate-950 text-white border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Braille Display Size</span>
                        </span>
                        <span className="font-extrabold">{largeBrailleBar ? 'Extra Large' : 'Large'}</span>
                      </button>
                    )}

                    {onToggleBoldOutlines && (
                      <button
                        type="button"
                        onClick={onToggleBoldOutlines}
                        aria-pressed={boldOutlines}
                        className={`w-full px-3 py-2.5 rounded-xl border-2 text-sm font-bold min-h-[46px] flex items-center justify-between gap-2 transition ${
                          boldOutlines
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 text-white border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Extra-Bold Borders</span>
                        </span>
                        <span className="font-extrabold">{boldOutlines ? 'On' : 'Off'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateWindow('tables')}
            className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-sm font-bold transition min-h-[48px] whitespace-nowrap ${
              activeWindow === 'tables'
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-600'
            }`}
            aria-label={`Active Language & Braille Table: ${currentTable.name} (330+ Languages & 372 Braille Tables). Tap to change table (Alt + T).`}
            title={`Active Braille Table: ${currentTable.name} · 330+ Languages & 372 Tables (Alt + T)`}
          >
            <Layers className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="max-w-[130px] truncate">{currentTable.language}</span>
          </button>

          {/* Speech Output Mode Switch (Default: App Speech Off for Screen Readers) */}
          <button
            type="button"
            onClick={onCycleSpeechMode}
            className={`px-3 py-2 rounded-xl border-2 text-sm font-bold transition min-h-[48px] min-w-[48px] flex items-center justify-center gap-1.5 whitespace-nowrap ${
              speechMode === 'silent'
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : speechMode === 'self-voicing'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-sky-500/20 border-sky-400 text-sky-200'
            }`}
            aria-label={speechMeta.aria}
            title={`${speechMeta.short} (Alt + V)`}
          >
            {speechMode === 'silent' ? (
              <VolumeX className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : speechMode === 'self-voicing' ? (
              <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden xl:inline">{speechMeta.short}</span>
          </button>

          {/* Direct Header Contact Buttons: WhatsApp & Email (Restored & Accessible on Every Page) */}
          <a
            href="https://wa.me/923005155202"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-400 text-emerald-200 text-sm font-bold transition min-h-[48px] min-w-[48px] whitespace-nowrap"
            aria-label="Contact Shahid Sohail Zafar on WhatsApp at +923005155202"
            title="WhatsApp Support: +923005155202"
          >
            <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">WhatsApp</span>
          </a>

          <a
            href="mailto:rjssz@live.com"
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border-2 border-sky-400 text-sky-200 text-sm font-bold transition min-h-[48px] min-w-[48px] whitespace-nowrap"
            aria-label="Email Shahid Sohail Zafar at rjssz@live.com"
            title="Email Support: rjssz@live.com"
          >
            <Mail className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">Email</span>
          </a>

          <PWAInstallButton />
        </div>
      </div>
    </header>
  );
};
