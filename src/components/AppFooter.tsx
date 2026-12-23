import React, { useState } from 'react';
import { LogOut, RefreshCw, Download, Loader2 } from 'lucide-react';
import { AppWindowId } from './Header';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { screenReader } from '../utils/screenReaderAssistant';

interface AppFooterProps {
  activeWindow: AppWindowId;
  hasActiveDocument: boolean;
  documentTitle: string;
  isExiting: boolean;
  onRequestExit: () => void;
}

interface FooterCopyrightUpdatesProps {
  align?: 'left' | 'center';
  compact?: boolean;
  className?: string;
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

/**
 * Shared accessible two-line footer block shown on every SBraille screen:
 * Line 1: © <current year> SBraille
 * Line 2: Last updated date & time + Check for Updates button
 */
export const FooterCopyrightUpdates: React.FC<FooterCopyrightUpdatesProps> = ({
  align = 'left',
  compact = false,
  className = '',
}) => {
  const {
    userLastUpdatedPKT,
    latestReleasePKT,
    updateStatus,
    needRefresh,
    checkForOfflineUpdate,
    applyOfflineUpdate,
  } = usePWAInstall();

  const [manualFeedback, setManualFeedback] = useState<string | null>(null);
  const currentYear = new Date().getFullYear();
  const displayLastUpdated =
    latestReleasePKT && latestReleasePKT !== 'Not yet recorded'
      ? latestReleasePKT
      : userLastUpdatedPKT;

  const isChecking = updateStatus === 'checking';
  const isUpdating = updateStatus === 'updating';
  const hasUpdate = needRefresh || updateStatus === 'update-available';

  const handleUpdateAction = async () => {
    setManualFeedback(null);
    if (hasUpdate) {
      screenReader.announce('Applying latest SBraille update and reloading.', 'assertive');
      await applyOfflineUpdate();
      return;
    }
    screenReader.announce('Checking for SBraille updates.', 'polite');
    const result = await checkForOfflineUpdate();
    const shortMsg =
      result.status === 'update-available'
        ? 'Update available! Press Apply Update & Reload.'
        : result.status === 'up-to-date'
        ? 'You are on the latest version.'
        : result.status === 'offline'
        ? 'Offline — using saved copy.'
        : 'Could not reach update server right now.';
    setManualFeedback(shortMsg);
    screenReader.announce(shortMsg, 'polite');
  };

  const alignClasses =
    align === 'center' ? 'items-center text-center' : 'items-start text-left';
  const rowJustify =
    align === 'center' ? 'justify-center' : 'justify-start';

  return (
    <div className={`flex flex-col gap-1 min-w-0 ${alignClasses} ${className}`}>
      {/* Line 1: Copyright symbol + SBraille + Current Year */}
      <p className={`${compact ? 'text-xs' : 'text-xs sm:text-sm'} font-bold text-slate-100 leading-snug`}>
        © {currentYear} SBraille
      </p>

      {/* Line 2: Last updated time & date + Check for Updates button */}
      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${rowJustify} ${
          compact ? 'text-[11px] sm:text-xs' : 'text-xs'
        } text-slate-300`}
      >
        <span className="tabular-nums">
          Last updated:{' '}
          <strong className="text-slate-100 font-semibold">{displayLastUpdated}</strong>
        </span>

        <button
          type="button"
          onClick={() => void handleUpdateAction()}
          disabled={isChecking || isUpdating}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg border font-bold transition whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            compact ? 'min-h-[34px] text-[11px]' : 'min-h-[38px] text-xs'
          } ${
            hasUpdate
              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400 text-emerald-100'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-amber-200'
          }`}
          aria-label={hasUpdate ? 'Apply update and reload SBraille' : 'Check for SBraille updates'}
        >
          {isChecking || isUpdating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : hasUpdate ? (
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isUpdating
              ? 'Updating...'
              : isChecking
              ? 'Checking...'
              : hasUpdate
              ? 'Apply Update & Reload'
              : 'Check for Updates'}
          </span>
        </button>

        {manualFeedback && (
          <span
            role="status"
            aria-live="polite"
            className="font-semibold text-emerald-300"
          >
            {manualFeedback}
          </span>
        )}
      </div>
    </div>
  );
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
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Left: Required 2-line Copyright + Last Updated & Check for Updates */}
        <div className="flex flex-col gap-0.5 min-w-0">
          <FooterCopyrightUpdates compact />
          <p className="sr-only">
            Current screen: {WINDOW_DISPLAY_NAMES[activeWindow]}
            {hasActiveDocument && activeWindow === 'workspace' && documentTitle ? ` — ${documentTitle}` : ''}
          </p>
        </div>

        {/* Right: Exit Button on Every Page */}
        <div className="flex items-center shrink-0 self-end sm:self-center">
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
