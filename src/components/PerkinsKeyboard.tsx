import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ALL_64_BRAILLE_CELLS, dotListToMask, maskToAsciiChar, maskToUnicodeChar, describeCell } from '../utils/brailleCore';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import { PerkinsInputMode, PerkinsKeyLayout } from '../types/braille';
import { TactileBrailleCell } from './TactileBrailleCell';
import {
  Delete,
  CornerDownLeft,
  Space,
  RotateCcw,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Split,
  X,
  ChevronLeft,
  ChevronRight,
  Grid,
  Search
} from 'lucide-react';

interface PerkinsKeyboardProps {
  onInsertAscii: (char: string) => void;
  onBackspace: () => void;
  onNewLine: () => void;
  onMoveCursor?: (delta: number) => void;
  isOpen: boolean;
  onToggle: () => void;
  externalKeyboardEnabled?: boolean;
}

const KEY_LAYOUT_LABELS: Record<PerkinsKeyLayout, string> = {
  'standard-arc': 'Curved Keys',
  'natural-v': 'Angled Keys',
  'straight': 'Straight Row',
};

export const PerkinsKeyboard: React.FC<PerkinsKeyboardProps> = ({
  onInsertAscii,
  onBackspace,
  onNewLine,
  onMoveCursor,
  isOpen,
  onToggle,
  externalKeyboardEnabled = false
}) => {
  const [activeDots, setActiveDots] = useState<Set<number>>(new Set());
  const [inputMode, setInputMode] = useState<PerkinsInputMode>('accumulator');
  const [keyLayout, setKeyLayout] = useState<PerkinsKeyLayout>('standard-arc');
  const [eightDotMode, setEightDotMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(audioFeedback.isEnabled());
  const [showAllCells, setShowAllCells] = useState<boolean>(false);
  const [cellFilter, setCellFilter] = useState<string>('');

  // Keep sound toggle synced with Settings -> Voice & Sound
  useEffect(() => {
    setSoundEnabled(audioFeedback.isEnabled());
    return audioFeedback.subscribe(() => {
      setSoundEnabled(audioFeedback.isEnabled());
    });
  }, []);

  // Multi-touch tracking for direct-chord mode on Android touchscreens
  const currentTouchesRef = useRef<Map<number, number>>(new Map());
  const activeDotsRef = useRef<Set<number>>(new Set());

  const filteredCells = useMemo(() => {
    const q = cellFilter.trim().toLowerCase();
    if (!q) return ALL_64_BRAILLE_CELLS;
    return ALL_64_BRAILLE_CELLS.filter(
      item =>
        item.dotsLabel.toLowerCase().includes(q) ||
        item.ascii.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.unicode === q
    );
  }, [cellFilter]);

  const updateActiveDots = (updater: (prev: Set<number>) => Set<number>) => {
    setActiveDots(prev => {
      const next = updater(prev);
      activeDotsRef.current = next;
      return next;
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    audioFeedback.setEnabled(next);
    setSoundEnabled(next);
    screenReader.announce(`Key click sounds ${next ? 'turned on' : 'turned off'}`, 'polite');
  };

  const toggleDot = (dotNumber: number) => {
    screenReader.vibrate(20);
    audioFeedback.playDotClick(dotNumber);

    updateActiveDots(prev => {
      const next = new Set(prev);
      if (next.has(dotNumber)) {
        next.delete(dotNumber);
      } else {
        next.add(dotNumber);
      }
      return next;
    });
  };

  const commitChord = () => {
    const dotsToCommit = activeDotsRef.current.size > 0 ? activeDotsRef.current : activeDots;
    if (dotsToCommit.size === 0) {
      onInsertAscii(' ');
      screenReader.announceKey('Space');
      audioFeedback.playSpace();
      return;
    }

    const mask = dotListToMask(Array.from(dotsToCommit));
    const asciiChar = maskToAsciiChar(mask);
    const desc = describeCell(mask);

    onInsertAscii(asciiChar);
    audioFeedback.playEmbossStrike();
    screenReader.announceKey(asciiChar, desc);
    updateActiveDots(() => new Set());
  };

  const handleSpace = () => {
    onInsertAscii(' ');
    screenReader.announceKey('Space');
    audioFeedback.playSpace();
    updateActiveDots(() => new Set());
  };

  const handleBackspace = () => {
    if (activeDotsRef.current.size > 0) {
      updateActiveDots(() => new Set());
      audioFeedback.playBackspace();
      screenReader.announce('Reset selected dots', 'polite');
    } else {
      onBackspace();
      audioFeedback.playBackspace();
      screenReader.announceKey('Backspace');
    }
  };

  const handleNewLine = () => {
    onNewLine();
    screenReader.announceKey('New Line');
    audioFeedback.playCarriageReturn();
    updateActiveDots(() => new Set());
  };

  const handleQuickInsert = (asciiChar: string, label: string) => {
    onInsertAscii(asciiChar);
    audioFeedback.playEmbossStrike();
    screenReader.announceKey(label);
  };

  const handleDotTouchStart = (dot: number, e: React.TouchEvent) => {
    if (inputMode === 'direct-chord') {
      e.preventDefault();
      Array.from(e.changedTouches).forEach(touch => {
        currentTouchesRef.current.set(touch.identifier, dot);
      });
      updateActiveDots(prev => new Set(prev).add(dot));
      audioFeedback.playDotClick(dot);
      screenReader.vibrate(15);
    }
  };

  const handleDotTouchEnd = (_dot: number, e: React.TouchEvent) => {
    if (inputMode === 'direct-chord') {
      e.preventDefault();
      Array.from(e.changedTouches).forEach(touch => {
        currentTouchesRef.current.delete(touch.identifier);
      });

      if (currentTouchesRef.current.size === 0 && activeDotsRef.current.size > 0) {
        commitChord();
      }
    }
  };

  const handleDotTouchCancel = (e: React.TouchEvent) => {
    if (inputMode === 'direct-chord') {
      Array.from(e.changedTouches).forEach(touch => {
        currentTouchesRef.current.delete(touch.identifier);
      });
      if (currentTouchesRef.current.size === 0) {
        updateActiveDots(() => new Set());
      }
    }
  };

  // Fallback keyboard listener when HW FDS-JKL global toggle is OFF and focus is outside textarea/input
  useEffect(() => {
    if (!isOpen || externalKeyboardEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        (activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'SELECT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.isContentEditable ||
            activeEl.closest('[role="dialog"]'))) ||
        document.querySelector('[role="dialog"]') !== null
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'f') { toggleDot(1); e.preventDefault(); }
      else if (key === 'd') { toggleDot(2); e.preventDefault(); }
      else if (key === 's') { toggleDot(3); e.preventDefault(); }
      else if (key === 'j') { toggleDot(4); e.preventDefault(); }
      else if (key === 'k') { toggleDot(5); e.preventDefault(); }
      else if (key === 'l') { toggleDot(6); e.preventDefault(); }
      else if (key === 'a' && eightDotMode) { toggleDot(7); e.preventDefault(); }
      else if (key === ';' && eightDotMode) { toggleDot(8); e.preventDefault(); }
      else if (key === ' ') {
        e.preventDefault();
        if (activeDotsRef.current.size > 0) commitChord();
        else handleSpace();
      } else if (key === 'enter') {
        e.preventDefault();
        if (activeDotsRef.current.size > 0) commitChord();
        else handleNewLine();
      } else if (key === 'backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, externalKeyboardEnabled, eightDotMode, inputMode]);

  if (!isOpen) return null;

  const currentMask = dotListToMask(Array.from(activeDots));
  const currentAscii = maskToAsciiChar(currentMask);
  const currentUnicode = maskToUnicodeChar(currentMask);

  const renderDotButton = (dotNum: number, keyHint: string, arcClass: string = '') => {
    const isActive = activeDots.has(dotNum);
    return (
      <button
        key={dotNum}
        type="button"
        onClick={() => inputMode === 'accumulator' && toggleDot(dotNum)}
        onTouchStart={(e) => handleDotTouchStart(dotNum, e)}
        onTouchEnd={(e) => handleDotTouchEnd(dotNum, e)}
        onTouchCancel={handleDotTouchCancel}
        className={`flex flex-col items-center justify-center rounded-2xl p-2 sm:p-3 transition min-h-[76px] sm:min-h-[92px] border touch-manipulation select-none ${arcClass} ${
          isActive
            ? 'bg-amber-500 border-amber-200 text-slate-950 font-bold scale-[0.97] shadow-lg'
            : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
        }`}
        aria-pressed={isActive}
        aria-label={`Braille Dot ${dotNum}, keyboard key ${keyHint}${isActive ? ', selected' : ''}`}
      >
        <div
          className={`w-5 h-5 rounded-full mb-1 border-2 ${
            isActive ? 'bg-slate-950 border-slate-950' : 'bg-slate-900 border-amber-400/40'
          }`}
          aria-hidden="true"
        />
        <span className="text-xs sm:text-sm font-bold leading-tight">Dot {dotNum}</span>
        <span className={`text-[10px] font-mono ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
          Key {keyHint}
        </span>
      </button>
    );
  };

  return (
    <section
      className="shrink-0 bg-slate-900 border border-amber-500/40 rounded-2xl p-2.5 sm:p-3.5 text-slate-100 shadow-2xl max-h-[55vh] overflow-y-auto"
      aria-label="On-Screen Braille Perkins Keypad and All 64 Symbols Picker"
    >
      <div className="max-w-4xl mx-auto">
        {/* Top Control & Current Dot Preview Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
              <TactileBrailleCell mask={currentMask} size="sm" />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-400">
                  Selected Dots
                </span>
                <span className="text-xs text-slate-200 font-mono font-semibold tabular-nums">
                  {activeDots.size > 0
                    ? `${currentUnicode} · Dots ${Array.from(activeDots).sort((a, b) => a - b).join('-')} (Symbol ${currentAscii})`
                    : 'Choose dots, then tap Insert or Space'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !showAllCells;
                setShowAllCells(next);
                screenReader.announce(
                  next ? 'Opened All 64 Braille Dot Combinations picker' : 'Closed All 64 Braille Symbols picker',
                  'polite'
                );
              }}
              aria-expanded={showAllCells}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border transition flex items-center gap-1.5 min-h-[44px] ${
                showAllCells
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
              }`}
              aria-label="Browse and insert any of the 64 Braille dot combinations"
            >
              <Grid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All 64 Cells</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = inputMode === 'accumulator' ? 'direct-chord' : 'accumulator';
                setInputMode(next);
                screenReader.announce(
                  `Typing style changed to ${next === 'direct-chord' ? 'Hold Dots Together' : 'Tap Dots One by One'}`,
                  'assertive'
                );
              }}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5 min-h-[44px]"
              aria-label={`Change dot tapping style. Currently ${inputMode === 'accumulator' ? 'Tap Dots One by One' : 'Hold Dots Together'}`}
            >
              <Split className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{inputMode === 'accumulator' ? 'Tap One-by-One' : 'Hold Together'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = keyLayout === 'standard-arc' ? 'natural-v' : keyLayout === 'natural-v' ? 'straight' : 'standard-arc';
                setKeyLayout(next);
                screenReader.announce(`Key layout set to ${KEY_LAYOUT_LABELS[next]}`, 'polite');
              }}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5 min-h-[44px]"
              aria-label={`Change key arrangement. Currently ${KEY_LAYOUT_LABELS[keyLayout]}`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">{KEY_LAYOUT_LABELS[keyLayout]}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className={`p-2 rounded-lg border text-xs transition min-h-[44px] min-w-[44px] flex items-center justify-center ${
                soundEnabled
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
              aria-label={`Key click sounds ${soundEnabled ? 'on' : 'off'}`}
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
            </button>

            {activeDots.size > 0 && (
              <button
                type="button"
                onClick={() => updateActiveDots(() => new Set())}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1 min-h-[44px]"
                aria-label="Reset selected dots"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={commitChord}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition min-h-[44px] flex items-center gap-1.5 ${
                activeDots.size > 0
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
              }`}
              aria-label={activeDots.size > 0 ? 'Insert selected Braille cell' : 'Insert blank space'}
            >
              <span>{activeDots.size > 0 ? 'Insert Cell' : 'Insert Space'}</span>
            </button>

            <button
              type="button"
              onClick={onToggle}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close Perkins keypad"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Expandable Searchable All 64 Braille Dot Combinations Picker */}
        {showAllCells && (
          <div className="mb-3 p-3 bg-slate-950 border border-amber-500/40 rounded-xl space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-semibold text-amber-300">
                All 64 6-Dot Braille Combinations (Tap any cell to insert at cursor)
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={cellFilter}
                  onChange={e => setCellFilter(e.target.value)}
                  placeholder="Filter by dots (1-4-6, 5) or symbol..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none min-h-[40px]"
                  aria-label="Filter 64 Braille cells by dot numbers or symbol name"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-1.5 max-h-48 overflow-y-auto p-0.5">
              {filteredCells.map((cell) => (
                <button
                  key={cell.mask}
                  type="button"
                  onClick={() => handleQuickInsert(cell.ascii, `Dots ${cell.dotsLabel}, ${cell.desc}`)}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-400 transition flex flex-col items-center justify-center gap-0.5 min-h-[60px]"
                  aria-label={`Insert Dots ${cell.dotsLabel}. ${cell.desc}`}
                >
                  <span className="text-xl braille-font text-amber-300 leading-none">{cell.unicode}</span>
                  <span className="text-[11px] font-mono text-emerald-300 font-bold">
                    {cell.ascii === ' ' ? 'Space' : cell.ascii}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {cell.dotsLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Indicators, Prefixes, Punctuation & Cursor Navigation Strip */}
        <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-1 scrollbar-none" aria-label="Quick Braille prefixes and cursor movement">
          {onMoveCursor && (
            <>
              <button
                type="button"
                onClick={() => onMoveCursor(-1)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 border border-slate-700 shrink-0 min-h-[44px] flex items-center gap-1"
                aria-label="Move cursor one cell left"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Left</span>
              </button>
              <button
                type="button"
                onClick={() => onMoveCursor(1)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 border border-slate-700 shrink-0 min-h-[44px] flex items-center gap-1"
                aria-label="Move cursor one cell right"
              >
                <span>Right</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => handleQuickInsert('"', 'Dot 5 contraction sign')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-amber-300 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Dot 5 contraction prefix"
          >
            Dot 5 (⠐ ")
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('%', 'Dots 1 4 6')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-amber-300 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Dots 1 4 6, s h or percent"
          >
            1-4-6 (⠩ %)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('@', 'Dot 4')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-sky-300 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Dot 4"
          >
            Dot 4 (⠈ @)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('_', 'Dots 4 5 6')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-sky-300 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Dots 4 5 6"
          >
            4-5-6 (⠸ _)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('#', 'Number sign')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-amber-400 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Number sign, dots 3 4 5 6"
          >
            Num (⠼ #)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert(',', 'Capital sign')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-sky-400 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Capital sign, dot 6"
          >
            Cap (⠠ ,)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('4', 'Period')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Period, dots 2 5 6"
          >
            Period (⠲)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('1', 'Comma')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Comma, dot 2"
          >
            Comma (⠂)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('8', 'Question mark')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Question mark, dots 2 3 6"
          >
            Question (⠦)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('-', 'Hyphen')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert Hyphen, dots 3 6"
          >
            Hyphen (⠤)
          </button>
          <button
            type="button"
            onClick={() => handleQuickInsert('\x0C', 'New Page Break')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-400 border border-slate-700 shrink-0 min-h-[44px]"
            aria-label="Insert New Page Break"
          >
            Page Break
          </button>
        </div>

        {/* Perkins 6/8-Key Layout Grid */}
        <div
          className={`grid ${eightDotMode ? 'grid-cols-9' : 'grid-cols-7'} gap-1.5 sm:gap-2.5 max-w-3xl mx-auto pt-1`}
        >
          {eightDotMode && renderDotButton(7, 'A', '')}
          {renderDotButton(3, 'S', keyLayout === 'standard-arc' ? 'translate-y-1.5' : '')}
          {renderDotButton(2, 'D', keyLayout === 'standard-arc' ? '-translate-y-1' : '')}
          {renderDotButton(1, 'F', keyLayout === 'standard-arc' ? 'translate-y-0.5' : '')}

          <button
            type="button"
            onClick={commitChord}
            className="flex flex-col items-center justify-center rounded-2xl p-2 sm:p-3 bg-slate-800 hover:bg-slate-700 border-2 border-amber-500/45 text-amber-400 transition min-h-[76px] sm:min-h-[92px] active:scale-[0.97]"
            aria-label="Space bar: insert selected dots or insert a blank space"
          >
            <Space className="w-5 h-5 mb-1" aria-hidden="true" />
            <span className="text-xs font-bold text-white">Space</span>
            <span className="text-[10px] text-amber-400 font-semibold">Insert</span>
          </button>

          {renderDotButton(4, 'J', keyLayout === 'standard-arc' ? 'translate-y-0.5' : '')}
          {renderDotButton(5, 'K', keyLayout === 'standard-arc' ? '-translate-y-1' : '')}
          {renderDotButton(6, 'L', keyLayout === 'standard-arc' ? 'translate-y-1.5' : '')}
          {eightDotMode && renderDotButton(8, ';', '')}
        </div>

        {/* Bottom Editing Actions */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-3.5">
          <button
            type="button"
            onClick={handleBackspace}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 text-xs font-bold border border-slate-700 transition min-h-[44px]"
            aria-label="Delete previous cell"
          >
            <Delete className="w-4 h-4" aria-hidden="true" />
            <span>Backspace</span>
          </button>

          <button
            type="button"
            onClick={() => setEightDotMode(!eightDotMode)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition min-h-[44px] ${
              eightDotMode
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
            aria-pressed={eightDotMode}
          >
            <span>{eightDotMode ? '8-Dot Mode On' : '6-Dot Mode'}</span>
          </button>

          <button
            type="button"
            onClick={handleNewLine}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold border border-slate-700 transition min-h-[44px]"
            aria-label="Start a new line"
          >
            <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
            <span>New Line</span>
          </button>
        </div>
      </div>
    </section>
  );
};
