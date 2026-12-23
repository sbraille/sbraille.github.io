import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  Eye,
  Type,
  Columns,
  Gauge,
  ArrowLeft,
  SlidersHorizontal
} from 'lucide-react';
import {
  BrailleDisplayConfig,
  BrailleDisplaySource,
  FormattedBook,
  LiblouisTableId,
  PageLayoutSettings
} from '../types/braille';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import { FooterCopyrightUpdates } from './AppFooter';
import {
  buildBrailleDisplayLines,
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  getBrailleDisplayModel,
  getBrailleStripLayout
} from '../utils/brailleDisplayCatalog';
import { RefreshableBrailleHardwareStrip } from './RefreshableBrailleHardwareStrip';

interface ReadingModeModalProps {
  isOpen: boolean;
  asWindow?: boolean;
  book: FormattedBook;
  rawAscii?: string;
  rawUnicode?: string;
  printText?: string;
  tableId?: LiblouisTableId;
  currentPage: number;
  onPageChange: (newPage: number) => void;
  settings: PageLayoutSettings;
  onUpdateBrailleDisplayConfig?: (updated: BrailleDisplayConfig) => void;
  extraLargeBrailleBar?: boolean;
  onToggleExtraLargeBrailleBar?: () => void;
  onClose: () => void;
}

type ReaderContentFormat = 'braille' | 'text' | 'dual' | 'ascii';

const MIN_SPEED_SEC = 0.5;
const MAX_SPEED_SEC = 20.0;
const DEFAULT_SPEED_SEC = 3.5;

const SPEED_PRESETS = [
  { label: 'Very Fast', sec: 1.0 },
  { label: 'Fast', sec: 2.0 },
  { label: 'Normal', sec: 3.5 },
  { label: 'Relaxed', sec: 5.0 },
  { label: 'Slow', sec: 8.0 },
  { label: 'Study', sec: 12.0 }
];

function clampSpeedSec(val: number): number {
  if (Number.isNaN(val)) return DEFAULT_SPEED_SEC;
  return Math.min(MAX_SPEED_SEC, Math.max(MIN_SPEED_SEC, parseFloat(val.toFixed(1))));
}

function getPaceLabel(sec: number): string {
  if (sec <= 1.2) return 'Very Fast';
  if (sec <= 2.4) return 'Fast';
  if (sec <= 4.2) return 'Normal';
  if (sec <= 6.5) return 'Relaxed';
  if (sec <= 10.5) return 'Slow';
  return 'Study Pace';
}

