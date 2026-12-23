/**
 * SBraille Tactile Web Audio Synthesizer & Typing Sound Pack Engine
 * Provides zero-latency offline audio packs:
 *  - Perkins Brailler (Default): authentic mechanical emboss strike, thumb spacebar,
 *    reverse backspace ratchet, carriage return zip, and brass 5-cell margin bell.
 *  - Vintage Typewriter, Mechanical Keyboard, Braille Notetaker, Soft Quiet Tap, and Off.
 */

export type TypingSoundPackId =
  | 'perkins'
  | 'typewriter'
  | 'mechanical'
  | 'braille-notetaker'
  | 'soft-tap'
  | 'off';

export interface TypingSoundPackMeta {
  id: TypingSoundPackId;
  name: string;
  shortLabel: string;
  description: string;
}

export const TYPING_SOUND_PACKS: TypingSoundPackMeta[] = [
  {
    id: 'perkins',
    name: 'Perkins Brailler (Default)',
    shortLabel: 'Perkins',
    description: 'Authentic mechanical Perkins emboss punch, carriage return zip, and brass 5-cell margin bell.'
  },
  {
    id: 'typewriter',
    name: 'Vintage Typewriter',
    shortLabel: 'Typewriter',
    description: 'Crisp metal typebar hammer strike, platen thump, and classic brass typewriter ding.'
  },
  {
    id: 'mechanical',
    name: 'Mechanical Keyboard',
    shortLabel: 'Mechanical',
    description: 'Tactile clicky switch snap, deep keycap bottom-out, and crisp metallic margin chime.'
  },
  {
    id: 'braille-notetaker',
    name: 'Braille Notetaker',
    shortLabel: 'Notetaker',
    description: 'Refined quiet ergonomic clicks like BrailleNote Touch Plus and Brailliant displays.'
  },
  {
    id: 'soft-tap',
    name: 'Soft Quiet Tap',
    shortLabel: 'Soft Tap',
    description: 'Gentle muffled wooden tap and warm soft chime for quiet rooms and classrooms.'
  },
  {
    id: 'off',
    name: 'Off (Silent)',
    shortLabel: 'Off',
    description: 'Mute all typing, dot click, carriage return, and margin bell sounds.'
  }
];

export interface TypingSoundSettings {
  enabled: boolean;
  pack: TypingSoundPackId;
  /** Master typing sound volume from 0.0 to 1.0 */
  volume: number;
  /** Play warning bell when approaching end of line (default: true) */
  marginBellEnabled: boolean;
  /** Number of cells remaining before end of line to ring bell (default: 5) */
  marginBellCellsBeforeEnd: number;
  /** Play line-advance / carriage-return sound on Enter (default: true) */
  carriageReturnSound: boolean;
}

export const DEFAULT_TYPING_SOUND_SETTINGS: TypingSoundSettings = {
  enabled: true,
  pack: 'perkins',
  volume: 0.75,
  marginBellEnabled: true,
  marginBellCellsBeforeEnd: 5,
  carriageReturnSound: true
};

const SOUND_SETTINGS_STORAGE_KEY = 'sbraille_typing_sound_prefs_v1';
const LEGACY_AUDIO_CLICKS_KEY = 'sbraille_audio_clicks';

export function getTypingSoundPackMeta(packId: TypingSoundPackId): TypingSoundPackMeta {
  return TYPING_SOUND_PACKS.find(p => p.id === packId) || TYPING_SOUND_PACKS[0];
}

class AudioFeedbackManager {
  private ctx: AudioContext | null = null;
  private settings: TypingSoundSettings = { ...DEFAULT_TYPING_SOUND_SETTINGS };
  private lastActivePack: Exclude<TypingSoundPackId, 'off'> = 'perkins';
  private listeners: Set<(s: TypingSoundSettings) => void> = new Set();
  private noiseBufferCache: Map<number, AudioBuffer> = new Map();

  constructor() {
    this.loadSettings();
  }

