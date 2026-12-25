/**
 * SBraille External Keyboard Engine
 * Supports physical USB, Bluetooth, OTG, and QWERTY keyboards for Perkins 6/8-key chording (F-D-S J-K-L).
 *
 * Key guarantees:
 * - Intercepts chord keys using BOTH `e.code` (KeyF/KeyD/KeyS/KeyJ/KeyK/KeyL/KeyA/Semicolon) and
 *   `e.key` so chording works reliably even when Urdu, Arabic, Hindi, or other non-Latin keyboard
 *   layouts are active on Windows.
 * - Blocks `keydown`, `keypress`, `keyup`, and `beforeinput` with `preventDefault()` +
 *   `stopPropagation()` so raw QWERTY letters never leak into the editor or trigger extra text-change
 *   screen-reader announcements.
 * - Release-to-commit chord engine: accumulates pressed dot keys across natural finger stagger and
 *   commits the complete Braille cell cleanly as soon as the chord is released (or Space/Enter).
 */

import { ExternalKeyboardConfig } from '../types/braille';
import { dotListToMask, maskToAsciiChar } from './brailleCore';
import { screenReader } from './screenReaderAssistant';
import { audioFeedback } from './audioFeedback';

export const DEFAULT_EXTERNAL_KEYBOARD_CONFIG: ExternalKeyboardConfig = {
  enabled: false,
  mapping: 'fds-jkl',
  chordWindowMs: 55,
  eightDot: false
};

export class ExternalKeyboardHandler {
  private config: ExternalKeyboardConfig;
  private onInsertCell: (asciiChar: string) => void;
  private onBackspace: () => void;
  private onNewLine: () => void;
  private onChordDotsChange?: (dots: number[]) => void;

  private heldKeys: Set<number> = new Set();
  private chordDots: Set<number> = new Set();
  private releaseCommitTimer: ReturnType<typeof setTimeout> | null = null;
  private lastBlockedDotAt: number = 0;

  constructor(
    config: ExternalKeyboardConfig,
    onInsertCell: (asciiChar: string) => void,
    onBackspace: () => void,
    onNewLine: () => void,
    onChordDotsChange?: (dots: number[]) => void
  ) {
    this.config = config;
    this.onInsertCell = onInsertCell;
    this.onBackspace = onBackspace;
    this.onNewLine = onNewLine;
    this.onChordDotsChange = onChordDotsChange;
  }

  public setConfig(updated: Partial<ExternalKeyboardConfig>) {
    this.config = { ...this.config, ...updated };
  }

  public getConfig(): ExternalKeyboardConfig {
    return this.config;
  }

  public setOnChordDotsChange(cb?: (dots: number[]) => void) {
    this.onChordDotsChange = cb;
  }

  private emitChordDots() {
    if (this.onChordDotsChange) {
      this.onChordDotsChange(Array.from(this.chordDots).sort((a, b) => a - b));
    }
  }

  public resetChordState() {
    if (this.releaseCommitTimer) {
      clearTimeout(this.releaseCommitTimer);
      this.releaseCommitTimer = null;
    }
    const hadDots = this.chordDots.size > 0;
    this.heldKeys.clear();
    this.chordDots.clear();
    if (hadDots) {
      this.emitChordDots();
    }
  }

  public wasRecentlyBlockedDotKey(withinMs: number = 220): boolean {
    return Date.now() - this.lastBlockedDotAt < withinMs;
  }

