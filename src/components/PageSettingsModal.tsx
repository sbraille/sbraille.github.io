import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Check, 
  BookOpen, 
  Sliders, 
  Type, 
  Hash, 
  Eye, 
  Plus, 
  Minus, 
  Info, 
  Keyboard, 
  Volume2, 
  VolumeX, 
  Sparkles,
  Tv,
  ArrowLeft,
  Layers,
  Upload,
  SlidersHorizontal,
  Contrast,
  ZoomIn,
  Maximize2,
  Bell,
  Music2,
  Download,
  RefreshCw,
  CheckCircle2,
  WifiOff,
  Smartphone,
  Monitor,
  Share,
  Printer
} from 'lucide-react';
import { 
  PageLayoutSettings, 
  PagePreset, 
  ExternalKeyboardConfig
} from '../types/braille';
import { PAGE_PRESETS } from '../utils/brfParserAndFormatter';
import { screenReader, SpeechMode } from '../utils/screenReaderAssistant';
import {
  audioFeedback,
  TYPING_SOUND_PACKS,
  TypingSoundPackId,
  TypingSoundSettings
} from '../utils/audioFeedback';
import { dotListToMask, maskToAsciiChar, maskToUnicodeChar, describeCell } from '../utils/brailleCore';
import { DEFAULT_BRAILLE_DISPLAY_CONFIG, getBrailleDisplayModel } from '../utils/brailleDisplayCatalog';
import {
  EMBOSSER_CATALOG,
  EMBOSSER_BRANDS,
  DEFAULT_EMBOSSER_CONFIG,
  getEmbosserModel,
  getEmbosserProtocolProfile,
  checkSheetFitsEmbosser,
  EmbosserConnectionMode
} from '../utils/embosserEngine';
import { BrailleDisplaySettingsTab } from './BrailleDisplaySettingsTab';
import { TEXT_SCALES, TextScaleId, VISION_THEMES, VisionThemeId } from '../utils/visionTheme';
import { usePWAInstall, getPlatformInstallGuide } from '../hooks/usePWAInstall';
import { StartupWizardModal } from './StartupWizardModal';
import {
  SBRAILLE_CHANGELOG,
  CHANGELOG_CATEGORY_META,
  ChangelogCategory
} from '../data/releaseChangelog';

import { getTableMetaById, getAllAvailableTables, translateText } from '../utils/liblouisTables';

export type SettingsTabId = 'dimensions' | 'margins' | 'headers' | 'numbers' | 'perkins' | 'braille-display' | 'embosser' | 'tables' | 'appearance' | 'audio' | 'app';

interface PageSettingsModalProps {
  isOpen: boolean;
  asWindow?: boolean;
  settings: PageLayoutSettings;
  onSave?: (updated: PageLayoutSettings) => void;
  onSaveSettings?: (updated: PageLayoutSettings) => void;
  extConfig?: ExternalKeyboardConfig;
  onSaveExtConfig?: (updated: ExternalKeyboardConfig) => void;
  speechMode?: SpeechMode;
  onSpeechModeChange?: (mode: SpeechMode) => void;
  onSpeechRateChange?: (rate: number) => void;
  currentTableId?: string;
  onSelectTable?: (tableId: string) => void;
  onOpenTableCustomiser?: (initialView?: 'browse' | 'customise') => void;
  visionTheme?: VisionThemeId;
  onChangeVisionTheme?: (theme: VisionThemeId) => void;
  textScale?: TextScaleId;
  onChangeTextScale?: (scale: TextScaleId) => void;
  boldOutlines?: boolean;
  onToggleBoldOutlines?: () => void;
  largeBrailleBar?: boolean;
  onToggleLargeBrailleBar?: () => void;
  initialTab?: SettingsTabId;
  openWizardOnMount?: boolean;
  onWizardOpened?: () => void;
  onOpenEmboss?: () => void;
  onDirtyStateChange?: (dirty: boolean, saveNow: () => void) => void;
  onClose: () => void;
}

