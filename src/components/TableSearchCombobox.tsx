import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X, Check, Layers, Sparkles, ChevronDown } from 'lucide-react';
import { LiblouisTableId, LiblouisTableMeta, TableCategory } from '../types/braille';
import { getAllAvailableTables, getTableMetaById } from '../utils/liblouisTables';
import { screenReader } from '../utils/screenReaderAssistant';

interface TableSearchComboboxProps {
  currentTableId: LiblouisTableId;
  onSelectTable: (tableId: LiblouisTableId) => void;
  compact?: boolean;
}

export const TableSearchCombobox: React.FC<TableSearchComboboxProps> = ({
  currentTableId,
  onSelectTable,
  compact = false
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const allTables = useMemo(() => getAllAvailableTables(), [isOpen]);

  const currentTable = useMemo(() => {
    return getTableMetaById(currentTableId);
  }, [currentTableId]);

  // Categories
  const categories: { id: string; label: string }[] = [
    { id: 'all', label: 'All (A–Z)' },
    { id: 'middle-east', label: 'Urdu & Middle East' },
    { id: 'english', label: 'English' },
    { id: 'european', label: 'European' },
    { id: 'asian', label: 'Asian' },
    { id: 'african', label: 'African' },
    { id: 'technical', label: 'Math & Tech' }
  ];

  // Filtered tables based on search and category (strictly alphabetical A -> Z)
  const filteredTables = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allTables.filter(t => {
      const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;

      return (
        t.name.toLowerCase().includes(q) ||
        t.language.toLowerCase().includes(q) ||
        t.grade.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [allTables, searchQuery, selectedCategory]);

  // Global Alt + T shortcut to toggle Liblouis Table Search anywhere
  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  // Compute non-clipped viewport position when opened and focus search input
  useEffect(() => {
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const vw = window.innerWidth;
      if (vw < 640) {
        setPopoverStyle({
          top: `${Math.min(rect.bottom + 6, 80)}px`,
          left: '8px',
          right: '8px',
          width: 'auto'
        });
      } else {
        const panelWidth = Math.min(480, vw - 24);
        const clampedLeft = Math.max(12, Math.min(rect.left, vw - panelWidth - 12));
        setPopoverStyle({
          top: `${rect.bottom + 8}px`,
          left: `${clampedLeft}px`,
          width: `${panelWidth}px`
        });
      }
    };

    if (isOpen) {
      updatePosition();
      window.addEventListener('resize', updatePosition);
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
        screenReader.announce(
          `Liblouis Table Search opened. ${allTables.length} tables available. Type to filter or use arrow keys.`,
          'polite'
        );
      }, 50);
    }

    return () => window.removeEventListener('resize', updatePosition);
  }, [isOpen]);

  // Announce search result count
  useEffect(() => {
    if (isOpen && searchQuery) {
      screenReader.announce(`${filteredTables.length} tables found for "${searchQuery}"`, 'polite');
    }
  }, [filteredTables.length, searchQuery, isOpen]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (table: LiblouisTableMeta) => {
    onSelectTable(table.id);
    setIsOpen(false);
    setSearchQuery('');
    screenReader.announce(`Switched to ${table.name}`, 'assertive');
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < filteredTables.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : filteredTables.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredTables[highlightedIndex]) {
        handleSelect(filteredTables[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div className="relative inline-block text-left" onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border transition min-h-[44px] ${
          isOpen
            ? 'bg-amber-500/20 border-amber-500 text-white shadow-sm ring-1 ring-amber-400'
            : 'bg-slate-950/80 hover:bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
        }`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Liblouis Table: ${currentTable.name}. Tap to search and change braille table (Alt + T)`}
        title="Search & Select Liblouis Braille Table (Alt + T)"
      >
        <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        <div className="flex flex-col text-left max-w-[130px] sm:max-w-[180px] md:max-w-[210px] truncate">
          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 leading-none">
            Table
          </span>
          <span className="text-xs font-semibold truncate text-slate-100">
            {currentTable.language} ({currentTable.grade.includes('Grade 2') || currentTable.grade.includes('Contracted') ? 'G2' : 'G1'})
          </span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${isOpen ? 'rotate-180 text-amber-400' : ''}`} aria-hidden="true" />
      </button>

      {/* Searchable Dropdown Modal / Popover */}
      {isOpen && (
        <div
          ref={dropdownRef}
          role="dialog"
          aria-modal="true"
          aria-label="Liblouis Braille Translation Tables Search"
          style={popoverStyle}
          className="fixed z-50 max-h-[82vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
        >
          {/* Search Header */}
          <div className="p-3 bg-slate-950/90 border-b border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                <span>Search {allTables.length} Liblouis Tables</span>
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                aria-label="Close table search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-amber-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder="Search by name, language (Urdu, UEB, French, Math)..."
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl pl-9 pr-9 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none min-h-[42px]"
                aria-label="Search braille tables by name or language"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-white rounded min-h-[28px] min-w-[28px] flex items-center justify-center"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Category Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
              {categories.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(c.id);
                    setHighlightedIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition min-h-[32px] ${
                    selectedCategory === c.id
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table List Results */}
          <div 
            className="flex-1 overflow-y-auto p-2 space-y-1 max-h-[340px]" 
            role="listbox" 
            aria-label="Matching braille tables"
          >
            {filteredTables.length === 0 ? (
              <div className="py-8 px-4 text-center text-slate-400 text-xs">
                No braille tables found matching "{searchQuery}". Try searching for <em>Urdu</em>, <em>UEB</em>, <em>Grade 2</em>, or <em>Math</em>.
              </div>
            ) : (
              filteredTables.map((table, idx) => {
                const isSelected = table.id === currentTableId;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={table.id}
                    role="option"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => handleSelect(table)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2 min-h-[48px] ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : isHighlighted
                        ? 'bg-slate-800 border-slate-600 text-slate-100'
                        : 'bg-slate-950/40 border-transparent text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs sm:text-sm truncate text-white">
                          {table.name}
                        </span>
                        {isSelected && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-slate-950">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                        <span className="text-amber-400/90 font-medium">{table.language}</span>
                        <span>•</span>
                        <span className="text-emerald-400">{table.grade}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                        {table.description}
                      </p>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Notice */}
          <div className="px-3 py-2 bg-slate-950/80 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Showing {filteredTables.length} of {allTables.length} tables (A–Z)</span>
            <span className="text-slate-400">Tip: Press <kbd className="text-amber-400 font-mono">Alt + T</kbd> to search anytime</span>
          </div>
        </div>
      )}
    </div>
  );
};
