import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Download,
  Volume2,
  VolumeX,
  Film,
  Sparkles,
  FileText,
  Mic,
  CheckCircle2,
  WifiOff,
  Globe,
  Mail,
  MessageCircle,
} from 'lucide-react';
import {
  DEMO_VIDEO_FILES,
  DemoLanguage,
  SBRAILLE_CONTACT_EMAIL,
  SBRAILLE_CONTACT_WHATSAPP,
  SBRAILLE_DEMO_SCENES,
  SBRAILLE_DOWNLOAD_SITE,
} from '../data/sbrailleDemoData';
import {
  DEMO_CANVAS_HEIGHT,
  DEMO_CANVAS_WIDTH,
  renderDemoFrame,
} from '../utils/demoCanvasRenderer';
import { screenReader } from '../utils/screenReaderAssistant';
import { saveExportToLibraryOrDownload } from '../utils/sbrailleLibraryStore';

interface SBrailleActionDemoPlayerProps {
  initialLanguage?: DemoLanguage;
  autoPlayOnOpen?: boolean;
  onLanguageChange?: (lang: DemoLanguage) => void;
  onOpenShortcutsChapter?: () => void;
}

interface ManifestData {
  en?: { totalSec: number; scenes: Record<string, { durationSec: number; voiceUsed: string; sfxProfile?: string }> };
  ur?: { totalSec: number; scenes: Record<string, { durationSec: number; voiceUsed: string; sfxProfile?: string }> };
}

const OFFLINE_VIDEO_CACHE = 'sbraille-offline-demo-videos-v4';
const OFFLINE_MEDIA_CACHE = 'sbraille-offline-media-cache-v4';

