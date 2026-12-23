import React from 'react';
import { LogOut } from 'lucide-react';
import { AppWindowId } from './Header';

interface AppFooterProps {
  activeWindow: AppWindowId;
  hasActiveDocument: boolean;
  documentTitle: string;
  isExiting: boolean;
  onRequestExit: () => void;
}

const WINDOW_DISPLAY_NAMES: Record<AppWindowId, string> = {
  home: 'Start Menu',
  workspace: 'Braille Composer',
  reader: 'Reading Mode',
  tables: 'Braille Tables',
  settings: 'Settings',
  export: 'Save & Export',
  emboss: 'Direct Emboss',
  guide: 'User Guide',
};

export const AppFooter: React.FC<AppFooterProps> = ({
  activeWindow,
  hasActiveDocument,
  documentTitle,
  isExiting,
  onRequestExit,
}) => {
  return (
    <footer
      role="contentinfo"
      aria-label="SBraille Application Footer"
      className="bg-slate-900 border-t-2 border-slate-700 text-slate-200 shrink-0 z-30"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-3">
        {/* Left: Compact App Attribution & Current Page Context */}
        <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-slate-300">
          <span className="font-extrabold text-white whitespace-nowrap">SBraille v1.0</span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline text-slate-300 truncate">
            Made with love and care by <strong className="text-amber-300 font-semibold">Shahid Sohail Zafar</strong>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400 truncate">
            {WINDOW_DISPLAY_NAMES[activeWindow]}
            {hasActiveDocument && activeWindow === 'workspace' && documentTitle ? ` — ${documentTitle}` : ''}
          </span>
        </div>

        {/* Right: Exit Button on Every Page */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRequestExit}
            disabled={isExiting}
            aria-label="Exit"
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-50 border-2 border-rose-400 text-rose-100 text-sm font-extrabold transition min-h-[44px] whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
