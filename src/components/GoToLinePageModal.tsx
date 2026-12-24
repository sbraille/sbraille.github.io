import React, { useEffect, useRef, useState } from 'react';
import { Navigation, X } from 'lucide-react';
import { screenReader } from '../utils/screenReaderAssistant';

interface GoToLinePageModalProps {
  isOpen: boolean;
  totalLines: number;
  currentLine: number;
  totalPages: number;
  currentPage: number;
  onJumpToLine: (lineNumber: number) => void;
  onJumpToPage: (pageNumber: number) => void;
  onClose: () => void;
}

export const GoToLinePageModal: React.FC<GoToLinePageModalProps> = ({
  isOpen,
  totalLines,
  currentLine,
  totalPages,
  currentPage,
  onJumpToLine,
  onJumpToPage,
  onClose,
}) => {
  const [targetType, setTargetType] = useState<'line' | 'page'>('line');
  const [valueStr, setValueStr] = useState(String(currentLine || 1));
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTargetType('line');
    setValueStr(String(currentLine || 1));
    setErrorMsg('');
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    screenReader.announce(
      `Go to Line or Page. Document has ${totalLines} lines and ${totalPages} Braille pages.`,
      'polite'
    );
  }, [isOpen, currentLine, totalLines, totalPages]);

  if (!isOpen) return null;

  const maxAllowed = targetType === 'line' ? Math.max(1, totalLines) : Math.max(1, totalPages);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(valueStr.trim(), 10);
    if (!Number.isFinite(num) || num < 1 || num > maxAllowed) {
      const msg = `Please enter a valid ${targetType} number between 1 and ${maxAllowed}.`;
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (targetType === 'line') {
      onJumpToLine(num);
    } else {
      onJumpToPage(num);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sbraille-goto-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-700 bg-slate-950">
          <h2 id="sbraille-goto-title" className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
            <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Go to Line or Braille Page (Ctrl+G)</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Go to dialog"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div role="radiogroup" aria-label="Jump destination" className="grid grid-cols-2 gap-2">
            <button
              type="button"
              role="radio"
              aria-checked={targetType === 'line'}
              onClick={() => {
                setTargetType('line');
                setValueStr(String(currentLine || 1));
                setErrorMsg('');
                window.setTimeout(() => inputRef.current?.select(), 10);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                targetType === 'line'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              Editor Line (1–{Math.max(1, totalLines)})
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={targetType === 'page'}
              onClick={() => {
                setTargetType('page');
                setValueStr(String(currentPage || 1));
                setErrorMsg('');
                window.setTimeout(() => inputRef.current?.select(), 10);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                targetType === 'page'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              Braille Page (1–{Math.max(1, totalPages)})
            </button>
          </div>

          <div>
            <label htmlFor="sbraille-goto-input" className="block text-xs font-bold text-slate-200 mb-1.5">
              Enter {targetType === 'line' ? 'line' : 'Braille page'} number (1 to {maxAllowed}):
            </label>
            <input
              ref={inputRef}
              id="sbraille-goto-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxAllowed}
              value={valueStr}
              onChange={(e) => {
                setValueStr(e.target.value);
                setErrorMsg('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-600 text-white text-sm font-mono tabular-nums focus:outline-none focus:border-amber-400"
            />
          </div>

          {errorMsg && (
            <div role="alert" className="text-xs font-bold text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Go to {targetType === 'line' ? 'Line' : 'Page'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
