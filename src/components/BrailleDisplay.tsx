import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  BrailleDisplayConfig,
  BrailleDisplaySource,
  DisplayMode,
  FormattedBook,
  LiblouisTableId,
  PageLayoutSettings
} from '../types/braille';
import { asciiCharToMask, asciiToUnicode, maskToDotList } from '../utils/brailleCore';
import {
  backTranslateBrailleToText,
  describeCellForTable,
  translateTextToAsciiBraille
} from '../utils/liblouisTables';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import {
  buildBrailleDisplayLines,
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  getBrailleDisplayModel,
  getBrailleStripLayout
} from '../utils/brailleDisplayCatalog';
import { TactileBrailleCell } from './TactileBrailleCell';
import { RefreshableBrailleHardwareStrip } from './RefreshableBrailleHardwareStrip';
import { detectTactileFiguresInPages } from '../utils/embosserEngine';
import { ChevronLeft, ChevronRight, BookOpen, Lock, Image as ImageIcon } from 'lucide-react';

interface BrailleDisplayProps {
  mode: DisplayMode;
  onChangeMode?: (newMode: DisplayMode) => void;
  book: FormattedBook;
  rawAscii: string;
  rawUnicode: string;
  printText: string;
  currentPage: number;
  activeCursorLine?: number;
  activeCursorCol?: number;
  tableId?: LiblouisTableId;
  onPageChange: (newPage: number) => void;
  onCellClick?: (char: string, lineIdx: number, cellIdx: number) => void;
  settings: PageLayoutSettings;
  onUpdateBrailleDisplayConfig?: (updated: BrailleDisplayConfig) => void;
  onTextChange?: (newAscii: string) => void;
  showPagePreview?: boolean;
  extraLargeBrailleBar?: boolean;
  onToggleExtraLargeBrailleBar?: () => void;
  personalUseSingleLineMode?: boolean;
  limitEmbossingDisplayToFirstPage?: boolean;
  maxDisplayCellsLimit?: number;
  onRequestFullLicense?: () => void;
  onProFeatureBlocked?: (featureName: string, description?: string) => void;
}

function resolveDisplayCodeTable(
  baseTableId: LiblouisTableId | undefined,
  code: BrailleDisplayConfig['code']
): LiblouisTableId | undefined {
  if (!baseTableId) return baseTableId;
  if (code === 'computer-8dot') {
    return 'en-us-comp8' as LiblouisTableId;
  }
  if (code === 'uncontracted') {
    if (baseTableId === 'ur-pk-g2') return 'ur-pk-g1';
    if (baseTableId === 'en-ueb-g2') return 'en-ueb-g1';
    if (baseTableId === 'en-us-g2') return 'en-us-g1';
    if (baseTableId === 'en-gb-g2') return 'en-gb-g1';
    if (baseTableId === 'ar-ar-g2') return 'ar-ar-g1';
    if (baseTableId.endsWith('-g2')) {
      return baseTableId.replace(/-g2$/, '-g1') as LiblouisTableId;
    }
  }
  if (code === 'contracted') {
    if (baseTableId === 'ur-pk-g1') return 'ur-pk-g2';
    if (baseTableId === 'en-ueb-g1') return 'en-ueb-g2';
    if (baseTableId === 'en-us-g1') return 'en-us-g2';
    if (baseTableId === 'en-gb-g1') return 'en-gb-g2';
    if (baseTableId === 'ar-ar-g1') return 'ar-ar-g2';
  }
  return baseTableId;
}

