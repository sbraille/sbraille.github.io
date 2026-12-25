import React, { useEffect, useRef, useState } from 'react';
import { X, PencilLine } from 'lucide-react';

interface RenameDocumentModalProps {
  isOpen: boolean;
  currentTitle: string;
  onRename: (nextTitle: string) => void;
  onClose: () => void;
}

export const RenameDocumentModal: React.FC<RenameDocumentModalProps> = ({
  isOpen,
  currentTitle,
  onRename,
  onClose,
}) => {
  const [value, setValue] = useState(currentTitle);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(currentTitle);
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
      return () => window.clearTimeout(t);
    }
  }, [isOpen, currentTitle]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().replace(/[<>:"/\\|?*]+/g, '_');
    if (!cleaned) return;
    onRename(cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-doc-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-slate-700 shadow-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="rename-doc-title" className="text-base font-extrabold text-white flex items-center gap-2">
            <PencilLine className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Rename Document</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel rename"
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="rename-doc-input" className="block text-xs font-semibold text-slate-200">
            Document name (used when saving and exporting .BRF files)
          </label>
          <input
            ref={inputRef}
            id="rename-doc-input"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={120}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 text-sm text-white placeholder-slate-400 focus:outline-none min-h-[44px]"
            placeholder="Untitled_Braille_Book"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs min-h-[40px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs min-h-[40px] cursor-pointer"
          >
            Save Name
          </button>
        </div>
      </form>
    </div>
  );
};
