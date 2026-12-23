import React, { useEffect, useRef } from 'react';
import {
  FilePlus2,
  FolderOpen,
  History,
  Layers,
  Settings,
  BookOpen,
  ChevronRight,
  Tv,
  WifiOff,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  FileEdit,
  Printer,
  Globe,
  ArrowRight,
  Cloud,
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
  cloudDocsCount?: number;
  isCloudSignedIn?: boolean;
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
  cloudDocsCount = 0,
  isCloudSignedIn = false,
}) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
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
      ? 'App Speech Off (Best for Screen Readers)'
      : speechMode === 'screen-reader'
      ? 'Extra ARIA Live Cues'
      : 'Built-in App Voice On';

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* ===================================================================== */}
        {/* STUDIO HERO — Humanized Narrative, Immediate Actions & Platform Scale  */}
        {/* ===================================================================== */}
        <section
          className="bg-slate-900 border border-slate-700/90 rounded-2xl p-6 sm:p-7 space-y-5 shadow-lg"
          aria-labelledby="home-heading"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="space-y-3 min-w-0 max-w-3xl">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Universal Blind-First Braille Transcriber, 6-Key Composer &amp; Direct Embossing
              </div>
              <h1
                id="home-heading"
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white focus:outline-none leading-tight"
              >
                SBraille v1.0 — Built for Your Fingertips. Ready for Every Embosser.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Write naturally with 6-key Perkins entry or translate print documents across{' '}
                <strong className="text-white font-semibold">330+ world languages and {tableCount} Braille tables</strong>—with
                live refreshable Braille cell feedback and direct output to{' '}
                <strong className="text-white font-semibold">260 hardware embossers</strong>. Crafted with love and care by{' '}
                <strong className="text-amber-300 font-semibold">Shahid Sohail Zafar</strong>.
              </p>

              {/* Immediate Primary Action Strip */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {hasActiveSessionDoc ? (
                  <>
                    <button
                      type="button"
                      onClick={onResumeActiveDocument}
                      className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 shadow transition cursor-pointer"
                    >
                      <FileEdit className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Continue: {activeDocTitle}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onNewBlankDocument}
                      className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                      <span>New Blank Document</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onNewBlankDocument}
                    className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 shadow transition cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Start New Braille Document</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  data-file-open-trigger="true"
                  onClick={onOpenBrfFile}
                  className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Open File (.brf, .docx, .pdf, .txt)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenTables}
                  className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>330+ Languages ({tableCount} Tables)</span>
                </button>

                {onOpenCloudLibrary && (
                  <button
                    type="button"
                    onClick={onOpenCloudLibrary}
                    className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-500/50 text-sky-200 font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                  >
                    <Cloud className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>
                      {isCloudSignedIn ? `Cloud Library (${cloudDocsCount})` : 'Cloud Library'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Platform Scale Summary (Clean Tabular Metrics without Technical Jargon) */}
            <div
              aria-label="SBraille Platform Scale"
              className="shrink-0 lg:w-72 bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-300 space-y-2.5 tabular-nums"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-800/80 pb-2">
                <span className="text-slate-400">World Languages &amp; Tables</span>
                <strong className="text-amber-300 font-extrabold text-sm">180+ · {tableCount}</strong>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-800/80 pb-2">
                <span className="text-slate-400">Direct Hardware Embossers</span>
                <strong className="text-emerald-300 font-extrabold text-sm">260 Models</strong>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-slate-400">Refreshable Braille Displays</span>
                <strong className="text-sky-300 font-extrabold text-sm">128 Models</strong>
              </div>
            </div>
          </div>

          {/* Active Configuration Metadata — Quiet Inline Row (Zero Pills, Tabular Numerals) */}
          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300 tabular-nums">
            <span>
              Active Table: <strong className="text-amber-300 font-semibold">{currentTable.name}</strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <Tv className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>
                Display: <strong className="text-white font-semibold">{displayModel.name} ({brailleDisplayCells} cells)</strong>
              </span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <Printer className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                Embosser: <strong className="text-white font-semibold">{embosserModel.name}</strong>
              </span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{speechStatusText}</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className={`flex items-center gap-1.5 ${isOnline ? 'text-slate-300' : 'text-amber-300 font-semibold'}`}>
              {isOnline ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Online &amp; Offline Ready</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Offline Mode Active</span>
                </>
              )}
            </span>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* 2-COLUMN STUDIO WORKSPACE GRID                                        */}
        {/* ===================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Workspace & Documents */}
          <nav
            aria-label="Workspace and Document Actions"
            className="lg:col-span-7 bg-slate-900 border border-slate-700/90 rounded-2xl overflow-hidden shadow"
          >
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Braille Transcriber &amp; Direct Embossing
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                BRF · PEF · DOCX · PDF · TXT
              </span>
            </div>

            <div className="divide-y divide-slate-800">
              {hasActiveSessionDoc && (
                <button
                  type="button"
                  onClick={onResumeActiveDocument}
                  className="w-full px-5 py-4 bg-amber-400/15 hover:bg-amber-400/20 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <FileEdit className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-base font-extrabold text-white truncate">
                        Continue Open Document: {activeDocTitle}
                      </div>
                      <div className="text-sm text-amber-200/90 mt-0.5">
                        Return to your composer with the large Refreshable Braille Display right above your typing area
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onNewBlankDocument}
                className={`w-full px-5 py-4 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer ${
                  !hasActiveSessionDoc
                    ? 'bg-amber-400/15 hover:bg-amber-400/20'
                    : 'hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <FilePlus2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white">New Blank Braille Document</div>
                    <div className="text-sm text-slate-300 mt-0.5">
                      Compose with 6-key Perkins entry (unlimited pages export) or live language translation
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + N</kbd>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
              </button>

              {savedDraft && (
                <button
                  type="button"
                  onClick={onOpenSavedDraft}
                  className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <History className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-white truncate">
                        Open Last Saved Draft: {savedDraft.title}
                      </div>
                      <div className="text-sm text-slate-300 mt-0.5 tabular-nums">
                        Saved {new Date(savedDraft.timestamp).toLocaleString()} · {savedDraft.cellCount} cells ·{' '}
                        {savedDraft.editorMode === 'braille' ? 'Direct 6-Key Braille' : 'Print Translation'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                data-file-open-trigger="true"
                onClick={onOpenBrfFile}
                className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <FolderOpen className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white">Open Document or Braille File</div>
                    <div className="text-sm text-slate-300 mt-0.5">
                      Import .brf, .brl, .pef, Word (.docx, .doc), .pdf, .rtf, .odt, .epub, .html, .md, or .txt
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + O</kbd>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
              </button>

              {onOpenCloudLibrary && (
                <button
                  type="button"
                  onClick={onOpenCloudLibrary}
                  className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Cloud className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-white">
                        Cloud Document Library &amp; Sync
                      </div>
                      <div className="text-sm text-slate-300 mt-0.5 tabular-nums">
                        {isCloudSignedIn
                          ? `${cloudDocsCount} synced ${cloudDocsCount === 1 ? 'book' : 'books'} · Resume exact cursor, page & bookmarks across devices`
                          : 'Sign in with Google to save books online and resume where you left off on any device'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + Shift + C</kbd>
                    <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  </div>
                </button>
              )}

              {onOpenEmboss && (
                <button
                  type="button"
                  onClick={onOpenEmboss}
                  className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-4 transition min-h-[76px] cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Printer className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-white">Emboss Document Directly</div>
                      <div className="text-sm text-slate-300 mt-0.5 truncate">
                        Send clean Braille via USB, Serial, OS Queue, or LAN ({embosserModel.name})
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + X</kbd>
                    <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  </div>
                </button>
              )}
            </div>
          </nav>

          {/* RIGHT COLUMN: Languages, Hardware Setup & User Guide */}
          <nav
            aria-label="Languages, Hardware Setup and User Guide"
            className="lg:col-span-5 bg-slate-900 border border-slate-700/90 rounded-2xl overflow-hidden shadow"
          >
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Languages, Setup &amp; User Guide
              </h2>
              <span className="text-xs font-semibold text-amber-300 tabular-nums">
                330+ Languages · {tableCount} Tables
              </span>
            </div>

            <div className="divide-y divide-slate-800">
              {onOpenWizard && (
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition min-h-[72px] cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-white">Startup Setup Wizard</div>
                      <div className="text-sm text-slate-300 mt-0.5">
                        Personalize language table, Braille display, embosser &amp; voice—or use Recommended Settings
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + U</kbd>
                    <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenTables}
                className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition min-h-[72px] cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Layers className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white">
                      330+ Languages &amp; {tableCount} Braille Tables
                    </div>
                    <div className="text-sm text-slate-300 mt-0.5 truncate">
                      Active: {currentTable.language} ({currentTable.grade}) · A–Z directory &amp; custom rules
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + T</kbd>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition min-h-[72px] cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Settings className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white">Hardware, Paper &amp; Page Layout</div>
                    <div className="text-sm text-slate-300 mt-0.5">
                      260 embosser models, 128 Braille displays, paper margins &amp; running headers/footers
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + P</kbd>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenGuide}
                className="w-full px-5 py-4 hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition min-h-[72px] cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <BookOpen className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white">
                      User Guide &amp; {tableCount} Braille Charts
                    </div>
                    <div className="text-sm text-slate-300 mt-0.5">
                      Complete bilingual guide, Urdu PK Grade-2 Dot-5 rules, and interactive dot reference charts
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <kbd className="hidden sm:inline text-xs font-mono text-slate-400">Alt + G</kbd>
                  <ChevronRight className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
              </button>
            </div>
          </nav>
        </div>

        {/* ===================================================================== */}
        {/* HUMANIZED STUDIO HIGHLIGHTS & EDITION OVERVIEW                        */}
        {/* ===================================================================== */}
        <section
          aria-labelledby="home-pro-showcase-heading"
          className="bg-slate-900 border border-slate-700/90 rounded-2xl p-6 sm:p-7 space-y-6 shadow"
        >
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Thoughtfully Designed for Everyday Reading, Classroom Teaching &amp; Press Production
              </div>
              <h2 id="home-pro-showcase-heading" className="text-xl sm:text-2xl font-extrabold text-white">
                Why Blind Writers, Educators &amp; Braille Presses Trust SBraille
              </h2>
            </div>
            <div className="text-xs sm:text-sm text-slate-300">
              Created by <strong className="text-white">Shahid Sohail Zafar</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Highlight 01 */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                01 · 180+ LANGUAGES &amp; {tableCount} TABLES
              </div>
              <h3 className="text-sm font-bold text-white">
                Verified Urdu Grade 2 &amp; Global Braille
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Complete <strong className="text-white">Pakistan Urdu Grade 1 &amp; Grade 2</strong> with verified Dot-5 and Islamic contractions, Arabic, Quranic, Unified English Braille, Nemeth Math, Music, and 330+ languages.
              </p>
            </div>

            {/* Highlight 02 */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
                02 · 260 HARDWARE EMBOSSERS
              </div>
              <h3 className="text-sm font-bold text-white">
                Index FanFold-D V5 &amp; Clean Output
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Emboss directly over WebUSB, Serial RS-232, OS Print Queue, or LAN Port 9100 to{' '}
                <strong className="text-white">Index FanFold-D V5 (default)</strong>, Everest-D, Braillo, ViewPlus, Enabling Technologies, and Perkins—with no forced footer line.
              </p>
            </div>

            {/* Highlight 03 */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-mono font-bold text-sky-300 tabular-nums">
                03 · 6-KEY UNLIMITED &amp; ALL DISPLAYS
              </div>
              <h3 className="text-sm font-bold text-white">
                Generous Free Personal Edition
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Personal accounts unlock <strong className="text-white">all display modes</strong> (up to 32 cells), <strong className="text-white">unlimited pages</strong> when typing manually with 6-Key Perkins entry, and any 1 page of choice per attempt for imported files.
              </p>
            </div>

            {/* Highlight 04 */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                04 · ZERO DOUBLE-SPEECH &amp; OFFLINE
              </div>
              <h3 className="text-sm font-bold text-white">
                Effortless with Every Screen Reader
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Smart audio coordination for NVDA, JAWS, TalkBack, VoiceOver, and Narrator prevents double speech while keeping all {tableCount} tables and tools working online and offline.
              </p>
            </div>
          </div>

          {/* Edition, Paid Pro Plans (PKR) & Pay-As-You-Go Concierge Strip */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs sm:text-sm">
            <div className="space-y-1.5 max-w-3xl">
              <div className="font-bold text-white">
                Free Personal Edition · Annual Pro Plans (Pakistan PKR) · Pay-As-You-Go Book Conversion
              </div>
              <p className="text-slate-300 leading-relaxed">
                Your <strong className="text-emerald-300">Personal Account</strong> stays free forever for everyday 6-key typing and single-page imports. For heavy unlimited work in Pakistan, choose an <strong className="text-amber-300">Annual Pro Plan</strong> (Personal Pro <span className="tabular-nums font-semibold text-white">PKR 50,000/yr</span> · NGO Plan <span className="tabular-nums font-semibold text-white">PKR 100,000/yr</span> · Commercial Market <span className="tabular-nums font-semibold text-white">PKR 150,000/yr</span> — 50% off extra seats &amp; renewals). Simply WhatsApp your username and chosen plan to receive payment account details, share your receipt, and have your plan approved by the <strong className="text-white">SBraille Team</strong>. Only converting a few Nursery–Matric books? Use <strong className="text-white">Pay-As-You-Go</strong> from <span className="tabular-nums font-semibold text-emerald-300">Rs. 10/page</span> (Word) or <span className="tabular-nums font-semibold text-emerald-300">Rs. 20/page</span> (.brf / .dbt). <strong className="text-sky-300">International users:</strong> WhatsApp Shahid for a custom quote.
              </p>
            </div>

            <div className="shrink-0 flex flex-wrap items-center gap-2.5 text-xs">
              {onOpenPlansAndPricing && (
                <button
                  type="button"
                  onClick={onOpenPlansAndPricing}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-300"
                >
                  View Pro Plans &amp; Rates
                </button>
              )}
              <a
                href="https://wa.me/923005155202?text=Assalam-o-Alaikum%20Shahid%20Sohail%20Zafar%2C%20I%20would%20like%20to%20inquire%20about%20SBraille%20Pro%20Plans%2C%20Pay-As-You-Go%20Book%20Conversion%2C%20or%20an%20International%20Quote."
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold transition focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                WhatsApp Shahid: +92 300 5155202
              </a>
              <a
                href="mailto:rjssz@live.com?subject=SBraille%20v1.0%20Pro%20Plans%20%26%20Book%20Conversion%20Inquiry"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold transition focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                rjssz@live.com
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
