import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  FileText,
  Gauge,
  Layers,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  Tv,
  Type
} from 'lucide-react';
import {
  BrailleDisplayConfig,
  BrailleDisplayLineItem,
  BrailleDisplaySource,
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  getBrailleDisplayModel,
  getBrailleStripLayout
} from '../utils/brailleDisplayCatalog';
import { LiblouisTableId } from '../types/braille';
import { asciiToUnicode } from '../utils/brailleCore';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import { brailleHardwareBridge } from '../utils/brailleHardwareBridge';
import { TactileBrailleCell } from './TactileBrailleCell';

export interface RefreshableBrailleHardwareStripProps {
  config?: BrailleDisplayConfig;
  lines: BrailleDisplayLineItem[];
  activeLineIndex: number;
  totalPages: number;
  currentPage: number;
  /** Optional 1-indexed active cursor column within the active line (for cursor highlight) */
  activeCursorCol?: number;
  tableId?: LiblouisTableId;
  highContrast?: boolean;
  tactilePinMode: boolean;
  onToggleTactilePinMode?: () => void;
  onPrevLine: () => void;
  onNextLine: () => void;
  onSelectLine?: (lineIdx: number) => void;
  onCellClick?: (char: string, lineIdx: number, colIdx: number) => void;
  onChangeDisplaySource?: (nextSource: BrailleDisplaySource) => void;
  /** Enable immediate window keyboard P / N navigation (true in Workspace and Reading Mode, false in Settings preview) */
  enableGlobalHotkeys?: boolean;
  /** Compact mode for Settings live preview */
  compact?: boolean;
  /** Extra-large low-vision cell magnification */
  extraLarge?: boolean;
  onToggleExtraLarge?: () => void;
  /** Optional inspected cell description (only shown if user enables Print Reference) */
  inspectedSummary?: string | null;
  /** Jump directly to the first line of the document */
  onGoToTop?: () => void;
  /** Jump directly to the last line of the document */
  onGoToEnd?: () => void;
  /** Whether automatic line-by-line scrolling is active */
  autoScrollEnabled?: boolean;
  /** Toggle automatic line-by-line scrolling */
  onToggleAutoScroll?: () => void;
  /** Current delay in seconds per Braille line when auto-scrolling (e.g., 3.0) */
  autoScrollSpeedSec?: number;
  /** Adjust auto-scroll speed (seconds per line) */
  onChangeAutoScrollSpeed?: (nextSeconds: number) => void;
  /** When true (Personal Use Only), locks Embossing Display Mode and enforces 1 line at a time */
  personalUseSingleLineMode?: boolean;
  /** Maximum Braille display cells allowed (e.g., 32 for Personal Use Only) */
  maxDisplayCellsLimit?: number;
  /** Optional callback to open the Ask for Full License window */
  onRequestFullLicense?: () => void;
}

