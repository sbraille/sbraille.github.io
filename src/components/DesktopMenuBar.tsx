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

export interface DesktopMenuGroup {
  id: string;
  label: string;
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
        items: [
          { id: 'home', label: 'Start Menu', shortcut: 'Alt+H', onSelect: () => props.onNavigateWindow('home', 'Start Menu opened') },
          { id: 'sep-f1', separator: true },
          { id: 'new', label: 'New Blank Document', shortcut: 'Alt+N', onSelect: props.onNewBlankDocument },
          { id: 'open', label: 'Open File from Device...', shortcut: 'Ctrl+O', onSelect: props.onOpenFileFromDevice },
          { id: 'cloud', label: 'Cloud Document Library...', shortcut: 'Alt+Shift+C', onSelect: props.onOpenCloudLibrary },
          { id: 'sep-f2', separator: true },
          { id: 'save', label: 'Save & Export...', shortcut: 'Ctrl+S', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('export', 'Opened Save and Export window') },
          { id: 'emboss', label: 'Direct Braille Emboss...', shortcut: 'Alt+X', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('emboss', 'Opened Direct Braille Embossing Center') },
          { id: 'reader', label: 'Reading Mode (Auto-Scroll)', shortcut: 'Alt+7', disabled: !props.hasActiveDocument, onSelect: () => props.onNavigateWindow('reader', 'Opened Reading Mode') },
          { id: 'sep-f3', separator: true },
          { id: 'close-draft', label: 'Close Document (Keep Draft)', disabled: !props.hasActiveDocument, onSelect: props.onCloseKeepDraft },
          { id: 'discard', label: 'Discard & Exit Document...', disabled: !props.hasActiveDocument, danger: true, onSelect: props.onDiscardAndExit },
          { id: 'sep-f4', separator: true },
          { id: 'exit', label: 'Exit SBraille', danger: true, onSelect: props.onRequestExit },
        ],
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [
          { id: 'undo', label: 'Undo', shortcut: 'Ctrl+Z', disabled: !inWorkspace || !props.canUndo, onSelect: props.onUndo },
          { id: 'redo', label: 'Redo', shortcut: 'Ctrl+Y', disabled: !inWorkspace || !props.canRedo, onSelect: props.onRedo },
          { id: 'sep-e1', separator: true },
          { id: 'copy', label: 'Copy Braille Output', disabled: !inWorkspace, onSelect: props.onCopy },
          { id: 'paste', label: 'Paste at Cursor', shortcut: 'Ctrl+V', disabled: !inWorkspace, onSelect: props.onPaste },
          { id: 'select-all', label: 'Select All in Editor', shortcut: 'Ctrl+A', disabled: !inWorkspace, onSelect: props.onSelectAll },
          { id: 'sep-e2', separator: true },
          { id: 'find', label: 'Find Text or Braille Dots...', shortcut: 'Ctrl+F', disabled: !inWorkspace, onSelect: () => props.onOpenFind('find') },
          { id: 'find-next', label: 'Find Next Match', shortcut: 'F3', disabled: !inWorkspace, onSelect: props.onFindNext },
          { id: 'find-prev', label: 'Find Previous Match', shortcut: 'Shift+F3', disabled: !inWorkspace, onSelect: props.onFindPrev },
          { id: 'replace', label: 'Find & Replace...', shortcut: 'Ctrl+H', disabled: !inWorkspace, onSelect: () => props.onOpenFind('replace') },
          { id: 'goto', label: 'Go to Line or Braille Page...', shortcut: 'Ctrl+G', disabled: !inWorkspace, onSelect: props.onOpenGoTo },
          { id: 'sep-e3', separator: true },
          { id: 'focus-editor', label: 'Jump to Typing Area', shortcut: 'F6', disabled: !inWorkspace, onSelect: props.onFocusEditor },
          { id: 'clear', label: 'Clear Document Text', disabled: !inWorkspace, danger: true, onSelect: props.onClearDocument },
        ],
      },
      {
        id: 'view',
        label: 'View',
        items: [
          { id: 'v-book', label: 'Book Pages Layout', shortcut: 'Alt+1', role: 'menuitemradio', checked: props.displayMode === 'book-pages', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('book-pages') },
          { id: 'v-dots', label: 'Braille Dots View', shortcut: 'Alt+2', role: 'menuitemradio', checked: props.displayMode === 'dots', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('dots') },
          { id: 'v-ascii', label: 'ASCII BRF View', shortcut: 'Alt+3', role: 'menuitemradio', checked: props.displayMode === 'ascii', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('ascii') },
          { id: 'v-dual', label: 'Dual Print & Braille', shortcut: 'Alt+4', role: 'menuitemradio', checked: props.displayMode === 'dual', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('dual') },
          { id: 'v-grid', label: '6-Dot Cell Inspector', shortcut: 'Alt+5', role: 'menuitemradio', checked: props.displayMode === 'grid', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('grid') },
          { id: 'v-stream', label: 'Continuous Stream', shortcut: 'Alt+6', role: 'menuitemradio', checked: props.displayMode === 'unformatted', disabled: !props.hasActiveDocument, onSelect: () => props.onChangeDisplayMode('unformatted') },
          { id: 'sep-v1', separator: true },
          { id: 'v-preview', label: 'Full Page Preview', role: 'menuitemcheckbox', checked: props.showPagePreview, disabled: !inWorkspace, onSelect: props.onTogglePagePreview },
          { id: 'v-expand', label: 'Expanded Editor Height', shortcut: 'Ctrl+Shift+E', role: 'menuitemcheckbox', checked: props.editorExpanded, disabled: !inWorkspace, onSelect: props.onToggleEditorExpanded },
          { id: 'v-wrap', label: 'Word Wrap in Editor', shortcut: 'Ctrl+Shift+W', role: 'menuitemcheckbox', checked: props.editorWordWrap, disabled: !inWorkspace, onSelect: props.onToggleEditorWordWrap },
          { id: 'v-large', label: 'Extra-Large Braille Display', role: 'menuitemcheckbox', checked: props.largeBrailleBar, disabled: !props.hasActiveDocument, onSelect: props.onToggleLargeBrailleBar },
          ...(props.onToggleFullscreen
            ? [{ id: 'v-fullscreen', label: 'Toggle Full Screen', shortcut: 'F11', onSelect: props.onToggleFullscreen }]
            : []),
          { id: 'sep-v2', separator: true },
          { id: 'v-zoom-in', label: 'Increase Editor Text Size', disabled: !inWorkspace, onSelect: () => props.onAdjustEditorFontSize(2) },
          { id: 'v-zoom-out', label: 'Decrease Editor Text Size', disabled: !inWorkspace, onSelect: () => props.onAdjustEditorFontSize(-2) },
          { id: 'v-zoom-reset', label: 'Reset Editor Text Size', disabled: !inWorkspace, onSelect: props.onResetEditorFontSize },
        ],
      },
      {
        id: 'braille',
        label: 'Braille',
        items: [
          { id: 'b-direct', label: 'Direct Braille Input', shortcut: 'Alt+B', role: 'menuitemradio', checked: props.editorMode === 'braille', disabled: !inWorkspace, onSelect: () => props.onChangeEditorMode('braille') },
          { id: 'b-translate', label: `Translate (${props.activeTableLanguage})`, shortcut: 'Alt+B', role: 'menuitemradio', checked: props.editorMode === 'print', disabled: !inWorkspace, onSelect: () => props.onChangeEditorMode('print') },
          { id: 'sep-b1', separator: true },
          { id: 'b-unicode', label: 'Format: Unicode Dots (⠁⠃⠉)', role: 'menuitemradio', checked: props.directBrailleFormat === 'unicode', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: () => props.onChangeDirectFormat('unicode') },
          { id: 'b-ascii', label: 'Format: ASCII BRF', role: 'menuitemradio', checked: props.directBrailleFormat === 'ascii', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: () => props.onChangeDirectFormat('ascii') },
          { id: 'b-autotx', label: 'Auto-Translate While Typing', role: 'menuitemcheckbox', checked: props.autoTranslate, disabled: !inWorkspace || props.editorMode !== 'print', onSelect: props.onToggleAutoTranslate },
          { id: 'sep-b2', separator: true },
          { id: 'b-tx-now', label: 'Translate Print to Braille Now', disabled: !inWorkspace || props.editorMode !== 'print', onSelect: props.onManualTranslate },
          { id: 'b-to-dots', label: 'Convert ASCII Text to Dots', disabled: !inWorkspace || props.editorMode !== 'braille', onSelect: props.onConvertDirectTextToDots },
          { id: 'b-back-tx', label: 'Back-Translate Braille to Print', disabled: !inWorkspace, onSelect: props.onBackTranslateToPrint },
          { id: 'b-speak-cell', label: 'Speak Cursor Cell Dots', shortcut: 'Alt+Shift+D', disabled: !inWorkspace, onSelect: props.onSpeakCursorCellDots },
          { id: 'b-speak-line', label: 'Speak Current Line', shortcut: 'Alt+Shift+L', disabled: !inWorkspace, onSelect: props.onSpeakCurrentLine },
          { id: 'sep-b3', separator: true },
          { id: 'b-tables', label: 'Switch Language / Braille Table...', shortcut: 'Alt+T', onSelect: () => props.onNavigateWindow('tables', 'Opened Braille Tables window') },
          { id: 'b-perkins', label: 'On-Screen 6-Dot Perkins Keypad', shortcut: 'Alt+K', role: 'menuitemcheckbox', checked: props.perkinsOpen, disabled: !inWorkspace, onSelect: props.onTogglePerkins },
          { id: 'b-fds', label: 'Hardware Keys (FDS / JKL)', shortcut: 'Alt+E', role: 'menuitemcheckbox', checked: props.externalKeyboardEnabled, onSelect: props.onToggleExternalKeyboard },
          { id: 'sep-b4', separator: true },
          { id: 'b-sample-en', label: 'Load English UEB Sample', disabled: !inWorkspace, onSelect: () => props.onLoadSample('ueb') },
          { id: 'b-sample-ur', label: 'Load Urdu Braille Sample', disabled: !inWorkspace, onSelect: () => props.onLoadSample('urdu') },
        ],
      },
      {
        id: 'insert',
        label: 'Insert',
        items: [
          { id: 'i-bmark-add', label: 'Drop Quick Bookmark Here', shortcut: 'Ctrl+Shift+B', disabled: !inWorkspace, onSelect: props.onQuickDropBookmark },
          { id: 'i-bmark-open', label: `Bookmarks & Resume${props.bookmarksCount > 0 ? ` (${props.bookmarksCount})` : ''}...`, shortcut: 'Alt+Shift+B', disabled: !inWorkspace, onSelect: props.onOpenBookmarks },
          { id: 'sep-i1', separator: true },
          { id: 'i-image', label: 'Tactile Image (JPG / PNG to Braille)...', disabled: !inWorkspace, onSelect: props.onOpenTactileImage },
          { id: 'i-hdr', label: 'Running Header & Footer...', shortcut: 'Alt+F', onSelect: props.onOpenHeaderFooterSettings },
        ],
      },
      {
        id: 'tools',
        label: 'Tools',
        items: [
          { id: 't-palette', label: 'Quick Command Palette...', shortcut: 'Ctrl+K', onSelect: props.onOpenCommandPalette },
          { id: 't-options', label: 'Document Options Panel...', disabled: !inWorkspace, onSelect: props.onOpenDocumentOptions },
          { id: 't-read', label: props.isReadingAloud ? 'Stop Reading Aloud' : 'Read Document Aloud', shortcut: 'Alt+R', disabled: !props.hasActiveDocument, onSelect: props.onToggleReadAloud },
          { id: 't-speech', label: 'Cycle Speech Output Mode', shortcut: 'Alt+V', onSelect: props.onCycleSpeechMode },
          { id: 'sep-t1', separator: true },
          { id: 't-display', label: 'Braille Display Hardware Settings...', onSelect: props.onOpenDisplaySettings },
          { id: 't-sound', label: 'Typing Sounds & Margin Bell...', onSelect: props.onOpenSoundSettings },
          { id: 't-settings', label: 'Page Layout & Settings...', shortcut: 'Alt+P', onSelect: () => props.onNavigateWindow('settings', 'Opened Settings window') },
          { id: 't-wizard', label: 'Startup Setup Wizard...', shortcut: 'Alt+U', onSelect: props.onOpenWizard },
        ],
      },
      {
        id: 'help',
        label: 'Help',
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
            ? [{ id: 'h-updates', label: 'Check for Updates & Downloads...', shortcut: 'Alt+I', onSelect: props.onOpenDownloadsUpdates }]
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

  // Move focus onto active dropdown item when keyboard opens/navigates menu
  useEffect(() => {
    if (openMenuIdx !== null && focusedItemIdx >= 0) {
      const btn = itemBtnRefs.current[focusedItemIdx];
      btn?.focus();
    }
  }, [openMenuIdx, focusedItemIdx]);

  const getEnabledIndices = (menuIdx: number): number[] => {
    const group = menus[menuIdx];
    if (!group) return [];
    const list: number[] = [];
    group.items.forEach((item, idx) => {
      if (!item.separator && !item.disabled) list.push(idx);
    });
    return list;
  };

  const openMenu = (menuIdx: number, focusFirst: boolean) => {
    setFocusedTopIdx(menuIdx);
    setOpenMenuIdx(menuIdx);
    itemBtnRefs.current = [];
    if (focusFirst) {
      const enabled = getEnabledIndices(menuIdx);
      setFocusedItemIdx(enabled.length > 0 ? enabled[0] : -1);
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
      const enabled = getEnabledIndices(idx);
      setFocusedTopIdx(idx);
      setOpenMenuIdx(idx);
      itemBtnRefs.current = [];
      setFocusedItemIdx(enabled.length > 0 ? enabled[enabled.length - 1] : -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedTopIdx(0);
      topBtnRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = menus.length - 1;
      setFocusedTopIdx(last);
      topBtnRefs.current[last]?.focus();
    } else if (e.key === 'Escape' && openMenuIdx !== null) {
      e.preventDefault();
      closeMenu(true);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent, menuIdx: number) => {
    const enabled = getEnabledIndices(menuIdx);
    const pos = enabled.indexOf(focusedItemIdx);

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
      const next = (menuIdx + 1) % menus.length;
      openMenu(next, true);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (menuIdx - 1 + menus.length) % menus.length;
      openMenu(prev, true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (enabled.length === 0) return;
      const nextIdx = pos === -1 ? enabled[0] : enabled[(pos + 1) % enabled.length];
      setFocusedItemIdx(nextIdx);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (enabled.length === 0) return;
      const prevIdx = pos === -1 ? enabled[enabled.length - 1] : enabled[(pos - 1 + enabled.length) % enabled.length];
      setFocusedItemIdx(prevIdx);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      if (enabled.length > 0) setFocusedItemIdx(enabled[0]);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      if (enabled.length > 0) setFocusedItemIdx(enabled[enabled.length - 1]);
      return;
    }
    if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key)) {
      const ch = e.key.toLowerCase();
      const items = menus[menuIdx].items;
      const start = pos >= 0 ? (pos + 1) % enabled.length : 0;
      for (let i = 0; i < enabled.length; i++) {
        const candIdx = enabled[(start + i) % enabled.length];
        const label = (items[candIdx].label || '').trim().toLowerCase();
        if (label.startsWith(ch)) {
          e.preventDefault();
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
      className="hidden md:flex items-center justify-between gap-2 bg-slate-950/95 border-b border-slate-700/90 px-3 sm:px-5 h-9 shrink-0 z-30 select-none"
      aria-label="Application Menu Bar"
    >
      <div
        role="menubar"
        aria-label="SBraille desktop commands"
        className="flex items-center gap-0.5"
      >
        {menus.map((menu, menuIdx) => {
          const isOpen = openMenuIdx === menuIdx;
          return (
            <div key={menu.id} className="relative">
              <button
                ref={(el) => {
                  topBtnRefs.current[menuIdx] = el;
                }}
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-controls={`desktop-menu-panel-${menu.id}`}
                tabIndex={focusedTopIdx === menuIdx ? 0 : -1}
                onClick={() => {
                  if (isOpen) {
                    closeMenu(false);
                  } else {
                    openMenu(menuIdx, false);
                  }
                }}
                onMouseEnter={() => {
                  if (openMenuIdx !== null && openMenuIdx !== menuIdx) {
                    openMenu(menuIdx, false);
                  }
                }}
                onKeyDown={(e) => handleTopKeyDown(e, menuIdx)}
                className={`px-3 h-7 rounded-md text-[13px] font-semibold flex items-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isOpen
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{menu.label}</span>
                <ChevronDown className="w-3 h-3 opacity-70" aria-hidden="true" />
              </button>

              {isOpen && (
                <div
                  id={`desktop-menu-panel-${menu.id}`}
                  role="menu"
                  aria-label={`${menu.label} menu`}
                  onKeyDown={(e) => handleMenuKeyDown(e, menuIdx)}
                  className="absolute left-0 top-full mt-1 min-w-[270px] max-w-[330px] rounded-xl bg-slate-900 border-2 border-slate-600 shadow-2xl py-1.5 z-50"
                >
                  {menu.items.map((item, itemIdx) => {
                    if (item.separator) {
                      return (
                        <div
                          key={item.id}
                          role="separator"
                          className="my-1 border-t border-slate-700/80"
                        />
                      );
                    }
                    const itemRole = item.role || 'menuitem';
                    const isChecked =
                      itemRole === 'menuitemcheckbox' || itemRole === 'menuitemradio'
                        ? Boolean(item.checked)
                        : undefined;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemBtnRefs.current[itemIdx] = el;
                        }}
                        type="button"
                        role={itemRole}
                        aria-checked={isChecked}
                        disabled={item.disabled}
                        tabIndex={-1}
                        onMouseEnter={() => {
                          if (!item.disabled) setFocusedItemIdx(itemIdx);
                        }}
                        onClick={() => {
                          if (item.disabled || !item.onSelect) return;
                          setOpenMenuIdx(null);
                          setFocusedItemIdx(-1);
                          item.onSelect();
                        }}
                        className={`w-full px-3 py-1.5 text-left text-[13px] flex items-center justify-between gap-4 transition focus-visible:outline-none ${
                          item.disabled
                            ? 'text-slate-500 cursor-not-allowed'
                            : item.danger
                            ? 'text-rose-300 hover:bg-rose-950/70 focus:bg-rose-950/80 cursor-pointer'
                            : 'text-slate-100 hover:bg-amber-400 hover:text-slate-950 focus:bg-amber-400 focus:text-slate-950 cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-4 h-4 flex items-center justify-center shrink-0">
                            {isChecked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          </span>
                          <span className="truncate font-medium">{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span className="text-[11px] font-mono opacity-75 shrink-0">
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
      <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-400 tabular-nums">
        <span>F10: Menus</span>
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
