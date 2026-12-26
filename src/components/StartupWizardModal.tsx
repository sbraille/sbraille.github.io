import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Sparkles,
  X,
  ArrowLeft,
  ArrowRight,
  Check,
  Languages,
  Tv,
  Sliders,
  Hash,
  Volume2,
  Eye,
  Search,
  Play,
  AlertTriangle,
  Keyboard,
  Edit3,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
  Gift
} from 'lucide-react';
import {
  PageLayoutSettings,
  PagePreset,
  PageNumberType,
  PageNumberLocation,
  HeaderLocation,
  FooterLocation,
  ParagraphIndentStyle,
  BrailleConnectionType,
  BrailleDisplayCode,
  BrailleCursorType,
  ExternalKeyboardConfig,
  ExternalKeyMapping
} from '../types/braille';
import { PAGE_PRESETS } from '../utils/brfParserAndFormatter';
import {
  BRAILLE_DISPLAY_CATALOG,
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  getBrailleDisplayModel
} from '../utils/brailleDisplayCatalog';
import {
  EMBOSSER_CATALOG,
  EMBOSSER_BRANDS,
  DEFAULT_EMBOSSER_CONFIG,
  getEmbosserModel,
  EmbosserConnectionMode
} from '../utils/embosserEngine';
import { getAllAvailableTables, getTableMetaById, translateText } from '../utils/liblouisTables';
import { screenReader, SpeechMode } from '../utils/screenReaderAssistant';
import { audioFeedback, TYPING_SOUND_PACKS, TypingSoundPackId } from '../utils/audioFeedback';
import { TEXT_SCALES, TextScaleId, VISION_THEMES, VisionThemeId } from '../utils/visionTheme';
import { RegisteredSBrailleUser } from '../types/adminConfig';
import {
  buildOneDayTrialWhatsappUrl,
  claimOneDayWhatsappTrial,
  getOneDayTrialStatus,
} from '../utils/oneDayTrial';

export interface StartupWizardResult {
  settings: PageLayoutSettings;
  tableId: string;
  speechMode: SpeechMode;
  visionTheme: VisionThemeId;
  textScale: TextScaleId;
  largeBrailleBar: boolean;
  boldOutlines: boolean;
  extConfig?: ExternalKeyboardConfig;
}

interface StartupWizardModalProps {
  isOpen: boolean;
  settings: PageLayoutSettings;
  currentTableId: string;
  speechMode: SpeechMode;
  visionTheme: VisionThemeId;
  textScale: TextScaleId;
  largeBrailleBar: boolean;
  boldOutlines?: boolean;
  extConfig?: ExternalKeyboardConfig;
  userName?: string;
  userUsername?: string;
  registeredUser?: RegisteredSBrailleUser | null;
  userToken?: string | null;
  onUserUpdated?: (user: RegisteredSBrailleUser) => void;
  onComplete: (result: StartupWizardResult) => void;
  onClose: () => void;
}

const WIZARD_STEPS = [
  { id: 'table', title: 'Braille Table', subtitle: 'Language & grade', icon: Languages },
  { id: 'display', title: 'Braille Display', subtitle: 'Hardware & cells', icon: Tv },
  { id: 'embosser', title: 'Embosser & Page', subtitle: 'Paper size & margins', icon: Sliders },
  { id: 'numbers', title: 'Page Numbers', subtitle: 'Numbering, header & footer', icon: Hash },
  { id: 'comfort', title: 'Audio, Vision & Review', subtitle: 'Speech, sounds, theme & summary', icon: Eye }
] as const;

const QUICK_POPULAR_TABLES = [
  'ur-pk-g2',
  'ur-pk-g1',
  'en-ueb-g2',
  'en-ueb-g1',
  'ar-g1',
  'ar-g2'
];

const CONNECTION_LABELS: Record<BrailleConnectionType, string> = {
  auto: 'Auto-Detect (Recommended)',
  'talkback-native': 'Android TalkBack Native Braille',
  brailleback: 'BrailleBack / HID Bridge',
  'bluetooth-ble': 'Bluetooth / BLE Direct',
  'usb-hid': 'USB-C / USB HID'
};

const CODE_LABELS: Record<BrailleDisplayCode, string> = {
  contracted: 'Contracted Braille (Grade 2)',
  uncontracted: 'Uncontracted Braille (Grade 1)',
  'computer-8dot': 'Computer Braille (8-Dot)'
};

const CURSOR_LABELS: Record<BrailleCursorType, string> = {
  'dots78-blink': 'Dots 7 & 8 Blinking (Standard)',
  'dot8-underline': 'Dot 8 Underline',
  'dots78-solid': 'Dots 7 & 8 Solid',
  none: 'Hidden (No Cursor)'
};

const PAGE_NUM_LOC_LABELS: Record<PageNumberLocation, string> = {
  'top-right': 'Top Right',
  'top-left': 'Top Left',
  'bottom-right': 'Bottom Right',
  'bottom-left': 'Bottom Left',
  'bottom-center': 'Bottom Center',
  none: 'Hidden'
};

function getSampleTextForTable(tableId: string): string {
  if (tableId.startsWith('ur-')) return 'پاکستان زندہ باد — SBraille';
  if (tableId === 'skr-g1') return 'سلام سرائیکی، ٻہوں چنگا';
  if (tableId === 'bal-g1') return 'سلام بلوچی، وش آتکئے';
  if (tableId === 'ks-g1') return 'آداب کٲشُر';
  if (tableId === 'sd-g1') return 'سلام سنڌي';
  if (tableId === 'ps-g1') return 'سلام پښتو';
  if (tableId === 'ckb-g1') return 'سڵاو کوردی سۆرانی';
  if (tableId === 'ug-g1') return 'ياخشىمۇسىز ئۇيغۇرچە';
  if (tableId.startsWith('ar-')) return 'السلام عليكم ورحمة الله';
  if (tableId.startsWith('fa-')) return 'سلام دنیا';
  if (tableId === 'am-g1') return 'ሰላም ኢትዮጵያ።';
  if (tableId === 'th-g1') return 'สวัสดี ภาษาไทย';
  if (tableId === 'my-g1') return 'မင်္ဂလာပါ မြန်မာ';
  if (tableId === 'km-g1') return 'សួស្តី ភាសាខ្មែរ';
  if (tableId === 'lo-g1') return 'ສະບາຍດີ ພາສາລາວ';
  if (tableId === 'or-g1') return 'ନମସ୍କାର ଓଡ଼ିଆ';
  if (tableId === 'as-g1' || tableId === 'bn-g1') return 'নমস্কাৰ বাংলা';
  if (tableId === 'hy-g1') return 'Բարև Հայաստան';
  if (tableId === 'ka-g1') return 'გამარჯობა საქართველო';
  if (['ru-g1', 'bg-g1', 'be-g1', 'kk-g1', 'mn-g1', 'sr-g1', 'uk-g1'].includes(tableId)) return 'Привет 123';
  if (tableId === 'marburg-math' || tableId === 'nemeth-math' || tableId === 'ueb-math') return '2x + 3 = 15';
  if (tableId.startsWith('hi-') || tableId.startsWith('mr-') || tableId.startsWith('ne-') || tableId === 'sa-g1') return 'नमस्ते भारत';
  return 'Hello SBraille 123';
}

function clonePageSettings(source: PageLayoutSettings): PageLayoutSettings {
  return {
    ...source,
    margins: { ...source.margins },
    header: { ...source.header },
    footer: { ...source.footer },
    pageNumber: { ...source.pageNumber },
    appearance: source.appearance
      ? { ...source.appearance }
      : {
          brailleSize: 'normal',
          showLineRuler: true,
          showBindingGuide: true,
          highContrastDots: false
        },
    brailleDisplay: {
      ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
      ...(source.brailleDisplay || {})
    },
    embosser: {
      ...DEFAULT_EMBOSSER_CONFIG,
      ...(source.embosser || {})
    }
  };
}

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  return Array.from(container.querySelectorAll<HTMLElement>(selectors)).filter((el) => {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
  });
}

