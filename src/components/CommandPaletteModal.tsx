import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Command, X } from 'lucide-react';
import { screenReader } from '../utils/screenReaderAssistant';

export interface CommandPaletteAction {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  keywords?: string;
  disabled?: boolean;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  actions: CommandPaletteAction[];
  onClose: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  actions,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    screenReader.announce('Command Palette opened. Type to search any SBraille command, use Arrow keys to browse, and press Enter to run.', 'polite');
    return () => {
      const target = restoreFocusRef.current;
      if (target && typeof target.focus === 'function') {
        window.setTimeout(() => target.focus(), 0);
      }
    };
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available = actions.filter((a) => !a.disabled);
    if (!q) return available;
    return available.filter((a) => {
      const hay = `${a.label} ${a.group} ${a.shortcut || ''} ${a.keywords || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-cmd-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  if (!isOpen) return null;

  const runAction = (action: CommandPaletteAction | undefined) => {
    if (!action || action.disabled) return;
    restoreFocusRef.current = null;
    onClose();
    window.setTimeout(() => action.onSelect(), 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex(filtered.length - 1);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      runAction(filtered[activeIndex]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sbraille-command-palette-title"
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-2xl overflow-hidden flex flex-col max-h-[76vh]">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-700 bg-slate-950">
          <h2
            id="sbraille-command-palette-title"
            className="text-sm font-extrabold text-amber-300 flex items-center gap-2"
          >
            <Command className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Quick Command Palette</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Command Palette (Escape)"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3 border-b border-slate-700 bg-slate-950/80">
          <label htmlFor="sbraille-command-search" className="sr-only">
            Search commands
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="sbraille-command-search"
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="sbraille-command-listbox"
              aria-activedescendant={
                filtered[activeIndex] ? `cmd-opt-${filtered[activeIndex].id}` : undefined
              }
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a command (e.g. Urdu, Emboss, Find, Bookmark, Go to Line, Wrap)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-600 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>
          <div
            role="status"
            aria-live="polite"
            className="mt-1.5 text-xs text-slate-400 tabular-nums"
          >
            {filtered.length} {filtered.length === 1 ? 'command' : 'commands'} found · Use Up/Down and Enter · Escape to close
          </div>
        </div>

        <div
          ref={listRef}
          id="sbraille-command-listbox"
          role="listbox"
          aria-label="Matching SBraille commands"
          className="overflow-y-auto py-1.5 flex-1"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-400">
              No matching commands found for “{query}”. Try another word.
            </div>
          ) : (
            filtered.map((action, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={action.id}
                  id={`cmd-opt-${action.id}`}
                  data-cmd-idx={idx}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => runAction(action)}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span className="min-w-0 flex items-center gap-2.5">
                    <span
                      className={`text-[11px] uppercase tracking-wider font-bold shrink-0 ${
                        isSelected ? 'text-slate-900' : 'text-amber-300'
                      }`}
                    >
                      {action.group}
                    </span>
                    <span className="text-sm truncate">{action.label}</span>
                  </span>
                  {action.shortcut && (
                    <span
                      className={`text-xs font-mono shrink-0 ${
                        isSelected ? 'text-slate-900 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {action.shortcut}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