  private loadSettings() {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const validPack = TYPING_SOUND_PACKS.some(p => p.id === parsed.pack)
          ? (parsed.pack as TypingSoundPackId)
          : DEFAULT_TYPING_SOUND_SETTINGS.pack;
        this.settings = {
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : validPack !== 'off',
          pack: validPack,
          volume:
            typeof parsed.volume === 'number' && !Number.isNaN(parsed.volume)
              ? Math.min(1, Math.max(0, parsed.volume))
              : DEFAULT_TYPING_SOUND_SETTINGS.volume,
          marginBellEnabled:
            typeof parsed.marginBellEnabled === 'boolean'
              ? parsed.marginBellEnabled
              : DEFAULT_TYPING_SOUND_SETTINGS.marginBellEnabled,
          marginBellCellsBeforeEnd:
            typeof parsed.marginBellCellsBeforeEnd === 'number'
              ? Math.min(12, Math.max(1, Math.round(parsed.marginBellCellsBeforeEnd)))
              : DEFAULT_TYPING_SOUND_SETTINGS.marginBellCellsBeforeEnd,
          carriageReturnSound:
            typeof parsed.carriageReturnSound === 'boolean'
              ? parsed.carriageReturnSound
              : DEFAULT_TYPING_SOUND_SETTINGS.carriageReturnSound
        };
        if (validPack !== 'off') {
          this.lastActivePack = validPack;
        }
        return;
      }

