/**
 * SBraille v1.0 Original Copyright-Free Ambient Background Music Composer
 * Pure Web Audio API synthesis — 100% original, royalty-free, zero external dependencies, works offline.
 * Features warm studio chord progressions, smooth broadcast ducking during voiceover, and real-time volume control.
 */

export type TourMusicMood = 'studio-warm' | 'soft-strings' | 'gentle-pluck' | 'off';

export interface TourMusicMoodMeta {
  id: TourMusicMood;
  labelEn: string;
  labelUr: string;
}

export const TOUR_MUSIC_MOODS: TourMusicMoodMeta[] = [
  { id: 'studio-warm', labelEn: 'Warm Studio Piano', labelUr: 'پُرسکون اسٹوڈیو پیانو' },
  { id: 'soft-strings', labelEn: 'Soft Ambient Strings', labelUr: 'نرم اسٹرنگز میوزک' },
  { id: 'gentle-pluck', labelEn: 'Calm Acoustic Pluck', labelUr: 'مدھم ایکوسٹک دھن' },
  { id: 'off', labelEn: 'Music Off', labelUr: 'میوزک بند' }
];

// Uplifting, calm studio chord progression (Cmaj9 -> Am9 -> Fmaj9 -> G6/9) in Hz
const STUDIO_CHORDS: number[][] = [
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [110.0, 164.81, 220.0, 246.94, 329.63],  // Am9
  [87.31, 174.61, 220.0, 261.63, 329.63],  // Fmaj9
  [98.0, 196.0, 246.94, 293.66, 329.63],   // G6
  [130.81, 196.0, 261.63, 293.66, 392.0],  // Cadd9
  [164.81, 196.0, 246.94, 293.66, 392.0],  // Em7
  [87.31, 174.61, 220.0, 261.63, 349.23],  // Fmaj7
  [98.0, 146.83, 196.0, 246.94, 293.66]    // Gsus -> G
];

const ARPEGGIO_NOTES = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25];

class TourBackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private recordDestination: MediaStreamAudioDestinationNode | null = null;
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;

  private isPlaying = false;
  private mood: TourMusicMood = 'studio-warm';
  private volume = 0.24; // 0..1 user music volume
  private isDucked = false;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.lowpass = this.ctx.createBiquadFilter();
      this.lowpass.type = 'lowpass';
      this.lowpass.frequency.value = 1850;
      this.lowpass.Q.value = 0.6;

      this.duckGain = this.ctx.createGain();
      this.duckGain.gain.value = 1.0;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.lowpass.connect(this.duckGain);
      this.duckGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getAudioContext(): AudioContext | null {
    return this.ensureContext();
  }

  /**
   * Connects the music bus to a MediaStreamDestination for live tour video recording.
   */
  public connectRecordingDestination(dest: MediaStreamAudioDestinationNode | null) {
    if (this.recordDestination && this.masterGain) {
      try {
        this.masterGain.disconnect(this.recordDestination);
      } catch {
        // ignore disconnect errors
      }
    }
    this.recordDestination = dest;
    if (dest && this.masterGain) {
      try {
        this.masterGain.connect(dest);
      } catch {
        // ignore connect errors
      }
    }
  }

  public setMood(nextMood: TourMusicMood) {
    this.mood = nextMood;
    if (nextMood === 'off') {
      this.stop();
    } else if (this.isPlaying) {
      this.applyMasterGain();
    }
  }

  public getMood(): TourMusicMood {
    return this.mood;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyMasterGain();
  }

  public getVolume(): number {
    return this.volume;
  }

  /**
   * Broadcast-style smooth ducking: gently lowers background music while narrator speaks,
   * then swells warmly between chapters.
   */
  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    const ctx = this.ctx;
    if (!ctx || !this.duckGain) return;
    const now = ctx.currentTime;
    const target = ducked ? 0.42 : 1.0;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(target, now, 0.28);
  }

  private applyMasterGain() {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const target = this.isPlaying && this.mood !== 'off' ? Math.max(0.0001, this.volume * 0.42) : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.25);
  }

  private scheduleBeat() {
    if (!this.isPlaying || this.mood === 'off') return;
    const ctx = this.ctx;
    const out = this.lowpass;
    if (!ctx || !out) return;

    const now = ctx.currentTime + 0.04;
    const chordIdx = Math.floor(this.stepIdx / 2) % STUDIO_CHORDS.length;
    const chord = STUDIO_CHORDS[chordIdx];
    const isDownbeat = this.stepIdx % 2 === 0;

    if (this.mood === 'studio-warm') {
      // Warm Rhodes-style electric piano pad on downbeats + gentle bell harmonic on off-beats
      if (isDownbeat) {
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc2.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          osc2.frequency.setValueAtTime(freq * 2, now);

          const amp = i === 0 ? 0.14 : 0.085;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(amp, now + 0.18 + i * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 4.4);

          const g2 = ctx.createGain();
          g2.gain.value = 0.12;
          osc.connect(gain);
          osc2.connect(g2);
          g2.connect(gain);
          gain.connect(out);

          osc.start(now + i * 0.03);
          osc2.start(now + i * 0.03);
          osc.stop(now + 4.5);
          osc2.stop(now + 4.5);
        });
      } else {
        // Gentle melodic sparkle note
        const noteFreq = ARPEGGIO_NOTES[this.stepIdx % ARPEGGIO_NOTES.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.2);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 2.3);
      }
    } else if (this.mood === 'soft-strings') {
      // Lush slow ambient string swell on downbeats
      if (isDownbeat) {
        chord.slice(0, 4).forEach((freq, i) => {
          const oscA = ctx.createOscillator();
          const oscB = ctx.createOscillator();
          const gain = ctx.createGain();
          oscA.type = 'sawtooth';
          oscB.type = 'triangle';
          oscA.frequency.setValueAtTime(freq, now);
          oscB.frequency.setValueAtTime(freq * 1.003, now); // subtle warm chorus detune

          const strFilter = ctx.createBiquadFilter();
          strFilter.type = 'lowpass';
          strFilter.frequency.value = 680 + i * 110;

          const amp = i === 0 ? 0.08 : 0.055;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(amp, now + 1.1);
          gain.gain.linearRampToValueAtTime(amp * 0.75, now + 3.2);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + 4.6);

          oscA.connect(strFilter);
          oscB.connect(strFilter);
          strFilter.connect(gain);
          gain.connect(out);

          oscA.start(now);
          oscB.start(now);
          oscA.stop(now + 4.7);
          oscB.stop(now + 4.7);
        });
      }
    } else if (this.mood === 'gentle-pluck') {
      // Soft acoustic harp / marimba arpeggio pulses
      const freqs = isDownbeat ? [chord[0], chord[2], chord[4]] : [chord[1], chord[3], ARPEGGIO_NOTES[this.stepIdx % ARPEGGIO_NOTES.length]];
      freqs.forEach((f, idx) => {
        const startAt = now + idx * 0.42;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(0.085, startAt + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0006, startAt + 1.4);
        osc.connect(gain);
        gain.connect(out);
        osc.start(startAt);
        osc.stop(startAt + 1.5);
      });
    }

    this.stepIdx = (this.stepIdx + 1) % 64;
  }

  public start() {
    if (this.mood === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.isPlaying) {
      this.applyMasterGain();
      return;
    }

    this.isPlaying = true;
    this.applyMasterGain();
    this.setDucked(this.isDucked);
    this.scheduleBeat();

    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => {
      this.scheduleBeat();
    }, 2150);
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.applyMasterGain();
  }
}

export const tourBackgroundMusic = new TourBackgroundMusicEngine();
