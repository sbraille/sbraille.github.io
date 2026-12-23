import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Download,
  FileCheck2,
  LogOut,
  Music,
  Printer,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Volume2,
  Loader2
} from 'lucide-react';

export type ExitActionPromptType =
  | 'embossing'
  | 'file-loading'
  | 'unsaved-settings'
  | 'active-document';

export interface ExitFlowState {
  stage: 'idle' | 'confirm-action' | 'playing-farewell' | 'exited';
  promptType?: ExitActionPromptType;
  voiceLabel?: string;
  musicTitle?: string;
  script?: string;
}

interface ExitFlowOverlayProps {
  exitState: ExitFlowState;
  documentTitle: string;
  documentCellCount: number;
  documentWordCount: number;
  editorMode: 'print' | 'braille';
  saveStatus: 'saved' | 'saving' | 'ready';
  fileLoadName?: string;
  onCancelExit: () => void;
  // Embossing prompt actions
  onAbortEmbossAndContinue: () => void;
  // File import prompt actions
  onAbortFileLoadAndContinue: () => void;
  // Settings prompt actions
  onSaveSettingsAndContinue: () => void;
  onDiscardSettingsAndContinue: () => void;
  // Document prompt actions
  onExportDocumentFirst: () => void;
  onSaveDraftAndExit: () => void;
  onDiscardDocumentAndExit: () => void;
  // Reopen after app exited (if browser kept tab open)
  onReopenApp: () => void;
}

