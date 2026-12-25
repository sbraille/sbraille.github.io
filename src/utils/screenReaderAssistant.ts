/**
 * SBraille Screen Reader Assistant & TalkBack Companion
 * Optimized for Android 8 to 17 TalkBack, NVDA, JAWS, VoiceOver, and totally blind users.
 *
 * Speech Output Modes (prevents speaking double with active screen readers):
 * - 'silent' (DEFAULT — In-App Speech OFF): Disables in-app voice and redundant ARIA live
 *   announcements so TalkBack, VoiceOver, NVDA, and JAWS speak native controls cleanly once.
 * - 'screen-reader': Adds extra throttled ARIA Live status announcements (still no Web Speech).
 * - 'self-voicing': Enables built-in Web Speech voice announcements (when no OS screen reader is active).
 */

export type SpeechMode = 'screen-reader' | 'self-voicing' | 'silent';

const WELCOME_CACHE_NAME = 'sbraille-welcome-voices-v4';
const WELCOME_STORAGE_KEY = 'sbraille_welcome_voice_idx';
const WELCOME_AUTO_STORAGE_KEY = 'sbraille_welcome_on_launch';
const FAREWELL_CACHE_NAME = 'sbraille-farewell-voices-v1';
const FAREWELL_STORAGE_KEY = 'sbraille_farewell_voice_idx';
const SPEECH_MODE_STORAGE_KEY = 'sbraille_speech_mode_v2';

const NATURAL_VOICE_META = [
  { id: 'kore', label: 'Kore (Natural Warm Female)' },
  { id: 'puck', label: 'Puck (Natural Friendly Male)' },
  { id: 'zephyr', label: 'Zephyr (Natural Bright Voice)' },
  { id: 'charon', label: 'Charon (Natural Deep Male)' },
  { id: 'fenrir', label: 'Fenrir (Natural Expressive Male)' },
] as const;

export const FAREWELL_VOICE_VARIATIONS = [
  {
    id: 'kore',
    label: 'Kore (Natural Warm Female)',
    musicTitle: 'Twilight C-Major Chime',
    script:
      'Thank you for using S Braille, Version 1.0. May every dot bring clarity and light to your work. Made with love and care by Shahid Sohail Zafar. Allah Hafiz, and see you again soon.',
  },
  {
    id: 'puck',
    label: 'Puck (Natural Friendly Male)',
    musicTitle: 'Soft Lydian Harp Cadence',
    script:
      'Closing S Braille, Version 1.0. Your Braille journey is always safe and ready whenever you return. Warm wishes from Shahid Sohail Zafar. Take care, and Allah Hafiz.',
  },
  {
    id: 'zephyr',
    label: 'Zephyr (Natural Bright Voice)',
    musicTitle: 'Sunset Bell Harmonics',
    script:
      'You are leaving S Braille, Version 1.0 — every dot, every device, everywhere. Wishing you peace, ease, and inspiration until next time. Allah Hafiz!',
  },
  {
    id: 'charon',
    label: 'Charon (Natural Deep Male)',
    musicTitle: 'Evening Lullaby Chord',
    script:
      'S Braille, Version 1.0 is now signing off. Thank you for writing and reading with us today. Crafted with care by Shahid Sohail Zafar. Stay blessed, and Allah Hafiz.',
  },
  {
    id: 'fenrir',
    label: 'Fenrir (Natural Expressive Male)',
    musicTitle: 'Serene Closing Resolution',
    script:
      'Thank you for spending time with S Braille, Version 1.0. May your words reach every fingertip with grace. Until we meet again — Allah Hafiz!',
  },
] as const;

function normalizeSpokenBrand(text: string): string {
  return text.replace(/\bSBraille\b/gi, 'S Braille');
}

interface CachedClientWelcomeAudio {
  audioUrl: string;
  voiceLabel: string;
  script: string;
}

export interface FarewellPlaybackResult {
  voiceLabel: string;
  musicTitle: string;
  script: string;
  variationIdx: number;
  playedRecordedAudio: boolean;
}