export const BrailleDisplay: React.FC<BrailleDisplayProps> = ({
  mode,
  onChangeMode,
  book,
  rawAscii,
  rawUnicode,
  printText,
  currentPage,
  activeCursorLine = 1,
  activeCursorCol = 1,
  tableId,
  onPageChange,
  onCellClick,
  settings,
  onUpdateBrailleDisplayConfig,
  onTextChange,
  showPagePreview = true,
  extraLargeBrailleBar = false,
  onToggleExtraLargeBrailleBar,
  personalUseSingleLineMode = false,
  limitEmbossingDisplayToFirstPage = false,
  maxDisplayCellsLimit,
  onRequestFullLicense,
  onProFeatureBlocked
}) => {
  const [inspectedCell, setInspectedCell] = useState<{ char: string; line: number; col: number; desc: string } | null>(null);
  const [tactilePinMode, setTactilePinMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sbraille_tactile_pin_mode') === 'true';
    }
    return false;
  });

  const effectiveCurrentPage = limitEmbossingDisplayToFirstPage ? 1 : currentPage;
  const activePageData = book.pages[effectiveCurrentPage - 1] || book.pages[0];
  const displayScrollRef = useRef<HTMLDivElement>(null);
  const prevEffectivePageRef = useRef<number>(effectiveCurrentPage);
  const prevVisibleLineCountRef = useRef<number>(0);

  const triggerEmbossingDisplayProPrompt = useCallback(() => {
    const desc =
      'In the Free Personal Edition, Embossing Display Mode is limited to previewing Page 1 only. To inspect every page of multi-page books in Embossing Display Mode, please choose an SBraille Pro plan that suits your work.';
    if (onProFeatureBlocked) {
      onProFeatureBlocked('Full Multi-Page Embossing Display', desc);
    } else if (onRequestFullLicense) {
      onRequestFullLicense();
    } else {
      screenReader.announce(desc, 'assertive');
    }
  }, [onProFeatureBlocked, onRequestFullLicense]);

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

  const rawStripLayout = useMemo(
    () => getBrailleStripLayout(displayModel, effectiveDisplayConfig),
    [displayModel, effectiveDisplayConfig]
  );

  const stripLayout = useMemo(() => {
    const clampedCells =
      typeof maxDisplayCellsLimit === 'number' && maxDisplayCellsLimit > 0
        ? Math.min(rawStripLayout.contentCells, maxDisplayCellsLimit)
        : rawStripLayout.contentCells;
    return {
      ...rawStripLayout,
      contentCells: clampedCells,
      geometry: {
        ...rawStripLayout.geometry,
        rows: personalUseSingleLineMode ? 1 : rawStripLayout.geometry.rows,
        columns: clampedCells
      }
    };
  }, [rawStripLayout, maxDisplayCellsLimit, personalUseSingleLineMode]);

  const displaySource: BrailleDisplaySource = personalUseSingleLineMode
    ? 'display-model'
    : effectiveDisplayConfig.displaySource || 'display-model';

  // Apply BrailleDisplayConfig.code ('contracted' | 'uncontracted' | 'computer-8dot') when different from base table
  const effectiveCodeTableId = useMemo(
    () => resolveDisplayCodeTable(tableId, effectiveDisplayConfig.code),
    [tableId, effectiveDisplayConfig.code]
  );

  const { effectiveRawAscii, effectiveRawUnicode } = useMemo(() => {
    if (!effectiveCodeTableId || effectiveCodeTableId === tableId) {
      return {
        effectiveRawAscii: rawAscii,
        effectiveRawUnicode: rawUnicode || asciiToUnicode(rawAscii)
      };
    }
    const sourcePrint =
      printText && printText.trim().length > 0
        ? printText
        : backTranslateBrailleToText(rawAscii, tableId);
    if (!sourcePrint) {
      return {
        effectiveRawAscii: rawAscii,
        effectiveRawUnicode: rawUnicode || asciiToUnicode(rawAscii)
      };
    }
    const retranslatedAscii = translateTextToAsciiBraille(sourcePrint, effectiveCodeTableId);
    return {
      effectiveRawAscii: retranslatedAscii,
      effectiveRawUnicode: asciiToUnicode(retranslatedAscii)
    };
  }, [effectiveCodeTableId, tableId, rawAscii, rawUnicode, printText]);

  const previewBookPages = useMemo(
    () => (limitEmbossingDisplayToFirstPage && book.pages.length > 0 ? [book.pages[0]] : book.pages),
    [limitEmbossingDisplayToFirstPage, book.pages]
  );

  // Detect inline & full-page tactile figures across the book for quick jumping on single-line and multi-line Braille displays
  const tactileFigures = useMemo(
    () => detectTactileFiguresInPages(previewBookPages),
    [previewBookPages]
  );
  const [activeFigureIdx, setActiveFigureIdx] = useState<number>(0);
  const safeFigureIdx = tactileFigures.length > 0 ? Math.min(activeFigureIdx, tactileFigures.length - 1) : 0;
  const currentTactileFigure = tactileFigures[safeFigureIdx] || null;

  const jumpToTactileFigure = useCallback(
    (nextIdx: number) => {
      if (tactileFigures.length === 0) return;
      const wrapped = ((nextIdx % tactileFigures.length) + tactileFigures.length) % tactileFigures.length;
      const fig = tactileFigures[wrapped];
      setActiveFigureIdx(wrapped);
      if (fig.pageNumber !== effectiveCurrentPage) {
        onPageChange(fig.pageNumber);
      }
      screenReader.announce(
        `Figure ${fig.figureNumber} of ${tactileFigures.length}: ${fig.caption}, page ${fig.pageNumber}, line ${fig.lineIndex + 1}, ${fig.lineCount} lines tall.`,
        'assertive'
      );
    },
    [tactileFigures, effectiveCurrentPage, onPageChange]
  );

  // For Embossing Display Mode sub-views (Dots, ASCII, Dual, Grid, Stream), limit preview to Page 1 on Free accounts
  const embossingPreviewAscii = useMemo(() => {
    if (!limitEmbossingDisplayToFirstPage || book.totalPages <= 1 || !book.pages[0]) {
      return effectiveRawAscii;
    }
    return book.pages[0].lines.join('\n');
  }, [limitEmbossingDisplayToFirstPage, book.totalPages, book.pages, effectiveRawAscii]);

  const embossingPreviewUnicode = useMemo(() => {
    if (!limitEmbossingDisplayToFirstPage || book.totalPages <= 1 || !book.pages[0]) {
      return effectiveRawUnicode;
    }
    return book.pages[0].unicodeLines.join('\n');
  }, [limitEmbossingDisplayToFirstPage, book.totalPages, book.pages, effectiveRawUnicode]);

  const embossingPreviewPrintText = useMemo(() => {
    if (!limitEmbossingDisplayToFirstPage || book.totalPages <= 1 || !book.pages[0]) {
      return printText;
    }
    const pagePrint = book.pages[0].printLines.join('\n').trim();
    if (pagePrint.length > 0) return book.pages[0].printLines.join('\n');
    return printText.split('\n').slice(0, Math.max(1, settings.linesPerPage)).join('\n');
  }, [limitEmbossingDisplayToFirstPage, book.totalPages, book.pages, printText, settings.linesPerPage]);

  // Build exact Braille display lines according to Display Model Width vs Embossing Page Layout
  const displayLines = useMemo(
    () =>
      buildBrailleDisplayLines({
        source: displaySource,
        bookPages: displaySource === 'embosser-layout' ? previewBookPages : book.pages,
        rawAscii: effectiveRawAscii,
        rawUnicode: effectiveRawUnicode,
        printText,
        contentCells: stripLayout.contentCells,
        wordWrap: effectiveDisplayConfig.wordWrap
      }),
    [
      displaySource,
      previewBookPages,
      book.pages,
      effectiveRawAscii,
      effectiveRawUnicode,
      printText,
      stripLayout.contentCells,
      effectiveDisplayConfig.wordWrap
    ]
  );

  const [displayLineIdx, setDisplayLineIdx] = useState<number>(0);
  const displayLineIdxRef = useRef<number>(displayLineIdx);
  displayLineIdxRef.current = displayLineIdx;
  const [autoScrollEnabled, setAutoScrollEnabled] = useState<boolean>(false);
  const [autoScrollSpeedSec, setAutoScrollSpeedSec] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = parseFloat(localStorage.getItem('sbraille_display_autoscroll_sec') || '');
      if (Number.isFinite(saved) && saved >= 0.5 && saved <= 15) {
        return Number(saved.toFixed(1));
      }
    }
    return 3.0;
  });

  // Helper to check if a display line has any raised Braille dots
  const lineHasRaisedDots = useCallback((item?: { ascii?: string; unicode?: string }) => {
    if (!item) return false;
    if (item.ascii && item.ascii.trim().length > 0) return true;
    if (item.unicode && item.unicode.replace(/[\u2800\s]+/g, '').length > 0) return true;
    return false;
  }, []);

  // Keep displayLineIdx synced when user moves cursor in typing area (in display-model mode)
  useEffect(() => {
    if (displaySource !== 'display-model') return;
    const targetSourceIdx = Math.max(0, activeCursorLine - 1);
    const matchingIndices: number[] = [];
    for (let i = 0; i < displayLines.length; i++) {
      if (displayLines[i].sourceLineIndex === targetSourceIdx) {
        matchingIndices.push(i);
      }
    }
    if (matchingIndices.length > 0) {
      const colChunk = Math.floor(Math.max(0, activeCursorCol - 1) / Math.max(1, stripLayout.contentCells));
      let chosen = matchingIndices[Math.min(colChunk, matchingIndices.length - 1)];
      // If cursor is resting at initial (1,1) on a leading blank line while raised dots exist on a later line,
      // point the display to the first line with raised dots so the strip is never blank on load.
      if (
        chosen === 0 &&
        activeCursorLine === 1 &&
        activeCursorCol === 1 &&
        !lineHasRaisedDots(displayLines[0])
      ) {
        const firstNonEmpty = displayLines.findIndex(item => lineHasRaisedDots(item));
        if (firstNonEmpty >= 0) chosen = firstNonEmpty;
      }
      setDisplayLineIdx(chosen);
    }
  }, [activeCursorLine, activeCursorCol, displayLines, displaySource, stripLayout.contentCells, lineHasRaisedDots]);

  // Keep displayLineIdx synced to a line with actual raised Braille dots in embosser-layout mode
  // (never stuck on the empty top-margin line 0!)
  useEffect(() => {
    if (displaySource !== 'embosser-layout') return;
    const pageIndices: number[] = [];
    for (let i = 0; i < displayLines.length; i++) {
      if (displayLines[i].pageNumber === currentPage) {
        pageIndices.push(i);
      }
    }
    if (pageIndices.length === 0) return;

    // Collect non-empty body lines on this page (skipping top margin and pure page-number header if body lines exist)
    const nonEmptyOnPage = pageIndices.filter(idx => lineHasRaisedDots(displayLines[idx]));
    const bodyNonEmptyOnPage = nonEmptyOnPage.filter(idx => {
      const lineInPage = displayLines[idx].lineInPage;
      const isHeaderRow =
        lineInPage === settings.margins.top + 1 &&
        ((settings.header.location !== 'none' && settings.header.text.trim().length > 0) ||
          (settings.pageNumber.type !== 'none' && settings.pageNumber.location === 'top-right'));
      return !isHeaderRow || nonEmptyOnPage.length === 1;
    });

    const candidateLines = bodyNonEmptyOnPage.length > 0 ? bodyNonEmptyOnPage : nonEmptyOnPage;
    const targetOffset = Math.max(0, activeCursorLine - 1);

    if (candidateLines.length > 0) {
      const chosen = candidateLines[Math.min(targetOffset, candidateLines.length - 1)];
      setDisplayLineIdx(chosen);
    } else {
      setDisplayLineIdx(pageIndices[0]);
    }
  }, [
    currentPage,
    activeCursorLine,
    displayLines,
    displaySource,
    lineHasRaisedDots,
    settings.margins.top,
    settings.header.location,
    settings.pageNumber.location
  ]);

  // Clamp displayLineIdx whenever total lines shrink
  useEffect(() => {
    if (displayLineIdx >= displayLines.length) {
      setDisplayLineIdx(Math.max(0, displayLines.length - 1));
    }
  }, [displayLines.length, displayLineIdx]);

  const announceDisplayLine = useCallback(
    (idx: number) => {
      const item = displayLines[idx];
      if (!item) return;
      const dotsLine = (item.unicode || '').replace(/[\u2800\s]+$/g, '');
      screenReader.announce(dotsLine || '⠀', 'assertive', true);
    },
    [displayLines]
  );

  const handlePrevDisplayLine = useCallback(() => {
    if (displayLineIdx <= 0) {
      audioFeedback.playBoundaryBump();
      screenReader.announce('Already at first line of document', 'polite');
      return;
    }
    const nextIdx = displayLineIdx - 1;
    const prevPageNum = displayLines[displayLineIdx]?.pageNumber;
    const nextPageNum = displayLines[nextIdx]?.pageNumber;
    setDisplayLineIdx(nextIdx);
    if (displaySource === 'embosser-layout' && nextPageNum && nextPageNum !== prevPageNum) {
      onPageChange(nextPageNum);
      audioFeedback.playPageTurn();
    } else {
      audioFeedback.playDotClick(1);
    }
    announceDisplayLine(nextIdx);
  }, [displayLineIdx, displayLines, displaySource, onPageChange, announceDisplayLine]);

  const handleNextDisplayLine = useCallback(() => {
    if (displayLineIdx >= displayLines.length - 1) {
      audioFeedback.playBoundaryBump();
      if (displaySource === 'embosser-layout' && limitEmbossingDisplayToFirstPage && book.totalPages > 1) {
        triggerEmbossingDisplayProPrompt();
        return;
      }
      screenReader.announce('Reached end of document', 'polite');
      return;
    }
    const nextIdx = displayLineIdx + 1;
    const prevPageNum = displayLines[displayLineIdx]?.pageNumber;
    const nextPageNum = displayLines[nextIdx]?.pageNumber;
    if (displaySource === 'embosser-layout' && limitEmbossingDisplayToFirstPage && nextPageNum && nextPageNum > 1) {
      audioFeedback.playBoundaryBump();
      triggerEmbossingDisplayProPrompt();
      return;
    }
    setDisplayLineIdx(nextIdx);
    if (displaySource === 'embosser-layout' && nextPageNum && nextPageNum !== prevPageNum) {
      onPageChange(nextPageNum);
      audioFeedback.playPageTurn();
    } else {
      audioFeedback.playDotClick(4);
    }
    announceDisplayLine(nextIdx);
  }, [
    displayLineIdx,
    displayLines,
    displaySource,
    limitEmbossingDisplayToFirstPage,
    book.totalPages,
    triggerEmbossingDisplayProPrompt,
    onPageChange,
    announceDisplayLine
  ]);

  const handleSelectDisplayLine = useCallback(
    (idx: number) => {
      const clamped = Math.min(Math.max(0, idx), displayLines.length - 1);
      setDisplayLineIdx(clamped);
      const item = displayLines[clamped];
      if (displaySource === 'embosser-layout' && item && item.pageNumber !== currentPage) {
        onPageChange(item.pageNumber);
      }
      audioFeedback.playDotClick(2);
      announceDisplayLine(clamped);
    },
    [displayLines, displaySource, currentPage, onPageChange, announceDisplayLine]
  );

  const handleGoToTopOfDocument = useCallback(() => {
    setAutoScrollEnabled(false);
    if (displayLineIdx === 0) {
      audioFeedback.playBoundaryBump();
      screenReader.announce('Already at top of document, line 1', 'polite');
      return;
    }
    setDisplayLineIdx(0);
    const firstItem = displayLines[0];
    if (displaySource === 'embosser-layout' && firstItem && firstItem.pageNumber !== currentPage) {
      onPageChange(firstItem.pageNumber);
      audioFeedback.playPageTurn();
    } else {
      audioFeedback.playDotClick(1);
    }
    const firstDots = (firstItem?.unicode || '').replace(/[\u2800\s]+$/g, '');
    screenReader.announce(firstDots || '⠀', 'assertive', true);
  }, [displayLineIdx, displayLines, displaySource, currentPage, onPageChange]);

  const handleGoToEndOfDocument = useCallback(() => {
    setAutoScrollEnabled(false);
    const lastIdx = Math.max(0, displayLines.length - 1);
    if (displayLineIdx === lastIdx) {
      audioFeedback.playBoundaryBump();
      screenReader.announce(`Already at end of document`, 'polite');
      return;
    }
    setDisplayLineIdx(lastIdx);
    const lastItem = displayLines[lastIdx];
    if (displaySource === 'embosser-layout' && lastItem && lastItem.pageNumber !== currentPage) {
      onPageChange(lastItem.pageNumber);
      audioFeedback.playPageTurn();
    } else {
      audioFeedback.playDotClick(6);
    }
    const lastDots = (lastItem?.unicode || '').replace(/[\u2800\s]+$/g, '');
    screenReader.announce(lastDots || '⠀', 'assertive', true);
  }, [displayLineIdx, displayLines, displaySource, currentPage, onPageChange]);

  const handleToggleAutoScroll = useCallback(() => {
    setAutoScrollEnabled((prev) => {
      if (!prev) {
        if (displayLines.length <= 1) {
          audioFeedback.playBoundaryBump();
          screenReader.announce('Only one line in document. Add more lines to use auto-scroll.', 'polite');
          return false;
        }
        // If already sitting on the very last line, wrap cleanly back to line 1 so auto-scroll starts immediately
        if (displayLineIdx >= displayLines.length - 1) {
          setDisplayLineIdx(0);
          const firstPage = displayLines[0]?.pageNumber;
          if (displaySource === 'embosser-layout' && firstPage && firstPage !== currentPage) {
            onPageChange(firstPage);
          }
        }
        audioFeedback.playDotClick(4);
        screenReader.announce(
          `Auto-scroll started at ${autoScrollSpeedSec.toFixed(1)} seconds per line`,
          'assertive'
        );
        return true;
      } else {
        audioFeedback.playDotClick(1);
        screenReader.announce('Auto-scroll paused', 'polite');
        return false;
      }
    });
  }, [displayLines, displayLineIdx, displaySource, currentPage, onPageChange, autoScrollSpeedSec]);

  const handleChangeAutoScrollSpeed = useCallback((nextSeconds: number) => {
    const clamped = Math.min(15.0, Math.max(0.5, Number(nextSeconds.toFixed(1))));
    setAutoScrollSpeedSec(clamped);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sbraille_display_autoscroll_sec', String(clamped));
    }
    audioFeedback.playDotClick(2);
    screenReader.announce(`Auto-scroll speed set to ${clamped.toFixed(1)} seconds per line`, 'polite');
  }, []);

  // Global keyboard shortcut bridge from App.tsx (Alt+A Auto-Scroll, Alt+Home Top, Alt+End End)
  useEffect(() => {
    const onToggleAutoScroll = () => handleToggleAutoScroll();
    const onGoToTop = () => handleGoToTopOfDocument();
    const onGoToEnd = () => handleGoToEndOfDocument();
    window.addEventListener('sbraille:toggle-autoscroll', onToggleAutoScroll);
    window.addEventListener('sbraille:goto-top', onGoToTop);
    window.addEventListener('sbraille:goto-end', onGoToEnd);
    return () => {
      window.removeEventListener('sbraille:toggle-autoscroll', onToggleAutoScroll);
      window.removeEventListener('sbraille:goto-top', onGoToTop);
      window.removeEventListener('sbraille:goto-end', onGoToEnd);
    };
  }, [handleToggleAutoScroll, handleGoToTopOfDocument, handleGoToEndOfDocument]);

  // Auto-scroll Braille lines interval
  useEffect(() => {
    if (!autoScrollEnabled) return;
    const delayMs = Math.max(500, Math.round(autoScrollSpeedSec * 1000));
    const timer = setInterval(() => {
      const prevIdx = displayLineIdxRef.current;
      if (prevIdx >= displayLines.length - 1) {
        setAutoScrollEnabled(false);
        audioFeedback.playBoundaryBump();
        screenReader.announce('Reached end of document. Auto-scroll stopped.', 'polite');
        return;
      }
      const nextIdx = prevIdx + 1;
      displayLineIdxRef.current = nextIdx;
      setDisplayLineIdx(nextIdx);
      const prevPageNum = displayLines[prevIdx]?.pageNumber;
      const nextPageNum = displayLines[nextIdx]?.pageNumber;
      if (displaySource === 'embosser-layout' && nextPageNum && nextPageNum !== prevPageNum) {
        onPageChange(nextPageNum);
        audioFeedback.playPageTurn();
      } else {
        audioFeedback.playDotClick(4);
      }
      announceDisplayLine(nextIdx);
    }, delayMs);

    return () => clearInterval(timer);
  }, [autoScrollEnabled, autoScrollSpeedSec, displayLines, displaySource, onPageChange, announceDisplayLine]);

  const handleToggleTactilePins = () => {
    const next = !tactilePinMode;
    setTactilePinMode(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sbraille_tactile_pin_mode', String(next));
    }
    screenReader.announce(
      next
        ? 'Tactile raised-pin SVG cell rendering enabled for touch screen clarity'
        : 'Unicode Braille font rendering enabled',
      'polite'
    );
  };

  const handleChangeDisplaySource = (nextSource: BrailleDisplaySource) => {
    if (onUpdateBrailleDisplayConfig) {
      onUpdateBrailleDisplayConfig({
        ...effectiveDisplayConfig,
        displaySource: nextSource
      });
    }
  };

  const handleCellSelect = (char: string, line: number, col: number) => {
    const desc = describeCellForTable(char, tableId);
    setInspectedCell({ char, line, col, desc });
    audioFeedback.playDotClick(2);
    const mask = asciiCharToMask(char);
    const dots = maskToDotList(mask);
    screenReader.announce(dots.length > 0 ? `Dots ${dots.join(' ')}` : 'Blank cell', 'polite');
    if (onCellClick) onCellClick(char, line, col);
  };

  const scrollDisplayToTop = () => {
    if (displayScrollRef.current) {
      displayScrollRef.current.scrollTop = 0;
    }
  };

  const handlePrevPage = () => {
    if (effectiveCurrentPage > 1) {
      const p = effectiveCurrentPage - 1;
      onPageChange(p);
      scrollDisplayToTop();
      audioFeedback.playPageTurn();
      screenReader.announce(`Turned to page ${p} of ${book.totalPages}`, 'assertive');
    }
  };

  const handleNextPage = () => {
    if (limitEmbossingDisplayToFirstPage && book.totalPages > 1) {
      audioFeedback.playBoundaryBump();
      triggerEmbossingDisplayProPrompt();
      return;
    }
    if (effectiveCurrentPage < book.totalPages) {
      const p = effectiveCurrentPage + 1;
      onPageChange(p);
      scrollDisplayToTop();
      audioFeedback.playPageTurn();
      screenReader.announce(`Turned to page ${p} of ${book.totalPages}`, 'assertive');
    }
  };

  const brailleFontSizeClass =
    extraLargeBrailleBar || settings.appearance?.brailleSize === 'xlarge'
      ? 'text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.55]'
      : settings.appearance?.brailleSize === 'large'
      ? 'text-2xl sm:text-3xl lg:text-[2.2rem] leading-[1.55]'
      : 'text-xl sm:text-2xl lg:text-[1.95rem] leading-[1.6]';

  const highContrast = settings.appearance?.highContrastDots === true;
  const showRuler = settings.appearance?.showLineRuler !== false;
  const stripLeadingMargin = useCallback((text: string, marginCells: number): string => {
    if (!text || marginCells <= 0) return text;
    let i = 0;
    while (i < marginCells && i < text.length && (text[i] === ' ' || text[i] === '\u2800')) {
      i++;
    }
    return i === marginCells ? text.slice(i) : text;
  }, []);

  // Only show lines up to the last non-empty line on the current page (like a real sheet that grows as you type)
  const visibleBrailleLineCount = useMemo(() => {
    const unicodeRows = activePageData?.unicodeLines || [];
    const asciiRows = activePageData?.lines || [];
    let lastNonEmpty = -1;
    const total = Math.max(unicodeRows.length, asciiRows.length);
    for (let i = 0; i < total; i++) {
      const strippedUnicode = stripLeadingMargin(unicodeRows[i] || '', settings.margins.left).replace(/[\u2800\s]+$/g, '');
      const strippedAscii = stripLeadingMargin(asciiRows[i] || '', settings.margins.left).replace(/\s+$/g, '');
      if (strippedUnicode.length > 0 || strippedAscii.length > 0) {
        lastNonEmpty = i;
      }
    }
    return Math.max(1, lastNonEmpty + 1);
  }, [activePageData, settings.margins.left, stripLeadingMargin]);

  const visiblePrintLineCount = useMemo(() => {
    const printRows = activePageData?.printLines || [];
    const asciiRows = activePageData?.lines || [];
    let lastNonEmpty = -1;
    const total = Math.max(printRows.length, asciiRows.length);
    for (let i = 0; i < total; i++) {
      const cleanPrint = (printRows[i] || '').replace(/\s+$/, '');
      const cleanAscii = stripLeadingMargin(asciiRows[i] || '', settings.margins.left).replace(/\s+$/g, '');
      if (cleanPrint.trim().length > 0 || cleanAscii.length > 0) {
        lastNonEmpty = i;
      }
    }
    return Math.max(1, lastNonEmpty + 1);
  }, [activePageData, settings.margins.left, stripLeadingMargin]);

  // Auto-scroll page sheet downward when content grows on the active page; keep manual page switches at top
  useEffect(() => {
    const currentCount = mode === 'print' ? visiblePrintLineCount : visibleBrailleLineCount;
    if (prevEffectivePageRef.current === effectiveCurrentPage && currentCount > prevVisibleLineCountRef.current) {
      if (displayScrollRef.current && (mode === 'book-pages' || mode === 'print')) {
        displayScrollRef.current.scrollTop = displayScrollRef.current.scrollHeight;
      }
    } else if (prevEffectivePageRef.current !== effectiveCurrentPage) {
      if (displayScrollRef.current) {
        displayScrollRef.current.scrollTop = 0;
      }
    }
    prevEffectivePageRef.current = effectiveCurrentPage;
    prevVisibleLineCountRef.current = currentCount;
  }, [effectiveCurrentPage, visibleBrailleLineCount, visiblePrintLineCount, mode]);

  // Compute cursor column relative to current wrapped segment when in display-model mode
  const activeRelativeCursorCol =
    displaySource === 'display-model'
      ? ((Math.max(0, activeCursorCol - 1)) % Math.max(1, stripLayout.contentCells)) + 1
      : activeCursorCol;

  const activeEmbossedLineInPage =
    displaySource === 'embosser-layout' && displayLines[displayLineIdx]?.pageNumber === currentPage
      ? displayLines[displayLineIdx].lineInPage - 1
      : -1;

  // Default inspected cell for 6-Dot Cell Inspector so it always displays raised 6-dot geometry immediately
  const activeInspectedCell = useMemo(() => {
    if (inspectedCell) return inspectedCell;
    const asciiLines = effectiveRawAscii.split('\n');
    const targetLineIdx = Math.min(Math.max(0, activeCursorLine - 1), Math.max(0, asciiLines.length - 1));
    const targetLine = asciiLines[targetLineIdx] || '';
    let targetColIdx = Math.min(Math.max(0, activeCursorCol - 1), Math.max(0, targetLine.length - 1));
    let ch = targetLine[targetColIdx] || '';
    if (!ch || ch === ' ') {
      const nonBlankInLine = Array.from(targetLine).findIndex(c => c !== ' ');
      if (nonBlankInLine >= 0) {
        targetColIdx = nonBlankInLine;
        ch = targetLine[nonBlankInLine];
      } else {
        for (let l = 0; l < asciiLines.length; l++) {
          const nb = Array.from(asciiLines[l]).findIndex(c => c !== ' ');
          if (nb >= 0) {
            return {
              char: asciiLines[l][nb],
              line: l,
              col: nb,
              desc: describeCellForTable(asciiLines[l][nb], effectiveCodeTableId || tableId)
            };
          }
        }
        ch = ' ';
      }
    }
    return {
      char: ch,
      line: targetLineIdx,
      col: targetColIdx,
      desc: describeCellForTable(ch, effectiveCodeTableId || tableId)
    };
  }, [inspectedCell, effectiveRawAscii, activeCursorLine, activeCursorCol, effectiveCodeTableId, tableId]);

  const DISPLAY_MODE_TABS: { id: DisplayMode; label: string; shortcut: string }[] = [
    { id: 'book-pages', label: 'Braille Page Layout', shortcut: 'Alt+1' },
    { id: 'print', label: 'Print Display', shortcut: 'Alt+2' },
    { id: 'dots', label: 'Braille Dots', shortcut: 'Alt+3' },
    { id: 'ascii', label: 'ASCII BRF + Dots', shortcut: 'Alt+4' },
    { id: 'dual', label: 'Dual Print & Braille', shortcut: 'Alt+5' },
    { id: 'grid', label: '6-Dot Cell Inspector', shortcut: 'Alt+6' },
    { id: 'unformatted', label: 'Continuous Stream', shortcut: 'Alt+7' }
  ];

  const hasHeaderTextOrTopPageNum =
    (settings.header.location !== 'none' && settings.header.text.trim().length > 0) ||
    (settings.pageNumber.type !== 'none' &&
      (settings.pageNumber.location === 'top-right' || settings.pageNumber.location === 'top-left'));
  const hasFooterTextOrBottomPageNum =
    (settings.footer.location !== 'none' && settings.footer.text.trim().length > 0) ||
    (settings.pageNumber.type !== 'none' &&
      (settings.pageNumber.location === 'bottom-right' ||
        settings.pageNumber.location === 'bottom-center' ||
        settings.pageNumber.location === 'bottom-left'));
  const computedContentLines = Math.max(
    5,
    settings.linesPerPage - (hasHeaderTextOrTopPageNum ? 1 : 0) - (hasFooterTextOrBottomPageNum ? 1 : 0)
  );
  const printFontSizeClass =
    settings.appearance?.brailleSize === 'xlarge'
      ? 'text-xl sm:text-2xl leading-loose'
      : settings.appearance?.brailleSize === 'large'
      ? 'text-lg sm:text-xl leading-relaxed'
      : 'text-base sm:text-lg leading-relaxed';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Optional Full Document Preview (Single unified display — Braille Page Layout by default) */}
      {showPagePreview && !personalUseSingleLineMode && (
        <div
          id="sbraille-display-region"
          tabIndex={-1}
          aria-label="Document Display Region"
          className="flex-1 min-h-0 flex flex-col bg-slate-950 text-slate-100 rounded-md overflow-hidden border border-slate-600 focus:outline-none"
        >
          {/* Single Ultra-Compact Display Header Bar (Replaces multi-row tab strip + duplicate page info bar) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 bg-slate-900 border-b border-slate-700 shrink-0 min-h-[34px]">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              {onChangeMode ? (
                <select
                  value={mode}
                  onChange={(e) => onChangeMode(e.target.value as DisplayMode)}
                  aria-label="Display view format (Alt + 1 to Alt + 7)"
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded px-2 py-0.5 text-xs font-bold text-white min-h-[26px] cursor-pointer focus:border-amber-400"
                >
                  {DISPLAY_MODE_TABS.map(tab => (
                    <option key={tab.id} value={tab.id}>
                      {tab.label} ({tab.shortcut})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-bold text-white">Braille Page Layout</span>
              )}
              <span className="text-[11px] sm:text-xs text-slate-300 tabular-nums hidden sm:inline truncate">
                {computedContentLines} content
                {hasHeaderTextOrTopPageNum ? ' + 1 header' : ''} ({settings.linesPerPage} lines) · {settings.charsPerLine} cells
                {settings.margins.left > 0 ? ` · ${settings.margins.left}-cell left margin hidden` : ''}
              </span>
            </div>

            {tactileFigures.length > 0 && currentTactileFigure && (
              <div
                className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/40 text-amber-200 text-[11px] font-semibold"
                role="region"
                aria-label="Tactile figures navigation"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => jumpToTactileFigure(safeFigureIdx - 1)}
                  aria-label="Jump to previous tactile figure"
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 cursor-pointer min-h-[24px]"
                >
                  Prev
                </button>
                <span className="tabular-nums whitespace-nowrap">
                  Fig {currentTactileFigure.figureNumber} ({safeFigureIdx + 1}/{tactileFigures.length}) · P{currentTactileFigure.pageNumber}
                </span>
                <button
                  type="button"
                  onClick={() => jumpToTactileFigure(safeFigureIdx + 1)}
                  aria-label="Jump to next tactile figure"
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 cursor-pointer min-h-[24px]"
                >
                  Next
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1">
                <label htmlFor="sbraille-page-jump" className="text-[11px] text-slate-300 hidden md:inline">
                  Page
                </label>
                <input
                  id="sbraille-page-jump"
                  type="number"
                  min="1"
                  max={limitEmbossingDisplayToFirstPage ? 1 : book.totalPages}
                  value={effectiveCurrentPage}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (limitEmbossingDisplayToFirstPage && val > 1) {
                      audioFeedback.playBoundaryBump();
                      triggerEmbossingDisplayProPrompt();
                      return;
                    }
                    if (val >= 1 && val <= book.totalPages) {
                      onPageChange(val);
                      scrollDisplayToTop();
                      audioFeedback.playPageTurn();
                    }
                  }}
                  className="w-11 text-center bg-slate-950 border border-slate-600 rounded py-0.5 text-xs font-mono font-bold text-amber-300 min-h-[26px] tabular-nums"
                  aria-label={
                    limitEmbossingDisplayToFirstPage
                      ? 'Page 1 preview on Free Personal Edition'
                      : 'Jump to page number'
                  }
                />
                <span className="text-[11px] text-slate-300 font-mono tabular-nums">/ {book.totalPages}</span>
              </div>

              <button
                type="button"
                onClick={handleToggleTactilePins}
                aria-pressed={tactilePinMode}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition min-h-[26px] cursor-pointer whitespace-nowrap ${
                  tactilePinMode
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                }`}
                title="Switch between Unicode Braille dots and 6-dot tactile pin graphics"
              >
                {tactilePinMode ? '6-Dot Pins' : 'Bold Dots'}
              </button>
            </div>
          </div>

          {/* Free Plan First-Page-Only Embossing Display Notice */}
          {limitEmbossingDisplayToFirstPage && book.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1 bg-amber-950/35 border-b border-amber-500/30 text-xs shrink-0">
              <div className="flex items-center gap-2 text-amber-100">
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  Page 1 preview of <strong className="text-white tabular-nums">{book.totalPages}</strong> on Free Edition.
                </span>
              </div>
              <button
                type="button"
                onClick={triggerEmbossingDisplayProPrompt}
                className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Unlock All Pages
              </button>
            </div>
          )}

          {/* PROMINENT PREVIOUS PAGE BUTTON — ALWAYS AVAILABLE ABOVE THE DISPLAY */}
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={effectiveCurrentPage <= 1}
            className={`w-full px-3 py-1 border-b transition-colors flex items-center justify-center gap-1.5 font-bold text-xs sm:text-sm min-h-[34px] shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300 ${
              effectiveCurrentPage > 1
                ? 'bg-sky-950 hover:bg-sky-900 border-sky-500/70 text-sky-100 cursor-pointer'
                : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
            aria-label={`Previous Page (currently Page ${effectiveCurrentPage} of ${book.totalPages})`}
            title="Previous Page (Ctrl + PageUp or Alt + Left Arrow)"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Previous Page</span>
            <span className="text-xs font-mono opacity-85 tabular-nums">
              (Page {effectiveCurrentPage} of {book.totalPages})
            </span>
          </button>

          {/* 0. PRINT DISPLAY MODE (Low-Vision Readable, Left Margin Hidden on Screen) */}
          {mode === 'print' && (
            <div className="flex flex-col flex-1 min-h-0 overflow-hidden" role="region" aria-label="Print Display">
              <div
                ref={displayScrollRef}
                className="flex-1 min-h-0 overflow-auto p-1.5 sm:p-2.5 bg-slate-950 flex justify-center items-start"
              >
                <div
                  className={`braille-page-surface w-full border-2 rounded-lg px-3 sm:px-6 py-3 sm:py-4 shadow-lg ${
                    highContrast ? 'border-yellow-400' : ''
                  }`}
                >
                  <div className={`font-sans select-text space-y-1.5 ${printFontSizeClass}`}>
                    {(() => {
                      const rawPrintRows = (activePageData?.printLines || []).slice(0, visiblePrintLineCount);
                      const rawAsciiRows = (activePageData?.lines || []).slice(0, visiblePrintLineCount);
                      const hasHeaderRow = hasHeaderTextOrTopPageNum;
                      const headerRowIdx = Math.max(0, settings.margins.top);
                      const footerRowIdx = settings.linesPerPage + Math.max(0, settings.margins.top) - 1;
                      const suppressFirst = effectiveCurrentPage === 1 && settings.header.suppressFirstPage;

                      return rawPrintRows.map((rawLine, lineIdx) => {
                        // Left margin is already stripped from printLines for clean reading
                        const cleanLine = rawLine.replace(/\s+$/, '');
                        const isHeader = hasHeaderRow && lineIdx === headerRowIdx;
                        const isFooter = hasFooterTextOrBottomPageNum && lineIdx === footerRowIdx;

                        if (isHeader) {
                          const headerLeft = suppressFirst ? '' : settings.header.text.trim();
                          const pageNumLabel =
                            settings.pageNumber.type !== 'none'
                              ? settings.pageNumber.type === 'print-reference'
                                ? `p.${activePageData.pageNumber}`
                                : `Page ${activePageData.pageNumber}`
                              : '';
                          return (
                            <div
                              key={lineIdx}
                              className={`flex items-center justify-between gap-4 border-b-2 pb-2 mb-2 font-bold ${
                                highContrast
                                  ? 'border-yellow-400 text-yellow-300'
                                  : 'border-amber-400/60 text-amber-300'
                              }`}
                            >
                              {showRuler && (
                                <span className="w-7 text-xs font-mono text-slate-400 select-none shrink-0 tabular-nums" aria-hidden="true">
                                  {(lineIdx + 1).toString().padStart(2, '0')}
                                </span>
                              )}
                              <span className="flex-1 truncate" dir="auto">
                                {settings.pageNumber.location === 'top-left' ? pageNumLabel : headerLeft}
                              </span>
                              <span className="shrink-0 font-mono tabular-nums">
                                {settings.pageNumber.location === 'top-left' ? headerLeft : pageNumLabel}
                              </span>
                            </div>
                          );
                        }

                        // Skip completely empty trailing margin padding beyond actual text when page has no text
                        const hasSourceContent =
                          cleanLine.trim().length > 0 || (rawAsciiRows[lineIdx] || '').trim().length > 0;

                        return (
                          <div
                            key={lineIdx}
                            className={`flex items-baseline gap-3 rounded-md px-1.5 py-0.5 ${
                              isFooter
                                ? 'border-t-2 border-slate-700 pt-2 mt-2 text-sky-300 font-bold'
                                : 'hover:bg-slate-800/50'
                            }`}
                          >
                            {showRuler && (
                              <span
                                className="w-7 text-xs font-mono text-slate-400 select-none shrink-0 tabular-nums"
                                aria-hidden="true"
                              >
                                {(lineIdx + 1).toString().padStart(2, '0')}
                              </span>
                            )}
                            <span
                              className={`flex-1 whitespace-pre-wrap break-words tracking-wide ${
                                hasSourceContent ? '' : 'text-slate-700 select-none'
                              }`}
                              dir="auto"
                            >
                              {cleanLine.trim().length > 0 ? cleanLine : '\u00A0'}
                            </span>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {settings.margins.left > 0 && (
                    <p className="mt-4 pt-2 border-t border-slate-700/70 text-xs text-slate-400 text-center">
                      Left margin ({settings.margins.left} cells) is hidden on screen for easier reading and automatically included when you save, export, or emboss.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 1. Braille Page Layout (Default — Ultra-Crisp Low-Vision Braille Dots on Full-Width Paper, Left Margin Hidden on Screen) */}
          {mode === 'book-pages' && (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden" role="region" aria-label="Braille Page Layout">
          {/* Clean Full-Width Braille Paper Viewport (Left Margin Hidden on Screen for Easier Reading) */}
          <div ref={displayScrollRef} className="flex-1 min-h-0 overflow-auto p-1.5 sm:p-2.5 bg-slate-950 flex justify-center items-start">
            <div
              className={`braille-page-surface w-full border-2 rounded-lg px-3 sm:px-5 py-2.5 sm:py-3.5 shadow-lg relative ${
                highContrast ? 'border-yellow-400' : ''
              }`}
            >
              <div className={`font-mono select-text space-y-0.5 ${brailleFontSizeClass}`}>
                {(activePageData?.unicodeLines || []).slice(0, visibleBrailleLineCount).map((rawLine, lineIdx) => {
                  const headerRowIdx = Math.max(0, settings.margins.top);
                  const footerRowIdx = settings.linesPerPage + Math.max(0, settings.margins.top) - 1;
                  const isHeader = hasHeaderTextOrTopPageNum && lineIdx === headerRowIdx;
                  const isFooter = hasFooterTextOrBottomPageNum && lineIdx === footerRowIdx;
                  const line = stripLeadingMargin(rawLine, settings.margins.left).replace(/[\u2800\s]+$/g, '');
                  const asciiLine = stripLeadingMargin(activePageData.lines[lineIdx] || '', settings.margins.left).replace(/\s+$/g, '');
                  const isActiveOnDisplay = lineIdx === activeEmbossedLineInPage;
                  const isEvenRow = lineIdx % 2 === 1;

                  return (
                    <div
                      key={lineIdx}
                      onClick={() => {
                        if (displaySource === 'embosser-layout') {
                          const targetIdx = displayLines.findIndex(
                            item => item.pageNumber === currentPage && item.lineInPage === lineIdx + 1
                          );
                          if (targetIdx >= 0) setDisplayLineIdx(targetIdx);
                        }
                      }}
                      className={`braille-line-row flex items-center rounded px-2 py-0.5 transition ${
                        isActiveOnDisplay
                          ? 'braille-line-active'
                          : isEvenRow
                          ? 'braille-line-even'
                          : ''
                      } ${
                        isHeader
                          ? 'font-bold border-b-2 border-slate-500/60 pb-1.5 mb-1.5'
                          : isFooter
                          ? 'border-t-2 border-slate-500/60 pt-1.5 mt-1.5'
                          : ''
                      }`}
                    >
                      {showRuler && (
                        <span
                          className={`w-7 sm:w-8 text-xs sm:text-sm font-mono font-bold select-none shrink-0 tabular-nums mr-1.5 ${
                            isActiveOnDisplay ? 'text-amber-400' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        >
                          {(lineIdx + 1).toString().padStart(2, '0')}
                        </span>
                      )}

                      {tactilePinMode ? (
                        <div className="flex-1 min-w-0">
                          <span className="sr-only">{line || '\u00A0'}</span>
                          <div className="flex items-center gap-1 overflow-x-auto py-0.5" aria-hidden="true">
                            {asciiLine.trim().length === 0 ? (
                              <span className="select-none">{'\u00A0'}</span>
                            ) : (
                              Array.from(asciiLine).map((ch, cellIdx) => (
                                <span
                                  key={cellIdx}
                                  onClick={() => handleCellSelect(ch, lineIdx, cellIdx)}
                                  className="p-0.5 rounded hover:bg-amber-500/20 transition shrink-0 cursor-pointer"
                                >
                                  <TactileBrailleCell char={ch} size={extraLargeBrailleBar ? 'sm' : 'xs'} highContrast={highContrast} />
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="braille-page-dots whitespace-pre overflow-x-auto min-h-[1.35em] flex-1">
                          {line.length === 0 ? (
                            <span className="select-none">{'\u00A0'}</span>
                          ) : (
                            line
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Unicode Braille Dots View */}
      {mode === 'dots' && (
        <div className="flex-1 overflow-auto p-3 sm:p-6" role="region" aria-label="Unicode Braille Dots View">
          <div className="max-w-4xl mx-auto space-y-2 font-mono text-base sm:text-xl leading-relaxed">
            {embossingPreviewUnicode.split('\n').map((line, idx) => {
              const asciiLine = embossingPreviewAscii.split('\n')[idx] || '';
              return (
                <div key={idx} className="flex items-center gap-2 group hover:bg-slate-900 rounded-lg px-2 py-1 transition">
                  <span className="w-8 text-xs text-slate-400 select-none shrink-0 tabular-nums" aria-hidden="true">
                    {idx + 1}
                  </span>
                  {tactilePinMode ? (
                    <div className="flex-1 min-w-0">
                      <span className="sr-only">{line || '⠀'}</span>
                      <div className="flex flex-wrap items-center gap-1 py-0.5" aria-hidden="true">
                        {Array.from(asciiLine || ' ').map((ch, cellIdx) => (
                          <span
                            key={cellIdx}
                            onClick={() => handleCellSelect(ch, idx, cellIdx)}
                            className="p-0.5 rounded hover:bg-amber-500/20 transition cursor-pointer"
                          >
                            <TactileBrailleCell char={ch} size="xs" highContrast={highContrast} />
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <span className={`braille-font tracking-widest whitespace-pre-wrap break-words ${highContrast ? 'text-yellow-300' : 'text-amber-300'}`}>
                      {line || '⠀'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Monospace ASCII Braille + Live Dots View */}
      {mode === 'ascii' && (
        <div className="flex-1 overflow-auto p-3 sm:p-6" role="region" aria-label="ASCII Braille BRF and Dots View">
          <div className="max-w-4xl mx-auto space-y-2 font-mono text-sm sm:text-base leading-relaxed">
            <div className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 text-xs text-slate-300 mb-3">
              Standard ASCII Braille (.BRF) synchronized line-by-line with live raised Unicode Braille dots (<span className="braille-font text-amber-300">⠁⠃⠉</span>).
            </div>
            {embossingPreviewAscii.split('\n').map((line, idx) => {
              const unicodeLine = embossingPreviewUnicode.split('\n')[idx] || asciiToUnicode(line);
              return (
                <div key={idx} className="p-2.5 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="w-8 text-xs text-slate-400 select-none shrink-0 tabular-nums" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span className={`braille-font text-lg sm:text-xl tracking-widest whitespace-pre-wrap break-words ${highContrast ? 'text-yellow-300' : 'text-amber-300'}`}>
                      {unicodeLine || '⠀'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 pl-10">
                    <span className="text-emerald-300 font-mono tracking-wider whitespace-pre-wrap break-words">
                      {line || ' '}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Dual Print & Braille View */}
      {mode === 'dual' && (
        <div className="flex-1 overflow-auto p-3 sm:p-6" role="region" aria-label="Dual Print and Braille Interlinear View">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 text-xs text-slate-300">
              Interlinear View: Print text aligned directly above corresponding raised Braille dots (<span className="braille-font text-amber-300">⠁⠃⠉</span>) for proofreading.
            </div>

            {(() => {
              const printLines = embossingPreviewPrintText ? embossingPreviewPrintText.split('\n') : [];
              const brailleUnicodeLines = embossingPreviewUnicode.split('\n');
              const brailleAsciiLines = embossingPreviewAscii.split('\n');
              const lineCount = Math.max(printLines.length, brailleUnicodeLines.length, 1);

              return Array.from({ length: lineCount }, (_, idx) => {
                const asciiLine = brailleAsciiLines[idx] || '';
                const brailleLine = brailleUnicodeLines[idx] || asciiToUnicode(asciiLine);
                const rawPrintLine = printLines[idx] || '';
                const resolvedPrintLine =
                  rawPrintLine.trim().length > 0
                    ? rawPrintLine
                    : asciiLine.trim().length > 0
                    ? backTranslateBrailleToText(asciiLine, effectiveCodeTableId || tableId)
                    : '';

                return (
                  <div key={idx} className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1.5">
                    <div className="text-xs text-slate-400 font-semibold">Line {idx + 1}</div>
                    <div className="text-sm font-sans text-slate-200 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80" dir="auto">
                      {resolvedPrintLine || <span className="italic text-slate-500">Empty line</span>}
                    </div>
                    {tactilePinMode ? (
                      <div className="flex-1 min-w-0">
                        <span className="sr-only">{brailleLine || '⠀'}</span>
                        <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800 overflow-x-auto" aria-hidden="true">
                          {Array.from(asciiLine || ' ').map((ch, cellIdx) => (
                            <span
                              key={cellIdx}
                              onClick={() => handleCellSelect(ch, idx, cellIdx)}
                              className="p-0.5 rounded hover:bg-amber-500/20 transition cursor-pointer"
                            >
                              <TactileBrailleCell char={ch} size="xs" highContrast={highContrast} />
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className={`text-lg sm:text-xl font-mono braille-font tracking-widest bg-slate-950 p-2.5 rounded-lg border border-slate-800 overflow-x-auto whitespace-pre-wrap break-words ${highContrast ? 'text-yellow-300' : 'text-amber-400'}`}>
                        {brailleLine || '⠀'}
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* 5. 6-Dot Cell Inspector */}
      {mode === 'grid' && (
        <div className="flex-1 overflow-auto p-3 sm:p-6" role="region" aria-label="6-Dot Cell Inspector">
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-300">
              Tap any cell below to inspect its enlarged 6-dot tactile geometry, dot numbers (1 to 6), Unicode Braille dot glyph, and ASCII symbol.
            </div>

            {activeInspectedCell && (
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-xl flex flex-col items-center">
                <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 tabular-nums">
                  Active Cell: Line {activeInspectedCell.line + 1}, Column {activeInspectedCell.col + 1}
                </h3>

                {(() => {
                  const mask = asciiCharToMask(activeInspectedCell.char);
                  const dots = maskToDotList(mask);
                  const unicodeGlyph = asciiToUnicode(activeInspectedCell.char || ' ');

                  return (
                    <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
                      <div className="p-5 bg-slate-950 rounded-2xl border-2 border-slate-700 shadow-inner flex flex-col items-center gap-2">
                        <TactileBrailleCell mask={mask} size="lg" highContrast={highContrast} />
                        <span className="braille-font text-3xl text-amber-300 font-bold" aria-hidden="true">
                          {unicodeGlyph || '⠀'}
                        </span>
                      </div>

                      <div className="space-y-3 text-center sm:text-left">
                        <div>
                          <span className="text-xs text-slate-400">Braille Dots &amp; ASCII:</span>
                          <div className="text-2xl font-mono font-bold text-emerald-400 flex items-center justify-center sm:justify-start gap-3">
                            <span className="braille-font text-amber-300 text-3xl">{unicodeGlyph || '⠀'}</span>
                            <span>'{activeInspectedCell.char === ' ' ? 'Space' : activeInspectedCell.char}'</span>
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-slate-400">Raised Dots:</span>
                          <div className="text-lg font-mono font-semibold text-amber-400">
                            {dots.length > 0 ? `Dots ${dots.join('-')}` : 'None (Blank)'}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-slate-400">Screen Reader Description:</span>
                          <p className="text-xs text-slate-200 mt-0.5 max-w-xs">{activeInspectedCell.desc}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Touch Cell Stream (Tactile 6-Dot + Unicode Dots):
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {Array.from((effectiveRawAscii || ' ').slice(0, 240)).map((ch, i) => {
                  const glyph = asciiToUnicode(ch);
                  const isSelected =
                    activeInspectedCell &&
                    activeInspectedCell.col === i &&
                    activeInspectedCell.char === ch;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleCellSelect(ch, 0, i)}
                      className={`p-2 rounded-lg bg-slate-950 border transition min-h-[54px] min-w-[44px] flex flex-col items-center justify-center gap-1 ${
                        isSelected
                          ? 'border-amber-400 ring-1 ring-amber-400 bg-amber-500/10'
                          : 'border-slate-800 hover:border-amber-400'
                      }`}
                      aria-label={(() => {
                        const cellDots = maskToDotList(asciiCharToMask(ch));
                        return cellDots.length > 0 ? `Dots ${cellDots.join(' ')}` : 'Blank cell';
                      })()}
                    >
                      <TactileBrailleCell char={ch} size="xs" highContrast={highContrast} />
                      <span className="braille-font text-sm text-amber-300 leading-none" aria-hidden="true">
                        {glyph === ' ' ? '⠀' : glyph}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Unformatted Stream Mode (Live Unicode Braille Dots + Continuous BRF Stream) */}
      {mode === 'unformatted' && (
        <div className="flex-1 flex flex-col gap-3 p-3 sm:p-6 overflow-auto" role="region" aria-label="Unformatted Braille Stream Editor">
          <div className="p-3 bg-slate-900/80 border border-slate-700 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Continuous Raised Braille Dots Stream (⠁⠃⠉):
              </span>
              <span className="text-xs text-amber-400 font-mono tabular-nums">
                {embossingPreviewAscii.length} cells
              </span>
            </div>
            <div
              className={`braille-font text-lg sm:text-xl tracking-widest whitespace-pre-wrap break-words max-h-40 overflow-y-auto p-2.5 rounded-lg bg-slate-950 border border-slate-800 ${
                highContrast ? 'text-yellow-300' : 'text-amber-300'
              }`}
            >
              {embossingPreviewUnicode || '⠀'}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-[140px]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Continuous Unformatted ASCII Stream (.BRF):
              </span>
            </div>
            <textarea
              value={limitEmbossingDisplayToFirstPage && book.totalPages > 1 ? embossingPreviewAscii : rawAscii}
              readOnly={limitEmbossingDisplayToFirstPage && book.totalPages > 1}
              onChange={(e) => {
                if (limitEmbossingDisplayToFirstPage && book.totalPages > 1) {
                  triggerEmbossingDisplayProPrompt();
                  return;
                }
                if (onTextChange) onTextChange(e.target.value);
              }}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Type or paste Braille ASCII here..."
              className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl p-4 font-mono text-sm sm:text-base text-emerald-300 focus:border-amber-400 resize-none leading-relaxed select-text"
              aria-label="Continuous Unformatted Braille ASCII Editor"
            />
          </div>
        </div>
      )}

          {/* PROMINENT NEXT PAGE BUTTON — ALWAYS AVAILABLE BELOW THE DISPLAY */}
          <button
            type="button"
            onClick={handleNextPage}
            disabled={!limitEmbossingDisplayToFirstPage && effectiveCurrentPage >= book.totalPages}
            className={`w-full px-4 py-1.5 border-t transition-colors flex items-center justify-center gap-2 font-bold text-sm min-h-[38px] shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 ${
              limitEmbossingDisplayToFirstPage && book.totalPages > 1
                ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-500/70 text-amber-200 cursor-pointer'
                : effectiveCurrentPage < book.totalPages
                ? 'bg-emerald-950 hover:bg-emerald-900 border-emerald-500/70 text-emerald-100 cursor-pointer'
                : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
            aria-label={
              limitEmbossingDisplayToFirstPage && book.totalPages > 1
                ? 'Next Page — SBraille Pro feature'
                : `Next Page (currently Page ${effectiveCurrentPage} of ${book.totalPages})`
            }
            title={
              limitEmbossingDisplayToFirstPage && book.totalPages > 1
                ? 'Viewing Page 2+ requires SBraille Pro'
                : 'Next Page (Ctrl + PageDown or Alt + Right Arrow)'
            }
          >
            {limitEmbossingDisplayToFirstPage && book.totalPages > 1 ? (
              <>
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Next Page (Pro)</span>
              </>
            ) : (
              <>
                <span>Next Page</span>
                <span className="text-xs font-mono opacity-85 tabular-nums">
                  (Page {effectiveCurrentPage} of {book.totalPages})
                </span>
                <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}

      {/* SINGLE-LINE REFRESHABLE BRAILLE DISPLAY — SHOWN ONLY WHEN FULL PAGE PREVIEW IS OFF OR IN SINGLE-LINE MODE (never stacked below the page layout) */}
      {(!showPagePreview || personalUseSingleLineMode) && (
      <div id="sbraille-display-region" tabIndex={-1} aria-label="Single-Line Braille Display" className="shrink-0 focus:outline-none">
        <RefreshableBrailleHardwareStrip
          config={effectiveDisplayConfig}
          lines={displayLines}
          activeLineIndex={displayLineIdx}
          totalPages={book.totalPages}
          currentPage={effectiveCurrentPage}
          activeCursorCol={activeRelativeCursorCol}
          tableId={tableId}
          highContrast={highContrast}
          tactilePinMode={tactilePinMode}
          onToggleTactilePinMode={handleToggleTactilePins}
          onPrevLine={handlePrevDisplayLine}
          onNextLine={handleNextDisplayLine}
          onSelectLine={handleSelectDisplayLine}
          onGoToTop={handleGoToTopOfDocument}
          onGoToEnd={handleGoToEndOfDocument}
          autoScrollEnabled={autoScrollEnabled}
          onToggleAutoScroll={handleToggleAutoScroll}
          autoScrollSpeedSec={autoScrollSpeedSec}
          onChangeAutoScrollSpeed={handleChangeAutoScrollSpeed}
          onCellClick={handleCellSelect}
          onChangeDisplaySource={onUpdateBrailleDisplayConfig ? handleChangeDisplaySource : undefined}
          enableGlobalHotkeys={true}
          extraLarge={extraLargeBrailleBar}
          onToggleExtraLarge={onToggleExtraLargeBrailleBar}
          personalUseSingleLineMode={personalUseSingleLineMode}
          maxDisplayCellsLimit={maxDisplayCellsLimit}
          onRequestFullLicense={() => {
            if (onProFeatureBlocked) {
              onProFeatureBlocked(
                'Wide 40–80 Cell Braille Display & Pro Mode',
                'Refreshable Braille Displays above 32 cells and full multi-page Embossing Display Mode are part of our SBraille Pro plans. Explore our plans to pick whichever fits your desk or organization.'
              );
            } else {
              onRequestFullLicense?.();
            }
          }}
          inspectedSummary={
            inspectedCell
              ? `Cell ${inspectedCell.col + 1}: ${inspectedCell.desc}`
              : null
          }
        />
      </div>
      )}
    </div>
  );
};
