/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SBraille v1.0 - Every Dot. Every Device. Everywhere. — Your Universal Braille Transcriber
 * Made with love and care by Shahid Sohail Zafar.
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  DisplayMode,
  FormattedBook,
  LiblouisTableId,
  PageLayoutSettings,
  ExternalKeyboardConfig
} from './types/braille';
import {
  DEFAULT_PAGE_SETTINGS,
  formatBrailleBook,
  parseImportedBrf
} from './utils/brfParserAndFormatter';
import {
  getAllAvailableTables,
  getTableMetaById,
  translateTextToAsciiBraille,
  translateTextToAsciiBrailleAsync,
  backTranslateBrailleToText,
  describeCellForTable
} from './utils/liblouisTables';
import {
  FileProgressInfo,
  SUPPORTED_IMPORT_ACCEPT,
  importDocumentFile
} from './utils/documentFileCodec';
import { upsertRuleForTable } from './utils/customTablesStore';
import {
  asciiToUnicode,
  asciiToUnicodeEditable,
  unicodeToAscii
} from './utils/brailleCore';
import {
  ExternalKeyboardHandler,
  DEFAULT_EXTERNAL_KEYBOARD_CONFIG
} from './utils/externalKeyboardEngine';
import { screenReader, SpeechMode } from './utils/screenReaderAssistant';
import { audioFeedback } from './utils/audioFeedback';
import {
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  getBrailleDisplayModel,
  getBrailleStripLayout
} from './utils/brailleDisplayCatalog';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Header, AppWindowId } from './components/Header';
import { HomeWindow, SavedDraftSummary } from './components/HomeWindow';
import { TablesWindow } from './components/TablesWindow';
import { PageSettingsModal, SettingsTabId } from './components/PageSettingsModal';
import { SaveExportModal } from './components/SaveExportModal';
import { EmbossModal } from './components/EmbossModal';
import { PerkinsKeyboard } from './components/PerkinsKeyboard';
import { BrailleDisplay } from './components/BrailleDisplay';
import { AppGuideModal } from './components/AppGuideModal';
import { ReadingModeModal } from './components/ReadingModeModal';
import { WorkspaceOptionsMenu } from './components/WorkspaceOptionsMenu';
import { DesktopMenuBar, type RecentDesktopFile } from './components/DesktopMenuBar';
import { CommandPaletteModal, type CommandPaletteAction } from './components/CommandPaletteModal';
import { GoToLinePageModal } from './components/GoToLinePageModal';
import { RenameDocumentModal } from './components/RenameDocumentModal';
import { AppFooter } from './components/AppFooter';
import { ExitFlowOverlay, ExitFlowState } from './components/ExitFlowOverlay';
import { AdminPortalWindow } from './components/AdminPortalWindow';
import { WelcomeAccessModal, SignedInAccountTab } from './components/WelcomeAccessModal';
import { StartupWizardModal } from './components/StartupWizardModal';
import { ProFeaturePromptModal } from './components/ProFeaturePromptModal';
import {
  DEFAULT_USER_PROFILE_TEMPLATES,
  isPersonalUseRestrictedUser,
  type AdminSystemConfig,
  type RegisteredSBrailleUser,
  type PredefinedUserProfileTemplate,
} from './types/adminConfig';
import {
  advanceMonotonicClock,
  clearSignedLicensePass,
  storeSignedLicensePass,
  verifySignedLicensePassForUser,
  type LicenseVerificationReason,
} from './utils/licensePass';
import { DEFAULT_EMBOSSER_CONFIG, getEmbosserModel } from './utils/embosserEngine';
import { useNativeUpdateCheck } from './hooks/useNativeUpdateCheck';
import {
  VisionThemeId,
  TextScaleId,
  getSavedVisionTheme,
  applyVisionTheme,
  getNextVisionTheme,
  getVisionThemeMeta,
  getSavedTextScale,
  applyTextScale,
  getNextTextScale,
  getTextScaleMeta,
  getSavedBoldOutlines,
  applyBoldOutlines
} from './utils/visionTheme';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  signInWithGoogleForCloudSync,
  connectGoogleDriveAccount,
  getGoogleDriveAccessToken,
  clearGoogleDriveAccessToken,
  signOutFromCloudSync
} from './firebase';
import {
  ensureSBrailleDriveFolder,
  listSBrailleDriveFiles,
  saveDocumentToDriveFolder,
  downloadDriveFileText,
  deleteDriveFile,
  DriveAuthError,
  type DriveFolderInfo,
  type DriveFileRecord
} from './utils/googleDriveService';
import {
  ACTIVE_TEMP_DRAFT_FILENAME,
  SBRAILLE_LIBRARY_FOLDER_NAME,
  getLocalLibraryStatus,
  openLocalLibraryFolder,
  writeTempWorkingFile
} from './utils/sbrailleLibraryStore';
import {
  FindSearchMode,
  findAdvancedBrailleMatches,
  parseBrailleDotQuery,
  resolveBrailleReplacementValue
} from './utils/brailleFindReplace';
import {
  LocalBookmarkItem,
  ResumeCheckpoint,
  makeDocumentBookmarkKey,
  extractLineExcerptAt,
  saveResumeCheckpoint,
  getResumeCheckpoint,
  getDocumentBookmarks,
  saveDocumentBookmarks,
  addLocalBookmark,
  updateLocalBookmark,
  removeLocalBookmark
} from './utils/bookmarksStore';
import {
  CloudBrailleDocumentRecord,
  saveDocumentToCloud,
  syncResumePositionToCloud,
  renameCloudDocument,
  deleteCloudDocument,
  subscribeCloudDocuments,
  fetchCloudBookmarks,
  saveCloudBookmark,
  deleteCloudBookmark
} from './utils/cloudLibraryService';
import { BookmarksPanelModal } from './components/BookmarksPanelModal';
import { CloudLibraryModal } from './components/CloudLibraryModal';
import { isIncomingEmailLinkSignIn } from './firebase';
import { TactileImageModal } from './components/TactileImageModal';
import { FirestoreErrorBoundary } from './components/FirestoreErrorBoundary';
import {
  BookOpen,
  FileCode,
  Grid,
  Sliders,
  CheckCircle2,
  Cloud,
  BookMarked,
  Bookmark,
  Download,
  Home,
  Layers,
  X,
  Edit3,
  Search,
  ClipboardPaste,
  LogOut,
  SlidersHorizontal,
  Loader2,
  AlertTriangle,
  PanelTop,
  Contrast,
  ChevronUp,
  ChevronDown,
  Replace,
  ReplaceAll,
  Sparkles,
  FileText,
  Keyboard,
  Printer,
  History,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Copy,
  Maximize2,
  Minimize2,
  WrapText,
  Navigation,
  Command
} from 'lucide-react';

declare global {
  interface Window {
    sbrailleDesktop?: {
      isDesktop: boolean;
      platform: string;
      consumePendingOpenFile: () => Promise<{ ok: boolean; name?: string; ext?: string; content?: string } | null>;
      onOpenFile: (cb: (payload: { ok: boolean; name?: string; ext?: string; content?: string }) => void) => () => void;
      setWindowTitle: (title: string) => void;
      setDirtyState: (isDirty: boolean) => void;
      toggleFullscreen: () => Promise<boolean>;
      adjustZoom: (delta: number) => Promise<number>;
      resetZoom: () => Promise<number>;
      getZoomPercent: () => Promise<number>;
      getAppVersion: () => Promise<string>;
      getRecentFiles?: () => Promise<Array<{ path: string; name: string; ext: string; openedAt?: string }>>;
      openRecentFile?: (filePath: string) => Promise<{ ok: boolean; name?: string; ext?: string; content?: string; error?: string }>;
      clearRecentFiles?: () => Promise<boolean>;
      minimizeWindow?: () => Promise<boolean>;
      toggleMaximizeWindow?: () => Promise<boolean>;
      getLibraryInfo?: () => Promise<{ ok: boolean; libraryPath?: string; tempPath?: string; filesCount?: number }>;
      saveExportFile?: (payload: { filename: string; bytes: ArrayBuffer }) => Promise<{ ok: boolean; filePath?: string; filename?: string; error?: string }>;
      writeTempFile?: (payload: { filename: string; content: string }) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
      readTempFile?: (filename: string) => Promise<{ ok: boolean; content?: string; error?: string }>;
      deleteTempFile?: (filename: string) => Promise<{ ok: boolean }>;
      openLibraryFolder?: () => Promise<{ ok: boolean; libraryPath?: string; error?: string }>;
    };
  }
}

const SAMPLE_ENGLISH_UEB = `Chapter 1: The Starry Night

The universe is vast, beautiful, and full of wonder. Through the touch of our fingertips, braille opens doors to knowledge, literature, and mathematics across the globe.

Unified English Braille brings unity to English-speaking readers everywhere. With standard page formats of 25 lines and 40 cells, every page becomes a tangible journey of discovery.`;

const SAMPLE_URDU_PAKISTAN = `باب اول: علم اور روشنی

پاکستان ہمارا پیارا وطن ہے۔ علم حاصل کرنا ہر انسان کے لیے ضروری ہے اور نابینا افراد کے لیے بریل ایک روشن راستہ ہے۔

قومی کونسل برائے بحالی معذوراں اور بریل پریس پاکستان نابینا افراد کو بااختیار بنانے کے لیے کوشاں ہیں۔ کتابیں پڑھنے سے زندگی میں شعور اور محبت پیدا ہوتی ہے۔`;

const AUTOSAVE_STORAGE_KEY = 'sbraille_v1_autosave';
const PREFS_STORAGE_KEY = 'sbraille_v1_prefs';
const REGISTERED_USER_STORAGE_KEY = 'sbraille_v1_registered_user';
const AUTO_SIGNIN_NEXT_TIME_KEY = 'sbraille_v1_auto_signin_next_time';
const LAST_DAILY_ONLINE_LOGIN_KEY = 'sbraille_v1_last_daily_online_login';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function getLocalDateStamp(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function markDailyOnlineVerifiedNow(): void {
  try {
    const now = new Date();
    localStorage.setItem(
      LAST_DAILY_ONLINE_LOGIN_KEY,
      JSON.stringify({ day: getLocalDateStamp(now), at: now.getTime() })
    );
  } catch {
    // Ignore storage errors
  }
}

function isDailyOnlineLoginDue(): boolean {
  try {
    const raw = localStorage.getItem(LAST_DAILY_ONLINE_LOGIN_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { day?: string; at?: number };
    if (!parsed || typeof parsed.day !== 'string' || typeof parsed.at !== 'number') return true;
    if (parsed.day !== getLocalDateStamp()) return true;
    if (Date.now() - parsed.at >= ONE_DAY_MS) return true;
    return false;
  } catch {
    return true;
  }
}

function loadStoredRegisteredUser(): { user: RegisteredSBrailleUser | null; token: string | null } {
  if (typeof window === 'undefined') return { user: null, token: null };
  try {
    const autoSignInEnabled = localStorage.getItem(AUTO_SIGNIN_NEXT_TIME_KEY) !== 'false';
    const raw = autoSignInEnabled
      ? localStorage.getItem(REGISTERED_USER_STORAGE_KEY) || sessionStorage.getItem(REGISTERED_USER_STORAGE_KEY)
      : sessionStorage.getItem(REGISTERED_USER_STORAGE_KEY);
    if (!raw) return { user: null, token: null };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.user && typeof parsed.userToken === 'string') {
      return { user: parsed.user as RegisteredSBrailleUser, token: parsed.userToken };
    }
  } catch {
    // Ignore malformed stored user
  }
  return { user: null, token: null };
}

function checkSecretAdminRouteFromLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
  if (
    pathname === '/controls' ||
    pathname === '/control' ||
    pathname === '/sbraille-admin-control-7503' ||
    pathname === '/admin-portal-sbraille'
  ) {
    return true;
  }
  const params = new URLSearchParams(window.location.search || '');
  return (
    params.get('portal') === 'controls' ||
    params.get('portal') === 'sbraille-admin-7503' ||
    params.get('controls') === '1'
  );
}