class ScreenReaderManager {
  private speechMode: SpeechMode = 'silent';
  private speechRate: number = 1.15;
  private speechPitch: number = 1.0;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentWelcomeAudio: HTMLAudioElement | null = null;
  private currentFarewellAudio: HTMLAudioElement | null = null;
  private ariaLivePoliteEl: HTMLElement | null = null;
  private ariaLiveAssertiveEl: HTMLElement | null = null;
  private politeTimer: ReturnType<typeof setTimeout> | null = null;
  private assertiveTimer: ReturnType<typeof setTimeout> | null = null;
  private lastPoliteText: string = '';
  private lastPoliteTime: number = 0;
  private isWelcomePlaying: boolean = false;
  private isFarewellPlaying: boolean = false;
  private welcomeAnnouncementEnabled: boolean = true;
  private clientVoiceCache: Map<number, CachedClientWelcomeAudio> = new Map();
  private clientFarewellCache: Map<number, CachedClientWelcomeAudio> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      const storedMode = localStorage.getItem(SPEECH_MODE_STORAGE_KEY);
      if (storedMode === 'screen-reader' || storedMode === 'self-voicing' || storedMode === 'silent') {
        this.speechMode = storedMode;
      } else {
        // Default to 'silent' (In-App Speech OFF) so TalkBack, VoiceOver, NVDA, and JAWS never speak double
        this.speechMode = 'silent';
      }

      const storedWelcomeAuto = localStorage.getItem(WELCOME_AUTO_STORAGE_KEY);
      // Welcome announcement on launch is ON by default unless explicitly turned off by the user
      this.welcomeAnnouncementEnabled = storedWelcomeAuto !== 'false';

      const storedRate = localStorage.getItem('sbraille_speech_rate');
      if (storedRate !== null) {
        const parsed = parseFloat(storedRate);
        if (!isNaN(parsed) && parsed >= 0.5 && parsed <= 2.5) {
          this.speechRate = parsed;
        }
      }

