import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AppWindowId } from './Header';
import { DisplayMode } from '../types/braille';

export interface DesktopMenuItem {
  id: string;
  label?: string;
  shortcut?: string;
  onSelect?: () => void;
  disabled?: boolean;
  checked?: boolean;
  role?: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';
  separator?: boolean;
  danger?: boolean;
}

export interface RecentDesktopFile {
  path: string;
  name: string;
  ext: string;
  openedAt?: string;
}

export interface DesktopMenuGroup {
  id: string;
  label: string;
  mnemonic: string;
  items: DesktopMenuItem[];
}

export interface DesktopMenuBarProps {
  activeWindow: AppWindowId;
  hasActiveDocument: boolean;
  editorMode: 'print' | 'braille';
  activeTableLanguage: string;
  directBrailleFormat: 'unicode' | 'ascii';
  displayMode: DisplayMode;
  showPagePreview: boolean;
  editorExpanded: boolean;
  editorWordWrap: boolean;
  autoTranslate: boolean;
  perkinsOpen: boolean;
  externalKeyboardEnabled: boolean;
  isReadingAloud: boolean;
  canUndo: boolean;
  canRedo: boolean;
  bookmarksCount: number;
  largeBrailleBar: boolean;
  // Actions
  onNavigateWindow: (win: AppWindowId, announce?: string) => void;
  onNewBlankDocument: () => void;
  onOpenFileFromDevice: () => void;
  onOpenCloudLibrary: () => void;
  onCloseKeepDraft: () => void;
  onDiscardAndExit: () => void;
  onRequestExit: () => void;
  // Edit
  onUndo: () => void;
  onRedo: () => void;
  onCut?: () => void;
  onCopySelection?: () => void;
  onPaste: () => void;
  onCopy: () => void;
  onSelectAll: () => void;
  onOpenFind: (mode: 'find' | 'replace') => void;
  onFindNext: () => void;
  onFindPrev: () => void;
  onOpenGoTo: () => void;
  onClearDocument: () => void;
  onFocusEditor: () => void;
  // View
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onTogglePagePreview: () => void;
  onToggleEditorExpanded: () => void;
  onToggleEditorWordWrap: () => void;
  onToggleLargeBrailleBar: () => void;
  onAdjustEditorFontSize: (delta: number) => void;
  onResetEditorFontSize: () => void;
  // Braille
  onChangeEditorMode: (mode: 'print' | 'braille') => void;
  onChangeDirectFormat: (fmt: 'unicode' | 'ascii') => void;
  onToggleAutoTranslate: () => void;
  onManualTranslate: () => void;
  onConvertDirectTextToDots: () => void;
  onBackTranslateToPrint: () => void;
  onTogglePerkins: () => void;
  onToggleExternalKeyboard: () => void;
  onLoadSample: (type: 'ueb' | 'urdu') => void;
  // Insert & Tools
  onInsertPageBreak: () => void;
  onOpenBookmarks: () => void;
  onQuickDropBookmark: () => void;
  onOpenTactileImage: () => void;
  onOpenHeaderFooterSettings: () => void;
  onOpenDisplaySettings: () => void;
  onOpenSoundSettings: () => void;
  onOpenWizard: () => void;
  onOpenDocumentOptions: () => void;
  onOpenCommandPalette: () => void;
  onSpeakCurrentLine: () => void;
  onSpeakCursorCellDots: () => void;
  onToggleFullscreen?: () => void;
  onToggleReadAloud: () => void;
  onCycleSpeechMode: () => void;
  // Help
  onOpenGuideChapter: (chapter: string) => void;
  onReplayWelcomeSpeech: () => void;
  onOpenWorkspaceTour?: () => void;
  onOpenAccountPlan?: () => void;
  onOpenDownloadsUpdates?: () => void;
  onOpenWhatsNew?: () => void;
  // Windows Desktop Power Features
  recentFiles?: RecentDesktopFile[];
  onOpenRecentFile?: (filePath: string) => void;
  onClearRecentFiles?: () => void;
  onRenameDocument?: () => void;
  onAnnounceStatus?: () => void;
  onRefreshTranslate?: () => void;
  onRestorePreviousFocus?: () => void;
}