export const PageSettingsModal: React.FC<PageSettingsModalProps> = ({
  isOpen,
  asWindow = false,
  settings,
  onSave,
  onSaveSettings,
  extConfig,
  onSaveExtConfig,
  speechMode = 'silent',
  onSpeechModeChange,
  onSpeechRateChange,
  currentTableId = 'ur-pk-g2',
  onSelectTable,
  onOpenTableCustomiser,
  visionTheme = 'high-contrast-light',
  onChangeVisionTheme,
  textScale = 'normal',
  onChangeTextScale,
  boldOutlines = true,
  onToggleBoldOutlines,
  largeBrailleBar = false,
  onToggleLargeBrailleBar,
  initialTab = 'dimensions',
  openWizardOnMount = false,
  onWizardOpened,
  onOpenEmboss,
  onDirtyStateChange,
  onClose
}) => {
  const [draftSettings, setDraftSettings] = useState<PageLayoutSettings>({ 
    ...settings,
    appearance: settings.appearance || {
      brailleSize: 'normal',
      showLineRuler: true,
      showBindingGuide: true,
      highContrastDots: false
    },
    brailleDisplay: settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG,
    embosser: {
      ...DEFAULT_EMBOSSER_CONFIG,
      ...(settings.embosser || {})
    }
  });

  const [draftExtConfig, setDraftExtConfig] = useState<ExternalKeyboardConfig>(
    extConfig || {
      enabled: false,
      mapping: 'fds-jkl',
      eightDot: false,
      chordWindowMs: 55
    }
  );

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [draftSpeechRate, setDraftSpeechRate] = useState<number>(() => screenReader.getSpeechRate());
  const [soundSettings, setSoundSettings] = useState<TypingSoundSettings>(() => audioFeedback.getSettings());

  // Welcome announcement launch autoplay toggle state
  const [welcomeAutoPlay, setWelcomeAutoPlay] = useState<boolean>(() => screenReader.isWelcomeAnnouncementEnabled());

  // Interactive Live Chord Tester State for Perkins Tab
  const [testActiveDots, setTestActiveDots] = useState<number[]>([]);
  const [testLastChord, setTestLastChord] = useState<{
    dots: number[];
    ascii: string;
    unicode: string;
    desc: string;
  } | null>(null);

  const [showStartupWizard, setShowStartupWizard] = useState<boolean>(false);
  const [wizardSavedMessage, setWizardSavedMessage] = useState<string | null>(null);
  const [showInstallGuideInline, setShowInstallGuideInline] = useState<boolean>(false);
  const [installLinkCopied, setInstallLinkCopied] = useState<boolean>(false);
  const [changelogFilter, setChangelogFilter] = useState<'all' | ChangelogCategory>('all');
  const {
    isInstallable,
    isInstalled,
    isOnline,
    platform,
    isBrailleNotetaker,
    detectedNotetakerName,
    isEmbeddedWebView,
    isAndroidWebView,
    isIframe,
    install,
    needRefresh,
    offlineReady,
    updateStatus,
    updateMessage,
    appVersion,
    userLastUpdatedPKT,
    latestReleasePKT,
    latestReleaseNotes,
    lastCheckedAt,
    lastCheckedPKT,
    cachedAssetCount,
    storagePersisted,
    checkForOfflineUpdate,
    applyOfflineUpdate
  } = usePWAInstall();

  const handleRunUpdateCheck = async () => {
    const result = await checkForOfflineUpdate();
    if (result.status === 'update-available') {
      screenReader.announce(
        `New SBraille update is available! SBraille was latest updated on ${result.latestReleasePKT}. Your last update was on ${result.userLastUpdatedPKT}. Press Apply Update and Reload to install it for offline use.`,
        'assertive'
      );
    } else if (result.status === 'up-to-date') {
      screenReader.announce(
        `SBraille is already up to date. SBraille latest updated on ${result.latestReleasePKT}. Your last update was on ${result.userLastUpdatedPKT}.`,
        'polite'
      );
    } else if (result.status === 'offline') {
      screenReader.announce(
        `You are currently offline. Your cached offline copy was last updated on ${result.userLastUpdatedPKT}. Connect to the internet to check for newer releases.`,
        'polite'
      );
    } else if (result.status === 'error') {
      screenReader.announce(
        `Could not reach the update server right now. Your offline version last updated on ${result.userLastUpdatedPKT} remains ready.`,
        'assertive'
      );
    }
  };

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftSettings({
      ...settings,
      appearance: settings.appearance || {
        brailleSize: 'normal',
        showLineRuler: true,
        showBindingGuide: true,
        highContrastDots: false
      },
      brailleDisplay: settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG,
      embosser: {
        ...DEFAULT_EMBOSSER_CONFIG,
        ...(settings.embosser || {})
      }
    });
  }, [settings, isOpen]);

  useEffect(() => {
    if (extConfig) {
      setDraftExtConfig(extConfig);
    }
  }, [extConfig, isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      setDraftSpeechRate(screenReader.getSpeechRate());
      setSoundSettings(audioFeedback.getSettings());
      setWelcomeAutoPlay(screenReader.isWelcomeAnnouncementEnabled());
      setTimeout(() => dialogRef.current?.focus(), 40);
    } else {
      setWizardSavedMessage(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && openWizardOnMount) {
      setShowStartupWizard(true);
      onWizardOpened?.();
    }
  }, [isOpen, openWizardOnMount, onWizardOpened]);

  useEffect(() => {
    return audioFeedback.subscribe((next) => {
      setSoundSettings(next);
    });
  }, []);

  // Notify parent when Settings or Startup Setup Wizard has unsaved edits so Exit SBraille prompts first
  useEffect(() => {
    if (!onDirtyStateChange) return;
    if (!isOpen) {
      onDirtyStateChange(false, () => {});
      return;
    }

    const normalizedSavedSettings = {
      ...settings,
      appearance: settings.appearance || {
        brailleSize: 'normal',
        showLineRuler: true,
        showBindingGuide: true,
        highContrastDots: false
      },
      brailleDisplay: settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG,
      embosser: {
        ...DEFAULT_EMBOSSER_CONFIG,
        ...(settings.embosser || {})
      }
    };
    const settingsDirty = JSON.stringify(draftSettings) !== JSON.stringify(normalizedSavedSettings);
    const extDirty = extConfig ? JSON.stringify(draftExtConfig) !== JSON.stringify(extConfig) : false;
    const isDirty = settingsDirty || extDirty || showStartupWizard;

    const saveNow = () => {
      if (onSaveSettings) {
        onSaveSettings(draftSettings);
      } else if (onSave) {
        onSave(draftSettings);
      }
      if (onSaveExtConfig) {
        onSaveExtConfig(draftExtConfig);
      }
      setShowStartupWizard(false);
    };

    onDirtyStateChange(isDirty, saveNow);
    return () => {
      onDirtyStateChange(false, () => {});
    };
  }, [
    isOpen,
    settings,
    draftSettings,
    extConfig,
    draftExtConfig,
    showStartupWizard,
    onSave,
    onSaveSettings,
    onSaveExtConfig,
    onDirtyStateChange
  ]);

  // Escape key closes settings modal cleanly (when no child dialog is open)
  useEffect(() => {
    if (!isOpen || showStartupWizard) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        screenReader.announce('Closed settings dialog', 'polite');
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, showStartupWizard, onClose]);

  if (!isOpen) return null;

  const handlePresetChange = (preset: PagePreset) => {
    const config = PAGE_PRESETS[preset];
    if (preset !== 'Custom') {
      setDraftSettings(prev => ({
        ...prev,
        preset,
        linesPerPage: config.lines,
        charsPerLine: config.chars,
        margins: {
          ...prev.margins,
          left: config.leftMargin,
          top: config.topMargin !== undefined ? config.topMargin : prev.margins.top
        },
        pageNumber: config.pageNumberLocation
          ? {
              ...prev.pageNumber,
              type: prev.pageNumber.type === 'none' ? 'braille-arabic' : prev.pageNumber.type,
              location: config.pageNumberLocation
            }
          : prev.pageNumber
      }));
      screenReader.announce(
        `Selected preset ${config.name}. ${config.lines} lines per page, ${config.chars} cells per line, top margin ${
          config.topMargin ?? draftSettings.margins.top
        }, left margin ${config.leftMargin}${config.pageNumberLocation ? `, page numbers ${config.pageNumberLocation.replace('-', ' ')}` : ''}.`,
        'polite'
      );
    } else {
      setDraftSettings(prev => ({ ...prev, preset: 'Custom' }));
      screenReader.announce('Selected Custom page dimensions', 'polite');
    }
  };

  // Helper for test chord in modal
  const getDotForKey = (k: string): number | null => {
    const key = k.toLowerCase();
    if (draftExtConfig.mapping === 'fds-jkl') {
      if (key === 'f') return 1;
      if (key === 'd') return 2;
      if (key === 's') return 3;
      if (key === 'j') return 4;
      if (key === 'k') return 5;
      if (key === 'l') return 6;
    } else {
      if (key === 's') return 3;
      if (key === 'd') return 2;
      if (key === 'f') return 1;
      if (key === 'j') return 4;
      if (key === 'k') return 5;
      if (key === 'l') return 6;
    }
    if (draftExtConfig.eightDot) {
      if (key === 'a') return 7;
      if (key === ';') return 8;
    }
    return null;
  };

  const handleTestKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    const dot = getDotForKey(e.key);
    if (dot !== null) {
      e.preventDefault();
      setTestActiveDots(prev => {
        if (!prev.includes(dot)) {
          audioFeedback.playDotClick(dot);
          return [...prev, dot].sort((a, b) => a - b);
        }
        return prev;
      });
      return;
    }

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      commitTestChord();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      setTestActiveDots([]);
      screenReader.announce('Cleared test chord', 'polite');
    }
  };

  const commitTestChord = () => {
    if (testActiveDots.length === 0) {
      setTestLastChord({
        dots: [],
        ascii: ' ',
        unicode: '⠀',
        desc: 'Space (Blank cell)'
      });
      audioFeedback.playEmbossStrike();
      screenReader.announceKey('Space');
      return;
    }

    const mask = dotListToMask(testActiveDots);
    const ascii = maskToAsciiChar(mask);
    const unicode = maskToUnicodeChar(mask);
    const desc = describeCell(mask);

    setTestLastChord({
      dots: [...testActiveDots],
      ascii,
      unicode,
      desc
    });

    audioFeedback.playEmbossStrike();
    screenReader.announceKey(ascii, desc);
    setTestActiveDots([]);
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSaveSettings) {
      onSaveSettings(draftSettings);
    } else if (onSave) {
      onSave(draftSettings);
    }

    if (onSaveExtConfig && extConfig) {
      onSaveExtConfig(draftExtConfig);
    }

    screenReader.announce(
      `Saved all settings. Page layout: ${draftSettings.linesPerPage} lines, ${draftSettings.charsPerLine} cells. External Perkins: ${draftExtConfig.enabled ? 'Enabled' : 'Disabled'}.`,
      'assertive'
    );
    onClose();
  };

  // Duxbury DBT Standard math:
  // Characters per Line excludes Left/Binding Margin. Lines per Page excludes Top/Bottom blank margin lines.
  const printableWidth = Math.max(10, draftSettings.charsPerLine - Math.max(0, draftSettings.margins.right));
  const printableLines = Math.max(
    5,
    draftSettings.linesPerPage -
      (draftSettings.header.location !== 'none' && (draftSettings.header.text.trim() || (draftSettings.pageNumber.type !== 'none' && (draftSettings.pageNumber.location === 'top-left' || draftSettings.pageNumber.location === 'top-right'))) ? 1 : 0) -
      (draftSettings.footer.location !== 'none' && (draftSettings.footer.text.trim() || (draftSettings.pageNumber.type !== 'none' && (draftSettings.pageNumber.location === 'bottom-left' || draftSettings.pageNumber.location === 'bottom-center' || draftSettings.pageNumber.location === 'bottom-right'))) ? 1 : 0)
  );
  const physicalSheetCols = draftSettings.charsPerLine + Math.max(0, draftSettings.margins.left);
  const physicalSheetLines =
    draftSettings.linesPerPage + Math.max(0, draftSettings.margins.top) + Math.max(0, draftSettings.margins.bottom);

  // Active section metadata for clear spatial orientation
  const activeTabInfo: Record<SettingsTabId, { title: string; subtitle: string }> = {
    dimensions: { title: 'Paper Size & Embosser Preset', subtitle: 'Duxbury DBT standard: usable lines and cells exclude left binding, top, and bottom margins.' },
    margins: { title: 'Margins & Indentation', subtitle: 'Set binding and top/bottom margins outside your usable line and character counts.' },
    headers: { title: 'Running Header & Footer', subtitle: 'Add running titles or footers with live Braille dots preview and Page 1 suppression.' },
    numbers: { title: 'Braille Page Numbers', subtitle: 'Choose corner placement, numbering format, starting page, and prefixes.' },
    'braille-display': { title: 'Refreshable Braille Displays', subtitle: 'Match your hardware display cell count, dot layout, and cursor indicators.' },
    embosser: { title: 'Direct Braille Embosser', subtitle: 'Choose your embosser model, USB/Serial/OS/LAN transport, Interpoint duplex, and hardware protocol.' },
    tables: { title: 'Braille Tables & Custom Rules', subtitle: 'Manage your active Liblouis table, custom overrides, and character mappings.' },
    perkins: { title: 'Physical Keyboard (Perkins 6-Key)', subtitle: 'Enable hardware F D S J K L Perkins entry and key chording timing.' },
    appearance: { title: 'Visual Look & Contrast', subtitle: 'Adjust high-contrast vision themes, text scale, and focus outlines.' },
    audio: { title: 'Voice & Typing Sound Packs', subtitle: 'Configure speech feedback mode, screen-reader cues, and typing audio.' },
    app: { title: isInstalled ? 'Updates, What’s New & Wizard' : 'Install, What’s New & Wizard', subtitle: 'Read what changed in plain English, check offline updates, or run the setup wizard.' },
  };
  const currentTableMeta = getTableMetaById(currentTableId);

  return (
    <div 
      ref={dialogRef}
      tabIndex={-1}
      className={
        asWindow
          ? 'flex-1 flex flex-col overflow-hidden p-2 sm:p-4 items-center focus:outline-none'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto focus:outline-none'
      }
      role={asWindow ? 'region' : 'dialog'}
      aria-modal={asWindow ? undefined : true}
      aria-labelledby="page-settings-title"
    >
      <div className={`w-full ${asWindow ? 'max-w-6xl flex-1 min-h-0' : 'max-w-5xl my-auto max-h-[92vh]'} bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col`}>
        {/* Settings Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {asWindow && (
              <button
                type="button"
                onClick={() => {
                  screenReader.announce('Closed settings', 'polite');
                  onClose();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-sm font-semibold transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Back to previous window"
              >
                <ArrowLeft className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <div className="min-w-0">
              <h1 id="page-settings-title" className="text-base sm:text-lg font-extrabold text-white truncate">
                SBraille Settings &amp; Book Layout
              </h1>
              <p className="text-xs text-slate-300 truncate tabular-nums">
                Net: <strong className="text-amber-300">{printableLines} lines × {printableWidth} cells</strong> · Table: {currentTableMeta.language}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Quick Launch Startup Setup Wizard */}
            <button
              type="button"
              onClick={() => setShowStartupWizard(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-amber-200 font-bold text-xs sm:text-sm transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open Startup Setup Wizard (Alt + U)"
              title="Startup Setup Wizard (Alt + U)"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Startup Wizard</span>
            </button>

            {/* Dynamic Offline Update (when installed) OR Install App (when on Web) */}
            {isInstalled ? (
              <button
                type="button"
                onClick={async () => {
                  setActiveTab('app');
                  if (needRefresh) {
                    screenReader.announce('Applying latest offline update and reloading SBraille', 'assertive');
                    await applyOfflineUpdate();
                  } else {
                    await handleRunUpdateCheck();
                  }
                }}
                disabled={updateStatus === 'checking' || updateStatus === 'updating'}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer ${
                  needRefresh
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-200'
                }`}
                aria-label={needRefresh ? 'Apply downloaded offline update and reload' : 'Check for latest offline SBraille update'}
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${updateStatus === 'checking' || updateStatus === 'updating' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {updateStatus === 'checking'
                    ? 'Checking...'
                    : needRefresh
                    ? 'Apply Update'
                    : 'Check Update'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  if (isInstallable) {
                    const outcome = await install();
                    if (outcome === 'accepted') {
                      screenReader.announce('SBraille installed for offline use!', 'assertive');
                    } else if (outcome === 'unavailable') {
                      setActiveTab('app');
                      setShowInstallGuideInline(true);
                      screenReader.announce('Opened device installation instructions in App and Wizard tab', 'polite');
                    }
                  } else {
                    setActiveTab('app');
                    setShowInstallGuideInline(true);
                    screenReader.announce('Opened device installation instructions in App and Wizard tab', 'polite');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/70 text-emerald-200 font-bold text-xs sm:text-sm transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Install SBraille App for offline use on this device"
                title="Install SBraille App (Offline Ready)"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Install App</span>
              </button>
            )}

            {!asWindow && (
              <button
                type="button"
                onClick={() => {
                  screenReader.announce('Closed settings dialog', 'polite');
                  onClose();
                }}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 transition min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close settings dialog"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Master-Detail Body: Responsive Sidebar (Desktop) / Horizontal Strip (Mobile) + Scrollable Form + Pinned Save Bar */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Single Accessible Tablist: Horizontal Strip on Mobile, Grouped Vertical Sidebar on Desktop */}
          <div
            className="flex md:flex-col md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/55 px-2.5 py-2 md:p-3 gap-1 overflow-x-auto md:overflow-y-auto scrollbar-none"
            role="tablist"
            aria-label="Settings categories"
          >
            {/* Group 1: Page & Embosser */}
            <div className="hidden md:block px-2.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Page &amp; Embosser
            </div>

            <button
              id="settings-tab-dimensions"
              type="button"
              role="tab"
              aria-selected={activeTab === 'dimensions'}
              aria-controls="settings-panel-dimensions"
              onClick={() => {
                setActiveTab('dimensions');
                screenReader.announce('Paper Size tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'dimensions'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Paper Size</span>
            </button>

            <button
              id="settings-tab-margins"
              type="button"
              role="tab"
              aria-selected={activeTab === 'margins'}
              aria-controls="settings-panel-margins"
              onClick={() => {
                setActiveTab('margins');
                screenReader.announce('Margins tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'margins'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Margins</span>
            </button>

            <button
              id="settings-tab-headers"
              type="button"
              role="tab"
              aria-selected={activeTab === 'headers'}
              aria-controls="settings-panel-headers"
              onClick={() => {
                setActiveTab('headers');
                screenReader.announce('Headers and Footers tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'headers'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Type className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Headers &amp; Footers</span>
            </button>

            <button
              id="settings-tab-numbers"
              type="button"
              role="tab"
              aria-selected={activeTab === 'numbers'}
              aria-controls="settings-panel-numbers"
              onClick={() => {
                setActiveTab('numbers');
                screenReader.announce('Page Numbers tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'numbers'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Hash className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Page Numbers</span>
            </button>

            {/* Group 2: Braille & Hardware */}
            <div className="hidden md:block px-2.5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-t border-slate-800/80 mt-1">
              Braille &amp; Hardware
            </div>

            <button
              id="settings-tab-braille-display"
              type="button"
              role="tab"
              aria-selected={activeTab === 'braille-display'}
              aria-controls="settings-panel-braille-display"
              onClick={() => {
                setActiveTab('braille-display');
                screenReader.announce('Braille Displays tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'braille-display'
                  ? 'bg-slate-800/90 text-sky-300 border-sky-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Tv className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Braille Displays</span>
            </button>

            <button
              id="settings-tab-embosser"
              type="button"
              role="tab"
              aria-selected={activeTab === 'embosser'}
              aria-controls="settings-panel-embosser"
              onClick={() => {
                setActiveTab('embosser');
                screenReader.announce('Direct Braille Embosser tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'embosser'
                  ? 'bg-slate-800/90 text-emerald-300 border-emerald-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Printer className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Braille Embosser</span>
            </button>

            <button
              id="settings-tab-tables"
              type="button"
              role="tab"
              aria-selected={activeTab === 'tables'}
              aria-controls="settings-panel-tables"
              onClick={() => {
                setActiveTab('tables');
                screenReader.announce('Braille Tables and Customisation tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'tables'
                  ? 'bg-slate-800/90 text-emerald-300 border-emerald-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Layers className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Braille Tables</span>
            </button>

            <button
              id="settings-tab-perkins"
              type="button"
              role="tab"
              aria-selected={activeTab === 'perkins'}
              aria-controls="settings-panel-perkins"
              onClick={() => {
                setActiveTab('perkins');
                screenReader.announce('Physical Keyboard tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'perkins'
                  ? 'bg-slate-800/90 text-emerald-300 border-emerald-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Physical Keyboard</span>
            </button>

            {/* Group 3: Experience & App */}
            <div className="hidden md:block px-2.5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-t border-slate-800/80 mt-1">
              Experience &amp; App
            </div>

            <button
              id="settings-tab-appearance"
              type="button"
              role="tab"
              aria-selected={activeTab === 'appearance'}
              aria-controls="settings-panel-appearance"
              onClick={() => {
                setActiveTab('appearance');
                screenReader.announce('Visual Look tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'appearance'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Visual Look</span>
            </button>

            <button
              id="settings-tab-audio"
              type="button"
              role="tab"
              aria-selected={activeTab === 'audio'}
              aria-controls="settings-panel-audio"
              onClick={() => {
                setActiveTab('audio');
                screenReader.announce('Voice and Sound tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'audio'
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Voice &amp; Sound</span>
            </button>

            <button
              id="settings-tab-app"
              type="button"
              role="tab"
              aria-selected={activeTab === 'app'}
              aria-controls="settings-panel-app"
              onClick={() => {
                setActiveTab('app');
                screenReader.announce('Startup Wizard and App Updates tab selected', 'polite');
              }}
              className={`px-3 py-2 text-xs sm:text-sm rounded-xl transition min-h-[44px] whitespace-nowrap md:w-full flex items-center gap-2.5 text-left border cursor-pointer shrink-0 ${
                activeTab === 'app'
                  ? 'bg-slate-800/90 text-emerald-300 border-emerald-400/50 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900 border-transparent font-medium'
              }`}
            >
              {isInstalled ? (
                <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <span>{isInstalled ? 'Wizard & Updates' : 'Wizard & Install'}</span>
            </button>
          </div>

          {/* Right Pane: Form with Scrollable Content Viewport & Pinned Save Footer */}
          <form onSubmit={handleApply} className="flex-1 flex flex-col min-w-0 min-h-0">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Crisp Active Section Orientation Header */}
              <div className="pb-3 border-b border-slate-800">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {activeTabInfo[activeTab].title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  {activeTabInfo[activeTab].subtitle}
                </p>
              </div>
          {/* TAB 1: Dimensions & Presets */}
          {activeTab === 'dimensions' && (
            <div id="settings-panel-dimensions" aria-labelledby="settings-tab-dimensions" className="space-y-4" role="tabpanel">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Standard Braille Paper Presets (Duxbury DBT)
                  </label>
                  <span className="text-xs text-slate-300 tabular-nums">
                    Usable <strong className="text-amber-300">{printableLines} lines × {printableWidth} chars</strong>
                    {' · '}
                    Physical sheet <strong className="text-white">{physicalSheetLines} × {physicalSheetCols}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {(Object.keys(PAGE_PRESETS) as PagePreset[]).map(preset => {
                    const isSelected = draftSettings.preset === preset;
                    const p = PAGE_PRESETS[preset];
                    return (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => handlePresetChange(preset)}
                        className={`text-left p-3 rounded-xl border transition min-h-[64px] flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-white'
                            : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:border-slate-500'
                        }`}
                        aria-pressed={isSelected}
                      >
                        <div className="font-semibold text-xs sm:text-sm flex items-center justify-between gap-2">
                          <span>{p.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />}
                        </div>
                        {preset !== 'Custom' && (
                          <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                            {p.lines} lines × {p.chars} chars
                            {p.leftMargin > 0 || (p.topMargin || 0) > 0
                              ? ` (+${p.leftMargin} left, +${p.topMargin || 0} top)`
                              : ''}
                            {' · '}
                            {p.description}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Custom Dimensions with Stepper Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
                {/* Lines Per Page */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="linesPerPageInput" className="block text-sm font-semibold text-slate-200 mb-1">
                    Lines Per Page
                  </label>
                  <p className="text-xs text-slate-400 mb-3 tabular-nums">
                    Usable lines per page (10 to 45). Excludes top ({draftSettings.margins.top}) &amp; bottom ({draftSettings.margins.bottom}) blank margin lines.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftSettings(prev => ({ ...prev, preset: 'Custom', linesPerPage: Math.max(10, prev.linesPerPage - 1) }))}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                      aria-label="Decrease lines per page"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="linesPerPageInput"
                      type="number"
                      min="10"
                      max="45"
                      value={draftSettings.linesPerPage}
                      onChange={e => {
                        const val = parseInt(e.target.value) || 25;
                        setDraftSettings(prev => ({ ...prev, preset: 'Custom', linesPerPage: Math.min(45, Math.max(10, val)) }));
                      }}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-center text-white font-mono text-base font-bold min-h-[44px] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setDraftSettings(prev => ({ ...prev, preset: 'Custom', linesPerPage: Math.min(45, prev.linesPerPage + 1) }))}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                      aria-label="Increase lines per page"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Characters Per Line */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="charsPerLineInput" className="block text-sm font-semibold text-slate-200 mb-1">
                    Characters / Cells Per Line
                  </label>
                  <p className="text-xs text-slate-400 mb-3 tabular-nums">
                    Usable cells per line (15 to 55). Does <strong className="text-slate-200">not</strong> include left binding margin ({draftSettings.margins.left} cells).
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftSettings(prev => ({ ...prev, preset: 'Custom', charsPerLine: Math.max(15, prev.charsPerLine - 1) }))}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                      aria-label="Decrease characters per line"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="charsPerLineInput"
                      type="number"
                      min="15"
                      max="55"
                      value={draftSettings.charsPerLine}
                      onChange={e => {
                        const val = parseInt(e.target.value) || 40;
                        setDraftSettings(prev => ({ ...prev, preset: 'Custom', charsPerLine: Math.min(55, Math.max(15, val)) }));
                      }}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-center text-white font-mono text-base font-bold min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setDraftSettings(prev => ({ ...prev, preset: 'Custom', charsPerLine: Math.min(55, prev.charsPerLine + 1) }))}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
                      aria-label="Increase characters per line"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Paragraph Indent Rule */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Paragraph Indentation Standard
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftSettings(prev => ({ ...prev, paragraphIndent: 'bana-2cell' }))}
                    className={`p-3 rounded-xl border text-left transition min-h-[52px] ${
                      draftSettings.paragraphIndent === 'bana-2cell'
                        ? 'bg-amber-500/15 border-amber-500 text-white font-semibold'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">BANA 2-Cell Indent</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Start indent 2 cells, runover column 1 (standard).</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraftSettings(prev => ({ ...prev, paragraphIndent: 'indent-3cell' }))}
                    className={`p-3 rounded-xl border text-left transition min-h-[52px] ${
                      draftSettings.paragraphIndent === 'indent-3cell'
                        ? 'bg-amber-500/15 border-amber-500 text-white font-semibold'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">3-Cell Deep Indent</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Start indent 3 cells for high-visibility breaks.</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraftSettings(prev => ({ ...prev, paragraphIndent: 'block' }))}
                    className={`p-3 rounded-xl border text-left transition min-h-[52px] ${
                      draftSettings.paragraphIndent === 'block'
                        ? 'bg-amber-500/15 border-amber-500 text-white font-semibold'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">Block Style</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">No indent, flush left for all lines.</div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Margins & Binding */}
          {activeTab === 'margins' && (
            <div id="settings-panel-margins" aria-labelledby="settings-tab-margins" className="space-y-4" role="tabpanel">
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Following <strong className="text-white">Duxbury Braille Translator</strong> standards, your <strong className="text-amber-300">Left Binding Margin</strong> and <strong className="text-amber-300">Top / Bottom Margins</strong> sit <em>outside</em> your configured characters per line and lines per page. They reserve blank room for punch holes or spiral binding without shrinking your readable text area.
                </p>
              </div>

              {/* Live Visual Sheet Layout Diagram */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5" aria-label="Visual summary of physical Braille sheet layout">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">Physical Sheet Breakdown</span>
                  <span className="text-slate-400 tabular-nums">
                    {physicalSheetLines} total rows × {physicalSheetCols} total cols
                  </span>
                </div>
                <div className="rounded-lg border border-slate-700 overflow-hidden bg-slate-900">
                  {draftSettings.margins.top > 0 && (
                    <div className="px-3 py-1 bg-amber-500/10 border-b border-dashed border-amber-500/40 text-[11px] text-amber-300 text-center tabular-nums">
                      Top Margin · {draftSettings.margins.top} blank {draftSettings.margins.top === 1 ? 'line' : 'lines'}
                    </div>
                  )}
                  <div className="flex min-h-[76px]">
                    {draftSettings.margins.left > 0 && (
                      <div
                        className="bg-amber-500/10 border-r border-dashed border-amber-500/40 flex flex-col items-center justify-center px-2 text-[11px] text-amber-300 shrink-0 tabular-nums"
                        style={{ width: `${Math.min(28, Math.max(12, draftSettings.margins.left * 3.2))}%` }}
                      >
                        <span className="font-semibold">Bind</span>
                        <span>+{draftSettings.margins.left}</span>
                      </div>
                    )}
                    <div className="flex-1 px-3 py-2.5 flex flex-col items-center justify-center text-center">
                      <span className="text-xs font-bold text-white tabular-nums">
                        {draftSettings.linesPerPage} lines × {printableWidth} usable chars
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {draftSettings.margins.left > 0
                          ? `Starts after cell ${draftSettings.margins.left} · Full ${printableWidth} readable cells`
                          : `Full ${printableWidth} readable cells from edge`}
                      </span>
                    </div>
                    {draftSettings.margins.right > 0 && (
                      <div
                        className="bg-slate-800/80 border-l border-dashed border-slate-600 flex flex-col items-center justify-center px-2 text-[11px] text-slate-300 shrink-0 tabular-nums"
                        style={{ width: `${Math.min(22, Math.max(10, draftSettings.margins.right * 2.8))}%` }}
                      >
                        <span className="font-semibold">Right</span>
                        <span>{draftSettings.margins.right}</span>
                      </div>
                    )}
                  </div>
                  {draftSettings.margins.bottom > 0 && (
                    <div className="px-3 py-1 bg-amber-500/10 border-t border-dashed border-amber-500/40 text-[11px] text-amber-300 text-center tabular-nums">
                      Bottom Margin · {draftSettings.margins.bottom} blank {draftSettings.margins.bottom === 1 ? 'line' : 'lines'}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left Margin */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="leftMarginInput" className="block text-sm font-semibold text-white mb-1">
                    Left Binding Margin (Cells)
                  </label>
                  <p className="text-xs text-slate-400 mb-2 tabular-nums">
                    Added <strong>outside</strong> your {draftSettings.charsPerLine}-cell line (total width: {physicalSheetCols} cols).
                  </p>
                  <input
                    id="leftMarginInput"
                    type="number"
                    min="0"
                    max="10"
                    value={draftSettings.margins.left}
                    onChange={e => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setDraftSettings(prev => ({ ...prev, margins: { ...prev.margins, left: Math.min(10, val) } }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm min-h-[44px] tabular-nums"
                  />
                </div>

                {/* Right Margin */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="rightMarginInput" className="block text-sm font-semibold text-white mb-1">
                    Right Reserve Margin (Cells)
                  </label>
                  <p className="text-xs text-slate-400 mb-2">Optional extra buffer on the right edge (typically 0).</p>
                  <input
                    id="rightMarginInput"
                    type="number"
                    min="0"
                    max="8"
                    value={draftSettings.margins.right}
                    onChange={e => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setDraftSettings(prev => ({ ...prev, margins: { ...prev.margins, right: Math.min(8, val) } }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm min-h-[44px] tabular-nums"
                  />
                </div>

                {/* Top Margin */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="topMarginInput" className="block text-sm font-semibold text-white mb-1">
                    Top Margin (Blank Lines)
                  </label>
                  <p className="text-xs text-slate-400 mb-2 tabular-nums">
                    Blank lines added <strong>above</strong> your {draftSettings.linesPerPage}-line page block.
                  </p>
                  <input
                    id="topMarginInput"
                    type="number"
                    min="0"
                    max="5"
                    value={draftSettings.margins.top}
                    onChange={e => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setDraftSettings(prev => ({ ...prev, margins: { ...prev.margins, top: Math.min(5, val) } }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm min-h-[44px] tabular-nums"
                  />
                </div>

                {/* Bottom Margin */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label htmlFor="bottomMarginInput" className="block text-sm font-semibold text-white mb-1">
                    Bottom Margin (Blank Lines)
                  </label>
                  <p className="text-xs text-slate-400 mb-2 tabular-nums">
                    Blank lines added <strong>below</strong> your {draftSettings.linesPerPage}-line page block.
                  </p>
                  <input
                    id="bottomMarginInput"
                    type="number"
                    min="0"
                    max="5"
                    value={draftSettings.margins.bottom}
                    onChange={e => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setDraftSettings(prev => ({ ...prev, margins: { ...prev.margins, bottom: Math.min(5, val) } }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm min-h-[44px] tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Headers & Footers */}
          {activeTab === 'headers' && (() => {
            const activeTableMeta = getTableMetaById(currentTableId);
            const previewHeaderBraille = (() => {
              const raw = draftSettings.header.text.trim();
              if (!raw) return '';
              if (/[\u2800-\u28FF]/.test(raw)) return raw;
              try {
                return translateText(raw, currentTableId).unicode;
              } catch {
                return raw;
              }
            })();
            const previewFooterBraille = (() => {
              const raw = draftSettings.footer.text.trim();
              if (!raw) return '';
              if (/[\u2800-\u28FF]/.test(raw)) return raw;
              try {
                return translateText(raw, currentTableId).unicode;
              } catch {
                return raw;
              }
            })();

            return (
              <div id="settings-panel-headers" aria-labelledby="settings-tab-headers" className="space-y-4" role="tabpanel">
                <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed">
                  Type print text in English, Urdu, Arabic (wrapped in <code className="text-amber-300">==...==</code>), or direct Unicode Braille dots. Running headers and footers are automatically translated using your active Braille table (<strong className="text-white">{activeTableMeta.name}</strong>) on every embossed page and exported BRF/PEF file.
                </div>

                {/* Header Box */}
                <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Type className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      Running Book Header
                    </h3>
                    {draftSettings.header.text && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftSettings(prev => ({
                            ...prev,
                            header: { ...prev.header, text: '' }
                          }));
                          screenReader.announce('Running header text cleared.', 'polite');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:text-white min-h-[36px] cursor-pointer"
                      >
                        Clear Header
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="headerTextInput" className="block text-xs text-slate-300 font-semibold mb-1">
                      Header Text (Book Title or Chapter Heading)
                    </label>
                    <input
                      id="headerTextInput"
                      type="text"
                      value={draftSettings.header.text}
                      placeholder="e.g. THE BRAILLE ODYSSEY or اردو کتاب"
                      onChange={e => {
                        const nextText = e.target.value;
                        const shouldAutoEnable = nextText.trim().length > 0 && draftSettings.header.location === 'none';
                        setDraftSettings(prev => ({
                          ...prev,
                          header: {
                            ...prev.header,
                            text: nextText,
                            location: prev.header.location === 'none' && nextText.trim().length > 0 ? 'top-center' : prev.header.location
                          }
                        }));
                        if (shouldAutoEnable) {
                          screenReader.announce('Running header location automatically set to Top Center.', 'polite');
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm min-h-[44px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="headerLocationSelect" className="block text-xs text-slate-300 font-semibold mb-1">
                        Header Location
                      </label>
                      <select
                        id="headerLocationSelect"
                        value={draftSettings.header.location}
                        onChange={e => setDraftSettings(prev => ({ ...prev, header: { ...prev.header, location: e.target.value as any } }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm min-h-[44px]"
                      >
                        <option value="none">None (No Header)</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-center">Top Center</option>
                        <option value="top-right">Top Right</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-4">
                      <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={draftSettings.header.suppressFirstPage}
                          onChange={e => setDraftSettings(prev => ({ ...prev, header: { ...prev.header, suppressFirstPage: e.target.checked } }))}
                          className="w-5 h-5 rounded border-slate-700 text-amber-500 focus:ring-amber-400"
                        />
                        <span className="text-xs text-slate-300 font-medium">
                          Suppress on Page 1 (BANA Standard)
                        </span>
                      </label>
                    </div>
                  </div>

                  {previewHeaderBraille && (
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Live Braille Header Preview ({activeTableMeta.name})</span>
                        <span>{draftSettings.header.location === 'none' ? 'Hidden (Location: None)' : `Position: ${draftSettings.header.location}`}</span>
                      </div>
                      <div
                        className="text-lg tracking-wider text-amber-300 font-mono break-all"
                        aria-label={`Braille header preview: ${draftSettings.header.text}`}
                      >
                        {previewHeaderBraille}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Box */}
                <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Type className="w-4 h-4 text-sky-400" aria-hidden="true" />
                      Running Footer
                    </h3>
                    {draftSettings.footer.text && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftSettings(prev => ({
                            ...prev,
                            footer: { ...prev.footer, text: '' }
                          }));
                          screenReader.announce('Running footer text cleared.', 'polite');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:text-white min-h-[36px] cursor-pointer"
                      >
                        Clear Footer
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="footerTextInput" className="block text-xs text-slate-300 font-semibold mb-1">
                      Footer Text (Volume, Author, or Bottom Note)
                    </label>
                    <input
                      id="footerTextInput"
                      type="text"
                      value={draftSettings.footer.text}
                      placeholder="e.g. Volume 1 or Chapter Notes"
                      onChange={e => {
                        const nextText = e.target.value;
                        const shouldAutoEnable = nextText.trim().length > 0 && draftSettings.footer.location === 'none';
                        setDraftSettings(prev => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            text: nextText,
                            location: prev.footer.location === 'none' && nextText.trim().length > 0 ? 'bottom-center' : prev.footer.location
                          }
                        }));
                        if (shouldAutoEnable) {
                          screenReader.announce('Running footer location automatically set to Bottom Center.', 'polite');
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm min-h-[44px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="footerLocationSelect" className="block text-xs text-slate-300 font-semibold mb-1">
                        Footer Location
                      </label>
                      <select
                        id="footerLocationSelect"
                        value={draftSettings.footer.location}
                        onChange={e => setDraftSettings(prev => ({ ...prev, footer: { ...prev.footer, location: e.target.value as any } }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm min-h-[44px]"
                      >
                        <option value="none">None (No Footer)</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-right">Bottom Right</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-4">
                      <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={Boolean(draftSettings.footer.suppressFirstPage)}
                          onChange={e => setDraftSettings(prev => ({ ...prev, footer: { ...prev.footer, suppressFirstPage: e.target.checked } }))}
                          className="w-5 h-5 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
                        />
                        <span className="text-xs text-slate-300 font-medium">
                          Suppress on Page 1
                        </span>
                      </label>
                    </div>
                  </div>

                  {previewFooterBraille && (
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Live Braille Footer Preview ({activeTableMeta.name})</span>
                        <span>{draftSettings.footer.location === 'none' ? 'Hidden (Location: None)' : `Position: ${draftSettings.footer.location}`}</span>
                      </div>
                      <div
                        className="text-lg tracking-wider text-sky-300 font-mono break-all"
                        aria-label={`Braille footer preview: ${draftSettings.footer.text}`}
                      >
                        {previewFooterBraille}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* TAB 4: Page Numbers */}
          {activeTab === 'numbers' && (
            <div id="settings-panel-numbers" aria-labelledby="settings-tab-numbers" className="space-y-4" role="tabpanel">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pageNumberTypeSelect" className="block text-sm font-semibold text-slate-200 mb-1">
                    Page Number Type
                  </label>
                  <p className="text-xs text-slate-400 mb-1.5">Standard Braille format.</p>
                  <select
                    id="pageNumberTypeSelect"
                    value={draftSettings.pageNumber.type}
                    onChange={e => setDraftSettings(prev => ({ ...prev, pageNumber: { ...prev.pageNumber, type: e.target.value as any } }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm min-h-[44px]"
                  >
                    <option value="braille-arabic">Braille Arabic Numerals (#a, #b, #c...)</option>
                    <option value="braille-roman">Braille Roman Numerals (#i, #ii, #iii...)</option>
                    <option value="print-reference">Print Page Reference (p.1, p.2...)</option>
                    <option value="none">None (Do not print page numbers)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pageNumberLocSelect" className="block text-sm font-semibold text-slate-200 mb-1">
                    Page Number Location
                  </label>
                  <p className="text-xs text-slate-400 mb-1.5">Standard Braille places numbers at Top Right.</p>
                  <select
                    id="pageNumberLocSelect"
                    value={draftSettings.pageNumber.location}
                    onChange={e => setDraftSettings(prev => ({ ...prev, pageNumber: { ...prev.pageNumber, location: e.target.value as any } }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm min-h-[44px]"
                  >
                    <option value="top-right">Top Right (BANA / Standard)</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="none">None</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="startPageNumInput" className="block text-sm font-semibold text-slate-200 mb-1">
                    Starting Page Number
                  </label>
                  <p className="text-xs text-slate-400 mb-1.5">Usually 1 for volume 1.</p>
                  <input
                    id="startPageNumInput"
                    type="number"
                    min="1"
                    value={draftSettings.pageNumber.startNumber}
                    onChange={e => {
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      setDraftSettings(prev => ({ ...prev, pageNumber: { ...prev.pageNumber, startNumber: val } }));
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white font-mono text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="pagePrefixInput" className="block text-sm font-semibold text-slate-200 mb-1">
                    Number Prefix
                  </label>
                  <p className="text-xs text-slate-400 mb-1.5">Standard braille number sign is #.</p>
                  <input
                    id="pagePrefixInput"
                    type="text"
                    value={draftSettings.pageNumber.prefix}
                    onChange={e => setDraftSettings(prev => ({ ...prev, pageNumber: { ...prev.pageNumber, prefix: e.target.value } }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white font-mono text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Hardware Perkins Keyboard (FDS-JKL) */}
          {activeTab === 'perkins' && (
            <div id="settings-panel-perkins" aria-labelledby="settings-tab-perkins" className="space-y-4" role="tabpanel">
              {/* Master Toggle */}
              <div className="flex items-center justify-between p-4 bg-slate-800/40 rounded-xl border border-slate-700">
                <div>
                  <label htmlFor="extPerkinsToggle" className="font-bold text-white text-sm cursor-pointer">
                    Enable External Perkins Chording (Alt + E)
                  </label>
                  <p className="text-xs text-slate-400 mt-0.5">
                    When active, physical keyboard keys F-D-S and J-K-L chord simultaneous Braille dots directly.
                  </p>
                </div>
                <input
                  id="extPerkinsToggle"
                  type="checkbox"
                  checked={draftExtConfig.enabled}
                  onChange={e => setDraftExtConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="w-6 h-6 rounded border-slate-600 text-amber-500 focus:ring-amber-400 cursor-pointer"
                />
              </div>

              {/* Physical Key Mapping Layout */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  <span>Physical Key Mapping Layout</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDraftExtConfig(prev => ({ ...prev, mapping: 'fds-jkl' }))}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between min-h-[64px] ${
                      draftExtConfig.mapping === 'fds-jkl'
                        ? 'border-amber-400 bg-amber-500/10 text-white shadow-sm'
                        : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                    }`}
                    aria-pressed={draftExtConfig.mapping === 'fds-jkl'}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs sm:text-sm">F - D - S &nbsp; J - K - L</span>
                      {draftExtConfig.mapping === 'fds-jkl' && (
                        <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Standard Index-to-Ring: Left (F=1, D=2, S=3), Right (J=4, K=5, L=6).
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraftExtConfig(prev => ({ ...prev, mapping: 'sdf-jkl' }))}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between min-h-[64px] ${
                      draftExtConfig.mapping === 'sdf-jkl'
                        ? 'border-amber-400 bg-amber-500/10 text-white shadow-sm'
                        : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                    }`}
                    aria-pressed={draftExtConfig.mapping === 'sdf-jkl'}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs sm:text-sm">S - D - F &nbsp; J - K - L</span>
                      {draftExtConfig.mapping === 'sdf-jkl' && (
                        <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Ring-to-Index: Left (S=3, D=2, F=1), Right (J=4, K=5, L=6).
                    </div>
                  </button>
                </div>

                {/* 8-dot toggle */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-700/60">
                  <div>
                    <label htmlFor="eightDotToggle" className="text-xs font-semibold text-slate-200 cursor-pointer">
                      Enable 8-Dot Braille Keys
                    </label>
                    <p className="text-[11px] text-slate-400">Adds key 'A' for Dot 7 and key ';' for Dot 8.</p>
                  </div>
                  <input
                    id="eightDotToggle"
                    type="checkbox"
                    checked={draftExtConfig.eightDot}
                    onChange={e => setDraftExtConfig(prev => ({ ...prev, eightDot: e.target.checked }))}
                    className="w-5 h-5 rounded border-slate-600 text-amber-500 focus:ring-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Chord Timing Buffer Window */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-white text-xs sm:text-sm">
                    Simultaneous Key Chording Window
                  </label>
                  <span className="font-mono text-xs text-amber-400 font-bold">
                    {draftExtConfig.chordWindowMs} ms
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Micro-buffer interval for registering multi-finger simultaneous presses on physical keyboards:
                </p>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {[35, 55, 75, 100].map(ms => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => setDraftExtConfig(prev => ({ ...prev, chordWindowMs: ms }))}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                        draftExtConfig.chordWindowMs === ms
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {ms}ms {ms === 55 ? '(Default)' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Live Chord Tester */}
              <div className="p-4 bg-slate-950/80 rounded-xl border-2 border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-amber-300 text-xs sm:text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>Interactive Hardware Keyboard Live Tester</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">Test your keyboard chords</span>
                </div>

                <p className="text-xs text-slate-300">
                  Focus in the box below and press your Perkins keys (<kbd className="font-mono text-amber-400">F D S J K L</kbd>). Tap Space or Enter to commit chord:
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    readOnly
                    placeholder="Click here & press F, D, S, J, K, L..."
                    onKeyDown={handleTestKeyDown}
                    className="w-full sm:flex-1 bg-slate-900 border-2 border-amber-400/50 rounded-xl px-3 py-2 text-xs sm:text-sm text-center font-mono text-amber-300 focus:outline-none focus:border-amber-400 min-h-[44px] cursor-pointer"
                    aria-label="Hardware Perkins Chord Live Test Box"
                  />

                  <button
                    type="button"
                    onClick={commitTestChord}
                    className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition min-h-[44px]"
                  >
                    Commit Chord
                  </button>
                </div>

                {/* Live Chord Feedback */}
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400">Active Keys: </span>
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {testActiveDots.length > 0 ? `Dots ${testActiveDots.join('-')}` : '(none)'}
                    </span>
                  </div>

                  {testLastChord && (
                    <div className="flex items-center gap-3">
                      <div className="text-xl braille-font text-amber-300 font-mono">
                        {testLastChord.unicode}
                      </div>
                      <div className="text-xs font-mono text-emerald-400">
                        ASCII: '{testLastChord.ascii}'
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {testLastChord.desc}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Refreshable Braille Display Hardware & Models */}
          {activeTab === 'braille-display' && (
            <BrailleDisplaySettingsTab
              panelId="settings-panel-braille-display"
              labelledBy="settings-tab-braille-display"
              config={draftSettings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG}
              onChange={(updatedConfig) => {
                setDraftSettings(prev => ({
                  ...prev,
                  brailleDisplay: updatedConfig
                }));
              }}
            />
          )}

          {/* TAB 6B: Direct Braille Embosser Configuration */}
          {activeTab === 'embosser' && (() => {
            const embCfg = { ...DEFAULT_EMBOSSER_CONFIG, ...(draftSettings.embosser || {}) };
            const activeModel = getEmbosserModel(embCfg.modelId);
            const activeProtocol = getEmbosserProtocolProfile(activeModel);
            const fitCheck = checkSheetFitsEmbosser(activeModel, draftSettings);
            const brands = EMBOSSER_BRANDS;
            const patchEmbosser = (patch: Partial<typeof embCfg>) => {
              setDraftSettings(prev => ({
                ...prev,
                embosser: {
                  ...DEFAULT_EMBOSSER_CONFIG,
                  ...(prev.embosser || {}),
                  ...patch
                }
              }));
            };
            return (
              <div
                id="settings-panel-embosser"
                aria-labelledby="settings-tab-embosser"
                className="space-y-4"
                role="tabpanel"
              >
                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <Printer className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>Active Embosser: {activeModel.name}</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                      Max {activeModel.maxLines} lines × {activeModel.maxCells} cells · {activeModel.speedCps} CPS ·{' '}
                      {activeModel.supportsInterpoint ? 'Interpoint Ready' : 'Single-Sided Only'} · {activeProtocol.label}
                    </p>
                    {!fitCheck.fits && (
                      <p className="text-xs text-amber-300 mt-1">
                        Sheet warning: {fitCheck.warnings[0]}
                      </p>
                    )}
                  </div>
                  {onOpenEmboss && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSaveSettings) onSaveSettings(draftSettings);
                        else if (onSave) onSave(draftSettings);
                        onOpenEmboss();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px] whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Open Direct Embossing (Alt + X)</span>
                    </button>
                  )}
                </div>

                {/* Model & Connection Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-2">
                    <label htmlFor="settings-embosser-model" className="block text-sm font-semibold text-white">
                      Braille Embosser Model ({EMBOSSER_CATALOG.length} Models · {brands.length} Brands)
                    </label>
                    <select
                      id="settings-embosser-model"
                      value={embCfg.modelId}
                      onChange={e => {
                        const nextM = getEmbosserModel(e.target.value);
                        patchEmbosser({
                          modelId: e.target.value,
                          interpoint: nextM.supportsInterpoint ? embCfg.interpoint : false,
                          eightDot: nextM.supports8Dot ? embCfg.eightDot : false
                        });
                        screenReader.announce(`Embosser model changed to ${nextM.name}`, 'polite');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold min-h-[44px]"
                    >
                      {brands.map(brand => {
                        const items = EMBOSSER_CATALOG.filter(m => m.brand === brand);
                        if (items.length === 0) return null;
                        return (
                          <optgroup key={brand} label={brand}>
                            {items.map(m => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.maxLines}×{m.maxCells})
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>
                    <p className="text-xs text-slate-400">{activeModel.description}</p>
                  </div>

                  <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-2">
                    <label htmlFor="settings-embosser-conn" className="block text-sm font-semibold text-white">
                      Default Connection Transport
                    </label>
                    <select
                      id="settings-embosser-conn"
                      value={embCfg.connectionMode}
                      onChange={e =>
                        patchEmbosser({ connectionMode: e.target.value as EmbosserConnectionMode })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold min-h-[44px]"
                    >
                      <option value="usb">Direct USB (WebUSB)</option>
                      <option value="serial">Serial / COM Port (WebSerial)</option>
                      <option value="system-print">OS Embosser Print Queue (Windows/macOS/Linux)</option>
                      <option value="network">Network LAN Port 9100 &amp; Raw .PRN Spool</option>
                    </select>
                    <p className="text-xs text-slate-400">
                      Choose how SBraille transmits Braille streams when you press Alt + X.
                    </p>
                  </div>
                </div>

                {/* Duplex / Interpoint & Mirror Margins */}
                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Interpoint (Double-Sided) &amp; Copies
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className={`flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 min-h-[48px] ${activeModel.supportsInterpoint ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                      <input
                        type="checkbox"
                        disabled={!activeModel.supportsInterpoint}
                        checked={embCfg.interpoint && activeModel.supportsInterpoint}
                        onChange={e => patchEmbosser({ interpoint: e.target.checked })}
                        className="w-4 h-4 accent-emerald-400 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-white">Interpoint (Both Sides)</span>
                    </label>

                    <label className={`flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 min-h-[48px] ${embCfg.interpoint && activeModel.supportsInterpoint ? 'cursor-pointer' : 'opacity-50'}`}>
                      <input
                        type="checkbox"
                        disabled={!embCfg.interpoint || !activeModel.supportsInterpoint}
                        checked={embCfg.mirrorMargins}
                        onChange={e => patchEmbosser({ mirrorMargins: e.target.checked })}
                        className="w-4 h-4 accent-emerald-400 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-white">Mirror Even Binding Margin</span>
                    </label>

                    <div>
                      <label htmlFor="settings-embosser-copies" className="block text-xs font-bold text-slate-300 mb-1">
                        Default Copies
                      </label>
                      <input
                        id="settings-embosser-copies"
                        type="number"
                        min={1}
                        max={99}
                        value={embCfg.copies}
                        onChange={e => patchEmbosser({ copies: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                      />
                    </div>
                  </div>
                </div>

                {/* Serial & Network LAN Configuration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                      Serial / COM Port Parameters
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="settings-emb-baud" className="block text-xs font-semibold text-slate-300 mb-1">
                          Baud Rate
                        </label>
                        <select
                          id="settings-emb-baud"
                          value={embCfg.baudRate}
                          onChange={e => patchEmbosser({ baudRate: Number(e.target.value) })}
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm min-h-[44px]"
                        >
                          {[9600, 19200, 38400, 57600, 115200].map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="settings-emb-flow" className="block text-xs font-semibold text-slate-300 mb-1">
                          Flow Control
                        </label>
                        <select
                          id="settings-emb-flow"
                          value={embCfg.flowControl}
                          onChange={e => patchEmbosser({ flowControl: e.target.value as 'none' | 'hardware' })}
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm min-h-[44px]"
                        >
                          <option value="none">None</option>
                          <option value="hardware">RTS / CTS</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label htmlFor="settings-emb-framing" className="block text-xs font-semibold text-slate-300 mb-1">
                          Data / Parity / Stop Bits
                        </label>
                        <select
                          id="settings-emb-framing"
                          value={`${embCfg.serialDataBits || 8}${(embCfg.serialParity || 'none')[0].toUpperCase()}${embCfg.serialStopBits || 1}`}
                          onChange={e => {
                            const val = e.target.value;
                            patchEmbosser({
                              serialDataBits: (val[0] === '7' ? 7 : 8) as 7 | 8,
                              serialParity: (val[1] === 'E' ? 'even' : val[1] === 'O' ? 'odd' : 'none') as 'none' | 'even' | 'odd',
                              serialStopBits: (val[2] === '2' ? 2 : 1) as 1 | 2
                            });
                          }}
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                        >
                          <option value="8N1">8N1 (Standard)</option>
                          <option value="7E1">7E1 (Legacy Thiel / Cranmer)</option>
                          <option value="8E1">8E1 (European Serial)</option>
                          <option value="8O1">8O1 (Odd Parity)</option>
                          <option value="8N2">8N2 (2 Stop Bits)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                      Network LAN Embosser (Port 9100)
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="col-span-2">
                        <label htmlFor="settings-emb-host" className="block text-xs font-semibold text-slate-300 mb-1">
                          IP Address / Host
                        </label>
                        <input
                          id="settings-emb-host"
                          type="text"
                          value={embCfg.networkHost}
                          onChange={e => patchEmbosser({ networkHost: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="settings-emb-port" className="block text-xs font-semibold text-slate-300 mb-1">
                          Port
                        </label>
                        <input
                          id="settings-emb-port"
                          type="number"
                          min={1}
                          max={65535}
                          value={embCfg.networkPort}
                          onChange={e => patchEmbosser({ networkPort: Number(e.target.value) || 9100 })}
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hardware Protocol & Escape Sequences */}
                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Raw Stream &amp; Hardware Protocol
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer min-h-[46px]">
                      <input
                        type="checkbox"
                        checked={embCfg.sendHardwareInit}
                        onChange={e => patchEmbosser({ sendHardwareInit: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-white">Send Escape Init Header (Index / Braillo)</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer min-h-[46px]">
                      <input
                        type="checkbox"
                        checked={embCfg.formFeedBetweenPages}
                        onChange={e => patchEmbosser({ formFeedBetweenPages: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-white">Form Feed (FF \x0C) Between Pages</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer min-h-[46px]">
                      <input
                        type="checkbox"
                        checked={embCfg.trailingFormFeed}
                        onChange={e => patchEmbosser({ trailingFormFeed: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-white">Eject Last Sheet (Trailing FF)</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer min-h-[46px]">
                      <input
                        type="checkbox"
                        checked={embCfg.sendEofCtrlZ}
                        onChange={e => patchEmbosser({ sendEofCtrlZ: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-white">Append End-of-File (Ctrl+Z)</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 7: Appearance & Rulers */}
          {activeTab === 'appearance' && (
            <div id="settings-panel-appearance" aria-labelledby="settings-tab-appearance" className="space-y-4" role="tabpanel">
              {/* System-Wide Low-Vision Color Themes */}
              {onChangeVisionTheme && (
                <div className="bg-slate-800/50 p-4 rounded-2xl border-2 border-amber-400/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <Contrast className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-white">
                        Low-Vision Color Combination (All Pages)
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300">
                        Applies immediately across Start Menu, Workspace, Braille Display, Reading Mode, Tables, Settings &amp; Guide.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Low-Vision Color Combination">
                    {VISION_THEMES.map((theme) => {
                      const active = visionTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onChangeVisionTheme(theme.id)}
                          className={`p-3.5 rounded-xl border-2 text-left transition min-h-[78px] flex flex-col justify-between gap-2 ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold shadow-lg'
                              : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-sm font-extrabold">
                              <span
                                className="w-5 h-5 rounded-md border border-slate-500 flex items-center justify-center shrink-0"
                                style={{ backgroundColor: theme.swatchBg }}
                                aria-hidden="true"
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: theme.swatchAccent }}
                                />
                              </span>
                              <span>{theme.label}</span>
                            </span>
                            {active && <Check className="w-5 h-5 shrink-0" aria-hidden="true" />}
                          </div>
                          <span className={`text-xs ${active ? 'text-slate-900 font-semibold' : 'text-slate-300'}`}>
                            {theme.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* System-Wide Low-Vision Magnification, Bold Outlines & Braille Bar Size */}
              {(onChangeTextScale || onToggleBoldOutlines || onToggleLargeBrailleBar) && (
                <div className="bg-slate-800/50 p-4 rounded-2xl border-2 border-slate-700 space-y-4">
                  {onChangeTextScale && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <ZoomIn className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-white">
                            System-Wide UI Text Magnification
                          </h3>
                          <p className="text-xs text-slate-300">
                            Scales buttons, labels, menus, and reading controls across every page.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="System-wide text magnification">
                        {TEXT_SCALES.map((scale) => {
                          const active = textScale === scale.id;
                          return (
                            <button
                              key={scale.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => onChangeTextScale(scale.id)}
                              className={`p-3 rounded-xl border-2 text-left transition min-h-[60px] ${
                                active
                                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold'
                                  : 'bg-slate-950 border-slate-700 text-slate-100 hover:border-amber-400'
                              }`}
                            >
                              <div className="text-sm font-extrabold">{scale.label}</div>
                              <div className={`text-xs mt-0.5 ${active ? 'text-slate-900' : 'text-slate-300'}`}>
                                {scale.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {onToggleBoldOutlines && (
                      <button
                        type="button"
                        onClick={onToggleBoldOutlines}
                        aria-pressed={boldOutlines}
                        className={`p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 min-h-[56px] transition ${
                          boldOutlines
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold">Extra-Bold Borders &amp; Focus Rings</div>
                          <div className="text-xs text-slate-300 mt-0.5">High-visibility outlines on buttons &amp; fields</div>
                        </div>
                        <span className="font-mono text-sm font-extrabold shrink-0">
                          {boldOutlines ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleLargeBrailleBar && (
                      <button
                        type="button"
                        onClick={onToggleLargeBrailleBar}
                        aria-pressed={largeBrailleBar}
                        className={`p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 min-h-[56px] transition ${
                          largeBrailleBar
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Maximize2 className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                          <div>
                            <div className="text-sm font-bold">Braille Display Cell Size</div>
                            <div className="text-xs text-slate-300 mt-0.5">Enlarge live refreshable cells</div>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-extrabold shrink-0">
                          {largeBrailleBar ? 'XL' : 'LARGE'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Braille Dot Size */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <label className="block text-sm font-semibold text-white mb-1">
                    Full-Page Braille Dot Font Size
                  </label>
                  <p className="text-xs text-slate-300 mb-3">Adjust dot size in Full Page Preview.</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['normal', 'large', 'xlarge'] as const).map(size => (
                      <button
                        type="button"
                        key={size}
                        onClick={() => setDraftSettings(prev => ({ ...prev, appearance: { ...prev.appearance, brailleSize: size } }))}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border transition min-h-[44px] ${
                          draftSettings.appearance.brailleSize === size
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Guides & Rulers */}
                <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-800 space-y-3">
                  <label className="block text-sm font-semibold text-white">
                    Rulers &amp; Guides
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={draftSettings.appearance.showLineRuler}
                      onChange={e => setDraftSettings(prev => ({ ...prev, appearance: { ...prev.appearance, showLineRuler: e.target.checked } }))}
                      className="w-5 h-5 rounded border-slate-700 text-amber-500"
                    />
                    <span className="text-xs text-slate-200">Show line number ruler (01 to 25)</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={draftSettings.appearance.showBindingGuide}
                      onChange={e => setDraftSettings(prev => ({ ...prev, appearance: { ...prev.appearance, showBindingGuide: e.target.checked } }))}
                      className="w-5 h-5 rounded border-slate-700 text-amber-500"
                    />
                    <span className="text-xs text-slate-200">Show binding margin guide strip</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={draftSettings.appearance.highContrastDots}
                      onChange={e => setDraftSettings(prev => ({ ...prev, appearance: { ...prev.appearance, highContrastDots: e.target.checked } }))}
                      className="w-5 h-5 rounded border-slate-700 text-amber-500"
                    />
                    <span className="text-xs text-slate-200">Extra high-contrast Braille dot emphasis</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: Speech & Audio */}
          {activeTab === 'audio' && (
            <div id="settings-panel-audio" aria-labelledby="settings-tab-audio" className="space-y-4" role="tabpanel">
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-4">
                <div>
                  <h3 className="font-bold text-white text-sm">In-App Speech &amp; Screen Reader Compatibility</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    In-App Speech is <strong>OFF by default</strong> so TalkBack, VoiceOver, NVDA, and JAWS never speak double. Turn Built-in App Voice on only if you are not using a screen reader.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onSpeechModeChange) onSpeechModeChange('silent');
                      else screenReader.setSpeechMode('silent');
                    }}
                    className={`p-3 rounded-xl border-2 text-left transition min-h-[82px] ${
                      speechMode === 'silent'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                    aria-pressed={speechMode === 'silent'}
                  >
                    <div className="text-xs font-bold text-emerald-300">In-App Speech Off (Default)</div>
                    <div className="text-[11px] text-slate-300 mt-1">
                      Best for screen readers. Zero extra app chatter or double speaking with TalkBack, VoiceOver, NVDA, or JAWS.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onSpeechModeChange) onSpeechModeChange('screen-reader');
                      else screenReader.setSpeechMode('screen-reader');
                    }}
                    className={`p-3 rounded-xl border-2 text-left transition min-h-[82px] ${
                      speechMode === 'screen-reader'
                        ? 'bg-sky-500/15 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                    aria-pressed={speechMode === 'screen-reader'}
                  >
                    <div className="text-xs font-bold text-sky-300">Extra ARIA Cues</div>
                    <div className="text-[11px] text-slate-300 mt-1">
                      Sends detailed ARIA live status messages for actions like line stepping and mode changes.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onSpeechModeChange) onSpeechModeChange('self-voicing');
                      else screenReader.setSpeechMode('self-voicing');
                    }}
                    className={`p-3 rounded-xl border-2 text-left transition min-h-[82px] ${
                      speechMode === 'self-voicing'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                    aria-pressed={speechMode === 'self-voicing'}
                  >
                    <div className="text-xs font-bold text-amber-300">Built-in App Voice</div>
                    <div className="text-[11px] text-slate-300 mt-1">
                      SBraille speaks menus, dots, and chords directly when your OS screen reader is turned off.
                    </div>
                  </button>
                </div>

                {/* Speech Rate Controls */}
                <div className="pt-3 border-t border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200">
                      Speech Output Reading Speed
                    </label>
                    <span className="text-xs font-mono text-amber-400 font-bold">
                      {draftSpeechRate}x
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[0.8, 1.0, 1.25, 1.5, 1.8].map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          screenReader.setSpeechRate(r);
                          setDraftSpeechRate(r);
                          if (onSpeechRateChange) onSpeechRateChange(r);
                          screenReader.announce(`Speech speed set to ${r} times`, 'assertive');
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition min-h-[40px] ${
                          draftSpeechRate === r
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                        aria-pressed={draftSpeechRate === r}
                      >
                        {r}x {r === 1.25 ? '(Fast)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Typing Sound Packs, Perkins 5-Cell Bell & Volume Controls */}
                <div className="pt-4 border-t border-slate-700/60 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Music2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>Typing Sound Packs &amp; Perkins Margin Bell</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Default is Classic Perkins Brailler including the brass margin bell when 5 cells remain on a line.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextEnabled = !(soundSettings.enabled && soundSettings.pack !== 'off');
                        audioFeedback.setEnabled(nextEnabled);
                        if (nextEnabled) {
                          setTimeout(() => audioFeedback.playTypingKey(), 10);
                        }
                        screenReader.announce(`Typing sounds turned ${nextEnabled ? 'On' : 'Off'}`, 'polite');
                      }}
                      className={`px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition min-h-[46px] flex items-center justify-center gap-2 shrink-0 ${
                        soundSettings.enabled && soundSettings.pack !== 'off'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-600 text-slate-300'
                      }`}
                      aria-pressed={soundSettings.enabled && soundSettings.pack !== 'off'}
                    >
                      {soundSettings.enabled && soundSettings.pack !== 'off' ? (
                        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {soundSettings.enabled && soundSettings.pack !== 'off'
                          ? 'Typing Sounds: ON'
                          : 'Typing Sounds: OFF'}
                      </span>
                    </button>
                  </div>

                  {/* Sound Pack Selector Grid */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-amber-300 uppercase tracking-wider block">
                      Choose Typing Sound Pack (Tap to Select &amp; Preview)
                    </label>
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="Typing sound pack"
                    >
                      {TYPING_SOUND_PACKS.map((pack) => {
                        const effectiveSelected =
                          !soundSettings.enabled || soundSettings.pack === 'off'
                            ? pack.id === 'off'
                            : soundSettings.pack === pack.id;
                        return (
                          <button
                            key={pack.id}
                            type="button"
                            role="radio"
                            aria-checked={effectiveSelected}
                            onClick={() => {
                              audioFeedback.setPack(pack.id as TypingSoundPackId);
                              if (pack.id !== 'off') {
                                setTimeout(() => audioFeedback.playTypingKey(pack.id as Exclude<TypingSoundPackId, 'off'>), 10);
                              }
                              screenReader.announce(`Selected typing sound pack: ${pack.name}`, 'polite');
                            }}
                            className={`p-3 rounded-xl border-2 text-left transition min-h-[84px] flex flex-col justify-between ${
                              effectiveSelected
                                ? 'bg-amber-500/20 border-amber-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-extrabold">{pack.name}</span>
                              {effectiveSelected && (
                                <Check className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                              {pack.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Typing Sound Volume Slider & Quick Presets */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="typingSoundVolumeSlider" className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>Typing Sound Volume</span>
                      </label>
                      <span className="text-sm font-mono font-extrabold text-amber-400 tabular-nums">
                        {Math.round(soundSettings.volume * 100)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextVol = Math.max(0, Math.round((soundSettings.volume - 0.1) * 100) / 100);
                          audioFeedback.setVolume(nextVol);
                          if (nextVol > 0 && soundSettings.enabled && soundSettings.pack !== 'off') {
                            audioFeedback.playTypingKey();
                          }
                          screenReader.announce(`Typing sound volume ${Math.round(nextVol * 100)} percent`, 'polite');
                        }}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label="Decrease typing sound volume by 10 percent"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <input
                        id="typingSoundVolumeSlider"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(soundSettings.volume * 100)}
                        onChange={(e) => {
                          const pct = parseInt(e.target.value, 10);
                          const nextVol = Math.min(1, Math.max(0, pct / 100));
                          audioFeedback.setVolume(nextVol);
                          if (nextVol > 0 && soundSettings.enabled && soundSettings.pack !== 'off') {
                            audioFeedback.playDotClick(2);
                          }
                        }}
                        className="flex-1 accent-amber-400 min-h-[44px] cursor-pointer"
                        aria-label="Typing sound volume percentage"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          const nextVol = Math.min(1, Math.round((soundSettings.volume + 0.1) * 100) / 100);
                          audioFeedback.setVolume(nextVol);
                          if (soundSettings.enabled && soundSettings.pack !== 'off') {
                            audioFeedback.playTypingKey();
                          }
                          screenReader.announce(`Typing sound volume ${Math.round(nextVol * 100)} percent`, 'polite');
                        }}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label="Increase typing sound volume by 10 percent"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {[0, 25, 50, 75, 100].map((pct) => {
                        const isMatch = Math.round(soundSettings.volume * 100) === pct;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              audioFeedback.setVolume(pct / 100);
                              if (pct > 0 && soundSettings.enabled && soundSettings.pack !== 'off') {
                                audioFeedback.playTypingKey();
                              }
                              screenReader.announce(`Typing sound volume set to ${pct} percent`, 'polite');
                            }}
                            className={`py-2 rounded-lg border text-xs font-bold min-h-[40px] tabular-nums transition ${
                              isMatch
                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-400'
                            }`}
                            aria-pressed={isMatch}
                          >
                            {pct === 0 ? 'Mute' : `${pct}%`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* End-of-Line Margin Bell & Carriage Return Options */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                          <Bell className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                          <span>End-of-Line Margin Bell</span>
                        </span>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Rings the classic Perkins bell when approaching the right margin of the current Braille line.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !soundSettings.marginBellEnabled;
                          audioFeedback.updateSettings({ marginBellEnabled: next });
                          if (next) audioFeedback.playMarginBell(true);
                          screenReader.announce(`End-of-line margin bell turned ${next ? 'On' : 'Off'}`, 'polite');
                        }}
                        aria-pressed={soundSettings.marginBellEnabled}
                        className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold min-h-[44px] shrink-0 transition ${
                          soundSettings.marginBellEnabled
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-600 text-slate-300'
                        }`}
                      >
                        {soundSettings.marginBellEnabled ? 'Bell: ON' : 'Bell: OFF'}
                      </button>
                    </div>

                    {soundSettings.marginBellEnabled && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        <label className="text-xs font-semibold text-slate-200 block">
                          Ring Bell When Remaining Cells Reach:
                        </label>
                        <div className="grid grid-cols-6 gap-1.5">
                          {[3, 4, 5, 6, 7, 8].map((cellsRem) => {
                            const active = soundSettings.marginBellCellsBeforeEnd === cellsRem;
                            return (
                              <button
                                key={cellsRem}
                                type="button"
                                onClick={() => {
                                  audioFeedback.updateSettings({ marginBellCellsBeforeEnd: cellsRem });
                                  audioFeedback.playMarginBell(true);
                                  screenReader.announce(`Margin bell set to ring when ${cellsRem} cells remain`, 'polite');
                                }}
                                aria-pressed={active}
                                className={`py-2 rounded-lg border text-xs font-bold min-h-[42px] tabular-nums transition ${
                                  active
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-400'
                                }`}
                              >
                                {cellsRem}{cellsRem === 5 ? '★' : ''}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Default is <strong>5 cells remaining</strong> (marked with ★) — matching a classic Perkins Brailler.
                        </p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-white">Carriage Return / Line-Feed Sound</span>
                        <p className="text-[11px] text-slate-400">Plays mechanical carriage return zip when pressing Enter.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !soundSettings.carriageReturnSound;
                          audioFeedback.updateSettings({ carriageReturnSound: next });
                          if (next) audioFeedback.playCarriageReturn();
                          screenReader.announce(`Carriage return sound turned ${next ? 'On' : 'Off'}`, 'polite');
                        }}
                        aria-pressed={soundSettings.carriageReturnSound}
                        className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold min-h-[42px] shrink-0 transition ${
                          soundSettings.carriageReturnSound
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-600 text-slate-300'
                        }`}
                      >
                        {soundSettings.carriageReturnSound ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  {/* Interactive Sound Pack Audition Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!soundSettings.enabled || soundSettings.pack === 'off') {
                          audioFeedback.setEnabled(true);
                        }
                        audioFeedback.playTypingKey();
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold min-h-[44px] transition"
                    >
                      Test Key Strike
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!soundSettings.enabled || soundSettings.pack === 'off') {
                          audioFeedback.setEnabled(true);
                        }
                        audioFeedback.playSpace();
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold min-h-[44px] transition"
                    >
                      Test Space
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!soundSettings.enabled || soundSettings.pack === 'off') {
                          audioFeedback.setEnabled(true);
                        }
                        audioFeedback.playCarriageReturn();
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold min-h-[44px] transition"
                    >
                      Test Return
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioFeedback.playMarginBell(true);
                      }}
                      className="px-3 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-2 border-amber-400 text-xs font-extrabold min-h-[44px] transition flex items-center justify-center gap-1.5"
                    >
                      <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Test 5-Cell Bell</span>
                    </button>
                  </div>
                </div>

                {/* Official Launch Welcome Music & Voiceover Announcement Setting (On/Off) */}
                <div className="pt-3 border-t border-slate-700/60 space-y-3">
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Launch Welcome Music &amp; Voiceover Announcement</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Plays the official welcome musical chime and natural voiceover automatically on launch (ON by default). Voice rotates each time.
                    </p>
                  </div>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/70 border border-slate-700/80 cursor-pointer min-h-[48px]">
                    <input
                      type="checkbox"
                      checked={welcomeAutoPlay}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        setWelcomeAutoPlay(enabled);
                        screenReader.setWelcomeAnnouncementEnabled(enabled);
                        screenReader.announce(
                          enabled
                            ? 'Welcome announcement on launch turned on.'
                            : 'Welcome announcement on launch turned off.',
                          'polite'
                        );
                      }}
                      className="w-5 h-5 accent-amber-400 rounded shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">
                        Play Welcome Announcement Automatically on Launch
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Enabled by default. Turn off here if you prefer silent app startup.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Braille Tables Customisation, Import & Export */}
          {activeTab === 'tables' && (
            <div id="settings-panel-tables" aria-labelledby="settings-tab-tables" className="space-y-4" role="tabpanel">
              {(() => {
                const activeMeta = getTableMetaById(currentTableId);
                const available = getAllAvailableTables();
                const customCount = available.filter(t => t.isCustom).length;
                const editedBuiltInCount = available.filter(t => !t.isCustom && (t.customRuleCount || 0) > 0).length;
                return (
                  <>
                    <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                      <h2 className="text-sm font-bold text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                        <span>Active Braille Translation Table</span>
                      </h2>
                      <div className="text-sm font-bold text-amber-300">{activeMeta.name}</div>
                      <div className="text-xs text-slate-400">
                        {activeMeta.language} · {activeMeta.grade} · {available.length} total tables ({customCount} custom, {editedBuiltInCount} customised built-in)
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{activeMeta.description}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenTableCustomiser?.('customise')}
                        className="p-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-left space-y-1.5 transition min-h-[76px]"
                      >
                        <div className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                          <span>Edit, Customise &amp; Export Tables</span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Add custom contractions, override dot patterns on built-in tables, create new tables, or export Liblouis (.ctb) and JSON files.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTableCustomiser?.('customise')}
                        className="p-4 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-left space-y-1.5 transition min-h-[76px]"
                      >
                        <div className="text-sm font-bold text-sky-300 flex items-center gap-2">
                          <Upload className="w-4 h-4" aria-hidden="true" />
                          <span>Import Existing Braille Table</span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Import existing Liblouis tables (.ctb, .utb, .cti, .uti) or SBraille JSON files from your device storage.
                        </p>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenTableCustomiser?.('browse')}
                      className="w-full px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-semibold text-white transition min-h-[44px]"
                    >
                      Browse &amp; Switch Active Braille Table
                    </button>
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB: Startup Setup Wizard & Offline Updates / Web Install */}
          {activeTab === 'app' && (
            <div id="settings-panel-app" aria-labelledby="settings-tab-app" className="space-y-4" role="tabpanel">
              {(() => {
                const activeMeta = getTableMetaById(currentTableId);
                const displayCfg = draftSettings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG;
                const displayModel = getBrailleDisplayModel(displayCfg.modelId);
                const installGuide = getPlatformInstallGuide(platform, {
                  isBrailleNotetaker,
                  detectedNotetakerName,
                  isEmbeddedWebView,
                  isAndroidWebView,
                  isIframe
                });
                const isMobile = platform === 'ios' || platform === 'android' || isBrailleNotetaker;

                return (
                  <>
                    {/* 1. Startup Setup Wizard Card */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-amber-400/40 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                            <span>Startup Setup Wizard</span>
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-300 mt-1">
                            Step-by-step guided setup for your Braille table, refreshable Braille display, embosser paper &amp; margins, page numbering, typing sounds, and low-vision comfort.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setWizardSavedMessage(null);
                            setShowStartupWizard(true);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition flex items-center justify-center gap-2 min-h-[44px] shrink-0 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Launch Startup Wizard</span>
                        </button>
                      </div>

                      {wizardSavedMessage && (
                        <div
                          role="status"
                          aria-live="polite"
                          className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-xs sm:text-sm text-emerald-100 flex items-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                          <span>{wizardSavedMessage}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
                        <div>
                          <span className="text-slate-400">Active Table:</span>{' '}
                          <strong className="text-white">{activeMeta.name}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Braille Display:</span>{' '}
                          <strong className="text-white">{displayModel.name} ({displayCfg.cells} cells)</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Embosser Paper:</span>{' '}
                          <strong className="text-white">
                            {draftSettings.preset} ({draftSettings.linesPerPage} lines × {draftSettings.charsPerLine} cells · Top {draftSettings.margins.top}, Left {draftSettings.margins.left})
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Page Numbers:</span>{' '}
                          <strong className="text-white">
                            {draftSettings.pageNumber.type} · {draftSettings.pageNumber.location}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* 2. Offline Updates & Release Status (Pakistan Standard Time — Available Everywhere) */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-sky-500/40 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <RefreshCw className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                            <span>SBraille Updates &amp; Offline Sync (PKT)</span>
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            Check whether a newer SBraille release is available and keep all Braille tables, contractions, and audio guides cached for 100% offline use.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              void handleRunUpdateCheck();
                            }}
                            disabled={updateStatus === 'checking' || updateStatus === 'updating'}
                            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition flex items-center gap-2 min-h-[44px] cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-4 h-4 shrink-0 ${updateStatus === 'checking' ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            <span>{updateStatus === 'checking' ? 'Checking...' : 'Check for Updates'}</span>
                          </button>

                          {needRefresh && (
                            <button
                              type="button"
                              onClick={() => {
                                screenReader.announce('Applying latest offline update and reloading SBraille', 'assertive');
                                void applyOfflineUpdate();
                              }}
                              disabled={updateStatus === 'updating'}
                              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition flex items-center gap-2 min-h-[44px] cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{updateStatus === 'updating' ? 'Updating...' : 'Apply Update & Reload'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Update Status Banner */}
                      <div
                        role="status"
                        aria-live="polite"
                        className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                          updateStatus === 'update-available' || needRefresh
                            ? 'bg-amber-950/30 border-amber-500/50 text-amber-100'
                            : updateStatus === 'offline'
                            ? 'bg-amber-950/20 border-amber-500/40 text-amber-100'
                            : updateStatus === 'error'
                            ? 'bg-rose-950/25 border-rose-500/40 text-rose-100'
                            : updateStatus === 'checking' || updateStatus === 'updating'
                            ? 'bg-sky-950/30 border-sky-500/40 text-sky-100'
                            : 'bg-emerald-950/20 border-emerald-500/40 text-emerald-100'
                        }`}
                      >
                        {updateStatus === 'offline' ? (
                          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : updateStatus === 'checking' || updateStatus === 'updating' ? (
                          <RefreshCw className="w-4 h-4 text-sky-400 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                        ) : updateStatus === 'update-available' || needRefresh ? (
                          <RefreshCw className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="font-bold text-white">
                            {updateStatus === 'checking'
                              ? 'Checking for Updates...'
                              : updateStatus === 'updating'
                              ? 'Installing Update & Reloading...'
                              : updateStatus === 'update-available' || needRefresh
                              ? 'Status: New Update Available'
                              : updateStatus === 'up-to-date'
                              ? 'Status: Already Up to Date'
                              : updateStatus === 'offline'
                              ? 'Status: Offline Mode (Cached Copy Ready)'
                              : updateStatus === 'error'
                              ? 'Status: Could Not Reach Update Server'
                              : isOnline
                              ? 'Status: Ready to Check for Updates'
                              : 'Status: Offline Mode (Cached Copy Ready)'}
                          </div>
                          <p className="text-slate-200 leading-relaxed">
                            {updateMessage ||
                              (offlineReady
                                ? 'Your offline copy of SBraille is cached and ready. Click "Check for Updates" whenever online to compare against the latest release.'
                                : 'Click "Check for Updates" to verify the latest SBraille release and refresh your offline cache.')}
                          </p>
                        </div>
                      </div>

                      {/* Pakistan Standard Time (PKT) Timestamps & Offline Cache Details */}
                      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Your Last Update (PKT)
                          </dt>
                          <dd className="text-sm font-semibold text-white tabular-nums">
                            {userLastUpdatedPKT}
                          </dd>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            SBraille Latest Updated (PKT)
                          </dt>
                          <dd className="text-sm font-semibold text-emerald-300 tabular-nums">
                            {latestReleasePKT}
                          </dd>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Last Checked (PKT)
                          </dt>
                          <dd className="text-sm font-semibold text-sky-300 tabular-nums">
                            {lastCheckedAt ? lastCheckedPKT : 'Not checked yet'}
                          </dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-400 border-t border-slate-800/80">
                        <span>
                          Version <strong className="text-slate-200 tabular-nums">v{appVersion}</strong> · Timezone:{' '}
                          <strong className="text-slate-200">Pakistan Standard Time (PKT, UTC+5)</strong>
                        </span>
                        <span>
                          Offline Cache:{' '}
                          <strong className="text-emerald-300 tabular-nums">
                            {cachedAssetCount > 0
                              ? `${cachedAssetCount} files cached`
                              : offlineReady
                              ? 'Active'
                              : 'Initializing'}
                          </strong>
                          {storagePersisted ? ' · Persistent storage protected' : ''}
                        </span>
                      </div>
                    </div>

                    {/* 2b. Humanized "What's New & Updates" Changelog */}
                    <section
                      aria-labelledby="whats-new-heading"
                      className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-slate-800">
                        <div className="space-y-1">
                          <h2 id="whats-new-heading" className="text-base font-bold text-white flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                            <span>What’s New in SBraille</span>
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            Every new feature, improvement, and fix — written in plain, everyday language by the SBraille Team.
                          </p>
                        </div>

                        <div
                          className="flex flex-wrap items-center gap-1.5"
                          role="group"
                          aria-label="Filter updates by category"
                        >
                          {(
                            [
                              { id: 'all', label: 'All Updates' },
                              { id: 'feature', label: 'New Features' },
                              { id: 'improvement', label: 'Improvements' },
                              { id: 'fix', label: 'Fixes' }
                            ] as const
                          ).map((filter) => {
                            const active = changelogFilter === filter.id;
                            return (
                              <button
                                key={filter.id}
                                type="button"
                                onClick={() => {
                                  setChangelogFilter(filter.id);
                                  screenReader.announce(`Showing ${filter.label}`, 'polite');
                                }}
                                aria-pressed={active}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition min-h-[36px] whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                                }`}
                              >
                                {filter.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {latestReleaseNotes && (
                        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                          <div className="text-xs font-semibold text-emerald-300">
                            Latest Release Note · {latestReleasePKT}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                            {latestReleaseNotes}
                          </p>
                        </div>
                      )}

                      <div className="space-y-6">
                        {SBRAILLE_CHANGELOG.map((release) => {
                          const visibleEntries =
                            changelogFilter === 'all'
                              ? release.entries
                              : release.entries.filter((e) => e.category === changelogFilter);
                          if (visibleEntries.length === 0) return null;

                          return (
                            <article key={release.id} className="space-y-3">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="space-y-0.5">
                                  <h3 className="text-sm sm:text-base font-bold text-white">
                                    {release.headline}
                                  </h3>
                                  <p className="text-xs text-slate-400 tabular-nums">
                                    Version {release.version} · {release.dateLabel}
                                    {release.isCurrent ? ' · Current Release' : ''}
                                  </p>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                {release.summary}
                              </p>

                              <ul className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
                                {visibleEntries.map((entry, idx) => {
                                  const meta = CHANGELOG_CATEGORY_META[entry.category];
                                  return (
                                    <li key={`${release.id}-${idx}`} className="py-3 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                                      <div className={`sm:w-32 shrink-0 flex items-center gap-2 text-xs font-semibold ${meta.textClass}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
                                        <span>{meta.label}</span>
                                      </div>
                                      <div className="space-y-1 min-w-0">
                                        <div className="text-sm font-semibold text-white">
                                          {entry.title}
                                        </div>
                                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                          {entry.description}
                                        </p>
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>
                            </article>
                          );
                        })}
                      </div>
                    </section>

                    {/* 3. Install SBraille App (Web Mode — ensures install ALWAYS works on every phone, tablet & computer) */}
                    {!isInstalled && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-emerald-500/40 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <h2 className="text-base font-bold text-white flex items-center gap-2">
                              <Download className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                              <span>Install SBraille App (Best Offline Experience)</span>
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                              Install SBraille directly to your device so it launches like a native app and works completely offline without internet.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              if (isInstallable) {
                                const outcome = await install();
                                if (outcome === 'accepted') {
                                  screenReader.announce('SBraille installed successfully for offline use!', 'assertive');
                                } else if (outcome === 'unavailable') {
                                  setShowInstallGuideInline(true);
                                  screenReader.announce(`Showing ${installGuide.heading} instructions`, 'polite');
                                }
                              } else {
                                setShowInstallGuideInline((prev) => !prev);
                                screenReader.announce(`Showing ${installGuide.heading} instructions`, 'polite');
                              }
                            }}
                            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition flex items-center justify-center gap-2 min-h-[44px] shrink-0 cursor-pointer"
                          >
                            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Install SBraille App</span>
                          </button>
                        </div>

                        {(showInstallGuideInline || !isInstallable) && (
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                              {isMobile ? (
                                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                              )}
                              <span>{installGuide.heading}</span>
                            </div>
                            <ol className="space-y-1.5 text-xs sm:text-sm text-slate-200 list-decimal pl-5">
                              {installGuide.steps.map((stepText, idx) => (
                                <li key={idx} className="leading-relaxed">
                                  {platform === 'ios' && idx === 1 ? (
                                    <>
                                      Tap the <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-sky-300" aria-hidden="true" />{' '}
                                      {stepText.replace(/^Tap the /, '')}
                                    </>
                                  ) : (
                                    stepText
                                  )}
                                </li>
                              ))}
                            </ol>
                            {installGuide.brailleTip && (
                              <p className="text-xs text-sky-200 bg-slate-950 border border-sky-500/40 rounded-lg px-3 py-2 leading-relaxed">
                                {installGuide.brailleTip}
                              </p>
                            )}
                            <div className="pt-1 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  const url = window.location.origin + '/';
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
                                    setInstallLinkCopied(true);
                                    screenReader.announce('SBraille link copied for Chrome or Edge.', 'assertive');
                                    window.setTimeout(() => setInstallLinkCopied(false), 3000);
                                  } catch {
                                    screenReader.announce(`Open ${url} in Chrome or Edge to install.`, 'polite');
                                  }
                                }}
                                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-bold min-h-[42px] cursor-pointer"
                              >
                                {installLinkCopied ? 'Link Copied for Chrome' : 'Copy Link for Chrome'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

            </div>

            {/* Pinned Bottom Footer Actions — Always Visible Without Scrolling */}
            <div className="shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950/85">
              <span className="text-xs text-slate-400">
                SBraille V1.0 Made with love and care by <strong className="text-amber-300 font-semibold">Shahid Sohail Zafar</strong>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl transition min-h-[44px] whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl transition min-h-[44px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Save &amp; Apply Settings</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Startup Setup Wizard Modal */}
      <StartupWizardModal
        isOpen={showStartupWizard}
        settings={draftSettings}
        currentTableId={currentTableId}
        speechMode={speechMode}
        visionTheme={visionTheme}
        textScale={textScale}
        largeBrailleBar={largeBrailleBar}
        boldOutlines={boldOutlines}
        extConfig={draftExtConfig}
        onComplete={(result) => {
          setDraftSettings(result.settings);
          onSave?.(result.settings);
          onSaveSettings?.(result.settings);
          if (result.extConfig) {
            setDraftExtConfig(result.extConfig);
            onSaveExtConfig?.(result.extConfig);
          }
          if (result.tableId !== currentTableId) {
            onSelectTable?.(result.tableId);
          }
          if (result.speechMode !== speechMode) {
            onSpeechModeChange?.(result.speechMode);
          }
          if (result.visionTheme !== visionTheme) {
            onChangeVisionTheme?.(result.visionTheme);
          }
          if (result.textScale !== textScale) {
            onChangeTextScale?.(result.textScale);
          }
          if (result.largeBrailleBar !== largeBrailleBar) {
            onToggleLargeBrailleBar?.();
          }
          if (result.boldOutlines !== boldOutlines) {
            onToggleBoldOutlines?.();
          }
          const savedMeta = getTableMetaById(result.tableId);
          const savedDisplay = getBrailleDisplayModel(
            (result.settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG).modelId
          );
          setWizardSavedMessage(
            `Startup setup saved: ${savedMeta.name}, ${savedDisplay.name} (${
              (result.settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG).cells
            } cells), ${result.settings.preset} (${result.settings.linesPerPage}×${result.settings.charsPerLine}).`
          );
        }}
        onClose={() => setShowStartupWizard(false)}
      />
    </div>
  );
};