export const ReadingModeModal: React.FC<ReadingModeModalProps> = ({
  isOpen,
  asWindow = false,
  book,
  rawAscii,
  rawUnicode,
  printText,
  tableId,
  currentPage,
  onPageChange,
  settings,
  onUpdateBrailleDisplayConfig,
  extraLargeBrailleBar = false,
  onToggleExtraLargeBrailleBar,
  onClose
}) => {
  // Reading Format
  const [contentFormat, setContentFormat] = useState<ReaderContentFormat>('braille');
  const [tactilePinMode, setTactilePinMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sbraille_tactile_pin_mode') === 'true';
    }
    return false;
  });

  // Active reading line index (0-indexed within active page in embosser-layout, or within full display lines in display-model)
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);

  // Auto-scroll state
  const [isAutoScrolling, setIsAutoScrolling] = useState<boolean>(false);
  const [scrollSpeedSec, setScrollSpeedSec] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sbraille_reading_speed_sec');
      if (saved) {
        const val = parseFloat(saved);
        if (!Number.isNaN(val) && val >= MIN_SPEED_SEC && val <= MAX_SPEED_SEC) {
          return parseFloat(val.toFixed(1));
        }
      }
    }
    return DEFAULT_SPEED_SEC;
  });
  const [speedPanelExpanded, setSpeedPanelExpanded] = useState<boolean>(true);
  const [lineProgressPct, setLineProgressPct] = useState<number>(0);

  // Speech narration while auto-scrolling (Off by default so screen readers never speak double)
  const [speakLineOnScroll, setSpeakLineOnScroll] = useState<boolean>(false);

  // Dot font size
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');

  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const effectiveDisplayConfig: BrailleDisplayConfig = useMemo(
    () => ({
      ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
      ...(settings.brailleDisplay || {})
    }),
    [settings.brailleDisplay]
  );

  const displayModel = useMemo(
    () => getBrailleDisplayModel(effectiveDisplayConfig.modelId),
    [effectiveDisplayConfig.modelId]
  );

  const stripLayout = useMemo(
    () => getBrailleStripLayout(displayModel, effectiveDisplayConfig),
    [displayModel, effectiveDisplayConfig]
  );

  const displaySource: BrailleDisplaySource = effectiveDisplayConfig.displaySource || 'display-model';

  // Lines formatted according to Display Model Width vs Embossing Page Layout
  const allDisplayLines = useMemo(
    () =>
      buildBrailleDisplayLines({
        source: displaySource,
        bookPages: book.pages,
        rawAscii: rawAscii ?? book.unformattedBrf,
        rawUnicode: rawUnicode ?? book.unformattedUnicode,
        printText:
          printText ??
          book.pages.flatMap(p => p.printLines).join('\n'),
        contentCells: stripLayout.contentCells,
        wordWrap: effectiveDisplayConfig.wordWrap
      }),
    [
      displaySource,
      book.pages,
      book.unformattedBrf,
      book.unformattedUnicode,
      rawAscii,
      rawUnicode,
      printText,
      stripLayout.contentCells,
      effectiveDisplayConfig.wordWrap
    ]
  );

  // Visible lines in the main reading list:
  // - In embosser-layout: current embossed page's lines (matching book pages 1-to-1)
  // - In display-model: full display-width wrapped lines
  const pageLinesForReader = useMemo(() => {
    if (displaySource === 'embosser-layout') {
      return allDisplayLines.filter(item => item.pageNumber === currentPage);
    }
    return allDisplayLines;
  }, [displaySource, allDisplayLines, currentPage]);

  const totalLinesOnView = pageLinesForReader.length;

  // Global index inside allDisplayLines for RefreshableBrailleHardwareStrip
  const globalActiveDisplayIdx = useMemo(() => {
    if (displaySource === 'display-model') {
      return Math.min(Math.max(0, activeLineIdx), Math.max(0, allDisplayLines.length - 1));
    }
    const pageStart = allDisplayLines.findIndex(item => item.pageNumber === currentPage);
    if (pageStart < 0) return 0;
    return Math.min(pageStart + activeLineIdx, allDisplayLines.length - 1);
  }, [displaySource, activeLineIdx, allDisplayLines, currentPage]);

  const linesPerMinute = Math.round(60 / scrollSpeedSec);
  const paceLabel = getPaceLabel(scrollSpeedSec);
  // Inverted slider value so dragging RIGHT = faster, LEFT = slower
  const sliderValue = parseFloat((MAX_SPEED_SEC + MIN_SPEED_SEC - scrollSpeedSec).toFixed(1));

  const updateScrollSpeed = useCallback((nextRawSec: number, announce = true) => {
    const clamped = clampSpeedSec(nextRawSec);
    setScrollSpeedSec(clamped);
    if (announce) {
      const lpm = Math.round(60 / clamped);
      screenReader.announce(
        `Auto-scroll pace set to ${clamped.toFixed(1)} seconds per line, ${lpm} lines per minute, ${getPaceLabel(clamped)}`,
        'polite'
      );
    }
  }, []);

  // Focus dialog container when opened so Space, Arrow keys, and Escape respond immediately
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => dialogRef.current?.focus(), 40);
    } else {
      setIsAutoScrolling(false);
    }
  }, [isOpen]);

  // Persist speed
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sbraille_reading_speed_sec', scrollSpeedSec.toString());
    }
  }, [scrollSpeedSec]);

  // Reset active line on page change in embosser-layout mode or when switching displaySource
  useEffect(() => {
    setActiveLineIdx(0);
  }, [currentPage, displaySource]);

  // Auto-scroll Timer Engine + Smooth Line Progress Bar
  useEffect(() => {
    if (!isOpen || !isAutoScrolling) {
      setLineProgressPct(0);
      return;
    }

    const intervalMs = Math.max(100, Math.round(scrollSpeedSec * 1000));
    let cycleStart = performance.now();
    setLineProgressPct(0);

    const progressTick = setInterval(() => {
      const elapsed = performance.now() - cycleStart;
      const pct = Math.min(100, Math.round((elapsed / intervalMs) * 100));
      setLineProgressPct(pct);
    }, 60);

    const timer = setInterval(() => {
      cycleStart = performance.now();
      setLineProgressPct(0);

      setActiveLineIdx((prevIdx) => {
        if (prevIdx < totalLinesOnView - 1) {
          const nextIdx = prevIdx + 1;
          if (speakLineOnScroll && pageLinesForReader[nextIdx]) {
            const lineItem = pageLinesForReader[nextIdx];
            const spoken = lineItem.print || lineItem.ascii;
            if (spoken && spoken.trim()) {
              screenReader.announce(spoken, 'polite', true);
            }
          }
          return nextIdx;
        } else {
          if (displaySource === 'embosser-layout' && currentPage < book.totalPages) {
            onPageChange(currentPage + 1);
            audioFeedback.playPageTurn();
            screenReader.announce(`Advanced to Page ${currentPage + 1}`, 'assertive');
            return 0;
          } else {
            setIsAutoScrolling(false);
            screenReader.announce('Reached end of document. Auto-scroll paused.', 'assertive');
            return prevIdx;
          }
        }
      });
    }, intervalMs);

    return () => {
      clearInterval(timer);
      clearInterval(progressTick);
    };
  }, [
    isOpen,
    isAutoScrolling,
    scrollSpeedSec,
    totalLinesOnView,
    currentPage,
    book.totalPages,
    speakLineOnScroll,
    pageLinesForReader,
    displaySource,
    onPageChange
  ]);

  // Scroll active line into view smoothly
  useEffect(() => {
    if (lineRefs.current[activeLineIdx]) {
      lineRefs.current[activeLineIdx]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [activeLineIdx, currentPage]);

  if (!isOpen) return null;

  const handleToggleAutoScroll = () => {
    const next = !isAutoScrolling;
    setIsAutoScrolling(next);
    audioFeedback.playEmbossStrike();
    screenReader.announce(
      next
        ? `Auto-scroll started at ${scrollSpeedSec.toFixed(1)} seconds per line, ${linesPerMinute} lines per minute. Press Space to pause.`
        : 'Auto-scroll paused.',
      'assertive'
    );
  };

  const announceReaderLine = (item?: { print: string; ascii: string; pageNumber: number; lineInPage: number }, idx?: number) => {
    if (!item) return;
    const text = item.print?.trim() || 'Blank line';
    const label =
      displaySource === 'embosser-layout'
        ? `Page ${item.pageNumber}, Line ${item.lineInPage}`
        : `Line ${(idx ?? 0) + 1} of ${totalLinesOnView}`;
    screenReader.announce(`${label}: ${text}`, 'assertive', true);
  };

  const handlePrevLine = () => {
    if (activeLineIdx > 0) {
      const nextIdx = activeLineIdx - 1;
      setActiveLineIdx(nextIdx);
      audioFeedback.playDotClick(1);
      announceReaderLine(pageLinesForReader[nextIdx], nextIdx);
    } else if (displaySource === 'embosser-layout' && currentPage > 1) {
      const targetPage = currentPage - 1;
      const targetPageLines = book.pages[targetPage - 1]?.lines.length ?? 1;
      onPageChange(targetPage);
      audioFeedback.playPageTurn();
      setTimeout(() => setActiveLineIdx(Math.max(0, targetPageLines - 1)), 0);
      screenReader.announce(`Moved to Page ${targetPage}`, 'assertive');
    } else {
      audioFeedback.playBoundaryBump();
      screenReader.announce('Already at first line', 'polite');
    }
  };

  const handleNextLine = () => {
    if (activeLineIdx < totalLinesOnView - 1) {
      const nextIdx = activeLineIdx + 1;
      setActiveLineIdx(nextIdx);
      audioFeedback.playDotClick(4);
      announceReaderLine(pageLinesForReader[nextIdx], nextIdx);
    } else if (displaySource === 'embosser-layout' && currentPage < book.totalPages) {
      onPageChange(currentPage + 1);
      audioFeedback.playPageTurn();
      setActiveLineIdx(0);
      screenReader.announce(`Moved to Page ${currentPage + 1}`, 'assertive');
    } else {
      audioFeedback.playBoundaryBump();
      screenReader.announce('Reached last line', 'polite');
    }
  };

  // Keyboard navigation inside reading mode
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const isInputControl =
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement;
    const isInteractiveTarget = isInputControl || e.target instanceof HTMLButtonElement;

    if (e.key === ' ' && !isInteractiveTarget) {
      e.preventDefault();
      handleToggleAutoScroll();
    } else if (e.key === 'ArrowUp' && !isInputControl) {
      e.preventDefault();
      handlePrevLine();
    } else if (e.key === 'ArrowDown' && !isInputControl) {
      e.preventDefault();
      handleNextLine();
    } else if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && !isInputControl) {
      e.preventDefault();
      if (currentPage > 1) {
        onPageChange(currentPage - 1);
        audioFeedback.playPageTurn();
      }
    } else if ((e.key === 'ArrowRight' || e.key === 'PageDown') && !isInputControl) {
      e.preventDefault();
      if (currentPage < book.totalPages) {
        onPageChange(currentPage + 1);
        audioFeedback.playPageTurn();
      }
    } else if ((e.key === '+' || e.key === '=') && !isInputControl) {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.5;
      updateScrollSpeed(scrollSpeedSec - step);
    } else if ((e.key === '-' || e.key === '_') && !isInputControl) {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.5;
      updateScrollSpeed(scrollSpeedSec + step);
    } else if (e.key === '0' && !isInputControl) {
      e.preventDefault();
      updateScrollSpeed(DEFAULT_SPEED_SEC);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsAutoScrolling(false);
      onClose();
    }
  };

  const handleChangeDisplaySource = (nextSource: BrailleDisplaySource) => {
    if (onUpdateBrailleDisplayConfig) {
      onUpdateBrailleDisplayConfig({
        ...effectiveDisplayConfig,
        displaySource: nextSource
      });
    }
  };

  return (
    <div
      ref={dialogRef}
      className={
        asWindow
          ? 'flex-1 flex flex-col bg-slate-950 text-slate-100 overflow-hidden focus:outline-none'
          : 'fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 overflow-hidden focus:outline-none'
      }
      role={asWindow ? 'region' : 'dialog'}
      aria-modal={asWindow ? undefined : true}
      aria-label="SBraille Focused Reading Mode with Auto-Scroll"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      {/* Top Reading Navigation Bar */}
      <header className="px-3 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-lg">
        {/* Left: Mode Title & Active Page info */}
        <div className="flex items-center gap-3">
          {asWindow && (
            <button
              type="button"
              onClick={() => {
                setIsAutoScrolling(false);
                onClose();
              }}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-2 border-slate-600 text-sm font-bold transition flex items-center gap-2 min-h-[48px]"
              aria-label="Back to Workspace (Escape)"
            >
              <ArrowLeft className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          <div
            className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-amber-300 flex items-center justify-center text-slate-950 font-mono text-2xl font-black"
            aria-hidden="true"
          >
            ⠗
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <span>Reading Mode</span>
              <span className="text-xs px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/60 font-bold">
                Page {currentPage} of {book.totalPages}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 tabular-nums">
              Line {activeLineIdx + 1} of {Math.max(1, totalLinesOnView)} · Pace:{' '}
              <strong className="text-amber-300">{scrollSpeedSec.toFixed(1)}s/line</strong> ({linesPerMinute} LPM)
            </p>
          </div>
        </div>

        {/* Center: Format Switcher (Braille Dots / Print Text / Dual View) */}
        <div
          className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800"
          role="tablist"
          aria-label="Reading content formats"
        >
          <button
            type="button"
            role="tab"
            aria-selected={contentFormat === 'braille'}
            onClick={() => setContentFormat('braille')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] flex items-center gap-1.5 ${
              contentFormat === 'braille'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Read in Unicode Braille Dots (⠁⠃⠉)"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Braille (⠁⠃)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={contentFormat === 'text'}
            onClick={() => setContentFormat('text')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] flex items-center gap-1.5 ${
              contentFormat === 'text'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Read in readable Print Text"
          >
            <Type className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Text</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={contentFormat === 'dual'}
            onClick={() => setContentFormat('dual')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] flex items-center gap-1.5 ${
              contentFormat === 'dual'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Dual View (Braille line with Print translation below)"
          >
            <Columns className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Dual View</span>
          </button>
        </div>

        {/* Right: Size & Close */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-400 mr-1">Size:</span>
            {(['normal', 'large', 'xlarge'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFontSize(s)}
                className={`px-2 py-0.5 rounded capitalize font-semibold transition min-h-[32px] ${
                  fontSize === s ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {s === 'xlarge' ? 'XL' : s}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsAutoScrolling(false);
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Exit Reading Mode (Escape)"
            title="Exit Reading Mode (Escape)"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Auto-Scroll Playback & User-Adjustable Speed Control Console */}
      <section
        className="px-3 sm:px-6 py-2.5 bg-slate-900/95 border-b border-slate-800 space-y-2.5 shrink-0"
        aria-label="Auto-scroll playback and adjustable reading speed controls"
      >
        {/* Row 1: Primary Playback, Voice Narration, Speed Drawer Toggle, Line/Page Steppers */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Play / Pause Auto-Scroll */}
            <button
              type="button"
              onClick={handleToggleAutoScroll}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm sm:text-base font-extrabold shadow-lg transition min-h-[48px] border-2 ${
                isAutoScrolling
                  ? 'bg-rose-500 hover:bg-rose-400 border-rose-300 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 border-amber-300 text-slate-950'
              }`}
              aria-label={isAutoScrolling ? 'Pause auto-scroll (Space)' : 'Start auto-scroll (Space)'}
            >
              {isAutoScrolling ? (
                <>
                  <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>Pause Auto-Scroll</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>Play Auto-Scroll</span>
                </>
              )}
            </button>

            {/* Toggle Detailed Speed Panel */}
            <button
              type="button"
              onClick={() => setSpeedPanelExpanded((prev) => !prev)}
              aria-expanded={speedPanelExpanded}
              aria-controls="reading-speed-control-panel"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition min-h-[44px] ${
                speedPanelExpanded
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Gauge className="w-4 h-4" aria-hidden="true" />
              <span>
                Pace: <strong className="font-mono">{scrollSpeedSec.toFixed(1)}s</strong>
              </span>
              <SlidersHorizontal className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
            </button>

            {/* Spoken voice feedback on line change toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !speakLineOnScroll;
                setSpeakLineOnScroll(next);
                screenReader.announce(`Line speech narration is now ${next ? 'enabled' : 'disabled'}`, 'polite');
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition min-h-[44px] ${
                speakLineOnScroll
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
              aria-pressed={speakLineOnScroll}
              title="Speak each line aloud as auto-scroll advances"
            >
              {speakLineOnScroll ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Voice Narration</span>
            </button>
          </div>

          {/* Manual Line & Page Steppers */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevLine}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Previous Line (Up Arrow)"
              title="Previous Line (Up Arrow)"
            >
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleNextLine}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Next Line (Down Arrow)"
              title="Next Line (Down Arrow)"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="w-px h-6 bg-slate-800 mx-1 hidden sm:block" />

            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                if (currentPage > 1) {
                  onPageChange(currentPage - 1);
                  audioFeedback.playPageTurn();
                }
              }}
              className="p-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 rounded-lg border border-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Previous Page (Left Arrow)"
              title="Previous Page (Left Arrow)"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="text-xs font-mono font-bold text-white px-2 tabular-nums">
              {currentPage} / {book.totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= book.totalPages}
              onClick={() => {
                if (currentPage < book.totalPages) {
                  onPageChange(currentPage + 1);
                  audioFeedback.playPageTurn();
                }
              }}
              className="p-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 rounded-lg border border-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Next Page (Right Arrow)"
              title="Next Page (Right Arrow)"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2: Full User-Adjustable Auto-Scroll Speed Panel (Slider + Fine Steppers + Exact Input + Presets) */}
        {speedPanelExpanded && (
          <div
            id="reading-speed-control-panel"
            className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5"
            role="group"
            aria-label="Auto-scroll reading pace adjustments"
          >
            {/* Slider + Slower/Faster Buttons + Exact Seconds Box */}
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              {/* Slower / Slider / Faster */}
              <div className="flex-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateScrollSpeed(scrollSpeedSec + 0.5)}
                  disabled={scrollSpeedSec >= MAX_SPEED_SEC}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-bold border border-slate-700 transition min-h-[44px] shrink-0"
                  aria-label="Slower auto-scroll pace (add 0.5 seconds per line)"
                  title="Slower (+0.5s / line)"
                >
                  − Slower
                </button>

                <div className="flex-1 flex flex-col gap-1 min-w-[140px]">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <label htmlFor="reading-pace-slider" className="font-semibold text-slate-200">
                      Reading Speed: <span className="text-amber-300">{paceLabel}</span>
                    </label>
                    <span className="font-mono text-amber-300 font-bold tabular-nums">
                      {scrollSpeedSec.toFixed(1)}s/line · {linesPerMinute} LPM
                    </span>
                  </div>
                  <input
                    id="reading-pace-slider"
                    type="range"
                    min={MIN_SPEED_SEC}
                    max={MAX_SPEED_SEC}
                    step={0.1}
                    value={sliderValue}
                    onChange={(e) => {
                      const rawSlider = parseFloat(e.target.value);
                      const nextSec = clampSpeedSec(MAX_SPEED_SEC + MIN_SPEED_SEC - rawSlider);
                      updateScrollSpeed(nextSec, false);
                    }}
                    onMouseUp={() => updateScrollSpeed(scrollSpeedSec, true)}
                    onTouchEnd={() => updateScrollSpeed(scrollSpeedSec, true)}
                    onKeyUp={(e) => {
                      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                        updateScrollSpeed(scrollSpeedSec, true);
                      }
                    }}
                    aria-label="Auto-scroll reading speed from slower on left to faster on right"
                    aria-valuetext={`${scrollSpeedSec.toFixed(1)} seconds per line, ${linesPerMinute} lines per minute, ${paceLabel}`}
                    className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Slower ({MAX_SPEED_SEC}s/line)</span>
                    <span>Faster ({MIN_SPEED_SEC}s/line)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateScrollSpeed(scrollSpeedSec - 0.5)}
                  disabled={scrollSpeedSec <= MIN_SPEED_SEC}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-bold border border-slate-700 transition min-h-[44px] shrink-0"
                  aria-label="Faster auto-scroll pace (subtract 0.5 seconds per line)"
                  title="Faster (-0.5s / line)"
                >
                  Faster +
                </button>
              </div>

              {/* Exact Seconds Input + Reset */}
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="reading-exact-seconds" className="text-xs text-slate-400 whitespace-nowrap">
                  Sec / line:
                </label>
                <input
                  id="reading-exact-seconds"
                  type="number"
                  min={MIN_SPEED_SEC}
                  max={MAX_SPEED_SEC}
                  step={0.1}
                  value={scrollSpeedSec}
                  onChange={(e) => {
                    const parsed = parseFloat(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      updateScrollSpeed(parsed, false);
                    }
                  }}
                  onBlur={() => updateScrollSpeed(scrollSpeedSec, true)}
                  aria-label="Exact seconds per line for auto-scroll, from 0.5 to 20 seconds"
                  className="w-20 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono text-xs text-center min-h-[44px] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => updateScrollSpeed(DEFAULT_SPEED_SEC, true)}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label="Reset reading pace to default 3.5 seconds per line"
                  title="Reset to default (3.5s / line)"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Quick Pace Presets — Visible on ALL Screen Sizes */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick reading speed presets">
              <span className="text-[11px] text-slate-400 mr-1">Presets:</span>
              {SPEED_PRESETS.map((preset) => {
                const isSelected = Math.abs(scrollSpeedSec - preset.sec) < 0.05;
                return (
                  <button
                    key={preset.sec}
                    type="button"
                    onClick={() => updateScrollSpeed(preset.sec, true)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    {preset.label} ({preset.sec}s)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Line Dwell Progress Bar (Active while Auto-Scrolling) */}
        {isAutoScrolling && (
          <div
            className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full bg-amber-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${lineProgressPct}%` }}
            />
          </div>
        )}
      </section>

      {/* Hardware-Accurate Refreshable Braille Display Strip (Model/Variant Cells + First Cell p / Last Cell n) */}
      <div className="px-3 sm:px-6 py-2.5 bg-slate-900/70 border-b border-slate-800 shrink-0">
        <RefreshableBrailleHardwareStrip
          config={effectiveDisplayConfig}
          lines={allDisplayLines}
          activeLineIndex={globalActiveDisplayIdx}
          totalPages={book.totalPages}
          currentPage={currentPage}
          tableId={tableId}
          highContrast={settings.appearance?.highContrastDots === true}
          tactilePinMode={tactilePinMode}
          onToggleTactilePinMode={() => {
            const next = !tactilePinMode;
            setTactilePinMode(next);
            if (typeof window !== 'undefined') {
              localStorage.setItem('sbraille_tactile_pin_mode', String(next));
            }
          }}
          onPrevLine={handlePrevLine}
          onNextLine={handleNextLine}
          onSelectLine={(globalIdx) => {
            if (displaySource === 'display-model') {
              setActiveLineIdx(globalIdx);
            } else {
              const target = allDisplayLines[globalIdx];
              if (target) {
                if (target.pageNumber !== currentPage) onPageChange(target.pageNumber);
                setActiveLineIdx(Math.max(0, target.lineInPage - 1));
              }
            }
          }}
          onChangeDisplaySource={onUpdateBrailleDisplayConfig ? handleChangeDisplaySource : undefined}
          extraLarge={extraLargeBrailleBar}
          onToggleExtraLarge={onToggleExtraLargeBrailleBar}
          enableGlobalHotkeys={true}
        />
      </div>

      {/* Main Full-Page Scrolling Reading Viewport */}
      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-950"
      >
        <div className="w-full max-w-4xl space-y-2 pb-24">
          {pageLinesForReader.length > 0 ? (
            pageLinesForReader.map((lineItem, lineIdx) => {
              const isActive = lineIdx === activeLineIdx;
              const brailleDots = lineItem.unicode || '';
              const linePrint = lineItem.print || '';
              const lineAscii = lineItem.ascii || '';

              const dotFontSize =
                fontSize === 'xlarge'
                  ? 'text-2xl sm:text-4xl leading-loose'
                  : fontSize === 'large'
                  ? 'text-xl sm:text-3xl leading-relaxed'
                  : 'text-lg sm:text-2xl leading-relaxed';

              return (
                <div
                  key={`${lineItem.pageNumber}-${lineIdx}`}
                  ref={(el) => {
                    lineRefs.current[lineIdx] = el;
                  }}
                  onClick={() => {
                    setActiveLineIdx(lineIdx);
                    if (speakLineOnScroll && linePrint) {
                      screenReader.announce(linePrint, 'polite', true);
                    }
                  }}
                  className={`p-3 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/50 shadow-xl'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                  aria-current={isActive ? 'true' : undefined}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    contentFormat === 'braille'
                      ? (brailleDots.replace(/[\u2800\s]+$/g, '') || '⠀')
                      : `Line ${lineIdx + 1}: ${linePrint || 'Blank line'}`
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      {(contentFormat === 'braille' || contentFormat === 'dual') && (
                        <div
                          className={`font-mono text-amber-300 braille-font tracking-widest whitespace-pre overflow-x-auto select-text ${dotFontSize}`}
                        >
                          {brailleDots || '⠀'}
                        </div>
                      )}

                      {(contentFormat === 'text' || contentFormat === 'dual') && (
                        <div
                          className={`text-sm sm:text-base font-sans leading-relaxed ${
                            contentFormat === 'dual' ? 'text-slate-300 mt-1 font-medium' : 'text-slate-100 font-semibold'
                          }`}
                        >
                          {linePrint || <span className="text-slate-600 italic">(Blank line)</span>}
                        </div>
                      )}

                      {contentFormat === 'ascii' && (
                        <div className="font-mono text-xs sm:text-sm text-emerald-400 whitespace-pre overflow-x-auto">
                          {lineAscii || ' '}
                        </div>
                      )}
                    </div>

                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
                        isActive ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      L{lineIdx + 1}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">Document is empty.</div>
          )}
        </div>
      </main>

      {/* Bottom Sticky Status Strip + Required Two-Line Copyright & Update Footer */}
      <footer className="px-4 py-2 bg-slate-900 border-t border-slate-800 text-xs text-slate-400 flex flex-col gap-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span>
            Auto-Scroll:{' '}
            <strong className={isAutoScrolling ? 'text-emerald-400' : 'text-amber-400'}>
              {isAutoScrolling ? 'ACTIVE' : 'PAUSED'}
            </strong>{' '}
            ({scrollSpeedSec.toFixed(1)}s/line · {linesPerMinute} LPM · {paceLabel})
          </span>
          <span className="hidden sm:inline">
            <kbd className="text-sky-300 font-mono">P</kbd>/<kbd className="text-emerald-300 font-mono">N</kbd> Prev/Next Line ·{' '}
            <kbd className="text-amber-400 font-mono">Space</kbd> Play/Pause ·{' '}
            <kbd className="text-amber-400 font-mono">+</kbd>/<kbd className="text-amber-400 font-mono">−</kbd> Speed ·{' '}
            <kbd className="text-amber-400 font-mono">↑↓←→</kbd> Navigate
          </span>
        </div>
        <div className="pt-1.5 border-t border-slate-800">
          <FooterCopyrightUpdates compact />
        </div>
      </footer>
    </div>
  );
};