export const StartupWizardModal: React.FC<StartupWizardModalProps> = ({
  isOpen,
  settings,
  currentTableId,
  speechMode,
  visionTheme,
  textScale,
  largeBrailleBar,
  boldOutlines = true,
  extConfig,
  userName,
  userUsername,
  registeredUser,
  userToken,
  onUserUpdated,
  onComplete,
  onClose
}) => {
  const [step, setStep] = useState<number>(0);
  const [draftTableId, setDraftTableId] = useState<string>(currentTableId);
  const [tableSearchQuery, setTableSearchQuery] = useState<string>('');
  const [displayBrandFilter, setDisplayBrandFilter] = useState<string>('all');
  const [draftSettings, setDraftSettings] = useState<PageLayoutSettings>(() => clonePageSettings(settings));
  const [draftSpeechMode, setDraftSpeechMode] = useState<SpeechMode>(speechMode);
  const [draftVisionTheme, setDraftVisionTheme] = useState<VisionThemeId>(visionTheme);
  const [draftTextScale, setDraftTextScale] = useState<TextScaleId>(textScale);
  const [draftLargeBrailleBar, setDraftLargeBrailleBar] = useState<boolean>(largeBrailleBar);
  const [draftBoldOutlines, setDraftBoldOutlines] = useState<boolean>(boldOutlines);
  const [draftSoundEnabled, setDraftSoundEnabled] = useState<boolean>(() => audioFeedback.getSettings().enabled);
  const [draftSoundPack, setDraftSoundPack] = useState<TypingSoundPackId>(() => audioFeedback.getSettings().pack);
  const [draftExtConfig, setDraftExtConfig] = useState<ExternalKeyboardConfig>(
    () =>
      extConfig || {
        enabled: false,
        mapping: 'fds-jkl',
        eightDot: false,
        chordWindowMs: 55
      }
  );

  // Track unsaved edits, safe exit confirmation, & final Thank You + 1-Day Pro Trial offer screen
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [showThankYouOffer, setShowThankYouOffer] = useState<boolean>(false);
  const [usedRecommendedPreset, setUsedRecommendedPreset] = useState<boolean>(false);
  const [trialClaiming, setTrialClaiming] = useState<boolean>(false);
  const [trialFeedback, setTrialFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
    whatsappUrl?: string;
  } | null>(null);

  // Dedicated internal ARIA live announcements (works even when app speechMode === 'silent')
  const [politeAnnouncement, setPoliteAnnouncement] = useState<string>('');
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState<string>('');

  // Accessibility focus management refs
  const dialogRef = useRef<HTMLDivElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const thankYouHeadingRef = useRef<HTMLHeadingElement>(null);
  const exitConfirmRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (priority === 'assertive') {
      setAssertiveAnnouncement('');
      window.setTimeout(() => setAssertiveAnnouncement(message), 16);
    } else {
      setPoliteAnnouncement('');
      window.setTimeout(() => setPoliteAnnouncement(message), 16);
    }
    screenReader.announce(message, priority);
  }, []);

  const allTables = useMemo(() => getAllAvailableTables(), []);
  const filteredTables = useMemo(() => {
    const q = tableSearchQuery.trim().toLowerCase();
    if (!q) return allTables;
    return allTables.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.language.toLowerCase().includes(q) ||
        t.grade.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [allTables, tableSearchQuery]);

  const selectedTableMeta = useMemo(() => getTableMetaById(draftTableId), [draftTableId]);

  const tablePreview = useMemo(() => {
    const sample = getSampleTextForTable(draftTableId);
    try {
      const translated = translateText(sample, draftTableId);
      return { sample, unicode: translated.unicode };
    } catch {
      return { sample, unicode: '' };
    }
  }, [draftTableId]);

  const currentDisplayCfg = draftSettings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG;
  const currentDisplayModel = useMemo(
    () => getBrailleDisplayModel(currentDisplayCfg.modelId),
    [currentDisplayCfg.modelId]
  );

  const displayBrands = useMemo(
    () => Array.from(new Set(BRAILLE_DISPLAY_CATALOG.map((m) => m.brand))).sort((a, b) => a.localeCompare(b)),
    []
  );

  const filteredDisplayModels = useMemo(() => {
    if (displayBrandFilter === 'all') return BRAILLE_DISPLAY_CATALOG;
    return BRAILLE_DISPLAY_CATALOG.filter((m) => m.brand === displayBrandFilter);
  }, [displayBrandFilter]);

  const printableLines = Math.max(1, draftSettings.linesPerPage);
  const printableCells = Math.max(1, draftSettings.charsPerLine - Math.max(0, draftSettings.margins.right));

  // Sync fresh values & capture/restore focus when opening/closing
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      previousFocusRef.current = document.activeElement as HTMLElement | null;

      setStep(0);
      setTableSearchQuery('');
      setDisplayBrandFilter('all');
      setDraftTableId(currentTableId);
      setDraftSettings(clonePageSettings(settings));
      setDraftSpeechMode(speechMode);
      setDraftVisionTheme(visionTheme);
      setDraftTextScale(textScale);
      setDraftLargeBrailleBar(largeBrailleBar);
      setDraftBoldOutlines(boldOutlines);
      const currentAudio = audioFeedback.getSettings();
      setDraftSoundEnabled(currentAudio.enabled);
      setDraftSoundPack(currentAudio.pack);
      if (extConfig) {
        setDraftExtConfig({ ...extConfig });
      }
      setHasUnsavedChanges(false);
      setShowExitConfirm(false);
      setShowThankYouOffer(false);
      setUsedRecommendedPreset(false);

      announce(
        'Opened SBraille Startup Setup Wizard. Step 1 of 5: Choose your default Braille Table, or press Use Recommended Settings for instant one-click setup. Use Tab to move through controls, Alt plus Right or Left arrows to change steps, or press Escape to exit.',
        'polite'
      );

      window.setTimeout(() => {
        stepHeadingRef.current?.focus();
      }, 45);
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (target && typeof target.focus === 'function') {
        window.setTimeout(() => target.focus(), 30);
      }
    }
  }, [
    isOpen,
    settings,
    currentTableId,
    speechMode,
    visionTheme,
    textScale,
    largeBrailleBar,
    boldOutlines,
    extConfig,
    announce
  ]);

  // Move focus to the step heading whenever step changes while open
  const focusStepHeading = useCallback(() => {
    window.setTimeout(() => {
      stepHeadingRef.current?.focus();
    }, 30);
  }, []);

  const goToStep = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(WIZARD_STEPS.length - 1, nextIdx));
      setShowExitConfirm(false);
      setStep(clamped);
      const stepMeta = WIZARD_STEPS[clamped];
      announce(
        `Step ${clamped + 1} of ${WIZARD_STEPS.length}: ${stepMeta.title}. ${stepMeta.subtitle}.`,
        'polite'
      );
      focusStepHeading();
    },
    [announce, focusStepHeading]
  );

  const performExitWithoutSaving = useCallback(() => {
    setShowExitConfirm(false);
    announce('Exited Startup Setup Wizard without saving changes.', 'polite');
    onClose();
  }, [announce, onClose]);

  const requestExit = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowExitConfirm(true);
      announce(
        'You have unsaved setup changes. Choose Save and Exit, Discard and Exit, or Continue Setup.',
        'assertive'
      );
      window.setTimeout(() => {
        exitConfirmRef.current?.focus();
      }, 30);
    } else {
      performExitWithoutSaving();
    }
  }, [hasUnsavedChanges, announce, performExitWithoutSaving]);

  const handleFinish = useCallback(() => {
    audioFeedback.updateSettings({
      enabled: draftSoundEnabled,
      pack: draftSoundPack
    });
    if (draftSoundEnabled && draftSoundPack !== 'off') {
      audioFeedback.playDotClick(1);
    }
    try {
      localStorage.setItem('sbraille_startup_wizard_completed', 'true');
    } catch {
      // ignore storage errors
    }
    setShowExitConfirm(false);
    setHasUnsavedChanges(false);
    setUsedRecommendedPreset(false);
    setShowThankYouOffer(true);

    onComplete({
      settings: draftSettings,
      tableId: draftTableId,
      speechMode: draftSpeechMode,
      visionTheme: draftVisionTheme,
      textScale: draftTextScale,
      largeBrailleBar: draftLargeBrailleBar,
      boldOutlines: draftBoldOutlines,
      ...(extConfig ? { extConfig: draftExtConfig } : {})
    });

    announce(
      `Thank you for customising SBraille! Your setup is saved: ${selectedTableMeta.name}, ${currentDisplayModel.name} (${currentDisplayCfg.cells} cells), and ${draftSettings.preset} (${draftSettings.linesPerPage} lines by ${draftSettings.charsPerLine} cells). Did you know? You can activate a one-day Pro trial so that you can try SBraille with its full potential by messaging Shahid Sohail Zafar on WhatsApp.`,
      'assertive'
    );

    window.setTimeout(() => {
      thankYouHeadingRef.current?.focus();
    }, 45);
  }, [
    draftSoundEnabled,
    draftSoundPack,
    draftSettings,
    draftTableId,
    draftSpeechMode,
    draftVisionTheme,
    draftTextScale,
    draftLargeBrailleBar,
    draftBoldOutlines,
    draftExtConfig,
    extConfig,
    onComplete,
    selectedTableMeta.name,
    currentDisplayModel.name,
    currentDisplayCfg.cells,
    announce
  ]);

  const handleUseRecommendedSettings = useCallback(() => {
    const recPreset = PAGE_PRESETS['11.5x12'] || PAGE_PRESETS['A4'];
    const recommendedSettings: PageLayoutSettings = {
      ...clonePageSettings(settings),
      preset: '11.5x12',
      linesPerPage: recPreset ? recPreset.lines : 28,
      charsPerLine: recPreset ? recPreset.chars : 34,
      margins: {
        top: 0,
        bottom: 0,
        left: 6,
        right: 0
      },
      header: {
        text: '',
        location: 'none',
        suppressFirstPage: false
      },
      pageNumber: {
        type: 'none',
        location: 'top-right',
        startNumber: 1,
        prefix: '#'
      },
      brailleDisplay: {
        ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
        modelId: 'braillenote-touch-plus',
        cells: 32,
        connection: 'auto'
      }
    };

    const recTableId = 'ur-pk-g2';
    setDraftTableId(recTableId);
    setDraftSettings(recommendedSettings);
    setDraftSoundEnabled(true);
    setDraftSoundPack('perkins');
    audioFeedback.updateSettings({
      enabled: true,
      pack: 'perkins'
    });
    audioFeedback.playDotClick(1);

    try {
      localStorage.setItem('sbraille_startup_wizard_completed', 'true');
    } catch {
      // ignore storage errors
    }

    setShowExitConfirm(false);
    setHasUnsavedChanges(false);
    setUsedRecommendedPreset(true);
    setShowThankYouOffer(true);

    onComplete({
      settings: recommendedSettings,
      tableId: recTableId,
      speechMode: draftSpeechMode,
      visionTheme: draftVisionTheme,
      textScale: draftTextScale,
      largeBrailleBar: draftLargeBrailleBar,
      boldOutlines: draftBoldOutlines,
      ...(extConfig ? { extConfig: draftExtConfig } : {})
    });

    announce(
      'Recommended SBraille settings applied and saved! Thank you for customising SBraille. Did you know? You can activate a one-day Pro trial so that you can try SBraille with its full potential by messaging Shahid Sohail Zafar on WhatsApp.',
      'assertive'
    );

    window.setTimeout(() => {
      thankYouHeadingRef.current?.focus();
    }, 45);
  }, [
    settings,
    draftSpeechMode,
    draftVisionTheme,
    draftTextScale,
    draftLargeBrailleBar,
    draftBoldOutlines,
    draftExtConfig,
    extConfig,
    onComplete,
    announce
  ]);

  // Keyboard navigation & strict Focus Trap inside the dialog
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showThankYouOffer) {
          onClose();
        } else if (showExitConfirm) {
          setShowExitConfirm(false);
          announce('Returned to Startup Setup Wizard.', 'polite');
          focusStepHeading();
        } else {
          requestExit();
        }
        return;
      }

      if (e.altKey && e.key === 'ArrowRight' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (step < WIZARD_STEPS.length - 1) {
          goToStep(step + 1);
        }
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (step > 0) {
          goToStep(step - 1);
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current?.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !dialogRef.current?.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, step, showExitConfirm, goToStep, requestExit, announce, focusStepHeading]);

  if (!isOpen) return null;

  const markChanged = () => {
    if (!hasUnsavedChanges) setHasUnsavedChanges(true);
  };

  const applyPreset = (presetKey: PagePreset) => {
    const p = PAGE_PRESETS[presetKey];
    if (!p) return;
    markChanged();
    setDraftSettings((prev) => ({
      ...prev,
      preset: presetKey,
      linesPerPage: p.lines,
      charsPerLine: p.chars,
      margins: {
        ...prev.margins,
        left: p.leftMargin,
        ...(typeof p.topMargin === 'number' ? { top: p.topMargin } : {})
      },
      pageNumber: {
        ...prev.pageNumber,
        ...(p.pageNumberLocation ? { location: p.pageNumberLocation } : {})
      }
    }));
    announce(
      `Applied ${p.name}: ${p.lines} lines per page by ${p.chars} cells per line, top margin ${
        p.topMargin ?? draftSettings.margins.top
      }, left binding margin ${p.leftMargin}.`,
      'polite'
    );
  };

  const stepInfo = WIZARD_STEPS[step];
  const progressPercent = Math.round(((step + 1) / WIZARD_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="presentation"
      onClick={requestExit}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sbraille-wizard-title"
        aria-describedby="sbraille-wizard-desc"
        className="w-full max-w-3xl bg-slate-900 border-2 border-amber-400/75 rounded-2xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dedicated Screen Reader Live Regions */}
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {politeAnnouncement}
        </div>
        <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
          {assertiveAnnouncement}
        </div>

        {/* Header */}
        <header className="px-4 sm:px-5 py-3.5 bg-slate-950 border-b border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 id="sbraille-wizard-title" className="text-base sm:text-lg font-extrabold text-white truncate">
                  {showThankYouOffer
                    ? 'Thank You for Customising SBraille!'
                    : 'SBraille Startup Setup Wizard'}
                </h2>
                <p id="sbraille-wizard-desc" className="text-xs sm:text-sm text-slate-300">
                  {showThankYouOffer
                    ? 'Your preferences are saved & active — plus a special 1-Day Full Pro Trial invitation below'
                    : `Step ${step + 1} of ${WIZARD_STEPS.length}: ${stepInfo.title} (${stepInfo.subtitle})`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!showThankYouOffer && (
                <button
                  type="button"
                  onClick={handleUseRecommendedSettings}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px] flex items-center gap-1.5 shadow cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Use Recommended Settings and finish setup in one click"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Use Recommended Settings</span>
                </button>
              )}

              <button
                type="button"
                onClick={showThankYouOffer ? onClose : requestExit}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm min-h-[44px] flex items-center gap-1.5 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                aria-label={showThankYouOffer ? 'Close and enter SBraille Transcriber' : 'Exit Startup Setup Wizard'}
              >
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{showThankYouOffer ? 'Close' : 'Exit Setup'}</span>
              </button>
            </div>
          </div>

          {/* Accessible Progress Bar */}
          <div
            role="progressbar"
            aria-label="Startup setup progress"
            aria-valuemin={1}
            aria-valuemax={WIZARD_STEPS.length}
            aria-valuenow={showThankYouOffer ? WIZARD_STEPS.length : step + 1}
            aria-valuetext={
              showThankYouOffer
                ? 'Setup Completed — Thank You for Customising SBraille'
                : `Step ${step + 1} of ${WIZARD_STEPS.length}: ${stepInfo.title}`
            }
            className="w-full h-2 rounded-full bg-slate-800 overflow-hidden"
          >
            <div
              className={`h-full transition-all duration-200 ${
                showThankYouOffer ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{ width: `${showThankYouOffer ? 100 : progressPercent}%` }}
            />
          </div>
        </header>

        {/* Stepper Navigation (Hidden on Thank You completion view) */}
        {!showThankYouOffer && (
        <nav aria-label="Startup setup steps" className="px-4 py-2.5 bg-slate-950/70 border-b border-slate-800 overflow-x-auto">
          <ol className="flex items-center gap-1.5 min-w-max">
            {WIZARD_STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isCurrent = idx === step;
              const isCompleted = idx < step;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => goToStep(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`Step ${idx + 1} of ${WIZARD_STEPS.length}: ${item.title}${isCompleted ? ' (visited)' : ''}`}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition min-h-[44px] cursor-pointer border focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isCurrent
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : isCompleted
                        ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40 hover:bg-emerald-500/25'
                        : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-mono text-[11px]" aria-hidden="true">
                      {idx + 1}.
                    </span>
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        )}

        {/* Main Step Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* CELEBRATORY THANK YOU & HUMANIZED 1-DAY PRO TRIAL INVITATION SCREEN */}
          {showThankYouOffer ? (
            <section
              aria-labelledby="wizard-thankyou-heading"
              className="space-y-5"
            >
              {/* Saved Configuration Banner */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 border-2 border-emerald-500/70 shadow-lg space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold uppercase tracking-wider">
                      {usedRecommendedPreset
                        ? 'Recommended SBraille Settings Applied & Saved'
                        : 'Custom SBraille Setup Completed & Saved'}
                    </span>
                    <h3
                      id="wizard-thankyou-heading"
                      ref={thankYouHeadingRef}
                      tabIndex={-1}
                      className="text-lg sm:text-xl font-extrabold text-white focus:outline-none"
                    >
                      Thank You for Customising SBraille!
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      Your workspace is now tailored to the way you read, type, and emboss. Active Braille table:{' '}
                      <strong className="text-amber-300">{selectedTableMeta.name}</strong> · Braille display:{' '}
                      <strong className="text-emerald-300">
                        {currentDisplayModel.name} ({currentDisplayCfg.cells} cells)
                      </strong>{' '}
                      · Embosser page layout:{' '}
                      <strong className="text-sky-300">
                        {draftSettings.linesPerPage} lines × {draftSettings.charsPerLine} cells
                      </strong>
                      .
                    </p>
                  </div>
                </div>
              </div>

              {/* Humanized 1-Day Full Pro Trial Offer Card */}
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-950/55 via-indigo-950/45 to-slate-950 border-2 border-amber-400/80 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                    <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Special Welcome Offer — Complimentary 1-Day Pro Trial</span>
                  </span>
                  <span className="text-xs font-bold text-amber-300" dir="rtl" lang="ur">
                    کیا آپ جانتے ہیں؟ ایک دن کا مکمل پرو ٹرائل بالکل مفت حاصل کریں!
                  </span>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    Did you know? You can activate a one-day Pro trial so that you can try SBraille with its full potential!
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    We want you to experience everything SBraille v1.0 can do — from embossing complete multi-volume Braille books together across 260 hardware embossers, to creating your own custom contraction rules across 330+ languages and 372 Braille tables, reading on 40 to 160-cell Braille displays, and exporting Sighted Proofread PDFs and PEF XML press files.
                  </p>
                  <p className="text-xs sm:text-sm text-emerald-200 font-semibold leading-relaxed">
                    Click the button below to <strong>automatically activate your one-time 1-Day Full Pro Trial</strong> and send a quick hello on WhatsApp (+92 300 5155202). After 24 hours, your account will smoothly return to your free lifetime Personal Edition automatically!
                  </p>
                  <p className="text-xs sm:text-sm text-amber-200/95 leading-relaxed" dir="rtl" lang="ur">
                    کیا آپ جانتے ہیں؟ نیچے دیے گئے بٹن پر کلک کرتے ہی آپ کا ایک بار کا مفت ’’ایک روزہ پرو ٹرائل‘‘ (One-Day Pro Trial) فوراً خودکار طور پر ۲۴ گھنٹے کے لیے فعال ہو جائے گا اور آپ واٹس ایپ (+92 300 5155202) پر پیغام بھیج سکیں گے۔
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="font-extrabold text-amber-300 block">What You Unlock for 24 Hours:</span>
                    <span className="text-slate-300 mt-0.5 block">
                      Full multi-page book export &amp; embossing together, Custom Braille Table Editor, Sighted Proofread PDF &amp; 40–160 cell displays.
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="font-extrabold text-emerald-300 block">Zero Risk — Automatic Return:</span>
                    <span className="text-slate-300 mt-0.5 block">
                      When your 1-day trial ends, your account smoothly returns to your free lifetime Personal Edition (including unlimited pages for 6-key manual typing!).
                    </span>
                  </div>
                </div>

                {trialFeedback && (
                  <div
                    role={trialFeedback.tone === 'error' ? 'alert' : 'status'}
                    className={`p-3.5 rounded-xl border text-xs sm:text-sm font-semibold space-y-2 ${
                      trialFeedback.tone === 'success'
                        ? 'bg-emerald-950/75 border-emerald-400/70 text-emerald-100'
                        : 'bg-rose-950/70 border-rose-500/70 text-rose-100'
                    }`}
                  >
                    <div>{trialFeedback.text}</div>
                    {trialFeedback.whatsappUrl && (
                      <a
                        href={trialFeedback.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Open WhatsApp Message to Shahid (+92 300 5155202)</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}

                {(() => {
                  const trialStatus = getOneDayTrialStatus(registeredUser);
                  const activeExpiryIso = registeredUser?.accessExpiresAt || registeredUser?.oneDayTrialExpiresAt;
                  const canAutoClaim = Boolean(userToken) && trialStatus === 'eligible';
                  const fallbackWaUrl = buildOneDayTrialWhatsappUrl(
                    {
                      fullName: registeredUser?.fullName || userName,
                      username: registeredUser?.username || userUsername,
                      email: registeredUser?.email,
                      expiresAt: activeExpiryIso,
                    },
                    trialStatus === 'active'
                  );

                  const handleClaimWizardTrial = async () => {
                    if (!userToken) return;
                    setTrialClaiming(true);
                    setTrialFeedback(null);
                    try {
                      const res = await claimOneDayWhatsappTrial(userToken);
                      if (res.user) {
                        onUserUpdated?.(res.user);
                      }
                      if (res.ok) {
                        const msg =
                          res.message ||
                          'Your one-time 1-Day Full Pro Trial is now active for 24 hours!';
                        setTrialFeedback({
                          tone: 'success',
                          text: `${msg} You can now tap below to open your pre-filled WhatsApp message to Shahid.`,
                          whatsappUrl: res.whatsappUrl || fallbackWaUrl,
                        });
                        announce(msg, 'assertive');
                      } else {
                        const err =
                          res.error ||
                          'Could not activate your 1-day Pro trial right now. Please try again.';
                        setTrialFeedback({ tone: 'error', text: err });
                        announce(err, 'assertive');
                      }
                    } finally {
                      setTrialClaiming(false);
                    }
                  };

                  return (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                      {canAutoClaim ? (
                        <button
                          type="button"
                          disabled={trialClaiming}
                          onClick={() => void handleClaimWizardTrial()}
                          className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition min-h-[48px] cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {trialClaiming
                              ? 'Activating Your 1-Day Pro Trial...'
                              : 'Activate Free 1-Day Pro Trial via WhatsApp (One-Time)'}
                          </span>
                        </button>
                      ) : trialStatus === 'active' ? (
                        <a
                          href={fallbackWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition min-h-[48px]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            1-Day Pro Trial Active
                            {activeExpiryIso
                              ? ` (Until ${new Date(activeExpiryIso).toLocaleString()})`
                              : ''}{' '}
                            — Say Hello on WhatsApp
                          </span>
                          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                      ) : trialStatus === 'used' ? (
                        <div className="flex-1 py-3 px-4 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[48px]">
                          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                          <span>Your one-time 1-Day Full Pro Trial has already been used.</span>
                        </div>
                      ) : (
                        <a
                          href={fallbackWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition min-h-[48px]"
                        >
                          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Message Shahid on WhatsApp (+92 300 5155202)</span>
                          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setShowThankYouOffer(false);
                          goToStep(0);
                        }}
                        className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm min-h-[48px] cursor-pointer"
                      >
                        Adjust Settings Again
                      </button>
                    </div>
                  );
                })()}
              </div>
            </section>
          ) : (
            <>
          {/* STEP 1: BRAILLE TABLE */}
          {step === 0 && (
            <section aria-labelledby="wizard-step-heading" className="space-y-4">
              <div>
                <h3
                  id="wizard-step-heading"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-base sm:text-lg font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                >
                  Step 1 of 5: Choose Your Default Braille Table
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Pick the primary Braille translation table for reading, typing, and embossing. All {allTables.length} built-in and custom tables are sorted alphabetically A–Z.
                </p>
              </div>

              {/* Accessible Inline Search + Native A-Z Dropdown */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="wizard-table-search" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Filter Braille Tables by Language, Name, or Grade
                  </label>
                  <div className="relative flex items-center gap-2">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" aria-hidden="true" />
                    <input
                      id="wizard-table-search"
                      type="search"
                      value={tableSearchQuery}
                      onChange={(e) => setTableSearchQuery(e.target.value)}
                      placeholder="Type e.g. Urdu, English, Arabic, Hindi, French, Grade 2..."
                      aria-describedby="wizard-table-count"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 min-h-[44px] focus:outline-none focus:border-amber-400"
                    />
                    {tableSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setTableSearchQuery('');
                          announce('Cleared Braille table search filter.', 'polite');
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 min-h-[44px] shrink-0 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <p id="wizard-table-count" className="text-xs text-slate-400">
                    Showing {filteredTables.length} of {allTables.length} tables (A–Z)
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-table-select" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Select Active Braille Table (Alphabetical A–Z)
                  </label>
                  <select
                    id="wizard-table-select"
                    value={filteredTables.some((t) => t.id === draftTableId) ? draftTableId : ''}
                    onChange={(e) => {
                      const id = e.target.value;
                      if (!id) return;
                      markChanged();
                      setDraftTableId(id);
                      const meta = getTableMetaById(id);
                      announce(`Selected Braille table ${meta.name}, ${meta.language}, ${meta.grade}.`, 'polite');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px] focus:outline-none focus:border-amber-400"
                  >
                    {!filteredTables.some((t) => t.id === draftTableId) && (
                      <option value="">
                        Current: {selectedTableMeta.name} (outside current search filter)
                      </option>
                    )}
                    {filteredTables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.language} ({t.grade})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Live Selected Table Summary & Braille Dots Preview */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <div className="text-xs sm:text-sm text-sky-300">
                    Selected: <strong className="text-white">{selectedTableMeta.name}</strong> · {selectedTableMeta.language} · {selectedTableMeta.grade}
                  </div>
                  <p className="text-xs text-slate-300">{selectedTableMeta.description}</p>
                  {tablePreview.unicode && (
                    <div className="pt-1.5 border-t border-slate-800 text-xs text-slate-300 space-y-1">
                      <div>
                        Sample print: <span className="text-slate-100 font-medium">{tablePreview.sample}</span>
                      </div>
                      <div
                        className="text-lg tracking-wider text-amber-300 font-mono break-all"
                        aria-label={`Braille preview dots for ${tablePreview.sample}`}
                      >
                        {tablePreview.unicode}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Picks Fieldset */}
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Quick Picks (Most Common Multilingual &amp; Standard Tables)
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {QUICK_POPULAR_TABLES.map((id) => {
                    const meta = getTableMetaById(id);
                    const active = draftTableId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          markChanged();
                          setDraftTableId(id);
                          announce(`Selected ${meta.name}, ${meta.language}, ${meta.grade}.`, 'polite');
                        }}
                        aria-pressed={active}
                        className={`text-left p-3 rounded-xl border transition min-h-[56px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-sky-500/20 border-sky-400 text-white'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold">{meta.name}</span>
                          {active && <Check className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                          {meta.language} · {meta.grade}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </section>
          )}

          {/* STEP 2: REFRESHABLE BRAILLE DISPLAY */}
          {step === 1 && (
            <section aria-labelledby="wizard-step-heading" className="space-y-4">
              <div>
                <h3
                  id="wizard-step-heading"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-base sm:text-lg font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                >
                  Step 2 of 5: Refreshable Braille Display Settings
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Select your refreshable Braille display hardware, cell length, connection method, cursor style, and line-wrapping behaviour.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-brand" className="block text-xs font-bold text-slate-300">
                    Filter by Brand (Optional)
                  </label>
                  <select
                    id="wizard-display-brand"
                    value={displayBrandFilter}
                    onChange={(e) => {
                      const nextBrand = e.target.value;
                      setDisplayBrandFilter(nextBrand);
                      const count =
                        nextBrand === 'all'
                          ? BRAILLE_DISPLAY_CATALOG.length
                          : BRAILLE_DISPLAY_CATALOG.filter((m) => m.brand === nextBrand).length;
                      announce(
                        nextBrand === 'all'
                          ? `Showing all ${count} Braille display models.`
                          : `Filtered to ${nextBrand}: ${count} models available.`,
                        'polite'
                      );
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    <option value="all">All Brands ({BRAILLE_DISPLAY_CATALOG.length} models)</option>
                    {displayBrands.map((brand) => (
                      <option key={brand} value={brand}>
                        {brand}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-model" className="block text-xs font-bold text-slate-300">
                    Braille Display Model
                  </label>
                  <select
                    id="wizard-display-model"
                    value={filteredDisplayModels.some((m) => m.id === currentDisplayCfg.modelId) ? currentDisplayCfg.modelId : ''}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      const nextModel = getBrailleDisplayModel(e.target.value);
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          modelId: nextModel.id,
                          cells: nextModel.defaultCells,
                          routingKeysEnabled: nextModel.routingKeys
                        }
                      }));
                      announce(
                        `Selected ${nextModel.brand} ${nextModel.name}, ${nextModel.defaultCells} cells. ${nextModel.androidCompatibility}.`,
                        'polite'
                      );
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    {!filteredDisplayModels.some((m) => m.id === currentDisplayCfg.modelId) && (
                      <option value="">
                        Current: {currentDisplayModel.brand} — {currentDisplayModel.name}
                      </option>
                    )}
                    {filteredDisplayModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.brand} — {m.name} ({m.defaultCells} cells)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-cells" className="block text-xs font-bold text-slate-300">
                    Active Cell Count
                  </label>
                  <select
                    id="wizard-display-cells"
                    value={currentDisplayCfg.cells}
                    onChange={(e) => {
                      const cells = Number(e.target.value);
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          cells
                        }
                      }));
                      announce(`Active Braille display length set to ${cells} cells.`, 'polite');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    {Array.from(new Set([...currentDisplayModel.availableCellVariants, 14, 18, 20, 32, 40, 64, 80]))
                      .sort((a, b) => a - b)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c} Braille Cells
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-connection" className="block text-xs font-bold text-slate-300">
                    Connection Mode
                  </label>
                  <select
                    id="wizard-display-connection"
                    value={currentDisplayCfg.connection}
                    onChange={(e) => {
                      const connection = e.target.value as BrailleConnectionType;
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          connection
                        }
                      }));
                      announce(`Connection mode set to ${CONNECTION_LABELS[connection]}.`, 'polite');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    {(Object.keys(CONNECTION_LABELS) as BrailleConnectionType[]).map((key) => (
                      <option key={key} value={key}>
                        {CONNECTION_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-code" className="block text-xs font-bold text-slate-300">
                    Display Braille Code
                  </label>
                  <select
                    id="wizard-display-code"
                    value={currentDisplayCfg.code}
                    onChange={(e) => {
                      const code = e.target.value as BrailleDisplayCode;
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          code
                        }
                      }));
                      announce(`Display Braille code set to ${CODE_LABELS[code]}.`, 'polite');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    {(Object.keys(CODE_LABELS) as BrailleDisplayCode[]).map((key) => (
                      <option key={key} value={key}>
                        {CODE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-display-cursor" className="block text-xs font-bold text-slate-300">
                    Braille Cursor Style
                  </label>
                  <select
                    id="wizard-display-cursor"
                    value={currentDisplayCfg.cursorType}
                    onChange={(e) => {
                      const cursorType = e.target.value as BrailleCursorType;
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          cursorType
                        }
                      }));
                      announce(`Cursor style set to ${CURSOR_LABELS[cursorType]}.`, 'polite');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white min-h-[44px]"
                  >
                    {(Object.keys(CURSOR_LABELS) as BrailleCursorType[]).map((key) => (
                      <option key={key} value={key}>
                        {CURSOR_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Hardware Summary */}
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="font-bold text-sky-300">
                    {currentDisplayModel.brand} — {currentDisplayModel.name} ({currentDisplayModel.variantLabel})
                  </div>
                  <p>{currentDisplayModel.description}</p>
                  <p className="text-slate-400">
                    Interfaces: {currentDisplayModel.connections.join(', ')} · Compatibility: {currentDisplayModel.androidCompatibility}
                  </p>
                </div>
              </div>

              {/* Line Wrapping Source Fieldset */}
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Line Wrapping Source
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          displaySource: 'display-model'
                        }
                      }));
                      announce(`Switched to Fit to Display Cell Width (${currentDisplayCfg.cells} cells).`, 'polite');
                    }}
                    aria-pressed={currentDisplayCfg.displaySource === 'display-model'}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition min-h-[64px] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      currentDisplayCfg.displaySource === 'display-model'
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-sm font-bold">Fit to Display Cell Width (Recommended)</div>
                    <p className="text-xs text-slate-400 mt-1">
                      Wraps text cleanly to {currentDisplayCfg.cells} cells for smooth pan-free reading.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          displaySource: 'embosser-layout'
                        }
                      }));
                      announce('Switched to Mirror Embosser Page Layout on Braille display.', 'polite');
                    }}
                    aria-pressed={currentDisplayCfg.displaySource === 'embosser-layout'}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition min-h-[64px] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      currentDisplayCfg.displaySource === 'embosser-layout'
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-sm font-bold">Mirror Embosser Page Layout</div>
                    <p className="text-xs text-slate-400 mt-1">
                      Shows exact embossed lines, margins, and page numbers line-by-line.
                    </p>
                  </button>
                </div>
              </fieldset>

              {/* Additional Display Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer min-h-[48px]">
                  <input
                    type="checkbox"
                    checked={currentDisplayCfg.wordWrap}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          wordWrap: e.target.checked
                        }
                      }));
                      announce(`Word wrap ${e.target.checked ? 'enabled' : 'disabled'}.`, 'polite');
                    }}
                    className="w-4 h-4 accent-sky-400 shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-semibold">Word Wrap</span>
                </label>

                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer min-h-[48px]">
                  <input
                    type="checkbox"
                    checked={currentDisplayCfg.routingKeysEnabled}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          routingKeysEnabled: e.target.checked
                        }
                      }));
                      announce(`Cursor routing keys ${e.target.checked ? 'enabled' : 'disabled'}.`, 'polite');
                    }}
                    className="w-4 h-4 accent-sky-400 shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-semibold">Cursor Routing Keys</span>
                </label>

                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer min-h-[48px]">
                  <input
                    type="checkbox"
                    checked={currentDisplayCfg.showNavCells}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        brailleDisplay: {
                          ...(prev.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG),
                          showNavCells: e.target.checked
                        }
                      }));
                      announce(`Previous and Next line controls ${e.target.checked ? 'shown' : 'hidden'}.`, 'polite');
                    }}
                    className="w-4 h-4 accent-sky-400 shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-semibold">Prev / Next Line Buttons</span>
                </label>
              </div>
            </section>
          )}

          {/* STEP 3: EMBOSSER PAPER SIZE & PAGE LAYOUT */}
          {step === 2 && (
            <section aria-labelledby="wizard-step-heading" className="space-y-4">
              <div>
                <h3
                  id="wizard-step-heading"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-base sm:text-lg font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                >
                  Step 3 of 5: Embosser Paper Size &amp; Page Layout
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Select your Braille embosser model, direct connection method, sheet size, margins, and paragraph indent style. Default is 11.5 × 12 in (28 lines × 34 cells, Top 1, Left 7).
                </p>
              </div>

              {/* Direct Braille Embosser Hardware Picker */}
              {(() => {
                const embCfg = { ...DEFAULT_EMBOSSER_CONFIG, ...(draftSettings.embosser || {}) };
                const embModel = getEmbosserModel(embCfg.modelId);
                return (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        Direct Braille Embosser Hardware
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        Max {embModel.maxLines}×{embModel.maxCells} · {embModel.speedCps} CPS
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="wizard-embosser-model" className="block text-xs font-bold text-slate-300 mb-1">
                          Embosser Model
                        </label>
                        <select
                          id="wizard-embosser-model"
                          value={embCfg.modelId}
                          onChange={(e) => {
                            markChanged();
                            const nextM = getEmbosserModel(e.target.value);
                            setDraftSettings((prev) => ({
                              ...prev,
                              embosser: {
                                ...DEFAULT_EMBOSSER_CONFIG,
                                ...(prev.embosser || {}),
                                modelId: e.target.value,
                                interpoint: nextM.supportsInterpoint ? embCfg.interpoint : false
                              }
                            }));
                            announce(`Selected embosser ${nextM.name}.`, 'polite');
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                        >
                          {EMBOSSER_BRANDS.map((brand) => {
                            const items = EMBOSSER_CATALOG.filter((m) => m.brand === brand);
                            if (items.length === 0) return null;
                            return (
                              <optgroup key={brand} label={brand}>
                                {items.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({m.supportsInterpoint ? 'Interpoint' : 'Single-Sided'})
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="wizard-embosser-conn" className="block text-xs font-bold text-slate-300 mb-1">
                          Connection Method
                        </label>
                        <select
                          id="wizard-embosser-conn"
                          value={embCfg.connectionMode}
                          onChange={(e) => {
                            markChanged();
                            setDraftSettings((prev) => ({
                              ...prev,
                              embosser: {
                                ...DEFAULT_EMBOSSER_CONFIG,
                                ...(prev.embosser || {}),
                                connectionMode: e.target.value as EmbosserConnectionMode
                              }
                            }));
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                        >
                          <option value="usb">Direct USB (WebUSB)</option>
                          <option value="serial">Serial / COM Port (WebSerial)</option>
                          <option value="system-print">OS Embosser Print Queue</option>
                          <option value="network">LAN Port 9100 / Raw .PRN Spool</option>
                        </select>
                      </div>
                    </div>

                    {embModel.supportsInterpoint && (
                      <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={embCfg.interpoint}
                          onChange={(e) => {
                            markChanged();
                            setDraftSettings((prev) => ({
                              ...prev,
                              embosser: {
                                ...DEFAULT_EMBOSSER_CONFIG,
                                ...(prev.embosser || {}),
                                interpoint: e.target.checked
                              }
                            }));
                            announce(`Interpoint double-sided embossing ${e.target.checked ? 'enabled' : 'disabled'}.`, 'polite');
                          }}
                          className="w-4 h-4 accent-emerald-400 shrink-0"
                        />
                        <span className="font-semibold">Enable Interpoint (Double-Sided) Embossing with Mirrored Margins</span>
                      </label>
                    )}
                  </div>
                );
              })()}

              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Embosser Paper Presets
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(PAGE_PRESETS) as PagePreset[]).map((presetKey) => {
                    const p = PAGE_PRESETS[presetKey];
                    const active = draftSettings.preset === presetKey;
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => applyPreset(presetKey)}
                        aria-pressed={active}
                        className={`p-3 rounded-xl border text-left transition min-h-[58px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-amber-400/20 border-amber-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold">{presetKey}</span>
                          {active && <Check className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {p.lines} lines · {p.chars} cells
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div>
                  <label htmlFor="wizard-lines" className="block text-xs font-bold text-slate-300 mb-1">
                    Lines / Page (10–45)
                  </label>
                  <input
                    id="wizard-lines"
                    type="number"
                    min={10}
                    max={45}
                    value={draftSettings.linesPerPage}
                    onChange={(e) => {
                      markChanged();
                      const val = Math.max(10, Math.min(45, Number(e.target.value) || 28));
                      setDraftSettings((prev) => ({ ...prev, preset: 'Custom', linesPerPage: val }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-chars" className="block text-xs font-bold text-slate-300 mb-1">
                    Cells / Line (15–55)
                  </label>
                  <input
                    id="wizard-chars"
                    type="number"
                    min={15}
                    max={55}
                    value={draftSettings.charsPerLine}
                    onChange={(e) => {
                      markChanged();
                      const val = Math.max(15, Math.min(55, Number(e.target.value) || 34));
                      setDraftSettings((prev) => ({ ...prev, preset: 'Custom', charsPerLine: val }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="wizard-indent" className="block text-xs font-bold text-slate-300 mb-1">
                    Paragraph Style
                  </label>
                  <select
                    id="wizard-indent"
                    value={draftSettings.paragraphIndent}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        paragraphIndent: e.target.value as ParagraphIndentStyle
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  >
                    <option value="bana-2cell">BANA 2-Cell Indent</option>
                    <option value="indent-3cell">3-Cell Indent</option>
                    <option value="block">Block (No Indent)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wizard-margin-top" className="block text-xs font-bold text-slate-300 mb-1">
                    Top Margin (lines)
                  </label>
                  <input
                    id="wizard-margin-top"
                    type="number"
                    min={0}
                    max={5}
                    value={draftSettings.margins.top}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        margins: { ...prev.margins, top: Math.max(0, Math.min(5, Number(e.target.value) || 0)) }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-margin-bottom" className="block text-xs font-bold text-slate-300 mb-1">
                    Bottom Margin (lines)
                  </label>
                  <input
                    id="wizard-margin-bottom"
                    type="number"
                    min={0}
                    max={5}
                    value={draftSettings.margins.bottom}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        margins: { ...prev.margins, bottom: Math.max(0, Math.min(5, Number(e.target.value) || 0)) }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-margin-left" className="block text-xs font-bold text-slate-300 mb-1">
                    Left Binding Margin (cells)
                  </label>
                  <input
                    id="wizard-margin-left"
                    type="number"
                    min={0}
                    max={10}
                    value={draftSettings.margins.left}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        margins: { ...prev.margins, left: Math.max(0, Math.min(10, Number(e.target.value) || 0)) }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-margin-right" className="block text-xs font-bold text-slate-300 mb-1">
                    Right Margin (cells)
                  </label>
                  <input
                    id="wizard-margin-right"
                    type="number"
                    min={0}
                    max={8}
                    value={draftSettings.margins.right}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        margins: { ...prev.margins, right: Math.max(0, Math.min(8, Number(e.target.value) || 0)) }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div
                  role="status"
                  className="col-span-2 sm:col-span-2 p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col justify-center text-xs sm:text-sm text-slate-200"
                >
                  <div>
                    Net Printable Area:{' '}
                    <strong className="text-amber-300">
                      {printableLines} lines × {printableCells} cells
                    </strong>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Sheet: {draftSettings.preset} ({draftSettings.linesPerPage} × {draftSettings.charsPerLine}) · Margins T:{draftSettings.margins.top} B:{draftSettings.margins.bottom} L:{draftSettings.margins.left} R:{draftSettings.margins.right}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STEP 4: PAGE NUMBERS, RUNNING HEADER & FOOTER */}
          {step === 3 && (
            <section aria-labelledby="wizard-step-heading" className="space-y-4">
              <div>
                <h3
                  id="wizard-step-heading"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-base sm:text-lg font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                >
                  Step 4 of 5: Page Numbers, Running Header &amp; Footer
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Configure Braille page numbering style, corner placement, starting page, optional prefix, and book running header or footer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div>
                  <label htmlFor="wizard-num-type" className="block text-xs font-bold text-slate-300 mb-1">
                    Number Format
                  </label>
                  <select
                    id="wizard-num-type"
                    value={draftSettings.pageNumber.type}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        pageNumber: { ...prev.pageNumber, type: e.target.value as PageNumberType }
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  >
                    <option value="braille-arabic">Braille Arabic (#a, #b, #c)</option>
                    <option value="braille-roman">Braille Roman (i, ii, iii)</option>
                    <option value="print-reference">Print Reference (a#a)</option>
                    <option value="none">No Page Numbers (Off by Default)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wizard-num-loc" className="block text-xs font-bold text-slate-300 mb-1">
                    Page Number Position
                  </label>
                  <select
                    id="wizard-num-loc"
                    value={draftSettings.pageNumber.location}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        pageNumber: { ...prev.pageNumber, location: e.target.value as PageNumberLocation }
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  >
                    <option value="top-right">Top Right (Default)</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="none">Hidden</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wizard-num-start" className="block text-xs font-bold text-slate-300 mb-1">
                    Starting Page Number
                  </label>
                  <input
                    id="wizard-num-start"
                    type="number"
                    min={1}
                    max={9999}
                    value={draftSettings.pageNumber.startNumber}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        pageNumber: {
                          ...prev.pageNumber,
                          startNumber: Math.max(1, Number(e.target.value) || 1)
                        }
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-num-prefix" className="block text-xs font-bold text-slate-300 mb-1">
                    Page Number Prefix (Optional)
                  </label>
                  <input
                    id="wizard-num-prefix"
                    type="text"
                    maxLength={6}
                    value={draftSettings.pageNumber.prefix}
                    placeholder="e.g. p or t (leave blank for standard)"
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        pageNumber: { ...prev.pageNumber, prefix: e.target.value }
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                  />
                </div>
              </div>

              {/* Running Header & Footer */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wizard-header-text" className="block text-xs font-bold text-slate-300 mb-1">
                      Running Header Text (Optional)
                    </label>
                    <input
                      id="wizard-header-text"
                      type="text"
                      value={draftSettings.header.text}
                      placeholder="e.g. Book Title or Chapter"
                      onChange={(e) => {
                        const nextText = e.target.value;
                        const autoEnable = nextText.trim().length > 0 && draftSettings.header.location === 'none';
                        markChanged();
                        setDraftSettings((prev) => ({
                          ...prev,
                          header: {
                            ...prev.header,
                            text: nextText,
                            location: prev.header.location === 'none' && nextText.trim().length > 0 ? 'top-center' : prev.header.location
                          }
                        }));
                        if (autoEnable) {
                          announce('Header alignment automatically set to Top Center.', 'polite');
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-header-loc" className="block text-xs font-bold text-slate-300 mb-1">
                      Header Alignment
                    </label>
                    <select
                      id="wizard-header-loc"
                      value={draftSettings.header.location}
                      onChange={(e) => {
                        markChanged();
                        setDraftSettings((prev) => ({
                          ...prev,
                          header: { ...prev.header, location: e.target.value as HeaderLocation }
                        }));
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                    >
                      <option value="none">None</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={draftSettings.header.suppressFirstPage}
                    onChange={(e) => {
                      markChanged();
                      setDraftSettings((prev) => ({
                        ...prev,
                        header: { ...prev.header, suppressFirstPage: e.target.checked }
                      }));
                    }}
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                  <span className="text-sm font-semibold text-slate-200">
                    Suppress Running Header on Page 1 (BANA standard)
                  </span>
                </label>

                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="wizard-footer-text" className="block text-xs font-bold text-slate-300 mb-1">
                        Running Footer Text (Optional)
                      </label>
                      <input
                        id="wizard-footer-text"
                        type="text"
                        value={draftSettings.footer.text}
                        placeholder="e.g. Volume 1"
                        onChange={(e) => {
                          const nextText = e.target.value;
                          const autoEnable = nextText.trim().length > 0 && draftSettings.footer.location === 'none';
                          markChanged();
                          setDraftSettings((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              text: nextText,
                              location: prev.footer.location === 'none' && nextText.trim().length > 0 ? 'bottom-center' : prev.footer.location
                            }
                          }));
                          if (autoEnable) {
                            announce('Footer alignment automatically set to Bottom Center.', 'polite');
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="wizard-footer-loc" className="block text-xs font-bold text-slate-300 mb-1">
                        Footer Alignment
                      </label>
                      <select
                        id="wizard-footer-loc"
                        value={draftSettings.footer.location}
                        onChange={(e) => {
                          markChanged();
                          setDraftSettings((prev) => ({
                            ...prev,
                            footer: { ...prev.footer, location: e.target.value as FooterLocation }
                          }));
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                      >
                        <option value="none">None</option>
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={Boolean(draftSettings.footer.suppressFirstPage)}
                      onChange={(e) => {
                        markChanged();
                        setDraftSettings((prev) => ({
                          ...prev,
                          footer: { ...prev.footer, suppressFirstPage: e.target.checked }
                        }));
                      }}
                      className="w-4 h-4 accent-sky-400 shrink-0"
                    />
                    <span className="text-sm font-semibold text-slate-200">
                      Suppress Running Footer on Page 1
                    </span>
                  </label>
                </div>
              </div>
            </section>
          )}

          {/* STEP 5: AUDIO, SPEECH, VISION & COMPLETE REVIEW */}
          {step === 4 && (
            <section aria-labelledby="wizard-step-heading" className="space-y-4">
              <div>
                <h3
                  id="wizard-step-heading"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-base sm:text-lg font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                >
                  Step 5 of 5: Audio, Speech, Low-Vision &amp; Final Review
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Configure speech mode, tactile Perkins typing sounds, low-vision comfort, and review your complete setup before saving.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Audio, Speech & Perkins */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Volume2 className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>Speech &amp; Typing Audio</span>
                  </div>

                  <div>
                    <label htmlFor="wizard-speech-mode" className="block text-xs font-bold text-slate-300 mb-1">
                      Speech Mode
                    </label>
                    <select
                      id="wizard-speech-mode"
                      value={draftSpeechMode}
                      onChange={(e) => {
                        markChanged();
                        setDraftSpeechMode(e.target.value as SpeechMode);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                    >
                      <option value="silent">App Speech Off (Recommended for TalkBack / NVDA / JAWS / VoiceOver)</option>
                      <option value="screen-reader">Enhanced Screen-Reader ARIA Live Announcements</option>
                      <option value="self-voicing">Built-In Self-Voicing Speech (No OS Screen Reader)</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={draftSoundEnabled}
                      onChange={(e) => {
                        markChanged();
                        setDraftSoundEnabled(e.target.checked);
                        announce(`Perkins typing sounds ${e.target.checked ? 'enabled' : 'disabled'}.`, 'polite');
                      }}
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                    <span className="text-sm font-semibold">Enable Tactile Perkins Typing Sounds</span>
                  </label>

                  {draftSoundEnabled && (
                    <div className="space-y-2">
                      <label htmlFor="wizard-sound-pack" className="block text-xs font-bold text-slate-300">
                        Typing Sound Profile
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id="wizard-sound-pack"
                          value={draftSoundPack}
                          onChange={(e) => {
                            markChanged();
                            setDraftSoundPack(e.target.value as TypingSoundPackId);
                          }}
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                        >
                          {TYPING_SOUND_PACKS.map((pack) => (
                            <option key={pack.id} value={pack.id}>
                              {pack.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (draftSoundPack !== 'off') {
                              audioFeedback.playTypingKey(draftSoundPack);
                            }
                            announce(`Playing ${draftSoundPack} sound preview.`, 'polite');
                          }}
                          disabled={draftSoundPack === 'off'}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-bold text-sky-300 min-h-[44px] flex items-center gap-1.5 shrink-0 cursor-pointer"
                          aria-label="Test selected typing sound"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Test</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {extConfig && (
                    <div className="pt-2.5 border-t border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                        <Keyboard className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        <span>Hardware Perkins Keyboard</span>
                      </div>
                      <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={draftExtConfig.enabled}
                          onChange={(e) => {
                            markChanged();
                            setDraftExtConfig((prev) => ({ ...prev, enabled: e.target.checked }));
                            announce(`Hardware Perkins 6-key input ${e.target.checked ? 'enabled' : 'disabled'}.`, 'polite');
                          }}
                          className="w-4 h-4 accent-amber-400 shrink-0"
                        />
                        <span className="text-sm font-semibold">Enable External QWERTY 6-Key Perkins Mode</span>
                      </label>
                      {draftExtConfig.enabled && (
                        <div>
                          <label htmlFor="wizard-perkins-map" className="block text-xs font-bold text-slate-300 mb-1">
                            Perkins Home-Row Key Mapping
                          </label>
                          <select
                            id="wizard-perkins-map"
                            value={draftExtConfig.mapping}
                            onChange={(e) => {
                              markChanged();
                              setDraftExtConfig((prev) => ({
                                ...prev,
                                mapping: e.target.value as ExternalKeyMapping
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                          >
                            <option value="fds-jkl">F D S — J K L (Standard Perkins)</option>
                            <option value="sdf-jkl">S D F — J K L (Left-to-Right)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Low-Vision & Display Comfort */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Eye className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Low-Vision &amp; Visual Comfort</span>
                  </div>

                  <div>
                    <label htmlFor="wizard-vision-theme" className="block text-xs font-bold text-slate-300 mb-1">
                      Color Contrast Theme
                    </label>
                    <select
                      id="wizard-vision-theme"
                      value={draftVisionTheme}
                      onChange={(e) => {
                        markChanged();
                        setDraftVisionTheme(e.target.value as VisionThemeId);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                    >
                      {VISION_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="wizard-text-scale" className="block text-xs font-bold text-slate-300 mb-1">
                      Interface Text Size
                    </label>
                    <select
                      id="wizard-text-scale"
                      value={draftTextScale}
                      onChange={(e) => {
                        markChanged();
                        setDraftTextScale(e.target.value as TextScaleId);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                    >
                      {TEXT_SCALES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={draftLargeBrailleBar}
                      onChange={(e) => {
                        markChanged();
                        setDraftLargeBrailleBar(e.target.checked);
                      }}
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                    <span className="text-sm font-semibold">Extra-Large Braille Display Dots</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={draftBoldOutlines}
                      onChange={(e) => {
                        markChanged();
                        setDraftBoldOutlines(e.target.checked);
                      }}
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                    <span className="text-sm font-semibold">Bold High-Visibility Outlines &amp; Focus Rings</span>
                  </label>
                </div>
              </div>

              {/* Structured Accessible Review Summary with Jump-to-Edit Links */}
              <div
                aria-label="Review your setup summary"
                className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-4 space-y-3"
              >
                <div className="text-sm font-bold text-emerald-300">
                  Review Your Configuration Before Finishing
                </div>
                <dl className="divide-y divide-emerald-500/20 text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <dt className="text-slate-400 font-semibold">1. Braille Table</dt>
                      <dd className="text-white font-bold">
                        {selectedTableMeta.name} ({selectedTableMeta.language} · {selectedTableMeta.grade})
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToStep(0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 min-h-[40px] flex items-center gap-1 shrink-0 cursor-pointer"
                      aria-label="Edit Step 1: Braille Table"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <div className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <dt className="text-slate-400 font-semibold">2. Braille Display</dt>
                      <dd className="text-white font-bold">
                        {currentDisplayModel.brand} {currentDisplayModel.name} · {currentDisplayCfg.cells} cells ·{' '}
                        {CONNECTION_LABELS[currentDisplayCfg.connection]}
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 min-h-[40px] flex items-center gap-1 shrink-0 cursor-pointer"
                      aria-label="Edit Step 2: Braille Display"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <div className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <dt className="text-slate-400 font-semibold">3. Embosser &amp; Page Layout</dt>
                      <dd className="text-white font-bold">
                        {getEmbosserModel(draftSettings.embosser?.modelId).name}
                        {draftSettings.embosser?.interpoint ? ' (Interpoint)' : ' (Single-Sided)'} · {draftSettings.preset} ({draftSettings.linesPerPage} lines × {draftSettings.charsPerLine} cells · Net {printableLines}×{printableCells} · Top {draftSettings.margins.top}, Bottom {draftSettings.margins.bottom}, Left {draftSettings.margins.left}, Right {draftSettings.margins.right})
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 min-h-[40px] flex items-center gap-1 shrink-0 cursor-pointer"
                      aria-label="Edit Step 3: Embosser and Page Layout"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <div className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <dt className="text-slate-400 font-semibold">4. Page Numbers, Header &amp; Footer</dt>
                      <dd className="text-white font-bold">
                        {draftSettings.pageNumber.type === 'none'
                          ? 'No Page Numbers'
                          : `${draftSettings.pageNumber.type} at ${PAGE_NUM_LOC_LABELS[draftSettings.pageNumber.location]} (start ${draftSettings.pageNumber.startNumber})`}
                        {draftSettings.header.text ? ` · Header: "${draftSettings.header.text}"` : ''}
                        {draftSettings.footer.text ? ` · Footer: "${draftSettings.footer.text}"` : ''}
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 min-h-[40px] flex items-center gap-1 shrink-0 cursor-pointer"
                      aria-label="Edit Step 4: Page Numbers and Headers"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>
                </dl>
              </div>
            </section>
          )}
            </>
          )}
        </div>

        {/* Inline Accessible Safe-Exit Confirmation Bar (appears only if user tries to exit with unsaved edits) */}
        {showExitConfirm && !showThankYouOffer && (
          <div
            ref={exitConfirmRef}
            tabIndex={-1}
            role="alertdialog"
            aria-labelledby="wizard-exit-title"
            aria-describedby="wizard-exit-desc"
            className="px-4 sm:px-5 py-3.5 bg-amber-950/90 border-t-2 border-amber-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3 focus:outline-none"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 id="wizard-exit-title" className="text-sm font-extrabold text-white">
                  Exit Startup Setup Wizard?
                </h4>
                <p id="wizard-exit-desc" className="text-xs text-amber-100">
                  You have made configuration changes. Save them now, discard them, or continue setup.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleFinish}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px] cursor-pointer"
              >
                Save &amp; Exit
              </button>
              <button
                type="button"
                onClick={performExitWithoutSaving}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm min-h-[44px] cursor-pointer"
              >
                Discard &amp; Exit
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  announce('Continuing Startup Setup Wizard.', 'polite');
                  focusStepHeading();
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs sm:text-sm min-h-[44px] cursor-pointer"
              >
                Continue Setup
              </button>
            </div>
          </div>
        )}

        {/* Footer Actions — Clear Exit, Back, Use Recommended Settings, Save & Finish, and Next paths on EVERY step */}
        <footer className="px-4 sm:px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          {showThankYouOffer ? (
            <>
              <div className="text-xs text-emerald-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>All settings saved to your SBraille profile.</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Continue to SBraille Transcriber</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => goToStep(step - 1)}
                    aria-label={`Back to Step ${step}: ${WIZARD_STEPS[step - 1].title}`}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-sm flex items-center gap-1.5 min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleUseRecommendedSettings}
                  className="px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-bold text-xs sm:text-sm min-h-[44px] flex items-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Use Recommended Settings</span>
                </button>

                <button
                  type="button"
                  onClick={requestExit}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-semibold text-sm min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  Exit Without Saving
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {step < WIZARD_STEPS.length - 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={handleFinish}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-200 font-bold text-sm flex items-center gap-1.5 min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Save &amp; Finish</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStep(step + 1)}
                      className="px-4 sm:px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5 min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <span>Next: {WIZARD_STEPS[step + 1].title}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm flex items-center gap-2 min-h-[44px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Save &amp; Finish Setup</span>
                  </button>
                )}
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
};
