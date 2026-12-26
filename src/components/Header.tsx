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
  Check,
  Maximize2,
  Square,
  ZoomIn,
  Contrast,
  X
} from 'lucide-react';
import { LiblouisTableId } from '../types/braille';
import { getTableMetaById } from '../utils/liblouisTables';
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
    short: 'Speech: Off',
    aria: 'In-app speech is Off (best for screen readers so JAWS, NVDA, Narrator, TalkBack, and VoiceOver never speak double). Press to switch mode (Alt + Shift + V).',
  },
  'screen-reader': {
    short: 'ARIA Cues',
    aria: 'Audio mode: Extra ARIA Live Cues. Press to switch mode (Alt + Shift + V).',
  },
  'self-voicing': {
    short: 'App Voice',
    aria: 'Audio mode: Built-in SBraille App Voice On. Press to switch mode (Alt + Shift + V).',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeWindow,
  onNavigateWindow,
  menuOpen,
  onToggleMenu,
  documentTitle,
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
      className="sticky top-0 z-40 bg-slate-900 border-b border-slate-700 text-white shrink-0"
      role="banner"
    >
      <div className="w-full px-2.5 sm:px-3.5 h-10 flex items-center justify-between gap-2">
        {/* Left: Compact Desktop App Menu, Back/Home, Brand & Active Document Title */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="sbraille-window-menu"
            aria-label={menuOpen ? 'Close navigation menu (Alt + M)' : 'Open navigation menu (Alt + M)'}
            className={`md:hidden flex items-center gap-1.5 px-2.5 h-9 rounded-md border text-xs font-semibold transition justify-center shrink-0 cursor-pointer ${
              menuOpen
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
            }`}
          >
            <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Menu</span>
          </button>

          {activeWindow !== 'home' && (
            <button
              type="button"
              onClick={() => onNavigateWindow(activeWindow === 'workspace' ? 'home' : hasActiveDocument ? 'workspace' : 'home')}
              className="flex items-center gap-1 px-2 h-8 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-xs font-semibold transition justify-center shrink-0 cursor-pointer"
              aria-label={activeWindow === 'workspace' ? 'Return to Start Menu' : 'Back to previous window'}
              title={activeWindow === 'workspace' ? 'Start Menu (Ctrl+Shift+H)' : 'Back'}
            >
              {activeWindow === 'workspace' ? (
                <Home className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowLeft className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden lg:inline whitespace-nowrap">
                {activeWindow === 'workspace' ? 'Home' : 'Back'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigateWindow('home')}
            className="flex items-center gap-2 text-left h-8 px-1.5 rounded-md hover:bg-slate-800 transition min-w-0 cursor-pointer"
            aria-label={`SBraille, ${WINDOW_LABELS[activeWindow]}${hasActiveDocument && activeWindow === 'workspace' && documentTitle ? `, document ${documentTitle}` : ''}${!isOnline ? ', Offline' : ''}. Press for Start Menu.`}
          >
            <span
              className="w-7 h-7 rounded bg-amber-500/20 border border-amber-400/80 flex items-center justify-center text-amber-300 font-mono font-bold text-sm shrink-0 braille-font"
              aria-hidden="true"
            >
              ⠎⠃
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
                SBraille
              </span>
              <span className="hidden sm:inline text-slate-500 text-xs" aria-hidden="true">—</span>
              <span className="hidden sm:inline text-xs font-medium text-slate-200 truncate max-w-[320px]">
                {hasActiveDocument && activeWindow === 'workspace' && documentTitle
                  ? documentTitle
                  : WINDOW_LABELS[activeWindow]}
              </span>
              {!isOnline && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 shrink-0">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Offline</span>
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Right: Clean Desktop Utility Controls (Low Vision, Active Table, Speech Mode) */}
        <div className="flex items-center gap-1.5 shrink-0 justify-end">
          {/* Unified Low-Vision Options Menu */}
          <div ref={lowVisionContainerRef} className="relative">
            <button
              ref={lowVisionTriggerRef}
              type="button"
              onClick={() => setLowVisionOpen(prev => !prev)}
              aria-expanded={lowVisionOpen}
              aria-haspopup="dialog"
              className={`flex items-center gap-1.5 px-2.5 h-8 rounded-md border text-xs font-semibold transition justify-center whitespace-nowrap cursor-pointer ${
                lowVisionOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
              }`}
              aria-label={`Low Vision Options. Theme: ${themeMeta.label}, text size ${scaleMeta.shortLabel}.`}
              title="Low-Vision Display Options (Colors, Text Size, Borders)"
            >
              <Eye className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Display &amp; Contrast</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${lowVisionOpen ? 'rotate-180' : ''}`}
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
            className={`hidden md:flex items-center gap-1.5 px-2.5 h-8 rounded-md border text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              activeWindow === 'tables'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600'
            }`}
            aria-label={`Braille Table: ${currentTable.name}. Press F7 to switch.`}
            title={`Active Braille Table: ${currentTable.name} (F7)`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="max-w-[140px] truncate">{currentTable.language}</span>
          </button>

          {/* Speech Output Mode Switch (Default: Speech Off for Screen Readers) */}
          <button
            type="button"
            onClick={onCycleSpeechMode}
            className={`px-2.5 h-8 rounded-md border text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              speechMode === 'silent'
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-emerald-300'
                : speechMode === 'self-voicing'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-sky-500/20 border-sky-400 text-sky-200'
            }`}
            aria-label={speechMeta.aria}
            title={`${speechMeta.short} (Alt + Shift + V)`}
          >
            {speechMode === 'silent' ? (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : speechMode === 'self-voicing' ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{speechMeta.short}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