export const ExitFlowOverlay: React.FC<ExitFlowOverlayProps> = ({
  exitState,
  documentTitle,
  documentCellCount,
  documentWordCount,
  editorMode,
  saveStatus,
  fileLoadName,
  onCancelExit,
  onAbortEmbossAndContinue,
  onAbortFileLoadAndContinue,
  onSaveSettingsAndContinue,
  onDiscardSettingsAndContinue,
  onExportDocumentFirst,
  onSaveDraftAndExit,
  onDiscardDocumentAndExit,
  onReopenApp,
}) => {
  const safeCancelBtnRef = useRef<HTMLButtonElement>(null);
  const farewellHeadingRef = useRef<HTMLHeadingElement>(null);
  const reopenBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (exitState.stage === 'confirm-action') {
      const t = setTimeout(() => safeCancelBtnRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
    if (exitState.stage === 'playing-farewell') {
      const t = setTimeout(() => farewellHeadingRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
    if (exitState.stage === 'exited') {
      const t = setTimeout(() => reopenBtnRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [exitState.stage, exitState.promptType]);

  // Allow Escape to cancel ONLY during pre-exit action confirmation (never during held farewell playback)
  useEffect(() => {
    if (exitState.stage !== 'confirm-action') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancelExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [exitState.stage, onCancelExit]);

  if (exitState.stage === 'idle') return null;

  // STAGE 1: Ask for related actions before exiting
  if (exitState.stage === 'confirm-action') {
    const promptType = exitState.promptType;

    return (
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="sbraille-exit-action-title"
        aria-describedby="sbraille-exit-action-desc"
        onClick={onCancelExit}
      >
        <div
          className="w-full max-w-lg bg-slate-900 border-2 border-amber-400/80 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5 text-slate-100"
          onClick={(e) => e.stopPropagation()}
        >
          {promptType === 'embossing' && (
            <>
              <div className="flex items-start gap-3">
                <Printer className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 id="sbraille-exit-action-title" className="text-lg sm:text-xl font-extrabold text-white">
                    Braille Embossing in Progress
                  </h2>
                  <p id="sbraille-exit-action-desc" className="text-sm text-slate-300 leading-relaxed">
                    SBraille is currently sending Braille pages to your embosser. Exiting now will interrupt the
                    active embossing job. Would you like to wait for embossing to finish or stop it and exit?
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  ref={safeCancelBtnRef}
                  type="button"
                  onClick={onCancelExit}
                  className="w-full px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Stay Until Embossing Finishes</span>
                </button>
                <button
                  type="button"
                  onClick={onAbortEmbossAndContinue}
                  className="w-full px-4 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border-2 border-rose-400 text-rose-100 font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Stop Embossing &amp; Continue Exit</span>
                </button>
              </div>
            </>
          )}

          {promptType === 'file-loading' && (
            <>
              <div className="flex items-start gap-3">
                <Loader2 className="w-6 h-6 text-sky-400 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 id="sbraille-exit-action-title" className="text-lg sm:text-xl font-extrabold text-white">
                    File Import in Progress
                  </h2>
                  <p id="sbraille-exit-action-desc" className="text-sm text-slate-300 leading-relaxed">
                    SBraille is currently importing{' '}
                    <strong className="text-white">{fileLoadName || 'your file'}</strong>. Would you like to wait for
                    the file to finish loading before exiting?
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  ref={safeCancelBtnRef}
                  type="button"
                  onClick={onCancelExit}
                  className="w-full px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Stay &amp; Wait for Import</span>
                </button>
                <button
                  type="button"
                  onClick={onAbortFileLoadAndContinue}
                  className="w-full px-4 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border-2 border-rose-400 text-rose-100 font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Cancel Import &amp; Continue Exit</span>
                </button>
              </div>
            </>
          )}

          {promptType === 'unsaved-settings' && (
            <>
              <div className="flex items-start gap-3">
                <Settings className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 id="sbraille-exit-action-title" className="text-lg sm:text-xl font-extrabold text-white">
                    Unsaved Settings Changes
                  </h2>
                  <p id="sbraille-exit-action-desc" className="text-sm text-slate-300 leading-relaxed">
                    You have modified SBraille settings or have the Startup Setup Wizard open. Choose whether to save
                    your settings before exiting, discard those changes, or stay in Settings.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onSaveSettingsAndContinue}
                  className="w-full px-4 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Save Settings &amp; Continue Exit</span>
                </button>
                <button
                  type="button"
                  onClick={onDiscardSettingsAndContinue}
                  className="w-full px-4 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border-2 border-rose-400 text-rose-100 font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Discard Settings Changes &amp; Continue Exit</span>
                </button>
                <button
                  ref={safeCancelBtnRef}
                  type="button"
                  onClick={onCancelExit}
                  className="w-full px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 text-white font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Cancel &amp; Stay in Settings</span>
                </button>
              </div>
            </>
          )}

          {promptType === 'active-document' && (
            <>
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5 min-w-0">
                  <h2 id="sbraille-exit-action-title" className="text-lg sm:text-xl font-extrabold text-white">
                    Action Needed Before Exiting
                  </h2>
                  <p id="sbraille-exit-action-desc" className="text-sm text-slate-300 leading-relaxed">
                    You are currently working on{' '}
                    <strong className="text-amber-300 break-words">{documentTitle || 'Untitled_Braille_Book'}</strong> (
                    {editorMode === 'braille'
                      ? `${documentCellCount} Braille cells`
                      : `${documentWordCount} words · ${documentCellCount} cells`}
                    {saveStatus === 'saving' ? ', saving changes now' : ''}). Choose what you would like to do with
                    your document before exiting SBraille:
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onExportDocumentFirst}
                  className="w-full px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Save &amp; Export File First (.BRF / .DOCX / .PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={onSaveDraftAndExit}
                  className="w-full px-4 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-400 text-emerald-100 font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileCheck2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Save Draft Safely &amp; Exit SBraille</span>
                </button>

                <button
                  type="button"
                  onClick={onDiscardDocumentAndExit}
                  className="w-full px-4 py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border-2 border-rose-400 text-rose-100 font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Discard Document &amp; Exit SBraille</span>
                </button>

                <button
                  ref={safeCancelBtnRef}
                  type="button"
                  onClick={onCancelExit}
                  className="w-full px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 text-white font-bold text-sm sm:text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Cancel &amp; Keep Editing</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // STAGE 2: Playing natural recorded "Allah Hafiz" announcement + gentle closing music (HOLDS EXIT)
  if (exitState.stage === 'playing-farewell') {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sbraille-farewell-title"
        aria-describedby="sbraille-farewell-script"
      >
        <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-400 rounded-3xl shadow-2xl p-6 sm:p-8 text-center space-y-5 text-slate-100">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300">
              <Volume2 className="w-8 h-8 animate-pulse" aria-hidden="true" />
            </div>
          </div>

          <div className="space-y-1.5">
            <h2
              id="sbraille-farewell-title"
              ref={farewellHeadingRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-extrabold text-amber-300 tracking-tight focus:outline-none"
            >
              Allah Hafiz
            </h2>
            <p className="text-sm sm:text-base font-semibold text-white">
              Exiting SBraille v1.0 — Please wait until the announcement finishes...
            </p>
          </div>

          {exitState.script && (
            <blockquote
              id="sbraille-farewell-script"
              className="bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3.5 text-sm sm:text-base text-slate-200 leading-relaxed italic"
            >
              &ldquo;{exitState.script}&rdquo;
            </blockquote>
          )}

          {/* Voice & Musical Theme Info */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300">
            {exitState.voiceLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  Voice: <strong className="text-white">{exitState.voiceLabel}</strong>
                </span>
              </span>
            )}
            {exitState.musicTitle && (
              <span className="inline-flex items-center gap-1.5">
                <Music className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>
                  Music: <strong className="text-white">{exitState.musicTitle}</strong>
                </span>
              </span>
            )}
          </div>

          {/* Gentle animated audio activity indicator */}
          <div className="flex items-center justify-center gap-1.5 h-6" aria-hidden="true">
            <span className="w-1.5 h-3 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '120ms' }} />
            <span className="w-1.5 h-6 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: '240ms' }} />
            <span className="w-1.5 h-4 bg-amber-300 rounded-full animate-bounce" style={{ animationDelay: '360ms' }} />
            <span className="w-1.5 h-3 bg-emerald-300 rounded-full animate-bounce" style={{ animationDelay: '480ms' }} />
          </div>

          <p className="text-xs text-slate-400" role="status" aria-live="polite">
            Holding app exit until the recorded Allah Hafiz announcement and closing music complete.
          </p>
        </div>
      </div>
    );
  }

  // STAGE 3: Exited Screen (rendered after announcement finished & window.close() attempted)
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950 flex items-center justify-center p-4"
      role="main"
      aria-labelledby="sbraille-exited-title"
    >
      <div className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl shadow-2xl p-6 sm:p-8 text-center space-y-5 text-slate-100">
        <div className="flex justify-center">
          <span
            className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 font-mono font-bold text-3xl braille-font"
            aria-hidden="true"
          >
            ⠎⠃
          </span>
        </div>

        <div className="space-y-2">
          <h1 id="sbraille-exited-title" className="text-2xl sm:text-3xl font-extrabold text-amber-300">
            Allah Hafiz
          </h1>
          <p className="text-base font-bold text-white">SBraille v1.0 has closed safely.</p>
          <p className="text-sm text-slate-300 leading-relaxed">
            Thank you for using SBraille — Every Dot, Every Device, Everywhere. Made with love and care by{' '}
            <strong className="text-white">Shahid Sohail Zafar</strong>. You may safely close this window or reopen
            SBraille anytime.
          </p>
        </div>

        <div className="pt-2">
          <button
            ref={reopenBtnRef}
            type="button"
            onClick={onReopenApp}
            className="w-full px-5 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base min-h-[52px] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Reopen SBraille v1.0</span>
          </button>
        </div>
      </div>
    </div>
  );
};