export const RefreshableBrailleHardwareStrip: React.FC<RefreshableBrailleHardwareStripProps> = ({
  config,
  lines,
  activeLineIndex,
  totalPages,
  currentPage,
  activeCursorCol,
  highContrast = false,
  tactilePinMode,
  onToggleTactilePinMode,
  onPrevLine,
  onNextLine,
  onSelectLine,
  onCellClick,
  onChangeDisplaySource,
  enableGlobalHotkeys = true,
  compact = false,
  extraLarge = false,
  onToggleExtraLarge,
  onGoToTop,
  onGoToEnd,
  autoScrollEnabled = false,
  onToggleAutoScroll,
  autoScrollSpeedSec = 3.0,
  onChangeAutoScrollSpeed,
  personalUseSingleLineMode = false,
  maxDisplayCellsLimit,
  onRequestFullLicense
}) => {
  const effectiveConfig: BrailleDisplayConfig = {
    ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
    ...(config || {})
  };

  const model = getBrailleDisplayModel(effectiveConfig.modelId);
  const rawLayout = getBrailleStripLayout(model, effectiveConfig);
  const clampedCells =
    typeof maxDisplayCellsLimit === 'number' && maxDisplayCellsLimit > 0
      ? Math.min(rawLayout.contentCells, maxDisplayCellsLimit)
      : rawLayout.contentCells;
  const layout = {
    ...rawLayout,
    contentCells: clampedCells,
    geometry: {
      ...rawLayout.geometry,
      rows: personalUseSingleLineMode ? 1 : rawLayout.geometry.rows,
      columns: clampedCells,
      geometryLabel: personalUseSingleLineMode
        ? `1 line × ${clampedCells} cells (Personal Use Max 32)`
        : clampedCells !== rawLayout.contentCells
        ? `${rawLayout.geometry.rows > 1 ? `${rawLayout.geometry.rows}×` : ''}${clampedCells} cells`
        : rawLayout.geometry.geometryLabel
    }
  };
  const displaySource: BrailleDisplaySource = personalUseSingleLineMode
    ? 'display-model'
    : effectiveConfig.displaySource || 'display-model';
  // Cursor routing buttons are OFF by default (effectiveConfig.routingKeysEnabled defaults to false)
  const showRoutingKeys = Boolean(effectiveConfig.routingKeysEnabled && model.routingKeys && !compact);

  // Show readable print reference by default so general and low-vision users can read effortlessly (toggleable to Dots Only)
  const [showPrintReference, setShowPrintReference] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sbraille_display_show_print') !== 'false';
    }
    return true;
  });

  const handleToggleShowPrint = () => {
    setShowPrintReference((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sbraille_display_show_print', String(next));
      }
      audioFeedback.playDotClick(next ? 4 : 1);
      screenReader.announce(
        next ? 'Print text reference shown above Braille display' : 'Braille dots only mode active',
        'polite'
      );
      return next;
    });
  };

  const safeTotalLines = Math.max(1, lines.length);
  const clampedActiveIdx = Math.min(Math.max(0, activeLineIndex), safeTotalLines - 1);
  const activeLine = lines[clampedActiveIdx] || {
    ascii: '',
    unicode: '',
    print: '',
    pageNumber: currentPage,
    lineInPage: 1,
    sourceLineIndex: 0
  };

  // Horizontal pan offset (only needed when an embossed line is wider than contentCells)
  const [panOffset, setPanOffset] = useState<number>(0);
  const [flashNav, setFlashNav] = useState<'prev' | 'next' | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stripContainerRef = useRef<HTMLDivElement>(null);

  const activeAsciiChars = Array.from(activeLine.ascii || '');
  const activeUnicodeChars = Array.from(
    activeLine.unicode || asciiToUnicode(activeLine.ascii || '')
  );
  const activeLineLength = Math.max(activeAsciiChars.length, activeUnicodeChars.length);
  const needsHorizontalPan = activeLineLength > layout.contentCells;

  useEffect(() => {
    setPanOffset(0);
  }, [clampedActiveIdx, layout.contentCells, displaySource]);

  useEffect(() => {
    if (!activeCursorCol || !needsHorizontalPan) return;
    const zeroCol = Math.max(0, activeCursorCol - 1);
    if (zeroCol < panOffset || zeroCol >= panOffset + layout.contentCells) {
      setPanOffset(Math.floor(zeroCol / layout.contentCells) * layout.contentCells);
    }
  }, [activeCursorCol, layout.contentCells, needsHorizontalPan, panOffset]);

  const maxPan = Math.max(0, activeLineLength - layout.contentCells);
  const clampedPan = Math.min(panOffset, maxPan);

  const triggerFlash = useCallback((dir: 'prev' | 'next') => {
    setFlashNav(dir);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashNav(null), 160);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const canGoPrev = clampedActiveIdx > 0;
  const canGoNext = clampedActiveIdx < safeTotalLines - 1;

  const handleTriggerPrev = useCallback(() => {
    triggerFlash('prev');
    onPrevLine();
  }, [onPrevLine, triggerFlash]);

  const handleTriggerNext = useCallback(() => {
    triggerFlash('next');
    onNextLine();
  }, [onNextLine, triggerFlash]);

  // Immediate P (previous line) and N (next line) keyboard handler
  useEffect(() => {
    if (!enableGlobalHotkeys) return;

    const handleWindowKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (key !== 'p' && key !== 'n') return;

      const target = e.target as HTMLElement | null;
      const isEditableField = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      if (isEditableField) return;

      const activeModal = document.querySelector('[role="alertdialog"], [aria-label="Organized Document Options Menu"]');
      if (activeModal && !activeModal.contains(stripContainerRef.current)) return;

      e.preventDefault();
      if (key === 'p') {
        handleTriggerPrev();
      } else {
        handleTriggerNext();
      }
    };

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
  }, [enableGlobalHotkeys, handleTriggerPrev, handleTriggerNext]);

  // Direct P / N when global hotkeys are disabled (e.g., Settings preview)
  const handleStripKeyDown = (e: React.KeyboardEvent) => {
    if (enableGlobalHotkeys) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === 'p') {
      e.preventDefault();
      e.stopPropagation();
      handleTriggerPrev();
    } else if (key === 'n') {
      e.preventDefault();
      e.stopPropagation();
      handleTriggerNext();
    }
  };

  // Optional live auto-sync: stream active line to a connected physical Braille display
  useEffect(() => {
    if (compact || !effectiveConfig.hardwareAutoSync) return;
    if (!brailleHardwareBridge.getStatus().connected) return;
    const encoding = effectiveConfig.hardwareOutputEncoding || 'unicode-utf8';
    const rawLine =
      encoding === 'ascii-brf'
        ? activeLine.ascii || ''
        : activeLine.unicode || asciiToUnicode(activeLine.ascii || '');
    brailleHardwareBridge.sendBrailleLine(rawLine, encoding).catch(() => {
      // Transient disconnect or write errors are reported inside the hardware settings panel
    });
  }, [
    compact,
    effectiveConfig.hardwareAutoSync,
    effectiveConfig.hardwareOutputEncoding,
    clampedActiveIdx,
    activeLine.ascii,
    activeLine.unicode
  ]);

  const handlePanLeft = () => {
    const overlap = Math.max(0, Math.min(layout.contentCells - 2, effectiveConfig.panOverlapCells ?? 0));
    const step =
      overlap > 0
        ? Math.max(2, layout.contentCells - overlap)
        : Math.max(4, Math.floor(layout.contentCells / 2));
    const next = Math.max(0, clampedPan - step);
    setPanOffset(next);
    audioFeedback.playDotClick(1);
    screenReader.announce(`Panned left`, 'polite');
  };

  const handlePanRight = () => {
    const overlap = Math.max(0, Math.min(layout.contentCells - 2, effectiveConfig.panOverlapCells ?? 0));
    const step =
      overlap > 0
        ? Math.max(2, layout.contentCells - overlap)
        : Math.max(4, Math.floor(layout.contentCells / 2));
    const next = Math.min(maxPan, clampedPan + step);
    setPanOffset(next);
    audioFeedback.playDotClick(4);
    screenReader.announce(`Panned right`, 'polite');
  };

  // Multi-line displays render a window of rows
  const visibleRowCount = compact ? Math.min(layout.geometry.rows, 3) : layout.geometry.rows;
  const visibleRows: Array<{ item: BrailleDisplayLineItem; globalIndex: number; isPrimary: boolean }> = [];
  if (visibleRowCount === 1) {
    visibleRows.push({ item: activeLine, globalIndex: clampedActiveIdx, isPrimary: true });
  } else {
    const blockStart = Math.floor(clampedActiveIdx / visibleRowCount) * visibleRowCount;
    for (let r = 0; r < visibleRowCount; r++) {
      const idx = blockStart + r;
      const item = lines[idx] || {
        ascii: '',
        unicode: '',
        print: '',
        pageNumber: activeLine.pageNumber,
        lineInPage: idx + 1,
        sourceLineIndex: idx
      };
      visibleRows.push({
        item,
        globalIndex: idx,
        isPrimary: idx === clampedActiveIdx
      });
    }
  }

  // Generous low-vision sizing so Braille dots are large, clean, and effortless to read
  const cleanLineFontClass = compact
    ? 'text-3xl sm:text-4xl'
    : extraLarge
    ? 'text-6xl sm:text-7xl'
    : 'text-5xl sm:text-6xl';

  const cleanLineMinHeightClass = compact
    ? 'min-h-[60px] py-2 px-3'
    : extraLarge
    ? 'min-h-[112px] sm:min-h-[128px] py-4 px-5'
    : 'min-h-[88px] sm:min-h-[104px] py-3.5 px-4';

  const pinCellWidthClass = compact
    ? 'w-[34px] sm:w-[38px]'
    : extraLarge
    ? 'w-[56px] sm:w-[66px]'
    : 'w-[46px] sm:w-[54px]';

  const pinCellHeightClass = compact
    ? 'min-h-[54px]'
    : extraLarge
    ? 'min-h-[88px] sm:min-h-[96px]'
    : 'min-h-[72px] sm:min-h-[80px]';

  const tactileSvgSize: 'sm' | 'md' | 'lg' = compact ? 'sm' : extraLarge ? 'lg' : 'md';

  const renderBrailleRow = (
    rowData: { item: BrailleDisplayLineItem; globalIndex: number; isPrimary: boolean },
    rowOrderIdx: number
  ) => {
    const rowAsciiChars = Array.from(rowData.item.ascii || '');
    const rowUnicodeChars = Array.from(
      rowData.item.unicode || asciiToUnicode(rowData.item.ascii || '')
    );
    let rowPan = rowData.isPrimary ? clampedPan : 0;

    if (rowPan === 0 && rowUnicodeChars.length > layout.contentCells) {
      const firstRaisedIdx = rowUnicodeChars.findIndex(ch => ch !== '⠀' && ch !== ' ');
      if (firstRaisedIdx >= layout.contentCells) {
        rowPan = Math.min(
          Math.max(0, rowUnicodeChars.length - layout.contentCells),
          Math.max(0, firstRaisedIdx - 2)
        );
      }
    }

    // Slice to the active display cell width
    const slicedUnicodeChars = rowUnicodeChars
      .slice(rowPan, rowPan + layout.contentCells)
      .map(ch => (ch === ' ' ? '⠀' : ch));

    // Trim trailing empty blank Braille cells so hardware Braille displays show clean text without wasted blank cells
    let lastNonBlankIdx = -1;
    for (let i = slicedUnicodeChars.length - 1; i >= 0; i--) {
      if (slicedUnicodeChars[i] && slicedUnicodeChars[i] !== '⠀' && slicedUnicodeChars[i] !== ' ') {
        lastNonBlankIdx = i;
        break;
      }
    }
    const cleanUnicodeChars =
      lastNonBlankIdx >= 0 ? slicedUnicodeChars.slice(0, lastNonBlankIdx + 1) : [];
    const cleanUnicodeLine = cleanUnicodeChars.length > 0 ? cleanUnicodeChars.join('') : '⠀';

    // Cursor index relative to visible slice (for visual underline only, never adding screen reader clutter)
    const cursorSlotIdx =
      rowData.isPrimary &&
      activeCursorCol !== undefined &&
      effectiveConfig.cursorType !== 'none'
        ? activeCursorCol - 1 - rowPan
        : -1;
    const hasVisibleCursor =
      cursorSlotIdx >= 0 && cursorSlotIdx < Math.max(cleanUnicodeChars.length, 1);

    // Build pin slots only when Tactile Pin SVG mode or optional Routing Keys are enabled
    const contentSlots =
      tactilePinMode || showRoutingKeys
        ? Array.from({ length: layout.contentCells }, (_, slotIdx) => {
            const absIdx = rowPan + slotIdx;
            const asciiChar = rowAsciiChars[absIdx] ?? ' ';
            const unicodeChar = rowUnicodeChars[absIdx] ?? '⠀';
            const isBlank =
              asciiChar === ' ' && (unicodeChar === ' ' || unicodeChar === '⠀' || unicodeChar === '');
            const isCursorHere =
              rowData.isPrimary &&
              activeCursorCol !== undefined &&
              absIdx + 1 === activeCursorCol &&
              effectiveConfig.cursorType !== 'none';
            return {
              slotIdx,
              absCol: absIdx + 1,
              asciiChar,
              unicodeChar: unicodeChar === ' ' ? '⠀' : unicodeChar,
              isBlank,
              isCursorHere
            };
          })
        : [];

    return (
      <div
        key={`${rowData.globalIndex}-${rowOrderIdx}`}
        onClick={() => {
          if (visibleRowCount > 1 && onSelectLine && rowData.globalIndex < lines.length) {
            onSelectLine(rowData.globalIndex);
          }
        }}
        className={`w-full rounded-xl transition ${
          visibleRowCount > 1
            ? rowData.isPrimary
              ? 'ring-2 ring-amber-400/80'
              : 'opacity-85 hover:opacity-100 cursor-pointer'
            : ''
        }`}
      >
        {/* Optional Hardware Cursor Routing Strip (OFF by default in Settings) */}
        {showRoutingKeys && (
          <div className="flex items-center gap-1.5 mb-1.5 px-1 overflow-x-auto" aria-hidden="true">
            {contentSlots.map((slot) => (
              <button
                key={`rk-${slot.slotIdx}`}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  onCellClick?.(slot.asciiChar, rowData.globalIndex, slot.absCol - 1);
                }}
                className={`w-6 h-2.5 shrink-0 rounded-full border transition ${
                  slot.isCursorHere
                    ? 'bg-sky-400 border-white'
                    : 'bg-slate-700 border-slate-500 hover:bg-amber-400'
                }`}
              />
            ))}
          </div>
        )}

        {!tactilePinMode ? (
          /* DEFAULT: CLEAN, LARGE, CONTINUOUS BRAILLE DOTS DISPLAY
             Exposes ONLY the raw Unicode Braille dots string to screen readers & hardware Braille displays —
             zero "Cell 1", zero cell numbers, zero print letters, zero button noise per cell. */
          <div
            tabIndex={0}
            className={`braille-clean-line w-full rounded-xl border-2 flex items-center overflow-x-auto select-text focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-300 ${cleanLineMinHeightClass}`}
          >
            <div className={`braille-clean-dots whitespace-pre ${cleanLineFontClass}`}>
              {hasVisibleCursor && cleanUnicodeChars.length > 0 ? (
                <>
                  {cleanUnicodeChars.slice(0, cursorSlotIdx).join('')}
                  <span
                    className={`border-b-4 border-sky-500 ${
                      effectiveConfig.cursorType === 'dots78-blink' ? 'animate-pulse' : ''
                    }`}
                  >
                    {cleanUnicodeChars[cursorSlotIdx] || '⠀'}
                  </span>
                  {cleanUnicodeChars.slice(cursorSlotIdx + 1).join('')}
                </>
              ) : (
                cleanUnicodeLine
              )}
            </div>
          </div>
        ) : (
          /* OPTIONAL RAISED TACTILE PINS MODE:
             Accessible surface still exposes ONLY the clean Braille dots string (zero cell numbers),
             while sighted/low-vision users see crisp raised SVG pins with zero cell-number clutter. */
          <div
            tabIndex={0}
            className="braille-clean-line w-full rounded-xl border-2 p-2.5 overflow-x-auto focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-300"
          >
            <span className="sr-only">{cleanUnicodeLine}</span>
            <div className="inline-flex items-stretch gap-1.5 min-w-max" aria-hidden="true">
              {contentSlots.map((slot) => (
                <div
                  key={slot.slotIdx}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCellClick?.(slot.asciiChar, rowData.globalIndex, slot.absCol - 1);
                  }}
                  className={`${pinCellWidthClass} ${pinCellHeightClass} flex items-center justify-center rounded-xl border-2 transition select-none cursor-pointer ${
                    slot.isCursorHere
                      ? 'bg-sky-500/25 border-sky-400 ring-2 ring-sky-400/50'
                      : slot.isBlank
                      ? 'braille-hardware-cell-blank'
                      : 'braille-hardware-cell'
                  }`}
                >
                  <TactileBrailleCell
                    char={slot.asciiChar}
                    size={tactileSvgSize}
                    highContrast={highContrast}
                    isCursor={slot.isCursorHere}
                    cursorType={effectiveConfig.cursorType}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      ref={stripContainerRef}
      onKeyDown={handleStripKeyDown}
      aria-label="Braille Display"
      className="braille-hardware-chassis rounded-2xl border-2 transition shrink-0 shadow-xl overflow-hidden"
    >
      {/* Top Display Controls (All arranged cleanly ABOVE the Braille line) */}
      <div className="px-3.5 sm:px-4 py-2 border-b border-slate-700 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Concise Display Model & Line Position */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 text-sm">
            <span className="flex items-center gap-2 font-extrabold text-amber-300 truncate">
              <Tv className="w-5 h-5 shrink-0 text-amber-400" aria-hidden="true" />
              <span className="truncate">{model.name}</span>
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="font-mono text-white font-extrabold tabular-nums whitespace-nowrap">
              {layout.geometry.geometryLabel}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="font-mono text-amber-200 font-extrabold tabular-nums whitespace-nowrap">
              Line {clampedActiveIdx + 1} / {safeTotalLines}
              {displaySource === 'embosser-layout' ? ` · Page ${activeLine.pageNumber}/${totalPages}` : ''}
            </span>
          </div>

          {/* Display Mode, Dots/Pins, Print Reference Toggle (OFF by default), & Size */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {onChangeDisplaySource && (
              <div
                className="flex items-center gap-1 p-0.5 bg-slate-950 rounded-xl border border-slate-600"
                role="group"
                aria-label="Braille display layout source"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (displaySource !== 'display-model') {
                      onChangeDisplaySource('display-model');
                      audioFeedback.playDotClick(1);
                      screenReader.announce(
                        `Braille display set to match ${model.name} width of ${layout.geometry.geometryLabel}`,
                        'polite'
                      );
                    }
                  }}
                  aria-pressed={displaySource === 'display-model'}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap min-h-[40px] ${
                    displaySource === 'display-model'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                  title="Wrap Braille lines to match your selected Braille display cell count"
                >
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Display Width</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (personalUseSingleLineMode) {
                      audioFeedback.playBoundaryBump();
                      screenReader.announce(
                        'Embossing Display Mode is not available in Personal Use Only. Personal Use Only supports reading unlimited pages in Braille Display Mode one line at a time up to 32 cells. Ask for Full License to unlock Embossing Display Mode.',
                        'assertive'
                      );
                      if (onRequestFullLicense) {
                        onRequestFullLicense();
                      }
                      return;
                    }
                    if (displaySource !== 'embosser-layout') {
                      onChangeDisplaySource('embosser-layout');
                      audioFeedback.playDotClick(4);
                      screenReader.announce(
                        'Braille display set to match Page Layout for Embossing',
                        'polite'
                      );
                    }
                  }}
                  aria-pressed={displaySource === 'embosser-layout'}
                  aria-disabled={personalUseSingleLineMode}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap min-h-[40px] ${
                    personalUseSingleLineMode
                      ? 'text-slate-500 bg-slate-900/60 border border-slate-800 cursor-not-allowed'
                      : displaySource === 'embosser-layout'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                  title={
                    personalUseSingleLineMode
                      ? 'Embossing Display Mode requires a Full License (Personal Use Only supports Braille Display Mode 1 line at a time up to 32 cells)'
                      : 'Mirror exact lines, margins, headers and page numbers from Page Layout for Embossing'
                  }
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{personalUseSingleLineMode ? 'Embossing Layout (Full License)' : 'Embossing Layout'}</span>
                </button>
              </div>
            )}

            {onToggleTactilePinMode && (
              <button
                type="button"
                onClick={onToggleTactilePinMode}
                aria-pressed={tactilePinMode}
                className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition ${
                  tactilePinMode
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
                aria-label={`Dot style: ${tactilePinMode ? 'Raised Pins' : 'Braille Dots'}`}
              >
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tactilePinMode ? 'Pins' : 'Dots'}</span>
              </button>
            )}

            {!compact && (
              <button
                type="button"
                onClick={handleToggleShowPrint}
                aria-pressed={showPrintReference}
                className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition ${
                  showPrintReference
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
                aria-label={showPrintReference ? 'Hide print text, show Braille dots only' : 'Show print text reference'}
                title="By default only Braille dots are shown. Toggle to show or hide print letters."
              >
                <Type className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{showPrintReference ? 'Print: On' : 'Dots Only'}</span>
              </button>
            )}

            {onToggleExtraLarge && !compact && (
              <button
                type="button"
                onClick={onToggleExtraLarge}
                aria-pressed={extraLarge}
                className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition ${
                  extraLarge
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                }`}
                aria-label={`Braille size: ${extraLarge ? 'Extra Large' : 'Large'}`}
                title="Toggle Extra-Large Low-Vision Braille Display"
              >
                <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{extraLarge ? 'XL' : 'Large'}</span>
              </button>
            )}

            {/* Horizontal Pan Controls (appear when an embossed line is wider than content cells) */}
            {needsHorizontalPan && (
              <div className="flex items-center gap-1 pl-1 border-l border-slate-700">
                <button
                  type="button"
                  onClick={handlePanLeft}
                  disabled={clampedPan === 0}
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-35 border border-slate-600 text-white min-h-[40px] min-w-[40px] flex items-center justify-center"
                  aria-label="Pan left"
                  title="Pan Left"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-200 tabular-nums whitespace-nowrap px-1">
                  {clampedPan + 1}-{Math.min(activeLineLength, clampedPan + layout.contentCells)}/{activeLineLength}
                </span>
                <button
                  type="button"
                  onClick={handlePanRight}
                  disabled={clampedPan >= maxPan}
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-35 border border-slate-600 text-white min-h-[40px] min-w-[40px] flex items-center justify-center"
                  aria-label="Pan right"
                  title="Pan Right"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Document Jump (Top / End) + Auto-Scroll Lines Toggle & Speed Controls (Kept ABOVE the Braille line) */}
        {!compact && (onGoToTop || onGoToEnd || onToggleAutoScroll) && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-700/80"
            role="toolbar"
            aria-label="Document navigation and auto-scroll controls"
          >
            {/* Go to Top & Go to End of Document */}
            <div className="flex flex-wrap items-center gap-1.5">
              {onGoToTop && (
                <button
                  type="button"
                  onClick={() => {
                    triggerFlash('prev');
                    onGoToTop();
                  }}
                  aria-label="Go to top of document"
                  title="Go to Top of Document (Line 1)"
                  className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    canGoPrev
                      ? 'bg-slate-950 hover:bg-slate-800 border-sky-400/70 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowUpToLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Top of Doc</span>
                </button>
              )}

              {onGoToEnd && (
                <button
                  type="button"
                  onClick={() => {
                    triggerFlash('next');
                    onGoToEnd();
                  }}
                  aria-label="Go to end of document"
                  title={`Go to End of Document (Line ${safeTotalLines})`}
                  className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    canGoNext
                      ? 'bg-slate-950 hover:bg-slate-800 border-emerald-400/70 text-emerald-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowDownToLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>End of Doc</span>
                </button>
              )}
            </div>

            {/* Auto-Scroll Lines Toggle & Speed Controls */}
            {onToggleAutoScroll && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleAutoScroll}
                  aria-pressed={autoScrollEnabled}
                  aria-label={
                    autoScrollEnabled
                      ? `Stop auto-scroll (${autoScrollSpeedSec.toFixed(1)} seconds per line)`
                      : `Start auto-scroll (${autoScrollSpeedSec.toFixed(1)} seconds per line)`
                  }
                  title={autoScrollEnabled ? 'Stop Auto-Scrolling Lines' : 'Start Auto-Scrolling Lines'}
                  className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 min-h-[40px] whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    autoScrollEnabled
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-sm'
                      : 'bg-slate-950 hover:bg-slate-800 border-slate-600 text-white hover:border-amber-400'
                  }`}
                >
                  {autoScrollEnabled ? (
                    <>
                      <Pause className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>Auto-Scroll: On</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>Auto-Scroll: Off</span>
                    </>
                  )}
                </button>

                {onChangeAutoScrollSpeed && (
                  <div
                    className="flex items-center gap-1 bg-slate-950 rounded-xl border border-slate-600 p-0.5"
                    role="group"
                    aria-label="Auto-scroll speed"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(0.5, Number((autoScrollSpeedSec - 0.5).toFixed(1)));
                        onChangeAutoScrollSpeed(next);
                      }}
                      disabled={autoScrollSpeedSec <= 0.5}
                      aria-label={`Faster auto-scroll, currently ${autoScrollSpeedSec.toFixed(1)} seconds per line`}
                      title="Faster Auto-Scroll (-0.5s per line)"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-amber-300 text-xs font-bold flex items-center gap-1 min-h-[36px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Faster</span>
                    </button>

                    <span
                      className="px-2 text-xs font-mono font-extrabold text-white tabular-nums whitespace-nowrap flex items-center gap-1"
                      aria-live="polite"
                      title="Seconds per line for auto-scroll"
                    >
                      <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      <span>{autoScrollSpeedSec.toFixed(1)}s/line</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.min(15.0, Number((autoScrollSpeedSec + 0.5).toFixed(1)));
                        onChangeAutoScrollSpeed(next);
                      }}
                      disabled={autoScrollSpeedSec >= 15.0}
                      aria-label={`Slower auto-scroll, currently ${autoScrollSpeedSec.toFixed(1)} seconds per line`}
                      title="Slower Auto-Scroll (+0.5s per line)"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-sky-300 text-xs font-bold flex items-center gap-1 min-h-[36px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Slower</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Optional Print Reference Line — OFF by default so Braille Display shows Braille dots only */}
        {showPrintReference && !compact && activeLine.print && activeLine.print.trim() && (
          <div className="text-sm font-semibold text-white truncate pt-0.5 border-t border-slate-700/60">
            <span className="font-sans">{activeLine.print}</span>
          </div>
        )}
      </div>

      {/* PREVIOUS LINE BUTTON — Positioned Directly ABOVE the Braille Line */}
      {layout.showNavCells && (
        <button
          type="button"
          onClick={handleTriggerPrev}
          aria-label="Previous line"
          title="Previous Line (Press P)"
          className={`w-full px-4 py-2 border-b-2 transition-all flex items-center justify-center gap-2.5 font-extrabold text-sm sm:text-base min-h-[46px] select-none focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-300 ${
            flashNav === 'prev'
              ? 'bg-sky-400 text-slate-950 border-white'
              : canGoPrev
              ? 'bg-sky-950 hover:bg-sky-900 border-sky-400 text-sky-200'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
          }`}
        >
          <ChevronUp className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Previous Line</span>
          <kbd
            aria-hidden="true"
            className="px-2 py-0.5 rounded-md bg-slate-950/60 border border-current text-xs font-mono font-extrabold"
          >
            P
          </kbd>
        </button>
      )}

      {/* CLEAN, LARGE, HIGH-CONTRAST BRAILLE DOTS DISPLAY SURFACE */}
      <div className="braille-hardware-bed px-3 sm:px-4 py-3">
        <div className="flex flex-col gap-2">
          {visibleRows.map((rowData, rIdx) => renderBrailleRow(rowData, rIdx))}
        </div>
      </div>

      {/* NEXT LINE BUTTON — Positioned Directly BELOW the Braille Line (Absolute Bottom Edge of Display) */}
      {layout.showNavCells && (
        <button
          type="button"
          onClick={handleTriggerNext}
          aria-label="Next line"
          title="Next Line (Press N)"
          className={`w-full px-4 py-2 border-t-2 transition-all flex items-center justify-center gap-2.5 font-extrabold text-sm sm:text-base min-h-[46px] select-none focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-300 ${
            flashNav === 'next'
              ? 'bg-emerald-400 text-slate-950 border-white'
              : canGoNext
              ? 'bg-emerald-950 hover:bg-emerald-900 border-emerald-400 text-emerald-200'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
          }`}
        >
          <ChevronDown className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Next Line</span>
          <kbd
            aria-hidden="true"
            className="px-2 py-0.5 rounded-md bg-slate-950/60 border border-current text-xs font-mono font-extrabold"
          >
            N
          </kbd>
        </button>
      )}
    </section>
  );
};