const SCENE_CHORDS = [
  [130.81, 196.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [146.83, 220.0, 261.63, 349.23],
  [164.81, 196.0, 246.94, 329.63],
  [130.81, 196.0, 246.94, 293.66],
  [174.61, 220.0, 261.63, 349.23],
  [220.0, 261.63, 329.63, 392.0],
  [196.0, 246.94, 293.66, 440.0],
  [174.61, 220.0, 261.63, 329.63],
  [130.81, 196.0, 261.63, 329.63],
];

export const SBrailleActionDemoPlayer: React.FC<SBrailleActionDemoPlayerProps> = ({
  initialLanguage = 'en',
  autoPlayOnOpen = true,
  onLanguageChange,
  onOpenShortcutsChapter,
}) => {
  const [lang, setLang] = useState<DemoLanguage>(initialLanguage);
  const [viewMode, setViewMode] = useState<'video' | 'interactive'>('video');
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [showTranscript, setShowTranscript] = useState(true);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [manifest, setManifest] = useState<ManifestData | null>(null);
  const [downloading, setDownloading] = useState<'ur' | 'en' | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string>('');
  const [offlineSaved, setOfflineSaved] = useState<boolean>(false);
  const [savingOffline, setSavingOffline] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string>(
    `/demo-video/${DEMO_VIDEO_FILES[initialLanguage]}`
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const musicOscsRef = useRef<OscillatorNode[]>([]);
  const rafRef = useRef<number | null>(null);
  const fallbackStartRef = useRef<number>(0);
  const blobUrlRef = useRef<string | null>(null);

  const scene = SBRAILLE_DEMO_SCENES[sceneIndex] || SBRAILLE_DEMO_SCENES[0];
  const isUr = lang === 'ur';

  const currentSceneDurSec = useMemo(() => {
    const info = manifest?.[lang]?.scenes?.[scene.id];
    return info?.durationSec || scene.estimatedSec;
  }, [manifest, lang, scene]);

  // Check offline cache status and silently warm offline cache when online
  const cacheAllDemoAssetsOffline = async (silent: boolean) => {
    if (typeof caches === 'undefined') return;
    if (!silent) setSavingOffline(true);
    try {
      const videoCache = await caches.open(OFFLINE_VIDEO_CACHE);
      const mediaCache = await caches.open(OFFLINE_MEDIA_CACHE);

      for (const l of ['en', 'ur'] as const) {
        const videoUrl = `/demo-video/${DEMO_VIDEO_FILES[l]}`;
        const existing = await videoCache.match(videoUrl);
        if (!existing && navigator.onLine) {
          const res = await fetch(videoUrl);
          if (res.ok) await videoCache.put(videoUrl, res.clone());
        }
      }

      const manifestUrl = '/demo-audio/manifest.json';
      if (!(await mediaCache.match(manifestUrl)) && navigator.onLine) {
        const res = await fetch(manifestUrl);
        if (res.ok) await mediaCache.put(manifestUrl, res.clone());
      }

      // Cache scene MP3s gently for offline step-by-step playback
      for (const l of ['en', 'ur'] as const) {
        for (const s of SBRAILLE_DEMO_SCENES) {
          const mp3Url = `/demo-audio/${l}/${s.id}.mp3`;
          if (!(await mediaCache.match(mp3Url)) && navigator.onLine) {
            try {
              const r = await fetch(mp3Url);
              if (r.ok) await mediaCache.put(mp3Url, r.clone());
            } catch {
              // skip transient errors
            }
          }
        }
      }

      const hasEn = !!(await videoCache.match(`/demo-video/${DEMO_VIDEO_FILES.en}`));
      const hasUr = !!(await videoCache.match(`/demo-video/${DEMO_VIDEO_FILES.ur}`));
      if (hasEn && hasUr) {
        setOfflineSaved(true);
        if (!silent) {
          const msg = 'Both English and Urdu demo videos are saved for offline viewing.';
          setDownloadNotice(msg);
          screenReader.announce(msg, 'polite');
        }
      }
    } catch {
      if (!silent) {
        setDownloadNotice('Could not finish saving videos offline. Please check your connection.');
      }
    } finally {
      if (!silent) setSavingOffline(false);
    }
  };

  useEffect(() => {
    fetch('/demo-audio/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setManifest(data as ManifestData);
      })
      .catch(async () => {
        if (typeof caches !== 'undefined') {
          const cached = await caches.match('/demo-audio/manifest.json');
          if (cached) {
            const data = await cached.json();
            setManifest(data as ManifestData);
          }
        }
      });

    // Purge old cached videos and check/warm v4 offline cache when online
    (async () => {
      if (typeof caches === 'undefined') return;
      try {
        await caches.delete('sbraille-offline-demo-videos');
        await caches.delete('sbraille-offline-media-cache');
        await caches.delete('sbraille-offline-demo-videos-v2');
        await caches.delete('sbraille-offline-media-cache-v2');
        const videoCache = await caches.open(OFFLINE_VIDEO_CACHE);
        const hasEn = !!(await videoCache.match(`/demo-video/${DEMO_VIDEO_FILES.en}`));
        const hasUr = !!(await videoCache.match(`/demo-video/${DEMO_VIDEO_FILES.ur}`));
        if (hasEn && hasUr) {
          setOfflineSaved(true);
        } else if (navigator.onLine) {
          void cacheAllDemoAssetsOffline(true);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  // Resolve video URL (prefers cached offline Blob URL when offline for rock-solid seeking!)
  useEffect(() => {
    let cancelled = false;
    const netUrl = `/demo-video/${DEMO_VIDEO_FILES[lang]}`;
    (async () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      if (!navigator.onLine && typeof caches !== 'undefined') {
        try {
          const cache = await caches.open(OFFLINE_VIDEO_CACHE);
          const match = await cache.match(netUrl);
          if (match && !cancelled) {
            const b = await match.blob();
            const url = URL.createObjectURL(b);
            blobUrlRef.current = url;
            setResolvedVideoSrc(url);
            return;
          }
        } catch {
          // fall through to network/SW URL
        }
      }
      if (!cancelled) setResolvedVideoSrc(netUrl);
    })();
    return () => {
      cancelled = true;
    };
  }, [lang]);

  // Automatically play the English video when opened
  useEffect(() => {
    if (viewMode !== 'video' || !autoPlayOnOpen) return;
    const vid = videoRef.current;
    if (!vid) return;
    setAutoplayBlocked(false);
    const attempt = vid.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        setAutoplayBlocked(true);
      });
    }
  }, [resolvedVideoSrc, viewMode, autoPlayOnOpen]);

  const stopMusic = () => {
    try {
      musicOscsRef.current.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      musicOscsRef.current = [];
      if (musicCtxRef.current && musicCtxRef.current.state !== 'closed') {
        void musicCtxRef.current.close();
      }
      musicCtxRef.current = null;
      musicGainRef.current = null;
    } catch {
      // ignore
    }
  };

  const startOrShiftMusic = (idx: number) => {
    if (!musicOn || !isPlaying || viewMode !== 'interactive') {
      stopMusic();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!musicCtxRef.current || musicCtxRef.current.state === 'closed') {
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.value = 0.022;
        gain.connect(ctx.destination);
        musicCtxRef.current = ctx;
        musicGainRef.current = gain;
      }
      const ctx = musicCtxRef.current;
      const gain = musicGainRef.current;
      if (!gain) return;
      if (ctx.state === 'suspended') void ctx.resume();

      musicOscsRef.current.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      const freqs = SCENE_CHORDS[idx % SCENE_CHORDS.length];
      musicOscsRef.current = freqs.map((freq, fi) => {
        const osc = ctx.createOscillator();
        const subGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        subGain.gain.value = fi === 0 ? 0.5 : 0.25;
        osc.connect(subGain);
        subGain.connect(gain);
        osc.start();
        return osc;
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioRef.current) audioRef.current.pause();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
      stopMusic();
    };
  }, []);

  useEffect(() => {
    if (viewMode !== 'interactive') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fonts = {
      sans: '"Atkinson Hyperlegible", "Noto Sans", system-ui, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, monospace',
      urdu: '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Noto Sans Arabic", system-ui, sans-serif',
    };

    const drawLoop = () => {
      const a = audioRef.current;
      let p = sceneProgress;
      if (isPlaying) {
        if (a && a.duration && Number.isFinite(a.duration) && !a.paused) {
          p = Math.min(1, a.currentTime / Math.max(0.5, a.duration));
        } else {
          const elapsed = (performance.now() - fallbackStartRef.current) / 1000;
          p = Math.min(1, elapsed / Math.max(1, currentSceneDurSec));
        }
        setSceneProgress(p);
      }

      renderDemoFrame(
        ctx,
        scene,
        lang,
        p,
        performance.now() / 1000,
        SBRAILLE_DEMO_SCENES.length,
        fonts
      );

      if (isPlaying) {
        if (p >= 1 && (!a || a.ended || a.paused)) {
          if (sceneIndex < SBRAILLE_DEMO_SCENES.length - 1) {
            setSceneIndex((prev) => prev + 1);
            setSceneProgress(0);
          } else {
            setIsPlaying(false);
            stopMusic();
            screenReader.announce(
              isUr ? 'مکمل ڈیمو ویڈیو ختم ہو گئی' : 'SBraille demonstration finished.',
              'polite'
            );
          }
          return;
        }
        rafRef.current = requestAnimationFrame(drawLoop);
      }
    };

    drawLoop();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [viewMode, sceneIndex, lang, isPlaying, scene, currentSceneDurSec]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;

    if (viewMode !== 'interactive' || !isPlaying) {
      a.pause();
      stopMusic();
      return;
    }

    const mp3Url = `/demo-audio/${lang}/${scene.id}.mp3`;
    if (a.getAttribute('data-src') !== mp3Url) {
      a.src = mp3Url;
      a.setAttribute('data-src', mp3Url);
      a.currentTime = 0;
    }
    fallbackStartRef.current = performance.now();
    startOrShiftMusic(sceneIndex);

    a.play().catch(() => {
      // fallback timer continues animation smoothly
    });
  }, [viewMode, isPlaying, sceneIndex, lang, scene.id, musicOn]);

  const handleLanguageSwitch = (next: DemoLanguage) => {
    setLang(next);
    setSceneProgress(0);
    setIsPlaying(false);
    stopMusic();
    onLanguageChange?.(next);
    screenReader.announce(
      next === 'ur'
        ? 'Demonstration language switched to Urdu'
        : 'Demonstration language switched to English',
      'polite'
    );
  };

  const handleSelectScene = (idx: number) => {
    const bounded = Math.max(0, Math.min(SBRAILLE_DEMO_SCENES.length - 1, idx));
    setSceneIndex(bounded);
    setSceneProgress(0);
    fallbackStartRef.current = performance.now();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.setAttribute('data-src', '');
    }
    const target = SBRAILLE_DEMO_SCENES[bounded];
    screenReader.announce(
      `Scene ${target.index} of ${SBRAILLE_DEMO_SCENES.length}: ${
        lang === 'ur' ? target.titleUr : target.titleEn
      }, voice ${target.voiceName}`,
      'polite'
    );
  };

  const handleTogglePlay = () => {
    if (sceneProgress >= 0.99 && !isPlaying) {
      setSceneProgress(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleDownloadMp4 = async (targetLang: DemoLanguage) => {
    const fileName = DEMO_VIDEO_FILES[targetLang];
    setDownloading(targetLang);
    setDownloadNotice('');
    try {
      let blob: Blob | null = null;
      if (typeof caches !== 'undefined') {
        const cached = await caches.match(`/demo-video/${fileName}`);
        if (cached) blob = await cached.blob();
      }
      if (!blob) {
        const resp = await fetch(`/api/download-demo-video?lang=${targetLang}`);
        if (!resp.ok) throw new Error('Video file is not ready yet.');
        blob = await resp.blob();
      }
      const result = await saveExportToLibraryOrDownload(blob, fileName);
      const msg =
        result.method === 'browser-download'
          ? `Downloaded ${fileName}.`
          : `Saved ${fileName} to SBraille Library.`;
      setDownloadNotice(msg);
      screenReader.announce(msg, 'polite');
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Download failed.';
      setDownloadNotice(errMsg);
      screenReader.announce(errMsg, 'assertive');
    } finally {
      setDownloading(null);
    }
  };

  const totalSec = manifest?.[lang]?.totalSec || 215;
  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.round(s % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/35 border border-amber-500/40 p-4 sm:p-5 space-y-4 shadow-xl"
      aria-label="SBraille v1.0 Studio Demonstration Video"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onEnded={() => {
          if (viewMode !== 'interactive' || !isPlaying) return;
          if (sceneIndex < SBRAILLE_DEMO_SCENES.length - 1) {
            setSceneIndex((prev) => prev + 1);
            setSceneProgress(0);
          } else {
            setIsPlaying(false);
            stopMusic();
          }
        }}
      />

      {/* Header & Language Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                {isUr
                  ? 'ایس بریل ۱.۰ — مکمل اسٹوڈیو ڈیمو ویڈیو (اردو)'
                  : 'SBraille v1.0 — Studio Action Demo Video (English)'}
              </span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
              {formatTime(totalSec)} · 11 Studio Scenes · Music &amp; SFX
            </span>
          </div>
          {isUr ? (
            <p className="text-xs sm:text-sm text-slate-300" dir="rtl" lang="ur">
              مکمل تعارف اور منفرد خصوصیات، ٹیکٹائل گرافکس، ونڈوز، اینڈرائیڈ، میک، لینکس، آئی فون، ویب، پلانز اور sbraille.github.io — واضح اسٹوڈیو آوازوں، تیز ساؤنڈ ایفیکٹس اور متوازن میوزک کے ساتھ۔
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-300">
              Complete walkthrough with tactile graphics, Windows, Android, macOS, Linux, iPhone/iPad &amp; Web demos, Free / Pro / Pay-As-You-Go plans, contact details &amp; sbraille.github.io — with louder crisp sound effects and clear balanced background music.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded-xl bg-slate-950/90 border border-slate-700 p-1"
            role="group"
            aria-label="Demonstration video language"
          >
            <button
              type="button"
              onClick={() => handleLanguageSwitch('en')}
              aria-pressed={lang === 'en'}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] ${
                lang === 'en' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('ur')}
              aria-pressed={lang === 'ur'}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] ${
                lang === 'ur' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              اردو (Urdu)
            </button>
          </div>

          <div
            className="inline-flex rounded-xl bg-slate-950/90 border border-slate-700 p-1"
            role="group"
            aria-label="Demonstration playback mode"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('video');
                setIsPlaying(false);
                stopMusic();
              }}
              aria-pressed={viewMode === 'video'}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] flex items-center gap-1.5 ${
                viewMode === 'video' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Full HD Video</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('interactive')}
              aria-pressed={viewMode === 'interactive'}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] flex items-center gap-1.5 ${
                viewMode === 'interactive' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Step-by-Step</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stage Area */}
      {viewMode === 'video' ? (
        <div className="space-y-2">
          <div className="rounded-xl overflow-hidden border border-slate-700/90 bg-black shadow-inner relative">
            <video
              ref={videoRef}
              key={resolvedVideoSrc}
              controls
              autoPlay={autoPlayOnOpen}
              playsInline
              preload="auto"
              className="w-full aspect-video bg-black"
              src={resolvedVideoSrc}
              onPlay={() => setAutoplayBlocked(false)}
              aria-label={
                isUr
                  ? 'SBraille v1.0 Urdu studio demonstration HD video with sound effects, music, and multiple voices'
                  : 'SBraille v1.0 English studio demonstration HD video with sound effects, music, and multiple voices'
              }
            >
              Your browser does not support video playback. Use the Download MP4 buttons below.
            </video>
            {autoplayBlocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 p-4">
                <button
                  type="button"
                  onClick={() => {
                    const vid = videoRef.current;
                    if (vid) {
                      vid.muted = false;
                      void vid.play().then(() => setAutoplayBlocked(false)).catch(() => {});
                    }
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-xl min-h-[52px]"
                >
                  <Play className="w-5 h-5" aria-hidden="true" />
                  <span>{isUr ? 'آواز کے ساتھ ویڈیو چلائیں' : 'Play Video With Studio Sound'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-slate-700/90 bg-slate-950 shadow-inner">
            <canvas
              ref={canvasRef}
              width={DEMO_CANVAS_WIDTH}
              height={DEMO_CANVAS_HEIGHT}
              className="w-full h-auto block aspect-video"
              role="img"
              aria-label={`Animated SBraille demonstration scene ${scene.index}: ${
                isUr ? scene.titleUr : scene.titleEn
              }. ${isUr ? scene.captionUr : scene.captionEn}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm min-h-[42px]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>{sceneProgress > 0.02 ? 'Resume' : 'Play Scene'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSelectScene(sceneIndex - 1)}
                disabled={sceneIndex === 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-semibold min-h-[42px]"
                aria-label="Previous scene"
              >
                <SkipBack className="w-4 h-4" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectScene(sceneIndex + 1)}
                disabled={sceneIndex >= SBRAILLE_DEMO_SCENES.length - 1}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-semibold min-h-[42px]"
                aria-label="Next scene"
              >
                <span>Next</span>
                <SkipForward className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectScene(0);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !musicOn;
                  setMusicOn(next);
                  if (!next) stopMusic();
                }}
                aria-pressed={musicOn}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold min-h-[42px] border ${
                  musicOn
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {musicOn ? <Volume2 className="w-4 h-4" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
                <span>Music {musicOn ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                aria-pressed={showTranscript}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold min-h-[42px]"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Transcript</span>
              </button>
            </div>
          </div>

          {showTranscript && (
            <div
              className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1.5"
              dir={isUr ? 'rtl' : 'ltr'}
              lang={isUr ? 'ur' : 'en'}
            >
              <div className="flex items-center gap-2 text-[11px] font-bold text-amber-300">
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isUr ? `منظر ${scene.index}: ${scene.voiceRoleUr}` : `Scene ${scene.index}: ${scene.voiceRoleEn}`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {isUr ? scene.narrationUr : scene.narrationEn}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 11 Scene Chapters */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>11 Studio Chapters — Rotating Natural Voices, Sound Effects &amp; Music</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {SBRAILLE_DEMO_SCENES.map((item, idx) => {
            const active = viewMode === 'interactive' && idx === sceneIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setViewMode('interactive');
                  handleSelectScene(idx);
                  setIsPlaying(true);
                }}
                className={`text-left p-2.5 rounded-xl border transition min-h-[58px] ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-white'
                    : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                  <span style={{ color: item.accentHex }}>
                    {item.index}. {item.voiceName} ({item.voiceGender === 'female' ? 'F' : 'M'})
                  </span>
                  <span className="text-slate-400">
                    {manifest?.[lang]?.scenes?.[item.id]?.durationSec
                      ? `${Math.round(manifest[lang]!.scenes[item.id].durationSec)}s`
                      : `${item.estimatedSec}s`}
                  </span>
                </div>
                <p
                  className="text-xs font-semibold text-white mt-0.5 truncate"
                  dir={isUr ? 'rtl' : 'ltr'}
                  lang={isUr ? 'ur' : 'en'}
                >
                  {isUr ? item.titleUr : item.titleEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Downloads, Offline Cache & Contact Footer */}
      <div className="space-y-3 pt-3 border-t border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadMp4('en')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs sm:text-sm min-h-[44px]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{downloading === 'en' ? 'Saving English MP4...' : 'Download English MP4'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadMp4('ur')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-xs sm:text-sm min-h-[44px]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{downloading === 'ur' ? 'Saving Urdu MP4...' : 'Download Urdu MP4'}</span>
            </button>
            <button
              type="button"
              onClick={() => void cacheAllDemoAssetsOffline(false)}
              disabled={savingOffline}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm min-h-[44px] border transition ${
                offlineSaved
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-white'
              }`}
            >
              {offlineSaved ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {savingOffline
                  ? 'Saving Offline...'
                  : offlineSaved
                  ? 'Ready Offline'
                  : 'Save Videos Offline'}
              </span>
            </button>
            {onOpenShortcutsChapter && (
              <button
                type="button"
                onClick={onOpenShortcutsChapter}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs sm:text-sm min-h-[44px]"
              >
                <span>Shortcuts (F1)</span>
              </button>
            )}
          </div>

          {downloadNotice && (
            <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5" role="status">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{downloadNotice}</span>
            </p>
          )}
        </div>

        {/* Download site & direct contact bar */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 bg-slate-950/70 rounded-xl border border-slate-800 px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>Download: {SBRAILLE_DOWNLOAD_SITE}</span>
          </span>
          <span className="text-slate-600">|</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>WhatsApp: {SBRAILLE_CONTACT_WHATSAPP}</span>
          </span>
          <span className="text-slate-600">|</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>Email: {SBRAILLE_CONTACT_EMAIL}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