      // Migrate legacy boolean if present
      const legacy = localStorage.getItem(LEGACY_AUDIO_CLICKS_KEY);
      if (legacy !== null) {
        const isOn = legacy === 'true';
        this.settings = {
          ...DEFAULT_TYPING_SOUND_SETTINGS,
          enabled: isOn,
          pack: isOn ? 'perkins' : 'off'
        };
      }
    } catch {
      this.settings = { ...DEFAULT_TYPING_SOUND_SETTINGS };
    }
  }

  private persistSettings() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      localStorage.setItem(LEGACY_AUDIO_CLICKS_KEY, String(this.isEnabled()));
    } catch {
      // Ignore storage errors
    }
    this.listeners.forEach(fn => {
      try {
        fn({ ...this.settings });
      } catch {
        // Ignore subscriber error
      }
    });
  }

  public subscribe(listener: (s: TypingSoundSettings) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSettings(): TypingSoundSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<TypingSoundSettings>) {
    const next: TypingSoundSettings = { ...this.settings, ...partial };

    if (partial.pack !== undefined) {
      if (partial.pack === 'off') {
        next.enabled = false;
      } else {
        this.lastActivePack = partial.pack;
        if (partial.enabled === undefined) {
          next.enabled = true;
        }
      }
    }

    if (partial.enabled !== undefined) {
      if (!partial.enabled) {
        next.enabled = false;
      } else {
        next.enabled = true;
        if (next.pack === 'off') {
          next.pack = this.lastActivePack || 'perkins';
        }
      }
    }

    if (partial.volume !== undefined) {
      next.volume = Math.min(1, Math.max(0, partial.volume));
    }

    if (partial.marginBellCellsBeforeEnd !== undefined) {
      next.marginBellCellsBeforeEnd = Math.min(12, Math.max(1, Math.round(partial.marginBellCellsBeforeEnd)));
    }

    this.settings = next;
    this.persistSettings();
  }

  public isEnabled(): boolean {
    return this.settings.enabled && this.settings.pack !== 'off' && this.settings.volume > 0.001;
  }

  public setEnabled(val: boolean) {
    this.updateSettings({ enabled: val });
  }

  public setPack(pack: TypingSoundPackId) {
    this.updateSettings({ pack, enabled: pack !== 'off' });
  }

  public setVolume(vol: number) {
    this.updateSettings({ volume: vol });
  }

  private getEffectivePack(): Exclude<TypingSoundPackId, 'off'> | null {
    if (!this.isEnabled()) return null;
    return this.settings.pack === 'off' ? null : this.settings.pack;
  }

  private getVol(): number {
    return Math.min(1, Math.max(0, this.settings.volume));
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const key = Math.round(durationSec * 1000);
    const cached = this.noiseBufferCache.get(key);
    if (cached && cached.sampleRate === ctx.sampleRate) {
      return cached;
    }
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBufferCache.set(key, buffer);
    return buffer;
  }

  /**
   * Subtle pitch variation so rapid typing sounds organic and mechanical rather than robotic
   */
  private jitter(spread = 0.05): number {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  /**
   * Crisp tactile click when a Perkins dot key (1-8) or UI control is tapped
   */
  public playDotClick(dotNumber: number) {
    const pack = this.getEffectivePack();
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = this.getVol();
    const now = ctx.currentTime;

    try {
      if (pack === 'perkins') {
        // Metallic Perkins key lever depress click
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx, 0.022);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400 + dotNumber * 110, now);
        filter.Q.setValueAtTime(3.2, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.18 * vol, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320 + dotNumber * 38, now);
        osc.frequency.exponentialRampToValueAtTime(180 + dotNumber * 18, now + 0.035);
        gain.gain.setValueAtTime(0.14 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.038);
      } else if (pack === 'typewriter') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620 + dotNumber * 40, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.025);
        gain.gain.setValueAtTime(0.09 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.028);
      } else if (pack === 'mechanical') {
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx, 0.014);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(2400 + dotNumber * 120, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.22 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      } else if (pack === 'braille-notetaker') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480 + dotNumber * 42, now);
        gain.gain.setValueAtTime(0.10 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
      } else {
        // soft-tap
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280 + dotNumber * 24, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
        gain.gain.setValueAtTime(0.08 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.028);
      }
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Primary character / Braille cell typing strike for the active sound pack
   */
  public playTypingKey(packOverride?: Exclude<TypingSoundPackId, 'off'>) {
    const pack = packOverride || this.getEffectivePack();
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = Math.max(0.05, this.getVol());
    const now = ctx.currentTime;
    const j = this.jitter(0.06);

    try {
      if (pack === 'perkins') {
        // 1. Crisp paper-emboss pin punch transient
        const punch = ctx.createBufferSource();
        punch.buffer = this.getNoiseBuffer(ctx, 0.042);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150 * j, now);
        bp.Q.setValueAtTime(2.4, now);
        const pGain = ctx.createGain();
        pGain.gain.setValueAtTime(0.32 * vol, now);
        pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        punch.connect(bp);
        bp.connect(pGain);
        pGain.connect(ctx.destination);
        punch.start(now);

        // 2. Heavy aluminum Perkins die body thump
        const body = ctx.createOscillator();
        const bGain = ctx.createGain();
        body.type = 'sine';
        body.frequency.setValueAtTime(165 * j, now);
        body.frequency.exponentialRampToValueAtTime(68, now + 0.055);
        bGain.gain.setValueAtTime(0.30 * vol, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.058);
        body.connect(bGain);
        bGain.connect(ctx.destination);
        body.start(now);
        body.stop(now + 0.06);

        // 3. Subtle mechanical spring-return clack (+24ms)
        const ret = ctx.createBufferSource();
        ret.buffer = this.getNoiseBuffer(ctx, 0.016);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2400 * j, now + 0.024);
        const rGain = ctx.createGain();
        rGain.gain.setValueAtTime(0.11 * vol, now + 0.024);
        rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        ret.connect(hp);
        hp.connect(rGain);
        rGain.connect(ctx.destination);
        ret.start(now + 0.024);
      } else if (pack === 'typewriter') {
        // Sharp metal hammer impact against rubber platen
        const snap = ctx.createBufferSource();
        snap.buffer = this.getNoiseBuffer(ctx, 0.032);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2100 * j, now);
        bp.Q.setValueAtTime(1.8, now);
        const sGain = ctx.createGain();
        sGain.gain.setValueAtTime(0.36 * vol, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        snap.connect(bp);
        bp.connect(sGain);
        sGain.connect(ctx.destination);
        snap.start(now);

        const hammer = ctx.createOscillator();
        const hGain = ctx.createGain();
        hammer.type = 'triangle';
        hammer.frequency.setValueAtTime(420 * j, now);
        hammer.frequency.exponentialRampToValueAtTime(110, now + 0.035);
        hGain.gain.setValueAtTime(0.24 * vol, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        hammer.connect(hGain);
        hGain.connect(ctx.destination);
        hammer.start(now);
        hammer.stop(now + 0.04);
      } else if (pack === 'mechanical') {
        // Tactile click-jacket snap + ABS bottom-out thock
        const click = ctx.createBufferSource();
        click.buffer = this.getNoiseBuffer(ctx, 0.015);
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(3600 * j, now);
        hp.Q.setValueAtTime(2.5, now);
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.30 * vol, now);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
        click.connect(hp);
        hp.connect(cGain);
        cGain.connect(ctx.destination);
        click.start(now);

        const thock = ctx.createOscillator();
        const tGain = ctx.createGain();
        thock.type = 'sine';
        thock.frequency.setValueAtTime(240 * j, now + 0.005);
        thock.frequency.exponentialRampToValueAtTime(95, now + 0.045);
        tGain.gain.setValueAtTime(0.24 * vol, now + 0.005);
        tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        thock.connect(tGain);
        tGain.connect(ctx.destination);
        thock.start(now + 0.005);
        thock.stop(now + 0.048);
      } else if (pack === 'braille-notetaker') {
        // Quiet precision tactile micro-switch
        const micro = ctx.createBufferSource();
        micro.buffer = this.getNoiseBuffer(ctx, 0.016);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750 * j, now);
        bp.Q.setValueAtTime(4.0, now);
        const mGain = ctx.createGain();
        mGain.gain.setValueAtTime(0.16 * vol, now);
        mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
        micro.connect(bp);
        bp.connect(mGain);
        mGain.connect(ctx.destination);
        micro.start(now);

        const pop = ctx.createOscillator();
        const pGain = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(520 * j, now);
        pop.frequency.exponentialRampToValueAtTime(280, now + 0.025);
        pGain.gain.setValueAtTime(0.11 * vol, now);
        pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
        pop.connect(pGain);
        pGain.connect(ctx.destination);
        pop.start(now);
        pop.stop(now + 0.028);
      } else {
        // soft-tap: warm muffled wooden tap
        const tap = ctx.createOscillator();
        const tGain = ctx.createGain();
        tap.type = 'sine';
        tap.frequency.setValueAtTime(300 * j, now);
        tap.frequency.exponentialRampToValueAtTime(125, now + 0.032);
        tGain.gain.setValueAtTime(0.15 * vol, now);
        tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.034);
        tap.connect(tGain);
        tGain.connect(ctx.destination);
        tap.start(now);
        tap.stop(now + 0.036);
      }
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Satisfying mechanical embossing strike when a Braille cell/chord is committed
   */
  public playEmbossStrike() {
    this.playTypingKey();
  }

  /**
   * Distinct Spacebar advance click (lighter & slightly lower carriage-advance sound)
   */
  public playSpace(packOverride?: Exclude<TypingSoundPackId, 'off'>) {
    const pack = packOverride || this.getEffectivePack();
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = Math.max(0.05, this.getVol());
    const now = ctx.currentTime;

    try {
      const thud = ctx.createOscillator();
      const gain = ctx.createGain();
      thud.type = pack === 'soft-tap' ? 'sine' : 'triangle';

      const baseFreq =
        pack === 'perkins'
          ? 125
          : pack === 'typewriter'
          ? 155
          : pack === 'mechanical'
          ? 170
          : pack === 'braille-notetaker'
          ? 240
          : 195;

      thud.frequency.setValueAtTime(baseFreq, now);
      thud.frequency.exponentialRampToValueAtTime(baseFreq * 0.52, now + 0.048);

      gain.gain.setValueAtTime((pack === 'soft-tap' ? 0.13 : 0.24) * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      thud.connect(gain);
      gain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.054);

      if (pack === 'perkins' || pack === 'typewriter' || pack === 'mechanical') {
        const click = ctx.createBufferSource();
        click.buffer = this.getNoiseBuffer(ctx, 0.02);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(pack === 'perkins' ? 900 : 1400, now);
        bp.Q.setValueAtTime(2.0, now);
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.16 * vol, now);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
        click.connect(bp);
        bp.connect(cGain);
        cGain.connect(ctx.destination);
        click.start(now);
      }
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Distinct Backspace reverse-step click
   */
  public playBackspace(packOverride?: Exclude<TypingSoundPackId, 'off'>) {
    const pack = packOverride || this.getEffectivePack();
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = Math.max(0.05, this.getVol());
    const now = ctx.currentTime;

    try {
      // Subtle downward two-step ratchet sound
      const freqs = pack === 'perkins' ? [260, 175] : pack === 'typewriter' ? [340, 210] : [300, 200];
      freqs.forEach((f, idx) => {
        const start = now + idx * 0.018;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = pack === 'soft-tap' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.exponentialRampToValueAtTime(f * 0.65, start + 0.024);
        gain.gain.setValueAtTime((idx === 0 ? 0.16 : 0.12) * vol, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.026);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.028);
      });
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Classic Perkins / Typewriter Line-Feed & Carriage Return sound on Enter
   */
  public playCarriageReturn(packOverride?: Exclude<TypingSoundPackId, 'off'>) {
    if (!packOverride && !this.settings.carriageReturnSound) {
      this.playTypingKey();
      return;
    }
    const pack = packOverride || this.getEffectivePack();
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = Math.max(0.05, this.getVol());
    const now = ctx.currentTime;

    try {
      if (pack === 'perkins' || pack === 'typewriter') {
        // 1. Line-feed lever clack
        const lever = ctx.createOscillator();
        const lGain = ctx.createGain();
        lever.type = 'triangle';
        lever.frequency.setValueAtTime(pack === 'perkins' ? 210 : 280, now);
        lever.frequency.exponentialRampToValueAtTime(110, now + 0.045);
        lGain.gain.setValueAtTime(0.24 * vol, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        lever.connect(lGain);
        lGain.connect(ctx.destination);
        lever.start(now);
        lever.stop(now + 0.052);

        // 2. Smooth mechanical carriage zip-back sweep
        const zip = ctx.createBufferSource();
        zip.buffer = this.getNoiseBuffer(ctx, 0.16);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1200, now + 0.025);
        bp.frequency.exponentialRampToValueAtTime(2600, now + 0.15);
        bp.Q.setValueAtTime(3.0, now + 0.025);
        const zGain = ctx.createGain();
        zGain.gain.setValueAtTime(0.001, now + 0.02);
        zGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.055);
        zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        zip.connect(bp);
        bp.connect(zGain);
        zGain.connect(ctx.destination);
        zip.start(now + 0.02);

        // 3. Left-margin carriage stop thud
        const stop = ctx.createOscillator();
        const sGain = ctx.createGain();
        stop.type = 'sine';
        stop.frequency.setValueAtTime(135, now + 0.155);
        stop.frequency.exponentialRampToValueAtTime(62, now + 0.21);
        sGain.gain.setValueAtTime(0.26 * vol, now + 0.155);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        stop.connect(sGain);
        sGain.connect(ctx.destination);
        stop.start(now + 0.155);
        stop.stop(now + 0.225);
      } else {
        // Modern crisp double-step return confirmation
        const notes = pack === 'mechanical' ? [340, 210] : pack === 'braille-notetaker' ? [440, 587] : [260, 330];
        notes.forEach((f, idx) => {
          const start = now + idx * 0.04;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.16 * vol, start);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.075);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.08);
        });
      }
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Authentic Perkins Brailler Brass Margin Bell (rings when 5 cells remain on a line!)
   */
  public playMarginBell(forceTest = false, packOverride?: Exclude<TypingSoundPackId, 'off'>) {
    if (!forceTest && !this.settings.marginBellEnabled) return;
    const pack = packOverride || this.getEffectivePack() || (forceTest ? 'perkins' : null);
    if (!pack) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const vol = Math.max(forceTest ? 0.35 : 0, this.getVol());
    if (vol <= 0.001) return;
    const now = ctx.currentTime;

    try {
      if (pack === 'perkins' || pack === 'typewriter') {
        // Authentic brass bell with metallic inharmonic overtones & clapper ping
        const baseFreq = pack === 'perkins' ? 2093.0 : 2349.3; // C7 (Perkins) or D7 (Typewriter)
        const partials = [
          { ratio: 1.0, amp: 0.26, dur: 0.85 },
          { ratio: 2.02, amp: 0.14, dur: 0.52 },
          { ratio: 2.76, amp: 0.09, dur: 0.35 },
          { ratio: 4.07, amp: 0.05, dur: 0.20 }
        ];

        partials.forEach(({ ratio, amp, dur }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq * ratio, now);

          gain.gain.setValueAtTime(0.0005, now);
          gain.gain.linearRampToValueAtTime(amp * vol, now + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.02);
        });

        // Metallic clapper strike transient
        const clapper = ctx.createBufferSource();
        clapper.buffer = this.getNoiseBuffer(ctx, 0.012);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(4200, now);
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.18 * vol, now);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
        clapper.connect(hp);
        hp.connect(cGain);
        cGain.connect(ctx.destination);
        clapper.start(now);
      } else if (pack === 'mechanical') {
        // Crisp two-tone metallic ping
        [1568, 2093].forEach((f, idx) => {
          const start = now + idx * 0.055;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.18 * vol, start);
          g.gain.exponentialRampToValueAtTime(0.0005, start + 0.32);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.34);
        });
      } else if (pack === 'braille-notetaker') {
        // Pleasant clean notetaker double chime
        [880, 1318.5].forEach((f, idx) => {
          const start = now + idx * 0.06;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, start);
          g.gain.setValueAtTime(0.16 * vol, start);
          g.gain.exponentialRampToValueAtTime(0.0005, start + 0.25);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.27);
        });
      } else {
        // soft-tap: warm marimba bell chime
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5, now);
        g.gain.setValueAtTime(0.16 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      }
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Sound effect for page flip
   */
  public playPageTurn() {
    if (!this.isEnabled()) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const vol = this.getVol();

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.frequency.setValueAtTime(280, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(480, ctx.currentTime + 0.08);
      osc.type = 'sine';

      gain.gain.setValueAtTime(0.10 * vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // Ignore audio synthesis errors
    }
  }

  /**
   * Subtle low tactile bump when pressing previous on line 1 or next on last line
   */
  public playBoundaryBump() {
    if (!this.isEnabled()) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const vol = this.getVol();

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.09);
      osc.type = 'sine';

      gain.gain.setValueAtTime(0.14 * vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {
      // Ignore audio synthesis errors
    }
  }

  private welcomeGainNode: GainNode | null = null;
  private welcomeStopTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Stops welcome theme music if currently playing
   */
  public stopWelcomeMusic() {
    if (this.welcomeStopTimer) {
      clearTimeout(this.welcomeStopTimer);
      this.welcomeStopTimer = null;
    }
    if (this.welcomeGainNode && this.ctx) {
      try {
        this.welcomeGainNode.gain.cancelScheduledValues(this.ctx.currentTime);
        this.welcomeGainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.15);
      } catch {
        // Ignore
      }
      this.welcomeGainNode = null;
    }
  }

  /**
   * Warm musical chime & chord progression for the SBraille welcome announcement.
   * Resolves with boolean indicating whether Web Audio was unlocked & audible.
   */
  public async playWelcomeMusic(): Promise<boolean> {
    const ctx = this.getContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (ctx.state !== 'running') {
        return false;
      }

      this.stopWelcomeMusic();

      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.22, now + 0.15);
      masterGain.gain.setValueAtTime(0.20, now + 2.2);
      masterGain.gain.linearRampToValueAtTime(0.08, now + 3.4); // Duck gently during voiceover
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.8);
      masterGain.connect(ctx.destination);
      this.welcomeGainNode = masterGain;

      const melodyNotes = [
        { f: 261.63, start: 0.00, dur: 1.5, type: 'sine' as OscillatorType, vol: 0.16 },
        { f: 329.63, start: 0.18, dur: 1.4, type: 'sine' as OscillatorType, vol: 0.15 },
        { f: 392.00, start: 0.36, dur: 1.4, type: 'sine' as OscillatorType, vol: 0.15 },
        { f: 493.88, start: 0.54, dur: 1.3, type: 'sine' as OscillatorType, vol: 0.14 },
        { f: 587.33, start: 0.72, dur: 1.4, type: 'triangle' as OscillatorType, vol: 0.10 },
        { f: 523.25, start: 1.15, dur: 1.5, type: 'sine' as OscillatorType, vol: 0.16 },
        { f: 659.25, start: 1.45, dur: 1.5, type: 'sine' as OscillatorType, vol: 0.15 },
        { f: 783.99, start: 1.75, dur: 1.7, type: 'sine' as OscillatorType, vol: 0.14 },
        { f: 1046.50, start: 2.05, dur: 2.0, type: 'sine' as OscillatorType, vol: 0.11 },
      ];

      melodyNotes.forEach(({ f, start, dur, type, vol }) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(f, now + start);

        noteGain.gain.setValueAtTime(0.001, now + start);
        noteGain.gain.linearRampToValueAtTime(vol, now + start + 0.04);
        noteGain.gain.exponentialRampToValueAtTime(0.0005, now + start + dur);

        osc.connect(noteGain);
        noteGain.connect(masterGain);

        osc.start(now + start);
        osc.stop(now + start + dur + 0.05);
      });

      const padFreqs = [130.81, 196.00, 261.63];
      padFreqs.forEach((pf, idx) => {
        const osc = ctx.createOscillator();
        const pGain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(pf, now);

        pGain.gain.setValueAtTime(0.001, now);
        pGain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.06, now + 0.45);
        pGain.gain.setValueAtTime(idx === 0 ? 0.09 : 0.05, now + 2.8);
        pGain.gain.exponentialRampToValueAtTime(0.0005, now + 5.6);

        osc.connect(pGain);
        pGain.connect(masterGain);

        osc.start(now);
        osc.stop(now + 5.7);
      });

      this.welcomeStopTimer = setTimeout(() => {
        this.welcomeGainNode = null;
      }, 5800);

      return true;
    } catch {
      return false;
    }
  }

  private farewellGainNode: GainNode | null = null;
  private farewellStopTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Immediately fades out and stops closing farewell music if currently playing
   */
  public stopFarewellMusic() {
    if (this.farewellStopTimer) {
      clearTimeout(this.farewellStopTimer);
      this.farewellStopTimer = null;
    }
    if (this.farewellGainNode && this.ctx) {
      try {
        this.farewellGainNode.gain.cancelScheduledValues(this.ctx.currentTime);
        this.farewellGainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.25);
      } catch {
        // Ignore
      }
      this.farewellGainNode = null;
    }
  }

  /**
   * Smoothly fades out closing farewell music over the requested duration (default 0.65s)
   * right after the recorded "Allah Hafiz" voice finishes speaking.
   */
  public fadeOutFarewellMusic(fadeSec: number = 0.65) {
    if (this.farewellStopTimer) {
      clearTimeout(this.farewellStopTimer);
      this.farewellStopTimer = null;
    }
    if (this.farewellGainNode && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.farewellGainNode.gain.cancelScheduledValues(now);
        const currentVal = Math.max(0.001, this.farewellGainNode.gain.value || 0.08);
        this.farewellGainNode.gain.setValueAtTime(currentVal, now);
        this.farewellGainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // Ignore
      }
      this.farewellStopTimer = setTimeout(() => {
        this.farewellGainNode = null;
      }, Math.ceil(fadeSec * 1000) + 100);
    }
  }

  /**
   * Gentle, warm closing musical bed & resolving chime progression for the SBraille exit
   * ("Allah Hafiz") announcement. Rotates across 5 distinct musical arrangements so both
   * the natural voice and accompanying music change every time the user exits.
   */
  public async playFarewellMusic(variationIdx: number = 0): Promise<boolean> {
    const ctx = this.getContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (ctx.state !== 'running') {
        return false;
      }

      this.stopWelcomeMusic();
      this.stopFarewellMusic();

      const slot = ((variationIdx % 5) + 5) % 5;
      const now = ctx.currentTime;
      const totalBedSec = 14.5;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.20, now + 0.35);
      // Duck gently while the recorded natural "Allah Hafiz" voice speaks
      masterGain.gain.setValueAtTime(0.18, now + 1.2);
      masterGain.gain.linearRampToValueAtTime(0.085, now + 2.1);
      masterGain.gain.setValueAtTime(0.085, now + 11.5);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalBedSec);
      masterGain.connect(ctx.destination);
      this.farewellGainNode = masterGain;

      type NoteSpec = { f: number; start: number; dur: number; type: OscillatorType; vol: number };

      const arrangements: Array<{ notes: NoteSpec[]; padFreqs: number[] }> = [
        // 0: Twilight C-Major descending warm resolution
        {
          padFreqs: [130.81, 196.00, 261.63, 329.63],
          notes: [
            { f: 783.99, start: 0.00, dur: 1.6, type: 'sine', vol: 0.14 },
            { f: 659.25, start: 0.35, dur: 1.6, type: 'sine', vol: 0.14 },
            { f: 587.33, start: 0.72, dur: 1.7, type: 'triangle', vol: 0.10 },
            { f: 523.25, start: 1.15, dur: 2.2, type: 'sine', vol: 0.15 },
            { f: 392.00, start: 3.40, dur: 2.2, type: 'sine', vol: 0.10 },
            { f: 493.88, start: 5.40, dur: 2.0, type: 'sine', vol: 0.09 },
            { f: 523.25, start: 7.40, dur: 2.5, type: 'sine', vol: 0.11 },
            { f: 659.25, start: 9.60, dur: 2.4, type: 'sine', vol: 0.10 },
            { f: 523.25, start: 11.2, dur: 2.8, type: 'sine', vol: 0.12 },
          ],
        },
        // 1: Soft F-Major Lydian harp cadence
        {
          padFreqs: [174.61, 220.00, 261.63, 349.23],
          notes: [
            { f: 698.46, start: 0.00, dur: 1.5, type: 'sine', vol: 0.13 },
            { f: 659.25, start: 0.32, dur: 1.5, type: 'sine', vol: 0.13 },
            { f: 523.25, start: 0.68, dur: 1.8, type: 'triangle', vol: 0.11 },
            { f: 440.00, start: 1.10, dur: 2.2, type: 'sine', vol: 0.14 },
            { f: 523.25, start: 3.20, dur: 2.0, type: 'sine', vol: 0.10 },
            { f: 587.33, start: 5.10, dur: 2.1, type: 'sine', vol: 0.10 },
            { f: 523.25, start: 7.20, dur: 2.3, type: 'sine', vol: 0.10 },
            { f: 440.00, start: 9.40, dur: 2.4, type: 'sine', vol: 0.10 },
            { f: 349.23, start: 11.2, dur: 2.8, type: 'sine', vol: 0.12 },
          ],
        },
        // 2: Peaceful G-Major sunset bell harmonics
        {
          padFreqs: [196.00, 246.94, 293.66, 392.00],
          notes: [
            { f: 783.99, start: 0.00, dur: 1.7, type: 'sine', vol: 0.13 },
            { f: 739.99, start: 0.36, dur: 1.5, type: 'sine', vol: 0.12 },
            { f: 587.33, start: 0.76, dur: 1.8, type: 'triangle', vol: 0.10 },
            { f: 493.88, start: 1.22, dur: 2.2, type: 'sine', vol: 0.14 },
            { f: 587.33, start: 3.50, dur: 2.2, type: 'sine', vol: 0.10 },
            { f: 659.25, start: 5.70, dur: 2.1, type: 'sine', vol: 0.09 },
            { f: 587.33, start: 7.80, dur: 2.2, type: 'sine', vol: 0.10 },
            { f: 493.88, start: 9.80, dur: 2.4, type: 'sine', vol: 0.10 },
            { f: 392.00, start: 11.4, dur: 2.6, type: 'sine', vol: 0.12 },
          ],
        },
        // 3: Calm D-Major evening lullaby progression
        {
          padFreqs: [146.83, 220.00, 293.66, 369.99],
          notes: [
            { f: 587.33, start: 0.00, dur: 1.7, type: 'sine', vol: 0.14 },
            { f: 739.99, start: 0.38, dur: 1.6, type: 'sine', vol: 0.13 },
            { f: 659.25, start: 0.80, dur: 1.7, type: 'triangle', vol: 0.10 },
            { f: 587.33, start: 1.25, dur: 2.3, type: 'sine', vol: 0.14 },
            { f: 440.00, start: 3.60, dur: 2.2, type: 'sine', vol: 0.10 },
            { f: 493.88, start: 5.80, dur: 2.1, type: 'sine', vol: 0.09 },
            { f: 587.33, start: 8.00, dur: 2.3, type: 'sine', vol: 0.10 },
            { f: 440.00, start: 10.2, dur: 2.3, type: 'sine', vol: 0.10 },
            { f: 293.66, start: 11.5, dur: 2.6, type: 'sine', vol: 0.12 },
          ],
        },
        // 4: Serene A-Minor to C-Major uplifting closing cadence
        {
          padFreqs: [110.00, 164.81, 220.00, 261.63],
          notes: [
            { f: 659.25, start: 0.00, dur: 1.6, type: 'sine', vol: 0.14 },
            { f: 523.25, start: 0.34, dur: 1.6, type: 'sine', vol: 0.13 },
            { f: 493.88, start: 0.72, dur: 1.7, type: 'triangle', vol: 0.10 },
            { f: 440.00, start: 1.15, dur: 2.1, type: 'sine', vol: 0.14 },
            { f: 523.25, start: 3.40, dur: 2.1, type: 'sine', vol: 0.10 },
            { f: 587.33, start: 5.50, dur: 2.1, type: 'sine', vol: 0.09 },
            { f: 659.25, start: 7.70, dur: 2.2, type: 'sine', vol: 0.10 },
            { f: 587.33, start: 9.80, dur: 2.0, type: 'sine', vol: 0.09 },
            { f: 523.25, start: 11.3, dur: 2.8, type: 'sine', vol: 0.12 },
          ],
        },
      ];

      const chosen = arrangements[slot];

      chosen.notes.forEach(({ f, start, dur, type, vol }) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, now + start);

        noteGain.gain.setValueAtTime(0.001, now + start);
        noteGain.gain.linearRampToValueAtTime(vol, now + start + 0.06);
        noteGain.gain.exponentialRampToValueAtTime(0.0005, now + start + dur);

        osc.connect(noteGain);
        noteGain.connect(masterGain);

        osc.start(now + start);
        osc.stop(now + start + dur + 0.08);
      });

      chosen.padFreqs.forEach((pf, idx) => {
        const osc = ctx.createOscillator();
        const pGain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(pf, now);

        pGain.gain.setValueAtTime(0.001, now);
        pGain.gain.linearRampToValueAtTime(idx === 0 ? 0.09 : 0.05, now + 0.6);
        pGain.gain.setValueAtTime(idx === 0 ? 0.075 : 0.04, now + 11.2);
        pGain.gain.exponentialRampToValueAtTime(0.0005, now + totalBedSec);

        osc.connect(pGain);
        pGain.connect(masterGain);

        osc.start(now);
        osc.stop(now + totalBedSec + 0.1);
      });

      this.farewellStopTimer = setTimeout(() => {
        this.farewellGainNode = null;
      }, Math.ceil(totalBedSec * 1000) + 150);

      return true;
    } catch {
      return false;
    }
  }
}

export const audioFeedback = new AudioFeedbackManager();
