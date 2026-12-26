import React, { useEffect, useRef } from 'react';
import {
  X,
  Download,
  BookOpen,
  FilePlus2,
  FolderOpen,
  LogOut,
  Home,
  BookMarked,
  Eye,
  FileCode,
  Columns,
  Grid,
  AlignLeft,
  Tv,
  Keyboard,
  Layers,
  FileText,
  ClipboardPaste,
  Copy,
  CheckSquare,
  Undo2,
  Search,
  Trash2,
  ArrowRightLeft,
  RefreshCw,
  Volume2,
  Pause,
  Check,
  Maximize2,
  PanelTop,
  ZoomIn,
  Square,
  Printer,
  Cloud,
  Bookmark,
  Image as ImageIcon
} from 'lucide-react';
import {
  BrailleDisplaySource,
  DisplayMode
} from '../types/braille';
import {
  TEXT_SCALES,
  TextScaleId,
  VISION_THEMES,
  VisionThemeId
} from '../utils/visionTheme';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback, getTypingSoundPackMeta } from '../utils/audioFeedback';

interface WorkspaceOptionsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  // Document & File
  documentTitle: string;
  onChangeDocumentTitle: (next: string) => void;
  onSaveExport: () => void;
  onOpenEmboss?: () => void;
  onOpenReadingMode: () => void;
  onOpenFileFromDevice: () => void;
  onNewBlankDocument: () => void;
  onCloseKeepDraft: () => void;
  onDiscardAndExit: () => void;
  onOpenCloudLibrary?: () => void;
  onOpenBookmarks?: () => void;
  onOpenTactileImage?: () => void;
  bookmarksCount?: number;
  isCloudSynced?: boolean;
  // View Format & Page Preview
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  showPagePreview: boolean;
  onTogglePagePreview: () => void;
  // Braille Display & Hardware
  displayModelName: string;
  displayCells: number;
  displaySource: BrailleDisplaySource;
  onChangeDisplaySource: (source: BrailleDisplaySource) => void;
  onOpenDisplaySettings: () => void;
  onOpenSoundSettings?: () => void;
  perkinsOpen: boolean;
  onTogglePerkins: () => void;
  externalKeyboardEnabled: boolean;
  onToggleExternalKeyboard: () => void;
  // Typing & Translation
  editorMode: 'print' | 'braille';
  activeTableLanguage: string;
  onChangeEditorMode: (mode: 'print' | 'braille') => void;
  directBrailleFormat: 'unicode' | 'ascii';
  onChangeDirectFormat: (fmt: 'unicode' | 'ascii') => void;
  onConvertDirectTextToDots: () => void;
  onBackTranslateToPrint: () => void;
  autoTranslate: boolean;
  onToggleAutoTranslate: (checked: boolean) => void;
  onManualTranslate: () => void;
  onLoadSample: (type: 'ueb' | 'urdu') => void;
  // Editing
  onPaste: () => void;
  onCopy: () => void;
  onCut?: () => void;
  onCopySelection?: () => void;
  onSelectAll: () => void;
  canUndo: boolean;
  onUndo: () => void;
  canRedo?: boolean;
  onRedo?: () => void;
  onOpenFind: () => void;
  onOpenGoTo?: () => void;
  onClearDocument: () => void;
  editorWordWrap?: boolean;
  onToggleEditorWordWrap?: () => void;
  editorExpanded?: boolean;
  onToggleEditorExpanded?: () => void;
  editorFontStep?: number;
  onAdjustEditorFontSize?: (delta: number) => void;
  onResetEditorFontSize?: () => void;
  onOpenHeaderFooterSettings?: () => void;
  onRenameDocument?: () => void;
  onRefreshTranslate?: () => void;
  onOpenCommandPalette?: () => void;
  // Speech & Low-Vision Theme
  isReadingAloud: boolean;
  onToggleReadAloud: () => void;
  speechRate: number;
  onCycleSpeechRate: () => void;
  visionTheme: VisionThemeId;
  onChangeVisionTheme: (theme: VisionThemeId) => void;
  textScale?: TextScaleId;
  onChangeTextScale?: (scale: TextScaleId) => void;
  boldOutlines?: boolean;
  onToggleBoldOutlines?: () => void;
  largeBrailleBar: boolean;
  onToggleLargeBrailleBar: () => void;
}

