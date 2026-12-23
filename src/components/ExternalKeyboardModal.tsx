import React, { useState, useEffect } from 'react';
import { X, Keyboard, Check, Sliders, Volume2, Sparkles, HelpCircle } from 'lucide-react';
import { ExternalKeyboardConfig, ExternalKeyMapping } from '../types/braille';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import { dotListToMask, maskToAsciiChar, maskToUnicodeChar, describeCell } from '../utils/brailleCore';

interface ExternalKeyboardModalProps {
  isOpen: boolean;
  config: ExternalKeyboardConfig;
  onSaveConfig: (updated: ExternalKeyboardConfig) => void;
  onClose: () => void;
}

export const ExternalKeyboardModal: React.FC<ExternalKeyboardModalProps> = ({
  isOpen,
  config,
  onSaveConfig,
  onClose
}) => {
  const [localConfig, setLocalConfig] = useState<ExternalKeyboardConfig>(config);
  
  // Interactive Live Chord Tester State
  const [testActiveDots, setTestActiveDots] = useState<number[]>([]);
  const [testLastChord, setTestLastChord] = useState<{
    dots: number[];
    ascii: string;
    unicode: string;
    desc: string;
  } | null>(null);

  useEffect(() => {
    setLocalConfig(config);
  }, [config, isOpen]);

  if (!isOpen) return null;

  // Key to dot helper for the tester inside modal
  const getDotForKey = (k: string): number | null => {
    const key = k.toLowerCase();
    if (localConfig.mapping === 'fds-jkl') {
      if (key === 'f') return 1;
      if (key === 'd') return 2;
      if (key === 's') return 3;
      if (key === 'j') return 4;
      if (key === 'k') return 5;
      if (key === 'l') return 6;
    } else {
      if (key === 's') return 3;
      if (key === 'd') return 2;
      if (key === 'f') return 1;
      if (key === 'j') return 4;
      if (key === 'k') return 5;
      if (key === 'l') return 6;
    }
    if (localConfig.eightDot) {
      if (key === 'a') return 7;
      if (key === ';') return 8;
    }
    return null;
  };

  const handleTestKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    const dot = getDotForKey(e.key);
    if (dot !== null) {
      e.preventDefault();
      setTestActiveDots(prev => {
        if (!prev.includes(dot)) {
          audioFeedback.playDotClick(dot);
          return [...prev, dot].sort((a, b) => a - b);
        }
        return prev;
      });
      return;
    }

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      commitTestChord();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      setTestActiveDots([]);
      screenReader.announce('Cleared test chord', 'polite');
    }
  };

  const commitTestChord = () => {
    if (testActiveDots.length === 0) {
      // Space chord
      setTestLastChord({
        dots: [],
        ascii: ' ',
        unicode: '⠀',
        desc: 'Space (Blank cell)'
      });
      audioFeedback.playEmbossStrike();
      screenReader.announceKey('Space');
      return;
    }

    const mask = dotListToMask(testActiveDots);
    const ascii = maskToAsciiChar(mask);
    const unicode = maskToUnicodeChar(mask);
    const desc = describeCell(mask);

    setTestLastChord({
      dots: [...testActiveDots],
      ascii,
      unicode,
      desc
    });

    audioFeedback.playEmbossStrike();
    screenReader.announceKey(ascii, desc);
    setTestActiveDots([]);
  };

  const handleSave = () => {
    onSaveConfig(localConfig);
    screenReader.announce(
      `Saved external keyboard configuration. External Perkins is ${localConfig.enabled ? 'Enabled' : 'Disabled'}, mapping is ${localConfig.mapping}.`,
      'assertive'
    );
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ext-keyboard-title"
    >
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 id="ext-keyboard-title" className="text-base sm:text-lg font-bold text-white">
                External Hardware Perkins Keyboard
              </h2>
              <p className="text-xs text-slate-400">
                USB, Bluetooth & OTG QWERTY Perkins 6-Key Input for TalkBack (Alt + E)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close external keyboard settings"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {/* 1. Master Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-800/40 rounded-xl border border-slate-700">
            <div>
              <label htmlFor="extPerkinsToggle" className="font-bold text-white text-sm cursor-pointer">
                Enable External Perkins Chording
              </label>
              <p className="text-xs text-slate-400 mt-0.5">
                When active, physical keys F-D-S and J-K-L chord simultaneous Braille dots (Alt + E).
              </p>
            </div>
            <input
              id="extPerkinsToggle"
              type="checkbox"
              checked={localConfig.enabled}
              onChange={e => setLocalConfig(prev => ({ ...prev, enabled: e.target.checked }))}
              className="w-6 h-6 rounded border-slate-600 text-amber-500 focus:ring-amber-400 cursor-pointer"
            />
          </div>

          {/* 2. Key Mapping Layout */}
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>Physical Key Mapping Layout</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLocalConfig(prev => ({ ...prev, mapping: 'fds-jkl' }))}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between min-h-[64px] ${
                  localConfig.mapping === 'fds-jkl'
                    ? 'border-amber-400 bg-amber-500/10 text-white shadow-sm'
                    : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                }`}
                aria-pressed={localConfig.mapping === 'fds-jkl'}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs sm:text-sm">F - D - S &nbsp; J - K - L</span>
                  {localConfig.mapping === 'fds-jkl' && (
                    <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Standard Index-to-Ring fingers: Left (F=1, D=2, S=3), Right (J=4, K=5, L=6).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setLocalConfig(prev => ({ ...prev, mapping: 'sdf-jkl' }))}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between min-h-[64px] ${
                  localConfig.mapping === 'sdf-jkl'
                    ? 'border-amber-400 bg-amber-500/10 text-white shadow-sm'
                    : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                }`}
                aria-pressed={localConfig.mapping === 'sdf-jkl'}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs sm:text-sm">S - D - F &nbsp; J - K - L</span>
                  {localConfig.mapping === 'sdf-jkl' && (
                    <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Ring-to-Index fingers: Left (S=3, D=2, F=1), Right (J=4, K=5, L=6).
                </div>
              </button>
            </div>

            {/* 8-dot toggle */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-700/60">
              <div>
                <label htmlFor="eightDotToggle" className="text-xs font-semibold text-slate-200 cursor-pointer">
                  Enable 8-Dot Braille Keys
                </label>
                <p className="text-[11px] text-slate-400">Adds key 'A' for Dot 7 and key ';' for Dot 8.</p>
              </div>
              <input
                id="eightDotToggle"
                type="checkbox"
                checked={localConfig.eightDot}
                onChange={e => setLocalConfig(prev => ({ ...prev, eightDot: e.target.checked }))}
                className="w-5 h-5 rounded border-slate-600 text-amber-500 focus:ring-amber-400 cursor-pointer"
              />
            </div>
          </div>

          {/* 3. Chord Timing Buffer Window */}
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="chordWindowSelect" className="font-bold text-white text-xs sm:text-sm">
                Simultaneous Key Chording Window
              </label>
              <span className="font-mono text-xs text-amber-400 font-bold">
                {localConfig.chordWindowMs} ms
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Micro-buffer interval for registering multi-finger simultaneous presses on physical keyboards:
            </p>
            <div className="grid grid-cols-4 gap-2 pt-1">
              {[35, 55, 75, 100].map(ms => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => setLocalConfig(prev => ({ ...prev, chordWindowMs: ms }))}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                    localConfig.chordWindowMs === ms
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {ms}ms {ms === 55 ? '(Default)' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Interactive Live Chord Tester */}
          <div className="p-4 bg-slate-950/80 rounded-xl border-2 border-amber-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-amber-300 text-xs sm:text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Interactive Hardware Keyboard Live Tester</span>
              </h3>
              <span className="text-[11px] text-slate-400">Test your keyboard below</span>
            </div>

            <p className="text-xs text-slate-300">
              Focus in the box below and press your Perkins keys (<kbd className="font-mono text-amber-400">F D S J K L</kbd>). Tap Space or Enter to commit chord:
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <input
                type="text"
                readOnly
                placeholder="Click here & press F, D, S, J, K, L..."
                onKeyDown={handleTestKeyDown}
                className="w-full sm:flex-1 bg-slate-900 border-2 border-amber-400/50 rounded-xl px-3 py-2 text-xs sm:text-sm text-center font-mono text-amber-300 focus:outline-none focus:border-amber-400 min-h-[44px] cursor-pointer"
                aria-label="Hardware Perkins Chord Live Test Box"
              />

              <button
                type="button"
                onClick={commitTestChord}
                className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition min-h-[44px]"
              >
                Commit Chord
              </button>
            </div>

            {/* Live Chord Feedback */}
            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400">Active Keys: </span>
                <span className="font-mono text-xs font-bold text-amber-400">
                  {testActiveDots.length > 0 ? `Dots ${testActiveDots.join('-')}` : '(none)'}
                </span>
              </div>

              {testLastChord && (
                <div className="flex items-center gap-3">
                  <div className="text-xl braille-font text-amber-300 font-mono">
                    {testLastChord.unicode}
                  </div>
                  <div className="text-xs font-mono text-emerald-400">
                    ASCII: '{testLastChord.ascii}'
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {testLastChord.desc}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium min-h-[44px]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-lg transition min-h-[44px]"
          >
            Save External Keyboard Settings
          </button>
        </div>
      </div>
    </div>
  );
};
