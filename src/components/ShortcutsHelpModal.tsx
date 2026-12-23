import React from 'react';
import { X, Keyboard, Smartphone, Volume2, BookOpen } from 'lucide-react';
import { screenReader } from '../utils/screenReaderAssistant';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-dialog-title"
    >
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh] text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h2 id="shortcuts-dialog-title" className="text-base sm:text-lg font-bold text-white">
              SBraille Screen Reader &amp; Keyboard Shortcuts (v1.0)
            </h2>
          </div>
          <button
            onClick={() => {
              screenReader.announce('Closed shortcuts guide', 'polite');
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close shortcuts guide"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {/* Section 1: Touch Screen Reader Navigation */}
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <Smartphone className="w-4 h-4 text-sky-400" aria-hidden="true" />
              Touch Screen Reader Gestures (TalkBack &amp; VoiceOver)
            </h3>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-5 leading-relaxed">
              <li><strong>Swipe Right:</strong> Move focus to the next button, control, or braille cell.</li>
              <li><strong>Swipe Left:</strong> Move focus to the previous element.</li>
              <li><strong>Double Tap:</strong> Activate the focused control or trigger cell speech details.</li>
              <li><strong>Two-Finger Swipe Left / Right:</strong> Turn braille book pages.</li>
              <li><strong>Haptic Vibrations:</strong> Tactile pulse feedback triggers on button presses and dot entries.</li>
            </ul>
          </div>

          {/* Section 2: Global Application Shortcuts */}
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Document & Display Shortcuts
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">New Document:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + N</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Open .BRF File:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + O</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Save & Export:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + S</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Page Layout Settings:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + P</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Toggle Perkins Keyboard:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + K</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Hardware Perkins (FDS-JKL):</span>
                <kbd className="font-mono text-emerald-400 font-semibold">Alt + E</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Toggle Voice Guidance:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + V</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Previous Page:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + Left</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Next Page:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + Right</kbd>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 flex justify-between">
                <span className="text-slate-300">Complete User Guide:</span>
                <kbd className="font-mono text-amber-400 font-semibold">Alt + G</kbd>
              </div>
            </div>
          </div>

          {/* Section 3: Hardware Perkins 6-Key Brailler Keys */}
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <Keyboard className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Perkins 6-Key Braille Keyboard Keys
            </h3>
            <p className="text-xs text-slate-400">
              When Perkins Keyboard mode is enabled, you can use the standard 6-key fingers on any physical keyboard:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 1 (Left Index):</span>
                <kbd className="text-emerald-400 font-bold font-mono">F</kbd>
              </div>
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 2 (Left Middle):</span>
                <kbd className="text-emerald-400 font-bold font-mono">D</kbd>
              </div>
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 3 (Left Ring):</span>
                <kbd className="text-emerald-400 font-bold font-mono">S</kbd>
              </div>
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 4 (Right Index):</span>
                <kbd className="text-emerald-400 font-bold font-mono">J</kbd>
              </div>
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 5 (Right Middle):</span>
                <kbd className="text-emerald-400 font-bold font-mono">K</kbd>
              </div>
              <div className="p-2 bg-slate-900 rounded border border-slate-800 flex justify-between">
                <span>Dot 6 (Right Ring):</span>
                <kbd className="text-emerald-400 font-bold font-mono">L</kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition min-h-[44px]"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