export const WorkspaceOptionsMenu: React.FC<WorkspaceOptionsMenuProps> = ({
  isOpen,
  onClose,
  documentTitle,
  onChangeDocumentTitle,
  onSaveExport,
  onOpenEmboss,
  onOpenReadingMode,
  onOpenFileFromDevice,
  onNewBlankDocument,
  onCloseKeepDraft,
  onDiscardAndExit,
  onOpenCloudLibrary,
  onOpenBookmarks,
  onOpenTactileImage,
  bookmarksCount = 0,
  isCloudSynced = false,
  displayMode,
  onChangeDisplayMode,
  showPagePreview,
  onTogglePagePreview,
  displayModelName,
  displayCells,
  displaySource,
  onChangeDisplaySource,
  onOpenDisplaySettings,
  onOpenSoundSettings,
  perkinsOpen,
  onTogglePerkins,
  externalKeyboardEnabled,
  onToggleExternalKeyboard,
  editorMode,
  activeTableLanguage,
  onChangeEditorMode,
  directBrailleFormat,
  onChangeDirectFormat,
  onConvertDirectTextToDots,
  onBackTranslateToPrint,
  autoTranslate,
  onToggleAutoTranslate,
  onManualTranslate,
  onLoadSample,
  onPaste,
  onCopy,
  onCut,
  onCopySelection,
  onSelectAll,
  canUndo,
  onUndo,
  canRedo = false,
  onRedo,
  onOpenFind,
  onOpenGoTo,
  onClearDocument,
  editorWordWrap = true,
  onToggleEditorWordWrap,
  editorExpanded = false,
  onToggleEditorExpanded,
  editorFontStep = 0,
  onAdjustEditorFontSize,
  onResetEditorFontSize,
  onOpenHeaderFooterSettings,
  onRenameDocument,
  onRefreshTranslate,
  onOpenCommandPalette,
  isReadingAloud,
  onToggleReadAloud,
  speechRate,
  onCycleSpeechRate,
  visionTheme,
  onChangeVisionTheme,
  textScale = 'normal',
  onChangeTextScale,
  boldOutlines = true,
  onToggleBoldOutlines,
  largeBrailleBar,
  onToggleLargeBrailleBar
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = setTimeout(() => closeBtnRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && drawerPanelRef.current) {
        const focusable = Array.from(
          drawerPanelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        window.setTimeout(() => prev.focus(), 0);
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const runAndClose = (fn: () => void) => {
    onClose();
    fn();
  };

  const viewFormats: Array<{ id: DisplayMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'print', label: 'Print Display', icon: FileText },
    { id: 'book-pages', label: 'Book Pages', icon: BookMarked },
    { id: 'dots', label: 'Braille Dots', icon: Eye },
    { id: 'ascii', label: 'ASCII BRF', icon: FileCode },
    { id: 'dual', label: 'Dual Print & Braille', icon: Columns },
    { id: 'grid', label: '6-Dot Cell Inspector', icon: Grid },
    { id: 'unformatted', label: 'Continuous Stream', icon: AlignLeft }
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Organized Document Options Menu"
      onClick={onClose}
    >
      <div
        ref={drawerPanelRef}
        className="w-full max-w-lg bg-slate-900 border-l border-slate-500 h-full flex flex-col shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-700 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">Editor &amp; Document Options</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Unified panel for editing, formatting, display, tools, and accessibility (F8)
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-xs flex items-center gap-1.5 min-h-[38px] shrink-0 cursor-pointer"
            aria-label="Close Editor and Document Options (Escape)"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        {/* Organized Categorized Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* SECTION 1: FILE & DOCUMENT */}
          <section className="space-y-3" aria-labelledby="ws-menu-file">
            <h3 id="ws-menu-file" className="text-sm font-bold text-amber-300 border-b border-slate-700 pb-1.5">
              1. File &amp; Document
            </h3>

            <div className="space-y-1.5">
              <label htmlFor="ws-menu-title" className="text-sm font-semibold text-slate-200 block">
                Document Title
              </label>
              <input
                id="ws-menu-title"
                type="text"
                value={documentTitle}
                onChange={(e) => onChangeDocumentTitle(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-600 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-base font-semibold text-white min-h-[48px] focus:outline-none"
                aria-label="Document Title"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => runAndClose(onSaveExport)}
                className="px-4 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-400 text-emerald-200 font-bold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <Download className="w-6 h-6 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>Save / Export</span>
              </button>

              {onOpenEmboss && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenEmboss)}
                  className="px-4 py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border-2 border-amber-400 text-amber-200 font-bold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
                >
                  <Printer className="w-6 h-6 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>Emboss Directly (Alt + X)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => runAndClose(onOpenReadingMode)}
                className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <BookOpen className="w-6 h-6 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Reading Mode</span>
              </button>

              <button
                type="button"
                data-file-open-trigger="true"
                onClick={() => runAndClose(onOpenFileFromDevice)}
                className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <FolderOpen className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Open File</span>
              </button>

              {onOpenCloudLibrary && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCloudLibrary)}
                  className={`px-4 py-3 rounded-xl border text-sm font-semibold flex items-center gap-3 min-h-[52px] text-left transition ${
                    isCloudSynced
                      ? 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/70 text-sky-200'
                      : 'bg-slate-950 hover:bg-slate-800 border-slate-600 text-white'
                  }`}
                >
                  <Cloud className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>{isCloudSynced ? 'Cloud Library (Synced)' : 'Cloud Library'}</span>
                </button>
              )}

              {onOpenBookmarks && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenBookmarks)}
                  className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
                >
                  <Bookmark className="w-6 h-6 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>
                    Bookmarks{bookmarksCount > 0 ? ` (${bookmarksCount})` : ''}
                  </span>
                </button>
              )}

              {onOpenTactileImage && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenTactileImage)}
                  className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-500/50 text-amber-100 font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
                >
                  <ImageIcon className="w-6 h-6 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>Insert Tactile Image (JPG)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => runAndClose(onNewBlankDocument)}
                className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <FilePlus2 className="w-6 h-6 text-amber-400 shrink-0" aria-hidden="true" />
                <span>New Blank Document</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onCloseKeepDraft)}
                className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <Home className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Close (Keep Draft)</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onDiscardAndExit)}
                className="px-4 py-3 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border-2 border-rose-400/80 text-rose-200 font-bold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <LogOut className="w-6 h-6 text-rose-300 shrink-0" aria-hidden="true" />
                <span>Discard &amp; Exit</span>
              </button>
            </div>
          </section>

          {/* SECTION 2: BRAILLE DISPLAY & HARDWARE */}
          <section className="space-y-3" aria-labelledby="ws-menu-display">
            <h3 id="ws-menu-display" className="text-sm font-bold text-amber-300 border-b border-slate-700 pb-1.5">
              2. Braille Display &amp; Keyboards
            </h3>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">What to Show on Braille Display:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeDisplaySource('display-model')}
                  aria-pressed={displaySource === 'display-model'}
                  className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-2.5 min-h-[52px] text-left transition ${
                    displaySource === 'display-model'
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-white border-slate-600 hover:border-amber-400'
                  }`}
                >
                  <Layers className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Display Width ({displayCells} cells)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeDisplaySource('embosser-layout')}
                  aria-pressed={displaySource === 'embosser-layout'}
                  className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-2.5 min-h-[52px] text-left transition ${
                    displaySource === 'embosser-layout'
                      ? 'bg-sky-400 text-slate-950 border-sky-200'
                      : 'bg-slate-950 text-white border-slate-600 hover:border-sky-400'
                  }`}
                >
                  <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Embossing Page Layout</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleLargeBrailleBar}
                aria-pressed={largeBrailleBar}
                className={`px-4 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-3 min-h-[52px] text-left transition ${
                  largeBrailleBar
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
              >
                <Maximize2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>Braille Bar Size: {largeBrailleBar ? 'Extra Large' : 'Large'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onOpenDisplaySettings)}
                className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm flex items-center gap-3 min-h-[52px] text-left transition"
              >
                <Tv className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
                <span className="truncate">Model: {displayModelName}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onTogglePerkins)}
                aria-pressed={perkinsOpen}
                className={`px-4 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-3 min-h-[52px] text-left transition ${
                  perkinsOpen
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
              >
                <Keyboard className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>Perkins &amp; 64 Cells: {perkinsOpen ? 'Open' : 'Closed'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleExternalKeyboard}
                aria-pressed={externalKeyboardEnabled}
                className={`px-4 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-3 min-h-[52px] text-left transition ${
                  externalKeyboardEnabled
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-emerald-400'
                }`}
              >
                <Keyboard className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>FDS-JKL Hardware Keys: {externalKeyboardEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
          </section>

          {/* SECTION 3: VIEW FORMAT & PAGE PREVIEW */}
          <section className="space-y-3" aria-labelledby="ws-menu-view">
            <h3 id="ws-menu-view" className="text-sm font-bold text-amber-300 border-b border-slate-700 pb-1.5">
              3. Full Page Preview &amp; Format
            </h3>

            <button
              type="button"
              onClick={onTogglePagePreview}
              aria-pressed={showPagePreview}
              className={`w-full px-4 py-3 rounded-xl border-2 text-sm font-bold flex items-center justify-between gap-3 min-h-[52px] transition ${
                showPagePreview
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-950 border-slate-600 text-white hover:border-sky-400'
              }`}
            >
              <span className="flex items-center gap-3">
                <PanelTop className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>Full Document Page Preview</span>
              </span>
              <span className="font-mono">{showPagePreview ? 'Shown' : 'Hidden'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {viewFormats.map(({ id, label, icon: Icon }) => {
                const isSelected = displayMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onChangeDisplayMode(id);
                      if (!showPagePreview) onTogglePagePreview();
                      screenReader.announce(`Switched document view to ${label}`, 'polite');
                    }}
                    aria-pressed={isSelected}
                    className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-2.5 min-h-[50px] text-left transition ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-white border-slate-600 hover:border-amber-400'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 4: TYPING, TRANSLATION & EDITING */}
          <section className="space-y-3" aria-labelledby="ws-menu-editing">
            <h3 id="ws-menu-editing" className="text-sm font-bold text-amber-300 border-b border-slate-700 pb-1.5">
              4. Typing, Translation &amp; Editing
            </h3>

            {/* Input Mode */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeEditorMode('braille')}
                aria-pressed={editorMode === 'braille'}
                className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold min-h-[50px] transition ${
                  editorMode === 'braille'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-950 text-white border-slate-600'
                }`}
              >
                Direct Braille
              </button>
              <button
                type="button"
                onClick={() => onChangeEditorMode('print')}
                aria-pressed={editorMode === 'print'}
                className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold min-h-[50px] transition ${
                  editorMode === 'print'
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-slate-950 text-white border-slate-600'
                }`}
              >
                Translate ({activeTableLanguage})
              </button>
            </div>

            {editorMode === 'braille' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeDirectFormat(directBrailleFormat === 'unicode' ? 'ascii' : 'unicode')}
                  className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm min-h-[50px] text-left"
                >
                  Format: {directBrailleFormat === 'unicode' ? 'Dots & Touch' : 'ASCII Braille'}
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onConvertDirectTextToDots)}
                  className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/70 text-amber-200 font-semibold text-sm min-h-[50px] text-left"
                >
                  Convert Text to Dots
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onBackTranslateToPrint)}
                  className="sm:col-span-2 px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-emerald-400/70 text-emerald-200 font-semibold text-sm flex items-center gap-2.5 min-h-[50px]"
                >
                  <ArrowRightLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Back-Translate Braille to Print</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-600 min-h-[50px] cursor-pointer text-sm font-semibold text-white">
                  <input
                    type="checkbox"
                    checked={autoTranslate}
                    onChange={(e) => onToggleAutoTranslate(e.target.checked)}
                    className="w-5 h-5 rounded text-amber-400"
                  />
                  <span>Auto Translate</span>
                </label>
                <button
                  type="button"
                  onClick={() => runAndClose(onManualTranslate)}
                  className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/70 text-amber-200 font-semibold text-sm flex items-center gap-2.5 min-h-[50px]"
                >
                  <RefreshCw className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Translate Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(() => onLoadSample('ueb'))}
                  className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-sm min-h-[48px]"
                >
                  Load English Sample
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(() => onLoadSample('urdu'))}
                  className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-emerald-400/70 text-emerald-200 font-semibold text-sm min-h-[48px]"
                >
                  Load Urdu Sample
                </button>
              </div>
            )}

            {/* Quick Editing, Formatting & Navigation Actions (Unified in One Place) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => runAndClose(onUndo)}
                disabled={!canUndo}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Undo2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />Undo</span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+Z</span>
              </button>
              {onRedo && (
                <button
                  type="button"
                  onClick={() => runAndClose(onRedo)}
                  disabled={!canRedo}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5"><RefreshCw className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />Redo</span>
                  <span className="text-[10px] font-mono text-slate-400">Ctrl+Y</span>
                </button>
              )}
              {onCut && (
                <button
                  type="button"
                  onClick={() => runAndClose(onCut)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>Cut</span>
                  <span className="text-[10px] font-mono text-slate-400">Ctrl+X</span>
                </button>
              )}
              {onCopySelection && (
                <button
                  type="button"
                  onClick={() => runAndClose(onCopySelection)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5"><Copy className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />Copy</span>
                  <span className="text-[10px] font-mono text-slate-400">Ctrl+C</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => runAndClose(onCopy)}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Copy className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />Copy Braille</span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+Shift+C</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onPaste)}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><ClipboardPaste className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />Paste</span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+V</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onSelectAll)}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />Select All</span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+A</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onOpenFind)}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                aria-label="Open Find and Replace bar for Text and Braille (Ctrl + F)"
              >
                <span className="flex items-center gap-1.5"><Search className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />Find / Replace</span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+F</span>
              </button>
              {onOpenGoTo && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenGoTo)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>Go to Line / Page</span>
                  <span className="text-[10px] font-mono text-slate-400">Ctrl+G</span>
                </button>
              )}
              {onRefreshTranslate && (
                <button
                  type="button"
                  onClick={() => runAndClose(onRefreshTranslate)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>Refresh Braille</span>
                  <span className="text-[10px] font-mono text-slate-400">F5</span>
                </button>
              )}
              {onOpenHeaderFooterSettings && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenHeaderFooterSettings)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>Header / Footer</span>
                  <span className="text-[10px] font-mono text-slate-400">Alt+Shift+F</span>
                </button>
              )}
              {onRenameDocument && (
                <button
                  type="button"
                  onClick={() => runAndClose(onRenameDocument)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-white font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>Rename Doc</span>
                  <span className="text-[10px] font-mono text-slate-400">F2</span>
                </button>
              )}
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCommandPalette)}
                  className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-amber-400/60 text-amber-200 font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
                >
                  <span>All Commands</span>
                  <span className="text-[10px] font-mono text-amber-300/80">Ctrl+K</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => runAndClose(onClearDocument)}
                className="px-3 py-2.5 rounded-md bg-slate-950 hover:bg-rose-950/60 border border-rose-400/60 text-rose-200 font-semibold text-xs flex items-center justify-between gap-2 min-h-[42px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Trash2 className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />Clear Doc</span>
                <span className="text-[10px] font-mono text-rose-300/80">Ctrl+Shift+Del</span>
              </button>
            </div>

            {/* Editor Layout & Font Size Controls */}
            {(onToggleEditorWordWrap || onToggleEditorExpanded || onAdjustEditorFontSize) && (
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-300">Editor Layout &amp; Text Size:</div>
                <div className="grid grid-cols-2 gap-2">
                  {onToggleEditorWordWrap && (
                    <button
                      type="button"
                      onClick={onToggleEditorWordWrap}
                      aria-pressed={editorWordWrap}
                      className={`px-3 py-2 rounded-md border text-xs font-semibold flex items-center justify-between min-h-[40px] cursor-pointer ${
                        editorWordWrap
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-600 text-slate-200'
                      }`}
                    >
                      <span>Word Wrap: {editorWordWrap ? 'On' : 'Off'}</span>
                      <span className="text-[10px] font-mono opacity-80">Ctrl+Shift+W</span>
                    </button>
                  )}
                  {onToggleEditorExpanded && (
                    <button
                      type="button"
                      onClick={onToggleEditorExpanded}
                      aria-pressed={editorExpanded}
                      className={`px-3 py-2 rounded-md border text-xs font-semibold flex items-center justify-between min-h-[40px] cursor-pointer ${
                        editorExpanded
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950 border-slate-600 text-slate-200'
                      }`}
                    >
                      <span>Height: {editorExpanded ? 'Expanded' : 'Normal'}</span>
                      <span className="text-[10px] font-mono opacity-80">Ctrl+Shift+E</span>
                    </button>
                  )}
                </div>
                {onAdjustEditorFontSize && (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onAdjustEditorFontSize(-2)}
                      disabled={editorFontStep <= -1}
                      className="px-3 py-2 rounded-md bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-600 text-white text-xs font-semibold min-h-[38px] cursor-pointer"
                    >
                      Smaller (Ctrl+[)
                    </button>
                    {onResetEditorFontSize && (
                      <button
                        type="button"
                        onClick={onResetEditorFontSize}
                        className="px-3 py-2 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-600 text-slate-200 text-xs font-semibold min-h-[38px] cursor-pointer"
                      >
                        Reset (Ctrl+\)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAdjustEditorFontSize(2)}
                      disabled={editorFontStep >= 3}
                      className="px-3 py-2 rounded-md bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-600 text-amber-200 text-xs font-semibold min-h-[38px] cursor-pointer"
                    >
                      Larger (Ctrl+])
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* SECTION 5: SPEECH & LOW-VISION ACCESSIBILITY */}
          <section className="space-y-3" aria-labelledby="ws-menu-vision">
            <h3 id="ws-menu-vision" className="text-sm font-bold text-amber-300 border-b border-slate-700 pb-1.5">
              5. Speech &amp; Low-Vision Accessibility
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runAndClose(onToggleReadAloud)}
                className={`px-3.5 py-3 rounded-xl border-2 text-sm font-bold flex items-center gap-2.5 min-h-[50px] ${
                  isReadingAloud
                    ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
              >
                {isReadingAloud ? (
                  <Pause className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                )}
                <span>{isReadingAloud ? 'Stop Reading' : 'Read Aloud'}</span>
              </button>

              <button
                type="button"
                onClick={onCycleSpeechRate}
                className="px-3.5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-600 text-amber-300 font-bold text-sm min-h-[50px]"
              >
                Voice Speed: {speechRate}x
              </button>
            </div>

            {/* Quick Typing Sound Pack Shortcut */}
            {onOpenSoundSettings && (() => {
              const snd = audioFeedback.getSettings();
              const isOn = snd.enabled && snd.pack !== 'off';
              const packMeta = getTypingSoundPackMeta(snd.pack);
              return (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenSoundSettings)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border-2 border-slate-600 hover:border-amber-400 text-left flex items-center justify-between gap-3 min-h-[52px] transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">
                      Typing Sounds: {isOn ? packMeta.shortLabel : 'Off'}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {isOn
                        ? `Volume ${Math.round(snd.volume * 100)}% · ${snd.marginBellEnabled ? `${snd.marginBellCellsBeforeEnd}-cell bell On` : 'Bell Off'} — Tap for sound packs`
                        : 'Silent — Tap to choose Perkins, Typewriter, or Mechanical sounds'}
                    </div>
                  </div>
                  <Volume2 className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                </button>
              );
            })()}

            {onChangeTextScale && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <ZoomIn className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>UI Text Magnification (All Pages):</span>
                </div>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="UI text magnification">
                  {TEXT_SCALES.map((scale) => {
                    const active = textScale === scale.id;
                    return (
                      <button
                        key={scale.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeTextScale(scale.id)}
                        className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold min-h-[48px] tabular-nums transition ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-slate-950 text-white border-slate-600 hover:border-amber-400'
                        }`}
                      >
                        {scale.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {onToggleBoldOutlines && (
              <button
                type="button"
                onClick={onToggleBoldOutlines}
                aria-pressed={boldOutlines}
                className={`w-full px-4 py-3 rounded-xl border-2 text-sm font-bold flex items-center justify-between gap-3 min-h-[50px] transition ${
                  boldOutlines
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Extra-Bold Borders &amp; Focus Rings</span>
                </span>
                <span className="font-mono">{boldOutlines ? 'On' : 'Off'}</span>
              </button>
            )}

            <div className="space-y-2" role="radiogroup" aria-label="Low-vision color contrast theme">
              {VISION_THEMES.map((theme) => {
                const isSelected = visionTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onChangeVisionTheme(theme.id)}
                    className={`w-full px-4 py-3 rounded-xl border-2 text-left flex items-center justify-between gap-3 min-h-[54px] transition ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-950 border-slate-600 text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-6 h-6 rounded-lg border-2 border-slate-500 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: theme.swatchBg }}
                        aria-hidden="true"
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: theme.swatchAccent }}
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold">{theme.label}</div>
                        <div className="text-xs text-slate-300 mt-0.5">{theme.description}</div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