export const DesktopMenuBar: React.FC<DesktopMenuBarProps> = (props) => {
  const [openMenuIdx, setOpenMenuIdx] = useState<number | null>(null);
  const [focusedTopIdx, setFocusedTopIdx] = useState<number>(0);
  const [focusedItemIdx, setFocusedItemIdx] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const topBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const itemBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const inWorkspace = props.activeWindow === 'workspace' && props.hasActiveDocument;

  const menus: DesktopMenuGroup[] = useMemo(
    () => [
      {
        id: 'file',
        label: 'File',
        mnemonic: 'f',
        items: [
          { id: 'home', label: 'Start Menu', shortcut: 'Ctrl+Shift+H', onSelect: () => props.onNavigateWindow('home', 'Start Menu opened') },
          { id: 'sep-f1', separator: true },
          { id: 'new', label: 'New Blank Document', shortcut: 'Ctrl+N', onSelect: props.onNewBlankDocument },
          { id: 'open', label: 'Open File from Device...', shortcut: 'Ctrl+O', onSelect: props.onOpenFileFromDevice },
          { id: 'cloud', label: 'Cloud Document Library...', shortcut: 'Ctrl+Shift+O', onSelect: props.onOpenCloudLibrary },
          ...(props.recentFiles && props.recentFiles.length > 0 && props.onOpenRecentFile
            ? [
                { id: 'sep-recent', separator: true } as DesktopMenuItem,
                ...props.recentFiles.slice(0, 6).map((rf, i) => ({
                  id: `recent-${i}`,
                  label: `Recent: ${rf.name}`,
                  onSelect: () => props.onOpenRecentFile?.(rf.path),
                })),
                ...(props.onClearRecentFiles
                  ? [{ id: 'recent-clear', label: 'Clear Recent Files List', onSelect: props.onClearRecentFiles } as DesktopMenuItem]
                  : []),
              ]
            : []),
          { id: 'sep-f2', separator: true },
          { id: 'save', label: 'Save & Export / Save As...', shortcut: 'Ctrl+S / Ctrl+Shift+S / F12', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('export', 'Opened Save and Export window') },
          ...(props.onRenameDocument
            ? [{ id: 'rename', label: 'Rename Document...', shortcut: 'F2', disabled: !props.hasActiveDocument, onSelect: props.onRenameDocument }]
            : []),
          { id: 'emboss', label: 'Print / Direct Braille Emboss...', shortcut: 'Ctrl+P', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('emboss', 'Opened Direct Braille Embossing Center') },
          { id: 'reader', label: 'Reading Mode (Auto-Scroll)', shortcut: 'F9', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('reader', 'Opened Reading Mode') },
          { id: 'sep-f3', separator: true },
          { id: 'close-draft', label: 'Close Document (Keep Draft)', shortcut: 'Ctrl+W', disabled: !props.hasActiveDocument, onSelect: props.onCloseKeepDraft },
          { id: 'discard', label: 'Discard & Exit Document...', disabled: !props.hasActiveDocument, danger: true, onSelect: props.onDiscardAndExit },
          { id: 'sep-f4', separator: true },
          { id: 'exit', label: 'Exit SBraille', shortcut: 'Alt+F4', danger: true, onSelect: props.onRequestExit },
        ],
      },
      {
        id: 'edit',
        label: 'Edit',
        mnemonic: 'e',
        items: [
          { id: 'undo', label: 'Undo', shortcut: 'Ctrl+Z', disabled: !inWorkspace || !props.canUndo, onSelect: props.onUndo },
          { id: 'redo', label: 'Redo', shortcut: 'Ctrl+Y', disabled: !inWorkspace || !props.canRedo, onSelect: props.onRedo },
          { id: 'sep-e1', separator: true },
          ...(props.onCut
            ? [{ id: 'cut', label: 'Cut Selection', shortcut: 'Ctrl+X', disabled: !inWorkspace, onSelect: props.onCut }]
            : []),
          ...(props.onCopySelection
            ? [{ id: 'copy-sel', label: 'Copy Selection', shortcut: 'Ctrl+C', disabled: !inWorkspace, onSelect: props.onCopySelection }]
            : []),
          { id: 'copy', label: 'Copy Full Braille Output', shortcut: 'Ctrl+Shift+C', disabled: !inWorkspace, onSelect: props.onCopy },
          { id: 'paste', label: 'Paste at Cursor', shortcut: 'Ctrl+V', disabled: !inWorkspace, onSelect: props.onPaste },
          { id: 'select-all', label: 'Select All in Editor', shortcut: 'Ctrl+A', disabled: !inWorkspace, onSelect: props.onSelectAll },
          { id: 'sep-e2', separator: true },
          { id: 'find', label: 'Find Text or Braille Dots...', shortcut: 'Ctrl+F', disabled: !inWorkspace, onSelect: () => props.onOpenFind('find') },
          { id: 'find-next', label: 'Find Next Match', shortcut: 'F3', disabled: !inWorkspace, onSelect: props.onFindNext },
          { id: 'find-prev', label: 'Find Previous Match', shortcut: 'Shift+F3', disabled: !inWorkspace, onSelect: props.onFindPrev },
          { id: 'replace', label: 'Find & Replace...', shortcut: 'Ctrl+H', disabled: !inWorkspace, onSelect: () => props.onOpenFind('replace') },
          { id: 'goto', label: 'Go to Line or Braille Page...', shortcut: 'Ctrl+G', disabled: !inWorkspace, onSelect: props.onOpenGoTo },
          { id: 'sep-e3', separator: true },
          { id: 'focus-editor', label: 'Cycle Workspace Regions (Menu / Display / Editor / Status)', shortcut: 'F6', disabled: !inWorkspace, onSelect: props.onFocusEditor },
          { id: 'clear', label: 'Clear Document Text...', shortcut: 'Ctrl+Shift+Del', disabled: !inWorkspace, danger: true, onSelect: props.onClearDocument },
        ],
      },
      {
        id: 'view',
        label: 'View',
        mnemonic: 'v',
        items: [
          { id: 'v-book', label: 'Braille Page Layout (Default)', shortcut: 'Alt+1', role: 'menuitemradio', checked: props.displayMode === 'book-pages', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('book-pages') },
          { id: 'v-print', label: 'Print Display', shortcut: 'Alt+2', role: 'menuitemradio', checked: props.displayMode === 'print', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('print') },
          { id: 'v-dots', label: 'Braille Dots View', shortcut: 'Alt+3', role: 'menuitemradio', checked: props.displayMode === 'dots', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('dots') },
          { id: 'v-ascii', label: 'ASCII BRF View', shortcut: 'Alt+4', role: 'menuitemradio', checked: props.displayMode === 'ascii', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('ascii') },
          { id: 'v-dual', label: 'Dual Print & Braille', shortcut: 'Alt+5', role: 'menuitemradio', checked: props.displayMode === 'dual', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('dual') },
          { id: 'v-grid', label: '6-Dot Cell Inspector', shortcut: 'Alt+6', role: 'menuitemradio', checked: props.displayMode === 'grid', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('grid') },
          { id: 'v-stream', label: 'Continuous Stream', shortcut: 'Alt+7', role: 'menuitemradio', checked: props.displayMode === 'unformatted', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('unformatted') },
          { id: 'sep-v1', separator: true },
          { id: 'v-preview', label: 'Full Page Preview (vs. Single-Line Bar)', shortcut: 'Ctrl+Shift+V', role: 'menuitemcheckbox', checked: props.showPagePreview, disabled: !inWorkspace, onSelect: props.onTogglePagePreview },
          { id: 'v-expand', label: 'Expanded Editor Height', shortcut: 'Ctrl+Shift+E', role: 'menuitemcheckbox', checked: props.editorExpanded, disabled: !inWorkspace, onSelect: props.onToggleEditorExpanded },
          { id: 'v-wrap', label: 'Word Wrap in Editor', shortcut: 'Ctrl+Shift+W', role: 'menuitemcheckbox', checked: props.editorWordWrap, disabled: !inWorkspace, onSelect: props.onToggleEditorWordWrap },
          { id: 'v-large', label: 'Extra-Large Braille Display', role: 'menuitemcheckbox', checked: props.largeBrailleBar, disabled: !props.hasActiveDocument, onSelect: props.onToggleLargeBrailleBar },
          ...(props.onToggleFullscreen
            ? [{ id: 'v-fullscreen', label: 'Toggle Full Screen', shortcut: 'F11', onSelect: props.onToggleFullscreen }]
            : []),
          { id: 'sep-v2', separator: true },
          { id: 'v-zoom-in', label: 'Increase Editor Text Size', shortcut: 'Ctrl+]', disabled: !inWorkspace, onSelect: () => props.onAdjustEditorFontSize(2) },
          { id: 'v-zoom-out', label: 'Decrease Editor Text Size', shortcut: 'Ctrl+[', disabled: !inWorkspace, onSelect: () => props.onAdjustEditorFontSize(-2) },
          { id: 'v-zoom-reset', label: 'Reset Editor Text Size', shortcut: 'Ctrl+\\', disabled: !inWorkspace, onSelect: props.onResetEditorFontSize },
        ],
      },
      {
        id: 'braille',
        label: 'Braille',
        mnemonic: 'b',
        items: [
          { id: 'b-direct', label: 'Direct Braille Input', shortcut: 'Ctrl+Shift+D', role: 'menuitemradio', checked: props.editorMode === 'braille', disabled: !inWorkspace, onSelect: () => props.onChangeEditorMode('braille') },
          { id: 'b-translate', label: `Translate (${props.activeTableLanguage})`, shortcut: 'Ctrl+Shift+D', role: 'menuitemradio', checked: props.editorMode === 'print', disabled: !inWorkspace, onSelect: () => props.onChangeEditorMode('print') },
          { id: 'sep-b1', separator: true },
          { id: 'b-unicode', label: 'Format: Unicode Dots (⠁⠃⠉)', role: 'menuitemradio', checked: props.directBrailleFormat === 'unicode', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: () => props.onChangeDirectFormat('unicode') },
          { id: 'b-ascii', label: 'Format: ASCII BRF', role: 'menuitemradio', checked: props.directBrailleFormat === 'ascii', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: () => props.onChangeDirectFormat('ascii') },
          { id: 'b-autotx', label: 'Auto-Translate While Typing', shortcut: 'Ctrl+Shift+A', role: 'menuitemcheckbox', checked: props.autoTranslate, disabled: !inWorkspace || props.editorMode !== 'print', onSelect: props.onToggleAutoTranslate },
          { id: 'sep-b2', separator: true },
          ...(props.onRefreshTranslate
            ? [{ id: 'b-refresh-tx', label: 'Refresh / Re-Translate Braille', shortcut: 'F5', disabled: !inWorkspace, onSelect: props.onRefreshTranslate }]
            : []),
          { id: 'b-tx-now', label: 'Translate Print to Braille Now', shortcut: 'Ctrl+T', disabled: !inWorkspace || props.editorMode !== 'print', onSelect: props.onManualTranslate },
          { id: 'b-to-dots', label: 'Convert ASCII Text to Dots', shortcut: 'Ctrl+Shift+G', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: props.onConvertDirectTextToDots },
          { id: 'b-back-tx', label: 'Back-Translate Braille to Print', shortcut: 'Ctrl+Shift+T', disabled: !inWorkspace, onSelect: props.onBackTranslateToPrint },
          { id: 'b-speak-cell', label: 'Speak Cursor Cell Dots', shortcut: 'Alt+Shift+D', disabled: !inWorkspace, onSelect: props.onSpeakCursorCellDots },
          { id: 'b-speak-line', label: 'Speak Current Line', shortcut: 'Alt+Shift+L', disabled: !inWorkspace, onSelect: props.onSpeakCurrentLine },
          { id: 'sep-b3', separator: true },
          { id: 'b-tables', label: 'Switch Language / Braille Table...', shortcut: 'F7', onSelect: () => props.onNavigateWindow('tables', 'Opened Braille Tables window') },
          { id: 'b-perkins', label: 'On-Screen 6-Dot Perkins Keypad', shortcut: 'Alt+K', role: 'menuitemcheckbox', checked: props.perkinsOpen, disabled: !inWorkspace, onSelect: props.onTogglePerkins },
          { id: 'b-fds', label: 'Hardware Keys (FDS / JKL)', shortcut: 'Alt+Shift+E', role: 'menuitemcheckbox', checked: props.externalKeyboardEnabled, onSelect: props.onToggleExternalKeyboard },
          { id: 'sep-b4', separator: true },
          { id: 'b-sample-en', label: 'Load English UEB Sample', disabled: !inWorkspace, onSelect: () => props.onLoadSample('ueb') },
          { id: 'b-sample-ur', label: 'Load Urdu Braille Sample', disabled: !inWorkspace, onSelect: () => props.onLoadSample('urdu') },
        ],
      },
      {
        id: 'insert',
        label: 'Insert',
        mnemonic: 'i',
        items: [
          { id: 'i-pagebreak', label: 'Page Break', shortcut: 'Ctrl+Enter', disabled: !inWorkspace, onSelect: props.onInsertPageBreak },
          { id: 'sep-i0', separator: true },
          { id: 'i-bmark-add', label: 'Drop Quick Bookmark Here', shortcut: 'Ctrl+Shift+B', disabled: !inWorkspace, onSelect: props.onQuickDropBookmark },
          { id: 'i-bmark-open', label: `Bookmarks & Resume${props.bookmarksCount > 0 ? ` (${props.bookmarksCount})` : ''}...`, shortcut: 'Alt+Shift+B', disabled: !inWorkspace, onSelect: props.onOpenBookmarks },
          { id: 'sep-i1', separator: true },
          { id: 'i-image', label: 'Tactile Image (JPG / PNG to Braille)...', shortcut: 'Alt+Shift+I', disabled: !inWorkspace, onSelect: props.onOpenTactileImage },
          { id: 'i-hdr', label: 'Running Header & Footer...', shortcut: 'Alt+Shift+F', onSelect: props.onOpenHeaderFooterSettings },
        ],
      },
      {
        id: 'tools',
        label: 'Tools',
        mnemonic: 't',
        items: [
          { id: 't-palette', label: 'Quick Command Palette...', shortcut: 'Ctrl+K', onSelect: props.onOpenCommandPalette },
          { id: 't-options', label: 'Unified Editor & Document Options...', shortcut: 'F8', disabled: !inWorkspace, onSelect: props.onOpenDocumentOptions },
          ...(props.onAnnounceStatus
            ? [{ id: 't-status', label: 'Announce Document Status', shortcut: 'Alt+Shift+S', onSelect: props.onAnnounceStatus }]
            : []),
          { id: 't-speech', label: 'Cycle Speech Output Mode', shortcut: 'Alt+Shift+V', onSelect: props.onCycleSpeechMode },
          { id: 'sep-t1', separator: true },
          { id: 't-display', label: 'Braille Display Hardware Settings...', shortcut: 'Alt+D', onSelect: props.onOpenDisplaySettings },
          { id: 't-sound', label: 'Typing Sounds & Margin Bell...', shortcut: 'Alt+Shift+N', onSelect: props.onOpenSoundSettings },
          { id: 't-settings', label: 'Page Layout & Settings...', shortcut: 'Alt+P', onSelect: () => props.onNavigateWindow('settings', 'Opened Settings window') },
          { id: 't-wizard', label: 'Startup Setup Wizard...', shortcut: 'Alt+U', onSelect: props.onOpenWizard },
        ],
      },
      {
        id: 'help',
        label: 'Help',
        mnemonic: 'h',
        items: [
          { id: 'h-guide', label: 'User Guide', shortcut: 'Alt+G', onSelect: () => props.onOpenGuideChapter('introduction') },
          { id: 'h-win-guide', label: 'Windows Accessibility Guide (NVDA, JAWS, Narrator)', onSelect: () => props.onOpenGuideChapter('windows-guide') },
          { id: 'h-shortcuts', label: 'Keyboard Shortcuts Reference', shortcut: 'F1', onSelect: () => props.onOpenGuideChapter('shortcuts-reference') },
          { id: 'h-palette', label: 'Search All Commands...', shortcut: 'Ctrl+K', onSelect: props.onOpenCommandPalette },
          ...(props.onOpenWorkspaceTour
            ? [{ id: 'h-tour', label: 'Guided Audio Tour', onSelect: props.onOpenWorkspaceTour }]
            : []),
          { id: 'h-welcome', label: 'Play / Stop Welcome Audio', shortcut: 'Alt+W', onSelect: props.onReplayWelcomeSpeech },
          { id: 'sep-h1', separator: true },
          ...(props.onOpenAccountPlan
            ? [{ id: 'h-account', label: 'Account, Sign-In & Subscription...', onSelect: props.onOpenAccountPlan }]
            : []),
          ...(props.onOpenWhatsNew
            ? [{ id: 'h-whatsnew', label: "What's New & Release Notes...", onSelect: props.onOpenWhatsNew }]
            : []),
          ...(props.onOpenDownloadsUpdates
            ? [{ id: 'h-updates', label: 'Check for Updates & Downloads...', shortcut: 'Alt+Shift+U', onSelect: props.onOpenDownloadsUpdates }]
            : []),
          { id: 'sep-h2', separator: true },
          {
            id: 'h-whatsapp',
            label: 'Contact Support on WhatsApp (+92 300 5155202)',
            onSelect: () => {
              const url = 'https://wa.me/923005155202?text=' + encodeURIComponent('Assalam-o-Alaikum Shahid Sohail Zafar! I need help with SBraille v1.0.');
              window.open(url, '_blank', 'noopener,noreferrer');
            },
          },
          {
            id: 'h-email',
            label: 'Email Support (rjssz@live.com)',
            onSelect: () => {
              const url = 'mailto:rjssz@live.com?subject=' + encodeURIComponent('SBraille v1.0 Support Request');
              window.open(url, '_blank', 'noopener,noreferrer');
            },
          },
          {
            id: 'h-website',
            label: 'Visit Official Website (sbraille.github.io)',
            onSelect: () => {
              window.open('https://sbraille.github.io/', '_blank', 'noopener,noreferrer');
            },
          },
          { id: 'sep-h3', separator: true },
          { id: 'h-about', label: 'About & Contact SBraille v1.0', onSelect: () => props.onOpenGuideChapter('support') },
        ],
      },
    ],
    [props, inWorkspace]
  );

  // Close menu on outside click
  useEffect(() => {
    if (openMenuIdx === null) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenuIdx(null);
        setFocusedItemIdx(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [openMenuIdx]);

  // Allow direct Windows mnemonics (Alt+F, Alt+E, Alt+V, Alt+B, Alt+I, Alt+T, Alt+H) to open any menu immediately
  useEffect(() => {
    const onExternalOpenMenu = (e: Event) => {
      const detail = (e as CustomEvent<{ mnemonic?: string }>).detail;
      const ch = detail?.mnemonic?.toLowerCase();
      if (!ch) return;
      const idx = menus.findIndex((m) => m.mnemonic === ch);
      if (idx >= 0) {
        setFocusedTopIdx(idx);
        setOpenMenuIdx(idx);
        itemBtnRefs.current = [];
        const navigable: number[] = [];
        menus[idx].items.forEach((it, i) => {
          if (!it.separator) navigable.push(i);
        });
        setFocusedItemIdx(navigable.length > 0 ? navigable[0] : -1);
      }
    };
    window.addEventListener('sbraille:open-menu', onExternalOpenMenu as EventListener);
    return () => window.removeEventListener('sbraille:open-menu', onExternalOpenMenu as EventListener);
  }, [menus]);

  // Move focus onto active dropdown item cleanly (rAF ensures JAWS/NVDA sees the newly mounted role="menu")
  useEffect(() => {
    if (openMenuIdx === null || focusedItemIdx < 0) return;
    const raf = window.requestAnimationFrame(() => {
      const btn = itemBtnRefs.current[focusedItemIdx];
      if (btn) {
        btn.focus();
        if (typeof btn.scrollIntoView === 'function') {
          btn.scrollIntoView({ block: 'nearest' });
        }
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [openMenuIdx, focusedItemIdx]);

  // All non-separator items are focusable so JAWS/NVDA announces unavailable items instead of skipping them
  const getNavigableIndices = (menuIdx: number): number[] => {
    const group = menus[menuIdx];
    if (!group) return [];
    const list: number[] = [];
    group.items.forEach((item, idx) => {
      if (!item.separator) list.push(idx);
    });
    return list;
  };

  const openMenu = (menuIdx: number, focusFirst: boolean) => {
    setFocusedTopIdx(menuIdx);
    setOpenMenuIdx(menuIdx);
    itemBtnRefs.current = [];
    if (focusFirst) {
      const navigable = getNavigableIndices(menuIdx);
      setFocusedItemIdx(navigable.length > 0 ? navigable[0] : -1);
    } else {
      setFocusedItemIdx(-1);
    }
  };

  const closeMenu = (restoreFocus: boolean) => {
    const prevTop = openMenuIdx ?? focusedTopIdx;
    setOpenMenuIdx(null);
    setFocusedItemIdx(-1);
    if (restoreFocus) {
      window.setTimeout(() => {
        topBtnRefs.current[prevTop]?.focus();
      }, 0);
    }
  };

  const handleTopKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % menus.length;
      setFocusedTopIdx(next);
      if (openMenuIdx !== null) {
        openMenu(next, false);
      }
      topBtnRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + menus.length) % menus.length;
      setFocusedTopIdx(prev);
      if (openMenuIdx !== null) {
        openMenu(prev, false);
      }
      topBtnRefs.current[prev]?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openMenu(idx, true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const navigable = getNavigableIndices(idx);
      setFocusedTopIdx(idx);
      setOpenMenuIdx(idx);
      itemBtnRefs.current = [];
      setFocusedItemIdx(navigable.length > 0 ? navigable[navigable.length - 1] : -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedTopIdx(0);
      topBtnRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = menus.length - 1;
      setFocusedTopIdx(last);
      topBtnRefs.current[last]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (openMenuIdx !== null) {
        closeMenu(true);
      } else {
        props.onRestorePreviousFocus?.();
      }
    } else if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && /^[a-z]$/i.test(e.key)) {
      const ch = e.key.toLowerCase();
      const targetMenuIdx = menus.findIndex((m) => m.mnemonic === ch);
      if (targetMenuIdx >= 0) {
        e.preventDefault();
        e.stopPropagation();
        openMenu(targetMenuIdx, true);
      }
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent, menuIdx: number) => {
    const navigable = getNavigableIndices(menuIdx);
    const pos = navigable.indexOf(focusedItemIdx);

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    }
    if (e.key === 'Tab') {
      setOpenMenuIdx(null);
      setFocusedItemIdx(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      const next = (menuIdx + 1) % menus.length;
      openMenu(next, true);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      const prev = (menuIdx - 1 + menus.length) % menus.length;
      openMenu(prev, true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (navigable.length === 0) return;
      const nextIdx = pos === -1 ? navigable[0] : navigable[(pos + 1) % navigable.length];
      setFocusedItemIdx(nextIdx);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (navigable.length === 0) return;
      const prevIdx =
        pos === -1
          ? navigable[navigable.length - 1]
          : navigable[(pos - 1 + navigable.length) % navigable.length];
      setFocusedItemIdx(prevIdx);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      if (navigable.length > 0) setFocusedItemIdx(navigable[0]);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      if (navigable.length > 0) setFocusedItemIdx(navigable[navigable.length - 1]);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const currentItem = menus[menuIdx].items[focusedItemIdx];
      if (currentItem?.disabled) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && /^[a-z0-9]$/i.test(e.key)) {
      const ch = e.key.toLowerCase();
      const items = menus[menuIdx].items;
      const start = pos >= 0 ? (pos + 1) % navigable.length : 0;
      for (let i = 0; i < navigable.length; i++) {
        const candIdx = navigable[(start + i) % navigable.length];
        const label = (items[candIdx].label || '').trim().toLowerCase();
        if (label.startsWith(ch)) {
          e.preventDefault();
          e.stopPropagation();
          setFocusedItemIdx(candIdx);
          return;
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      id="sbraille-desktop-menubar"
      className="hidden md:flex items-center justify-between gap-2 bg-slate-950 border-b border-slate-700/80 px-2.5 h-8 shrink-0 z-40 select-none"
      aria-label="Application Menu Bar"
    >
      <div
        role="menubar"
        aria-label="SBraille desktop commands"
        className="flex items-center gap-0.5"
      >
        {menus.map((menu, menuIdx) => {
          const isOpen = openMenuIdx === menuIdx;
          const totalMenuItems = menu.items.filter((it) => !it.separator).length;
          let runningPos = 0;
          return (
            <div key={menu.id} role="none" className="relative">
              <button
                ref={(el) => {
                  topBtnRefs.current[menuIdx] = el;
                }}
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-controls={`desktop-menu-panel-${menu.id}`}
                aria-keyshortcuts={`Alt+${menu.mnemonic.toUpperCase()}`}
                aria-posinset={menuIdx + 1}
                aria-setsize={menus.length}
                tabIndex={focusedTopIdx === menuIdx ? 0 : -1}
                onFocus={() => setFocusedTopIdx(menuIdx)}
                onClick={(e) => {
                  if (isOpen) {
                    closeMenu(false);
                  } else {
                    // Keyboard / JAWS Virtual Cursor Enter fires click with detail === 0 — always move focus into the submenu
                    openMenu(menuIdx, e.detail === 0);
                  }
                }}
                onMouseEnter={() => {
                  if (openMenuIdx !== null && openMenuIdx !== menuIdx) {
                    openMenu(menuIdx, false);
                  }
                }}
                onKeyDown={(e) => handleTopKeyDown(e, menuIdx)}
                className={`px-2.5 h-7 rounded text-[13px] font-medium flex items-center gap-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isOpen
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-100 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>
                  <span className="underline underline-offset-2">{menu.label.charAt(0)}</span>
                  {menu.label.slice(1)}
                </span>
                <ChevronDown className="w-3 h-3 opacity-60" aria-hidden="true" />
              </button>

              {isOpen && (
                <div
                  id={`desktop-menu-panel-${menu.id}`}
                  role="menu"
                  aria-label={`${menu.label} menu`}
                  aria-orientation="vertical"
                  onKeyDown={(e) => handleMenuKeyDown(e, menuIdx)}
                  className="absolute left-0 top-full mt-0.5 min-w-[300px] max-w-[400px] max-h-[calc(100vh-110px)] overflow-y-auto rounded-md bg-slate-900 border border-slate-500 shadow-2xl py-1 z-50"
                >
                  {menu.items.map((item, itemIdx) => {
                    if (item.separator) {
                      return (
                        <div
                          key={item.id}
                          role="separator"
                          aria-orientation="horizontal"
                          className="my-1 border-t border-slate-700/80"
                        />
                      );
                    }
                    runningPos += 1;
                    const posInSet = runningPos;
                    const itemRole = item.role || 'menuitem';
                    const isChecked =
                      itemRole === 'menuitemcheckbox' || itemRole === 'menuitemradio'
                        ? Boolean(item.checked)
                        : undefined;
                    const isFocused = focusedItemIdx === itemIdx;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemBtnRefs.current[itemIdx] = el;
                        }}
                        type="button"
                        role={itemRole}
                        aria-checked={isChecked}
                        aria-disabled={item.disabled ? true : undefined}
                        aria-posinset={posInSet}
                        aria-setsize={totalMenuItems}
                        tabIndex={isFocused ? 0 : -1}
                        onFocus={() => setFocusedItemIdx(itemIdx)}
                        onMouseEnter={() => {
                          setFocusedItemIdx(itemIdx);
                        }}
                        onClick={(e) => {
                          if (item.disabled || !item.onSelect) {
                            e.preventDefault();
                            e.stopPropagation();
                            return;
                          }
                          setOpenMenuIdx(null);
                          setFocusedItemIdx(-1);
                          item.onSelect();
                        }}
                        className={`w-full px-3 py-1.5 text-left text-[13px] flex items-center justify-between gap-4 transition focus-visible:outline-none focus:ring-2 focus:ring-inset focus:ring-amber-300 ${
                          item.disabled
                            ? 'text-slate-400/70 hover:bg-slate-800/70 focus:bg-slate-800/90 cursor-not-allowed'
                            : item.danger
                            ? 'text-rose-300 hover:bg-rose-950/70 focus:bg-rose-950/80 cursor-pointer'
                            : 'text-slate-100 hover:bg-amber-400 hover:text-slate-950 focus:bg-amber-400 focus:text-slate-950 cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-4 h-4 flex items-center justify-center shrink-0" aria-hidden="true">
                            {isChecked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          </span>
                          <span className="truncate font-medium">{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span className="text-[11px] font-mono opacity-80 shrink-0">
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Subtle right-aligned desktop keyboard hint */}
      <div className="hidden lg:flex items-center gap-2.5 text-[11px] text-slate-400 tabular-nums">
        <span>Alt+F/E/V/B/I/T/H: Menus</span>
        <span>·</span>
        <span>F8: Editor Options</span>
        <span>·</span>
        <span>Ctrl+K: Commands</span>
        <span>·</span>
        <span>F6: Switch Area</span>
        <span>·</span>
        <span>F1: Shortcuts</span>
      </div>
    </div>
  );
};
