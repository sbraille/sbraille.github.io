/**
 * SBraille External Keyboard Engine
 * Supports physical USB, Bluetooth, OTG, and QWERTY keyboards for Perkins 6/8-key chording (F-D-S J-K-L).
 *
 * Key upgrades:
 * - Works cleanly inside Workspace <textarea> (when Hardware Perkins is active) so pressing
 *   "Activate Typing Area" and typing F-D-S J-K-L works seamlessly without leaking raw letters.
 * - True release-to-commit chord engine: accumulates all pressed dot keys (`chordDots`) across natural
 *   finger stagger while keys are held down (`heldKeys`), and commits the complete Braille cell cleanly
 *   as soon as the chord is released (or Space/Enter is pressed), preventing split single-dot cells!
 */

import { ExternalKeyboardConfig } from '../types/braille';
import { dotListToMask, maskToAsciiChar, describeCell } from './brailleCore';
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

  private heldKeys: Set<number> = new Set();
  private chordDots: Set<number> = new Set();
  private releaseCommitTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    config: ExternalKeyboardConfig,
    onInsertCell: (asciiChar: string) => void,
    onBackspace: () => void,
    onNewLine: () => void
  ) {
    this.config = config;
    this.onInsertCell = onInsertCell;
    this.onBackspace = onBackspace;
    this.onNewLine = onNewLine;
  }

  public setConfig(updated: Partial<ExternalKeyboardConfig>) {
    this.config = { ...this.config, ...updated };
  }

  public getConfig(): ExternalKeyboardConfig {
    return this.config;
  }

  public resetChordState() {
    if (this.releaseCommitTimer) {
      clearTimeout(this.releaseCommitTimer);
      this.releaseCommitTimer = null;
    }
    this.heldKeys.clear();
    this.chordDots.clear();
  }

  private shouldBypassTarget(target: HTMLElement | null): boolean {
    if (document.querySelector('[role="dialog"]') !== null) {
      return true;
    }
    if (!target) return false;
    // Allow Workspace <textarea> (unless explicitly marked data-no-perkins="true"),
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
   * Maps a physical key event to Braille Dot Number (1 to 8) based on current configuration
   */
  public keyToDot(key: string): number | null {
    const k = key.toLowerCase();

    if (this.config.mapping === 'fds-jkl') {
      if (k === 'f') return 1;
      if (k === 'd') return 2;
      if (k === 's') return 3;
      if (k === 'j') return 4;
      if (k === 'k') return 5;
      if (k === 'l') return 6;
    } else {
      // Alternate ergonomic S-D-F J-K-L mapping
      if (k === 's') return 3;
      if (k === 'd') return 2;
      if (k === 'f') return 1;
      if (k === 'j') return 4;
      if (k === 'k') return 5;
      if (k === 'l') return 6;
    }

    if (this.config.eightDot) {
      if (k === 'a') return 7;
      if (k === ';') return 8;
    }

    return null;
  }

  /**
   * Handles physical keydown event
   * Returns true if event was intercepted and handled as a Perkins braille key
   */
  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.config.enabled) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;

    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) {
      return false;
    }

    // Never intercept arrow/navigation keys so cursor movement works naturally inside textarea
    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === 'Tab'
    ) {
      return false;
    }

    const dot = this.keyToDot(e.key);

    if (dot !== null) {
      e.preventDefault();
      if (e.repeat) {
        return true;
      }

      if (this.releaseCommitTimer) {
        clearTimeout(this.releaseCommitTimer);
        this.releaseCommitTimer = null;
      }

      this.heldKeys.add(dot);
      this.chordDots.add(dot);
      audioFeedback.playDotClick(dot);
      screenReader.vibrate(15);
      return true;
    }

    // Space key: if active chord dots exist, commit the chord cleanly; otherwise insert blank braille space
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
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
      if (this.chordDots.size > 0) {
        this.resetChordState();
        audioFeedback.playBackspace();
        screenReader.announce('Cleared chord buffer', 'polite');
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

  public handleKeyUp(e: KeyboardEvent): boolean {
    if (!this.config.enabled) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;

    const target = e.target as HTMLElement | null;
    if (this.shouldBypassTarget(target)) {
      return false;
    }

    const dot = this.keyToDot(e.key);
    if (dot !== null) {
      e.preventDefault();
      this.heldKeys.delete(dot);

      // Commit once every key in the chord is lifted (after brief debounce for roll-release timing)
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

    const dots = Array.from(this.chordDots);
    const mask = dotListToMask(dots);
    const asciiChar = maskToAsciiChar(mask);
    const desc = describeCell(mask);

    this.heldKeys.clear();
    this.chordDots.clear();

    this.onInsertCell(asciiChar);
    audioFeedback.playEmbossStrike();
    screenReader.announceKey(asciiChar, desc);
  }
}
