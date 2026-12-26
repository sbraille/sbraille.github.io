import React, { useEffect, useMemo, useRef } from 'react';
import {
  FilePlus2,
  FolderOpen,
  History,
  Layers,
  Settings,
  BookOpen,
  ChevronRight,
  WifiOff,
  CheckCircle2,
  Sparkles,
  FileEdit,
  Printer,
  Cloud,
  FolderCheck,
  Award,
} from 'lucide-react';
import { LiblouisTableId } from '../types/braille';
import { getAllAvailableTables, getTableMetaById } from '../utils/liblouisTables';
import { getBrailleDisplayModel } from '../utils/brailleDisplayCatalog';
import { getEmbosserModel } from '../utils/embosserEngine';
import { SpeechMode } from '../utils/screenReaderAssistant';
import { TextScaleId, VisionThemeId } from '../utils/visionTheme';

export interface SavedDraftSummary {
  title: string;
  timestamp: number;
  tableId: LiblouisTableId;
  cellCount: number;
  wordCount: number;
  editorMode: 'print' | 'braille';
}

interface HomeWindowProps {
  savedDraft: SavedDraftSummary | null;
  hasActiveSessionDoc: boolean;
  activeDocTitle: string;
  currentTableId: LiblouisTableId;
  brailleDisplayModelId: string;
  brailleDisplayCells: number;
  embosserModelId?: string;
  speechMode: SpeechMode;
  visionTheme?: VisionThemeId;
  onChangeVisionTheme?: (theme: VisionThemeId) => void;
  textScale?: TextScaleId;
  onChangeTextScale?: (scale: TextScaleId) => void;
  boldOutlines?: boolean;
  onToggleBoldOutlines?: () => void;
  isOnline: boolean;
  totalTablesCount?: number;
  onNewBlankDocument: () => void;
  onResumeActiveDocument: () => void;
  onOpenSavedDraft: () => void;
  onOpenBrfFile: () => void;
  onOpenEmboss?: () => void;
  onOpenTables: () => void;
  onOpenSettings: () => void;
  onOpenWizard?: () => void;
  onOpenGuide: () => void;
  onOpenPlansAndPricing?: () => void;
  onOpenCloudLibrary?: () => void;
  onOpenLocalLibrary?: () => void;
  localLibraryHint?: string;
  cloudDocsCount?: number;
  isCloudSignedIn?: boolean;
}

interface StartMenuItem {
  id: string;
  label: string;
  description: string;
  shortcut?: string;
  icon: React.ReactNode;
  primary?: boolean;
  dataFileOpenTrigger?: boolean;
  onSelect: () => void;
}