  private shouldBypassTarget(target: HTMLElement | null): boolean {
    if (document.querySelector('[role="dialog"]') !== null) {
      return true;
    }
    if (!target) return false;
    // Allow Workspace <textarea> and Quiet 6-Key Pad (unless explicitly marked data-no-perkins="true"),
    // while bypassing single-line <input>, <select>, and contentEditable elements.
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable ||
      target.getAttribute('data-no-perkins') === 'true'
    ) {
      return true;
    }
    return false;
  }

  /**
   * Maps a physical key string (and optional KeyboardEvent.code) to Braille Dot Number (1 to 8).
   * Preferring physical `e.code` ensures Urdu/Arabic/Indic Windows keyboard layouts chord cleanly.
   */
  public keyToDot(key: string, code?: string): number | null {
    if (code) {
      if (code === 'KeyF') return 1;
      if (code === 'KeyD') return 2;
      if (code === 'KeyS') return 3;
      if (code === 'KeyJ') return 4;
      if (code === 'KeyK') return 5;
      if (code === 'KeyL') return 6;
      if (this.config.eightDot) {
        if (code === 'KeyA') return 7;
        if (code === 'Semicolon') return 8;
      }
    }

    const k = (key || '').toLowerCase();
    if (k === 'f') return 1;
    if (k === 'd') return 2;
    if (k === 's') return 3;
    if (k === 'j') return 4;
    if (k === 'k') return 5;
    if (k === 'l') return 6;

    if (this.config.eightDot) {
      if (k === 'a') return 7;
      if (k === ';') return 8;
    }

    return null;
  }

  /**
   * Returns true if the keyboard event corresponds to a Perkins dot key (used to skip noisy onKeyUp updates).
   */
  public isPerkinsKey(e: { key: string; code?: string }): boolean {
    if (!this.config.enabled) return false;
    return this.keyToDot(e.key, e.code) !== null;
  }

  /**
   * Handles physical keydown event in capture phase.
   * Returns true if event was intercepted and handled as a Perkins braille key.
   */
  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.config.enabled) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;

    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) {
      return false;
    }

    // Never intercept arrow/navigation keys so cursor movement works naturally
    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Tab' ||
      e.key === 'Delete'
    ) {
      return false;
    }

    // Escape cancels an accidental held chord silently without stealing Esc when idle
    if (e.key === 'Escape' && this.chordDots.size > 0) {
      e.preventDefault();
      e.stopPropagation();
      this.resetChordState();
      audioFeedback.playBackspace();
      return true;
    }

    const dot = this.keyToDot(e.key, e.code);

    if (dot !== null) {
      e.preventDefault();
      e.stopPropagation();
      this.lastBlockedDotAt = Date.now();
      if (e.repeat) {
        return true;
      }

      if (this.releaseCommitTimer) {
        clearTimeout(this.releaseCommitTimer);
        this.releaseCommitTimer = null;
      }

      this.heldKeys.add(dot);
      this.chordDots.add(dot);
      this.emitChordDots();
      audioFeedback.playDotClick(dot);
      screenReader.vibrate(15);
      return true;
    }

    // Space key: if active chord dots exist, commit the chord cleanly; otherwise insert blank braille space
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      if (this.releaseCommitTimer) {
        clearTimeout(this.releaseCommitTimer);
        this.releaseCommitTimer = null;
      }
      if (this.chordDots.size > 0) {
        this.commitActiveChord();
      } else {
        this.onInsertCell(' ');
        audioFeedback.playSpace();
        screenReader.announceKey('Space');
      }
      return true;
    }

    // Backspace: clear active chord or delete previous cell
    if (e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      if (this.chordDots.size > 0) {
        this.resetChordState();
        audioFeedback.playBackspace();
      } else {
        this.onBackspace();
        audioFeedback.playBackspace();
        screenReader.announceKey('Backspace');
      }
      return true;
    }

    // Enter / Return: commit active chord (if any) and insert newline
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (this.releaseCommitTimer) {
        clearTimeout(this.releaseCommitTimer);
        this.releaseCommitTimer = null;
      }
      if (this.chordDots.size > 0) {
        this.commitActiveChord();
      }
      this.onNewLine();
      audioFeedback.playCarriageReturn();
      screenReader.announceKey('New line');
      return true;
    }

    return false;
  }

  /**
   * Cancels legacy `keypress` events on Perkins keys so Chromium/JAWS never echoes raw letters.
   */
  public handleKeyPress(e: KeyboardEvent): boolean {
    if (!this.config.enabled) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) return false;

    const dot = this.keyToDot(e.key, e.code);
    if (dot !== null || e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    return false;
  }

  /**
   * Cancels `beforeinput` single-character insertions matching Perkins dot keys while keeping paste intact.
   */
  public handleBeforeInput(e: InputEvent): boolean {
    if (!this.config.enabled) return false;
    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) return false;
    if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') return false;

    if (e.inputType === 'insertText' && e.data && e.data.length === 1) {
      const dot = this.keyToDot(e.data);
      if (dot !== null || e.data === ' ') {
        e.preventDefault();
        e.stopPropagation();
        return true;
      }
    }
    if (e.inputType === 'insertLineBreak' || e.inputType === 'deleteContentBackward') {
      if (this.wasRecentlyBlockedDotKey(400)) {
        e.preventDefault();
        e.stopPropagation();
        return true;
      }
    }
    return false;
  }

  public handleKeyUp(e: KeyboardEvent): boolean {
    if (!this.config.enabled) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;

    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) {
      return false;
    }

    const dot = this.keyToDot(e.key, e.code);
    if (dot !== null) {
      e.preventDefault();
      e.stopPropagation();
      this.heldKeys.delete(dot);

      // Commit once every key in the chord is lifted (brief debounce for roll-release timing)
      if (this.heldKeys.size === 0 && this.chordDots.size > 0) {
        if (this.releaseCommitTimer) clearTimeout(this.releaseCommitTimer);
        const delayMs = Math.min(25, Math.max(10, Math.round(this.config.chordWindowMs * 0.35)));
        this.releaseCommitTimer = setTimeout(() => {
          this.releaseCommitTimer = null;
          if (this.heldKeys.size === 0 && this.chordDots.size > 0) {
            this.commitActiveChord();
          }
        }, delayMs);
      }
      return true;
    }
    return false;
  }

  private commitActiveChord() {
    if (this.chordDots.size === 0) return;

    const dots = Array.from(this.chordDots).sort((a, b) => a - b);
    const mask = dotListToMask(dots);
    const asciiChar = maskToAsciiChar(mask);

    this.heldKeys.clear();
    this.chordDots.clear();
    this.emitChordDots();

    this.onInsertCell(asciiChar);
    audioFeedback.playEmbossStrike();
    // Emit only a crisp dot cue when user explicitly enabled extra in-app speech/ARIA cues.
    // In default 'silent' mode, screenReader.announceKey is a no-op so JAWS/NVDA/Narrator stay clean.
    const briefDots = `dots ${dots.join('')}`;
    screenReader.announceKey(asciiChar, briefDots);
  }
}