      const storedPitch = localStorage.getItem('sbraille_speech_pitch');
      if (storedPitch !== null) {
        const parsed = parseFloat(storedPitch);
        if (!isNaN(parsed) && parsed >= 0.5 && parsed <= 2.0) {
          this.speechPitch = parsed;
        }
      }
    }
  }

  public initAriaLive(politeEl: HTMLElement, assertiveEl: HTMLElement) {
    this.ariaLivePoliteEl = politeEl;
    this.ariaLiveAssertiveEl = assertiveEl;
  }

  public getSpeechMode(): SpeechMode {
    return this.speechMode;
  }

  public setSpeechMode(mode: SpeechMode) {
    this.speechMode = mode;
    if (typeof window !== 'undefined') {
      localStorage.setItem(SPEECH_MODE_STORAGE_KEY, mode);
      localStorage.setItem('sbraille_voice_guidance', (mode === 'self-voicing').toString());
    }
    this.stopSpeech();

    const label =
      mode === 'silent'
        ? 'In-app speech turned off for best experience with screen readers.'
        : mode === 'screen-reader'
        ? 'Extra screen reader ARIA cues enabled. Built-in app voice remains off.'
        : 'Built-in S Braille app voice enabled.';

    if (mode !== 'silent') {
      this.updateAriaLive(label, 'assertive');
    } else {
      // Clear any pending ARIA live text so nothing echoes after muting
      if (this.ariaLivePoliteEl) this.ariaLivePoliteEl.textContent = '';
      if (this.ariaLiveAssertiveEl) this.ariaLiveAssertiveEl.textContent = '';
    }
    if (mode === 'self-voicing') {
      this.speakWebSpeech(label, true);
    }
  }

  public cycleSpeechMode(): SpeechMode {
    const order: SpeechMode[] = ['silent', 'screen-reader', 'self-voicing'];
    const idx = order.indexOf(this.speechMode);
    const next = order[(idx + 1) % order.length];
    this.setSpeechMode(next);
    return next;
  }

  public isVoiceEnabled(): boolean {
    return this.speechMode === 'self-voicing';
  }

  public setVoiceEnabled(enabled: boolean) {
    this.setSpeechMode(enabled ? 'self-voicing' : 'silent');
  }

  public toggleVoice(): boolean {
    const nextEnabled = this.speechMode !== 'self-voicing';
    this.setSpeechMode(nextEnabled ? 'self-voicing' : 'silent');
    return nextEnabled;
  }

  public isWelcomeAnnouncementEnabled(): boolean {
    return this.welcomeAnnouncementEnabled;
  }

  public setWelcomeAnnouncementEnabled(enabled: boolean) {
    this.welcomeAnnouncementEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem(WELCOME_AUTO_STORAGE_KEY, enabled ? 'true' : 'false');
    }
  }

  public getSpeechRate(): number {
    return this.speechRate;
  }

  public setSpeechRate(rate: number) {
    this.speechRate = Math.min(2.5, Math.max(0.5, rate));
    if (typeof window !== 'undefined') {
      localStorage.setItem('sbraille_speech_rate', this.speechRate.toString());
    }
  }

  public getSpeechPitch(): number {
    return this.speechPitch;
  }

  public setSpeechPitch(pitch: number) {
    this.speechPitch = Math.min(2.0, Math.max(0.5, pitch));
    if (typeof window !== 'undefined') {
      localStorage.setItem('sbraille_speech_pitch', this.speechPitch.toString());
    }
  }

  /**
   * Triggers Android tactile haptic vibration (Android 8-17)
   */
  public vibrate(pattern: number | number[] = 25) {
    if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore vibration errors if not permitted
      }
    }
  }

  /**
   * Stop any current speech or welcome audio playback immediately
   */
  public stopSpeech() {
    this.isWelcomePlaying = false;
    if (this.currentWelcomeAudio) {
      try {
        this.currentWelcomeAudio.pause();
        this.currentWelcomeAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.currentWelcomeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Stops any active farewell ("Allah Hafiz") recorded audio
   */
  public stopFarewellAudio() {
    this.isFarewellPlaying = false;
    if (this.currentFarewellAudio) {
      try {
        this.currentFarewellAudio.pause();
        this.currentFarewellAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.currentFarewellAudio = null;
    }
  }

  /**
   * Checks if speech synthesizer or recorded welcome/farewell voice is currently speaking
   */
  public isSpeaking(): boolean {
    if (this.isWelcomePlaying || this.isFarewellPlaying) return true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.speaking;
    }
    return false;
  }

  private updateAriaLive(spokenMessage: string, priority: 'polite' | 'assertive') {
    const now = Date.now();
    if (priority === 'polite') {
      // Avoid flooding TalkBack with identical consecutive polite updates within 450ms
      if (spokenMessage === this.lastPoliteText && now - this.lastPoliteTime < 450) {
        return;
      }
      this.lastPoliteText = spokenMessage;
      this.lastPoliteTime = now;

      if (this.politeTimer) clearTimeout(this.politeTimer);
      if (this.ariaLivePoliteEl) {
        this.ariaLivePoliteEl.textContent = '';
        this.politeTimer = setTimeout(() => {
          if (this.ariaLivePoliteEl) this.ariaLivePoliteEl.textContent = spokenMessage;
        }, 45);
      }
    } else if (this.ariaLiveAssertiveEl) {
      if (this.assertiveTimer) clearTimeout(this.assertiveTimer);
      this.ariaLiveAssertiveEl.textContent = '';
      this.assertiveTimer = setTimeout(() => {
        if (this.ariaLiveAssertiveEl) this.ariaLiveAssertiveEl.textContent = spokenMessage;
      }, 45);
    }
  }

  private speakWebSpeech(spokenMessage: string, interrupt: boolean = true) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (interrupt) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(spokenMessage);
      utterance.rate = this.speechRate;
      utterance.pitch = this.speechPitch;
      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis failures
    }
  }

  /**
   * Announces a message ONLY when in-app speech/cues are enabled.
   * When speechMode is 'silent' (DEFAULT — In-App Speech OFF), neither Web Speech nor
   * ARIA live echoes are emitted so TalkBack, VoiceOver, NVDA, and JAWS never speak double.
   */
  public announce(message: string, priority: 'polite' | 'assertive' = 'polite', speakVoice: boolean = true) {
    if (!message) return;

    // Default 'silent' mode: complete silence from in-app speech & redundant live regions
    // so the user's screen reader speaks every control cleanly once without double-speaking.
    if (this.speechMode === 'silent') {
      return;
    }

    const spokenMessage = normalizeSpokenBrand(message);

    // Do not disrupt recorded welcome or farewell ("Allah Hafiz") audio with background polite events
    if ((this.isWelcomePlaying || this.isFarewellPlaying) && priority === 'polite') {
      return;
    }

    this.updateAriaLive(spokenMessage, priority);

    // Built-in Web Speech ONLY runs during general announce() when user chooses 'self-voicing' mode
    if (this.speechMode === 'self-voicing' && speakVoice) {
      if (priority === 'assertive' && this.isWelcomePlaying) {
        this.stopSpeech();
      }
      this.speakWebSpeech(spokenMessage, true);
    }
  }

  /**
   * Reads a longer passage or book page aloud on EXPLICIT user request ("Read Aloud" / "Read Page").
   * Always speaks clearly regardless of screen-reader auto-speech muting because user tapped Read Aloud.
   */
  public readText(text: string, onEnd?: () => void) {
    if (!text || !text.trim()) {
      this.announce('Empty document', 'polite');
      if (onEnd) onEnd();
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        this.stopSpeech();
        const utterance = new SpeechSynthesisUtterance(normalizeSpokenBrand(text));
        utterance.rate = this.speechRate;
        utterance.pitch = this.speechPitch;
        if (onEnd) {
          utterance.onend = onEnd;
          utterance.onerror = onEnd;
        }
        this.currentUtterance = utterance;
        window.speechSynthesis.speak(utterance);
      } catch {
        if (onEnd) onEnd();
      }
    } else if (onEnd) {
      onEnd();
    }
  }

  /**
   * Announces cursor location inside editors cleanly without hijacking native TalkBack echo
   */
  public announceCursor(line: number, col: number, charUnderCursor?: string) {
    let msg = `Line ${line}, Column ${col}`;
    if (charUnderCursor) {
      if (charUnderCursor === ' ') {
        msg += '. Space';
      } else if (charUnderCursor === '\n') {
        msg += '. New line';
      } else {
        msg += `. Character ${charUnderCursor}`;
      }
    }
    if (this.speechMode === 'self-voicing') {
      this.speakWebSpeech(msg, true);
    }
  }

  /**
   * Announces typing of a braille cell or Perkins chord concisely without overlapping OS screen readers
   */
  public announceKey(keyName: string, dotDescription?: string) {
    this.vibrate(18);
    if (this.speechMode === 'silent') return;
    const label =
      this.speechMode === 'self-voicing' && dotDescription
        ? `${keyName}, ${dotDescription}`
        : keyName;
    this.announce(label, 'polite', true);
  }

  /**
   * Preloads the upcoming natural welcome voice WAV into memory so user-gesture
   * playback starts immediately without losing the browser's activation token.
   */
  public preloadWelcomeVoice() {
    if (typeof window === 'undefined') return;
    const storedIdxStr = localStorage.getItem(WELCOME_STORAGE_KEY) || '0';
    let idx = parseInt(storedIdxStr, 10);
    if (isNaN(idx) || idx < 0) idx = 0;
    void this.fetchNaturalWelcomeAudio(idx);
    if (idx !== 0) {
      void this.fetchNaturalWelcomeAudio(0);
    }
  }

  /**
   * Reads/stores natural recorded welcome audio from Browser Cache API, bundled offline
   * /welcome-audio/ WAV files, or live /api/welcome-voice so natural studio voices always play.
   */
  private async fetchNaturalWelcomeAudio(voiceIdx: number): Promise<CachedClientWelcomeAudio | null> {
    const slot = ((voiceIdx % NATURAL_VOICE_META.length) + NATURAL_VOICE_META.length) % NATURAL_VOICE_META.length;
    const cached = this.clientVoiceCache.get(slot);
    if (cached) return cached;

    const voiceMeta = NATURAL_VOICE_META[slot];
    const cacheUrl = `/api/welcome-voice?voiceIdx=${slot}&v=4`;
    const staticWavUrl = `/welcome-audio/welcome-${voiceMeta.id}.wav?v=4`;
    const defaultScript =
      'Welcome to S Braille, Version 1.0! Every dot, every device, everywhere — your universal Braille transcriber, made with love and care by Shahid Sohail Zafar. Ready whenever you are.';

    // 1. Check Cache API first (works offline immediately!)
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(WELCOME_CACHE_NAME);
        const match = await cache.match(cacheUrl);
        if (match) {
          const data = await match.json();
          if (data?.audioBase64) {
            const entry = this.buildAudioEntry(data, slot, defaultScript);
            if (entry) {
              this.clientVoiceCache.set(slot, entry);
              return entry;
            }
          }
        }
      } catch {
        // Ignore Cache API read failure
      }
    }

    // 2. Try bundled/disk-cached static WAV file directly (instant offline & PWA cached!)
    try {
      const staticResp = await fetch(staticWavUrl, { cache: 'default' });
      if (staticResp.ok) {
        const contentType = staticResp.headers.get('content-type') || '';
        if (contentType.includes('audio') || contentType.includes('octet-stream')) {
          const blob = await staticResp.blob();
          if (blob.size > 1000) {
            const audioUrl = URL.createObjectURL(blob);
            const entry: CachedClientWelcomeAudio = {
              audioUrl,
              voiceLabel: voiceMeta.label,
              script: defaultScript,
            };
            this.clientVoiceCache.set(slot, entry);
            return entry;
          }
        }
      }
    } catch {
      // Fall through to live endpoint
    }

    // 3. Skip network call immediately when browser is offline
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return null;
    }

    // 4. Fetch live studio audio with generous timeout (Gemini TTS cold synthesis takes 5-10s)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const resp = await fetch(cacheUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!resp.ok) return null;
      const cloned = resp.clone();
      const data = await resp.json();
      if (!data?.audioBase64) return null;

      if (typeof caches !== 'undefined') {
        caches
          .open(WELCOME_CACHE_NAME)
          .then(cache => cache.put(cacheUrl, cloned))
          .catch(() => {});
      }

      const entry = this.buildAudioEntry(data, slot, defaultScript);
      if (entry) {
        this.clientVoiceCache.set(slot, entry);
        return entry;
      }
      return null;
    } catch {
      return null;
    }
  }

  private buildAudioEntry(data: any, slot: number, fallbackScript: string): CachedClientWelcomeAudio | null {
    try {
      const byteChars = atob(data.audioBase64);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNums);
      const blob = new Blob([byteArray], { type: data.mimeType || 'audio/wav' });
      const audioUrl = URL.createObjectURL(blob);

      return {
        audioUrl,
        voiceLabel: data.voiceLabel || data.voiceId || NATURAL_VOICE_META[slot]?.label || `Natural Voice ${slot + 1}`,
        script: data.script || fallbackScript,
      };
    } catch {
      return null;
    }
  }

  /**
   * Plays the official S Braille v1.0 welcome announcement strictly using a natural recorded studio voice
   * (preloaded / bundled offline WAV or live Gemini TTS). Never falls back to robotic OS TTS.
   */
  public async playWelcomeAnnouncement(
    onComplete?: (voiceName: string) => void,
    onBlocked?: () => void,
    onStarted?: (voiceName: string) => void
  ): Promise<string> {
    const defaultVoiceName = 'Natural Voice';
    if (typeof window === 'undefined') {
      if (onComplete) onComplete(defaultVoiceName);
      return defaultVoiceName;
    }

    this.stopSpeech();

    const storedIdxStr = localStorage.getItem(WELCOME_STORAGE_KEY) || '0';
    let idx = parseInt(storedIdxStr, 10);
    if (isNaN(idx) || idx < 0) idx = 0;

    // 1. Check in-memory preloaded voice synchronously first so autoplay/gesture token stays intact
    let recorded: CachedClientWelcomeAudio | null = this.clientVoiceCache.get(idx % NATURAL_VOICE_META.length) || null;
    if (!recorded) {
      for (let offset = 0; offset < NATURAL_VOICE_META.length; offset++) {
        const candidateIdx = (idx + offset) % NATURAL_VOICE_META.length;
        recorded = await this.fetchNaturalWelcomeAudio(candidateIdx);
        if (recorded) {
          idx = candidateIdx;
          break;
        }
      }
    }

    if (recorded) {
      try {
        const audio = new Audio(recorded.audioUrl);
        audio.volume = 1.0;
        this.currentWelcomeAudio = audio;
        this.isWelcomePlaying = true;

        return await new Promise<string>((resolve) => {
          let settled = false;
          const finish = (completed: boolean) => {
            if (settled) return;
            settled = true;
            this.isWelcomePlaying = false;
            this.currentWelcomeAudio = null;
            if (completed) {
              if (onComplete) onComplete(recorded!.voiceLabel);
            } else {
              if (onBlocked) onBlocked();
              else if (onComplete) onComplete(recorded!.voiceLabel);
            }
            resolve(recorded!.voiceLabel);
          };

          audio.onended = () => finish(true);
          audio.onerror = () => finish(false);

          audio
            .play()
            .then(() => {
              localStorage.setItem(WELCOME_STORAGE_KEY, ((idx + 1) % NATURAL_VOICE_META.length).toString());
              if (onStarted) onStarted(recorded!.voiceLabel);
            })
            .catch(() => {
              localStorage.setItem(WELCOME_STORAGE_KEY, (idx % NATURAL_VOICE_META.length).toString());
              finish(false);
            });
        });
      } catch {
        // Ignore unexpected Audio element error and notify cleanly without robotic OS TTS
      }
    }

    const fallbackNotice = 'Natural studio voice unavailable';
    this.updateAriaLive(
      'Welcome to S Braille, Version 1.0! Every dot, every device, everywhere — your universal Braille transcriber, made with love and care by Shahid Sohail Zafar.',
      'polite'
    );
    if (onComplete) onComplete(fallbackNotice);
    return fallbackNotice;
  }

  /**
   * Returns metadata for the next rotating Allah Hafiz farewell announcement slot
   */
  public getNextFarewellVariation(): {
    slot: number;
    voiceLabel: string;
    musicTitle: string;
    script: string;
  } {
    let idx = 0;
    if (typeof window !== 'undefined') {
      const storedIdxStr = localStorage.getItem(FAREWELL_STORAGE_KEY) || '0';
      const parsed = parseInt(storedIdxStr, 10);
      if (!isNaN(parsed) && parsed >= 0) idx = parsed;
    }
    const slot = idx % FAREWELL_VOICE_VARIATIONS.length;
    const meta = FAREWELL_VOICE_VARIATIONS[slot];
    return {
      slot,
      voiceLabel: meta.label,
      musicTitle: meta.musicTitle,
      script: meta.script,
    };
  }

  /**
   * Preloads the upcoming natural recorded "Allah Hafiz" farewell voice WAV into memory
   * so pressing Exit plays instantly without losing the browser's user-gesture token.
   */
  public preloadFarewellVoice() {
    if (typeof window === 'undefined') return;
    const { slot } = this.getNextFarewellVariation();
    void this.fetchNaturalFarewellAudio(slot);
    const nextSlot = (slot + 1) % FAREWELL_VOICE_VARIATIONS.length;
    if (nextSlot !== slot) {
      void this.fetchNaturalFarewellAudio(nextSlot);
    }
  }

  /**
   * Reads/stores natural recorded "Allah Hafiz" farewell audio from Browser Cache API,
   * bundled offline /farewell-audio/ WAV files, or live /api/farewell-voice.
   */
  private async fetchNaturalFarewellAudio(voiceIdx: number): Promise<CachedClientWelcomeAudio | null> {
    const slot =
      ((voiceIdx % FAREWELL_VOICE_VARIATIONS.length) + FAREWELL_VOICE_VARIATIONS.length) %
      FAREWELL_VOICE_VARIATIONS.length;
    const cached = this.clientFarewellCache.get(slot);
    if (cached) return cached;

    const voiceMeta = FAREWELL_VOICE_VARIATIONS[slot];
    const cacheUrl = `/api/farewell-voice?voiceIdx=${slot}&v=1`;
    const staticWavUrl = `/farewell-audio/farewell-${voiceMeta.id}.wav?v=1`;

    // 1. Check Cache API first (works offline immediately!)
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(FAREWELL_CACHE_NAME);
        const match = await cache.match(cacheUrl);
        if (match) {
          const data = await match.json();
          if (data?.audioBase64) {
            const entry = this.buildAudioEntry(data, slot, voiceMeta.script);
            if (entry) {
              this.clientFarewellCache.set(slot, entry);
              return entry;
            }
          }
        }
      } catch {
        // Ignore Cache API read failure
      }
    }

    // 2. Try bundled/disk-cached static WAV file directly (instant offline & PWA cached!)
    try {
      const staticResp = await fetch(staticWavUrl, { cache: 'default' });
      if (staticResp.ok) {
        const contentType = staticResp.headers.get('content-type') || '';
        if (contentType.includes('audio') || contentType.includes('octet-stream')) {
          const blob = await staticResp.blob();
          if (blob.size > 1000) {
            const audioUrl = URL.createObjectURL(blob);
            const entry: CachedClientWelcomeAudio = {
              audioUrl,
              voiceLabel: voiceMeta.label,
              script: voiceMeta.script,
            };
            this.clientFarewellCache.set(slot, entry);
            return entry;
          }
        }
      }
    } catch {
      // Fall through to live endpoint
    }

    // 3. Skip network call immediately when browser is offline
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return null;
    }

    // 4. Fetch live studio audio from Gemini TTS server endpoint
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 16000);
      const resp = await fetch(cacheUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!resp.ok) return null;
      const cloned = resp.clone();
      const data = await resp.json();
      if (!data?.audioBase64) return null;

      if (typeof caches !== 'undefined') {
        caches
          .open(FAREWELL_CACHE_NAME)
          .then((cache) => cache.put(cacheUrl, cloned))
          .catch(() => {});
      }

      const entry = this.buildAudioEntry(data, slot, voiceMeta.script);
      if (entry) {
        this.clientFarewellCache.set(slot, entry);
        return entry;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Plays the rotating natural recorded "Allah Hafiz" exit announcement and strictly waits
   * until playback completely finishes (`audio.onended`) before resolving so the app holds
   * exiting until the entire announcement has been spoken.
   */
  public async playFarewellAnnouncement(
    onStarted?: (info: { voiceLabel: string; musicTitle: string; script: string; variationIdx: number }) => void
  ): Promise<FarewellPlaybackResult> {
    const initial = this.getNextFarewellVariation();
    if (typeof window === 'undefined') {
      return {
        voiceLabel: initial.voiceLabel,
        musicTitle: initial.musicTitle,
        script: initial.script,
        variationIdx: initial.slot,
        playedRecordedAudio: false,
      };
    }

    // Stop any welcome or read-aloud speech cleanly first
    this.stopSpeech();
    this.stopFarewellAudio();

    let idx = initial.slot;
    let recorded: CachedClientWelcomeAudio | null = this.clientFarewellCache.get(idx) || null;
    if (!recorded) {
      for (let offset = 0; offset < FAREWELL_VOICE_VARIATIONS.length; offset++) {
        const candidateIdx = (idx + offset) % FAREWELL_VOICE_VARIATIONS.length;
        recorded = await this.fetchNaturalFarewellAudio(candidateIdx);
        if (recorded) {
          idx = candidateIdx;
          break;
        }
      }
    }

    const meta = FAREWELL_VOICE_VARIATIONS[idx];
    const nextIdx = (idx + 1) % FAREWELL_VOICE_VARIATIONS.length;
    try {
      localStorage.setItem(FAREWELL_STORAGE_KEY, nextIdx.toString());
    } catch {
      // Ignore storage errors
    }

    if (recorded) {
      try {
        const audio = new Audio(recorded.audioUrl);
        audio.volume = 1.0;
        this.currentFarewellAudio = audio;
        this.isFarewellPlaying = true;

        return await new Promise<FarewellPlaybackResult>((resolve) => {
          let settled = false;
          const finish = (played: boolean) => {
            if (settled) return;
            settled = true;
            this.isFarewellPlaying = false;
            this.currentFarewellAudio = null;
            // Preload next variation for the next session
            void this.fetchNaturalFarewellAudio(nextIdx);
            resolve({
              voiceLabel: recorded!.voiceLabel,
              musicTitle: meta.musicTitle,
              script: recorded!.script || meta.script,
              variationIdx: idx,
              playedRecordedAudio: played,
            });
          };

          audio.onended = () => finish(true);
          audio.onerror = () => finish(false);

          audio
            .play()
            .then(() => {
              onStarted?.({
                voiceLabel: recorded!.voiceLabel,
                musicTitle: meta.musicTitle,
                script: recorded!.script || meta.script,
                variationIdx: idx,
              });
            })
            .catch(() => {
              finish(false);
            });
        });
      } catch {
        this.isFarewellPlaying = false;
        this.currentFarewellAudio = null;
      }
    }

    // If completely offline without cached studio WAV yet, announce via ARIA live & hold briefly for music
    onStarted?.({
      voiceLabel: meta.label,
      musicTitle: meta.musicTitle,
      script: meta.script,
      variationIdx: idx,
    });
    this.updateAriaLive(meta.script, 'assertive');
    await new Promise<void>((resolve) => setTimeout(resolve, 3800));
    return {
      voiceLabel: meta.label,
      musicTitle: meta.musicTitle,
      script: meta.script,
      variationIdx: idx,
      playedRecordedAudio: false,
    };
  }
}

export const screenReader = new ScreenReaderManager();