export const HomeWindow: React.FC<HomeWindowProps> = ({
  savedDraft,
  hasActiveSessionDoc,
  activeDocTitle,
  currentTableId,
  brailleDisplayModelId,
  brailleDisplayCells,
  embosserModelId,
  speechMode,
  isOnline,
  totalTablesCount,
  onNewBlankDocument,
  onResumeActiveDocument,
  onOpenSavedDraft,
  onOpenBrfFile,
  onOpenEmboss,
  onOpenTables,
  onOpenSettings,
  onOpenWizard,
  onOpenGuide,
  onOpenPlansAndPricing,
  onOpenCloudLibrary,
  onOpenLocalLibrary,
  localLibraryHint,
  cloudDocsCount = 0,
  isCloudSignedIn = false,
}) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const currentTable = getTableMetaById(currentTableId);
  const displayModel = getBrailleDisplayModel(brailleDisplayModelId);
  const embosserModel = getEmbosserModel(embosserModelId);
  const tableCount = totalTablesCount ?? getAllAvailableTables().length;

  useEffect(() => {
    const t = setTimeout(() => headingRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, []);

  const speechStatusText =
    speechMode === 'silent'
      ? 'App speech off'
      : speechMode === 'screen-reader'
      ? 'Screen reader cues on'
      : 'Built-in voice on';

  const menuItems: StartMenuItem[] = useMemo(() => {
    const items: StartMenuItem[] = [];

    if (hasActiveSessionDoc) {
      items.push({
        id: 'continue',
        label: `Continue Open Document: ${activeDocTitle}`,
        description: 'Return to your active Braille document in the editor.',
        icon: <FileEdit className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />,
        primary: true,
        onSelect: onResumeActiveDocument,
      });
    }

    if (savedDraft) {
      items.push({
        id: 'saved-draft',
        label: `Open Last Saved Draft: ${savedDraft.title}`,
        description: `Saved ${new Date(savedDraft.timestamp).toLocaleDateString()} · ${savedDraft.cellCount} cells.`,
        icon: <History className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />,
        onSelect: onOpenSavedDraft,
      });
    }

    items.push({
      id: 'new',
      label: 'New Blank Document',
      description: 'Write with 6-key Perkins entry or live print-to-Braille translation.',
      shortcut: 'Alt + N',
      icon: <FilePlus2 className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />,
      primary: !hasActiveSessionDoc,
      onSelect: onNewBlankDocument,
    });

    items.push({
      id: 'open',
      label: 'Open File from Device',
      description: 'Open BRF, BRL, PEF, Word, PDF, RTF, ODT, HTML, Markdown, or TXT.',
      shortcut: 'Alt + O',
      icon: <FolderOpen className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />,
      dataFileOpenTrigger: true,
      onSelect: onOpenBrfFile,
    });

    if (onOpenCloudLibrary) {
      items.push({
        id: 'cloud',
        label: isCloudSignedIn
          ? `Cloud Library & Google Drive (${cloudDocsCount})`
          : 'Cloud Library & Google Drive',
        description: isCloudSignedIn
          ? 'Sync saved books and access your SBraille folder in Google Drive.'
          : 'Sign in to save books online and create your SBraille folder in Google Drive.',
        shortcut: 'Alt + Shift + C',
        icon: <Cloud className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />,
        onSelect: onOpenCloudLibrary,
      });
    }

    if (onOpenLocalLibrary) {
      items.push({
        id: 'local-library',
        label: 'SBraille Library Folder',
        description:
          localLibraryHint ||
          'Open or choose the dedicated SBraille Library folder for exports and working drafts.',
        icon: <FolderCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />,
        onSelect: onOpenLocalLibrary,
      });
    }

    if (onOpenEmboss) {
      items.push({
        id: 'emboss',
        label: 'Emboss Document',
        description: `Send Braille directly to your embosser (${embosserModel.name}).`,
        shortcut: 'Alt + X',
        icon: <Printer className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />,
        onSelect: onOpenEmboss,
      });
    }

    items.push({
      id: 'tables',
      label: `Languages & Braille Tables (${tableCount})`,
      description: `Active: ${currentTable.name}. Choose from 330+ languages or customize rules.`,
      shortcut: 'Alt + T',
      icon: <Layers className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />,
      onSelect: onOpenTables,
    });

    items.push({
      id: 'settings',
      label: 'Hardware, Paper & Page Settings',
      description: `Display: ${displayModel.name} (${brailleDisplayCells} cells). Margins, embosser & audio.`,
      shortcut: 'Alt + P',
      icon: <Settings className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />,
      onSelect: onOpenSettings,
    });

    if (onOpenWizard) {
      items.push({
        id: 'wizard',
        label: 'Startup Setup Wizard',
        description: 'Step-by-step setup for language table, Braille display, embosser, and speech.',
        shortcut: 'Alt + U',
        icon: <Sparkles className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />,
        onSelect: onOpenWizard,
      });
    }

    items.push({
      id: 'guide',
      label: 'User Guide & Braille Charts',
      description: 'Read shortcuts, Urdu & English rules, and interactive dot charts.',
      shortcut: 'Alt + G',
      icon: <BookOpen className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />,
      onSelect: onOpenGuide,
    });

    if (onOpenPlansAndPricing) {
      items.push({
        id: 'plans',
        label: 'Pro Plans & Pricing',
        description: 'Compare Free Personal Edition, Annual Pro Plans, and book conversion rates.',
        icon: <Award className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />,
        onSelect: onOpenPlansAndPricing,
      });
    }

    return items;
  }, [
    hasActiveSessionDoc,
    activeDocTitle,
    savedDraft,
    onResumeActiveDocument,
    onOpenSavedDraft,
    onNewBlankDocument,
    onOpenBrfFile,
    onOpenCloudLibrary,
    isCloudSignedIn,
    cloudDocsCount,
    onOpenLocalLibrary,
    localLibraryHint,
    onOpenEmboss,
    embosserModel.name,
    onOpenTables,
    tableCount,
    currentTable.name,
    onOpenSettings,
    displayModel.name,
    brailleDisplayCells,
    onOpenWizard,
    onOpenGuide,
    onOpenPlansAndPricing,
  ]);

  const handleMenuKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % menuItems.length;
      itemRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + menuItems.length) % menuItems.length;
      itemRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      itemRefs.current[menuItems.length - 1]?.focus();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Clean, focused header */}
        <header className="space-y-2">
          <h1
            id="home-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white focus:outline-none"
          >
            SBraille Start Menu
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Use Tab or Up and Down arrow keys to choose an option, then press Enter.
          </p>
          <p className="text-xs text-slate-400 tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>
              Table: <strong className="text-amber-300 font-semibold">{currentTable.name}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Display: <strong className="text-slate-200 font-semibold">{brailleDisplayCells} cells</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>{speechStatusText}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 ${isOnline ? 'text-emerald-300' : 'text-amber-300'}`}>
              {isOnline ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{isOnline ? 'Online & offline ready' : 'Offline mode'}</span>
            </span>
          </p>
        </header>

        {/* ONE unified, accessible Start Menu */}
        <nav
          aria-label="SBraille Main Menu"
          className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-lg"
        >
          <ul className="divide-y divide-slate-800" role="list">
            {menuItems.map((item, idx) => (
              <li key={item.id}>
                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  data-file-open-trigger={item.dataFileOpenTrigger ? 'true' : undefined}
                  onClick={item.onSelect}
                  onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                  className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 transition min-h-[64px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-amber-400 ${
                    item.primary
                      ? 'bg-amber-400/15 hover:bg-amber-400/25'
                      : 'hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {item.icon}
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-bold text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-snug">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.shortcut && (
                      <kbd className="hidden sm:inline text-xs font-mono text-slate-400">
                        {item.shortcut}
                      </kbd>
                    )}
                    <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Quiet footer with creator credit & direct contact */}
        <footer className="pt-1 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span>
            SBraille v1.0 · Created by <strong className="text-slate-200">Shahid Sohail Zafar</strong>
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href="https://wa.me/923005155202?text=Assalam-o-Alaikum%20Shahid%20Sohail%20Zafar%2C%20I%20would%20like%20help%20with%20SBraille."
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-300 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              WhatsApp: +92 300 5155202
            </a>
            <a
              href="mailto:rjssz@live.com?subject=SBraille%20Support"
              className="text-sky-300 hover:underline focus:outline-none focus:ring-2 focus:ring-sky-400 rounded"
            >
              rjssz@live.com
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};