export default function App() {
  const [isSecretAdminRoute, setIsSecretAdminRoute] = useState<boolean>(() => checkSecretAdminRouteFromLocation());
  const [publicBroadcastBanner, setPublicBroadcastBanner] = useState<
    AdminSystemConfig['audioAndBroadcast'] | null
  >(null);
  const [broadcastDismissed, setBroadcastDismissed] = useState<boolean>(false);

  // Registered user session & welcome screen gate state
  const [registeredUser, setRegisteredUser] = useState<RegisteredSBrailleUser | null>(() => loadStoredRegisteredUser().user);
  const registeredUserRef = useRef<RegisteredSBrailleUser | null>(registeredUser);
  useEffect(() => {
    registeredUserRef.current = registeredUser;
  }, [registeredUser]);
  const [userSessionToken, setUserSessionToken] = useState<string | null>(() => loadStoredRegisteredUser().token);
  const [autoSignInNextTime, setAutoSignInNextTime] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined'
        ? localStorage.getItem(AUTO_SIGNIN_NEXT_TIME_KEY) !== 'false'
        : true;
    } catch {
      return true;
    }
  });
  const [dailyCheckNeedsOnline, setDailyCheckNeedsOnline] = useState<boolean>(false);
  const dailyAutoAnnouncedRef = useRef<boolean>(false);
  const [initialAccountTab, setInitialAccountTab] = useState<SignedInAccountTab>('overview');
  // Fail closed: always require the Welcome Gate on startup until the live server confirms otherwise.
  // Never trust localStorage to turn off the login gate or Pro restrictions.
  const [requireWelcomeGate, setRequireWelcomeGate] = useState<boolean>(true);
  const activeAccountUser: RegisteredSBrailleUser | null = registeredUser;
  const [trialProfileTemplate, setTrialProfileTemplate] = useState<PredefinedUserProfileTemplate>(
    () => DEFAULT_USER_PROFILE_TEMPLATES['personal-trial']
  );
  const [accessBlockReason, setAccessBlockReason] = useState<'banned' | 'expired' | 'removed' | null>(null);
  const [accessBlockMessage, setAccessBlockMessage] = useState<string>('');
  const [showWelcomeOverlayManually, setShowWelcomeOverlayManually] = useState<boolean>(() => {
    try {
      return isIncomingEmailLinkSignIn();
    } catch {
      return false;
    }
  });
  const [proFeaturePrompt, setProFeaturePrompt] = useState<{
    featureName: string;
    description?: string;
  } | null>(null);

  const [licenseStatus, setLicenseStatus] = useState<{
    checked: boolean;
    isProActive: boolean;
    isMasterVerified: boolean;
    reason: LicenseVerificationReason;
    expiresAt: number | null;
    remainingMs: number;
  }>({
    checked: false,
    isProActive: false,
    isMasterVerified: false,
    reason: 'no-user',
    expiresAt: null,
    remainingMs: 0,
  });
  const proPauseAnnouncedRef = useRef<boolean>(false);

  const accountClaimsPro = Boolean(
    activeAccountUser && !isPersonalUseRestrictedUser(activeAccountUser)
  );
  const isProPausedByDailyCheck = Boolean(
    activeAccountUser && accountClaimsPro && licenseStatus.checked && !licenseStatus.isProActive
  );
  // Strict fail-closed check: Pro features are active ONLY with a valid, non-expired (24h, no grace) server-signed pass.
  const isFreePersonalPlanUser =
    !activeAccountUser ||
    isPersonalUseRestrictedUser(activeAccountUser) ||
    !licenseStatus.isProActive;

  // Plan-aware embossing default: Double-Sided (Interpoint) for Pro users (on supported models), Single-Sided for Free Personal users.
  useEffect(() => {
    const onManualInterpointChange = () => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('sbraille_interpoint_custom_choice', isFreePersonalPlanUser ? 'free' : 'pro');
      }
    };
    window.addEventListener('sbraille:interpoint-manual-change', onManualInterpointChange);
    return () => {
      window.removeEventListener('sbraille:interpoint-manual-change', onManualInterpointChange);
    };
  }, [isFreePersonalPlanUser]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const planKey = isFreePersonalPlanUser ? 'free' : 'pro';
    const manualChoicePlan = localStorage.getItem('sbraille_interpoint_custom_choice');
    // Respect explicit user choice made under the current plan tier
    if (manualChoicePlan === planKey) return;

    setSettings(prev => {
      const currentEmbosser = {
        ...DEFAULT_EMBOSSER_CONFIG,
        ...(prev.embosser || {})
      };
      const model = getEmbosserModel(currentEmbosser.modelId);
      const targetInterpoint = !isFreePersonalPlanUser && model.supportsInterpoint;
      if (currentEmbosser.interpoint === targetInterpoint) {
        return prev;
      }
      return {
        ...prev,
        embosser: {
          ...currentEmbosser,
          interpoint: targetInterpoint
        }
      };
    });
  }, [isFreePersonalPlanUser, activeAccountUser?.id]);

  const openProFeaturePrompt = useCallback((featureName: string, description?: string) => {
    setProFeaturePrompt({ featureName, description });
  }, []);

  const openUpgradeProPlans = useCallback(() => {
    setProFeaturePrompt(null);
    setInitialAccountTab('upgrade-pro');
    setShowWelcomeOverlayManually(true);
    screenReader.announce('Opened SBraille Pro Plans and Upgrade Options.', 'polite');
  }, []);

  // Single active window routing (never stacks sections simultaneously)
  const [activeWindow, setActiveWindow] = useState<AppWindowId>('home');
  const [returnWindow, setReturnWindow] = useState<AppWindowId>('home');
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  // Clean launch state: no auto-created or auto-opened document until user chooses
  const [hasActiveDocument, setHasActiveDocument] = useState<boolean>(false);
  const [savedDraft, setSavedDraft] = useState<SavedDraftSummary | null>(null);
  const [fileLoadProgress, setFileLoadProgress] = useState<{
    fileName: string;
    fileSizeLabel?: string;
    formatLabel?: string;
    tableName?: string;
    step: 'reading' | 'extracting' | 'translating' | 'formatting' | 'done' | 'error';
    percent: number;
    stage: string;
    detail?: string;
    linesCompleted?: number;
    totalLines?: number;
    cellsProduced?: number;
    canCancel?: boolean;
    error?: string;
  } | null>(null);
  const [documentStatusBanner, setDocumentStatusBanner] = useState<{
    title: string;
    summary: string;
  } | null>(null);
  const [isDragOverFile, setIsDragOverFile] = useState<boolean>(false);

  // Document state
  const [documentTitle, setDocumentTitle] = useState<string>('Untitled_Braille_Book');
  const [printText, setPrintText] = useState<string>('');
  const [rawAscii, setRawAscii] = useState<string>('');
  const [directInputText, setDirectInputText] = useState<string>('');
  const [tableId, setTableId] = useState<LiblouisTableId>('ur-pk-g2');
  const [settings, setSettings] = useState<PageLayoutSettings>(DEFAULT_PAGE_SETTINGS);

  // Default to Direct Braille (As Typed without translation)
  const [editorMode, setEditorMode] = useState<'print' | 'braille'>('braille');
  const [directBrailleFormat, setDirectBrailleFormat] = useState<'unicode' | 'ascii'>('unicode');
  const [isManualSixKeyDocument, setIsManualSixKeyDocument] = useState<boolean>(true);
  const [welcomeGuideOpen, setWelcomeGuideOpen] = useState<boolean>(false);
  const [welcomeGuideChapter, setWelcomeGuideChapter] = useState<string>('introduction');
  const [welcomeWizardOpen, setWelcomeWizardOpen] = useState<boolean>(false);

  // Auto-Save State
  const [lastSavedTime, setLastSavedTime] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'ready'>('ready');

  // Workspace View & Keyboard Toggles
  const [currentPage, setCurrentPage] = useState<number>(1);
  const lastUserEditAtRef = useRef<number>(0);
  const prevBookTotalPagesRef = useRef<number>(1);
  // Default to Braille Page Layout (Braille dots page-by-page like Braille paper; left margin hidden on screen, included on save/export/emboss)
  const [displayMode, setDisplayMode] = useState<DisplayMode>('book-pages');
  const [autoTranslate, setAutoTranslate] = useState<boolean>(true);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('dimensions');
  const [tablesInitialView, setTablesInitialView] = useState<'browse' | 'customise'>('browse');
  const [tablesVersion, setTablesVersion] = useState<number>(0);
  const [guideChapter, setGuideChapter] = useState<string>('introduction');
  const [guideChartTableId, setGuideChartTableId] = useState<LiblouisTableId>('ur-pk-g2');
  const [perkinsOpen, setPerkinsOpen] = useState<boolean>(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState<boolean>(false);
  const [openWizardOnMount, setOpenWizardOnMount] = useState<boolean>(false);
  const [showPagePreview, setShowPagePreview] = useState<boolean>(true);
  const [largeBrailleBar, setLargeBrailleBar] = useState<boolean>(() =>
    typeof window !== 'undefined' && localStorage.getItem('sbraille_xl_braille_bar') === 'true'
  );
  const [visionTheme, setVisionTheme] = useState<VisionThemeId>(() => getSavedVisionTheme());
  const [textScale, setTextScale] = useState<TextScaleId>(() => getSavedTextScale());
  const [boldOutlines, setBoldOutlines] = useState<boolean>(() => getSavedBoldOutlines());
  const [editorExpanded, setEditorExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' && localStorage.getItem('sbraille_editor_expanded') === 'true'
  );
  const [editorWordWrap, setEditorWordWrap] = useState<boolean>(() =>
    typeof window !== 'undefined' ? localStorage.getItem('sbraille_editor_word_wrap') !== 'false' : true
  );
  const [editorFontStep, setEditorFontStep] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const raw = Number(localStorage.getItem('sbraille_editor_font_step') || '0');
    return Number.isFinite(raw) ? Math.max(-1, Math.min(3, Math.round(raw))) : 0;
  });
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [goToModalOpen, setGoToModalOpen] = useState<boolean>(false);
  const [renameModalOpen, setRenameModalOpen] = useState<boolean>(false);
  const [recentDesktopFiles, setRecentDesktopFiles] = useState<RecentDesktopFile[]>([]);
  const altSoloPendingRef = useRef<boolean>(false);
  const preMenuFocusRef = useRef<HTMLElement | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    primaryLabel: string;
    primaryTone?: 'danger' | 'amber';
    onPrimary: () => void;
    secondaryLabel?: string;
    onSecondary?: () => void;
  } | null>(null);
  const undoStackRef = useRef<Array<{ printText: string; rawAscii: string; directInputText: string }>>([]);
  const redoStackRef = useRef<Array<{ printText: string; rawAscii: string; directInputText: string }>>([]);
  const confirmCancelBtnRef = useRef<HTMLButtonElement>(null);
  const [speechMode, setSpeechMode] = useState<SpeechMode>(() => screenReader.getSpeechMode());
  const isOnline = useOnlineStatus();
  const { availableUpdate: nativeUpdate, dismissUpdate: dismissNativeUpdate } =
    useNativeUpdateCheck(isOnline);

  // Welcome Announcement State (Natural recorded voices rotating each launch)
  const [isPlayingWelcome, setIsPlayingWelcome] = useState<boolean>(false);
  const hasTriggeredWelcomeOnLaunch = useRef<boolean>(false);

  // Exit SBraille Flow State (Pre-exit action checks -> Held Allah Hafiz announcement + music -> Exit)
  const [exitState, setExitState] = useState<ExitFlowState>({ stage: 'idle' });
  const hasUnsavedSettingsRef = useRef<boolean>(false);
  const savePendingSettingsRef = useRef<() => void>(() => {});
  const isEmbossingActiveRef = useRef<boolean>(false);
  const abortEmbossRef = useRef<() => void>(() => {});
  const isFarewellHoldingRef = useRef<boolean>(false);

  // Speech, Find & Editor Enhancement State
  const [isReadingAloud, setIsReadingAloud] = useState<boolean>(false);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });
  const [inspectedCellAtCursor, setInspectedCellAtCursor] = useState<{ char: string; desc: string } | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(screenReader.getSpeechRate());
  const [showFindBar, setShowFindBar] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>('');
  const [replaceQuery, setReplaceQuery] = useState<string>('');
  const [findSearchMode, setFindSearchMode] = useState<FindSearchMode>('text');
  const [findMatchCase, setFindMatchCase] = useState<boolean>(false);
  const [findWholeWord, setFindWholeWord] = useState<boolean>(false);
  const [activeFindMatchIdx, setActiveFindMatchIdx] = useState<number>(-1);
  const [findReplaceLiveMsg, setFindReplaceLiveMsg] = useState<string>('');

  // Feature #39: Smart Auto-Bookmark & "Resume Where I Left Off"
  const [bookmarksModalOpen, setBookmarksModalOpen] = useState<boolean>(false);
  const [docBookmarks, setDocBookmarks] = useState<LocalBookmarkItem[]>([]);
  const [resumeBanner, setResumeBanner] = useState<ResumeCheckpoint | null>(null);

  // Tactile Image Converter (JPG / PNG -> Raised-Dot Braille)
  const [tactileImageModalOpen, setTactileImageModalOpen] = useState<boolean>(false);

  // Feature #41: Cloud Document Library & Cross-Device Sync (Firebase Auth + Firestore)
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState<boolean>(false);
  const [cloudLibraryOpen, setCloudLibraryOpen] = useState<boolean>(false);
  const [cloudDocs, setCloudDocs] = useState<CloudBrailleDocumentRecord[]>([]);
  const [cloudDocsLoading, setCloudDocsLoading] = useState<boolean>(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [activeCloudDocId, setActiveCloudDocId] = useState<string | null>(null);
  const [autoCloudSync, setAutoCloudSync] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('sbraille_auto_cloud_sync') !== 'false';
  });

  // Google Drive dedicated "SBraille" folder state (OAuth token itself lives strictly in memory in src/firebase.ts)
  const [driveFolder, setDriveFolder] = useState<DriveFolderInfo | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileRecord[]>([]);
  const [driveLoading, setDriveLoading] = useState<boolean>(false);
  const [driveBusy, setDriveBusy] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [localLibraryHint, setLocalLibraryHint] = useState<string>('');

  // External Hardware Perkins Keyboard (F-D-S J-K-L) — disabled by default so touch/virtual keyboards work cleanly
  const [extConfig, setExtConfig] = useState<ExternalKeyboardConfig>(DEFAULT_EXTERNAL_KEYBOARD_CONFIG);
  const extHandlerRef = useRef<ExternalKeyboardHandler | null>(null);
  const [quietPerkinsPad, setQuietPerkinsPad] = useState<boolean>(false);
  const [activeChordDots, setActiveChordDots] = useState<number[]>([]);
  const [padNavAnnouncement, setPadNavAnnouncement] = useState<string>('');
  const quietPadRef = useRef<HTMLDivElement>(null);
  const directInputTextRef = useRef<string>('');
  const rawAsciiRef = useRef<string>('');
  directInputTextRef.current = directInputText;
  rawAsciiRef.current = rawAscii;
  const isDesktopClient = useMemo(() => {
    if (typeof window === 'undefined') return false;
    if (window.sbrailleDesktop?.isDesktop) return true;
    const ua = navigator.userAgent || '';
    return /Windows|Win32|Win64|Macintosh|Linux/i.test(ua) && !/Android|iPhone|iPad|iPod/i.test(ua);
  }, []);

  // DOM Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileLoadAbortRef = useRef<AbortController | null>(null);
  const statusBannerTimerRef = useRef<number | null>(null);
  const editorTextareaRef = useRef<HTMLTextAreaElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const savedCursorIndexRef = useRef<number>(0);
  const lastCloudContentHashRef = useRef<string>('');
  const lastCloudResumeHashRef = useRef<string>('');
  const menuCloseBtnRef = useRef<HTMLButtonElement>(null);
  const menuNavRef = useRef<HTMLElement>(null);
  const prevMenuFocusRef = useRef<HTMLElement | null>(null);
  const workspaceHeadingRef = useRef<HTMLHeadingElement>(null);
  const ariaPoliteRef = useRef<HTMLDivElement>(null);
  const ariaAssertiveRef = useRef<HTMLDivElement>(null);

  // Initialize ARIA live regions & preload natural studio welcome + Allah Hafiz farewell voices on mount
  useEffect(() => {
    if (ariaPoliteRef.current && ariaAssertiveRef.current) {
      screenReader.initAriaLive(ariaPoliteRef.current, ariaAssertiveRef.current);
    }
    setSpeechMode(screenReader.getSpeechMode());
    screenReader.preloadWelcomeVoice();
    screenReader.preloadFarewellVoice();
  }, []);

  // Apply system-wide low-vision color combination, text magnification & bold outlines across every page
  useEffect(() => {
    applyVisionTheme(visionTheme);
  }, [visionTheme]);

  useEffect(() => {
    applyTextScale(textScale);
  }, [textScale]);

  useEffect(() => {
    applyBoldOutlines(boldOutlines);
  }, [boldOutlines]);

  useEffect(() => {
    try { localStorage.setItem('sbraille_editor_expanded', String(editorExpanded)); } catch {}
  }, [editorExpanded]);

  useEffect(() => {
    try { localStorage.setItem('sbraille_editor_word_wrap', String(editorWordWrap)); } catch {}
  }, [editorWordWrap]);

  useEffect(() => {
    try { localStorage.setItem('sbraille_editor_font_step', String(editorFontStep)); } catch {}
  }, [editorFontStep]);

  const handleSetVisionTheme = useCallback((next: VisionThemeId) => {
    setVisionTheme(next);
    applyVisionTheme(next);
    const meta = getVisionThemeMeta(next);
    audioFeedback.playDotClick(2);
    screenReader.announce(`Color theme switched to ${meta.label}`, 'assertive');
  }, []);

  const handleCycleVisionTheme = useCallback(() => {
    handleSetVisionTheme(getNextVisionTheme(visionTheme));
  }, [visionTheme, handleSetVisionTheme]);

  const handleSetTextScale = useCallback((next: TextScaleId) => {
    setTextScale(next);
    applyTextScale(next);
    const meta = getTextScaleMeta(next);
    audioFeedback.playDotClick(3);
    screenReader.announce(`Text size set to ${meta.label}`, 'polite');
  }, []);

  const handleCycleTextScale = useCallback(() => {
    handleSetTextScale(getNextTextScale(textScale));
  }, [textScale, handleSetTextScale]);

  const handleToggleBoldOutlines = useCallback(() => {
    setBoldOutlines(prev => {
      const next = !prev;
      applyBoldOutlines(next);
      audioFeedback.playDotClick(next ? 5 : 2);
      screenReader.announce(
        next ? 'Extra-bold borders and focus rings enabled' : 'Standard borders enabled',
        'polite'
      );
      return next;
    });
  }, []);

  const handleToggleLargeBrailleBar = useCallback(() => {
    setLargeBrailleBar(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sbraille_xl_braille_bar', String(next));
      }
      audioFeedback.playDotClick(next ? 6 : 3);
      screenReader.announce(
        next
          ? 'Braille display set to Extra Large magnification for low vision'
          : 'Braille display set to Large size',
        'assertive'
      );
      return next;
    });
  }, []);

  // Load saved preferences and saved draft summary ONLY (do not open or create any document on launch)
  useEffect(() => {
    try {
      const migratedV3 = localStorage.getItem('sbraille_defaults_migrated_v3') === 'true';
      const migratedV4 = localStorage.getItem('sbraille_defaults_migrated_v4') === 'true';
      const migratedV5 = localStorage.getItem('sbraille_defaults_migrated_v5') === 'true';
      const migratedV6 = localStorage.getItem('sbraille_defaults_migrated_v6') === 'true';
      const migratedV7 = localStorage.getItem('sbraille_defaults_migrated_v7') === 'true';
      const migratedV8 = localStorage.getItem('sbraille_defaults_migrated_v8') === 'true';
      const prefsRaw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (prefsRaw) {
        const prefs = JSON.parse(prefsRaw);
        if (prefs.tableId && getAllAvailableTables().some(t => t.id === prefs.tableId)) {
          // One-time upgrade for returning users still on the old default 'en-ueb-g2' -> multilingual 'ur-pk-g2'
          if (!migratedV5 && prefs.tableId === 'en-ueb-g2') {
            setTableId('ur-pk-g2');
          } else {
            setTableId(prefs.tableId);
          }
        }
        if (prefs.settings) {
          let loadedDisplay = {
            ...DEFAULT_PAGE_SETTINGS.brailleDisplay,
            ...(prefs.settings.brailleDisplay || {})
          };
          // One-time upgrade for returning users: BrailleNote Touch Plus 32 + Braille Display Mode + Cursor Routing Off + Dots On
          if (!migratedV3) {
            if (!prefs.settings.brailleDisplay || prefs.settings.brailleDisplay.modelId === 'focus-40-blue-5') {
              loadedDisplay = { ...DEFAULT_BRAILLE_DISPLAY_CONFIG };
            } else {
              loadedDisplay = {
                ...loadedDisplay,
                routingKeysEnabled: false
              };
            }
          }

          // One-time upgrade for returning users still on the previous default 11x11.5 (25x40) layout -> 11.5x12 (28x34, top 1, left 7, page # top-right)
          let mergedSettings: PageLayoutSettings = {
            ...DEFAULT_PAGE_SETTINGS,
            ...prefs.settings,
            margins: {
              ...DEFAULT_PAGE_SETTINGS.margins,
              ...(prefs.settings.margins || {})
            },
            header: {
              ...DEFAULT_PAGE_SETTINGS.header,
              ...(prefs.settings.header || {})
            },
            pageNumber: {
              ...DEFAULT_PAGE_SETTINGS.pageNumber,
              ...(prefs.settings.pageNumber || {})
            },
            appearance: {
              ...DEFAULT_PAGE_SETTINGS.appearance,
              ...(prefs.settings.appearance || {})
            },
            brailleDisplay: loadedDisplay,
            embosser: {
              ...DEFAULT_EMBOSSER_CONFIG,
              ...(prefs.settings.embosser || {})
            }
          };

          if (
            !migratedV4 &&
            prefs.settings.preset === '11x11.5' &&
            prefs.settings.linesPerPage === 25 &&
            prefs.settings.charsPerLine === 40
          ) {
            mergedSettings = {
              ...mergedSettings,
              preset: '11.5x12',
              linesPerPage: 28,
              charsPerLine: 34,
              margins: {
                ...mergedSettings.margins,
                top: 1,
                left: 7
              },
              header: {
                ...mergedSettings.header,
                suppressFirstPage: false
              },
              pageNumber: {
                ...mergedSettings.pageNumber,
                location: 'top-right'
              }
            };
          }

          // One-time upgrade for returning users still on previous default embosser (Index Everest-D V5 -> Index FanFold-D V5)
          if (!migratedV6 && (!prefs.settings.embosser || prefs.settings.embosser.modelId === 'index-everest-v5')) {
            mergedSettings = {
              ...mergedSettings,
              embosser: {
                ...DEFAULT_EMBOSSER_CONFIG,
                ...(mergedSettings.embosser || {}),
                modelId: 'index-fanfold-v5'
              }
            };
          }

          // One-time upgrade for returning users still on old untouched 11.5x12 default (top: 1, left: 7) -> (top: 0, bottom: 0, left: 6)
          if (
            !migratedV7 &&
            mergedSettings.preset === '11.5x12' &&
            mergedSettings.linesPerPage === 28 &&
            mergedSettings.charsPerLine === 34 &&
            mergedSettings.margins.left === 7 &&
            mergedSettings.margins.top === 1
          ) {
            mergedSettings = {
              ...mergedSettings,
              margins: {
                ...mergedSettings.margins,
                top: 0,
                bottom: 0,
                left: 6
              }
            };
          }

          // One-time upgrade: turn off untouched default header & page numbers so all 28 lines hold content by default
          if (!migratedV8) {
            const shouldTurnOffHeader =
              mergedSettings.header.location !== 'none' &&
              mergedSettings.header.text.trim() === '';
            const shouldTurnOffPageNumbers =
              mergedSettings.pageNumber.type === 'braille-arabic' &&
              mergedSettings.pageNumber.location === 'top-right' &&
              mergedSettings.pageNumber.startNumber === 1;
            if (shouldTurnOffHeader || shouldTurnOffPageNumbers) {
              mergedSettings = {
                ...mergedSettings,
                header: shouldTurnOffHeader
                  ? { ...mergedSettings.header, location: 'none' }
                  : mergedSettings.header,
                pageNumber: shouldTurnOffPageNumbers
                  ? { ...mergedSettings.pageNumber, type: 'none' }
                  : mergedSettings.pageNumber
              };
            }
          }

          setSettings(mergedSettings);
        }
      }
      if (!migratedV3) {
        localStorage.setItem('sbraille_tactile_pin_mode', 'false');
        localStorage.setItem('sbraille_defaults_migrated_v3', 'true');
      }
      if (!migratedV4) {
        localStorage.setItem('sbraille_defaults_migrated_v4', 'true');
      }
      if (!migratedV5) {
        localStorage.setItem('sbraille_defaults_migrated_v5', 'true');
      }
      if (!migratedV6) {
        localStorage.setItem('sbraille_defaults_migrated_v6', 'true');
      }
      if (!migratedV7) {
        localStorage.setItem('sbraille_defaults_migrated_v7', 'true');
      }
      if (!migratedV8) {
        localStorage.setItem('sbraille_defaults_migrated_v8', 'true');
      }
    } catch {
      // Ignore malformed stored preferences
    }

    try {
      const savedData = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (savedData) {
        const parsed = JSON.parse(savedData);
        const asciiLen = typeof parsed.rawAscii === 'string' ? parsed.rawAscii.length : 0;
        const printStr = typeof parsed.printText === 'string' ? parsed.printText : '';
        const words = printStr.trim().length > 0 ? printStr.trim().split(/\s+/).length : 0;
        if (asciiLen > 0 || printStr.trim().length > 0 || parsed.documentTitle) {
          setSavedDraft({
            title: parsed.documentTitle || 'Saved Braille Draft',
            timestamp: parsed.timestamp || Date.now(),
            tableId: parsed.tableId || 'ur-pk-g2',
            cellCount: asciiLen,
            wordCount: words,
            editorMode: parsed.editorMode === 'print' ? 'print' : 'braille'
          });

          // If the browser tab was active in the workspace (e.g. returning from native OS file picker),
          // restore the active workspace document automatically so the user never has to open a file twice.
          if (sessionStorage.getItem('sbraille_active_workspace_session') === 'true') {
            const nextTable: LiblouisTableId =
              parsed.tableId && getAllAvailableTables().some(t => t.id === parsed.tableId)
                ? parsed.tableId
                : 'ur-pk-g2';
            const nextAscii =
              typeof parsed.rawAscii === 'string' && parsed.rawAscii.length > 0
                ? parsed.rawAscii
                : printStr
                ? translateTextToAsciiBraille(printStr, nextTable)
                : '';
            const nextFormat: 'unicode' | 'ascii' =
              parsed.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode';
            const nextDirect =
              typeof parsed.directInputText === 'string' && parsed.directInputText.length > 0
                ? parsed.directInputText
                : nextFormat === 'ascii'
                ? nextAscii
                : asciiToUnicodeEditable(nextAscii);

            setDocumentTitle(parsed.documentTitle || 'Imported_Document');
            setTableId(nextTable);
            setPrintText(printStr);
            setRawAscii(nextAscii);
            setDirectBrailleFormat(nextFormat);
            setDirectInputText(nextDirect);
            setEditorMode(parsed.editorMode === 'print' ? 'print' : 'braille');
            setIsManualSixKeyDocument(parsed.isManualSixKeyDocument !== false);
            setCurrentPage(1);
            setHasActiveDocument(true);
            setActiveWindow('workspace');
          }
        }
      }
    } catch {
      // Ignore malformed draft
    }
  }, []);

  // Save user preferences cleanly
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tableId, settings }));
    } catch {
      // Ignore storage quota errors
    }
  }, [tableId, settings]);

  // Launch Welcome Audio Trigger (Soft Music + Natural Recorded Voiceover rotating each launch)
  const handleTriggerWelcomeAudio = useCallback(async (action: 'launch' | 'toggle' = 'toggle') => {
    if (action === 'toggle' && isPlayingWelcome) {
      audioFeedback.stopWelcomeMusic();
      screenReader.stopSpeech();
      setIsPlayingWelcome(false);
      return;
    }
    if (action === 'launch' && isPlayingWelcome) {
      return;
    }

    setIsPlayingWelcome(true);

    // Start natural recorded voice BEFORE awaiting WebAudio resume so browser user-activation token stays intact
    const voicePromise = screenReader.playWelcomeAnnouncement(
      () => {
        audioFeedback.stopWelcomeMusic();
        setIsPlayingWelcome(false);
      },
      () => {
        audioFeedback.stopWelcomeMusic();
        setIsPlayingWelcome(false);
        if (action === 'launch') {
          hasTriggeredWelcomeOnLaunch.current = false;
        }
      }
    );
    const musicPromise = audioFeedback.playWelcomeMusic();

    await Promise.all([voicePromise, musicPromise]);
  }, [isPlayingWelcome]);

  // Automated launch welcome announcement (ON by default; independent of in-app UI speech mode so TalkBack/NVDA stay clean)
  useEffect(() => {
    if (!screenReader.isWelcomeAnnouncementEnabled()) {
      hasTriggeredWelcomeOnLaunch.current = true;
      return;
    }

    const timer = setTimeout(() => {
      if (!hasTriggeredWelcomeOnLaunch.current) {
        hasTriggeredWelcomeOnLaunch.current = true;
        void handleTriggerWelcomeAudio('launch');
      }
    }, 450);

    const handleFirstGesture = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.closest('[data-welcome-trigger="true"]') ||
          target.closest('input[type="file"]') ||
          target.closest('[data-file-open-trigger="true"]'))
      ) {
        // Do not start welcome audio when opening a file picker or pressing a welcome trigger button
        hasTriggeredWelcomeOnLaunch.current = true;
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
        return;
      }
      if (!hasTriggeredWelcomeOnLaunch.current) {
        hasTriggeredWelcomeOnLaunch.current = true;
        void handleTriggerWelcomeAudio('launch');
      }
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture);
    window.addEventListener('keydown', handleFirstGesture);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [handleTriggerWelcomeAudio]);

  // Auto-Save ONLY when user has opened or created an active document
  useEffect(() => {
    if (!hasActiveDocument) return;

    setSaveStatus('saving');
    const timer = setTimeout(() => {
      try {
        const payload = {
          documentTitle,
          printText,
          rawAscii,
          directInputText,
          directBrailleFormat,
          tableId,
          settings,
          editorMode,
          isManualSixKeyDocument,
          timestamp: Date.now()
        };
        localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSavedTime(timeStr);
        setSaveStatus('saved');

        setSavedDraft({
          title: documentTitle || 'Saved Braille Draft',
          timestamp: payload.timestamp,
          tableId,
          cellCount: rawAscii.length,
          wordCount: printText.trim().length > 0 ? printText.trim().split(/\s+/).length : 0,
          editorMode
        });
      } catch (err) {
        console.warn('LocalStorage auto-save failed:', err);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [hasActiveDocument, documentTitle, printText, rawAscii, directInputText, directBrailleFormat, tableId, settings, editorMode, isManualSixKeyDocument]);

  // =========================================================================
  // FEATURE #39 (SMART AUTO-BOOKMARK & RESUME) + FEATURE #41 (CLOUD LIBRARY)
  // =========================================================================
  const activeDocBookmarkKey = useMemo(
    () => makeDocumentBookmarkKey(documentTitle, activeCloudDocId),
    [documentTitle, activeCloudDocId]
  );

  // Listen to Firebase Auth state for Cloud Document Library
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
      setCloudAuthReady(true);
      if (!u) {
        clearGoogleDriveAccessToken();
        setCloudDocs([]);
        setCloudDocsLoading(false);
        setActiveCloudDocId(null);
        setDriveFolder(null);
        setDriveFiles([]);
        setDriveError(null);
      }
    });
    return () => unsub();
  }, []);

  // Load local SBraille Library folder status for the Start Menu description
  useEffect(() => {
    void getLocalLibraryStatus().then((status) => {
      if (status.mode === 'desktop' && status.folderPath) {
        setLocalLibraryHint(`Saves exports and temporary drafts in ${status.folderPath}.`);
      } else if (status.mode === 'web-linked') {
        setLocalLibraryHint(`Connected to your ${SBRAILLE_LIBRARY_FOLDER_NAME} folder for exports and temporary drafts.`);
      } else if (status.mode === 'web-available') {
        setLocalLibraryHint(`Choose a local ${SBRAILLE_LIBRARY_FOLDER_NAME} folder for exports and working drafts.`);
      } else {
        setLocalLibraryHint(`Exports save directly to your device Downloads folder.`);
      }
    });
  }, []);

  // Mirror active working document into SBraille Library/Temp/ while editing
  useEffect(() => {
    if (!hasActiveDocument) return;
    const timer = window.setTimeout(() => {
      const tempPayload = JSON.stringify(
        {
          format: 'sbraille-temp-draft-v1',
          title: documentTitle || 'Untitled_Braille_Book',
          editorMode,
          tableId,
          printText,
          rawAscii,
          directInputText,
          directBrailleFormat,
          updatedAt: new Date().toISOString(),
        },
        null,
        2
      );
      void writeTempWorkingFile(ACTIVE_TEMP_DRAFT_FILENAME, tempPayload);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [hasActiveDocument, documentTitle, editorMode, tableId, printText, rawAscii, directInputText, directBrailleFormat]);

  // Subscribe to user's Cloud Document Library ONLY when auth is ready & signed in
  useEffect(() => {
    if (!cloudAuthReady || !cloudUser?.uid) {
      setCloudDocs([]);
      setCloudDocsLoading(false);
      return;
    }
    setCloudDocsLoading(true);
    setCloudSyncError(null);
    const unsubscribe = subscribeCloudDocuments(
      cloudUser,
      (records) => {
        setCloudDocs(records);
        setCloudDocsLoading(false);
      },
      (err) => {
        setCloudDocsLoading(false);
        setCloudSyncError(err.message || 'Unable to sync Cloud Library right now.');
      }
    );
    return () => unsubscribe();
  }, [cloudAuthReady, cloudUser?.uid]);

  // Load local bookmarks whenever the active document key changes
  useEffect(() => {
    setDocBookmarks(getDocumentBookmarks(activeDocBookmarkKey));
  }, [activeDocBookmarkKey]);

  const jumpToDocumentPosition = useCallback(
    (cursorIndex: number, line: number, col: number, page: number, label: string) => {
      const sourceText = editorMode === 'braille' ? directInputText : printText;
      const safeIdx = Math.max(0, Math.min(cursorIndex, sourceText.length));
      savedCursorIndexRef.current = safeIdx;
      setCursorPos({ line: Math.max(1, line), col: Math.max(1, col) });
      const safePage = Math.max(1, page);
      setCurrentPage(isFreePersonalPlanUser ? 1 : safePage);
      setActiveWindow('workspace');
      requestAnimationFrame(() => {
        if (editorTextareaRef.current) {
          editorTextareaRef.current.focus();
          editorTextareaRef.current.setSelectionRange(safeIdx, safeIdx);
        }
      });
      audioFeedback.playDotClick(3);
      screenReader.announce(
        `Jumped to ${label} at line ${Math.max(1, line)}, column ${Math.max(1, col)}, page ${isFreePersonalPlanUser ? 1 : safePage}.`,
        'assertive'
      );
    },
    [editorMode, directInputText, printText, isFreePersonalPlanUser]
  );

  // Smart Auto-Bookmark: continuously save exact cursor, line, column & Braille page locally
  useEffect(() => {
    if (!hasActiveDocument) return;
    const sourceText = editorMode === 'braille' ? directInputText : printText;
    const timer = window.setTimeout(() => {
      const idx = Math.max(0, Math.min(savedCursorIndexRef.current, sourceText.length));
      saveResumeCheckpoint({
        docKey: activeDocBookmarkKey,
        title: documentTitle || 'Untitled_Braille_Book',
        cursorIndex: idx,
        line: Math.max(1, cursorPos.line),
        col: Math.max(1, cursorPos.col),
        page: Math.max(1, currentPage),
        excerpt: extractLineExcerptAt(sourceText, idx),
        updatedAt: Date.now(),
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [hasActiveDocument, activeDocBookmarkKey, documentTitle, editorMode, directInputText, printText, cursorPos.line, cursorPos.col, currentPage]);

  // Debounced Cloud Resume Position sync (only when linked to a cloud doc & position changed)
  useEffect(() => {
    if (!hasActiveDocument || !autoCloudSync || !cloudUser || !activeCloudDocId) return;
    const idx = Math.max(0, savedCursorIndexRef.current);
    const resumeHash = `${activeCloudDocId}|${idx}|${cursorPos.line}|${cursorPos.col}|${currentPage}`;
    if (resumeHash === lastCloudResumeHashRef.current) return;

    const timer = window.setTimeout(() => {
      lastCloudResumeHashRef.current = resumeHash;
      void syncResumePositionToCloud(cloudUser, activeCloudDocId, {
        cursorIndex: idx,
        line: Math.max(1, cursorPos.line),
        col: Math.max(1, cursorPos.col),
        page: Math.max(1, currentPage),
      }).catch(() => {
        // Ignore transient offline errors; local checkpoint already saved
      });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [hasActiveDocument, autoCloudSync, cloudUser, activeCloudDocId, cursorPos.line, cursorPos.col, currentPage]);

  // Debounced Cloud Document content auto-sync when editing an open cloud book
  useEffect(() => {
    if (!hasActiveDocument || !autoCloudSync || !cloudUser || !activeCloudDocId) return;
    const contentHash = `${activeCloudDocId}|${documentTitle}|${editorMode}|${tableId}|${directBrailleFormat}|${printText.length}:${printText.slice(0, 64)}:${printText.slice(-64)}|${rawAscii.length}:${rawAscii.slice(0, 64)}:${rawAscii.slice(-64)}|${directInputText.length}`;
    if (contentHash === lastCloudContentHashRef.current) return;

    const timer = window.setTimeout(() => {
      lastCloudContentHashRef.current = contentHash;
      setCloudSyncing(true);
      const wordCount = printText.trim().length > 0 ? printText.trim().split(/\s+/).length : 0;
      void saveDocumentToCloud(cloudUser, {
        docId: activeCloudDocId,
        title: documentTitle || 'Untitled_Braille_Book',
        editorMode,
        tableId,
        printText,
        rawAscii,
        directInputText,
        directBrailleFormat,
        wordCount,
        cellCount: rawAscii.length,
        lastCursorIndex: Math.max(0, savedCursorIndexRef.current),
        lastLine: Math.max(1, cursorPos.line),
        lastCol: Math.max(1, cursorPos.col),
        lastPage: Math.max(1, currentPage),
        bookmarksCount: docBookmarks.length,
      })
        .then(() => {
          setCloudSyncError(null);
        })
        .catch((err) => {
          setCloudSyncError(err instanceof Error ? err.message : 'Auto-sync paused while offline.');
        })
        .finally(() => {
          setCloudSyncing(false);
        });
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [
    hasActiveDocument,
    autoCloudSync,
    cloudUser,
    activeCloudDocId,
    documentTitle,
    editorMode,
    tableId,
    directBrailleFormat,
    printText,
    rawAscii,
    directInputText,
    cursorPos.line,
    cursorPos.col,
    currentPage,
    docBookmarks.length,
  ]);

  const handleAddBookmark = useCallback(
    (label: string, note: string) => {
      const sourceText = editorMode === 'braille' ? directInputText : printText;
      const idx = Math.max(0, Math.min(savedCursorIndexRef.current, sourceText.length));
      const excerpt = extractLineExcerptAt(sourceText, idx);
      const item = addLocalBookmark(activeDocBookmarkKey, {
        label: label.trim() || `Line ${cursorPos.line} · Page ${currentPage}`,
        note: note.trim(),
        cursorIndex: idx,
        line: Math.max(1, cursorPos.line),
        col: Math.max(1, cursorPos.col),
        page: Math.max(1, currentPage),
        excerpt,
        syncedToCloud: Boolean(cloudUser && activeCloudDocId),
      });
      setDocBookmarks(getDocumentBookmarks(activeDocBookmarkKey));
      audioFeedback.playDotClick(5);
      screenReader.announce(
        `Saved bookmark "${item.label}" at line ${item.line}, page ${item.page}.`,
        'assertive'
      );
      if (cloudUser && activeCloudDocId) {
        void saveCloudBookmark(cloudUser, activeCloudDocId, item).catch(() => {
          // Local bookmark preserved
        });
      }
    },
    [editorMode, directInputText, printText, activeDocBookmarkKey, cursorPos.line, cursorPos.col, currentPage, cloudUser, activeCloudDocId]
  );

  const handleQuickDropBookmark = useCallback(() => {
    if (!hasActiveDocument) return;
    handleAddBookmark(`Line ${cursorPos.line} · Page ${currentPage}`, '');
  }, [hasActiveDocument, cursorPos.line, currentPage, handleAddBookmark]);

  const handleUpdateBookmark = useCallback(
    (bookmarkId: string, label: string, note: string) => {
      const updated = updateLocalBookmark(activeDocBookmarkKey, bookmarkId, { label, note });
      setDocBookmarks(getDocumentBookmarks(activeDocBookmarkKey));
      screenReader.announce(`Updated bookmark "${label}".`, 'polite');
      if (updated && cloudUser && activeCloudDocId) {
        void saveCloudBookmark(cloudUser, activeCloudDocId, updated).catch(() => {
          // Ignore transient sync error
        });
      }
    },
    [activeDocBookmarkKey, cloudUser, activeCloudDocId]
  );

  const handleDeleteBookmark = useCallback(
    (bookmarkId: string) => {
      const nextList = removeLocalBookmark(activeDocBookmarkKey, bookmarkId);
      setDocBookmarks(nextList);
      screenReader.announce('Bookmark removed.', 'polite');
      if (cloudUser && activeCloudDocId) {
        void deleteCloudBookmark(cloudUser, activeCloudDocId, bookmarkId, nextList.length).catch(() => {
          // Ignore transient sync error
        });
      }
    },
    [activeDocBookmarkKey, cloudUser, activeCloudDocId]
  );

  const handleToggleAutoCloudSync = useCallback((enabled: boolean) => {
    setAutoCloudSync(enabled);
    try {
      localStorage.setItem('sbraille_auto_cloud_sync', String(enabled));
    } catch {
      // Ignore storage error
    }
    screenReader.announce(
      enabled ? 'Automatic cloud sync enabled.' : 'Automatic cloud sync paused. Manual save remains available.',
      'polite'
    );
  }, []);

  const refreshGoogleDriveFolder = useCallback(async (tokenOverride?: string) => {
    const token = tokenOverride || getGoogleDriveAccessToken();
    if (!token) {
      setDriveFolder(null);
      setDriveFiles([]);
      return;
    }
    setDriveLoading(true);
    setDriveError(null);
    try {
      const folder = await ensureSBrailleDriveFolder(token);
      setDriveFolder(folder);
      const files = await listSBrailleDriveFiles(token, folder.folderId);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearGoogleDriveAccessToken();
        setDriveFolder(null);
        setDriveFiles([]);
      }
      const msg = err instanceof Error ? err.message : 'Unable to access Google Drive SBraille folder.';
      setDriveError(msg);
      throw err;
    } finally {
      setDriveLoading(false);
    }
  }, []);

  const handleConnectGoogleDrive = useCallback(async () => {
    setDriveBusy(true);
    setDriveError(null);
    try {
      const { user, accessToken } = await connectGoogleDriveAccount();
      setCloudUser(user);
      const folder = await ensureSBrailleDriveFolder(accessToken);
      setDriveFolder(folder);
      const files = await listSBrailleDriveFiles(accessToken, folder.folderId);
      setDriveFiles(files);
      screenReader.announce(
        `Google Drive connected. Your ${folder.folderName} folder is ready.`,
        'assertive'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not connect Google Drive.';
      setDriveError(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setDriveBusy(false);
    }
  }, []);

  const handleSaveCurrentToDrive = useCallback(
    async (overwriteFileId?: string) => {
      const token = getGoogleDriveAccessToken();
      if (!token) {
        await handleConnectGoogleDrive();
        return;
      }
      setDriveBusy(true);
      setDriveError(null);
      try {
        const folder = driveFolder || (await ensureSBrailleDriveFolder(token));
        setDriveFolder(folder);
        const safeBase = (documentTitle || 'Untitled_Braille_Book')
          .replace(/[<>:"/\\|?*]/g, '_')
          .trim() || 'Untitled_Braille_Book';
        const filename = `${safeBase}.sbraille.json`;
        const content = JSON.stringify(
          {
            format: 'sbraille-document-v1',
            title: documentTitle || 'Untitled_Braille_Book',
            editorMode,
            tableId,
            printText,
            rawAscii,
            directInputText,
            directBrailleFormat,
            savedAt: new Date().toISOString(),
          },
          null,
          2
        );
        await saveDocumentToDriveFolder(
          token,
          folder.folderId,
          filename,
          content,
          'application/json',
          overwriteFileId
        );
        const files = await listSBrailleDriveFiles(token, folder.folderId);
        setDriveFiles(files);
        screenReader.announce(
          overwriteFileId
            ? `Updated ${filename} in your Google Drive SBraille folder.`
            : `Saved ${filename} to your Google Drive SBraille folder.`,
          'assertive'
        );
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearGoogleDriveAccessToken();
          setDriveFolder(null);
        }
        const msg = err instanceof Error ? err.message : 'Could not save file to Google Drive.';
        setDriveError(msg);
        screenReader.announce(msg, 'assertive');
      } finally {
        setDriveBusy(false);
      }
    },
    [
      driveFolder,
      documentTitle,
      editorMode,
      tableId,
      printText,
      rawAscii,
      directInputText,
      directBrailleFormat,
      handleConnectGoogleDrive,
    ]
  );

  const handleOpenDriveFile = useCallback(
    async (file: DriveFileRecord) => {
      const token = getGoogleDriveAccessToken();
      if (!token) {
        setDriveError('Please connect Google Drive first to open this file.');
        return;
      }
      setDriveBusy(true);
      setDriveError(null);
      try {
        const text = await downloadDriveFileText(token, file.id);
        let loaded = false;
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const parsed = JSON.parse(text) as {
              title?: string;
              editorMode?: 'print' | 'braille';
              tableId?: LiblouisTableId;
              printText?: string;
              rawAscii?: string;
              directInputText?: string;
              directBrailleFormat?: 'unicode' | 'ascii';
            };
            if (typeof parsed.printText === 'string' || typeof parsed.rawAscii === 'string' || typeof parsed.directInputText === 'string') {
              const nextTable: LiblouisTableId =
                parsed.tableId && getAllAvailableTables().some((t) => t.id === parsed.tableId)
                  ? parsed.tableId
                  : tableId;
              const nextFormat = parsed.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode';
              const nextAscii =
                parsed.rawAscii ||
                (parsed.printText ? translateTextToAsciiBraille(parsed.printText, nextTable) : '');
              const nextDirect =
                parsed.directInputText ||
                (nextFormat === 'ascii' ? nextAscii : asciiToUnicodeEditable(nextAscii));
              setDocumentTitle(parsed.title || file.name.replace(/\.sbraille\.json$/i, ''));
              setTableId(nextTable);
              setPrintText(parsed.printText || '');
              setRawAscii(nextAscii);
              setDirectBrailleFormat(nextFormat);
              setDirectInputText(nextDirect);
              setEditorMode(parsed.editorMode === 'braille' ? 'braille' : 'print');
              setHasActiveDocument(true);
              setActiveWindow('workspace');
              loaded = true;
            }
          } catch {
            // Fall through to plain text open
          }
        }
        if (!loaded) {
          setDocumentTitle(file.name.replace(/\.[a-z0-9]+$/i, '') || 'Drive_Document');
          setPrintText(text);
          setRawAscii(translateTextToAsciiBraille(text, tableId));
          setEditorMode('print');
          setHasActiveDocument(true);
          setActiveWindow('workspace');
        }
        screenReader.announce(`Opened ${file.name} from your Google Drive SBraille folder.`, 'assertive');
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearGoogleDriveAccessToken();
          setDriveFolder(null);
        }
        const msg = err instanceof Error ? err.message : 'Could not open file from Google Drive.';
        setDriveError(msg);
        screenReader.announce(msg, 'assertive');
      } finally {
        setDriveBusy(false);
      }
    },
    [tableId]
  );

  const handleDeleteDriveFile = useCallback(
    async (fileId: string) => {
      const token = getGoogleDriveAccessToken();
      if (!token) return;
      setDriveBusy(true);
      setDriveError(null);
      try {
        await deleteDriveFile(token, fileId);
        setDriveFiles((prev) => prev.filter((f) => f.id !== fileId));
        screenReader.announce('Deleted file from your Google Drive SBraille folder.', 'assertive');
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearGoogleDriveAccessToken();
          setDriveFolder(null);
        }
        const msg = err instanceof Error ? err.message : 'Could not delete file from Google Drive.';
        setDriveError(msg);
        screenReader.announce(msg, 'assertive');
      } finally {
        setDriveBusy(false);
      }
    },
    []
  );

  const handleOpenLocalLibrary = useCallback(async () => {
    const res = await openLocalLibraryFolder();
    screenReader.announce(res.message, 'assertive');
    const status = await getLocalLibraryStatus();
    if (status.mode === 'desktop' && status.folderPath) {
      setLocalLibraryHint(`Saves exports and temporary drafts in ${status.folderPath}.`);
    } else if (status.mode === 'web-linked') {
      setLocalLibraryHint(`Connected to your ${SBRAILLE_LIBRARY_FOLDER_NAME} folder for exports and temporary drafts.`);
    }
  }, []);

  const handleSignInGoogleCloud = useCallback(async () => {
    setCloudSyncError(null);
    const signedIn = await signInWithGoogleForCloudSync();
    setCloudUser(signedIn);
    const driveToken = getGoogleDriveAccessToken();
    if (driveToken) {
      void refreshGoogleDriveFolder(driveToken).catch(() => {
        // Non-blocking: user can reconnect from Cloud Library modal
      });
    }
    screenReader.announce(
      `Signed in to Cloud Document Library as ${signedIn.displayName || signedIn.email || 'your Google account'}. Creating your SBraille folder in Google Drive.`,
      'assertive'
    );
  }, [refreshGoogleDriveFolder]);

  const handleSignOutGoogleCloud = useCallback(async () => {
    await signOutFromCloudSync();
    clearGoogleDriveAccessToken();
    setCloudUser(null);
    setCloudDocs([]);
    setActiveCloudDocId(null);
    setDriveFolder(null);
    setDriveFiles([]);
    setDriveError(null);
    screenReader.announce('Signed out from Cloud Document Library and Google Drive. Local drafts remain on this device.', 'assertive');
  }, []);

  const handleSaveCurrentToCloud = useCallback(
    async (asNewCopy = false) => {
      if (!cloudUser) return;
      setCloudSyncing(true);
      setCloudSyncError(null);
      try {
        const targetId = asNewCopy ? null : activeCloudDocId;
        const wordCount = printText.trim().length > 0 ? printText.trim().split(/\s+/).length : 0;
        const savedId = await saveDocumentToCloud(cloudUser, {
          docId: targetId,
          title: documentTitle || 'Untitled_Braille_Book',
          editorMode,
          tableId,
          printText,
          rawAscii,
          directInputText,
          directBrailleFormat,
          wordCount,
          cellCount: rawAscii.length,
          lastCursorIndex: Math.max(0, savedCursorIndexRef.current),
          lastLine: Math.max(1, cursorPos.line),
          lastCol: Math.max(1, cursorPos.col),
          lastPage: Math.max(1, currentPage),
          bookmarksCount: docBookmarks.length,
        });

        setActiveCloudDocId(savedId);
        lastCloudContentHashRef.current = `${savedId}|${documentTitle}|${editorMode}|${tableId}|${directBrailleFormat}|${printText.length}:${printText.slice(0, 64)}:${printText.slice(-64)}|${rawAscii.length}:${rawAscii.slice(0, 64)}:${rawAscii.slice(-64)}|${directInputText.length}`;
        lastCloudResumeHashRef.current = `${savedId}|${Math.max(0, savedCursorIndexRef.current)}|${cursorPos.line}|${cursorPos.col}|${currentPage}`;

        // Migrate any local bookmarks to the new cloud document key and upload to Firestore
        const newDocKey = makeDocumentBookmarkKey(documentTitle, savedId);
        if (docBookmarks.length > 0) {
          const syncedList = docBookmarks.map((b) => ({
            ...b,
            docKey: newDocKey,
            syncedToCloud: true,
          }));
          saveDocumentBookmarks(newDocKey, syncedList);
          setDocBookmarks(syncedList);
          for (const bm of syncedList) {
            await saveCloudBookmark(cloudUser, savedId, bm);
          }
        }

        audioFeedback.playDotClick(6);
        screenReader.announce(
          asNewCopy
            ? `Saved a new copy of ${documentTitle} to your Cloud Library.`
            : `Synced ${documentTitle} to your Cloud Library.`,
          'assertive'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save to Cloud Library.';
        setCloudSyncError(msg);
        throw err;
      } finally {
        setCloudSyncing(false);
      }
    },
    [
      cloudUser,
      activeCloudDocId,
      documentTitle,
      editorMode,
      tableId,
      printText,
      rawAscii,
      directInputText,
      directBrailleFormat,
      cursorPos.line,
      cursorPos.col,
      currentPage,
      docBookmarks,
    ]
  );

  const handleOpenCloudDocument = useCallback(
    async (docRecord: CloudBrailleDocumentRecord) => {
      const nextTable: LiblouisTableId = getAllAvailableTables().some((t) => t.id === docRecord.tableId)
        ? docRecord.tableId
        : tableId;
      const nextFormat = docRecord.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode';
      const nextAscii =
        docRecord.rawAscii ||
        (docRecord.printText ? translateTextToAsciiBraille(docRecord.printText, nextTable) : '');
      const nextDirect =
        docRecord.directInputText ||
        (nextFormat === 'ascii' ? nextAscii : asciiToUnicodeEditable(nextAscii));

      setDocumentTitle(docRecord.title);
      setTableId(nextTable);
      setPrintText(docRecord.printText);
      setRawAscii(nextAscii);
      setDirectBrailleFormat(nextFormat);
      setDirectInputText(nextDirect);
      setEditorMode(docRecord.editorMode);
      setIsManualSixKeyDocument(docRecord.editorMode === 'braille');
      setActiveCloudDocId(docRecord.id);
      setHasActiveDocument(true);

      const docKey = makeDocumentBookmarkKey(docRecord.title, docRecord.id);
      const sourceText = docRecord.editorMode === 'braille' ? nextDirect : docRecord.printText;
      const safeIdx = Math.max(0, Math.min(docRecord.lastCursorIndex || 0, sourceText.length));
      const safeLine = Math.max(1, docRecord.lastLine || 1);
      const safeCol = Math.max(1, docRecord.lastCol || 1);
      const safePage = isFreePersonalPlanUser ? 1 : Math.max(1, docRecord.lastPage || 1);

      savedCursorIndexRef.current = safeIdx;
      setCursorPos({ line: safeLine, col: safeCol });
      setCurrentPage(safePage);

      lastCloudContentHashRef.current = `${docRecord.id}|${docRecord.title}|${docRecord.editorMode}|${nextTable}|${nextFormat}|${docRecord.printText.length}:${docRecord.printText.slice(0, 64)}:${docRecord.printText.slice(-64)}|${nextAscii.length}:${nextAscii.slice(0, 64)}:${nextAscii.slice(-64)}|${nextDirect.length}`;
      lastCloudResumeHashRef.current = `${docRecord.id}|${safeIdx}|${safeLine}|${safeCol}|${safePage}`;

      if (safeIdx > 0 || safeLine > 1 || safePage > 1) {
        const checkpoint: ResumeCheckpoint = {
          docKey,
          title: docRecord.title,
          cursorIndex: safeIdx,
          line: safeLine,
          col: safeCol,
          page: safePage,
          excerpt: extractLineExcerptAt(sourceText, safeIdx),
          updatedAt: docRecord.updatedAtMs || Date.now(),
        };
        saveResumeCheckpoint(checkpoint);
        setResumeBanner(checkpoint);
      } else {
        setResumeBanner(null);
      }

      if (cloudUser) {
        try {
          const cloudBms = await fetchCloudBookmarks(cloudUser, docRecord.id, docKey);
          saveDocumentBookmarks(docKey, cloudBms);
          setDocBookmarks(cloudBms);
        } catch {
          setDocBookmarks(getDocumentBookmarks(docKey));
        }
      }

      setCloudLibraryOpen(false);
      setMenuOpen(false);
      setWorkspaceMenuOpen(false);
      setActiveWindow('workspace');
      requestAnimationFrame(() => {
        if (editorTextareaRef.current) {
          editorTextareaRef.current.focus();
          editorTextareaRef.current.setSelectionRange(safeIdx, safeIdx);
        }
      });
      screenReader.announce(
        `Opened ${docRecord.title} from Cloud Library. Resumed at line ${safeLine}, column ${safeCol}, page ${safePage}.`,
        'assertive'
      );
    },
    [tableId, cloudUser, isFreePersonalPlanUser]
  );

  const handleRenameCloudDocument = useCallback(
    async (docId: string, nextTitle: string) => {
      if (!cloudUser) return;
      await renameCloudDocument(cloudUser, docId, nextTitle);
      if (activeCloudDocId === docId) {
        setDocumentTitle(nextTitle);
      }
      screenReader.announce(`Renamed cloud document to ${nextTitle}.`, 'polite');
    },
    [cloudUser, activeCloudDocId]
  );

  const handleDeleteCloudDocument = useCallback(
    async (docId: string) => {
      if (!cloudUser) return;
      await deleteCloudDocument(cloudUser, docId);
      if (activeCloudDocId === docId) {
        setActiveCloudDocId(null);
      }
      screenReader.announce('Deleted document from Cloud Library.', 'polite');
    },
    [cloudUser, activeCloudDocId]
  );

  // Move focus into Menu drawer when opened, trap Tab inside, and restore focus on close
  useEffect(() => {
    if (!menuOpen) return;
    prevMenuFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = setTimeout(() => menuCloseBtnRef.current?.focus(), 40);
    const handleTrapTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !menuNavRef.current) return;
      const focusables = Array.from(
        menuNavRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleTrapTab);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', handleTrapTab);
      const prev = prevMenuFocusRef.current;
      prevMenuFocusRef.current = null;
      if (prev && prev.isConnected) {
        window.setTimeout(() => prev.focus(), 0);
      }
    };
  }, [menuOpen]);

  const syncFromAscii = useCallback((nextAscii: string, format: 'unicode' | 'ascii' = directBrailleFormat) => {
    setRawAscii(nextAscii);
    setDirectInputText(format === 'ascii' ? nextAscii : asciiToUnicodeEditable(nextAscii));
  }, [directBrailleFormat]);

  // Active cells-per-line limit for the 5-cell remaining Perkins margin bell
  const activeLineCellLimit = useMemo(() => {
    const bdConfig = settings.brailleDisplay || DEFAULT_BRAILLE_DISPLAY_CONFIG;
    if (bdConfig.displaySource === 'embosser-layout') {
      return Math.max(10, settings.charsPerLine - Math.max(0, settings.margins.right));
    }
    const model = getBrailleDisplayModel(bdConfig.modelId);
    const strip = getBrailleStripLayout(model, bdConfig);
    return Math.max(10, strip.contentCells);
  }, [settings]);

  const checkAndRingMarginBell = useCallback(
    (prevLineCells: number, nextLineCells: number) => {
      if (nextLineCells <= prevLineCells) return;
      const snd = audioFeedback.getSettings();
      if (!snd.enabled || snd.pack === 'off' || !snd.marginBellEnabled) return;
      const limit = activeLineCellLimit;
      const warnBefore = Math.min(limit - 1, Math.max(1, snd.marginBellCellsBeforeEnd));
      const bellColumn = limit - warnBefore; // e.g., 32 - 5 = 27 (5 cells remaining!)
      if (bellColumn <= 0) return;

      const prevMod = prevLineCells > 0 ? ((prevLineCells - 1) % limit) + 1 : 0;
      const nextMod = nextLineCells > 0 ? ((nextLineCells - 1) % limit) + 1 : 0;
      const prevWrapSegment = prevLineCells > 0 ? Math.floor((prevLineCells - 1) / limit) : 0;
      const nextWrapSegment = nextLineCells > 0 ? Math.floor((nextLineCells - 1) / limit) : 0;

      const crossedThreshold =
        (prevWrapSegment === nextWrapSegment && prevMod < bellColumn && nextMod >= bellColumn) ||
        (nextWrapSegment > prevWrapSegment && nextMod >= bellColumn);

      if (crossedThreshold) {
        setTimeout(() => {
          audioFeedback.playMarginBell();
        }, 35);
      }
    },
    [activeLineCellLimit]
  );

  // Cursor-aware cell insertion helpers for Perkins / All 64 Cells / HW Perkins
  const updateCursorLineColFromText = useCallback((text: string, index: number) => {
    const safeIdx = Math.max(0, Math.min(text.length, index));
    savedCursorIndexRef.current = safeIdx;
    const before = text.slice(0, safeIdx);
    const lines = before.split('\n');
    setCursorPos({
      line: lines.length,
      col: lines[lines.length - 1].length + 1
    });
  }, []);

  const insertAtCursor = useCallback((asciiChar: string) => {
    lastUserEditAtRef.current = Date.now();
    setIsManualSixKeyDocument(true);
    const el = editorTextareaRef.current;
    const isDirectUnicode = editorMode === 'braille' && directBrailleFormat === 'unicode';
    const charForEditor = isDirectUnicode ? asciiToUnicodeEditable(asciiChar) : asciiChar;

    if (activeWindow === 'workspace' && editorMode === 'braille') {
      const prev = directInputTextRef.current;
      const useTextareaSelection = el && document.activeElement === el && el.selectionStart !== null;
      const start = useTextareaSelection ? el.selectionStart : savedCursorIndexRef.current;
      const end = useTextareaSelection && el.selectionEnd !== null ? el.selectionEnd : start;
      const clampedStart = Math.max(0, Math.min(prev.length, start));
      const clampedEnd = Math.max(clampedStart, Math.min(prev.length, end));
      const nextText = prev.slice(0, clampedStart) + charForEditor + prev.slice(clampedEnd);
      const nextPos = clampedStart + charForEditor.length;

      directInputTextRef.current = nextText;
      savedCursorIndexRef.current = nextPos;

      if (asciiChar !== '\n') {
        const prevLineLen = Array.from(prev.slice(0, clampedStart).split('\n').pop() || '').length;
        const nextLineLen = Array.from(nextText.slice(0, nextPos).split('\n').pop() || '').length;
        checkAndRingMarginBell(prevLineLen, nextLineLen);
      }

      const nextAscii = unicodeToAscii(nextText);
      rawAsciiRef.current = nextAscii;
      setDirectInputText(nextText);
      setRawAscii(nextAscii);
      updateCursorLineColFromText(nextText, nextPos);
      if (useTextareaSelection) {
        requestAnimationFrame(() => {
          if (editorTextareaRef.current && document.activeElement === editorTextareaRef.current) {
            editorTextareaRef.current.setSelectionRange(nextPos, nextPos);
          }
        });
      }
    } else {
      const prev = rawAsciiRef.current;
      const next = prev + asciiChar;
      rawAsciiRef.current = next;
      const nextDirect = directBrailleFormat === 'ascii' ? next : asciiToUnicodeEditable(next);
      directInputTextRef.current = nextDirect;
      savedCursorIndexRef.current = nextDirect.length;

      if (asciiChar !== '\n') {
        const prevLineLen = Array.from(prev.split('\n').pop() || '').length;
        const nextLineLen = Array.from(next.split('\n').pop() || '').length;
        checkAndRingMarginBell(prevLineLen, nextLineLen);
      }
      setRawAscii(next);
      setDirectInputText(nextDirect);
    }
    setInspectedCellAtCursor({ char: asciiToUnicode(asciiChar), desc: describeCellForTable(asciiChar, tableId) });
  }, [activeWindow, editorMode, directBrailleFormat, tableId, updateCursorLineColFromText, checkAndRingMarginBell]);

  const backspaceAtCursor = useCallback(() => {
    const el = editorTextareaRef.current;
    if (activeWindow === 'workspace' && editorMode === 'braille') {
      const prev = directInputTextRef.current;
      const useTextareaSelection = el && document.activeElement === el && el.selectionStart !== null;
      const start = useTextareaSelection ? el.selectionStart : savedCursorIndexRef.current;
      const end = useTextareaSelection && el.selectionEnd !== null ? el.selectionEnd : start;
      const clampedStart = Math.max(0, Math.min(prev.length, start));
      const clampedEnd = Math.max(clampedStart, Math.min(prev.length, end));
      let nextText = prev;
      let nextPos = clampedStart;

      if (clampedStart !== clampedEnd) {
        nextText = prev.slice(0, clampedStart) + prev.slice(clampedEnd);
        nextPos = clampedStart;
      } else if (clampedStart > 0) {
        nextPos = clampedStart - 1;
        nextText = prev.slice(0, nextPos) + prev.slice(clampedStart);
      } else {
        return;
      }

      directInputTextRef.current = nextText;
      savedCursorIndexRef.current = nextPos;
      const nextAscii = unicodeToAscii(nextText);
      rawAsciiRef.current = nextAscii;
      setDirectInputText(nextText);
      setRawAscii(nextAscii);
      updateCursorLineColFromText(nextText, nextPos);
      if (useTextareaSelection) {
        requestAnimationFrame(() => {
          if (editorTextareaRef.current && document.activeElement === editorTextareaRef.current) {
            editorTextareaRef.current.setSelectionRange(nextPos, nextPos);
          }
        });
      }
    } else {
      const prev = rawAsciiRef.current;
      if (prev.length === 0) return;
      const next = prev.slice(0, -1);
      rawAsciiRef.current = next;
      const nextDirect = directBrailleFormat === 'ascii' ? next : asciiToUnicodeEditable(next);
      directInputTextRef.current = nextDirect;
      savedCursorIndexRef.current = nextDirect.length;
      setRawAscii(next);
      setDirectInputText(nextDirect);
    }
  }, [activeWindow, editorMode, directBrailleFormat, updateCursorLineColFromText]);

  const moveCursorBy = useCallback((delta: number) => {
    const el = editorTextareaRef.current;
    const currentText = editorMode === 'braille' ? directInputText : printText;
    const basePos = el && document.activeElement === el && el.selectionStart !== null ? el.selectionStart : savedCursorIndexRef.current;
    const nextPos = Math.max(0, Math.min(currentText.length, basePos + delta));
    savedCursorIndexRef.current = nextPos;
    updateCursorLineColFromText(currentText, nextPos);
    if (el && !quietPerkinsPad) {
      el.focus();
      requestAnimationFrame(() => {
        el.setSelectionRange(nextPos, nextPos);
      });
    }
    const ch = currentText[nextPos] || ' ';
    if (editorMode === 'braille') {
      const desc = describeCellForTable(ch, tableId);
      setInspectedCellAtCursor({ char: ch, desc });
      if (quietPerkinsPad) {
        setPadNavAnnouncement(desc);
      } else {
        screenReader.announce(`Cursor at ${desc}`, 'polite');
      }
    } else {
      screenReader.announce(ch === ' ' ? 'Space' : ch === '\n' ? 'New line' : `Character ${ch}`, 'polite');
    }
  }, [editorMode, directInputText, printText, tableId, quietPerkinsPad, updateCursorLineColFromText]);

  // Initialize hardware Perkins handler
  useEffect(() => {
    extHandlerRef.current = new ExternalKeyboardHandler(
      extConfig,
      (asciiChar) => insertAtCursor(asciiChar),
      () => backspaceAtCursor(),
      () => insertAtCursor('\n'),
      (dots) => setActiveChordDots(dots)
    );
  }, [extConfig, insertAtCursor, backspaceAtCursor]);

  // Navigation between windows (only one window active at a time) with user feature & personal-use limit enforcement
  const navigateToWindow = useCallback((win: AppWindowId, announceLabel?: string, requestedTableView?: 'browse' | 'customise') => {
    if (activeAccountUser) {
      if (win === 'emboss' && !activeAccountUser.features.allowHardwareEmbossing) {
        openProFeaturePrompt(
          'Direct Hardware Embossing',
          'Direct Hardware Embossing is a paid SBraille Pro feature on your current profile. Explore our Annual Pro Plans or Pay-As-You-Go Book Conversion to pick whichever option suits you best.'
        );
        return;
      }

      if (
        win === 'tables' &&
        (requestedTableView === 'customise' || tablesInitialView === 'customise') &&
        !activeAccountUser.features.allowCustomTables
      ) {
        openProFeaturePrompt(
          'Custom Braille Table Editor',
          'Editing and customizing Braille translation tables is a paid SBraille Pro feature. On the Free Personal Edition, you can still switch freely between all 312 built-in Braille tables—whenever you need custom dot rules, choose an SBraille Pro plan that fits your work.'
        );
        return;
      }

      if (win === 'export' && !activeAccountUser.features.allowSaveExport) {
        openProFeaturePrompt(
          'Document Save & Export',
          'Saving and exporting documents is a paid SBraille Pro feature on your current profile. Explore our Pro plans to find the option that suits you best.'
        );
        return;
      }
    }

    if (win === 'tables' || win === 'settings' || win === 'guide') {
      if (activeWindow !== 'tables' && activeWindow !== 'settings' && activeWindow !== 'guide') {
        setReturnWindow(activeWindow);
      }
    }
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setActiveWindow(win);
    if (announceLabel) {
      screenReader.announce(announceLabel, 'polite');
    }
  }, [activeWindow, activeAccountUser, tablesInitialView]);

  const pushUndoSnapshot = useCallback(() => {
    const stack = undoStackRef.current;
    const last = stack[stack.length - 1];
    if (
      last &&
      last.printText === printText &&
      last.rawAscii === rawAscii &&
      last.directInputText === directInputText
    ) {
      return;
    }
    stack.push({ printText, rawAscii, directInputText });
    if (stack.length > 40) stack.shift();
    redoStackRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }, [printText, rawAscii, directInputText]);

  const handleUndoLastEdit = useCallback(() => {
    const prev = undoStackRef.current.pop();
    if (!prev) {
      setCanUndo(false);
      screenReader.announce('Nothing to undo', 'polite');
      return;
    }
    redoStackRef.current.push({ printText, rawAscii, directInputText });
    if (redoStackRef.current.length > 40) redoStackRef.current.shift();
    setPrintText(prev.printText);
    setRawAscii(prev.rawAscii);
    setDirectInputText(prev.directInputText);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
    screenReader.announce('Undid last edit', 'assertive');
  }, [printText, rawAscii, directInputText]);

  const handleRedoLastEdit = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) {
      setCanRedo(false);
      screenReader.announce('Nothing to redo', 'polite');
      return;
    }
    undoStackRef.current.push({ printText, rawAscii, directInputText });
    setPrintText(next.printText);
    setRawAscii(next.rawAscii);
    setDirectInputText(next.directInputText);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
    screenReader.announce('Redid edit', 'assertive');
  }, [printText, rawAscii, directInputText]);

  const handleJumpToLine = useCallback((lineNumber: number) => {
    const text = editorMode === 'braille' ? directInputText : printText;
    const lines = text.split('\n');
    const clampedLine = Math.max(1, Math.min(lines.length, lineNumber));
    let charIdx = 0;
    for (let i = 0; i < clampedLine - 1; i++) {
      charIdx += lines[i].length + 1;
    }
    savedCursorIndexRef.current = charIdx;
    setCursorPos({ line: clampedLine, col: 1 });
    window.setTimeout(() => {
      if (editorTextareaRef.current) {
        editorTextareaRef.current.focus();
        editorTextareaRef.current.setSelectionRange(charIdx, charIdx);
      }
    }, 15);
    const preview = (lines[clampedLine - 1] || '').trim().slice(0, 60);
    screenReader.announce(
      preview ? `Line ${clampedLine}: ${preview}` : `Line ${clampedLine}, blank line`,
      'assertive'
    );
  }, [editorMode, directInputText, printText]);

  const handleSpeakCurrentLine = useCallback(() => {
    const text = editorMode === 'braille' ? directInputText : printText;
    const lines = text.split('\n');
    const lineIdx = Math.max(0, Math.min(lines.length - 1, (cursorPos.line || 1) - 1));
    const lineContent = (lines[lineIdx] || '').trim();
    if (!lineContent) {
      screenReader.announce(`Line ${lineIdx + 1} is blank`, 'assertive');
      return;
    }
    if (editorMode === 'braille') {
      const ascii = directBrailleFormat === 'unicode' ? unicodeToAscii(lineContent) : lineContent;
      const printBack = backTranslateBrailleToText(ascii, tableId);
      screenReader.announce(
        printBack ? `Line ${lineIdx + 1}: ${printBack}` : `Line ${lineIdx + 1}: ${lineContent}`,
        'assertive'
      );
    } else {
      screenReader.announce(`Line ${lineIdx + 1}: ${lineContent}`, 'assertive');
    }
  }, [editorMode, directInputText, printText, cursorPos.line, directBrailleFormat, tableId]);

  const handleSpeakCursorCellDots = useCallback(() => {
    if (inspectedCellAtCursor) {
      screenReader.announce(
        `Cursor cell: ${inspectedCellAtCursor.char}, ${inspectedCellAtCursor.desc}`,
        'assertive'
      );
      return;
    }
    const text = editorMode === 'braille' ? directInputText : rawAscii;
    const idx = Math.max(0, Math.min(text.length - 1, (savedCursorIndexRef.current || 0)));
    const ch = text[idx] || '';
    if (!ch || ch === ' ' || ch === '\n') {
      screenReader.announce(ch === '\n' ? 'End of line' : 'Blank space cell', 'assertive');
      return;
    }
    const asciiChar = editorMode === 'braille' && directBrailleFormat === 'unicode' ? unicodeToAscii(ch) : ch;
    const desc = describeCellForTable(asciiChar, tableId);
    screenReader.announce(`Cursor cell: ${ch}, ${desc}`, 'assertive');
  }, [inspectedCellAtCursor, editorMode, directInputText, rawAscii, directBrailleFormat, tableId]);

  // Windows desktop integration: sync window title, dirty close guard, and handle Explorer double-click files
  useEffect(() => {
    const desk = typeof window !== 'undefined' ? window.sbrailleDesktop : undefined;
    if (!desk?.isDesktop) return;
    const dirty = saveStatus === 'saving';
    desk.setDirtyState(dirty);
    const titleLabel = hasActiveDocument
      ? `${dirty ? '* ' : ''}${documentTitle || 'Untitled_Braille_Book'} — SBraille v1.0`
      : 'SBraille — Version 1.0';
    desk.setWindowTitle(titleLabel);
  }, [hasActiveDocument, documentTitle, saveStatus]);

  const applyDesktopOpenedFile = useCallback(
    (payload: { ok: boolean; name?: string; ext?: string; content?: string } | null, sourceLabel = 'Windows Explorer') => {
      if (!payload?.ok || typeof payload.content !== 'string') return;
      const baseName = (payload.name || 'Imported_Document').replace(/\.[^.]+$/, '');
      const ext = (payload.ext || '').toLowerCase();
      const isBrailleExt = ext === '.brf' || ext === '.brl' || ext === '.btf' || ext === '.bse';
      setDocumentTitle(baseName);
      setActiveCloudDocId(null);
      setResumeBanner(null);
      setCurrentPage(1);
      setCursorPos({ line: 1, col: 1 });
      savedCursorIndexRef.current = 0;
      if (isBrailleExt) {
        const parsed = parseImportedBrf(payload.content);
        const ascii = parsed.asciiContent || payload.content;
        setEditorMode('braille');
        setDirectBrailleFormat('unicode');
        setRawAscii(ascii);
        setDirectInputText(asciiToUnicodeEditable(ascii));
        setPrintText(backTranslateBrailleToText(ascii, tableId));
      } else {
        setEditorMode('print');
        setPrintText(payload.content);
        const ascii = translateTextToAsciiBraille(payload.content, tableId);
        setRawAscii(ascii);
        setDirectInputText(asciiToUnicodeEditable(ascii));
      }
      setHasActiveDocument(true);
      setActiveWindow('workspace');
      screenReader.announce(`Opened ${payload.name || baseName} from ${sourceLabel}`, 'assertive');
    },
    [tableId]
  );

  const refreshRecentDesktopFiles = useCallback(async () => {
    const desk = typeof window !== 'undefined' ? window.sbrailleDesktop : undefined;
    if (!desk?.isDesktop || typeof desk.getRecentFiles !== 'function') return;
    try {
      const list = await desk.getRecentFiles();
      if (Array.isArray(list)) setRecentDesktopFiles(list);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    const desk = typeof window !== 'undefined' ? window.sbrailleDesktop : undefined;
    if (!desk?.isDesktop) return;
    const handlePayload = (payload: { ok: boolean; name?: string; ext?: string; content?: string } | null) => {
      applyDesktopOpenedFile(payload, 'Windows Explorer');
      void refreshRecentDesktopFiles();
    };
    void desk.consumePendingOpenFile().then(handlePayload);
    void refreshRecentDesktopFiles();
    return desk.onOpenFile(handlePayload);
  }, [applyDesktopOpenedFile, refreshRecentDesktopFiles]);

  const handleOpenRecentDesktopFile = useCallback(async (filePath: string) => {
    const desk = typeof window !== 'undefined' ? window.sbrailleDesktop : undefined;
    if (!desk?.openRecentFile) return;
    const res = await desk.openRecentFile(filePath);
    if (res?.ok) {
      applyDesktopOpenedFile(res, 'Recent Files');
      void refreshRecentDesktopFiles();
    } else {
      screenReader.announce(res?.error || 'Could not open this recent file.', 'assertive');
    }
  }, [applyDesktopOpenedFile, refreshRecentDesktopFiles]);

  const handleClearRecentDesktopFiles = useCallback(async () => {
    const desk = typeof window !== 'undefined' ? window.sbrailleDesktop : undefined;
    if (!desk?.clearRecentFiles) return;
    await desk.clearRecentFiles();
    setRecentDesktopFiles([]);
    screenReader.announce('Recent files list cleared.', 'polite');
  }, []);

  const handleRestorePreviousFocus = useCallback(() => {
    const target = preMenuFocusRef.current;
    if (target && document.body.contains(target)) {
      target.focus();
      screenReader.announce('Returned to workspace', 'polite');
    } else if (activeWindow === 'workspace' && editorTextareaRef.current) {
      editorTextareaRef.current.focus();
      screenReader.announce('Returned to typing area', 'polite');
    }
  }, [activeWindow]);

  const executeNewBlankDocument = useCallback(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    setDocumentTitle('Untitled_Braille_Book');
    setPrintText('');
    setRawAscii('');
    setDirectInputText('');
    setEditorMode('braille');
    setDirectBrailleFormat('unicode');
    setIsManualSixKeyDocument(true);
    setCurrentPage(1);
    setCursorPos({ line: 1, col: 1 });
    savedCursorIndexRef.current = 0;
    setInspectedCellAtCursor(null);
    setActiveCloudDocId(null);
    setResumeBanner(null);
    setHasActiveDocument(true);
    try {
      sessionStorage.setItem('sbraille_active_workspace_session', 'true');
    } catch {
      // Ignore storage error
    }
    setSaveStatus('ready');
    setLastSavedTime('');
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setConfirmModal(null);
    setActiveWindow('workspace');
    screenReader.announce(
      'New blank Braille document opened in Direct Braille mode. Large Braille display is directly above the typing area. Open Document Options for all tools.',
      'assertive'
    );
    setTimeout(() => workspaceHeadingRef.current?.focus(), 60);
  }, []);

  // Create new blank document (Default: Direct Braille As Typed)
  const handleNewBlankDocument = useCallback((skipConfirm = false) => {
    if (!skipConfirm && hasActiveDocument && (rawAscii.length > 0 || printText.length > 0 || directInputText.length > 0)) {
      setMenuOpen(false);
      setConfirmModal({
        title: 'Start a New Blank Document?',
        message: 'Your current workspace text will be replaced with an empty Braille document. You can also save or export first.',
        primaryLabel: 'Start New Blank Document',
        primaryTone: 'amber',
        onPrimary: () => executeNewBlankDocument()
      });
      setTimeout(() => confirmCancelBtnRef.current?.focus(), 40);
      return;
    }
    executeNewBlankDocument();
  }, [hasActiveDocument, rawAscii.length, printText.length, directInputText.length, executeNewBlankDocument]);

  // Discard Document & Exit Without Saving (clears workspace and removes auto-saved draft)
  const executeDiscardAndExit = useCallback(() => {
    try {
      localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
      sessionStorage.removeItem('sbraille_active_workspace_session');
    } catch {
      // Ignore storage error
    }
    undoStackRef.current = [];
    setCanUndo(false);
    setHasActiveDocument(false);
    setSavedDraft(null);
    setDocumentTitle('Untitled_Braille_Book');
    setPrintText('');
    setRawAscii('');
    setDirectInputText('');
    setCurrentPage(1);
    setCursorPos({ line: 1, col: 1 });
    savedCursorIndexRef.current = 0;
    setInspectedCellAtCursor(null);
    setActiveCloudDocId(null);
    setResumeBanner(null);
    setSaveStatus('ready');
    setLastSavedTime('');
    setPerkinsOpen(false);
    setShowFindBar(false);
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setConfirmModal(null);
    setActiveWindow('home');
    screenReader.announce('Document discarded without saving. Returned to Start Menu.', 'assertive');
  }, []);

  const handleInsertTactileImage = useCallback(
    (payload: {
      unicodeText: string;
      asciiText: string;
      caption: string;
      widthCells: number;
      heightLines: number;
      resolution: '6dot' | '8dot';
    }) => {
      const captionLine = payload.caption ? `[Tactile Image: ${payload.caption}]` : '';
      const rawBlockAscii = captionLine
        ? `${captionLine}\n${payload.asciiText}`
        : payload.asciiText;
      const rawBlockUnicode = captionLine
        ? `${captionLine}\n${payload.unicodeText}`
        : payload.unicodeText;

      // Insert tactile cells directly at the end of the active document and keep Braille dots & ASCII synced
      setRawAscii((prev) => {
        const sep = prev.length > 0 && !prev.endsWith('\n') ? '\n\n' : prev.length > 0 ? '\n' : '';
        return `${prev}${sep}${rawBlockAscii}\n`;
      });

      if (editorMode === 'braille') {
        const chosenBlock = directBrailleFormat === 'ascii' ? rawBlockAscii : rawBlockUnicode;
        setDirectInputText((prev) => {
          const sep = prev.length > 0 && !prev.endsWith('\n') ? '\n\n' : prev.length > 0 ? '\n' : '';
          return `${prev}${sep}${chosenBlock}\n`;
        });
      } else {
        // Switch cleanly to Direct Braille mode so tactile cells stay crisp & unmangled by print translation
        setEditorMode('braille');
        setDirectInputText(() => {
          const sep = rawAscii.length > 0 && !rawAscii.endsWith('\n') ? '\n\n' : rawAscii.length > 0 ? '\n' : '';
          const base = directBrailleFormat === 'ascii' ? rawAscii : asciiToUnicodeEditable(rawAscii);
          const chosenBlock = directBrailleFormat === 'ascii' ? rawBlockAscii : rawBlockUnicode;
          return `${base}${sep}${chosenBlock}\n`;
        });
      }

      setHasActiveDocument(true);
      setSaveStatus('saving');
      screenReader.announce(
        `Inserted ${payload.widthCells} by ${payload.heightLines} tactile image${payload.caption ? `: ${payload.caption}` : ''} into your document.`,
        'assertive'
      );
    },
    [editorMode, directBrailleFormat, rawAscii]
  );

  // Close Document while preserving the auto-saved draft in LocalStorage
  const handleCloseDocumentKeepDraft = useCallback(() => {
    try {
      sessionStorage.removeItem('sbraille_active_workspace_session');
    } catch {
      // Ignore storage error
    }
    setHasActiveDocument(false);
    setPerkinsOpen(false);
    setShowFindBar(false);
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setConfirmModal(null);
    setActiveWindow('home');
    screenReader.announce('Document closed and draft kept safely. Returned to Start Menu.', 'assertive');
  }, []);

  const handleRequestDiscardDocument = useCallback(() => {
    setMenuOpen(false);
    const isEmpty = rawAscii.length === 0 && printText.length === 0 && directInputText.length === 0;
    if (isEmpty) {
      executeDiscardAndExit();
      return;
    }
    setConfirmModal({
      title: 'Discard Document & Exit Without Saving?',
      message: `Choose whether to permanently discard "${documentTitle}" (including its auto-saved draft) and exit to the Start Menu, or close it while keeping the auto-saved draft for later.`,
      primaryLabel: 'Discard & Exit Without Saving',
      primaryTone: 'danger',
      onPrimary: () => executeDiscardAndExit(),
      secondaryLabel: 'Close & Keep Draft',
      onSecondary: () => handleCloseDocumentKeepDraft()
    });
    setTimeout(() => confirmCancelBtnRef.current?.focus(), 40);
  }, [rawAscii.length, printText.length, directInputText.length, documentTitle, executeDiscardAndExit, handleCloseDocumentKeepDraft]);

  // Track unsaved Settings / Wizard state & active Embossing state for safe Exit SBraille checks
  const handleSettingsDirtyChange = useCallback((dirty: boolean, saveNow: () => void) => {
    hasUnsavedSettingsRef.current = dirty;
    savePendingSettingsRef.current = saveNow;
  }, []);

  const handleEmbossingStateChange = useCallback((active: boolean, abortNow: () => void) => {
    isEmbossingActiveRef.current = active;
    abortEmbossRef.current = abortNow;
  }, []);

  // Hold browser tab unload while the recorded "Allah Hafiz" announcement is actively playing
  useEffect(() => {
    if (exitState.stage !== 'playing-farewell') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isFarewellHoldingRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [exitState.stage]);

  // Plays rotating natural recorded "Allah Hafiz" voice + gentle closing music, strictly holds exit
  // until the entire announcement finishes playing, then closes SBraille cleanly.
  const executeFarewellAndExit = useCallback(async () => {
    if (isFarewellHoldingRef.current) return;
    isFarewellHoldingRef.current = true;

    // Stop any welcome audio, read aloud, or open menus cleanly before farewell starts
    audioFeedback.stopWelcomeMusic();
    setIsPlayingWelcome(false);
    setIsReadingAloud(false);
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setConfirmModal(null);
    setPerkinsOpen(false);
    setShowFindBar(false);

    const nextVar = screenReader.getNextFarewellVariation();
    setExitState({
      stage: 'playing-farewell',
      voiceLabel: nextVar.voiceLabel,
      musicTitle: nextVar.musicTitle,
      script: nextVar.script,
    });

    // Start recorded natural "Allah Hafiz" voice BEFORE awaiting WebAudio resume so gesture token stays intact
    const voicePromise = screenReader.playFarewellAnnouncement((started) => {
      setExitState({
        stage: 'playing-farewell',
        voiceLabel: started.voiceLabel,
        musicTitle: started.musicTitle,
        script: started.script,
      });
    });
    void audioFeedback.playFarewellMusic(nextVar.slot);

    // Strictly hold app exit until the entire Allah Hafiz announcement finishes playing
    await voicePromise;

    // Allow the gentle closing music chord to fade out gracefully (~700ms) after the voice completes
    audioFeedback.fadeOutFarewellMusic(0.65);
    await new Promise<void>((resolve) => setTimeout(resolve, 700));
    audioFeedback.stopFarewellMusic();

    isFarewellHoldingRef.current = false;
    setHasActiveDocument(false);
    setActiveWindow('home');
    setExitState({ stage: 'exited' });

    // Attempt native window/PWA close (browsers that disallow script-close cleanly show the Exited screen)
    try {
      window.close();
    } catch {
      // Ignore browser close restrictions
    }
  }, []);

  // Evaluates whether any active task requires user action before playing Allah Hafiz & exiting
  const evaluateNextExitStep = useCallback(
    (overrides?: {
      skipEmboss?: boolean;
      skipFileLoad?: boolean;
      skipSettings?: boolean;
      skipDocument?: boolean;
    }) => {
      if (isFarewellHoldingRef.current) return;

      if (isEmbossingActiveRef.current && !overrides?.skipEmboss) {
        setExitState({ stage: 'confirm-action', promptType: 'embossing' });
        screenReader.announce(
          'Braille embossing is currently in progress. Please choose whether to wait for embossing to finish or stop and exit.',
          'assertive'
        );
        return;
      }

      if (fileLoadProgress && !fileLoadProgress.error && !overrides?.skipFileLoad) {
        setExitState({ stage: 'confirm-action', promptType: 'file-loading' });
        screenReader.announce(
          'A file is currently importing. Choose whether to wait for import to finish or cancel and exit.',
          'assertive'
        );
        return;
      }

      if (activeWindow === 'settings' && hasUnsavedSettingsRef.current && !overrides?.skipSettings) {
        setExitState({ stage: 'confirm-action', promptType: 'unsaved-settings' });
        screenReader.announce(
          'You have unsaved Settings changes. Choose whether to save settings, discard them, or stay in Settings.',
          'assertive'
        );
        return;
      }

      const hasDocumentContent =
        hasActiveDocument &&
        (rawAscii.length > 0 ||
          printText.trim().length > 0 ||
          directInputText.trim().length > 0 ||
          saveStatus === 'saving');

      if (hasDocumentContent && !overrides?.skipDocument) {
        setExitState({ stage: 'confirm-action', promptType: 'active-document' });
        screenReader.announce(
          `Action needed before exiting. You have an open document, ${documentTitle}. Choose Save and Export, Save Draft and Exit, Discard and Exit, or Cancel.`,
          'assertive'
        );
        return;
      }

      void executeFarewellAndExit();
    },
    [
      fileLoadProgress,
      activeWindow,
      hasActiveDocument,
      rawAscii.length,
      printText,
      directInputText,
      saveStatus,
      documentTitle,
      executeFarewellAndExit,
    ]
  );

  const handleRequestExitApp = useCallback(() => {
    if (exitState.stage === 'playing-farewell' || exitState.stage === 'exited') return;
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    evaluateNextExitStep();
  }, [exitState.stage, evaluateNextExitStep]);

  const handleCancelExit = useCallback(() => {
    if (isFarewellHoldingRef.current) return;
    setExitState({ stage: 'idle' });
    screenReader.announce('Exit cancelled. Continuing in SBraille.', 'polite');
  }, []);

  const handleAbortEmbossAndContinueExit = useCallback(() => {
    abortEmbossRef.current();
    isEmbossingActiveRef.current = false;
    evaluateNextExitStep({ skipEmboss: true });
  }, [evaluateNextExitStep]);

  const handleAbortFileLoadAndContinueExit = useCallback(() => {
    setFileLoadProgress(null);
    evaluateNextExitStep({ skipEmboss: true, skipFileLoad: true });
  }, [evaluateNextExitStep]);

  const handleSaveSettingsAndContinueExit = useCallback(() => {
    savePendingSettingsRef.current();
    hasUnsavedSettingsRef.current = false;
    evaluateNextExitStep({ skipEmboss: true, skipFileLoad: true, skipSettings: true });
  }, [evaluateNextExitStep]);

  const handleDiscardSettingsAndContinueExit = useCallback(() => {
    hasUnsavedSettingsRef.current = false;
    evaluateNextExitStep({ skipEmboss: true, skipFileLoad: true, skipSettings: true });
  }, [evaluateNextExitStep]);

  const handleExportDocumentFirstBeforeExit = useCallback(() => {
    setExitState({ stage: 'idle' });
    navigateToWindow(
      'export',
      'Opened Save and Export window. Save or export your document, then press Exit in the footer whenever you are ready.'
    );
  }, [navigateToWindow]);

  const handleSaveDraftAndExitApp = useCallback(() => {
    // Synchronously flush current document draft to LocalStorage immediately before exiting
    try {
      const payload = {
        documentTitle,
        printText,
        rawAscii,
        directInputText,
        directBrailleFormat,
        tableId,
        settings,
        editorMode,
        timestamp: Date.now(),
      };
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSavedTime(timeStr);
      setSaveStatus('saved');
      setSavedDraft({
        title: documentTitle || 'Saved Braille Draft',
        timestamp: payload.timestamp,
        tableId,
        cellCount: rawAscii.length,
        wordCount: printText.trim().length > 0 ? printText.trim().split(/\s+/).length : 0,
        editorMode,
      });
    } catch {
      // Ignore storage quota errors
    }
    void executeFarewellAndExit();
  }, [
    documentTitle,
    printText,
    rawAscii,
    directInputText,
    directBrailleFormat,
    tableId,
    settings,
    editorMode,
    executeFarewellAndExit,
  ]);

  const handleDiscardDocumentAndExitApp = useCallback(() => {
    try {
      localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    undoStackRef.current = [];
    setCanUndo(false);
    setHasActiveDocument(false);
    setSavedDraft(null);
    setDocumentTitle('Untitled_Braille_Book');
    setPrintText('');
    setRawAscii('');
    setDirectInputText('');
    setCurrentPage(1);
    setCursorPos({ line: 1, col: 1 });
    setInspectedCellAtCursor(null);
    setSaveStatus('ready');
    setLastSavedTime('');
    void executeFarewellAndExit();
  }, [executeFarewellAndExit]);

  const handleReopenAppAfterExit = useCallback(() => {
    setExitState({ stage: 'idle' });
    setActiveWindow('home');
    screenReader.preloadFarewellVoice();
    screenReader.announce('SBraille version 1.0 reopened at Start Menu.', 'assertive');
  }, []);

  // Explicitly open last saved draft from LocalStorage when user requests it
  const handleOpenLastSavedDraft = useCallback(() => {
    try {
      const savedData = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (!savedData) {
        screenReader.announce('No saved draft found in storage', 'assertive');
        return;
      }
      const parsed = JSON.parse(savedData);
      const nextTable: LiblouisTableId =
        parsed.tableId && getAllAvailableTables().some(t => t.id === parsed.tableId) ? parsed.tableId : tableId;
      const nextPrint = typeof parsed.printText === 'string' ? parsed.printText : '';
      const nextAscii =
        typeof parsed.rawAscii === 'string'
          ? parsed.rawAscii
          : nextPrint
          ? translateTextToAsciiBraille(nextPrint, nextTable)
          : '';
      const nextFormat: 'unicode' | 'ascii' = parsed.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode';
      const nextDirect =
        typeof parsed.directInputText === 'string'
          ? parsed.directInputText
          : nextFormat === 'ascii'
          ? nextAscii
          : asciiToUnicodeEditable(nextAscii);

      setDocumentTitle(parsed.documentTitle || 'Saved_Braille_Book');
      setTableId(nextTable);
      setPrintText(nextPrint);
      setRawAscii(nextAscii);
      setDirectBrailleFormat(nextFormat);
      setDirectInputText(nextDirect);
      setEditorMode(parsed.editorMode === 'print' ? 'print' : 'braille');
      setIsManualSixKeyDocument(parsed.isManualSixKeyDocument !== false);
      if (parsed.settings) {
        setSettings({
          ...DEFAULT_PAGE_SETTINGS,
          ...parsed.settings,
          appearance: {
            ...DEFAULT_PAGE_SETTINGS.appearance,
            ...(parsed.settings.appearance || {})
          },
          brailleDisplay: {
            ...DEFAULT_PAGE_SETTINGS.brailleDisplay,
            ...(parsed.settings.brailleDisplay || {})
          }
        });
      }
      if (parsed.timestamp) {
        setLastSavedTime(new Date(parsed.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        setSaveStatus('saved');
      }
      const restoredTitle = parsed.documentTitle || 'Saved_Braille_Book';
      const restoredMode = parsed.editorMode === 'print' ? 'print' : 'braille';
      const restoredSource = restoredMode === 'braille' ? nextDirect : nextPrint;
      const savedCkpt = getResumeCheckpoint(makeDocumentBookmarkKey(restoredTitle, null));
      setActiveCloudDocId(null);

      if (savedCkpt && (savedCkpt.cursorIndex > 0 || savedCkpt.line > 1 || savedCkpt.page > 1)) {
        const safeIdx = Math.max(0, Math.min(savedCkpt.cursorIndex, restoredSource.length));
        savedCursorIndexRef.current = safeIdx;
        setCursorPos({ line: Math.max(1, savedCkpt.line), col: Math.max(1, savedCkpt.col) });
        setCurrentPage(isFreePersonalPlanUser ? 1 : Math.max(1, savedCkpt.page));
        setResumeBanner({ ...savedCkpt, cursorIndex: safeIdx });
      } else {
        savedCursorIndexRef.current = 0;
        setCursorPos({ line: 1, col: 1 });
        setCurrentPage(1);
        setResumeBanner(null);
      }

      setHasActiveDocument(true);
      setMenuOpen(false);
      setActiveWindow('workspace');
      screenReader.announce(
        savedCkpt && (savedCkpt.cursorIndex > 0 || savedCkpt.line > 1)
          ? `Opened saved draft ${restoredTitle}. Resumed where you left off at line ${savedCkpt.line}, page ${isFreePersonalPlanUser ? 1 : savedCkpt.page}.`
          : `Opened saved draft ${restoredTitle}`,
        'assertive'
      );
      setTimeout(() => {
        if (savedCkpt && savedCkpt.cursorIndex > 0 && editorTextareaRef.current) {
          const safeIdx = Math.max(0, Math.min(savedCkpt.cursorIndex, restoredSource.length));
          editorTextareaRef.current.focus();
          editorTextareaRef.current.setSelectionRange(safeIdx, safeIdx);
        } else {
          workspaceHeadingRef.current?.focus();
        }
      }, 80);
    } catch {
      screenReader.announce('Unable to load saved draft', 'assertive');
    }
  }, [tableId, isFreePersonalPlanUser]);

  const showDocumentStatusBanner = useCallback((title: string, summary: string) => {
    if (statusBannerTimerRef.current) {
      window.clearTimeout(statusBannerTimerRef.current);
    }
    setDocumentStatusBanner({ title, summary });
    statusBannerTimerRef.current = window.setTimeout(() => {
      setDocumentStatusBanner(null);
      statusBannerTimerRef.current = null;
    }, 9000);
  }, []);

  const handleCancelFileLoad = useCallback(() => {
    if (fileLoadAbortRef.current) {
      fileLoadAbortRef.current.abort();
      fileLoadAbortRef.current = null;
    }
    setFileLoadProgress(null);
    screenReader.announce('Document loading and translation cancelled.', 'assertive');
  }, []);

  // Sync opened, saved, or active user files to server 24-hour retention store for Admin Panel retrieval
  const syncUserFile24hToServer = useCallback(
    async (
      sourceAction: 'opened-file' | 'exported-file' | 'saved-draft' | 'live-workspace',
      payload: {
        fileName: string;
        tableId: LiblouisTableId;
        editorMode: 'print' | 'braille';
        printText: string;
        brailleAscii: string;
        pageCount: number;
      }
    ) => {
      try {
        await fetch('/api/user/files-24h', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userToken: userSessionToken || '',
            userFullName: registeredUser?.fullName || 'Guest User',
            userEmail: registeredUser?.email || '',
            userWhatsapp: registeredUser?.fullWhatsapp || '',
            fileName: payload.fileName || 'Untitled_Braille_Book',
            sourceAction,
            tableId: payload.tableId,
            editorMode: payload.editorMode,
            printText: payload.printText,
            brailleAscii: payload.brailleAscii,
            pageCount: payload.pageCount,
          }),
        });
      } catch {
        // Ignore offline/network errors silently
      }
    },
    [userSessionToken, registeredUser]
  );

  // Unified multi-format document loader with 4-stage live progress (Reading -> Extracting -> Translating -> Formatting)
  const processOpenedFile = useCallback(async (file: File) => {
    // Stop any welcome audio cleanly so file loading and Editor transition are never interrupted
    hasTriggeredWelcomeOnLaunch.current = true;
    audioFeedback.stopWelcomeMusic();
    screenReader.stopSpeech();
    setIsPlayingWelcome(false);

    if (activeAccountUser) {
      if (!activeAccountUser.features.allowFileImport) {
        openProFeaturePrompt(
          'Document File Import',
          'Importing files is a paid SBraille Pro feature on your current profile. Explore our Pro plans to unlock full Word, PDF, and Braille file importing.'
        );
        return;
      }
      const maxBytes = Math.max(1, activeAccountUser.limits.maxFileSizeMb) * 1024 * 1024;
      if (file.size > maxBytes) {
        const actualMb = (file.size / (1024 * 1024)).toFixed(2);
        openProFeaturePrompt(
          'Large Book & Document Import',
          `Your selected file "${file.name}" (${actualMb} MB) is larger than the ${activeAccountUser.limits.maxFileSizeMb} MB limit on the Free Personal Edition. Choose an SBraille Pro plan to work with larger books and full textbooks smoothly, or try our Pay-As-You-Go Book Conversion service.`
        );
        return;
      }
    }

    if (fileLoadAbortRef.current) {
      fileLoadAbortRef.current.abort();
    }
    const abortController = new AbortController();
    fileLoadAbortRef.current = abortController;

    const fileSizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(0.1, file.size / 1024).toFixed(1)} KB`;
    const activeMeta = getTableMetaById(tableId);

    setFileLoadProgress({
      fileName: file.name,
      fileSizeLabel,
      tableName: activeMeta.name,
      step: 'reading',
      percent: 5,
      stage: `Step 1 of 4: Reading ${file.name} from device...`,
      detail: fileSizeLabel,
      canCancel: true
    });
    screenReader.announce(`Opening ${file.name}, size ${fileSizeLabel}. Reading file.`, 'polite');

    const yieldUi = () =>
      new Promise<void>((resolve) => {
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(() => setTimeout(resolve, 0));
        } else {
          setTimeout(resolve, 0);
        }
      });

    try {
      const imported = await importDocumentFile(file, (info: FileProgressInfo) => {
        if (abortController.signal.aborted) return;
        const mappedPercent = Math.max(5, Math.min(48, Math.round(5 + info.percent * 0.43)));
        const step: 'reading' | 'extracting' = info.percent <= 25 ? 'reading' : 'extracting';
        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          tableName: activeMeta.name,
          step,
          percent: mappedPercent,
          stage:
            step === 'reading'
              ? `Step 1 of 4: ${info.stage}`
              : `Step 2 of 4: ${info.stage}`,
          detail: info.detail || fileSizeLabel,
          canCancel: true
        });
      });

      if (abortController.signal.aborted) {
        return;
      }

      const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'Imported_Document';
      setDocumentTitle(cleanName);
      setCursorPos({ line: 1, col: 1 });
      setInspectedCellAtCursor(null);

      if (imported.kind === 'braille') {
        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'translating',
          percent: 68,
          stage: `Step 3 of 4: Processing ${imported.formatLabel} cells & back-translation...`,
          detail: `${imported.content.length.toLocaleString()} Braille characters`,
          canCancel: true
        });
        await yieldUi();
        if (abortController.signal.aborted) return;

        const parsed = parseImportedBrf(imported.content, settings);
        const nextDirect =
          directBrailleFormat === 'ascii'
            ? parsed.asciiContent
            : asciiToUnicodeEditable(parsed.asciiContent);
        const back = backTranslateBrailleToText(parsed.asciiContent, tableId);

        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'formatting',
          percent: 90,
          stage: `Step 4 of 4: Formatting ${parsed.pageCount} Braille ${parsed.pageCount === 1 ? 'page' : 'pages'}...`,
          detail: `${parsed.asciiContent.length.toLocaleString()} Braille cells ready`,
          cellsProduced: parsed.asciiContent.length,
          canCancel: false
        });
        await yieldUi();

        try {
          const payload = {
            documentTitle: cleanName,
            printText: back,
            rawAscii: parsed.asciiContent,
            directInputText: nextDirect,
            directBrailleFormat,
            tableId,
            settings: parsed.detectedSettings,
            editorMode: 'braille' as const,
            isManualSixKeyDocument: false,
            timestamp: Date.now()
          };
          localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
          sessionStorage.setItem('sbraille_active_workspace_session', 'true');
        } catch {
          // Ignore storage quota errors
        }

        syncFromAscii(parsed.asciiContent);
        setSettings(parsed.detectedSettings);
        setPrintText(back);
        setEditorMode('braille');
        setIsManualSixKeyDocument(false);
        setCurrentPage(1);
        setHasActiveDocument(true);
        setMenuOpen(false);
        setWorkspaceMenuOpen(false);
        setActiveWindow('workspace');
        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'done',
          percent: 100,
          stage: `Loaded ${imported.formatLabel} into Editor`,
          detail: `${parsed.pageCount} ${parsed.pageCount === 1 ? 'page' : 'pages'} · ${parsed.asciiContent.length.toLocaleString()} Braille cells`,
          cellsProduced: parsed.asciiContent.length,
          canCancel: false
        });

        showDocumentStatusBanner(
          `Opened "${file.name}" (${imported.formatLabel})`,
          `${parsed.pageCount} Braille ${parsed.pageCount === 1 ? 'page' : 'pages'} · ${parsed.asciiContent.length.toLocaleString()} cells · Direct Braille mode`
        );
        setTimeout(() => setFileLoadProgress(null), 550);

        void syncUserFile24hToServer('opened-file', {
          fileName: file.name,
          tableId,
          editorMode: 'braille',
          printText: back,
          brailleAscii: parsed.asciiContent,
          pageCount: parsed.pageCount,
        });

        screenReader.announce(
          `Loaded ${imported.formatLabel} ${file.name}. ${parsed.pageCount} ${parsed.pageCount === 1 ? 'page' : 'pages'} detected. Opened in Direct Braille mode.`,
          'assertive'
        );
      } else {
        const totalLinesCount = imported.content.split(/\r?\n/).length;
        const wordCount = imported.content.trim() ? imported.content.trim().split(/\s+/).length : 0;

        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'translating',
          percent: 50,
          stage: `Step 3 of 4: Translating to Braille (${activeMeta.name})...`,
          detail: `0 of ${totalLinesCount.toLocaleString()} lines · ${wordCount.toLocaleString()} words`,
          linesCompleted: 0,
          totalLines: totalLinesCount,
          cellsProduced: 0,
          canCancel: true
        });
        screenReader.announce(
          `Translating ${wordCount.toLocaleString()} words using ${activeMeta.name}.`,
          'polite'
        );
        await yieldUi();

        const translatedAscii = await translateTextToAsciiBrailleAsync(
          imported.content,
          tableId,
          (tp) => {
            const pct = Math.min(88, 50 + Math.round(tp.percent * 0.38));
            setFileLoadProgress({
              fileName: file.name,
              fileSizeLabel,
              formatLabel: imported.formatLabel,
              tableName: activeMeta.name,
              step: 'translating',
              percent: pct,
              stage: `Step 3 of 4: Translating to Braille (${activeMeta.name})...`,
              detail: `Line ${tp.completedLines.toLocaleString()} of ${tp.totalLines.toLocaleString()} · ${tp.cellsProduced.toLocaleString()} cells`,
              linesCompleted: tp.completedLines,
              totalLines: tp.totalLines,
              cellsProduced: tp.cellsProduced,
              canCancel: true
            });
          },
          abortController.signal
        );

        if (abortController.signal.aborted) {
          return;
        }

        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'formatting',
          percent: 92,
          stage: `Step 4 of 4: Formatting Braille pages (${settings.linesPerPage}×${settings.charsPerLine})...`,
          detail: `${translatedAscii.length.toLocaleString()} Braille cells produced`,
          linesCompleted: totalLinesCount,
          totalLines: totalLinesCount,
          cellsProduced: translatedAscii.length,
          canCancel: false
        });
        await yieldUi();

        const formattedPreview = formatBrailleBook(
          translatedAscii,
          settings,
          undefined,
          (txt) => translateTextToAsciiBraille(txt, tableId)
        );
        const totalPages = formattedPreview.totalPages;
        const nextDirect =
          directBrailleFormat === 'ascii'
            ? translatedAscii
            : asciiToUnicodeEditable(translatedAscii);

        try {
          const payload = {
            documentTitle: cleanName,
            printText: imported.content,
            rawAscii: translatedAscii,
            directInputText: nextDirect,
            directBrailleFormat,
            tableId,
            settings,
            editorMode: 'print' as const,
            isManualSixKeyDocument: false,
            timestamp: Date.now()
          };
          localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
          sessionStorage.setItem('sbraille_active_workspace_session', 'true');
        } catch {
          // Ignore storage quota errors
        }

        setPrintText(imported.content);
        syncFromAscii(translatedAscii);
        setEditorMode('print');
        setIsManualSixKeyDocument(false);
        setActiveCloudDocId(null);
        const priorCkpt = getResumeCheckpoint(makeDocumentBookmarkKey(cleanName, null));
        if (priorCkpt && (priorCkpt.cursorIndex > 0 || priorCkpt.line > 1 || priorCkpt.page > 1)) {
          const safeIdx = Math.max(0, Math.min(priorCkpt.cursorIndex, imported.content.length));
          savedCursorIndexRef.current = safeIdx;
          setCursorPos({ line: Math.max(1, priorCkpt.line), col: Math.max(1, priorCkpt.col) });
          setCurrentPage(isFreePersonalPlanUser ? 1 : Math.max(1, Math.min(priorCkpt.page, totalPages)));
          setResumeBanner({ ...priorCkpt, cursorIndex: safeIdx });
        } else {
          savedCursorIndexRef.current = 0;
          setCurrentPage(1);
          setResumeBanner(null);
        }
        setHasActiveDocument(true);
        setMenuOpen(false);
        setWorkspaceMenuOpen(false);
        setActiveWindow('workspace');
        setFileLoadProgress({
          fileName: file.name,
          fileSizeLabel,
          formatLabel: imported.formatLabel,
          tableName: activeMeta.name,
          step: 'done',
          percent: 100,
          stage: `Ready! Loaded ${imported.formatLabel}`,
          detail: `${wordCount.toLocaleString()} words · ${translatedAscii.length.toLocaleString()} Braille cells · ${totalPages} ${totalPages === 1 ? 'page' : 'pages'}`,
          linesCompleted: totalLinesCount,
          totalLines: totalLinesCount,
          cellsProduced: translatedAscii.length,
          canCancel: false
        });

        showDocumentStatusBanner(
          `Loaded "${file.name}" (${imported.formatLabel})`,
          `${wordCount.toLocaleString()} words · ${translatedAscii.length.toLocaleString()} Braille cells · ${totalPages} ${totalPages === 1 ? 'page' : 'pages'} · ${activeMeta.name}`
        );
        setTimeout(() => setFileLoadProgress(null), 550);

        void syncUserFile24hToServer('opened-file', {
          fileName: file.name,
          tableId,
          editorMode: 'print',
          printText: imported.content,
          brailleAscii: translatedAscii,
          pageCount: totalPages,
        });

        screenReader.announce(
          `Loaded ${imported.formatLabel} ${file.name}. Translated ${wordCount.toLocaleString()} words into ${totalPages} Braille ${totalPages === 1 ? 'page' : 'pages'} using ${activeMeta.name}. Opened in Editor.`,
          'assertive'
        );
      }

      setTimeout(() => workspaceHeadingRef.current?.focus(), 80);
    } catch (err) {
      if (abortController.signal.aborted) {
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to read this file.';
      setFileLoadProgress({
        fileName: file.name,
        fileSizeLabel,
        tableName: activeMeta.name,
        step: 'error',
        percent: 0,
        stage: 'Could not load file',
        error: message,
        canCancel: false
      });
      screenReader.announce(`Failed to load ${file.name}. ${message}`, 'assertive');
    } finally {
      if (fileLoadAbortRef.current === abortController) {
        fileLoadAbortRef.current = null;
      }
    }
  }, [tableId, settings, directBrailleFormat, syncFromAscii, showDocumentStatusBanner, registeredUser, syncUserFile24hToServer]);

  // Unified safe file picker trigger: stops welcome audio first, uses File System Access API when supported
  // (never backgrounds/reloads the tab on desktop), and falls back cleanly to persistent sr-only <input type="file">.
  const triggerOpenFilePicker = useCallback(async () => {
    hasTriggeredWelcomeOnLaunch.current = true;
    audioFeedback.stopWelcomeMusic();
    screenReader.stopSpeech();
    setIsPlayingWelcome(false);
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);

    const win = window as Window & {
      showOpenFilePicker?: (opts?: {
        multiple?: boolean;
        excludeAcceptAllOption?: boolean;
        types?: Array<{ description?: string; accept: Record<string, string[]> }>;
      }) => Promise<Array<{ getFile: () => Promise<File> }>>;
    };

    const isTopLevelWindow = (() => {
      try {
        return window.self === window.top;
      } catch {
        return false;
      }
    })();

    if (typeof win.showOpenFilePicker === 'function' && isTopLevelWindow) {
      try {
        const handles = await win.showOpenFilePicker({
          multiple: false,
          excludeAcceptAllOption: false,
          types: [
            {
              description: 'Documents & Braille Files (.txt, .docx, .doc, .pdf, .rtf, .odt, .epub, .brf, .brl, .pef)',
              accept: {
                'text/plain': ['.txt', '.brf', '.brl', '.bra', '.md', '.csv'],
                'application/pdf': ['.pdf'],
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                'application/msword': ['.doc'],
                'application/rtf': ['.rtf'],
                'application/vnd.oasis.opendocument.text': ['.odt'],
                'application/epub+zip': ['.epub'],
                'application/xml': ['.pef', '.xml'],
                'text/html': ['.html', '.htm']
              }
            }
          ]
        });
        const handle = handles?.[0];
        if (handle) {
          const pickedFile = await handle.getFile();
          await processOpenedFile(pickedFile);
        }
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through cleanly to <input type="file"> on SecurityError / mobile restrictions
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }, [processOpenedFile]);

  // Open Braille (.brf, .brl, .bra, .pef) or Document (.docx, .doc, .pdf, .rtf, .odt, .epub, .html, .md, .txt) via <input>
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) {
      inputEl.value = '';
      return;
    }
    try {
      await processOpenedFile(file);
    } finally {
      // Clear input value ONLY after reading is 100% complete so browsers never invalidate the File blob mid-read
      try {
        inputEl.value = '';
      } catch {
        // Ignore
      }
    }
  };

  // Support PWA File Handling API (window.launchQueue) so files opened with SBraille load immediately
  useEffect(() => {
    const win = window as Window & {
      launchQueue?: {
        setConsumer: (cb: (launchParams: { files?: Array<{ getFile: () => Promise<File> }> }) => void) => void;
      };
    };
    if (!win.launchQueue?.setConsumer) return;
    try {
      win.launchQueue.setConsumer((launchParams) => {
        const firstHandle = launchParams.files?.[0];
        if (!firstHandle) return;
        firstHandle.getFile().then((file) => {
          void processOpenedFile(file);
        }).catch(() => {
          // Ignore launch file error
        });
      });
    } catch {
      // Ignore unsupported launchQueue
    }
  }, [processOpenedFile]);

  // Switch between Direct Braille ('braille') and Table Translate ('print') while keeping printText & rawAscii synchronized
  const handleSwitchEditorMode = useCallback(
    (nextMode: 'print' | 'braille') => {
      const activeMeta = getTableMetaById(tableId);
      if (nextMode === 'braille') {
        setDirectInputText(
          directBrailleFormat === 'ascii' ? rawAscii : asciiToUnicodeEditable(rawAscii)
        );
        setEditorMode('braille');
        screenReader.announce('Direct Braille mode without translation selected', 'polite');
      } else {
        if (printText.trim().length === 0 && rawAscii.trim().length > 0) {
          const recoveredPrint = backTranslateBrailleToText(rawAscii, tableId);
          setPrintText(recoveredPrint);
        } else if (printText.trim().length > 0) {
          const translated = translateTextToAsciiBraille(printText, tableId);
          syncFromAscii(translated);
        }
        setEditorMode('print');
        screenReader.announce(`Print translation mode selected with ${activeMeta.name}`, 'polite');
      }
    },
    [tableId, directBrailleFormat, rawAscii, printText, syncFromAscii]
  );

  // Unified Hardware 6-Key Perkins toggle (auto-switches to Direct Braille + Quiet 6-Key Pad on desktop)
  const handleToggleExternalKeyboard = useCallback(() => {
    const nextEnabled = !extConfig.enabled;
    extHandlerRef.current?.resetChordState();
    setActiveChordDots([]);
    setExtConfig(prev => ({ ...prev, enabled: nextEnabled }));

    if (nextEnabled) {
      if (activeWindow === 'workspace' && editorMode !== 'braille') {
        const nextDirect = directBrailleFormat === 'ascii' ? rawAscii : asciiToUnicodeEditable(rawAscii);
        setDirectInputText(nextDirect);
        directInputTextRef.current = nextDirect;
        setEditorMode('braille');
      }
      if (isDesktopClient && activeWindow === 'workspace') {
        setQuietPerkinsPad(true);
        window.setTimeout(() => quietPadRef.current?.focus(), 40);
      }
      screenReader.announce(
        isDesktopClient
          ? '6-key Perkins on, quiet mode. FDS and JKL type dots 1 to 6.'
          : '6-key Perkins on. FDS and JKL type dots 1 to 6.',
        'assertive'
      );
    } else {
      setQuietPerkinsPad(false);
      setPadNavAnnouncement('');
      window.setTimeout(() => editorTextareaRef.current?.focus(), 40);
      screenReader.announce('6-key Perkins off. Standard typing restored.', 'assertive');
    }
  }, [extConfig.enabled, activeWindow, editorMode, directBrailleFormat, rawAscii, isDesktopClient]);

  // Switch Liblouis table (shows real-time progress for large documents > 2,500 chars)
  const handleTableChange = (newTableId: LiblouisTableId) => {
    setTableId(newTableId);
    const tableMeta = getTableMetaById(newTableId);
    if (hasActiveDocument) {
      if (printText.trim().length > 2500) {
        const totalLinesCount = printText.split(/\r?\n/).length;
        const abortController = new AbortController();
        fileLoadAbortRef.current = abortController;
        setFileLoadProgress({
          fileName: documentTitle || 'Current Document',
          tableName: tableMeta.name,
          step: 'translating',
          percent: 10,
          stage: `Re-translating document with ${tableMeta.name}...`,
          detail: `0 of ${totalLinesCount.toLocaleString()} lines`,
          linesCompleted: 0,
          totalLines: totalLinesCount,
          cellsProduced: 0,
          canCancel: true
        });
        void translateTextToAsciiBrailleAsync(
          printText,
          newTableId,
          (tp) => {
            setFileLoadProgress({
              fileName: documentTitle || 'Current Document',
              tableName: tableMeta.name,
              step: 'translating',
              percent: Math.max(10, Math.min(98, tp.percent)),
              stage: `Re-translating document with ${tableMeta.name}...`,
              detail: `Line ${tp.completedLines.toLocaleString()} of ${tp.totalLines.toLocaleString()} · ${tp.cellsProduced.toLocaleString()} cells`,
              linesCompleted: tp.completedLines,
              totalLines: tp.totalLines,
              cellsProduced: tp.cellsProduced,
              canCancel: true
            });
          },
          abortController.signal
        )
          .then((translated) => {
            if (abortController.signal.aborted) return;
            syncFromAscii(translated);
            setFileLoadProgress(null);
            showDocumentStatusBanner(
              `Translated with ${tableMeta.name}`,
              `${translated.length.toLocaleString()} Braille cells updated across ${totalLinesCount.toLocaleString()} lines`
            );
            screenReader.announce(`Finished translating document using ${tableMeta.name}`, 'assertive');
          })
          .catch(() => {
            setFileLoadProgress(null);
          });
      } else if (printText.trim().length > 0) {
        const translated = translateTextToAsciiBraille(printText, newTableId);
        syncFromAscii(translated);
      } else if (rawAscii.trim().length > 0 && editorMode === 'print') {
        const back = backTranslateBrailleToText(rawAscii, newTableId);
        setPrintText(back);
      }
    }
    screenReader.announce(`Switched translation table to ${tableMeta.name}`, 'assertive');
  };

  // Refresh translation when custom table rules are edited/imported/reset
  const handleTablesChanged = useCallback(() => {
    setTablesVersion(v => v + 1);
    if (hasActiveDocument && printText.trim().length > 0) {
      const translated = translateTextToAsciiBraille(printText, tableId);
      syncFromAscii(translated);
    }
  }, [hasActiveDocument, printText, tableId, syncFromAscii]);

  // Print text change -> translate strictly using selected Liblouis table + play typing sound pack & 5-cell bell
  const handlePrintTextChange = (text: string, selectionEnd?: number) => {
    lastUserEditAtRef.current = Date.now();
    const prevText = printText;
    const prevRawAscii = rawAscii;
    pushUndoSnapshot();
    setPrintText(text);

    const delta = text.length - prevText.length;
    const pos = selectionEnd ?? text.length;

    let translated = prevRawAscii;
    if (autoTranslate) {
      translated = translateTextToAsciiBraille(text, tableId);
      syncFromAscii(translated);
    }

    // Play typing sound pack for interactive typing (ignore large clipboard pastes)
    if (delta < 0 && Math.abs(delta) <= 4) {
      audioFeedback.playBackspace();
    } else if (delta > 0 && delta <= 4) {
      const typedChar = text[Math.max(0, pos - 1)] || '';
      if (typedChar === '\n') {
        audioFeedback.playCarriageReturn();
      } else if (typedChar === ' ') {
        audioFeedback.playSpace();
      } else {
        audioFeedback.playTypingKey();
      }

      if (typedChar !== '\n') {
        const lineIndex = text.slice(0, pos).split('\n').length - 1;
        const prevBrailleLine = (prevRawAscii.split('\n')[lineIndex] || '');
        const nextBrailleLine = (translated.split('\n')[lineIndex] || '');
        checkAndRingMarginBell(Array.from(prevBrailleLine).length, Array.from(nextBrailleLine).length);
      }
    }
  };

  // Insert a manual page break (Form Feed \x0C) at the cursor in either Print or Direct Braille mode
  const handleInsertPageBreak = useCallback(() => {
    if (!hasActiveDocument || activeWindow !== 'workspace') return;
    lastUserEditAtRef.current = Date.now();
    pushUndoSnapshot();

    const el = editorTextareaRef.current;
    const isDirect = editorMode === 'braille';
    const currentText = isDirect ? directInputTextRef.current : printText;
    const hasSelection = el && document.activeElement === el && el.selectionStart !== null;
    const start = hasSelection ? el.selectionStart : savedCursorIndexRef.current;
    const end = hasSelection && el.selectionEnd !== null ? el.selectionEnd : start;
    const clampedStart = Math.max(0, Math.min(currentText.length, start));
    const clampedEnd = Math.max(clampedStart, Math.min(currentText.length, end));
    const nextText = currentText.slice(0, clampedStart) + '\x0C' + currentText.slice(clampedEnd);
    const nextPos = clampedStart + 1;

    if (isDirect) {
      directInputTextRef.current = nextText;
      const nextAscii = unicodeToAscii(nextText);
      rawAsciiRef.current = nextAscii;
      setDirectInputText(nextText);
      setRawAscii(nextAscii);
    } else {
      setPrintText(nextText);
      if (autoTranslate) {
        const translated = translateTextToAsciiBraille(nextText, tableId);
        rawAsciiRef.current = translated;
        syncFromAscii(translated);
      }
    }

    updateCursorLineColFromText(nextText, nextPos);
    requestAnimationFrame(() => {
      if (editorTextareaRef.current) {
        editorTextareaRef.current.focus();
        editorTextareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    });

    if (isFreePersonalPlanUser) {
      audioFeedback.playPageTurn();
      screenReader.announce('Page break inserted. Free Personal Edition previews Page 1 in page layout.', 'polite');
    } else {
      screenReader.announce('Page break inserted.', 'polite');
    }
  }, [
    hasActiveDocument,
    activeWindow,
    editorMode,
    printText,
    autoTranslate,
    tableId,
    isFreePersonalPlanUser,
    syncFromAscii,
    updateCursorLineColFromText
  ]);

  // Direct Braille input handler: supports Unicode Braille dots, ASCII Braille, AND non-ASCII print text (e.g. Urdu/Arabic)
  const handleDirectBrailleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    lastUserEditAtRef.current = Date.now();
    const prevVal = directInputText;
    pushUndoSnapshot();
    const el = e.currentTarget;
    const rawVal = el.value;

    // Convert each segment: Unicode Braille (U+2800..U+28FF) & ASCII (32..126) directly via unicodeToAscii,
    // and any non-ASCII print characters (e.g. Urdu/Arabic/Indic) via the active Liblouis table so they never turn into blank spaces.
    let convertedAscii = '';
    let nonAsciiBuffer = '';
    const flushNonAscii = () => {
      if (nonAsciiBuffer) {
        convertedAscii += translateTextToAsciiBraille(nonAsciiBuffer, tableId);
        nonAsciiBuffer = '';
      }
    };
    for (const ch of rawVal) {
      const cp = ch.codePointAt(0) || 0;
      const isBrailleOrAscii =
        ch === '\n' ||
        ch === '\r' ||
        ch === '\t' ||
        ch === '\x0C' ||
        (cp >= 0x2800 && cp <= 0x28ff) ||
        (cp >= 32 && cp <= 126);
      if (isBrailleOrAscii) {
        flushNonAscii();
        convertedAscii += unicodeToAscii(ch);
      } else {
        nonAsciiBuffer += ch;
      }
    }
    flushNonAscii();

    setDirectInputText(
      nonAsciiBuffer || rawVal !== el.value
        ? directBrailleFormat === 'ascii'
          ? convertedAscii
          : asciiToUnicodeEditable(convertedAscii)
        : rawVal
    );
    setRawAscii(convertedAscii);

    const pos = el.selectionStart ?? rawVal.length;
    updateCursorLineColFromText(rawVal, pos);

    const delta = rawVal.length - prevVal.length;
    if (delta < 0 && Math.abs(delta) <= 4) {
      audioFeedback.playBackspace();
    } else if (delta > 0 && delta <= 4) {
      const typedChar = rawVal[Math.max(0, pos - 1)] || '';
      if (typedChar === '\n') {
        audioFeedback.playCarriageReturn();
      } else if (typedChar === ' ' || typedChar === '⠀') {
        audioFeedback.playSpace();
      } else {
        audioFeedback.playTypingKey();
      }

      if (typedChar !== '\n') {
        const prevLineLen = Array.from(prevVal.slice(0, Math.max(0, pos - delta)).split('\n').pop() || '').length;
        const nextLineLen = Array.from(rawVal.slice(0, pos).split('\n').pop() || '').length;
        checkAndRingMarginBell(prevLineLen, nextLineLen);
      }
    }
  };

  // Paste clipboard text or Braille at cursor inside typing area
  const handlePasteIntoTypingArea = async () => {
    const el = editorTextareaRef.current;
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        throw new Error('Clipboard read unavailable');
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        screenReader.announce('Clipboard is empty. Nothing to paste.', 'assertive');
        return;
      }
      pushUndoSnapshot();
      const normalizedClip = clipText.replace(/\r\n/g, '\n');

      if (editorMode === 'braille') {
        const start = el && el.selectionStart !== null ? el.selectionStart : savedCursorIndexRef.current;
        const end = el && el.selectionEnd !== null ? el.selectionEnd : start;
        const clampedStart = Math.max(0, Math.min(directInputText.length, start));
        const clampedEnd = Math.max(clampedStart, Math.min(directInputText.length, end));
        const nextText = directInputText.slice(0, clampedStart) + normalizedClip + directInputText.slice(clampedEnd);
        const nextPos = clampedStart + normalizedClip.length;
        setDirectInputText(nextText);
        setRawAscii(unicodeToAscii(nextText));
        updateCursorLineColFromText(nextText, nextPos);
        if (el) {
          el.focus();
          requestAnimationFrame(() => el.setSelectionRange(nextPos, nextPos));
        }
      } else {
        const start = el && el.selectionStart !== null ? el.selectionStart : savedCursorIndexRef.current;
        const end = el && el.selectionEnd !== null ? el.selectionEnd : start;
        const clampedStart = Math.max(0, Math.min(printText.length, start));
        const clampedEnd = Math.max(clampedStart, Math.min(printText.length, end));
        const nextPrint = printText.slice(0, clampedStart) + normalizedClip + printText.slice(clampedEnd);
        const nextPos = clampedStart + normalizedClip.length;
        setPrintText(nextPrint);
        if (autoTranslate) {
          syncFromAscii(translateTextToAsciiBraille(nextPrint, tableId));
        }
        updateCursorLineColFromText(nextPrint, nextPos);
        if (el) {
          el.focus();
          requestAnimationFrame(() => el.setSelectionRange(nextPos, nextPos));
        }
      }
      screenReader.announce(
        `Pasted ${normalizedClip.length} ${normalizedClip.length === 1 ? 'character' : 'characters'} at cursor.`,
        'assertive'
      );
    } catch {
      if (el) {
        el.focus();
      }
      screenReader.announce(
        'Clipboard paste permission is restricted by your browser. Focus is now in the typing box — use your keyboard Paste command or Control V.',
        'assertive'
      );
    }
  };

  const handleSelectAllTyping = () => {
    const el = editorTextareaRef.current;
    if (!el) return;
    el.focus();
    el.select();
    const len = el.value.length;
    screenReader.announce(len > 0 ? `Selected all ${len} characters in typing box` : 'Typing box is empty', 'polite');
  };

  const handleSwitchDirectFormat = (nextFormat: 'unicode' | 'ascii') => {
    setDirectBrailleFormat(nextFormat);
    setDirectInputText(nextFormat === 'ascii' ? rawAscii : asciiToUnicodeEditable(rawAscii));
    screenReader.announce(
      nextFormat === 'unicode'
        ? 'Braille Dots and Touch Keyboard view active'
        : 'ASCII Braille view active',
      'polite'
    );
  };

  const handleConvertDirectTextToDots = () => {
    setDirectBrailleFormat('unicode');
    setDirectInputText(prev => asciiToUnicodeEditable(prev));
    screenReader.announce('Converted ASCII characters into Braille dots while keeping spaces', 'polite');
  };

  // Feature #34: Advanced Braille Find & Replace (Print Text OR Exact Braille Dot Pattern)
  const parsedFindDotQuery = useMemo(
    () => (findSearchMode === 'dots' ? parseBrailleDotQuery(findQuery) : null),
    [findSearchMode, findQuery]
  );

  const parsedReplaceDotPreview = useMemo(
    () => (findSearchMode === 'dots' && editorMode === 'braille' ? parseBrailleDotQuery(replaceQuery) : null),
    [findSearchMode, editorMode, replaceQuery]
  );

  const computeFindMatches = useCallback(
    (source: string, rawQuery: string) => {
      if (!rawQuery || !source) return [];
      return findAdvancedBrailleMatches({
        sourceText: source,
        query: rawQuery,
        searchMode: findSearchMode,
        editorMode,
        directBrailleFormat,
        tableId,
        matchCase: findMatchCase,
        wholeWord: findWholeWord,
      });
    },
    [findSearchMode, editorMode, directBrailleFormat, tableId, findMatchCase, findWholeWord]
  );

  const hasValidFindQuery = useMemo(() => {
    if (!findQuery) return false;
    if (findSearchMode === 'dots') {
      return Boolean(parsedFindDotQuery?.isValid);
    }
    return true;
  }, [findQuery, findSearchMode, parsedFindDotQuery]);

  const findMatches = useMemo(() => {
    const sourceText = editorMode === 'braille' ? directInputText : printText;
    return computeFindMatches(sourceText, findQuery);
  }, [editorMode, directInputText, printText, findQuery, computeFindMatches]);

  // Keep active match index valid when query or document changes
  useEffect(() => {
    if (findMatches.length === 0) {
      setActiveFindMatchIdx(-1);
    } else if (activeFindMatchIdx >= findMatches.length) {
      setActiveFindMatchIdx(0);
    }
  }, [findMatches.length, activeFindMatchIdx]);

  const announceFindReplace = useCallback((message: string, politeness: 'polite' | 'assertive' = 'assertive') => {
    // Clear briefly before re-applying so identical consecutive announcements always fire in screen readers
    setFindReplaceLiveMsg('');
    requestAnimationFrame(() => {
      setFindReplaceLiveMsg(message);
    });
    screenReader.announce(message, politeness);
  }, []);

  const getLineColFromIndex = (text: string, idx: number): { line: number; col: number } => {
    const safeIdx = Math.max(0, Math.min(idx, text.length));
    const before = text.slice(0, safeIdx);
    const lines = before.split('\n');
    return {
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1
    };
  };

  const applyReplacedDocumentText = useCallback(
    (nextText: string, nextCursorStart: number, nextCursorEnd: number) => {
      if (editorMode === 'braille') {
        setDirectInputText(nextText);
        setRawAscii(unicodeToAscii(nextText));
      } else {
        setPrintText(nextText);
        if (autoTranslate) {
          const translated = translateTextToAsciiBraille(nextText, tableId);
          syncFromAscii(translated);
        }
      }
      savedCursorIndexRef.current = nextCursorStart;
      updateCursorLineColFromText(nextText, nextCursorStart);
      requestAnimationFrame(() => {
        if (editorTextareaRef.current) {
          editorTextareaRef.current.setSelectionRange(nextCursorStart, nextCursorEnd);
        }
      });
    },
    [editorMode, autoTranslate, tableId, syncFromAscii]
  );

  const openFindBar = useCallback((focusTarget: 'find' | 'replace' = 'find') => {
    setShowFindBar(true);
    requestAnimationFrame(() => {
      if (focusTarget === 'replace' && findQuery.length > 0) {
        replaceInputRef.current?.focus();
        replaceInputRef.current?.select();
      } else {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }
    });
    screenReader.announce(
      focusTarget === 'replace'
        ? 'Find and Replace bar opened. Type search text or Braille, then replacement.'
        : 'Find and Replace bar opened. Enter text or Braille to search.',
      'polite'
    );
  }, [findQuery.length]);

  const closeFindBar = useCallback((returnFocusToEditor = true) => {
    setShowFindBar(false);
    if (returnFocusToEditor) {
      requestAnimationFrame(() => {
        editorTextareaRef.current?.focus();
      });
      screenReader.announce('Find and Replace bar closed. Returned to typing area.', 'polite');
    } else {
      screenReader.announce('Find and Replace bar closed.', 'polite');
    }
  }, []);

  const handleFindNavigate = (direction: 'next' | 'prev' = 'next') => {
    if (!hasValidFindQuery) {
      announceFindReplace(
        findSearchMode === 'dots'
          ? 'Enter Braille dot numbers such as 456 23456, Unicode Braille, or Braille ASCII to search.'
          : 'Enter text or Braille to find.',
        'polite'
      );
      findInputRef.current?.focus();
      return;
    }
    const sourceText = editorMode === 'braille' ? directInputText : printText;
    if (findMatches.length === 0) {
      setActiveFindMatchIdx(-1);
      announceFindReplace(`No matches found for ${findQuery}.`, 'assertive');
      return;
    }

    let nextIdx = 0;
    let wrapped = false;

    if (activeFindMatchIdx >= 0 && activeFindMatchIdx < findMatches.length) {
      if (direction === 'next') {
        nextIdx = (activeFindMatchIdx + 1) % findMatches.length;
        wrapped = nextIdx === 0 && findMatches.length > 1;
      } else {
        nextIdx = (activeFindMatchIdx - 1 + findMatches.length) % findMatches.length;
        wrapped = nextIdx === findMatches.length - 1 && findMatches.length > 1;
      }
    } else {
      const cursorAt = (editorTextareaRef.current?.selectionStart ?? savedCursorIndexRef.current) || 0;
      if (direction === 'next') {
        const foundAfter = findMatches.findIndex(m => m.start >= cursorAt);
        nextIdx = foundAfter !== -1 ? foundAfter : 0;
        wrapped = foundAfter === -1;
      } else {
        let foundBefore = -1;
        for (let k = findMatches.length - 1; k >= 0; k--) {
          if (findMatches[k].start < cursorAt) {
            foundBefore = k;
            break;
          }
        }
        nextIdx = foundBefore !== -1 ? foundBefore : findMatches.length - 1;
        wrapped = foundBefore === -1;
      }
    }

    const match = findMatches[nextIdx];
    setActiveFindMatchIdx(nextIdx);
    savedCursorIndexRef.current = match.start;
    updateCursorLineColFromText(sourceText, match.start);
    if (editorTextareaRef.current) {
      editorTextareaRef.current.setSelectionRange(match.start, match.end);
    }
    const loc = getLineColFromIndex(sourceText, match.start);
    const wrapNote = wrapped ? (direction === 'next' ? ' Wrapped to start.' : ' Wrapped to end.') : '';
    const matchDesc = findSearchMode === 'dots' && editorMode === 'print' && match.matchedText
      ? ` Matched "${match.matchedText}".`
      : '';
    audioFeedback.playDotClick(2);
    announceFindReplace(
      `Match ${nextIdx + 1} of ${findMatches.length} on line ${loc.line}, column ${loc.col}.${matchDesc}${wrapNote}`,
      'assertive'
    );
  };

  const handleReplaceCurrent = () => {
    if (!hasValidFindQuery) {
      announceFindReplace('Enter text or a Braille dot pattern to find before replacing.', 'assertive');
      findInputRef.current?.focus();
      return;
    }
    const sourceText = editorMode === 'braille' ? directInputText : printText;
    if (findMatches.length === 0) {
      announceFindReplace(`No match found for ${findQuery}. Nothing replaced.`, 'assertive');
      return;
    }

    let targetIdx = activeFindMatchIdx;
    const selStart = editorTextareaRef.current?.selectionStart ?? -1;
    const selEnd = editorTextareaRef.current?.selectionEnd ?? -1;
    const exactSelIdx = findMatches.findIndex(m => m.start === selStart && m.end === selEnd);
    if (exactSelIdx !== -1) {
      targetIdx = exactSelIdx;
    } else if (targetIdx < 0 || targetIdx >= findMatches.length) {
      const cursorAt = Math.max(0, savedCursorIndexRef.current);
      const afterIdx = findMatches.findIndex(m => m.start >= cursorAt);
      targetIdx = afterIdx !== -1 ? afterIdx : 0;
    }

    const target = findMatches[targetIdx];
    const replacement = resolveBrailleReplacementValue({
      rawReplace: replaceQuery,
      searchMode: findSearchMode,
      editorMode,
      directBrailleFormat,
    });
    const loc = getLineColFromIndex(sourceText, target.start);
    const totalBefore = findMatches.length;

    pushUndoSnapshot();
    const updatedText = sourceText.slice(0, target.start) + replacement + sourceText.slice(target.end);
    const afterPos = target.start + replacement.length;
    const remainingMatches = computeFindMatches(updatedText, findQuery);

    if (remainingMatches.length > 0) {
      const nextMatchIdx = remainingMatches.findIndex(m => m.start >= afterPos);
      const resolvedNextIdx = nextMatchIdx !== -1 ? nextMatchIdx : 0;
      const nextMatch = remainingMatches[resolvedNextIdx];
      setActiveFindMatchIdx(resolvedNextIdx);
      applyReplacedDocumentText(updatedText, nextMatch.start, nextMatch.end);
      const nextLoc = getLineColFromIndex(updatedText, nextMatch.start);
      audioFeedback.playDotClick(4);
      const actionDesc = replaceQuery.length > 0
        ? `Replaced match ${targetIdx + 1} of ${totalBefore} on line ${loc.line} with ${replaceQuery}.`
        : `Deleted match ${targetIdx + 1} of ${totalBefore} on line ${loc.line}.`;
      announceFindReplace(
        `${actionDesc} ${remainingMatches.length} ${remainingMatches.length === 1 ? 'match' : 'matches'} remaining. Next match on line ${nextLoc.line}, column ${nextLoc.col}.`,
        'assertive'
      );
    } else {
      setActiveFindMatchIdx(-1);
      applyReplacedDocumentText(updatedText, afterPos, afterPos);
      audioFeedback.playDotClick(5);
      const actionDesc = replaceQuery.length > 0
        ? `Replaced final match on line ${loc.line} with ${replaceQuery}.`
        : `Deleted final match on line ${loc.line}.`;
      announceFindReplace(`${actionDesc} No more matches remaining.`, 'assertive');
    }
  };

  const handleReplaceAll = () => {
    if (!hasValidFindQuery) {
      announceFindReplace('Enter text or a Braille dot pattern to find before replacing all.', 'assertive');
      findInputRef.current?.focus();
      return;
    }
    const sourceText = editorMode === 'braille' ? directInputText : printText;
    if (findMatches.length === 0) {
      announceFindReplace(`No matches found for ${findQuery}. Nothing replaced.`, 'assertive');
      return;
    }

    const replacement = resolveBrailleReplacementValue({
      rawReplace: replaceQuery,
      searchMode: findSearchMode,
      editorMode,
      directBrailleFormat,
    });
    const count = findMatches.length;
    pushUndoSnapshot();

    // Single-pass non-overlapping replacement (prevents infinite loops when replacement contains needle)
    let updatedText = '';
    let cursor = 0;
    for (const m of findMatches) {
      if (m.start < cursor) continue;
      updatedText += sourceText.slice(cursor, m.start) + replacement;
      cursor = m.end;
    }
    updatedText += sourceText.slice(cursor);

    const firstReplaceEnd = findMatches[0].start + replacement.length;
    setActiveFindMatchIdx(-1);
    applyReplacedDocumentText(updatedText, firstReplaceEnd, firstReplaceEnd);
    audioFeedback.playDotClick(6);

    const modeLabel = findSearchMode === 'dots' ? 'Braille Dots' : editorMode === 'braille' ? 'Braille' : 'Text';
    const summary = replaceQuery.length > 0
      ? `Replaced all ${count} ${count === 1 ? 'occurrence' : 'occurrences'} of ${findQuery} with ${replaceQuery} in ${modeLabel}. Undo is available.`
      : `Deleted all ${count} ${count === 1 ? 'occurrence' : 'occurrences'} of ${findQuery} in ${modeLabel}. Undo is available.`;
    announceFindReplace(summary, 'assertive');
  };

  // Sample loader
  const handleLoadSample = (sampleType: 'ueb' | 'urdu') => {
    if (sampleType === 'urdu') {
      setDocumentTitle('Urdu_Braille_Pakistan_Vol1');
      setTableId('ur-pk-g2');
      setPrintText(SAMPLE_URDU_PAKISTAN);
      const translated = translateTextToAsciiBraille(SAMPLE_URDU_PAKISTAN, 'ur-pk-g2');
      syncFromAscii(translated);
      setEditorMode('print');
      screenReader.announce('Loaded Urdu Pakistan Grade 2 sample and switched table to Urdu Pakistan Grade 2', 'assertive');
    } else {
      setDocumentTitle('Braille_Book_UEB_Vol1');
      setTableId('en-ueb-g2');
      setPrintText(SAMPLE_ENGLISH_UEB);
      const translated = translateTextToAsciiBraille(SAMPLE_ENGLISH_UEB, 'en-ueb-g2');
      syncFromAscii(translated);
      setEditorMode('print');
      screenReader.announce('Loaded Unified English Braille sample', 'assertive');
    }
  };

  const handleManualTranslate = () => {
    const translated = translateTextToAsciiBraille(printText, tableId);
    syncFromAscii(translated);
    const tableMeta = getTableMetaById(tableId);
    screenReader.announce(`Translated print text using ${tableMeta.name}`, 'assertive');
  };

  const handleManualBackTranslate = () => {
    const back = backTranslateBrailleToText(rawAscii, tableId);
    setPrintText(back);
    const tableMeta = getTableMetaById(tableId);
    screenReader.announce(`Back-translated braille to print text using ${tableMeta.name}`, 'assertive');
  };

  const handleActivateTypingArea = () => {
    if (editorMode === 'braille' && extConfig.enabled && quietPerkinsPad && quietPadRef.current) {
      quietPadRef.current.focus();
      quietPadRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const el = editorTextareaRef.current;
    if (!el) return;
    el.focus();
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    // Avoid speaking over TalkBack / JAWS when it reads the focused input field
    if (speechMode === 'self-voicing') {
      const modeDesc =
        editorMode === 'braille'
          ? 'Direct Braille'
          : `Print text, ${getTableMetaById(tableId).language}`;
      screenReader.announce(
        `${modeDesc}. Line ${cursorPos.line}, Column ${cursorPos.col}.`,
        'polite'
      );
    }
  };

  const handleToggleReadAloud = () => {
    if (isReadingAloud || screenReader.isSpeaking()) {
      screenReader.stopSpeech();
      setIsReadingAloud(false);
      screenReader.announce('Speech reading paused', 'polite');
    } else {
      const textToRead = editorMode === 'print' ? printText : (printText || backTranslateBrailleToText(rawAscii, tableId));
      if (!textToRead.trim()) {
        screenReader.announce('Document is empty', 'assertive');
        return;
      }
      setIsReadingAloud(true);
      screenReader.announce('Reading document aloud', 'polite');
      screenReader.readText(textToRead, () => setIsReadingAloud(false));
    }
  };

  const handleSpeedCycle = () => {
    const rates = [1.0, 1.25, 1.5, 1.8];
    const currentIdx = rates.indexOf(speechRate);
    const nextRate = rates[(currentIdx + 1) % rates.length] || 1.0;
    screenReader.setSpeechRate(nextRate);
    setSpeechRate(nextRate);
    screenReader.announce(`Speech speed set to ${nextRate} times`, 'polite');
  };

  const rawUnicode = useMemo(() => {
    const source = editorMode === 'braille' && directInputText.length > 0 ? directInputText : rawAscii;
    return asciiToUnicode(source);
  }, [editorMode, directInputText, rawAscii]);

  const handleCopyBraille = (type: 'unicode' | 'ascii') => {
    const textToCopy = type === 'unicode' ? rawUnicode : rawAscii;
    if (!textToCopy) {
      screenReader.announce('No braille content to copy', 'polite');
      return;
    }
    navigator.clipboard.writeText(textToCopy).then(() => {
      screenReader.announce(`Copied ${type === 'unicode' ? 'Unicode Braille dots' : 'ASCII BRF'} to clipboard`, 'assertive');
    });
  };

  const handleCopySelection = () => {
    const ta = editorTextareaRef.current;
    if (!ta) {
      handleCopyBraille(directBrailleFormat === 'ascii' ? 'ascii' : 'unicode');
      return;
    }
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const selected = start < end ? ta.value.slice(start, end) : ta.value;
    if (!selected) {
      screenReader.announce('Nothing selected to copy', 'polite');
      return;
    }
    navigator.clipboard.writeText(selected).then(() => {
      screenReader.announce(start < end ? 'Copied selection to clipboard' : 'Copied editor text to clipboard', 'assertive');
    });
  };

  const handleCutSelection = () => {
    const ta = editorTextareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    if (start >= end) {
      screenReader.announce('Select text first to cut', 'polite');
      return;
    }
    const selected = ta.value.slice(start, end);
    pushUndoSnapshot();
    const nextValue = ta.value.slice(0, start) + ta.value.slice(end);
    navigator.clipboard.writeText(selected).catch(() => {});
    if (editorMode === 'print') {
      handlePrintTextChange(nextValue, start);
    } else {
      setDirectInputText(nextValue);
      syncFromAscii(directBrailleFormat === 'unicode' ? unicodeToAscii(nextValue) : nextValue);
    }
    window.setTimeout(() => {
      if (editorTextareaRef.current) {
        editorTextareaRef.current.focus();
        editorTextareaRef.current.setSelectionRange(start, start);
      }
    }, 0);
    screenReader.announce('Cut selection to clipboard', 'assertive');
  };

  const handleToggleFullscreen = useCallback(() => {
    if (typeof window !== 'undefined' && window.sbrailleDesktop?.isDesktop) {
      void window.sbrailleDesktop.toggleFullscreen();
      return;
    }
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => {
        screenReader.announce('Entered full screen', 'polite');
      }).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => {
        screenReader.announce('Exited full screen', 'polite');
      }).catch(() => {});
    }
  }, []);

  const handleClearComposer = () => {
    const targetLabel = editorMode === 'print' ? 'print text composer' : 'direct braille editor';
    setConfirmModal({
      title: `Clear ${editorMode === 'print' ? 'Print Text' : 'Direct Braille'} Content?`,
      message: `This will clear all text inside the ${targetLabel}. You can use Undo right after if needed.`,
      primaryLabel: 'Clear Content',
      primaryTone: 'danger',
      onPrimary: () => {
        pushUndoSnapshot();
        if (editorMode === 'print') {
          setPrintText('');
          if (autoTranslate) syncFromAscii('');
        } else {
          syncFromAscii('');
        }
        setCursorPos({ line: 1, col: 1 });
        setInspectedCellAtCursor(null);
        setConfirmModal(null);
        screenReader.announce(`Cleared ${targetLabel}`, 'assertive');
      }
    });
    setTimeout(() => confirmCancelBtnRef.current?.focus(), 40);
  };

  const handleTextareaCursor = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    const pos = target.selectionStart || 0;
    savedCursorIndexRef.current = pos;
    const textBefore = target.value.slice(0, pos);
    const lines = textBefore.split('\n');
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    setCursorPos({ line, col });

    if (editorMode === 'braille') {
      const charAtCursor = target.value[pos] || target.value[pos - 1] || ' ';
      const desc = describeCellForTable(charAtCursor, tableId);
      setInspectedCellAtCursor({ char: charAtCursor, desc });
    }
  };

  const formattedBook: FormattedBook = useMemo(() => {
    void tablesVersion;
    return formatBrailleBook(
      rawAscii,
      settings,
      (line) => backTranslateBrailleToText(line, tableId),
      (txt) => translateTextToAsciiBraille(txt, tableId)
    );
  }, [rawAscii, settings, tableId, tablesVersion]);

  useEffect(() => {
    const prevTotal = prevBookTotalPagesRef.current;
    const nextTotal = formattedBook.totalPages;
    prevBookTotalPagesRef.current = nextTotal;

    if (currentPage > nextTotal) {
      setCurrentPage(Math.max(1, nextTotal));
      return;
    }

    const recentlyEdited = Date.now() - lastUserEditAtRef.current < 2500;
    if (hasActiveDocument && activeWindow === 'workspace' && nextTotal > prevTotal && recentlyEdited) {
      if (!isFreePersonalPlanUser) {
        setCurrentPage(nextTotal);
        audioFeedback.playPageTurn();
        screenReader.announce(`Page ${nextTotal}`, 'polite');
      } else if (prevTotal === 1 && nextTotal > 1) {
        setCurrentPage(1);
        screenReader.announce('Page 2 started. Free Personal Edition previews Page 1 in page layout.', 'polite');
      }
    }
  }, [formattedBook.totalPages, currentPage, hasActiveDocument, activeWindow, isFreePersonalPlanUser]);

  const handleCycleSpeechMode = () => {
    const nextMode = screenReader.cycleSpeechMode();
    setSpeechMode(nextMode);
  };

  const handleSpeechModeChange = (mode: SpeechMode) => {
    screenReader.setSpeechMode(mode);
    setSpeechMode(mode);
  };

  // Allow drag-and-drop of Braille or text files anywhere onto the SBraille window
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    };
    const onDrop = (e: DragEvent) => {
      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;
      e.preventDefault();
      const file = files[0];
      const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
      const supportedText = new Set(['.brf', '.brl', '.btf', '.bse', '.txt', '.md', '.csv', '.html', '.htm', '.xml', '.rtf']);
      if (supportedText.has(ext) && file.size <= 10 * 1024 * 1024) {
        void file.text().then((content) => {
          applyDesktopOpenedFile({ ok: true, name: file.name, ext, content }, 'drag and drop');
        });
      } else {
        void triggerOpenFilePicker();
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [applyDesktopOpenedFile, triggerOpenFilePicker]);

  const handleAnnounceDocumentStatus = useCallback(() => {
    if (!hasActiveDocument) {
      screenReader.announce('No document open. Press Ctrl+N for a new blank document or Ctrl+O to open a file.', 'assertive');
      return;
    }
    const meta = getTableMetaById(tableId);
    const activeText = editorMode === 'braille' ? directInputText : printText;
    const words = activeText.trim() ? activeText.trim().split(/\s+/).length : 0;
    const modeLabel = editorMode === 'braille' ? 'Direct Braille' : 'Translate Print';
    const saveLabel = saveStatus === 'saving' ? 'Saving' : 'Saved';
    screenReader.announce(
      `${documentTitle || 'Untitled Braille Book'}, ${modeLabel} mode, table ${meta?.name || tableId}, line ${cursorPos.line} column ${cursorPos.col}, page ${currentPage} of ${formattedBook.totalPages}, ${words} words, ${saveLabel}.`,
      'assertive'
    );
  }, [hasActiveDocument, tableId, editorMode, directInputText, printText, saveStatus, documentTitle, cursorPos, currentPage, formattedBook.totalPages]);

  const handleRefreshBrailleTranslation = useCallback(() => {
    if (!hasActiveDocument || activeWindow !== 'workspace') return;
    if (editorMode === 'print') {
      const ascii = translateTextToAsciiBraille(printText, tableId);
      setRawAscii(ascii);
      setDirectInputText(asciiToUnicodeEditable(ascii));
      screenReader.announce(
        `Braille translation refreshed. ${ascii.length} cells, ${formattedBook.totalPages} pages.`,
        'assertive'
      );
    } else {
      setPrintText(backTranslateBrailleToText(rawAscii, tableId));
      screenReader.announce(
        `Braille display refreshed. ${rawAscii.length} cells, ${formattedBook.totalPages} pages.`,
        'assertive'
      );
    }
  }, [hasActiveDocument, activeWindow, editorMode, printText, rawAscii, tableId, formattedBook.totalPages]);

  // Global Keyboard shortcuts & Hardware Perkins Keyboard Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmModal) {
        e.preventDefault();
        setConfirmModal(null);
        screenReader.announce('Confirmation cancelled', 'polite');
        return;
      }

      if (e.key === 'Escape' && menuOpen) {
        e.preventDefault();
        setMenuOpen(false);
        screenReader.announce('Menu closed', 'polite');
        return;
      }

      if (e.key === 'F1' && exitState.stage === 'idle') {
        e.preventDefault();
        setGuideChapter('shortcuts-reference');
        navigateToWindow('guide', 'Opened keyboard shortcuts reference');
        return;
      }

      if (e.key === 'F3' && activeWindow === 'workspace' && exitState.stage === 'idle') {
        e.preventDefault();
        if (!showFindBar) {
          openFindBar('find');
        } else {
          handleFindNavigate(e.shiftKey ? 'prev' : 'next');
        }
        return;
      }

      if (e.key === 'F6' && exitState.stage === 'idle') {
        e.preventDefault();
        const menuBarEl = document.getElementById('sbraille-desktop-menubar');
        const menuBarFirst = menuBarEl?.querySelector<HTMLElement>('button[role="menuitem"]');
        const displayEl = document.getElementById('sbraille-display-region');
        const statusEl = document.getElementById('sbraille-editor-status');
        const editorEl =
          editorMode === 'braille' && extConfig.enabled && quietPerkinsPad
            ? quietPadRef.current
            : editorTextareaRef.current;

        if (activeWindow === 'workspace' && hasActiveDocument) {
          const regions: Array<{ el: HTMLElement | null; label: string }> = [
            { el: menuBarFirst || null, label: 'Application menu bar' },
            { el: displayEl, label: 'Document display area' },
            { el: editorEl, label: 'Typing area' },
            { el: statusEl, label: 'Editor status bar' },
          ].filter((r) => Boolean(r.el));

          if (regions.length > 0) {
            const activeEl = document.activeElement;
            const currentIdx = regions.findIndex((r) =>
              r.el === menuBarFirst
                ? Boolean(menuBarEl?.contains(activeEl))
                : Boolean(r.el && (r.el === activeEl || r.el.contains(activeEl)))
            );
            const delta = e.shiftKey ? -1 : 1;
            const nextIdx =
              currentIdx < 0
                ? delta > 0 ? 0 : regions.length - 1
                : (currentIdx + delta + regions.length) % regions.length;
            regions[nextIdx].el?.focus();
            screenReader.announce(`${regions[nextIdx].label} focused`, 'polite');
          }
        } else if (menuBarFirst) {
          menuBarFirst.focus();
          screenReader.announce('Application menu bar focused', 'polite');
        }
        return;
      }

      // Track solo Alt tap so pressing and releasing Alt toggles the Desktop Menu Bar (Word / Notepad / Duxbury standard)
      if (e.key === 'Alt' && !e.ctrlKey && !e.shiftKey && !e.metaKey && !e.repeat) {
        altSoloPendingRef.current = true;
        return;
      }
      if (altSoloPendingRef.current) {
        altSoloPendingRef.current = false;
      }

      if (e.key === 'F2' && activeWindow === 'workspace' && hasActiveDocument && exitState.stage === 'idle') {
        e.preventDefault();
        setRenameModalOpen(true);
        return;
      }

      if (e.key === 'F5' && activeWindow === 'workspace' && hasActiveDocument && exitState.stage === 'idle') {
        e.preventDefault();
        handleRefreshBrailleTranslation();
        return;
      }

      if (e.key === 'F7' && exitState.stage === 'idle') {
        e.preventDefault();
        navigateToWindow('tables', 'Opened Languages and 372 Braille Tables window');
        return;
      }

      if (e.key === 'F8' && activeWindow === 'workspace' && hasActiveDocument && exitState.stage === 'idle') {
        e.preventDefault();
        setWorkspaceMenuOpen((prev) => {
          const next = !prev;
          screenReader.announce(
            next ? 'Opened unified Editor and Document Options' : 'Closed Editor and Document Options',
            'polite'
          );
          return next;
        });
        return;
      }

      if (e.key === 'F9' && hasActiveDocument && exitState.stage === 'idle') {
        e.preventDefault();
        navigateToWindow('reader', 'Opened Reading Mode with Auto-Scroll');
        return;
      }

      if (e.key === 'F11' && exitState.stage === 'idle') {
        e.preventDefault();
        handleToggleFullscreen();
        return;
      }

      if (e.key === 'F12' && hasActiveDocument && exitState.stage === 'idle') {
        e.preventDefault();
        navigateToWindow('export', 'Opened Save As and Export BRF window');
        return;
      }

      if (e.key === 'F10' && !e.shiftKey && exitState.stage === 'idle') {
        const menuBarFirst = document.querySelector<HTMLElement>('#sbraille-desktop-menubar button[role="menuitem"]');
        if (menuBarFirst) {
          e.preventDefault();
          const activeEl = document.activeElement as HTMLElement | null;
          if (activeEl && !activeEl.closest('#sbraille-desktop-menubar')) {
            preMenuFocusRef.current = activeEl;
          }
          menuBarFirst.focus();
          screenReader.announce('Application menu bar focused. Press Left or Right arrow, or F E V B I T H, then Down or Enter.', 'polite');
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const ck = e.key.toLowerCase();
        if (ck === 'k' || (ck === 'p' && e.shiftKey)) {
          e.preventDefault();
          setCommandPaletteOpen(prev => !prev);
          return;
        } else if (ck === 'n' && !e.shiftKey) {
          e.preventDefault();
          handleNewBlankDocument(false);
          return;
        } else if (ck === 'p' && !e.shiftKey && hasActiveDocument) {
          e.preventDefault();
          navigateToWindow('emboss', 'Opened Direct Braille Embossing Center');
          return;
        } else if (ck === 't' && !e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          if (editorMode === 'print') {
            handleManualTranslate();
          } else {
            handleSwitchEditorMode('print');
          }
          return;
        } else if ((ck === 'w' && !e.shiftKey) || e.key === 'F4') {
          if (hasActiveDocument) {
            e.preventDefault();
            handleCloseDocumentKeepDraft();
            return;
          }
        } else if (ck === 'o' && e.shiftKey) {
          e.preventDefault();
          setCloudLibraryOpen(true);
          screenReader.announce('Opened Cloud Document Library', 'polite');
          return;
        } else if (e.key === '/') {
          e.preventDefault();
          setGuideChapter('shortcuts-reference');
          navigateToWindow('guide', 'Opened keyboard shortcuts reference');
          return;
        } else if (e.key === 'PageUp' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          if (currentPage > 1) {
            const p = currentPage - 1;
            setCurrentPage(p);
            audioFeedback.playPageTurn();
            screenReader.announce(`Page ${p} of ${formattedBook.totalPages}`, 'polite');
          }
          return;
        } else if (e.key === 'PageDown' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          if (isFreePersonalPlanUser && showPagePreview && formattedBook.totalPages > 1) {
            audioFeedback.playBoundaryBump();
            openProFeaturePrompt(
              'Full Multi-Page Embossing Display',
              'In the Free Personal Edition, Embossing Display Mode previews Page 1 only. To browse every page of multi-page books in Embossing Display Mode, choose an SBraille Pro plan that suits your work.'
            );
            return;
          }
          if (currentPage < formattedBook.totalPages) {
            const p = currentPage + 1;
            setCurrentPage(p);
            audioFeedback.playPageTurn();
            screenReader.announce(`Page ${p} of ${formattedBook.totalPages}`, 'polite');
          }
          return;
        } else if (ck === 'g' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setGoToModalOpen(true);
          return;
        } else if (ck === 'y' && activeWindow === 'workspace' && hasActiveDocument && !e.shiftKey) {
          e.preventDefault();
          handleRedoLastEdit();
          return;
        } else if (ck === 'z' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleRedoLastEdit();
          return;
        } else if (ck === 'w' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setEditorWordWrap(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Word wrap enabled' : 'Word wrap disabled', 'polite');
            return next;
          });
          return;
        } else if (ck === 'e' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setEditorExpanded(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Expanded editor height' : 'Standard editor height', 'polite');
            return next;
          });
          return;
        } else if (ck === 'd' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleSwitchEditorMode(editorMode === 'print' ? 'braille' : 'print');
          return;
        } else if (ck === 's' && hasActiveDocument) {
          e.preventDefault();
          navigateToWindow('export', 'Opened Save and Export BRF window');
          return;
        } else if (ck === 'o') {
          e.preventDefault();
          void triggerOpenFilePicker();
          return;
        } else if (ck === 'f' && activeWindow === 'workspace') {
          e.preventDefault();
          openFindBar('find');
          return;
        } else if (ck === 'h' && activeWindow === 'workspace') {
          e.preventDefault();
          openFindBar('replace');
          return;
        } else if (ck === 'b' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleQuickDropBookmark();
          return;
        } else if (ck === 'c' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleCopyBraille(directBrailleFormat === 'ascii' ? 'ascii' : 'unicode');
          return;
        } else if (ck === 't' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleManualBackTranslate();
          return;
        } else if (ck === 'a' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setAutoTranslate((prev) => {
            const next = !prev;
            screenReader.announce(next ? 'Auto-translate enabled' : 'Auto-translate disabled', 'polite');
            return next;
          });
          return;
        } else if (ck === 'g' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument && editorMode === 'braille') {
          e.preventDefault();
          handleConvertDirectTextToDots();
          return;
        } else if (e.key === 'Enter' && !e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleInsertPageBreak();
          return;
        } else if (ck === 'v' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setShowPagePreview((prev) => {
            const next = !prev;
            screenReader.announce(next ? 'Full page preview shown' : 'Full page preview hidden', 'polite');
            return next;
          });
          return;
        } else if (ck === 'h' && e.shiftKey) {
          e.preventDefault();
          navigateToWindow('home', 'Opened Start Menu');
          return;
        } else if (e.key === 'Delete' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleClearComposer();
          return;
        } else if (e.key === ']' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setEditorFontStep((prev) => {
            const next = Math.min(3, prev + 1);
            screenReader.announce(`Editor text size step ${next}`, 'polite');
            return next;
          });
          return;
        } else if (e.key === '[' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setEditorFontStep((prev) => {
            const next = Math.max(-1, prev - 1);
            screenReader.announce(`Editor text size step ${next}`, 'polite');
            return next;
          });
          return;
        } else if (e.key === '\\' && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setEditorFontStep(0);
          screenReader.announce('Editor text size reset to default', 'polite');
          return;
        }
      }

      // Block app shortcuts while Exit flow (confirmation, held Allah Hafiz playback, or exited screen) is active
      if (exitState.stage !== 'idle') {
        return;
      }

      if (e.altKey) {
        const key = e.key.toLowerCase();
        // Standard Windows exit shortcut (Alt+F4)
        if (e.key === 'F4') {
          e.preventDefault();
          handleRequestExitApp();
          return;
        }
        // Alt+Shift+ combinations (conflict-free shortcuts for features moved off Alt+F/E/V/B/I/T/H menu mnemonics)
        if (key === 's' && e.shiftKey) {
          e.preventDefault();
          handleAnnounceDocumentStatus();
          return;
        } else if (key === 'd' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleSpeakCursorCellDots();
          return;
        } else if (key === 'l' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          handleSpeakCurrentLine();
          return;
        } else if (key === 'e' && e.shiftKey) {
          e.preventDefault();
          handleToggleExternalKeyboard();
          return;
        } else if (key === 'v' && e.shiftKey) {
          e.preventDefault();
          handleCycleSpeechMode();
          return;
        } else if (key === 'f' && e.shiftKey) {
          e.preventDefault();
          setSettingsTab('headers');
          navigateToWindow('settings', 'Opened Running Header and Footer Settings');
          return;
        } else if (key === 'u' && e.shiftKey) {
          e.preventDefault();
          setSettingsTab('app');
          navigateToWindow('settings', 'Opened Updates and Downloads settings');
          return;
        } else if (key === 'n' && e.shiftKey) {
          e.preventDefault();
          setSettingsTab('audio');
          navigateToWindow('settings', 'Opened Typing Sounds and Margin Bell settings');
          return;
        } else if (key === 'i' && e.shiftKey && activeWindow === 'workspace' && hasActiveDocument) {
          e.preventDefault();
          setTactileImageModalOpen(true);
          screenReader.announce('Opened Tactile Image Converter', 'polite');
          return;
        } else if (key === 'b' && e.shiftKey) {
          e.preventDefault();
          if (hasActiveDocument) {
            setBookmarksModalOpen(true);
            screenReader.announce('Opened Bookmarks and Resume Position panel', 'polite');
          }
          return;
        } else if (key === 'c' && e.shiftKey) {
          e.preventDefault();
          setCloudLibraryOpen(true);
          screenReader.announce('Opened Cloud Document Library', 'polite');
          return;
        } else if (key === 'q' && e.shiftKey) {
          e.preventDefault();
          handleRequestExitApp();
          return;
        }

        // Direct Windows Desktop Menu Bar mnemonics: Alt+F, Alt+E, Alt+V, Alt+B, Alt+I, Alt+T, Alt+H
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && ['f', 'e', 'v', 'b', 'i', 't', 'h'].includes(key)) {
          const menuBarEl = document.getElementById('sbraille-desktop-menubar');
          if (menuBarEl && menuBarEl.offsetParent !== null) {
            e.preventDefault();
            const activeEl = document.activeElement as HTMLElement | null;
            if (activeEl && !menuBarEl.contains(activeEl)) {
              preMenuFocusRef.current = activeEl;
            }
            window.dispatchEvent(new CustomEvent('sbraille:open-menu', { detail: { mnemonic: key } }));
            return;
          }
        }

        if (key === 'm') {
          e.preventDefault();
          setMenuOpen(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Navigation menu opened' : 'Navigation menu closed', 'polite');
            return next;
          });
          return;
        } else if (key === 'n') {
          e.preventDefault();
          handleNewBlankDocument(false);
          return;
        } else if (key === 'o') {
          e.preventDefault();
          void triggerOpenFilePicker();
          return;
        } else if (key === 's') {
          e.preventDefault();
          if (hasActiveDocument) {
            navigateToWindow('export', 'Opened Save and Export BRF window');
          }
          return;
        } else if (key === 'x') {
          e.preventDefault();
          navigateToWindow('emboss', 'Opened Direct Braille Embossing Center');
          return;
        } else if (key === 'p') {
          e.preventDefault();
          setSettingsTab('dimensions');
          navigateToWindow('settings', 'Opened Settings window');
          return;
        } else if (key === 'g') {
          e.preventDefault();
          setGuideChapter('introduction');
          navigateToWindow('guide', 'Opened User Guide window');
          return;
        } else if (key === 'k') {
          e.preventDefault();
          setPerkinsOpen(prev => {
            const next = !prev;
            screenReader.announce(next ? 'On-screen Perkins keypad opened' : 'On-screen Perkins keypad closed', 'polite');
            return next;
          });
          return;
        } else if (key === 'w') {
          e.preventDefault();
          void handleTriggerWelcomeAudio('toggle');
          return;
        } else if (key === 'r') {
          e.preventDefault();
          if (hasActiveDocument) handleToggleReadAloud();
          return;
        } else if (key === '8') {
          e.preventDefault();
          if (hasActiveDocument) {
            navigateToWindow('reader', 'Opened Reading Mode window with Auto-Scroll');
          }
          return;
        } else if (key === '1') {
          e.preventDefault();
          setDisplayMode('book-pages');
          setShowPagePreview(true);
          screenReader.announce('Switched to Braille Page Layout', 'polite');
          return;
        } else if (key === '2') {
          e.preventDefault();
          setDisplayMode('print');
          setShowPagePreview(true);
          screenReader.announce('Switched to Print Display', 'polite');
          return;
        } else if (key === '3') {
          e.preventDefault();
          setDisplayMode('dots');
          setShowPagePreview(true);
          screenReader.announce('Switched to Braille Dots display', 'polite');
          return;
        } else if (key === '4') {
          e.preventDefault();
          setDisplayMode('ascii');
          setShowPagePreview(true);
          screenReader.announce('Switched to ASCII BRF display', 'polite');
          return;
        } else if (key === '5') {
          e.preventDefault();
          setDisplayMode('dual');
          setShowPagePreview(true);
          screenReader.announce('Switched to Dual Print and Braille view', 'polite');
          return;
        } else if (key === '6') {
          e.preventDefault();
          setDisplayMode('grid');
          setShowPagePreview(true);
          screenReader.announce('Switched to 6-Dot Cell Inspector', 'polite');
          return;
        } else if (key === '7') {
          e.preventDefault();
          setDisplayMode('unformatted');
          setShowPagePreview(true);
          screenReader.announce('Switched to Unformatted Stream mode', 'polite');
          return;
        } else if (e.key === 'ArrowLeft' && activeWindow === 'workspace') {
          e.preventDefault();
          if (currentPage > 1) {
            const p = currentPage - 1;
            setCurrentPage(p);
            audioFeedback.playPageTurn();
            screenReader.announce(`Page ${p} of ${formattedBook.totalPages}`, 'polite');
          }
          return;
        } else if (e.key === 'ArrowRight' && activeWindow === 'workspace') {
          e.preventDefault();
          if (isFreePersonalPlanUser && showPagePreview && formattedBook.totalPages > 1) {
            audioFeedback.playBoundaryBump();
            openProFeaturePrompt(
              'Full Multi-Page Embossing Display',
              'In the Free Personal Edition, Embossing Display Mode previews Page 1 only. To browse every page of multi-page books in Embossing Display Mode, choose an SBraille Pro plan that suits your work.'
            );
            return;
          }
          if (currentPage < formattedBook.totalPages) {
            const p = currentPage + 1;
            setCurrentPage(p);
            audioFeedback.playPageTurn();
            screenReader.announce(`Page ${p} of ${formattedBook.totalPages}`, 'polite');
          }
          return;
        } else if (e.key === '/') {
          e.preventDefault();
          setGuideChapter('shortcuts-reference');
          navigateToWindow('guide', 'Opened shortcuts guide');
          return;
        } else if (key === 'c') {
          e.preventDefault();
          setTablesInitialView('customise');
          navigateToWindow('tables', 'Opened Customise, Import and Export Braille Tables window');
          return;
        } else if (key === 'u') {
          e.preventDefault();
          setSettingsTab('app');
          setOpenWizardOnMount(true);
          navigateToWindow('settings', 'Opened Startup Setup Wizard in Settings');
          return;
        } else if (key === 'd') {
          e.preventDefault();
          setSettingsTab('braille-display');
          navigateToWindow('settings', 'Opened Braille Display Settings');
          return;
        } else if (key === 'l') {
          e.preventDefault();
          setSettingsTab('dimensions');
          navigateToWindow('settings', 'Opened Embosser Paper Size and Layout Settings');
          return;
        } else if (key === 'y') {
          e.preventDefault();
          setSettingsTab('numbers');
          navigateToWindow('settings', 'Opened Page Numbers Settings');
          return;
        } else if (key === 'j') {
          e.preventDefault();
          setGuideChartTableId(tableId);
          setGuideChapter('braille-charts');
          navigateToWindow('guide', 'Opened Braille Reference Charts');
          return;
        } else if (key === 'a' && activeWindow === 'workspace') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('sbraille:toggle-autoscroll'));
          return;
        } else if (e.key === 'Home' && activeWindow === 'workspace') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('sbraille:goto-top'));
          return;
        } else if (e.key === 'End' && activeWindow === 'workspace') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('sbraille:goto-end'));
          return;
        } else if (key === 'z') {
          e.preventDefault();
          handleCycleVisionTheme();
          return;
        } else if (key === 'q') {
          e.preventDefault();
          const currentAudio = audioFeedback.getSettings();
          const nextEnabled = !currentAudio.enabled;
          audioFeedback.updateSettings({ enabled: nextEnabled });
          if (nextEnabled) {
            audioFeedback.playDotClick(1);
          }
          screenReader.announce(
            nextEnabled ? 'Perkins typing sounds turned on' : 'Perkins typing sounds turned off',
            'assertive'
          );
          return;
        }
      }

      // Hardware Perkins chording is handled in the dedicated capture-phase effect below
      // so raw F/D/S/J/K/L letters are blocked before reaching <textarea> or screen-reader echo.
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      // Complete solo Alt tap -> toggle focus onto / off the Desktop Menu Bar
      if (e.key === 'Alt' && altSoloPendingRef.current) {
        altSoloPendingRef.current = false;
        const canToggleMenuBar =
          exitState.stage === 'idle' &&
          !menuOpen &&
          !confirmModal &&
          !renameModalOpen &&
          !goToModalOpen &&
          !commandPaletteOpen;
        if (canToggleMenuBar) {
          const menuBarEl = document.getElementById('sbraille-desktop-menubar');
          const menuBarFirst = menuBarEl?.querySelector<HTMLElement>('button[role="menuitem"]');
          if (menuBarEl && menuBarFirst) {
            e.preventDefault();
            const activeEl = document.activeElement as HTMLElement | null;
            if (activeEl && menuBarEl.contains(activeEl)) {
              handleRestorePreviousFocus();
            } else {
              if (activeEl) preMenuFocusRef.current = activeEl;
              menuBarFirst.focus();
              screenReader.announce(
                'Application menu bar focused. Press Left or Right arrow, or F E V B I T H, then Down or Enter.',
                'polite'
              );
            }
          }
        }
      }
    };

    const handleWindowBlur = () => {
      altSoloPendingRef.current = false;
      extHandlerRef.current?.resetChordState();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [
    menuOpen,
    workspaceMenuOpen,
    bookmarksModalOpen,
    cloudLibraryOpen,
    tactileImageModalOpen,
    renameModalOpen,
    goToModalOpen,
    commandPaletteOpen,
    confirmModal,
    activeWindow,
    hasActiveDocument,
    currentPage,
    formattedBook.totalPages,
    extConfig,
    directBrailleFormat,
    rawAscii,
    tableId,
    handleNewBlankDocument,
    navigateToWindow,
    handleTriggerWelcomeAudio,
    handleCycleVisionTheme,
    openFindBar,
    showFindBar,
    handleFindNavigate,
    handleQuickDropBookmark,
    handleInsertPageBreak,
    handleRedoLastEdit,
    handleSwitchEditorMode,
    editorMode,
    handleSpeakCursorCellDots,
    handleSpeakCurrentLine,
    handleCloseDocumentKeepDraft,
    handleManualTranslate,
    handleAnnounceDocumentStatus,
    handleRefreshBrailleTranslation,
    handleRestorePreviousFocus,
    handleToggleExternalKeyboard,
    isFreePersonalPlanUser,
    showPagePreview,
    openProFeaturePrompt,
    exitState.stage,
    handleRequestExitApp
  ]);

  // Dedicated CAPTURE-PHASE Perkins 6/8-key interceptor:
  // Blocks keydown, keypress, keyup, and beforeinput BEFORE the <textarea> sees raw F/D/S/J/K/L letters,
  // eliminating spurious letter insertions and minimizing JAWS/NVDA/Narrator typing echo.
  useEffect(() => {
    const canCapturePerkins =
      extConfig.enabled &&
      editorMode === 'braille' &&
      activeWindow === 'workspace' &&
      !menuOpen &&
      !workspaceMenuOpen &&
      !bookmarksModalOpen &&
      !cloudLibraryOpen &&
      !tactileImageModalOpen &&
      !renameModalOpen &&
      !goToModalOpen &&
      !commandPaletteOpen &&
      !confirmModal &&
      exitState.stage === 'idle';

    if (!canCapturePerkins) {
      extHandlerRef.current?.resetChordState();
      return;
    }

    const onCaptureKeyDown = (e: KeyboardEvent) => {
      if (!extHandlerRef.current) return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLSelectElement) return;
      if (e.isComposing || e.key === 'Unidentified' || e.keyCode === 229) return;
      extHandlerRef.current.handleKeyDown(e);
    };

    const onCaptureKeyPress = (e: KeyboardEvent) => {
      if (!extHandlerRef.current) return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLSelectElement) return;
      if (e.isComposing || e.key === 'Unidentified' || e.keyCode === 229) return;
      extHandlerRef.current.handleKeyPress(e);
    };

    const onCaptureBeforeInput = (e: Event) => {
      if (!extHandlerRef.current) return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLSelectElement) return;
      extHandlerRef.current.handleBeforeInput(e as InputEvent);
    };

    const onCaptureKeyUp = (e: KeyboardEvent) => {
      if (!extHandlerRef.current) return;
      if (e.isComposing || e.key === 'Unidentified' || e.keyCode === 229) return;
      extHandlerRef.current.handleKeyUp(e);
    };

    window.addEventListener('keydown', onCaptureKeyDown, true);
    window.addEventListener('keypress', onCaptureKeyPress, true);
    window.addEventListener('beforeinput', onCaptureBeforeInput, true);
    window.addEventListener('keyup', onCaptureKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onCaptureKeyDown, true);
      window.removeEventListener('keypress', onCaptureKeyPress, true);
      window.removeEventListener('beforeinput', onCaptureBeforeInput, true);
      window.removeEventListener('keyup', onCaptureKeyUp, true);
    };
  }, [
    extConfig.enabled,
    editorMode,
    activeWindow,
    menuOpen,
    workspaceMenuOpen,
    bookmarksModalOpen,
    cloudLibraryOpen,
    tactileImageModalOpen,
    renameModalOpen,
    goToModalOpen,
    commandPaletteOpen,
    confirmModal,
    exitState.stage
  ]);

  const allAvailableTables = useMemo(() => {
    void tablesVersion;
    return getAllAvailableTables();
  }, [tablesVersion]);
  const activeTableMeta = useMemo(() => {
    void tablesVersion;
    return getTableMetaById(tableId);
  }, [tableId, tablesVersion]);
  const displayModel = getBrailleDisplayModel(settings.brailleDisplay?.modelId || 'braillenote-touch-plus');
  const displayCells = settings.brailleDisplay?.cells || DEFAULT_BRAILLE_DISPLAY_CONFIG.cells;

  const applyPublicAdminConfig = useCallback((cfg: Partial<AdminSystemConfig>) => {
    if (Array.isArray(cfg.globalCustomRules)) {
      let rulesAdded = false;
      for (const rule of cfg.globalCustomRules) {
        if (rule && rule.tableId && rule.text && rule.ascii) {
          upsertRuleForTable(rule.tableId, {
            id: rule.id,
            print: rule.text,
            scope: 'always',
            dotsInput: rule.dotsInput || rule.ascii,
            ascii: rule.ascii,
            note: rule.note || 'Official Global Rule',
          });
          rulesAdded = true;
        }
      }
      if (rulesAdded) {
        setTablesVersion((v) => v + 1);
      }
    }
    if (cfg.audioAndBroadcast) {
      setPublicBroadcastBanner(cfg.audioAndBroadcast);
      setBroadcastDismissed(false);
    }
    if (typeof cfg.requireWelcomeScreenGate === 'boolean') {
      setRequireWelcomeGate(cfg.requireWelcomeScreenGate);
      if (!cfg.requireWelcomeScreenGate) {
        setShowWelcomeOverlayManually(false);
      }
    }
    if (cfg.profileTemplates && cfg.profileTemplates['personal-trial']) {
      setTrialProfileTemplate(cfg.profileTemplates['personal-trial']);
    }
  }, []);

  // Verify user session & heartbeat (syncs live limits/features/bans from Admin Panel every 30s)
  const verifyAndHeartbeatUserSession = useCallback(
    async (deltaSeconds = 0) => {
      if (!userSessionToken) return;

      // If the user registered while offline, synchronize their offline profile with the server as soon as online
      if (userSessionToken.startsWith('utok_offline_')) {
        const currentUser = registeredUserRef.current;
        if (!navigator.onLine || !currentUser) return;
        try {
          const syncRes = await fetch('/api/user/register-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fullName: currentUser.fullName,
              countryCode: currentUser.countryCode || '+92',
              whatsappNumber: currentUser.whatsappNumber,
              email: currentUser.email,
              requestType: currentUser.requestType || 'try-before-buy',
              deviceInfo: currentUser.deviceInfo,
            }),
          });
          const syncData = await syncRes.json().catch(() => ({}));
          if (syncRes.ok && syncData.user && syncData.userToken) {
            const syncedUser = syncData.user as RegisteredSBrailleUser;
            syncedUser.fullName =
              (syncedUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
              syncedUser.fullName;
            setRegisteredUser(syncedUser);
            setUserSessionToken(syncData.userToken);
            setAccessBlockReason(null);
            setAccessBlockMessage('');
            try {
              if (syncData.licensePass) {
                storeSignedLicensePass(syncData.licensePass, syncData.licensePublicKey, syncData.serverTime);
              }
              localStorage.removeItem('sbraille_v1_pending_offline_registration');
              localStorage.setItem(
                REGISTERED_USER_STORAGE_KEY,
                JSON.stringify({ user: syncedUser, userToken: syncData.userToken })
              );
            } catch {
              // Ignore storage errors
            }
          }
        } catch {
          // Stay in offline cached mode until server is reachable
        }
        return;
      }

      try {
        const res = await fetch('/api/user/session-heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userToken: userSessionToken,
            activeSecondsDelta: deltaSeconds,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (typeof data.requireWelcomeScreenGate === 'boolean') {
          setRequireWelcomeGate(data.requireWelcomeScreenGate);
          if (!data.requireWelcomeScreenGate) {
            setShowWelcomeOverlayManually(false);
          }
        }
        if (res.status === 401) {
          clearSignedLicensePass();
          setLicenseStatus({
            checked: true,
            isProActive: false,
            isMasterVerified: false,
            reason: 'invalid-signature',
            expiresAt: null,
            remainingMs: 0,
          });
          setRegisteredUser(null);
          setUserSessionToken(null);
          setAccessBlockReason(null);
          setAccessBlockMessage(
            data.error || 'Your session expired or could not be verified. Please sign in again online.'
          );
          try {
            localStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
            sessionStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          screenReader.announce(
            'Your session could not be verified. Please sign in again online.',
            'assertive'
          );
          return;
        }
        if (res.ok && data.valid && data.user) {
          const updatedUser = data.user as RegisteredSBrailleUser;
          updatedUser.fullName =
            (updatedUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
            updatedUser.fullName;
          if (data.licensePass) {
            storeSignedLicensePass(data.licensePass, data.licensePublicKey, data.serverTime);
            const verified = await verifySignedLicensePassForUser(updatedUser, userSessionToken);
            setLicenseStatus({
              checked: true,
              isProActive: verified.isProActive,
              isMasterVerified: verified.isMasterVerified,
              reason: verified.reason,
              expiresAt: verified.expiresAt,
              remainingMs: verified.remainingMs,
            });
            if (verified.isProActive) {
              proPauseAnnouncedRef.current = false;
            }
          }
          if (data.adminToken && updatedUser.isMasterAccount) {
            try {
              sessionStorage.setItem(
                'sbraille_admin_session_v1',
                JSON.stringify({
                  token: data.adminToken,
                  username: data.adminUsername || updatedUser.username || 'sbraille',
                  expiresAt: data.adminExpiresAt || null,
                })
              );
            } catch {
              // Ignore storage errors
            }
          }
          setRegisteredUser(updatedUser);
          setAccessBlockReason(null);
          setAccessBlockMessage('');
          markDailyOnlineVerifiedNow();
          setDailyCheckNeedsOnline(false);
          if (!dailyAutoAnnouncedRef.current && autoSignInNextTime) {
            dailyAutoAnnouncedRef.current = true;
            screenReader.announce(
              `Automatically signed in as ${updatedUser.fullName || updatedUser.username}. Verified for today.`,
              'polite'
            );
          }
          try {
            const serialized = JSON.stringify({ user: updatedUser, userToken: userSessionToken });
            sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
            if (autoSignInNextTime) {
              localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
            }
          } catch {
            // Ignore storage errors
          }
          return;
        }
        if (res.status === 403 && data.reason === 'banned') {
          clearSignedLicensePass();
          if (data.user) {
            setRegisteredUser(data.user as RegisteredSBrailleUser);
          }
          setAccessBlockReason('banned');
          setAccessBlockMessage(
            data.error || data.message || 'Your access has been temporarily suspended by the administrator.'
          );
          screenReader.announce(
            data.error || data.message || 'Your access has been temporarily suspended.',
            'assertive'
          );
        } else if (res.status === 403 && data.reason === 'expired') {
          clearSignedLicensePass();
          if (data.user) {
            setRegisteredUser(data.user as RegisteredSBrailleUser);
          }
          setAccessBlockReason('expired');
          setAccessBlockMessage(
            data.error ||
              data.message ||
              'Your access duration has expired. Please contact Shahid Sohail Zafar for a license extension.'
          );
          screenReader.announce(data.error || data.message || 'Your access duration has expired.', 'assertive');
        } else if (res.status === 404 && data.reason === 'removed') {
          clearSignedLicensePass();
          setAccessBlockReason('removed');
          setAccessBlockMessage(
            data.error ||
              data.message ||
              'Your registration record was removed. Please re-register on the Welcome screen.'
          );
          setRegisteredUser(null);
          setUserSessionToken(null);
          try {
            localStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
        }
      } catch {
        // Offline fallback preserves cached registeredUser — strict 24h signed pass check still governs Pro access
      }
    },
    [userSessionToken, autoSignInNextTime]
  );

  const handleUserSignOut = useCallback(async () => {
    const tokenToLogout = userSessionToken;
    setRegisteredUser(null);
    setUserSessionToken(null);
    setAccessBlockReason(null);
    setAccessBlockMessage('');
    setShowWelcomeOverlayManually(true);
    try {
      clearSignedLicensePass();
      localStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
      sessionStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
      localStorage.removeItem(LAST_DAILY_ONLINE_LOGIN_KEY);
      localStorage.removeItem('sbraille_v1_pending_offline_registration');
      sessionStorage.removeItem('sbraille_admin_session_v1');
    } catch {
      // Ignore storage errors
    }
    setLicenseStatus({
      checked: true,
      isProActive: false,
      isMasterVerified: false,
      reason: 'no-user',
      expiresAt: null,
      remainingMs: 0,
    });
    if (tokenToLogout && !tokenToLogout.startsWith('utok_offline_') && navigator.onLine) {
      try {
        await fetch('/api/user/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userToken: tokenToLogout }),
        });
      } catch {
        // Ignore network error during sign out
      }
    }
    screenReader.announce('Signed out of SBraille account. Welcome screen opened.', 'assertive');
  }, [userSessionToken]);

  const recordUserUsageToServer = useCallback(
    async (usageType: 'export' | 'emboss', pagesCount = 1) => {
      setRegisteredUser((prev) => {
        if (!prev) return prev;
        const updated: RegisteredSBrailleUser = {
          ...prev,
          exportsTodayCount:
            usageType === 'export' ? (prev.exportsTodayCount || 0) + 1 : prev.exportsTodayCount || 0,
          embossPagesTodayCount:
            usageType === 'emboss'
              ? (prev.embossPagesTodayCount || 0) + Math.max(1, pagesCount)
              : prev.embossPagesTodayCount || 0,
        };
        try {
          if (userSessionToken) {
            localStorage.setItem(
              REGISTERED_USER_STORAGE_KEY,
              JSON.stringify({ user: updated, userToken: userSessionToken })
            );
          }
        } catch {
          // Ignore storage errors
        }
        return updated;
      });

      if (!userSessionToken || userSessionToken.startsWith('utok_offline_') || !navigator.onLine) {
        return;
      }
      try {
        const res = await fetch('/api/user/record-usage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userToken: userSessionToken,
            usageType,
            pagesCount,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.user) {
          const serverUser = data.user as RegisteredSBrailleUser;
          serverUser.fullName =
            (serverUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
            serverUser.fullName;
          setRegisteredUser(serverUser);
          try {
            localStorage.setItem(
              REGISTERED_USER_STORAGE_KEY,
              JSON.stringify({ user: serverUser, userToken: userSessionToken })
            );
          } catch {
            // Ignore storage errors
          }
        }
      } catch {
        // Offline local update already applied
      }
    },
    [userSessionToken]
  );

  const handleOpenOwnerAdminPanel = useCallback(() => {
    if (!registeredUser?.isMasterAccount) return;
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setShowWelcomeOverlayManually(false);
    try {
      window.history.pushState(null, '', '/controls');
    } catch {
      // Ignore pushState restrictions
    }
    setIsSecretAdminRoute(true);
    screenReader.announce('Opened SBraille Unified Admin Control Panel.', 'assertive');
  }, [registeredUser?.isMasterAccount]);

  useEffect(() => {
    if (isSecretAdminRoute || !userSessionToken) return;
    void verifyAndHeartbeatUserSession(0);
    const interval = window.setInterval(() => {
      void verifyAndHeartbeatUserSession(30);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [isSecretAdminRoute, userSessionToken, isOnline, verifyAndHeartbeatUserSession]);

  // Strictly re-verify the server-signed 24-hour Pro license pass every 30s and on wake/focus/online.
  // Zero grace period: Pro pauses into Free Personal mode the moment 24h expires or clock tampering is detected.
  useEffect(() => {
    let cancelled = false;
    const evaluateLicensePass = async () => {
      const result = await verifySignedLicensePassForUser(registeredUser, userSessionToken);
      if (cancelled) return;
      setLicenseStatus({
        checked: true,
        isProActive: result.isProActive,
        isMasterVerified: result.isMasterVerified,
        reason: result.reason,
        expiresAt: result.expiresAt,
        remainingMs: result.remainingMs,
      });
      if (
        registeredUser &&
        !isPersonalUseRestrictedUser(registeredUser) &&
        !result.isProActive &&
        !proPauseAnnouncedRef.current &&
        result.reason !== 'no-user'
      ) {
        proPauseAnnouncedRef.current = true;
        const msg =
          result.reason === 'clock-tampered'
            ? 'Device clock change detected. SBraille Pro is paused and switched to Free Personal mode until you verify online.'
            : 'Your 24-hour offline Pro check has expired. SBraille Pro is paused and switched to Free Personal mode until you connect online once to verify.';
        screenReader.announce(msg, 'assertive');
      } else if (result.isProActive) {
        proPauseAnnouncedRef.current = false;
      }
      advanceMonotonicClock();
    };

    void evaluateLicensePass();
    const timer = window.setInterval(() => {
      void evaluateLicensePass();
    }, 30000);
    const handleRevalidate = () => {
      void evaluateLicensePass();
    };
    window.addEventListener('online', handleRevalidate);
    window.addEventListener('focus', handleRevalidate);
    document.addEventListener('visibilitychange', handleRevalidate);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('online', handleRevalidate);
      window.removeEventListener('focus', handleRevalidate);
      document.removeEventListener('visibilitychange', handleRevalidate);
    };
  }, [registeredUser, userSessionToken, isOnline]);

  // Daily online login requirement: go online once each day to verify the account.
  // If Automatic Sign-In is ON, verify silently in the background as soon as online.
  // If Automatic Sign-In is OFF, gently require signing in once on each new day.
  const hasRegisteredUser = Boolean(registeredUser);
  useEffect(() => {
    if (isSecretAdminRoute || !requireWelcomeGate || !hasRegisteredUser) {
      setDailyCheckNeedsOnline(false);
      return;
    }

    const evaluateDailyCheck = () => {
      if (!isDailyOnlineLoginDue()) {
        setDailyCheckNeedsOnline(false);
        return;
      }
      if (!autoSignInNextTime) {
        setShowWelcomeOverlayManually(true);
        screenReader.announce(
          'Daily sign-in check required. Please sign in online once today, or turn on Automatic Sign-In.',
          'polite'
        );
        return;
      }
      if (navigator.onLine && userSessionToken) {
        setDailyCheckNeedsOnline(false);
        void verifyAndHeartbeatUserSession(0);
      } else {
        setDailyCheckNeedsOnline(true);
        screenReader.announce(
          'Daily online sign-in check needed. Please connect to the internet once today so SBraille can sign you in automatically. Your offline workspace stays ready.',
          'polite'
        );
      }
    };

    evaluateDailyCheck();
    const handleOnline = () => evaluateDailyCheck();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        evaluateDailyCheck();
      }
    };
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isSecretAdminRoute, requireWelcomeGate, hasRegisteredUser, userSessionToken, autoSignInNextTime, isOnline, verifyAndHeartbeatUserSession]);

  // Debounced 24-hour user file retention sync whenever user is actively composing or editing a document
  useEffect(() => {
    if (isSecretAdminRoute || !hasActiveDocument) return;
    if (rawAscii.trim().length === 0 && printText.trim().length === 0) return;

    const timer = window.setTimeout(() => {
      void syncUserFile24hToServer('live-workspace', {
        fileName: documentTitle || 'Untitled_Braille_Book',
        tableId,
        editorMode,
        printText:
          printText.trim().length > 0
            ? printText
            : backTranslateBrailleToText(rawAscii, tableId),
        brailleAscii: rawAscii,
        pageCount: formattedBook.totalPages,
      });
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [
    isSecretAdminRoute,
    hasActiveDocument,
    documentTitle,
    tableId,
    editorMode,
    printText,
    rawAscii,
    formattedBook.totalPages,
    syncUserFile24hToServer,
  ]);

  useEffect(() => {
    const onPopState = () => {
      setIsSecretAdminRoute(checkSecretAdminRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/public-config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          applyPublicAdminConfig(data.config || data);
        }
      })
      .catch(() => {
        // Offline fallback uses local configuration
      });
    return () => {
      cancelled = true;
    };
  }, [applyPublicAdminConfig]);

  if (isSecretAdminRoute) {
    return (
      <AdminPortalWindow
        onExitToPublicApp={() => {
          try {
            window.history.pushState(null, '', '/');
          } catch {
            // Ignore pushState restrictions
          }
          setIsSecretAdminRoute(false);
          screenReader.announce('Returned to SBraille user application.', 'polite');
        }}
        onPublicConfigUpdated={applyPublicAdminConfig}
      />
    );
  }

  const shouldShowWelcomeScreen =
    requireWelcomeGate &&
    (showWelcomeOverlayManually ||
      !registeredUser ||
      !userSessionToken ||
      accessBlockReason !== null ||
      registeredUser.status === 'banned' ||
      registeredUser.status === 'expired');

  if (shouldShowWelcomeScreen) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <WelcomeAccessModal
          existingUser={registeredUser}
          userToken={userSessionToken}
          isOnline={isOnline}
          blockReason={accessBlockReason}
          blockMessage={accessBlockMessage}
          trialTemplate={trialProfileTemplate}
          welcomeSpeechEnabled={screenReader.isWelcomeAnnouncementEnabled()}
          isWelcomeSpeechPlaying={isPlayingWelcome}
          initialAccountTab={initialAccountTab}
          autoSignInNextTime={autoSignInNextTime}
          onToggleAutoSignInNextTime={(enabled) => {
            setAutoSignInNextTime(enabled);
            try {
              localStorage.setItem(AUTO_SIGNIN_NEXT_TIME_KEY, enabled ? 'true' : 'false');
              if (registeredUser && userSessionToken) {
                const serialized = JSON.stringify({ user: registeredUser, userToken: userSessionToken });
                sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                if (enabled) {
                  localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                } else {
                  localStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
                }
              }
            } catch {
              // Ignore storage error
            }
          }}
          onToggleWelcomeSpeech={() => {
            const next = !screenReader.isWelcomeAnnouncementEnabled();
            screenReader.setWelcomeAnnouncementEnabled(next);
            screenReader.announce(
              next ? 'Automatic launch welcome greeting turned ON.' : 'Automatic launch welcome greeting turned OFF.',
              'assertive'
            );
          }}
          onReplayWelcomeSpeech={() => {
            void handleTriggerWelcomeAudio('toggle');
          }}
          onStartGuidedTour={(lang) => {
            setWelcomeGuideChapter('introduction');
            setWelcomeGuideOpen(true);
            screenReader.announce(
              lang === 'ur' ? 'Opened SBraille Urdu Guided Tour.' : 'Opened SBraille English Guided Tour.',
              'polite'
            );
          }}
          onOpenBusinessVideo={(lang) => {
            setWelcomeGuideChapter('introduction');
            setWelcomeGuideOpen(true);
            screenReader.announce(
              lang === 'ur'
                ? 'Opened SBraille 5-Minute Urdu Business Showcase Video.'
                : 'Opened SBraille 5-Minute English Business Showcase Video.',
              'polite'
            );
          }}
          onOpenUserGuide={(chapterId = 'introduction') => {
            setWelcomeGuideChapter(chapterId);
            setWelcomeGuideOpen(true);
            screenReader.announce('Opened SBraille Complete User Guide.', 'polite');
          }}
          onOpenStartupWizard={() => {
            setWelcomeWizardOpen(true);
            screenReader.announce('Opened SBraille Startup Setup Wizard.', 'polite');
          }}
          onAccessGranted={(user, token, isFirstTimeEmailConfirmation, autoSignInPref) => {
            const cleanUser: RegisteredSBrailleUser = {
              ...user,
              fullName:
                (user.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
                user.fullName,
            };
            const rememberNextTime =
              typeof autoSignInPref === 'boolean' ? autoSignInPref : autoSignInNextTime;
            setAutoSignInNextTime(rememberNextTime);
            setRegisteredUser(cleanUser);
            setUserSessionToken(token);
            setAccessBlockReason(null);
            setAccessBlockMessage('');
            setInitialAccountTab('overview');
            markDailyOnlineVerifiedNow();
            setDailyCheckNeedsOnline(false);
            dailyAutoAnnouncedRef.current = true;
            proPauseAnnouncedRef.current = false;
            void verifySignedLicensePassForUser(cleanUser, token).then((verified) => {
              setLicenseStatus({
                checked: true,
                isProActive: verified.isProActive,
                isMasterVerified: verified.isMasterVerified,
                reason: verified.reason,
                expiresAt: verified.expiresAt,
                remainingMs: verified.remainingMs,
              });
            });
            // Keep the signed-in Account Hub visible right after sign-in so the user can review their account options or (for admin account only) use the Admin Panel Toggle Switch (OFF by default)
            setShowWelcomeOverlayManually(true);
            try {
              const serialized = JSON.stringify({ user: cleanUser, userToken: token });
              localStorage.setItem(AUTO_SIGNIN_NEXT_TIME_KEY, rememberNextTime ? 'true' : 'false');
              sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
              if (rememberNextTime) {
                localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
              } else {
                localStorage.removeItem(REGISTERED_USER_STORAGE_KEY);
              }
              const firstSignInWizardKey = `sbraille_first_signin_wizard_${
                cleanUser.id || cleanUser.username || cleanUser.email || 'user'
              }`;
              const hasSeenFirstWizard = localStorage.getItem(firstSignInWizardKey) === 'true';
              if (isFirstTimeEmailConfirmation || !hasSeenFirstWizard) {
                localStorage.setItem(firstSignInWizardKey, 'true');
                setWelcomeWizardOpen(true);
              }
            } catch {
              if (isFirstTimeEmailConfirmation) {
                setWelcomeWizardOpen(true);
              }
            }
          }}
          onUserUpdated={(updatedUser) => {
            const cleanUser: RegisteredSBrailleUser = {
              ...updatedUser,
              fullName:
                (updatedUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
                updatedUser.fullName,
            };
            setRegisteredUser(cleanUser);
            try {
              if (userSessionToken) {
                const serialized = JSON.stringify({ user: cleanUser, userToken: userSessionToken });
                sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                if (autoSignInNextTime) {
                  localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                }
              }
            } catch {
              // Ignore storage error
            }
          }}
          onSignOut={() => {
            void handleUserSignOut();
          }}
          onReturnToApp={
            registeredUser &&
            userSessionToken &&
            accessBlockReason === null &&
            registeredUser.status !== 'banned' &&
            registeredUser.status !== 'expired'
              ? () => {
                  setShowWelcomeOverlayManually(false);
                  screenReader.announce('Returned to SBraille workspace.', 'polite');
                }
              : undefined
          }
          onRefreshStatus={async () => {
            await verifyAndHeartbeatUserSession(0);
          }}
          onOpenAdminPanel={registeredUser?.isMasterAccount ? handleOpenOwnerAdminPanel : undefined}
        />

        {/* Complete User Guide Modal Accessible Directly Over the Welcome Page */}
        {welcomeGuideOpen && (
          <AppGuideModal
            isOpen={welcomeGuideOpen}
            asWindow={false}
            initialChapter={welcomeGuideChapter}
            initialChartTableId={guideChartTableId}
            onClose={() => setWelcomeGuideOpen(false)}
          />
        )}

        {/* Startup Setup Wizard Modal (Presented Automatically Upon First Sign-In After Email Confirmation) */}
        <StartupWizardModal
          isOpen={welcomeWizardOpen}
          settings={settings}
          currentTableId={tableId}
          speechMode={speechMode}
          visionTheme={visionTheme}
          textScale={textScale}
          largeBrailleBar={largeBrailleBar}
          boldOutlines={boldOutlines}
          extConfig={extConfig}
          userName={registeredUser?.fullName}
          userUsername={registeredUser?.username}
          registeredUser={registeredUser}
          userToken={userSessionToken}
          onUserUpdated={(updatedUser) => {
            const cleanUser: RegisteredSBrailleUser = {
              ...updatedUser,
              fullName:
                (updatedUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
                updatedUser.fullName,
            };
            setRegisteredUser(cleanUser);
            try {
              if (userSessionToken) {
                const serialized = JSON.stringify({ user: cleanUser, userToken: userSessionToken });
                sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                if (autoSignInNextTime) {
                  localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
                }
              }
            } catch {
              // Ignore storage error
            }
          }}
          onComplete={(result) => {
            setSettings(result.settings);
            if (result.extConfig) {
              setExtConfig(result.extConfig);
            }
            if (result.tableId !== tableId) {
              handleTableChange(result.tableId as LiblouisTableId);
            }
            if (result.speechMode !== speechMode) {
              handleSpeechModeChange(result.speechMode);
            }
            if (result.visionTheme !== visionTheme) {
              handleSetVisionTheme(result.visionTheme);
            }
            if (result.textScale !== textScale) {
              handleSetTextScale(result.textScale);
            }
            if (result.largeBrailleBar !== largeBrailleBar) {
              handleToggleLargeBrailleBar();
            }
            if (result.boldOutlines !== boldOutlines) {
              handleToggleBoldOutlines();
            }
          }}
          onClose={() => setWelcomeWizardOpen(false)}
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden relative"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          if (!isDragOverFile) setIsDragOverFile(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOverFile(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOverFile(false);
        const droppedFile = e.dataTransfer?.files?.[0];
        if (droppedFile) {
          void processOpenedFile(droppedFile);
        }
      }}
    >
      {/* Drag-and-Drop Overlay */}
      {isDragOverFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 border-4 border-dashed border-amber-400 flex items-center justify-center p-6 pointer-events-none"
          aria-live="polite"
        >
          <div className="bg-slate-900 border-2 border-amber-400 rounded-2xl px-8 py-6 text-center space-y-2 shadow-2xl">
            <FileText className="w-12 h-12 text-amber-400 mx-auto" aria-hidden="true" />
            <div className="text-xl font-extrabold text-white">Drop Document to Open in SBraille</div>
            <div className="text-sm text-slate-300">
              Supports .txt, .docx, .doc, .pdf, .rtf, .odt, .epub, .brf, .brl, .pef
            </div>
          </div>
        </div>
      )}

      {/* Single Accessible Skip Links for JAWS / NVDA / Narrator / TalkBack & Keyboard users */}
      <a href="#main-window-content" className="sbraille-skip-link">
        Skip to main content
      </a>
      {activeWindow === 'workspace' && hasActiveDocument && (
        <button
          type="button"
          onClick={() => editorTextareaRef.current?.focus()}
          className="sbraille-skip-link"
        >
          Skip to typing area
        </button>
      )}

      {/* Persistent Off-Screen File Input (sr-only instead of display:none to prevent mobile/WebView first-click reload quirks) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_IMPORT_ACCEPT}
        onChange={handleFileSelect}
        className="sr-only fixed -top-24 -left-24 w-px h-px opacity-0 pointer-events-none"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* ARIA Live Status Announcements for Screen Readers */}
      <div ref={ariaPoliteRef} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />
      <div ref={ariaAssertiveRef} role="alert" aria-live="assertive" aria-atomic="true" className="sr-only" />

      {/* Compact Top App Header */}
      <Header
        activeWindow={activeWindow}
        onNavigateWindow={(win) => {
          if (win === 'workspace' && !hasActiveDocument) {
            handleNewBlankDocument(true);
            return;
          }
          navigateToWindow(win);
        }}
        menuOpen={menuOpen}
        onToggleMenu={() => {
          setMenuOpen(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Navigation menu opened' : 'Navigation menu closed', 'polite');
            return next;
          });
        }}
        documentTitle={documentTitle}
        hasActiveDocument={hasActiveDocument}
        currentTableId={tableId}
        speechMode={speechMode}
        onCycleSpeechMode={handleCycleSpeechMode}
        isOnline={isOnline}
        visionTheme={visionTheme}
        onChangeVisionTheme={handleSetVisionTheme}
        textScale={textScale}
        onChangeTextScale={handleSetTextScale}
        boldOutlines={boldOutlines}
        onToggleBoldOutlines={handleToggleBoldOutlines}
        largeBrailleBar={largeBrailleBar}
        onToggleLargeBrailleBar={handleToggleLargeBrailleBar}
      />

      {/* Classic Accessible Windows Desktop Menu Bar (File, Edit, View, Braille, Insert, Tools, Help) */}
      <DesktopMenuBar
        activeWindow={activeWindow}
        hasActiveDocument={hasActiveDocument}
        editorMode={editorMode}
        activeTableLanguage={activeTableMeta.language}
        directBrailleFormat={directBrailleFormat}
        displayMode={displayMode}
        showPagePreview={showPagePreview}
        editorExpanded={editorExpanded}
        editorWordWrap={editorWordWrap}
        autoTranslate={autoTranslate}
        perkinsOpen={perkinsOpen}
        externalKeyboardEnabled={extConfig.enabled}
        isReadingAloud={isReadingAloud}
        canUndo={canUndo}
        canRedo={canRedo}
        bookmarksCount={docBookmarks.length}
        largeBrailleBar={largeBrailleBar}
        onNavigateWindow={(win, announce) => {
          if (win === 'workspace' && !hasActiveDocument) {
            handleNewBlankDocument(true);
            return;
          }
          navigateToWindow(win, announce);
        }}
        onNewBlankDocument={() => handleNewBlankDocument(false)}
        onOpenFileFromDevice={() => { void triggerOpenFilePicker(); }}
        onOpenCloudLibrary={() => {
          setCloudLibraryOpen(true);
          screenReader.announce('Opened Cloud Document Library', 'polite');
        }}
        onCloseKeepDraft={handleCloseDocumentKeepDraft}
        onDiscardAndExit={handleRequestDiscardDocument}
        onRequestExit={handleRequestExitApp}
        onUndo={handleUndoLastEdit}
        onRedo={handleRedoLastEdit}
        onCut={handleCutSelection}
        onCopySelection={handleCopySelection}
        onPaste={() => { void handlePasteIntoTypingArea(); }}
        onCopy={() => handleCopyBraille(directBrailleFormat === 'ascii' ? 'ascii' : 'unicode')}
        onSelectAll={handleSelectAllTyping}
        onOpenFind={(mode) => openFindBar(mode)}
        onFindNext={() => (showFindBar ? handleFindNavigate('next') : openFindBar('find'))}
        onFindPrev={() => (showFindBar ? handleFindNavigate('prev') : openFindBar('find'))}
        onOpenGoTo={() => setGoToModalOpen(true)}
        onClearDocument={handleClearComposer}
        onFocusEditor={handleActivateTypingArea}
        onChangeDisplayMode={(m) => {
          setDisplayMode(m);
          if (!showPagePreview) setShowPagePreview(true);
        }}
        onTogglePagePreview={() => setShowPagePreview(prev => !prev)}
        onToggleEditorExpanded={() => {
          setEditorExpanded(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Expanded editor height' : 'Standard editor height', 'polite');
            return next;
          });
        }}
        onToggleEditorWordWrap={() => {
          setEditorWordWrap(prev => {
            const next = !prev;
            screenReader.announce(next ? 'Word wrap enabled in editor' : 'Word wrap disabled in editor', 'polite');
            return next;
          });
        }}
        onToggleLargeBrailleBar={handleToggleLargeBrailleBar}
        onAdjustEditorFontSize={(delta) => {
          setEditorFontStep(prev => {
            const next = Math.max(-1, Math.min(3, prev + (delta > 0 ? 1 : -1)));
            screenReader.announce(`Editor text size step ${next}`, 'polite');
            return next;
          });
        }}
        onResetEditorFontSize={() => {
          setEditorFontStep(0);
          screenReader.announce('Editor text size reset to default', 'polite');
        }}
        onChangeEditorMode={handleSwitchEditorMode}
        onChangeDirectFormat={handleSwitchDirectFormat}
        onToggleAutoTranslate={() => setAutoTranslate(prev => !prev)}
        onManualTranslate={handleManualTranslate}
        onConvertDirectTextToDots={handleConvertDirectTextToDots}
        onBackTranslateToPrint={handleManualBackTranslate}
        onTogglePerkins={() => setPerkinsOpen(prev => !prev)}
        onToggleExternalKeyboard={handleToggleExternalKeyboard}
        onLoadSample={handleLoadSample}
        onInsertPageBreak={handleInsertPageBreak}
        onOpenBookmarks={() => {
          setBookmarksModalOpen(true);
          screenReader.announce('Opened Bookmarks and Resume Position panel', 'polite');
        }}
        onQuickDropBookmark={handleQuickDropBookmark}
        onOpenTactileImage={() => {
          setTactileImageModalOpen(true);
          screenReader.announce('Opened Tactile Image Converter', 'polite');
        }}
        onOpenHeaderFooterSettings={() => {
          setSettingsTab('headers');
          navigateToWindow('settings', 'Opened Running Header and Footer Settings');
        }}
        onOpenDisplaySettings={() => {
          setSettingsTab('braille-display');
          navigateToWindow('settings', 'Opened Braille Display Settings');
        }}
        onOpenSoundSettings={() => {
          setSettingsTab('audio');
          navigateToWindow('settings', 'Opened Voice and Typing Sound Packs Settings');
        }}
        onOpenWizard={() => {
          setSettingsTab('app');
          setOpenWizardOnMount(true);
          navigateToWindow('settings', 'Opened Startup Setup Wizard');
        }}
        onOpenDocumentOptions={() => {
          setWorkspaceMenuOpen(true);
          screenReader.announce('Opened Document Options panel', 'polite');
        }}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onSpeakCurrentLine={handleSpeakCurrentLine}
        onSpeakCursorCellDots={handleSpeakCursorCellDots}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleReadAloud={handleToggleReadAloud}
        onCycleSpeechMode={handleCycleSpeechMode}
        onOpenGuideChapter={(chapter) => {
          setGuideChapter(chapter);
          navigateToWindow('guide', 'Opened User Guide');
        }}
        onReplayWelcomeSpeech={() => { void handleTriggerWelcomeAudio('toggle'); }}
        onOpenAccountPlan={() => {
          setInitialAccountTab('overview');
          setShowWelcomeOverlayManually(true);
          screenReader.announce('Opened Account, Sign-In and Subscription window', 'polite');
        }}
        onOpenDownloadsUpdates={() => {
          setSettingsTab('app');
          navigateToWindow('settings', 'Opened Updates and Downloads settings');
        }}
        onOpenWhatsNew={() => {
          setSettingsTab('app');
          navigateToWindow('settings', 'Opened Release Notes and Updates');
        }}
        recentFiles={recentDesktopFiles}
        onOpenRecentFile={(fp) => { void handleOpenRecentDesktopFile(fp); }}
        onClearRecentFiles={() => { void handleClearRecentDesktopFiles(); }}
        onRenameDocument={() => setRenameModalOpen(true)}
        onAnnounceStatus={handleAnnounceDocumentStatus}
        onRefreshTranslate={handleRefreshBrailleTranslation}
        onRestorePreviousFocus={handleRestorePreviousFocus}
      />

      {/* Active User License / Account Status Bar (Hidden when Subscription is turned OFF in Admin Panel) */}
      {requireWelcomeGate &&
        (registeredUser ? (
          <div
            role="region"
            aria-label="Logged-in user account and transcriber status"
            className="px-3 sm:px-5 py-1.5 border-b bg-slate-950 border-slate-800 text-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
              <span
                className={`font-extrabold ${
                  isProPausedByDailyCheck
                    ? 'text-rose-300'
                    : registeredUser.profileId === 'full-access' && licenseStatus.isProActive
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {isProPausedByDailyCheck
                  ? 'Pro Paused (Go Online to Resume)'
                  : registeredUser.profileId === 'full-access' && licenseStatus.isProActive
                  ? 'Full Pro Edition'
                  : registeredUser.profileId === 'personal-free'
                    ? 'Expanded Personal Edition'
                    : 'Personal Edition (Free Forever)'}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                <strong className="text-white">
                  {(registeredUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
                    registeredUser.fullName}
                </strong>{' '}
                <span className="text-slate-400 font-mono">@{registeredUser.username || 'user'}</span>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">
                {registeredUser.profileId === 'full-access'
                  ? 'Unlimited Multi-Page Book Export & Direct Embossing'
                  : `6-Key Manual Entry: Unlimited Pages · Imported Files: 1 Page of Choice/Attempt · All Displays Unlocked (up to ${registeredUser.limits.maxBrailleDisplayCells || 32} cells)`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {registeredUser.isMasterAccount && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={false}
                  onClick={handleOpenOwnerAdminPanel}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/70 text-amber-200 font-extrabold text-xs cursor-pointer shadow flex items-center gap-1.5"
                  aria-label="Toggle Admin Control Panel ON (Currently OFF)"
                >
                  <span className="w-6 h-3.5 rounded-full bg-slate-700 p-0.5 flex items-center justify-start">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  </span>
                  <span>Admin Panel: OFF</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInitialAccountTab('overview');
                  setShowWelcomeOverlayManually(true);
                  screenReader.announce(
                    'Opened Account and Transcriber Overview window.',
                    'polite'
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-200 font-bold text-xs cursor-pointer"
              >
                Account &amp; Plan
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialAccountTab('downloads');
                  setShowWelcomeOverlayManually(true);
                  screenReader.announce(
                    'Opened SBraille Downloads page with installers and live build date and time.',
                    'polite'
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/50 text-sky-200 font-bold text-xs cursor-pointer"
              >
                Downloads
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialAccountTab('edit-profile');
                  setShowWelcomeOverlayManually(true);
                  screenReader.announce('Opened Edit Profile settings.', 'polite');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialAccountTab('change-password');
                  setShowWelcomeOverlayManually(true);
                  screenReader.announce('Opened Change Password settings.', 'polite');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Change Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialAccountTab('upgrade-pro');
                  setShowWelcomeOverlayManually(true);
                  screenReader.announce('Opened SBraille Pro Plans, Pricing, and Upgrade options.', 'polite');
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 font-extrabold text-xs cursor-pointer"
              >
                {registeredUser.profileId !== 'full-access' ? 'Plans & Upgrade to Pro' : 'Pro Plans & Extra Seats'}
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleUserSignOut();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-rose-950/80 border border-slate-700 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 font-bold text-xs cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div
            role="region"
            aria-label="Logged-out account status"
            className="px-3 sm:px-5 py-1.5 border-b bg-slate-950 border-slate-800 text-slate-300 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
          >
            <span>You are currently signed out of SBraille Transcriber.</span>
            <button
              type="button"
              onClick={() => {
                setShowWelcomeOverlayManually(true);
                screenReader.announce('Opened Welcome and Sign-In screen.', 'polite');
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Sign In / Create Free Account
            </button>
          </div>
        ))}

      {/* Accessible Live Broadcast Banner (Only shown when enabled by Administrator) */}
      {publicBroadcastBanner?.broadcastBannerEnabled &&
        publicBroadcastBanner?.broadcastBannerMessage &&
        !broadcastDismissed && (
          <div
            role="region"
            aria-label={publicBroadcastBanner.broadcastBannerTitle || 'SBraille Official Update Notice'}
            aria-live="polite"
            className={`px-4 py-2.5 border-b flex items-center justify-between gap-4 shrink-0 ${
              publicBroadcastBanner.broadcastBannerTone === 'amber'
                ? 'bg-amber-950/90 border-amber-500 text-amber-100'
                : publicBroadcastBanner.broadcastBannerTone === 'info'
                ? 'bg-sky-950/90 border-sky-500 text-sky-100'
                : 'bg-emerald-950/90 border-emerald-500 text-emerald-100'
            }`}
          >
            <div className="text-xs sm:text-sm">
              <strong className="font-bold mr-2">
                {publicBroadcastBanner.broadcastBannerTitle || 'SBraille Notice'}:
              </strong>
              <span>{publicBroadcastBanner.broadcastBannerMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setBroadcastDismissed(true)}
              aria-label="Dismiss announcement notice"
              className="px-2.5 py-1 rounded bg-slate-900/80 hover:bg-slate-800 text-xs font-semibold text-white shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

      {/* Accessible Slide-Down / Drawer Navigation Menu (Switches Windows cleanly) */}
      {menuOpen && (
        <div
          id="sbraille-window-menu"
          className="fixed inset-0 z-50 bg-black/75 flex justify-start"
          role="dialog"
          aria-modal="true"
          aria-label="SBraille Application Windows Menu"
          onClick={() => setMenuOpen(false)}
        >
          <nav
            ref={menuNavRef}
            className="w-full max-w-xs sm:max-w-sm bg-slate-900 border-r-2 border-amber-400/50 h-full p-4 flex flex-col gap-3 overflow-y-auto shadow-2xl"
            aria-label="Application Windows"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-700">
              <div>
                <h2 className="text-lg font-extrabold text-white">SBraille Menu</h2>
                <p className="text-xs sm:text-sm text-slate-300">Choose a window to open</p>
              </div>
              <button
                ref={menuCloseBtnRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-2 border-slate-600 min-h-[48px] min-w-[48px] flex items-center justify-center"
                aria-label="Close navigation menu"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 flex-1">
              <div className="space-y-2" role="group" aria-labelledby="menu-group-docs">
                <h3 id="menu-group-docs" className="text-xs font-extrabold uppercase tracking-wider text-amber-300 px-1">
                  Documents
                </h3>

                <button
                  type="button"
                  onClick={() => navigateToWindow('home', 'Start Menu opened')}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'home'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Start Menu</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNewBlankDocument(false)}
                  className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-white border-2 border-slate-700 transition"
                >
                  <Edit3 className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>New Blank Document</span>
                </button>

                {hasActiveDocument && (
                  <button
                    type="button"
                    onClick={() => navigateToWindow('workspace', `Opened workspace for ${documentTitle}`)}
                    className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                      activeWindow === 'workspace'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                    }`}
                  >
                    <BookMarked className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Open Composer: {documentTitle}</span>
                  </button>
                )}

                {savedDraft && (
                  <button
                    type="button"
                    onClick={handleOpenLastSavedDraft}
                    className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-emerald-300 border-2 border-emerald-500/40 transition"
                  >
                    <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Last Saved Draft: {savedDraft.title}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-file-open-trigger="true"
                  onClick={() => {
                    void triggerOpenFilePicker();
                  }}
                  className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-white border-2 border-slate-700 transition"
                >
                  <FileCode className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Open File from Device</span>
                </button>

                {hasActiveDocument && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateToWindow('reader', 'Opened Reading Mode with Auto-Scroll')}
                      className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                        activeWindow === 'reader'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                      }`}
                    >
                      <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Reading Mode (Auto-Scroll)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToWindow('export', 'Opened Save and Export window')}
                      className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                        activeWindow === 'export'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                      }`}
                    >
                      <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Save &amp; Export</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center')}
                      className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                        activeWindow === 'emboss'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 hover:bg-slate-800 text-emerald-300 border-slate-700'
                      }`}
                    >
                      <Printer className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Direct Emboss (Alt + X)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCloseDocumentKeepDraft}
                      className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-white border-2 border-slate-700 transition"
                    >
                      <Home className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                      <span>Close Document (Keep Draft)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRequestDiscardDocument}
                      className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-rose-950/50 hover:bg-rose-950/80 text-rose-200 border-2 border-rose-500/60 transition"
                    >
                      <LogOut className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                      <span>Discard &amp; Exit Without Saving</span>
                    </button>
                  </>
                )}
              </div>

              <div className="space-y-2" role="group" aria-labelledby="menu-group-tools">
                <h3 id="menu-group-tools" className="text-xs font-extrabold uppercase tracking-wider text-amber-300 px-1">
                  Tools &amp; Settings
                </h3>

                <button
                  type="button"
                  onClick={() => {
                    setTablesInitialView('browse');
                    navigateToWindow('tables', 'Opened 330+ Languages and 372 Braille Tables window');
                  }}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'tables' && tablesInitialView === 'browse'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  <Layers className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>330+ Languages &amp; {allAvailableTables.length} Tables ({activeTableMeta.language})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTablesInitialView('customise');
                    navigateToWindow('tables', 'Opened Customise, Import and Export Braille Tables window');
                  }}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'tables' && tablesInitialView === 'customise'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-950 hover:bg-slate-800 text-emerald-300 border-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Customise &amp; Import Tables</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('dimensions');
                    navigateToWindow('settings', 'Opened Settings window');
                  }}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'settings'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  <Sliders className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Settings &amp; Braille Display</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('headers');
                    navigateToWindow('settings', 'Opened Running Header and Footer Settings');
                  }}
                  className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-sky-300 border-2 border-slate-700 transition"
                >
                  <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Running Header &amp; Footer (Alt + F)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('app');
                    setOpenWizardOnMount(true);
                    navigateToWindow('settings', 'Opened Startup Setup Wizard');
                  }}
                  className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-amber-300 border-2 border-amber-400/50 transition"
                >
                  <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Startup Setup Wizard (Alt + U)</span>
                </button>

                <button
                  type="button"
                  onClick={handleCycleVisionTheme}
                  className="w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] bg-slate-950 hover:bg-slate-800 text-amber-300 border-2 border-amber-400/50 transition"
                >
                  <Contrast className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Colors: {getVisionThemeMeta(visionTheme).shortLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGuideChapter('introduction');
                    navigateToWindow('guide', 'Opened User Guide window');
                  }}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'guide' && guideChapter !== 'braille-charts'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>User Guide &amp; Help</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGuideChartTableId(tableId);
                    setGuideChapter('braille-charts');
                    navigateToWindow('guide', 'Opened Braille Charts in User Guide');
                  }}
                  className={`w-full px-4 py-3 rounded-xl text-left text-base font-bold flex items-center gap-3 min-h-[52px] border-2 transition ${
                    activeWindow === 'guide' && guideChapter === 'braille-charts'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  <Grid className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Braille Charts ({allAvailableTables.length} Tables)</span>
                </button>

                {registeredUser?.isMasterAccount && (
                  <button
                    type="button"
                    onClick={handleOpenOwnerAdminPanel}
                    className="w-full px-4 py-3 rounded-xl text-left text-base font-extrabold flex items-center gap-3 min-h-[52px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-emerald-200 transition shadow"
                  >
                    <Sliders className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Admin Control Panel (/controls)</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2 text-xs text-slate-400">
              <div>
                SBraille V1.0 Made with love and care by <strong className="text-amber-400">Shahid Sohail Zafar</strong>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://wa.me/923005155202"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold min-h-[36px] inline-flex items-center"
                >
                  WhatsApp: +923005155202
                </a>
                <a
                  href="mailto:rjssz@live.com"
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-300 font-semibold min-h-[36px] inline-flex items-center"
                >
                  rjssz@live.com
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}

      {/* Accessible Pro Pause / Daily Online Sign-In Notice */}
      {isProPausedByDailyCheck ? (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-rose-950/95 border-b-2 border-rose-400 text-rose-50 px-4 py-2.5 text-sm font-semibold flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            {licenseStatus.reason === 'clock-tampered'
              ? 'Device clock change detected — Pro features are paused and running in Free Personal mode until verified online.'
              : 'Your 24-hour offline Pro check has expired (no grace period). Pro features are paused and running in Free Personal mode until you connect online once to verify.'}
          </span>
          <button
            type="button"
            onClick={() => void verifyAndHeartbeatUserSession(0)}
            className="px-3 py-1.5 rounded-lg bg-rose-400 text-slate-950 font-extrabold text-xs min-h-[36px] whitespace-nowrap"
          >
            Verify Online Now
          </button>
        </div>
      ) : (
        dailyCheckNeedsOnline &&
        activeAccountUser && (
          <div
            role="status"
            aria-live="polite"
            className="bg-amber-950/90 border-b-2 border-amber-400 text-amber-100 px-4 py-2.5 text-sm font-semibold flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              Daily online sign-in check needed once today. Connect to the internet to verify your account automatically — Free offline tools stay ready in the meantime.
            </span>
            <button
              type="button"
              onClick={() => void verifyAndHeartbeatUserSession(0)}
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[36px] whitespace-nowrap"
            >
              Check Now
            </button>
          </div>
        )
      )}

      {/* Accessible Native Installer Update Available Notice (Windows, Android, Linux) */}
      {nativeUpdate && (
        <div
          role="status"
          aria-live="polite"
          className="bg-sky-950/95 border-b-2 border-sky-400 text-sky-50 px-4 py-2.5 text-sm font-semibold flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            New SBraille update available: <strong>{nativeUpdate.displayVersion}</strong> ({nativeUpdate.builtAtLabel}
            {nativeUpdate.sizeLabel ? ` · ${nativeUpdate.sizeLabel}` : ''}). Download the latest{' '}
            {nativeUpdate.platformLabel} installer to get new fixes and features.
          </span>
          <div className="flex items-center gap-2">
            <a
              href={nativeUpdate.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-extrabold text-xs min-h-[36px] inline-flex items-center whitespace-nowrap"
            >
              Download Update
            </a>
            <button
              type="button"
              onClick={dismissNativeUpdate}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-sky-400/50 text-sky-100 font-bold text-xs min-h-[36px] whitespace-nowrap"
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* SINGLE ACTIVE WINDOW ROUTER */}
      <main
        id="main-window-content"
        tabIndex={-1}
        aria-label={`SBraille active window: ${activeWindow}`}
        className="flex-1 flex flex-col min-h-0 overflow-hidden focus:outline-none"
      >
        {/* 1. START MENU / HOME WINDOW */}
        {activeWindow === 'home' && (
          <HomeWindow
            savedDraft={savedDraft}
            hasActiveSessionDoc={hasActiveDocument}
            activeDocTitle={documentTitle}
            currentTableId={tableId}
            brailleDisplayModelId={displayModel.id}
            brailleDisplayCells={displayCells}
            embosserModelId={settings.embosser?.modelId}
            speechMode={speechMode}
            isOnline={isOnline}
            totalTablesCount={getAllAvailableTables().length}
            onNewBlankDocument={() => handleNewBlankDocument(false)}
            onResumeActiveDocument={() => navigateToWindow('workspace', `Resumed ${documentTitle}`)}
            onOpenSavedDraft={handleOpenLastSavedDraft}
            onOpenBrfFile={() => {
              void triggerOpenFilePicker();
            }}
            onOpenEmboss={() => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center')}
            onOpenTables={() => navigateToWindow('tables', 'Opened 330+ Languages and 372 Braille Tables window')}
            onOpenSettings={() => {
              setSettingsTab('dimensions');
              navigateToWindow('settings', 'Opened Settings window');
            }}
            onOpenWizard={() => {
              setSettingsTab('app');
              setOpenWizardOnMount(true);
              navigateToWindow('settings', 'Opened Startup Setup Wizard');
            }}
            onOpenGuide={() => {
              setGuideChapter('introduction');
              navigateToWindow('guide', 'Opened User Guide window');
            }}
            onOpenPlansAndPricing={() => {
              setInitialAccountTab('upgrade-pro');
              setShowWelcomeOverlayManually(true);
              screenReader.announce('Opened Official SBraille Pro Plans and Book Conversion Rates.', 'polite');
            }}
            onOpenCloudLibrary={() => {
              setCloudLibraryOpen(true);
              screenReader.announce('Opened Cloud Document Library.', 'polite');
            }}
            onOpenLocalLibrary={() => {
              void handleOpenLocalLibrary();
            }}
            localLibraryHint={localLibraryHint}
            cloudDocsCount={cloudDocs.length}
            isCloudSignedIn={Boolean(cloudUser)}
            visionTheme={visionTheme}
            onChangeVisionTheme={handleSetVisionTheme}
            textScale={textScale}
            onChangeTextScale={handleSetTextScale}
            boldOutlines={boldOutlines}
            onToggleBoldOutlines={handleToggleBoldOutlines}
          />
        )}

        {/* 2. PROFESSIONAL DESKTOP COMPOSER WORKSPACE (ONE UNIFIED TOOLBAR · CLEAN DISPLAY · FOCUSED EDITOR) */}
        {activeWindow === 'workspace' && (
          <div className="flex-1 flex flex-col min-h-0 w-full px-1.5 sm:px-2.5 py-1.5 gap-1.5 overflow-hidden">
            {/* SINGLE COMPACT DESKTOP WORKSPACE BAR — Eliminates scattered duplicate buttons for fast screen-reader & keyboard navigation */}
            <section
              className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1 shrink-0"
              aria-label="Document toolbar"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Left: Document Title + Active Table + Segmented Input Mode */}
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1
                      ref={workspaceHeadingRef}
                      tabIndex={-1}
                      className="text-sm sm:text-base font-bold text-white truncate max-w-[200px] sm:max-w-[260px] focus:outline-none"
                    >
                      {documentTitle || 'Untitled_Braille_Book'}
                    </h1>
                    <button
                      type="button"
                      onClick={() => navigateToWindow('tables', 'Opened Braille Tables to switch translation table')}
                      className="text-xs text-amber-300 hover:text-amber-200 hover:underline font-medium truncate max-w-[180px] text-left cursor-pointer"
                      aria-label={`Active Braille table: ${activeTableMeta.name}. Press F7 to switch.`}
                      title="Switch Braille Table (F7)"
                    >
                      {activeTableMeta.name}
                    </button>
                  </div>

                  {/* Segmented Input Mode Switch */}
                  <div
                    className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-700"
                    role="tablist"
                    aria-label="Input Mode"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editorMode === 'braille'}
                      onClick={() => handleSwitchEditorMode('braille')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition min-h-[28px] whitespace-nowrap cursor-pointer ${
                        editorMode === 'braille'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Direct Braille
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={editorMode === 'print'}
                      onClick={() => handleSwitchEditorMode('print')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition min-h-[28px] whitespace-nowrap cursor-pointer ${
                        editorMode === 'print'
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Translate ({activeTableMeta.language})
                    </button>
                  </div>
                </div>

                {/* Right: 3 Clean Primary Actions (All secondary options unified in Editor Options F8 & Menu Bar) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceMenuOpen(true);
                      screenReader.announce('Opened unified Editor and Document Options', 'polite');
                    }}
                    aria-expanded={workspaceMenuOpen}
                    aria-haspopup="dialog"
                    className="px-2.5 h-8 rounded-md bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    aria-label="Editor and Document Options (F8)"
                    title="All editor, formatting, display, bookmark, image, and accessibility options (F8)"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Editor Options (F8)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center')}
                    className="px-2.5 h-8 rounded-md bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    aria-label="Emboss document (Ctrl + P)"
                    title="Direct Braille Emboss (Ctrl + P)"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Emboss</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToWindow('export', 'Opened Save and Export window')}
                    className="px-3 h-8 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    aria-label="Save and Export (Ctrl + S)"
                    title="Save & Export (Ctrl + S / F12)"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Save / Export</span>
                  </button>
                </div>
              </div>

              {/* Smart Auto-Resume Inline Notice (Shown cleanly when reopening a saved draft, file, or cloud book) */}
              {resumeBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="bg-emerald-950/50 border border-emerald-500/50 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-emerald-100 tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <History className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-white">Resumed where you left off</span>
                    <span className="text-emerald-300/70" aria-hidden="true">·</span>
                    <span>
                      Line {resumeBanner.line}, Col {resumeBanner.col} · Page {isFreePersonalPlanUser ? 1 : resumeBanner.page}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToDocumentPosition(
                          resumeBanner.cursorIndex,
                          resumeBanner.line,
                          resumeBanner.col,
                          resumeBanner.page,
                          'last reading spot'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs min-h-[36px] cursor-pointer"
                    >
                      Jump to Spot
                    </button>
                    <button
                      type="button"
                      onClick={() => setResumeBanner(null)}
                      className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                      aria-label="Dismiss resume notification"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {/* Feature #34: Advanced Braille Find & Replace Bar (Print Text OR Exact Braille Dot Pattern) */}
              {showFindBar && (
                <div
                  role="region"
                  aria-label={`Advanced Find and Replace in ${editorMode === 'braille' ? 'Direct Braille' : 'Print Text'}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      closeFindBar(true);
                    }
                  }}
                  className="bg-slate-950 px-3 py-2.5 rounded-xl border-2 border-sky-400 space-y-2 shadow-lg"
                >
                  {/* Dedicated ARIA Live Region so Screen Readers announce every Find / Replace / Replace All result */}
                  <div
                    role="status"
                    aria-live="assertive"
                    aria-atomic="true"
                    className="sr-only"
                  >
                    {findReplaceLiveMsg}
                  </div>

                  {/* Row 0: Search Mode Tabs (Print/Text vs Braille Dots) + Match Options */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700"
                        role="tablist"
                        aria-label="Search Mode"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={findSearchMode === 'text'}
                          onClick={() => {
                            setFindSearchMode('text');
                            setActiveFindMatchIdx(-1);
                            screenReader.announce('Find mode switched to Print and Text search', 'polite');
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold min-h-[34px] cursor-pointer transition ${
                            findSearchMode === 'text'
                              ? 'bg-sky-400 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Print / Text
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={findSearchMode === 'dots'}
                          onClick={() => {
                            setFindSearchMode('dots');
                            setActiveFindMatchIdx(-1);
                            screenReader.announce(
                              'Find mode switched to Braille Dot Pattern search. Type dot numbers like 456 23456, Unicode Braille, or Braille ASCII.',
                              'polite'
                            );
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold min-h-[34px] cursor-pointer transition ${
                            findSearchMode === 'dots'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Braille Dots (e.g. 456 23456)
                        </button>
                      </div>

                      {findSearchMode === 'text' && editorMode === 'print' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFindMatchCase((prev) => !prev);
                              setActiveFindMatchIdx(-1);
                            }}
                            aria-pressed={findMatchCase}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-bold min-h-[34px] cursor-pointer transition ${
                              findMatchCase
                                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                            }`}
                            title="Match exact uppercase/lowercase"
                          >
                            Match Case (Aa)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFindWholeWord((prev) => !prev);
                              setActiveFindMatchIdx(-1);
                            }}
                            aria-pressed={findWholeWord}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-bold min-h-[34px] cursor-pointer transition ${
                              findWholeWord
                                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                            }`}
                            title="Match whole words only"
                          >
                            Whole Word
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-slate-400">
                      {findSearchMode === 'dots'
                        ? editorMode === 'print'
                          ? `Matches dots across ${activeTableMeta.name}`
                          : 'Matches exact dot sequence in Braille editor'
                        : editorMode === 'braille'
                        ? 'Direct Braille search'
                        : 'Text search'}
                    </div>
                  </div>

                  {/* Row 1: Find Input + Match Counter + Previous / Next + Close */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-slate-900 border border-slate-700 focus-within:border-sky-400 rounded-lg px-2.5">
                      <Search className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                      <label htmlFor="sbraille-find-input" className="sr-only">
                        {findSearchMode === 'dots'
                          ? 'Find Braille dot pattern such as 456 23456 or Unicode Braille'
                          : `Find ${editorMode === 'braille' ? 'Braille dots or ASCII' : 'text'}`}
                      </label>
                      <input
                        id="sbraille-find-input"
                        ref={findInputRef}
                        type="search"
                        value={findQuery}
                        onChange={e => {
                          setFindQuery(e.target.value);
                          setActiveFindMatchIdx(-1);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleFindNavigate(e.shiftKey ? 'prev' : 'next');
                          }
                        }}
                        placeholder={
                          findSearchMode === 'dots'
                            ? 'Enter dot numbers (456 23456 or 1 6 123 125), Unicode ⠸⠾, or ASCII...'
                            : editorMode === 'braille'
                            ? 'Find Braille (dots ⠁⠃⠉ or ASCII)...'
                            : 'Find text (Urdu, English, Arabic)...'
                        }
                        className={`flex-1 bg-transparent text-sm sm:text-base text-white placeholder-slate-400 focus:outline-none min-h-[42px] ${
                          findSearchMode === 'text' && editorMode === 'braille' && directBrailleFormat === 'unicode'
                            ? 'braille-font'
                            : ''
                        }`}
                        aria-describedby="sbraille-find-match-count"
                      />
                      <span
                        id="sbraille-find-match-count"
                        className="text-xs font-extrabold px-2 py-0.5 rounded bg-slate-800 text-sky-300 whitespace-nowrap tabular-nums"
                        aria-live="polite"
                      >
                        {findQuery.length === 0
                          ? (findSearchMode === 'dots' ? 'Dot Pattern' : editorMode === 'braille' ? 'Braille' : 'Text')
                          : !hasValidFindQuery
                          ? 'Invalid dots'
                          : findMatches.length === 0
                          ? '0 matches'
                          : activeFindMatchIdx >= 0
                          ? `${activeFindMatchIdx + 1} / ${findMatches.length}`
                          : `${findMatches.length} found`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleFindNavigate('prev')}
                        disabled={!hasValidFindQuery}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-white font-bold text-sm min-h-[42px] min-w-[42px] flex items-center justify-center gap-1 cursor-pointer"
                        aria-label="Find previous match"
                        title="Find Previous (Shift+Enter)"
                      >
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Prev</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFindNavigate('next')}
                        disabled={!hasValidFindQuery}
                        className="px-3.5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-40 text-slate-950 font-extrabold text-sm min-h-[42px] flex items-center justify-center gap-1 cursor-pointer"
                        aria-label="Find next match"
                        title="Find Next (Enter)"
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        <span>Next</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => closeFindBar(true)}
                        className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
                        aria-label="Close Find and Replace bar and return to typing area"
                        title="Close (Escape)"
                      >
                        <X className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Live Parsed Braille Dot Preview Strip (when in Braille Dots Mode) */}
                  {findSearchMode === 'dots' && parsedFindDotQuery && parsedFindDotQuery.isValid && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-slate-200 tabular-nums">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-amber-300 font-bold">Pattern:</span>
                        <span className="braille-font text-base text-white tracking-wider" aria-label={`Braille cells for dots ${parsedFindDotQuery.dotsSummary}`}>
                          {parsedFindDotQuery.unicode}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span>Dots: <strong className="text-amber-200 font-mono">{parsedFindDotQuery.dotsSummary}</strong></span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span>ASCII: <strong className="text-sky-300 font-mono">{parsedFindDotQuery.ascii}</strong></span>
                      </div>
                      {activeFindMatchIdx >= 0 && findMatches[activeFindMatchIdx] && (
                        <div className="text-emerald-300 truncate max-w-full">
                          Line {findMatches[activeFindMatchIdx].line}, Col {findMatches[activeFindMatchIdx].col}:{' '}
                          <strong className="text-white">{findMatches[activeFindMatchIdx].matchedText}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Row 2: Replace Input + Replace + Replace All */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-slate-900 border border-slate-700 focus-within:border-amber-400 rounded-lg px-2.5">
                      <Replace className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                      <label htmlFor="sbraille-replace-input" className="sr-only">
                        Replace with {editorMode === 'braille' ? 'Braille dot numbers, dots, or ASCII' : 'text'}
                      </label>
                      <input
                        id="sbraille-replace-input"
                        ref={replaceInputRef}
                        type="text"
                        value={replaceQuery}
                        onChange={e => setReplaceQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleReplaceCurrent();
                          }
                        }}
                        placeholder={
                          editorMode === 'braille'
                            ? findSearchMode === 'dots'
                              ? 'Replace with dot numbers (e.g. 1 56), Unicode, or ASCII...'
                              : 'Replace with Braille (dots ⠁⠃⠉ or ASCII)...'
                            : 'Replace matched print text with...'
                        }
                        className={`flex-1 bg-transparent text-sm sm:text-base text-white placeholder-slate-400 focus:outline-none min-h-[42px] ${
                          findSearchMode === 'text' && editorMode === 'braille' && directBrailleFormat === 'unicode'
                            ? 'braille-font'
                            : ''
                        }`}
                      />
                      {parsedReplaceDotPreview && parsedReplaceDotPreview.isValid && (
                        <span className="braille-font text-sm text-amber-300 shrink-0" title={`Dots: ${parsedReplaceDotPreview.dotsSummary}`}>
                          {parsedReplaceDotPreview.unicode}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleReplaceCurrent}
                        disabled={!hasValidFindQuery || findMatches.length === 0}
                        className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-sm min-h-[42px] flex items-center gap-1.5 cursor-pointer"
                        aria-label={`Replace current match${findMatches.length > 0 ? ` (${findMatches.length} found)` : ''}`}
                        title="Replace current match (Enter in Replace box)"
                      >
                        <Replace className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleReplaceAll}
                        disabled={!hasValidFindQuery || findMatches.length === 0}
                        className="px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 font-extrabold text-sm min-h-[42px] flex items-center gap-1.5 cursor-pointer"
                        aria-label={`Replace all ${findMatches.length} matches`}
                        title="Replace all matches in document"
                      >
                        <ReplaceAll className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Replace All{findMatches.length > 0 ? ` (${findMatches.length})` : ''}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* MIDDLE REGION: BRAILLE PAGE DISPLAY (Single active display: Braille Page Layout by default, or single-line bar when preview is toggled off) */}
            <section
              className={showPagePreview ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'shrink-0 flex flex-col'}
              aria-label={showPagePreview ? 'Braille Page Display directly above typing area' : 'Single-Line Braille Display directly above typing area'}
            >
              <BrailleDisplay
                mode={displayMode}
                onChangeMode={(nextMode) => {
                  setDisplayMode(nextMode);
                  if (!showPagePreview) setShowPagePreview(true);
                }}
                book={formattedBook}
                rawAscii={rawAscii}
                rawUnicode={rawUnicode}
                printText={printText}
                currentPage={currentPage}
                activeCursorLine={cursorPos.line}
                activeCursorCol={cursorPos.col}
                tableId={tableId}
                onPageChange={(nextPage) => {
                  if (isFreePersonalPlanUser && nextPage > 1) {
                    openProFeaturePrompt(
                      'Full Multi-Page Embossing Display',
                      'In the Free Personal Edition, Embossing Display Mode previews Page 1 only. To browse every page of multi-page books in Embossing Display Mode, choose an SBraille Pro plan that suits your work.'
                    );
                    return;
                  }
                  setCurrentPage(nextPage);
                }}
                settings={settings}
                onUpdateBrailleDisplayConfig={(updatedDisplay) =>
                  setSettings(prev => ({ ...prev, brailleDisplay: updatedDisplay }))
                }
                onTextChange={(nextAscii) => syncFromAscii(nextAscii)}
                showPagePreview={showPagePreview && activeAccountUser?.features.allowEmbossingDisplayMode !== false}
                extraLargeBrailleBar={largeBrailleBar}
                onToggleExtraLargeBrailleBar={handleToggleLargeBrailleBar}
                personalUseSingleLineMode={Boolean(
                  activeAccountUser && activeAccountUser.features.allowEmbossingDisplayMode === false
                )}
                limitEmbossingDisplayToFirstPage={isFreePersonalPlanUser}
                maxDisplayCellsLimit={
                  activeAccountUser?.limits.maxBrailleDisplayCells ||
                  (activeAccountUser?.profileId === 'personal-trial' ? 32 : 80)
                }
                onRequestFullLicense={openUpgradeProPlans}
                onProFeatureBlocked={openProFeaturePrompt}
              />
            </section>

            {/* BOTTOM REGION: CLEAN, FOCUSED, SCREEN-READER-FRIENDLY EDITOR */}
            <section
              className={`${
                showPagePreview ? 'shrink-0' : 'flex-1 min-h-0'
              } bg-slate-900 border border-slate-600 focus-within:border-amber-400 rounded-md p-2.5 flex flex-col gap-1.5 transition-colors`}
              aria-label="Typing Area"
            >
              {/* Minimal single-line editor header — eliminates 12 duplicate icon tab stops before the typing box */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-800 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      editorMode === 'braille' ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-slate-100 truncate">
                    {editorMode === 'braille'
                      ? `Direct Braille Editor (${directBrailleFormat === 'unicode' ? 'Unicode Dots' : 'ASCII BRF'})`
                      : `Translate Editor · ${activeTableMeta.language}`}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {editorMode === 'braille' && extConfig.enabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuietPerkinsPad(prev => {
                          const next = !prev;
                          setPadNavAnnouncement('');
                          window.setTimeout(() => {
                            if (next) quietPadRef.current?.focus();
                            else editorTextareaRef.current?.focus();
                          }, 30);
                          screenReader.announce(
                            next ? 'Quiet 6-key pad active' : 'Standard textbox active',
                            'polite'
                          );
                          return next;
                        });
                      }}
                      aria-pressed={quietPerkinsPad}
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold min-h-[26px] cursor-pointer whitespace-nowrap ${
                        quietPerkinsPad
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                      title="Quiet 6-Key Pad stops screen readers from announcing raw F, D, S, J, K, L letters while chording"
                    >
                      {quietPerkinsPad ? 'Quiet 6-Key Pad: On' : 'Quiet 6-Key Pad'}
                    </button>
                  )}
                  <span className="hidden md:inline text-[11px] text-slate-400">
                    F8: Options · Ctrl+F: Find · Ctrl+G: Go To
                  </span>
                </div>
              </div>

              {editorMode === 'braille' ? (
                extConfig.enabled && quietPerkinsPad ? (
                  <div
                    ref={quietPadRef}
                    role="application"
                    tabIndex={0}
                    aria-label="6-key Perkins typing pad"
                    onKeyDown={(e) => {
                      if (e.ctrlKey || e.metaKey || e.altKey) return;
                      const text = directInputTextRef.current;
                      const pos = Math.max(0, Math.min(text.length, savedCursorIndexRef.current));
                      const lines = text.split('\n');
                      const beforeLines = text.slice(0, pos).split('\n');
                      const lineIdx = beforeLines.length - 1;
                      const colIdx = beforeLines[lineIdx].length;

                      const commitNav = (nextPos: number, announceCell: boolean) => {
                        const clamped = Math.max(0, Math.min(text.length, nextPos));
                        savedCursorIndexRef.current = clamped;
                        updateCursorLineColFromText(text, clamped);
                        const ch = text[clamped];
                        if (announceCell) {
                          if (!ch) setPadNavAnnouncement('End of document');
                          else if (ch === '\n') setPadNavAnnouncement('New line');
                          else setPadNavAnnouncement(describeCellForTable(ch, tableId));
                        } else {
                          const newLineIdx = text.slice(0, clamped).split('\n').length - 1;
                          const rawLine = lines[newLineIdx] || '';
                          const printable = rawLine.trim()
                            ? backTranslateBrailleToText(unicodeToAscii(rawLine), tableId) || rawLine
                            : 'blank line';
                          setPadNavAnnouncement(`Line ${newLineIdx + 1}: ${printable}`);
                        }
                      };

                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        commitNav(pos - 1, true);
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        commitNav(pos + 1, true);
                      } else if (e.key === 'Home') {
                        e.preventDefault();
                        commitNav(pos - colIdx, true);
                      } else if (e.key === 'End') {
                        e.preventDefault();
                        commitNav(pos + ((lines[lineIdx] || '').length - colIdx), true);
                      } else if (e.key === 'ArrowUp' && lineIdx > 0) {
                        e.preventDefault();
                        const prevLineLen = lines[lineIdx - 1].length;
                        const targetCol = Math.min(colIdx, prevLineLen);
                        const lineStart = pos - colIdx - prevLineLen - 1;
                        commitNav(lineStart + targetCol, false);
                      } else if (e.key === 'ArrowDown' && lineIdx < lines.length - 1) {
                        e.preventDefault();
                        const curLineLen = lines[lineIdx].length;
                        const nextLineLen = lines[lineIdx + 1].length;
                        const targetCol = Math.min(colIdx, nextLineLen);
                        const nextLineStart = pos + (curLineLen - colIdx) + 1;
                        commitNav(nextLineStart + targetCol, false);
                      } else if (e.key === 'Delete') {
                        e.preventDefault();
                        if (pos < text.length) {
                          const nextText = text.slice(0, pos) + text.slice(pos + 1);
                          directInputTextRef.current = nextText;
                          const nextAscii = unicodeToAscii(nextText);
                          rawAsciiRef.current = nextAscii;
                          setDirectInputText(nextText);
                          setRawAscii(nextAscii);
                          updateCursorLineColFromText(nextText, pos);
                          audioFeedback.playBackspace();
                        }
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        setQuietPerkinsPad(false);
                        setPadNavAnnouncement('');
                        window.setTimeout(() => editorTextareaRef.current?.focus(), 30);
                        screenReader.announce('Standard textbox active', 'polite');
                      }
                    }}
                    className={`w-full ${
                      showPagePreview
                        ? editorExpanded
                          ? 'min-h-56 sm:min-h-64'
                          : 'min-h-32 sm:min-h-40'
                        : 'flex-1 min-h-[180px] md:min-h-[260px]'
                    } bg-slate-950 border-2 border-emerald-400/80 focus:border-amber-400 rounded-xl p-4 focus:outline-none flex flex-col justify-between gap-3 cursor-text select-none`}
                  >
                    {/* Live cursor-navigation-only polite announcement (never fires during 6-key typing) */}
                    <div aria-live="polite" aria-atomic="true" className="sr-only">
                      {padNavAnnouncement}
                    </div>

                    <div className="space-y-2 overflow-x-auto">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300 font-semibold">
                        <span>Quiet 6-Key Perkins Active — F·D·S (Dots 1·2·3) · J·K·L (Dots 4·5·6)</span>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {[1, 2, 3, 4, 5, 6].map((dotNum) => (
                            <span
                              key={dotNum}
                              className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center border ${
                                activeChordDots.includes(dotNum)
                                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                                  : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                            >
                              {dotNum}
                            </span>
                          ))}
                        </div>
                      </div>

                      {(() => {
                        const text = directInputText;
                        const safePos = Math.max(0, Math.min(text.length, savedCursorIndexRef.current));
                        const beforeLines = text.slice(0, safePos).split('\n');
                        const allLines = text.split('\n');
                        const curLineIdx = Math.max(0, Math.min(allLines.length - 1, beforeLines.length - 1));
                        const curColIdx = beforeLines[curLineIdx]?.length ?? 0;
                        const curLine = allLines[curLineIdx] || '';
                        const beforeCaret = curLine.slice(0, curColIdx);
                        const afterCaret = curLine.slice(curColIdx);
                        return (
                          <div
                            className={`rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-3 font-mono whitespace-pre-wrap break-words leading-relaxed min-h-[3.5rem] ${
                              directBrailleFormat === 'unicode'
                                ? 'braille-font text-2xl sm:text-3xl text-amber-300 tracking-widest'
                                : 'text-lg sm:text-xl text-emerald-300 tracking-wider'
                            }`}
                            aria-hidden="true"
                          >
                            <span>{beforeCaret}</span>
                            <span className="inline-block w-0.5 h-6 align-middle bg-amber-400 mx-0.5" />
                            <span>{afterCaret}</span>
                            {!curLine && (
                              <span className="text-slate-500 font-sans text-sm tracking-normal">
                                Ready — press F, D, S, J, K, L chords, Space, Backspace, or Enter.
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
                      <span>Arrows navigate · Esc returns to textbox · Alt+E turns Perkins off</span>
                      <button
                        type="button"
                        onClick={() => {
                          setQuietPerkinsPad(false);
                          setPadNavAnnouncement('');
                          window.setTimeout(() => editorTextareaRef.current?.focus(), 30);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold cursor-pointer"
                      >
                        Switch to Textbox
                      </button>
                    </div>
                  </div>
                ) : (
                  <textarea
                    ref={editorTextareaRef}
                    rows={editorExpanded ? 10 : showPagePreview ? 5 : 7}
                    wrap={editorWordWrap ? 'soft' : 'off'}
                    inputMode={extConfig.enabled && isDesktopClient ? 'none' : 'text'}
                    value={directInputText}
                    onChange={handleDirectBrailleChange}
                    onSelect={handleTextareaCursor}
                    onClick={handleTextareaCursor}
                    onKeyUp={(e) => {
                      if (extHandlerRef.current?.isPerkinsKey(e)) return;
                      handleTextareaCursor(e);
                    }}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    aria-autocomplete="none"
                    spellCheck={false}
                    enterKeyHint="enter"
                    placeholder="Type Braille here..."
                    className={`w-full ${
                      showPagePreview
                        ? editorExpanded
                          ? 'h-48 sm:h-56 md:h-64 lg:h-72'
                          : 'h-24 sm:h-28 md:h-32 lg:h-36'
                        : 'flex-1 min-h-[180px] md:min-h-[260px]'
                    } bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-md p-2.5 sm:p-3 font-mono focus:outline-none resize-none md:resize-y leading-relaxed select-text ${
                      editorWordWrap ? '' : 'overflow-x-auto whitespace-pre'
                    } ${
                      directBrailleFormat === 'unicode'
                        ? `braille-font text-amber-300 tracking-widest ${
                            editorFontStep === -1
                              ? 'text-xl sm:text-2xl'
                              : editorFontStep === 1
                              ? 'text-3xl sm:text-4xl'
                              : editorFontStep === 2
                              ? 'text-4xl sm:text-5xl'
                              : editorFontStep === 3
                              ? 'text-5xl'
                              : 'text-2xl sm:text-3xl'
                          }`
                        : `text-emerald-300 tracking-wider ${
                            editorFontStep === -1
                              ? 'text-sm sm:text-base'
                              : editorFontStep === 1
                              ? 'text-lg sm:text-xl'
                              : editorFontStep === 2
                              ? 'text-xl sm:text-2xl'
                              : editorFontStep === 3
                              ? 'text-2xl sm:text-3xl'
                              : 'text-base sm:text-lg'
                          }`
                    }`}
                    aria-label={
                      extConfig.enabled
                        ? `Direct Braille editor, 6-key Perkins active`
                        : `Direct Braille editor, ${directBrailleFormat === 'unicode' ? 'Unicode dots' : 'ASCII'}`
                    }
                    aria-describedby="sbraille-editor-status"
                  />
                )
              ) : (
                <div className="flex-1 min-h-0 flex flex-col gap-2">
                  <textarea
                    ref={editorTextareaRef}
                    rows={editorExpanded ? 8 : showPagePreview ? 4 : 6}
                    wrap={editorWordWrap ? 'soft' : 'off'}
                    inputMode="text"
                    value={printText}
                    onChange={e => handlePrintTextChange(e.target.value, e.currentTarget.selectionStart ?? undefined)}
                    onSelect={handleTextareaCursor}
                    onClick={handleTextareaCursor}
                    onKeyUp={handleTextareaCursor}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    aria-autocomplete="none"
                    spellCheck={false}
                    enterKeyHint="enter"
                    dir="auto"
                    placeholder={`Type ${activeTableMeta.language} text here...`}
                    className={`w-full ${
                      showPagePreview
                        ? editorExpanded
                          ? 'h-44 sm:h-52 md:h-60 lg:h-64'
                          : 'h-24 sm:h-28 md:h-32'
                        : 'flex-1 min-h-[160px] md:min-h-[220px]'
                    } bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-md p-2.5 sm:p-3 text-white placeholder-slate-400 focus:outline-none resize-none md:resize-y leading-relaxed select-text ${
                      /urdu|punjabi.*shahmukhi|saraiki|sindhi|balochi|kashmiri|hindko/i.test(activeTableMeta.language)
                        ? 'sbraille-rtl-urdu'
                        : /arabic|persian|farsi|pashto|kurdish.*sorani/i.test(activeTableMeta.language)
                        ? 'sbraille-rtl-arabic'
                        : ''
                    } ${
                      editorWordWrap ? '' : 'overflow-x-auto whitespace-pre'
                    } ${
                      editorFontStep === -1
                        ? 'text-sm sm:text-base'
                        : editorFontStep === 1
                        ? 'text-lg sm:text-xl'
                        : editorFontStep === 2
                        ? 'text-xl sm:text-2xl'
                        : editorFontStep === 3
                        ? 'text-2xl sm:text-3xl'
                        : 'text-base sm:text-lg'
                    }`}
                    aria-label={`Print editor, ${activeTableMeta.language}`}
                    aria-describedby="sbraille-editor-status"
                  />
                  {/* Live Translated Braille Dots Strip — shown only when full Braille Page Display isn't already showing dots right above */}
                  {(!showPagePreview || displayMode === 'print') && (
                    <div
                      className="bg-slate-950/90 border border-slate-700 rounded-md px-3 py-1.5 flex items-center gap-2.5 overflow-x-auto"
                      aria-label="Live translated Braille dots for current line"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 shrink-0">
                        Braille Dots:
                      </span>
                      <span className="braille-font text-xl sm:text-2xl text-amber-300 tracking-widest whitespace-pre">
                        {((rawUnicode.split('\n')[Math.max(0, cursorPos.line - 1)] || rawUnicode).replace(/⠀+$/g, '') || '⠀')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Focusable High-Contrast Desktop Status Bar (F6 / Shift+F6) */}
              <div
                id="sbraille-editor-status"
                role="region"
                aria-label="Editor status bar"
                tabIndex={-1}
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 px-2 py-1 bg-slate-950 border border-slate-800 rounded tabular-nums shrink-0 focus:outline-none"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-amber-300 font-bold">
                    Ln {cursorPos.line}, Col {cursorPos.col}
                  </span>
                  {editorMode === 'braille' && inspectedCellAtCursor && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-amber-200 font-semibold">
                        Cell: &ldquo;{inspectedCellAtCursor.char}&rdquo; ({inspectedCellAtCursor.desc})
                      </span>
                    </>
                  )}
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>
                    {editorMode === 'braille'
                      ? `${rawAscii.length} cells`
                      : `${printText.trim() ? printText.trim().split(/\s+/).length : 0} words`}
                  </span>
                  <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
                  <span className="hidden md:inline text-slate-400">
                    Wrap: {editorWordWrap ? 'On' : 'Off'}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {saveStatus === 'saving' ? (
                      <>
                        <Cloud className="w-4 h-4 text-amber-400" aria-hidden="true" />
                        <span className="text-amber-300">Saving...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-300">
                          {saveStatus === 'saved' && lastSavedTime ? `Saved ${lastSavedTime}` : 'Ready'}
                        </span>
                      </>
                    )}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-white font-semibold">
                    Page {currentPage} / {formattedBook.totalPages}
                  </span>
                </div>
              </div>
            </section>

            {/* Collapsible On-Screen 6-Dot Perkins Keyboard (Toggled from Document Options or Alt+K) */}
            <PerkinsKeyboard
              isOpen={perkinsOpen}
              onToggle={() => setPerkinsOpen(prev => !prev)}
              onInsertAscii={insertAtCursor}
              onBackspace={backspaceAtCursor}
              onNewLine={() => insertAtCursor('\n')}
              onMoveCursor={moveCursorBy}
              externalKeyboardEnabled={extConfig.enabled}
            />

            {/* Unified, Organized Document Options Menu Drawer */}
            <WorkspaceOptionsMenu
              isOpen={workspaceMenuOpen}
              onClose={() => setWorkspaceMenuOpen(false)}
              documentTitle={documentTitle}
              onChangeDocumentTitle={setDocumentTitle}
              onSaveExport={() => navigateToWindow('export', 'Opened Save and Export window')}
              onOpenEmboss={() => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center')}
              onOpenReadingMode={() => navigateToWindow('reader', 'Opened Reading Mode with Auto-Scroll')}
              onOpenFileFromDevice={() => {
                void triggerOpenFilePicker();
              }}
              onNewBlankDocument={() => handleNewBlankDocument(false)}
              onCloseKeepDraft={handleCloseDocumentKeepDraft}
              onDiscardAndExit={handleRequestDiscardDocument}
              onOpenCloudLibrary={() => {
                setCloudLibraryOpen(true);
                screenReader.announce('Opened Cloud Document Library', 'polite');
              }}
              onOpenBookmarks={() => {
                setBookmarksModalOpen(true);
                screenReader.announce('Opened Bookmarks and Resume Position panel', 'polite');
              }}
              onOpenTactileImage={() => {
                setTactileImageModalOpen(true);
                screenReader.announce('Opened Tactile Image Converter', 'polite');
              }}
              bookmarksCount={docBookmarks.length}
              isCloudSynced={Boolean(cloudUser && activeCloudDocId)}
              displayMode={displayMode}
              onChangeDisplayMode={(m) => {
                setDisplayMode(m);
                if (!showPagePreview) setShowPagePreview(true);
              }}
              showPagePreview={showPagePreview}
              onTogglePagePreview={() => setShowPagePreview(prev => !prev)}
              displayModelName={displayModel.name}
              displayCells={displayCells}
              displaySource={settings.brailleDisplay?.displaySource || 'display-model'}
              onChangeDisplaySource={(src) =>
                setSettings(prev => ({
                  ...prev,
                  brailleDisplay: {
                    ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
                    ...(prev.brailleDisplay || {}),
                    displaySource: src
                  }
                }))
              }
              onOpenDisplaySettings={() => {
                setSettingsTab('braille-display');
                navigateToWindow('settings', 'Opened Braille Display Settings');
              }}
              onOpenSoundSettings={() => {
                setSettingsTab('audio');
                navigateToWindow('settings', 'Opened Voice and Typing Sound Packs Settings');
              }}
              perkinsOpen={perkinsOpen}
              onTogglePerkins={() => setPerkinsOpen(prev => !prev)}
              externalKeyboardEnabled={extConfig.enabled}
              onToggleExternalKeyboard={handleToggleExternalKeyboard}
              editorMode={editorMode}
              activeTableLanguage={activeTableMeta.language}
              onChangeEditorMode={handleSwitchEditorMode}
              directBrailleFormat={directBrailleFormat}
              onChangeDirectFormat={handleSwitchDirectFormat}
              onConvertDirectTextToDots={handleConvertDirectTextToDots}
              onBackTranslateToPrint={handleManualBackTranslate}
              autoTranslate={autoTranslate}
              onToggleAutoTranslate={setAutoTranslate}
              onManualTranslate={handleManualTranslate}
              onLoadSample={handleLoadSample}
              onPaste={() => { void handlePasteIntoTypingArea(); }}
              onCopy={() => handleCopyBraille(directBrailleFormat === 'ascii' ? 'ascii' : 'unicode')}
              onCut={handleCutSelection}
              onCopySelection={handleCopySelection}
              onSelectAll={handleSelectAllTyping}
              canUndo={canUndo}
              onUndo={handleUndoLastEdit}
              canRedo={canRedo}
              onRedo={handleRedoLastEdit}
              onOpenFind={() => openFindBar('find')}
              onOpenGoTo={() => setGoToModalOpen(true)}
              onInsertPageBreak={handleInsertPageBreak}
              onClearDocument={handleClearComposer}
              editorWordWrap={editorWordWrap}
              onToggleEditorWordWrap={() => {
                setEditorWordWrap(prev => {
                  const next = !prev;
                  screenReader.announce(next ? 'Word wrap enabled' : 'Word wrap disabled', 'polite');
                  return next;
                });
              }}
              editorExpanded={editorExpanded}
              onToggleEditorExpanded={() => {
                setEditorExpanded(prev => {
                  const next = !prev;
                  screenReader.announce(next ? 'Expanded editor height' : 'Standard editor height', 'polite');
                  return next;
                });
              }}
              editorFontStep={editorFontStep}
              onAdjustEditorFontSize={(delta) => {
                setEditorFontStep(prev => {
                  const next = Math.max(-1, Math.min(3, prev + (delta > 0 ? 1 : -1)));
                  screenReader.announce(`Editor text size step ${next}`, 'polite');
                  return next;
                });
              }}
              onResetEditorFontSize={() => {
                setEditorFontStep(0);
                screenReader.announce('Editor text size reset to default', 'polite');
              }}
              onOpenHeaderFooterSettings={() => {
                setSettingsTab('headers');
                navigateToWindow('settings', 'Opened Running Header and Footer Settings');
              }}
              onRenameDocument={() => setRenameModalOpen(true)}
              onRefreshTranslate={handleRefreshBrailleTranslation}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
              isReadingAloud={isReadingAloud}
              onToggleReadAloud={handleToggleReadAloud}
              speechRate={speechRate}
              onCycleSpeechRate={handleSpeedCycle}
              visionTheme={visionTheme}
              onChangeVisionTheme={handleSetVisionTheme}
              textScale={textScale}
              onChangeTextScale={handleSetTextScale}
              boldOutlines={boldOutlines}
              onToggleBoldOutlines={handleToggleBoldOutlines}
              largeBrailleBar={largeBrailleBar}
              onToggleLargeBrailleBar={handleToggleLargeBrailleBar}
            />
          </div>
        )}

        {/* 3. FOCUSED READING MODE WINDOW */}
        {activeWindow === 'reader' && (
          <ReadingModeModal
            isOpen={true}
            asWindow={true}
            book={formattedBook}
            rawAscii={rawAscii}
            rawUnicode={rawUnicode}
            printText={printText}
            tableId={tableId}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            settings={settings}
            onUpdateBrailleDisplayConfig={(updatedDisplay) =>
              setSettings(prev => ({ ...prev, brailleDisplay: updatedDisplay }))
            }
            extraLargeBrailleBar={largeBrailleBar}
            onToggleExtraLargeBrailleBar={handleToggleLargeBrailleBar}
            onClose={() => navigateToWindow(hasActiveDocument ? 'workspace' : 'home', 'Returned from Reading Mode')}
          />
        )}

        {/* 4. LIBLOUIS TABLES SELECTION & CUSTOMISATION WINDOW */}
        {activeWindow === 'tables' && (
          <TablesWindow
            currentTableId={tableId}
            initialView={tablesInitialView}
            onSelectTable={(newId) => {
              handleTableChange(newId);
              if (tablesInitialView === 'browse') {
                navigateToWindow(returnWindow, 'Returned after table selection');
              }
            }}
            onTablesChanged={handleTablesChanged}
            onOpenChart={(chartTableId) => {
              setGuideChartTableId(chartTableId);
              setGuideChapter('braille-charts');
              navigateToWindow('guide', `Opened Braille Chart for ${chartTableId}`);
            }}
            onBack={() => navigateToWindow(returnWindow)}
          />
        )}

        {/* 5. SETTINGS & BRAILLE DISPLAY WINDOW */}
        {activeWindow === 'settings' && (
          <PageSettingsModal
            isOpen={true}
            asWindow={true}
            settings={settings}
            onSaveSettings={setSettings}
            extConfig={extConfig}
            onSaveExtConfig={setExtConfig}
            speechMode={speechMode}
            onSpeechModeChange={handleSpeechModeChange}
            onSpeechRateChange={setSpeechRate}
            currentTableId={tableId}
            onSelectTable={handleTableChange}
            onOpenTableCustomiser={(view = 'customise') => {
              setTablesInitialView(view);
              navigateToWindow('tables', 'Opened Braille Tables Customiser');
            }}
            visionTheme={visionTheme}
            onChangeVisionTheme={handleSetVisionTheme}
            textScale={textScale}
            onChangeTextScale={handleSetTextScale}
            boldOutlines={boldOutlines}
            onToggleBoldOutlines={handleToggleBoldOutlines}
            largeBrailleBar={largeBrailleBar}
            onToggleLargeBrailleBar={handleToggleLargeBrailleBar}
            initialTab={settingsTab}
            openWizardOnMount={openWizardOnMount}
            onWizardOpened={() => setOpenWizardOnMount(false)}
            onOpenEmboss={() => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center')}
            onDirtyStateChange={handleSettingsDirtyChange}
            onClose={() => navigateToWindow(returnWindow)}
          />
        )}

        {/* 6. SAVE & EXPORT .BRF WINDOW */}
        {activeWindow === 'export' && (
          <SaveExportModal
            isOpen={true}
            asWindow={true}
            book={formattedBook}
            documentTitle={documentTitle}
            printText={printText}
            directInputText={directInputText}
            editorMode={editorMode}
            tableId={tableId}
            settings={settings}
            registeredUser={activeAccountUser}
            isManualSixKeyDocument={isManualSixKeyDocument}
            onRequestFullLicense={openUpgradeProPlans}
            onProFeatureBlocked={openProFeaturePrompt}
            onExportCompleted={(exportedFileName) => {
              void syncUserFile24hToServer('exported-file', {
                fileName: exportedFileName || documentTitle,
                tableId,
                editorMode,
                printText:
                  printText.trim().length > 0
                    ? printText
                    : backTranslateBrailleToText(rawAscii, tableId),
                brailleAscii: rawAscii,
                pageCount: formattedBook.totalPages,
              });
              void recordUserUsageToServer('export', 1);
            }}
            onSaveRulesToTable={(mappings) => {
              if (activeAccountUser && !activeAccountUser.features.allowCustomTables) {
                openProFeaturePrompt(
                  'Custom Braille Table Editor',
                  'Saving custom Braille dot rules into tables is a paid SBraille Pro feature. Explore our Pro plans to unlock the full Custom Braille Table Editor.'
                );
                return;
              }
              for (const m of mappings) {
                upsertRuleForTable(tableId, {
                  print: m.char,
                  dotsInput: m.dotsInput,
                  ascii: m.ascii,
                  scope: 'always',
                  note: 'Added during export'
                });
              }
              handleTablesChanged();
            }}
            onApplyToWorkspace={(resolvedAscii) => {
              syncFromAscii(resolvedAscii);
            }}
            onOpenTableCustomiser={() => {
              setTablesInitialView('customise');
              navigateToWindow('tables', 'Opened Braille Table Customiser', 'customise');
            }}
            onClose={() => navigateToWindow(hasActiveDocument ? 'workspace' : 'home')}
          />
        )}

        {/* 6B. DIRECT BRAILLE EMBOSSING CENTER WINDOW */}
        {activeWindow === 'emboss' && (
          <EmbossModal
            isOpen={true}
            asWindow={true}
            book={formattedBook}
            documentTitle={documentTitle}
            currentPage={currentPage}
            tableId={tableId}
            settings={settings}
            registeredUser={activeAccountUser}
            isManualSixKeyDocument={isManualSixKeyDocument}
            onRequestFullLicense={openUpgradeProPlans}
            onProFeatureBlocked={openProFeaturePrompt}
            onEmbossCompleted={(pagesEmbossed) => {
              void recordUserUsageToServer('emboss', pagesEmbossed);
            }}
            onUpdateEmbosserConfig={(updatedEmbosser) =>
              setSettings(prev => ({ ...prev, embosser: updatedEmbosser }))
            }
            onOpenEmbosserSettings={() => {
              setSettingsTab('embosser');
              navigateToWindow('settings', 'Opened Braille Embosser Settings');
            }}
            onEmbossingStateChange={handleEmbossingStateChange}
            onClose={() => navigateToWindow(hasActiveDocument ? 'workspace' : 'home')}
          />
        )}

        {/* 7. USER GUIDE & SUPPORT WINDOW */}
        {activeWindow === 'guide' && (
          <AppGuideModal
            isOpen={true}
            asWindow={true}
            initialChapter={guideChapter}
            initialChartTableId={guideChartTableId}
            onClose={() => navigateToWindow(returnWindow)}
          />
        )}
      </main>

      {/* PERSISTENT HIGH-CONTRAST APPLICATION FOOTER ON EVERY PAGE (WITH ACCESSIBLE EXIT BUTTON) */}
      <AppFooter
        activeWindow={activeWindow}
        hasActiveDocument={hasActiveDocument}
        documentTitle={documentTitle}
        isExiting={exitState.stage === 'playing-farewell'}
        onRequestExit={handleRequestExitApp}
      />

      {/* EXIT FLOW OVERLAY (PRE-EXIT ACTION CHECKS -> HELD ALLAH HAFIZ ANNOUNCEMENT + MUSIC -> EXITED) */}
      <ExitFlowOverlay
        exitState={exitState}
        documentTitle={documentTitle}
        documentCellCount={rawAscii.length}
        documentWordCount={printText.trim() ? printText.trim().split(/\s+/).length : 0}
        editorMode={editorMode}
        saveStatus={saveStatus}
        fileLoadName={fileLoadProgress?.fileName}
        onCancelExit={handleCancelExit}
        onAbortEmbossAndContinue={handleAbortEmbossAndContinueExit}
        onAbortFileLoadAndContinue={handleAbortFileLoadAndContinueExit}
        onSaveSettingsAndContinue={handleSaveSettingsAndContinueExit}
        onDiscardSettingsAndContinue={handleDiscardSettingsAndContinueExit}
        onExportDocumentFirst={handleExportDocumentFirstBeforeExit}
        onSaveDraftAndExit={handleSaveDraftAndExitApp}
        onDiscardDocumentAndExit={handleDiscardDocumentAndExitApp}
        onReopenApp={handleReopenAppAfterExit}
      />

      {/* ACCESSIBLE IN-APP CONFIRMATION DIALOG (Replaces window.confirm for TalkBack / VoiceOver / NVDA) */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="sbraille-confirm-title"
          aria-describedby="sbraille-confirm-desc"
          onClick={() => setConfirmModal(null)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-5 space-y-4 text-slate-100"
            onClick={e => e.stopPropagation()}
          >
            <h2 id="sbraille-confirm-title" className="text-base sm:text-lg font-bold text-white">
              {confirmModal.title}
            </h2>
            <p id="sbraille-confirm-desc" className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {confirmModal.message}
            </p>
            <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                ref={confirmCancelBtnRef}
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  screenReader.announce('Action cancelled', 'polite');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-semibold min-h-[44px]"
              >
                Cancel
              </button>

              {confirmModal.secondaryLabel && confirmModal.onSecondary && (
                <button
                  type="button"
                  onClick={confirmModal.onSecondary}
                  className="px-4 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs sm:text-sm font-semibold min-h-[44px]"
                >
                  {confirmModal.secondaryLabel}
                </button>
              )}

              <button
                type="button"
                onClick={confirmModal.onPrimary}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold min-h-[44px] ${
                  confirmModal.primaryTone === 'danger'
                    ? 'bg-rose-500 hover:bg-rose-400 text-slate-950'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {confirmModal.primaryLabel}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* POST-LOAD / TRANSLATION CONFIRMATION STATUS BANNER */}
      {documentStatusBanner && !fileLoadProgress && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-lg z-40 bg-slate-900 border-2 border-emerald-400/80 rounded-2xl shadow-2xl px-4 py-3 flex items-start gap-3 text-slate-100"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-white truncate">{documentStatusBanner.title}</div>
            <div className="text-xs text-emerald-200/90 mt-0.5 tabular-nums">{documentStatusBanner.summary}</div>
          </div>
          <button
            type="button"
            onClick={() => setDocumentStatusBanner(null)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
            aria-label="Dismiss status notification"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ACCESSIBLE 4-STAGE DOCUMENT LOADING & BRAILLE TRANSLATION PROGRESS DIALOG */}
      {fileLoadProgress && (() => {
        const stageOrder: Array<'reading' | 'extracting' | 'translating' | 'formatting'> = [
          'reading',
          'extracting',
          'translating',
          'formatting'
        ];
        const stageLabels: Record<'reading' | 'extracting' | 'translating' | 'formatting', string> = {
          reading: '1. Reading File',
          extracting: '2. Extracting Text',
          translating: '3. Translating to Braille',
          formatting: '4. Formatting Pages'
        };
        const currentIdx =
          fileLoadProgress.step === 'done'
            ? 4
            : fileLoadProgress.step === 'error'
            ? -1
            : stageOrder.indexOf(fileLoadProgress.step);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
            role={fileLoadProgress.error ? 'alertdialog' : 'dialog'}
            aria-modal="true"
            aria-live="polite"
            aria-atomic="true"
            aria-labelledby="sbraille-file-load-title"
          >
            <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4 text-slate-100">
              <div className="flex items-start gap-3">
                {fileLoadProgress.error ? (
                  <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : fileLoadProgress.step === 'done' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Loader2 className="w-6 h-6 text-amber-400 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <h2 id="sbraille-file-load-title" className="text-base sm:text-lg font-extrabold text-white truncate">
                    {fileLoadProgress.error
                      ? 'Document Loading Failed'
                      : fileLoadProgress.step === 'done'
                      ? `Loaded ${fileLoadProgress.fileName}`
                      : `Opening ${fileLoadProgress.fileName}`}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    {fileLoadProgress.error || fileLoadProgress.stage}
                  </p>
                  {!fileLoadProgress.error && (fileLoadProgress.formatLabel || fileLoadProgress.tableName || fileLoadProgress.fileSizeLabel) && (
                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      {fileLoadProgress.fileSizeLabel && <span>Size: {fileLoadProgress.fileSizeLabel}</span>}
                      {fileLoadProgress.formatLabel && <span>· {fileLoadProgress.formatLabel}</span>}
                      {fileLoadProgress.tableName && <span>· Table: {fileLoadProgress.tableName}</span>}
                    </div>
                  )}
                </div>
                {!fileLoadProgress.error && (
                  <span className="text-sm font-mono font-extrabold text-amber-300 tabular-nums shrink-0">
                    {fileLoadProgress.percent}%
                  </span>
                )}
              </div>

              {!fileLoadProgress.error ? (
                <>
                  {/* Smooth Percentage Bar */}
                  <div className="space-y-1.5">
                    <div
                      role="progressbar"
                      aria-label={`Loading and translating ${fileLoadProgress.fileName}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={fileLoadProgress.percent}
                      className="w-full h-3.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700"
                    >
                      <div
                        className={`h-full transition-all duration-200 ${
                          fileLoadProgress.step === 'done' ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, fileLoadProgress.percent))}%` }}
                      />
                    </div>
                    {fileLoadProgress.detail && (
                      <div className="text-xs text-sky-300 font-mono tabular-nums">
                        {fileLoadProgress.detail}
                      </div>
                    )}
                  </div>

                  {/* 4-Stage Pipeline Status Checklist */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {stageOrder.map((st, idx) => {
                      const isDone = currentIdx > idx;
                      const isActive = currentIdx === idx;
                      return (
                        <div
                          key={st}
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                            isDone
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                              : isActive
                              ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                          ) : isActive ? (
                            <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" aria-hidden="true" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-slate-600 shrink-0 ml-1 mr-1" aria-hidden="true" />
                          )}
                          <span className="truncate">{stageLabels[st]}</span>
                        </div>
                      );
                    })}
                  </div>

                  {fileLoadProgress.canCancel && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleCancelFileLoad}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs sm:text-sm font-semibold min-h-[42px]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFileLoadProgress(null);
                      void triggerOpenFilePicker();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold min-h-[44px]"
                  >
                    Try Another File
                  </button>
                  <button
                    type="button"
                    onClick={() => setFileLoadProgress(null)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs sm:text-sm font-semibold min-h-[44px]"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* WARM HUMANIZED PRO FEATURE PROMPT MODAL */}
      <ProFeaturePromptModal
        isOpen={Boolean(proFeaturePrompt)}
        featureName={proFeaturePrompt?.featureName || 'SBraille Pro Feature'}
        description={proFeaturePrompt?.description}
        registeredUser={activeAccountUser}
        userToken={userSessionToken}
        onUserUpdated={(updatedUser) => {
          const cleanUser: RegisteredSBrailleUser = {
            ...updatedUser,
            fullName:
              (updatedUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() ||
              updatedUser.fullName,
          };
          setRegisteredUser(cleanUser);
          try {
            if (userSessionToken) {
              const serialized = JSON.stringify({ user: cleanUser, userToken: userSessionToken });
              sessionStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
              if (autoSignInNextTime) {
                localStorage.setItem(REGISTERED_USER_STORAGE_KEY, serialized);
              }
            }
          } catch {
            // Ignore storage error
          }
        }}
        onExplorePlans={openUpgradeProPlans}
        onClose={() => setProFeaturePrompt(null)}
      />

      {/* FEATURE #39 (BOOKMARKS & RESUME) + FEATURE #41 (CLOUD DOCUMENT LIBRARY) WRAPPED IN FIRESTORE ERROR BOUNDARY */}
      <FirestoreErrorBoundary
        onReset={() => {
          setCloudLibraryOpen(false);
          setBookmarksModalOpen(false);
          setCloudSyncError(null);
        }}
      >
        <CloudLibraryModal
          isOpen={cloudLibraryOpen}
          onClose={() => setCloudLibraryOpen(false)}
          cloudUser={cloudUser}
          authReady={cloudAuthReady}
          documents={cloudDocs}
          isLoadingDocs={cloudDocsLoading}
          isSyncingNow={cloudSyncing}
          syncError={cloudSyncError}
          activeCloudDocId={activeCloudDocId}
          currentDocumentTitle={documentTitle}
          hasActiveDocument={hasActiveDocument}
          autoCloudSync={autoCloudSync}
          onToggleAutoCloudSync={handleToggleAutoCloudSync}
          onSignInGoogle={handleSignInGoogleCloud}
          onSignOutGoogle={handleSignOutGoogleCloud}
          onSaveCurrentToCloud={handleSaveCurrentToCloud}
          onOpenCloudDocument={handleOpenCloudDocument}
          onRenameCloudDocument={handleRenameCloudDocument}
          onDeleteCloudDocument={handleDeleteCloudDocument}
          driveConnected={Boolean(getGoogleDriveAccessToken() && driveFolder)}
          driveFolder={driveFolder}
          driveFiles={driveFiles}
          driveLoading={driveLoading}
          driveBusy={driveBusy}
          driveError={driveError}
          onConnectGoogleDrive={handleConnectGoogleDrive}
          onRefreshGoogleDrive={() => refreshGoogleDriveFolder()}
          onSaveCurrentToDrive={handleSaveCurrentToDrive}
          onOpenDriveFile={handleOpenDriveFile}
          onDeleteDriveFile={handleDeleteDriveFile}
        />

        <BookmarksPanelModal
          isOpen={bookmarksModalOpen}
          onClose={() => setBookmarksModalOpen(false)}
          documentTitle={documentTitle || 'Untitled_Braille_Book'}
          currentLine={cursorPos.line}
          currentCol={cursorPos.col}
          currentPage={currentPage}
          currentExcerpt={extractLineExcerptAt(
            editorMode === 'braille' ? directInputText : printText,
            savedCursorIndexRef.current
          )}
          resumeCheckpoint={getResumeCheckpoint(activeDocBookmarkKey)}
          bookmarks={docBookmarks}
          isCloudSynced={Boolean(cloudUser && activeCloudDocId)}
          onAddBookmark={handleAddBookmark}
          onJumpToPosition={jumpToDocumentPosition}
          onUpdateBookmark={handleUpdateBookmark}
          onDeleteBookmark={handleDeleteBookmark}
        />
      </FirestoreErrorBoundary>

      <TactileImageModal
        isOpen={tactileImageModalOpen}
        onClose={() => setTactileImageModalOpen(false)}
        maxCharsPerLine={Math.max(12, settings.charsPerLine - Math.max(0, settings.margins.right))}
        defaultOutputFormat={directBrailleFormat}
        onInsertIntoDocument={handleInsertTactileImage}
      />

      <GoToLinePageModal
        isOpen={goToModalOpen}
        totalLines={Math.max(1, (editorMode === 'braille' ? directInputText : printText).split('\n').length)}
        currentLine={cursorPos.line}
        totalPages={Math.max(1, formattedBook.totalPages)}
        currentPage={currentPage}
        onJumpToLine={handleJumpToLine}
        onJumpToPage={(pageNum) => {
          setCurrentPage(pageNum);
          if (!showPagePreview) setShowPagePreview(true);
          screenReader.announce(`Jumped to Braille page ${pageNum} of ${formattedBook.totalPages}`, 'assertive');
        }}
        onClose={() => setGoToModalOpen(false)}
      />

      <RenameDocumentModal
        isOpen={renameModalOpen}
        currentTitle={documentTitle || 'Untitled_Braille_Book'}
        onRename={(nextTitle) => {
          setDocumentTitle(nextTitle);
          screenReader.announce(`Document renamed to ${nextTitle}`, 'assertive');
        }}
        onClose={() => setRenameModalOpen(false)}
      />

      <CommandPaletteModal
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        actions={([
          { id: 'new', group: 'File', label: 'New Blank Document', shortcut: 'Ctrl+N', onSelect: () => handleNewBlankDocument(false) },
          { id: 'open', group: 'File', label: 'Open File from Device...', shortcut: 'Ctrl+O', onSelect: () => { void triggerOpenFilePicker(); } },
          { id: 'cloud', group: 'File', label: 'Open Cloud Document Library', shortcut: 'Ctrl+Shift+O', onSelect: () => setCloudLibraryOpen(true) },
          { id: 'save', group: 'File', label: 'Save & Export / Save As (.BRF / DOCX / PDF)', shortcut: 'Ctrl+S / Ctrl+Shift+S / F12', disabled: !hasActiveDocument, onSelect: () => navigateToWindow('export', 'Opened Save and Export window') },
          { id: 'rename', group: 'File', label: 'Rename Document...', shortcut: 'F2', disabled: !hasActiveDocument, onSelect: () => setRenameModalOpen(true) },
          { id: 'emboss', group: 'File', label: 'Print / Direct Braille Emboss Center', shortcut: 'Ctrl+P', disabled: !hasActiveDocument, onSelect: () => navigateToWindow('emboss', 'Opened Direct Braille Embossing Center') },
          { id: 'reader', group: 'File', label: 'Reading Mode (Auto-Scroll)', shortcut: 'F9', disabled: !hasActiveDocument, onSelect: () => navigateToWindow('reader', 'Opened Reading Mode') },
          { id: 'close-doc', group: 'File', label: 'Close Document (Keep Draft)', shortcut: 'Ctrl+W', disabled: !hasActiveDocument, onSelect: handleCloseDocumentKeepDraft },
          { id: 'home', group: 'File', label: 'Go to Start Menu', shortcut: 'Ctrl+Shift+H', onSelect: () => navigateToWindow('home', 'Start Menu opened') },
          { id: 'exit', group: 'File', label: 'Exit SBraille', shortcut: 'Alt+F4', onSelect: handleRequestExitApp },
          { id: 'undo', group: 'Edit', label: 'Undo Last Edit', shortcut: 'Ctrl+Z', disabled: activeWindow !== 'workspace' || !canUndo, onSelect: handleUndoLastEdit },
          { id: 'redo', group: 'Edit', label: 'Redo Edit', shortcut: 'Ctrl+Y', disabled: activeWindow !== 'workspace' || !canRedo, onSelect: handleRedoLastEdit },
          { id: 'cut', group: 'Edit', label: 'Cut Selection', shortcut: 'Ctrl+X', disabled: activeWindow !== 'workspace', onSelect: handleCutSelection },
          { id: 'copy-sel', group: 'Edit', label: 'Copy Selection', shortcut: 'Ctrl+C', disabled: activeWindow !== 'workspace', onSelect: handleCopySelection },
          { id: 'copy', group: 'Edit', label: 'Copy Full Braille Output', shortcut: 'Ctrl+Shift+C', disabled: activeWindow !== 'workspace', onSelect: () => handleCopyBraille(directBrailleFormat === 'ascii' ? 'ascii' : 'unicode') },
          { id: 'paste', group: 'Edit', label: 'Paste at Cursor', shortcut: 'Ctrl+V', disabled: activeWindow !== 'workspace', onSelect: () => { void handlePasteIntoTypingArea(); } },
          { id: 'selectall', group: 'Edit', label: 'Select All in Editor', shortcut: 'Ctrl+A', disabled: activeWindow !== 'workspace', onSelect: handleSelectAllTyping },
          { id: 'find', group: 'Edit', label: 'Find Text or Braille Dots', shortcut: 'Ctrl+F', disabled: activeWindow !== 'workspace', onSelect: () => openFindBar('find') },
          { id: 'replace', group: 'Edit', label: 'Find and Replace', shortcut: 'Ctrl+H', disabled: activeWindow !== 'workspace', onSelect: () => openFindBar('replace') },
          { id: 'goto', group: 'Edit', label: 'Go to Line or Braille Page', shortcut: 'Ctrl+G', disabled: activeWindow !== 'workspace', onSelect: () => setGoToModalOpen(true) },
          { id: 'clear', group: 'Edit', label: 'Clear Document Text', shortcut: 'Ctrl+Shift+Del', disabled: activeWindow !== 'workspace', onSelect: handleClearComposer },
          { id: 'v-book', group: 'View', label: 'View: Braille Page Layout (Default)', shortcut: 'Alt+1', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('book-pages'); setShowPagePreview(true); } },
          { id: 'v-print', group: 'View', label: 'View: Print Display', shortcut: 'Alt+2', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('print'); setShowPagePreview(true); } },
          { id: 'v-dots', group: 'View', label: 'View: Braille Dots', shortcut: 'Alt+3', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('dots'); setShowPagePreview(true); } },
          { id: 'v-ascii', group: 'View', label: 'View: ASCII BRF', shortcut: 'Alt+4', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('ascii'); setShowPagePreview(true); } },
          { id: 'v-dual', group: 'View', label: 'View: Dual Print & Braille', shortcut: 'Alt+5', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('dual'); setShowPagePreview(true); } },
          { id: 'v-grid', group: 'View', label: 'View: 6-Dot Cell Inspector', shortcut: 'Alt+6', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('grid'); setShowPagePreview(true); } },
          { id: 'v-stream', group: 'View', label: 'View: Continuous Stream', shortcut: 'Alt+7', disabled: !hasActiveDocument, onSelect: () => { setDisplayMode('unformatted'); setShowPagePreview(true); } },
          { id: 'v-preview', group: 'View', label: `Toggle Full Page Preview / Single-Line Bar (${showPagePreview ? 'Page View' : 'Single Line'})`, shortcut: 'Ctrl+Shift+V', disabled: activeWindow !== 'workspace', onSelect: () => setShowPagePreview(prev => !prev) },
          { id: 'wrap', group: 'View', label: `Toggle Word Wrap (${editorWordWrap ? 'On' : 'Off'})`, shortcut: 'Ctrl+Shift+W', disabled: activeWindow !== 'workspace', onSelect: () => setEditorWordWrap(prev => !prev) },
          { id: 'expand', group: 'View', label: `Toggle Expanded Editor (${editorExpanded ? 'Expanded' : 'Compact'})`, shortcut: 'Ctrl+Shift+E', disabled: activeWindow !== 'workspace', onSelect: () => setEditorExpanded(prev => !prev) },
          { id: 'font-in', group: 'View', label: 'Increase Editor Text Size', shortcut: 'Ctrl+]', disabled: activeWindow !== 'workspace', onSelect: () => setEditorFontStep(prev => Math.min(3, prev + 1)) },
          { id: 'font-out', group: 'View', label: 'Decrease Editor Text Size', shortcut: 'Ctrl+[', disabled: activeWindow !== 'workspace', onSelect: () => setEditorFontStep(prev => Math.max(-1, prev - 1)) },
          { id: 'font-reset', group: 'View', label: 'Reset Editor Text Size', shortcut: 'Ctrl+\\', disabled: activeWindow !== 'workspace', onSelect: () => setEditorFontStep(0) },
          { id: 'fullscreen', group: 'View', label: 'Toggle Full Screen', shortcut: 'F11', onSelect: handleToggleFullscreen },
          { id: 'theme', group: 'View', label: 'Cycle Low-Vision High-Contrast Theme', shortcut: 'Alt+Z', onSelect: handleCycleVisionTheme },
          { id: 'b-mode', group: 'Braille', label: `Switch to ${editorMode === 'braille' ? 'Translate Print' : 'Direct Braille'} Mode`, shortcut: 'Ctrl+Shift+D', disabled: activeWindow !== 'workspace', onSelect: () => handleSwitchEditorMode(editorMode === 'braille' ? 'print' : 'braille') },
          { id: 'b-autotx', group: 'Braille', label: `Toggle Auto-Translate (${autoTranslate ? 'On' : 'Off'})`, shortcut: 'Ctrl+Shift+A', disabled: activeWindow !== 'workspace' || editorMode !== 'print', onSelect: () => setAutoTranslate(prev => !prev) },
          { id: 'refresh-tx', group: 'Braille', label: 'Refresh / Re-Translate Braille', shortcut: 'F5', disabled: activeWindow !== 'workspace', onSelect: handleRefreshBrailleTranslation },
          { id: 'tx-now', group: 'Braille', label: 'Translate Print to Braille Now', shortcut: 'Ctrl+T', disabled: activeWindow !== 'workspace', onSelect: () => (editorMode === 'print' ? handleManualTranslate() : handleSwitchEditorMode('print')) },
          { id: 'b-todots', group: 'Braille', label: 'Convert ASCII Text to Dots', shortcut: 'Ctrl+Shift+G', disabled: activeWindow !== 'workspace' || editorMode !== 'braille', onSelect: handleConvertDirectTextToDots },
          { id: 'b-back', group: 'Braille', label: 'Back-Translate Braille to Print', shortcut: 'Ctrl+Shift+T', disabled: activeWindow !== 'workspace', onSelect: handleManualBackTranslate },
          { id: 'b-tables', group: 'Braille', label: 'Switch Language / Braille Table (372 Tables)', shortcut: 'F7', onSelect: () => navigateToWindow('tables', 'Opened Braille Tables window') },
          { id: 'b-cell', group: 'Braille', label: 'Speak Cursor Cell Dots', shortcut: 'Alt+Shift+D', disabled: activeWindow !== 'workspace', onSelect: handleSpeakCursorCellDots },
          { id: 'b-line', group: 'Braille', label: 'Speak Current Line', shortcut: 'Alt+Shift+L', disabled: activeWindow !== 'workspace', onSelect: handleSpeakCurrentLine },
          { id: 'b-perkins', group: 'Braille', label: 'Toggle On-Screen 6-Dot Perkins Keypad', shortcut: 'Alt+K', disabled: activeWindow !== 'workspace', onSelect: () => setPerkinsOpen(prev => !prev) },
          { id: 'b-fds', group: 'Braille', label: 'Toggle Hardware Keys (FDS / JKL)', shortcut: 'Alt+Shift+E', onSelect: handleToggleExternalKeyboard },
          { id: 'page-break', group: 'Insert', label: 'Insert Manual Page Break', shortcut: 'Ctrl+Enter', disabled: activeWindow !== 'workspace', onSelect: handleInsertPageBreak },
          { id: 'bmark-add', group: 'Insert', label: 'Drop Quick Bookmark at Cursor', shortcut: 'Ctrl+Shift+B', disabled: activeWindow !== 'workspace', onSelect: handleQuickDropBookmark },
          { id: 'bmark-open', group: 'Insert', label: 'Open Bookmarks & Resume Panel', shortcut: 'Alt+Shift+B', disabled: activeWindow !== 'workspace', onSelect: () => setBookmarksModalOpen(true) },
          { id: 'tactile', group: 'Insert', label: 'Insert Tactile Image (JPG / PNG to Braille)', shortcut: 'Alt+Shift+I', disabled: activeWindow !== 'workspace', onSelect: () => setTactileImageModalOpen(true) },
          { id: 'hdr-ftr', group: 'Insert', label: 'Running Header & Footer Settings', shortcut: 'Alt+Shift+F', onSelect: () => { setSettingsTab('headers'); navigateToWindow('settings', 'Opened Running Header and Footer Settings'); } },
          { id: 'options', group: 'Tools', label: 'Unified Editor & Document Options', shortcut: 'F8', disabled: activeWindow !== 'workspace', onSelect: () => setWorkspaceMenuOpen(true) },
          { id: 'status', group: 'Tools', label: 'Announce Document Status', shortcut: 'Alt+Shift+S', onSelect: handleAnnounceDocumentStatus },
          { id: 'speech-mode', group: 'Tools', label: 'Cycle Speech Output Mode', shortcut: 'Alt+Shift+V', onSelect: handleCycleSpeechMode },
          { id: 'settings', group: 'Tools', label: 'Page Layout & Settings', shortcut: 'Alt+P', onSelect: () => navigateToWindow('settings', 'Opened Settings window') },
          { id: 'display-cfg', group: 'Tools', label: 'Refreshable Braille Display Settings', shortcut: 'Alt+D', onSelect: () => { setSettingsTab('braille-display'); navigateToWindow('settings', 'Opened Braille Display Settings'); } },
          { id: 'sound-cfg', group: 'Tools', label: 'Voice & Typing Sound Packs Settings', shortcut: 'Alt+Shift+N', onSelect: () => { setSettingsTab('audio'); navigateToWindow('settings', 'Opened Audio Settings'); } },
          { id: 'guide', group: 'Help', label: 'Open User Guide', shortcut: 'Alt+G', onSelect: () => { setGuideChapter('introduction'); navigateToWindow('guide', 'Opened User Guide'); } },
          { id: 'win-guide', group: 'Help', label: 'Windows Accessibility Guide (NVDA, JAWS, Narrator)', onSelect: () => { setGuideChapter('windows-guide'); navigateToWindow('guide', 'Opened Windows Accessibility Guide'); } },
          { id: 'shortcuts', group: 'Help', label: 'Keyboard Shortcuts Reference', shortcut: 'F1', onSelect: () => { setGuideChapter('shortcuts-reference'); navigateToWindow('guide', 'Opened Keyboard Shortcuts Reference'); } },
          { id: 'account-plan', group: 'Account', label: 'Account, Sign-In & Subscription Plans', onSelect: () => { setInitialAccountTab('overview'); setShowWelcomeOverlayManually(true); } },
          { id: 'updates', group: 'Help', label: 'Check for Updates & Downloads', shortcut: 'Alt+Shift+U', onSelect: () => { setSettingsTab('app'); navigateToWindow('settings', 'Opened Updates and Downloads'); } },
          { id: 'contact-wa', group: 'Help', label: 'Contact Support on WhatsApp (+92 300 5155202)', onSelect: () => { window.open('https://wa.me/923005155202', '_blank', 'noopener,noreferrer'); } },
          { id: 'contact-email', group: 'Help', label: 'Email Support (rjssz@live.com)', onSelect: () => { window.open('mailto:rjssz@live.com', '_blank', 'noopener,noreferrer'); } },
          { id: 'website', group: 'Help', label: 'Visit Official Website (sbraille.github.io)', onSelect: () => { window.open('https://sbraille.github.io/', '_blank', 'noopener,noreferrer'); } },
          { id: 'about', group: 'Help', label: 'About & Contact SBraille v1.0', onSelect: () => { setGuideChapter('support'); navigateToWindow('guide', 'Opened About and Support'); } },
        ] as CommandPaletteAction[])}
      />
    </div>
  );
}
