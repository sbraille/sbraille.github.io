import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Music,
  Subtitles,
  Sparkles,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Film,
  Maximize2,
  Minimize2,
  Mic,
  Radio,
  Bell,
  FileArchive,
  FileText,
  Video,
  Printer,
  Award
} from 'lucide-react';
import {
  SBRAILLE_TOUR_SLIDES,
  TOUR_TOTAL_DURATION_SEC,
  TourLanguage,
  TourSlideItem
} from '../data/sbrailleTourData';
import {
  TOUR_MUSIC_MOODS,
  TourMusicMood,
  tourBackgroundMusic
} from '../utils/tourBackgroundMusic';
import {
  buildCompleteTourMp4Video,
  buildCompleteTourZipBlob,
  buildTourSlidesPdfBlob,
  convertWebmBlobToMp4Blob,
  renderTourSlideCanvasFrame,
  triggerBlobDownload
} from '../utils/tourPackageExporter';
import { screenReader } from '../utils/screenReaderAssistant';

interface SBrailleTourPlayerProps {
  /** Optional initial tour language (defaults to 'ur' Urdu per user preference) */
  initialLanguage?: TourLanguage;
  /** Optional callback to notify parent when tour language switches */
  onLanguageChange?: (lang: TourLanguage) => void;
  /** Optional callback to open Shortcuts & Commands chapter from closing slide */
  onOpenShortcutsChapter?: () => void;
}

interface SlideAudioEntry {
  url: string;
  voiceId: string;
  voiceLabel: string;
  cached: boolean;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Interactive animated visual demonstration strip overlaid cleanly on the 16:9 Cinema Stage
 * so each slide shows a live, video-like practical demonstration of the feature.
 */
const SlideLiveMotionDemo: React.FC<{
  slide: TourSlideItem;
  lang: TourLanguage;
  tick: number;
  isPlaying: boolean;
}> = ({ slide, lang, tick, isPlaying }) => {
  const isUr = lang === 'ur';
  const phase = tick % 4;

  switch (slide.demoType) {
    case 'braille-strip': {
      const demoLines = isUr
        ? [
            { num: 1, braille: '⠏⠁⠅⠊⠎⠞⠁⠝⠀⠵⠝⠙⠓⠀⠃⠁⠙', print: 'پاکستان زندہ باد' },
            { num: 2, braille: '⠑⠎⠀⠃⠗⠁⠊⠇⠇⠑⠀⠧⠼⠁⠲⠚', print: 'ایس بریل ورژن ۱.۰' },
            { num: 3, braille: '⠃⠗⠁⠊⠇⠇⠑⠀⠝⠕⠞⠑⠀⠼⠉⠃', print: 'بریل نوٹ ٹچ پلس ۳۲' },
            { num: 4, braille: '⠏⠀⠕⠕⠏⠁⠗⠀⠝⠀⠝⠑⠑⠉⠓⠑', print: 'P اوپر · N نیچے' }
          ]
        : [
            { num: 1, braille: '⠠⠎⠠⠃⠗⠁⠊⠇⠇⠑⠀⠧⠼⠁⠲⠚⠀⠿⠀⠁⠇⠇', print: 'SBraille v1.0 for all' },
            { num: 2, braille: '⠠⠃⠗⠁⠊⠇⠇⠑⠠⠝⠕⠞⠑⠀⠼⠉⠃⠀⠉⠑⠇⠇⠎', print: 'BrailleNote 32 cells' },
            { num: 3, braille: '⠠⠏⠗⠑⠎⠎⠀⠠⠏⠀⠕⠗⠀⠠⠝⠀⠞⠕⠀⠎⠞⠑⠏', print: 'Press P or N to step' },
            { num: 4, braille: '⠠⠵⠑⠗⠕⠀⠉⠇⠥⠞⠞⠑⠗⠀⠃⠑⠞⠺⠑⠑⠝', print: 'Zero clutter between' }
          ];
      const active = demoLines[phase];
      return (
        <div className="bg-white/95 text-slate-950 rounded-xl p-3 border-2 border-slate-900 shadow-xl space-y-1.5 max-w-xl">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span>BrailleNote Touch Plus 32 · Line {active.num}/4</span>
            <span className="font-mono text-amber-700">
              {phase % 2 === 0 ? '▲ P Previous (Above)' : '▼ N Next (Below)'}
            </span>
          </div>
          <div className="font-mono text-lg sm:text-2xl tracking-widest text-black font-black braille-font overflow-hidden text-ellipsis whitespace-nowrap py-1 border-y border-slate-200">
            {active.braille}
          </div>
          <div className={`text-xs font-semibold text-blue-800 ${isUr ? 'text-right' : 'text-left'}`} dir={isUr ? 'rtl' : 'ltr'}>
            {active.print}
          </div>
        </div>
      );
    }

    case 'low-vision': {
      const themes = [
        { name: isUr ? 'سفید پر سیاہ (ڈیفالٹ · 21:1)' : 'Black on White (Default · 21:1)', bg: 'bg-white', fg: 'text-black', border: 'border-slate-900' },
        { name: isUr ? 'سیاہ پر پیلا (بغیر چمک)' : 'Yellow on Black (Zero Glare)', bg: 'bg-black', fg: 'text-yellow-300', border: 'border-yellow-400' },
        { name: isUr ? 'گہرا نیلا (RNIB آرام)' : 'Yellow on Deep Navy (RNIB)', bg: 'bg-[#071530]', fg: 'text-amber-300', border: 'border-amber-400' },
        { name: isUr ? 'گولڈ سلیٹ (ڈارک)' : 'Gold on Dark Slate', bg: 'bg-slate-900', fg: 'text-amber-300', border: 'border-amber-500' }
      ];
      const t = themes[phase];
      return (
        <div className={`${t.bg} ${t.fg} ${t.border} border-2 rounded-xl p-3 shadow-xl transition-colors duration-500 max-w-md space-y-1`}>
          <div className="text-[11px] font-bold opacity-85">{t.name}</div>
          <div className="font-mono text-2xl tracking-widest font-black braille-font">
            ⠎⠃⠗⠁⠊⠇⠇⠑⠀⠇⠕⠺⠀⠧⠊⠎⠊⠕⠝
          </div>
          <div className="text-[11px] font-semibold opacity-85">
            {isUr ? 'ٹیکسٹ سائز: 130% · بڑے نقطے XL · ایپ آواز بند' : 'Text Size: 130% · XL Dots · App Speech: Off'}
          </div>
        </div>
      );
    }

    case 'perkins-bell': {
      const chords = [
        { label: 'Dots 1-2-3-4 (p)', dots: [1, 2, 3, 4], cell: '⠏', rem: 8 },
        { label: 'Dots 1-5 (e)', dots: [1, 5], cell: '⠑', rem: 7 },
        { label: 'Dots 1-2-3-5 (r)', dots: [1, 2, 3, 5], cell: '⠗', rem: 6 },
        { label: isUr ? '۵ سیلز باقی — پرکنز گھنٹی!' : '5 Cells Remaining — Bell Ring!', dots: [1, 3], cell: '⠅', rem: 5 }
      ];
      const c = chords[phase];
      const isBell = c.rem <= 5;
      return (
        <div className="bg-slate-950/90 border border-amber-400/50 rounded-xl p-3 shadow-xl max-w-md space-y-2 text-slate-100">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-amber-300">F-D-S · J-K-L</span>
            <span className={`font-semibold flex items-center gap-1 ${isBell ? 'text-amber-300' : 'text-slate-300'}`}>
              <Bell className={`w-3.5 h-3.5 ${isBell && isPlaying ? 'animate-bounce text-amber-400' : ''}`} aria-hidden="true" />
              <span>{c.label}</span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[
                { k: 'S', d: 3 },
                { k: 'D', d: 2 },
                { k: 'F', d: 1 },
                { k: 'J', d: 4 },
                { k: 'K', d: 5 },
                { k: 'L', d: 6 }
              ].map((keyObj) => {
                const active = c.dots.includes(keyObj.d);
                return (
                  <span
                    key={keyObj.k}
                    className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center border transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-400 border-slate-700'
                    }`}
                  >
                    {keyObj.k}
                  </span>
                );
              })}
            </div>
            <span className="font-mono text-3xl text-amber-300 braille-font font-bold px-2">{c.cell}</span>
          </div>
        </div>
      );
    }

    case 'urdu-braille': {
      const examples = [
        { urdu: 'گزار · گزر', dots: '⠐⠛⠀⠸⠛', rule: 'Dot 5 + 1-2-4-5 (⠐⠛) · Dots 4-5-6 + 1-2-4-5 (⠸⠛)' },
        { urdu: 'پرو · کھول', dots: '⠐⠏⠀⠐⠨', rule: 'Dot 5 + پ (⠏) · Dot 5 + کھ (⠨)' },
        { urdu: 'ذریعہ · ہیں', dots: '⠐⠮⠓⠀⠐⠓', rule: 'Dot 5 + ذ + ہ · Dot 5 + ہ' },
        { urdu: 'کوئی · لڑکیوں', dots: '⠐⠻⠀⠇⠻⠅⠐⠌', rule: 'Dot 5 + ⠻ · Word-final Dot 5 + ⠌' }
      ];
      const ex = examples[phase];
      return (
        <div className="bg-slate-950/90 border border-emerald-400/50 rounded-xl p-3 shadow-xl max-w-md space-y-1.5 text-slate-100">
          <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
            <span>{isUr ? 'اردو پاکستان گریڈ ۲ (مکمل ڈاٹ ۵ اختصارات)' : 'Urdu Pakistan Grade 2 Complete Dot-5 Rules'}</span>
            <span className="font-mono text-[11px] text-slate-300">{ex.rule}</span>
          </div>
          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xl sm:text-2xl font-bold text-white" dir="rtl">
              {ex.urdu}
            </span>
            <span className="text-slate-400 font-mono text-sm">&rarr;</span>
            <span className="font-mono text-2xl sm:text-3xl tracking-widest text-amber-300 braille-font font-bold">
              {ex.dots}
            </span>
          </div>
        </div>
      );
    }

    case 'proofread-pdf': {
      const sampleCells = [
        { braille: '⠎', ch: 's' },
        { braille: '⠃', ch: 'b' },
        { braille: '⠗', ch: 'r' },
        { braille: '⠁', ch: 'a' },
        { braille: '⠊', ch: 'i' },
        { braille: '⠇', ch: 'l' },
        { braille: '⠇', ch: 'l' },
        { braille: '⠑', ch: 'e' },
        { braille: '⠀', ch: ' ' },
        { braille: '⠏', ch: 'p' },
        { braille: '⠙', ch: 'd' },
        { braille: '⠋', ch: 'f' }
      ];
      const directMode = phase >= 2;
      return (
        <div className="bg-white/95 text-slate-950 rounded-xl p-3 border-2 border-blue-700 shadow-xl max-w-md space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-blue-800">
            <span>{isUr ? 'پروف ریڈنگ پی ڈی ایف سیمولیشن' : 'Proofreading PDF Simulation'}</span>
            <span>{directMode ? 'Direct Print-Over-Dots' : 'Interline + Cell Overlay'}</span>
          </div>
          <div className="flex items-center gap-1 font-mono">
            {sampleCells.map((item, idx) => (
              <div
                key={idx}
                className="w-7 flex flex-col items-center justify-center relative py-0.5 rounded bg-slate-50 border border-slate-200"
              >
                <span className="text-xl leading-none text-black braille-font font-bold">{item.braille}</span>
                {directMode ? (
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-blue-700/60">
                    {item.ch}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-blue-700 leading-tight">{item.ch || '·'}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'direct-emboss': {
      const channels = [
        { label: 'WebUSB Direct', sub: 'Plug & Emboss' },
        { label: 'WebSerial (COM)', sub: 'RS-232 / USB-Serial' },
        { label: 'OS Print Queue', sub: 'Windows / Mac / Linux' },
        { label: 'LAN / Raw TCP', sub: 'Network Embosser' }
      ];
      const activeIdx = phase % channels.length;
      return (
        <div
          className="bg-slate-950/92 border border-emerald-400/50 rounded-xl p-3 shadow-2xl max-w-xl space-y-2"
          dir={isUr ? 'rtl' : 'ltr'}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-300 flex items-center gap-1.5">
              <Printer className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span>{isUr ? 'ڈیفالٹ ایمبوسر: Index FanFold-D V5' : 'Default: Index FanFold-D V5 (Interpoint)'}</span>
            </span>
            <span className="font-mono text-[11px] text-amber-300 tabular-nums">
              {isUr ? '۲۶۰ ماڈلز · ۳۳ برانڈز' : '260 Models · 33 Brands'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" dir="ltr">
            {channels.map((ch, idx) => (
              <div
                key={ch.label}
                className={`rounded-lg px-2 py-1.5 border text-left transition ${
                  idx === activeIdx
                    ? 'bg-emerald-500/25 border-emerald-300 text-white'
                    : 'bg-slate-900/90 border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-[11px] font-bold truncate">{ch.label}</div>
                <div className="text-[10px] text-slate-400 truncate">{ch.sub}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'market-comparison': {
      const rows = [
        {
          labelEn: 'Personal Use Tier',
          labelUr: 'ذاتی استعمال (ہمیشہ مفت)',
          sbrailleEn: 'FREE (6-Key Unlimited / 1-Pg Choice)',
          sbrailleUr: 'مفت (۶ کلید لامحدود / ۱ صفحہ انتخاب)',
          othersEn: 'Duxbury ~$695+ · Paid',
          othersUr: 'ڈکسبری ~$695+ مہنگا'
        },
        {
          labelEn: 'Pro / Institutional Cost',
          labelUr: 'پروفیشنل / ادارہ جاتی قیمت',
          sbrailleEn: 'Far Less Costly + MORE Features',
          sbrailleUr: 'سب سے کم لاگت + زیادہ فیچرز',
          othersEn: 'High per-seat license + renewals',
          othersUr: 'بھاری لائسنس و تجدید فیس'
        },
        {
          labelEn: 'Platforms & Offline',
          labelUr: 'ڈیوائسز اور آف لائن',
          sbrailleEn: 'Android, iOS, Mac, Win & Web',
          sbrailleUr: 'موبائل، میک، ونڈوز اور ویب',
          othersEn: 'Desktop-only (No mobile)',
          othersUr: 'صرف ڈیسک ٹاپ (موبائل نہیں)'
        },
        {
          labelEn: 'Tables & Embossers',
          labelUr: 'ٹیبلز اور ایمبوسرز',
          sbrailleEn: '372 Tables · 260 Embossers · Direct',
          sbrailleUr: '۳۱۲ ٹیبلز · ۲۲۰ ایمبوسرز · براہِ راست',
          othersEn: 'Separate tools / extra setup',
          othersUr: 'محدود اردو / اضافی سیٹ اپ'
        }
      ];
      const activeRow = phase % rows.length;
      return (
        <div
          className="bg-slate-950/94 border border-amber-400/55 rounded-xl p-2.5 sm:p-3 shadow-2xl max-w-2xl space-y-1.5"
          dir={isUr ? 'rtl' : 'ltr'}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-amber-300 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>{isUr ? 'ایس بریل بمقابلہ ڈکسبری (DBT) و دیگر' : 'SBraille v1.0 vs. Duxbury (DBT) & Others'}</span>
            </span>
            <span className="text-emerald-300">
              {isUr ? 'ذاتی: ہمیشہ مفت · پروفیشنل: کم قیمت' : 'Personal: Free Forever · Pro: Less Costly'}
            </span>
          </div>
          <div className="space-y-1 text-[11px]">
            {rows.map((r, idx) => (
              <div
                key={r.labelEn}
                className={`grid grid-cols-12 gap-1.5 items-center rounded-lg px-2 py-1 border transition ${
                  idx === activeRow
                    ? 'bg-amber-400/15 border-amber-400/70'
                    : 'bg-slate-900/75 border-slate-800'
                }`}
              >
                <span className="col-span-4 font-semibold text-slate-200 truncate">
                  {isUr ? r.labelUr : r.labelEn}
                </span>
                <span className="col-span-4 font-extrabold text-emerald-300 truncate">
                  {isUr ? r.sbrailleUr : r.sbrailleEn}
                </span>
                <span className="col-span-4 text-slate-400 truncate">
                  {isUr ? r.othersUr : r.othersEn}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    default: {
      const points = isUr ? slide.highlightsUr : slide.highlightsEn;
      const activePoint = points[phase % points.length];
      return (
        <div
          className="bg-slate-950/88 border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl max-w-xl"
          dir={isUr ? 'rtl' : 'ltr'}
        >
          <div className="text-[11px] font-semibold text-amber-300 mb-0.5">
            {isUr ? `اہم نکتہ ${(phase % points.length) + 1} از ${points.length}` : `Highlight ${(phase % points.length) + 1} of ${points.length}`}
          </div>
          <div className="text-xs sm:text-sm font-medium text-slate-100 leading-snug">{activePoint}</div>
        </div>
      );
    }
  }
};

export const SBrailleTourPlayer: React.FC<SBrailleTourPlayerProps> = ({
  initialLanguage = 'ur',
  onLanguageChange,
  onOpenShortcutsChapter
}) => {
  const [language, setLanguage] = useState<TourLanguage>(initialLanguage);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [slideProgressSec, setSlideProgressSec] = useState<number>(0);
  const [slideActualDurationSec, setSlideActualDurationSec] = useState<number>(SBRAILLE_TOUR_SLIDES[0].durationSec);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [voiceRate, setVoiceRate] = useState<number>(1.0);
  const [voiceVolume, setVoiceVolume] = useState<number>(1.0);
  const [musicMood, setMusicMood] = useState<TourMusicMood>('studio-warm');
  const [musicVolume, setMusicVolume] = useState<number>(0.24);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [demoTick, setDemoTick] = useState<number>(0);

  // Studio recording cache & batch pre-recorder state
  const [recordedMap, setRecordedMap] = useState<Record<string, boolean>>({});
  const [batchRecording, setBatchRecording] = useState<{
    active: boolean;
    done: number;
    total: number;
    currentTitle: string;
    error?: string;
  } | null>(null);

  // Real MP4 Video Export recorder & server-rendered MP4 cache state
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [isConvertingMp4, setIsConvertingMp4] = useState<boolean>(false);
  const [videoRecordLang, setVideoRecordLang] = useState<TourLanguage>(initialLanguage);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedVideoLang, setRecordedVideoLang] = useState<TourLanguage>(initialLanguage);

  // Offline Complete Presentation Package (ZIP / PDF / MP4) export progress state
  const [packageExport, setPackageExport] = useState<{
    active: boolean;
    kind: 'zip' | 'pdf' | 'mp4';
    lang: TourLanguage;
    percent: number;
    stage: string;
    error?: string;
    downloadUrl?: string;
    downloadFilename?: string;
  } | null>(null);

  // Dedicated ARIA live region states so NVDA, JAWS, TalkBack, and VoiceOver reliably speak
  // every slide transition and audio/video control change even when In-App Speech is Off.
  const [slideLiveAnnouncement, setSlideLiveAnnouncement] = useState<string>('');
  const [controlLiveAnnouncement, setControlLiveAnnouncement] = useState<string>('');
  const hasMountedRef = useRef<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, SlideAudioEntry>>(new Map());
  const recordedUrlMapRef = useRef<Record<string, string>>({});
  const audioLoadedSlideKeyRef = useRef<string>('');
  const playbackTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const slideTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playSlideAtIndexRef = useRef<(idx: number, lang: TourLanguage) => Promise<void>>(async () => {});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recordFrameIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceAudioSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const playRequestIdRef = useRef<number>(0);

  // Live refs so video canvas interval always paints current active slide/language/progress
  const activeIndexRef = useRef<number>(activeIndex);
  const languageRef = useRef<TourLanguage>(language);
  const slideProgressRef = useRef<number>(slideProgressSec);
  const slideDurationRef = useRef<number>(slideActualDurationSec);
  const isRecordingVideoRef = useRef<boolean>(false);

  activeIndexRef.current = activeIndex;
  languageRef.current = language;
  slideProgressRef.current = slideProgressSec;
  slideDurationRef.current = slideActualDurationSec;
  isRecordingVideoRef.current = isRecordingVideo;

  const activeSlide = SBRAILLE_TOUR_SLIDES[activeIndex] || SBRAILLE_TOUR_SLIDES[0];
  const isUr = language === 'ur';
  const prevSlide = activeIndex > 0 ? SBRAILLE_TOUR_SLIDES[activeIndex - 1] : null;
  const nextSlideItem =
    activeIndex < SBRAILLE_TOUR_SLIDES.length - 1 ? SBRAILLE_TOUR_SLIDES[activeIndex + 1] : null;
  const slideProgressRatio = Math.max(0, Math.min(1, slideProgressSec / Math.max(1, slideActualDurationSec)));
  const activeHighlightIndex = Math.min(2, Math.floor(slideProgressRatio * 3));

  // Announce every slide transition cleanly in our dedicated polite ARIA live region
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const s = SBRAILLE_TOUR_SLIDES[activeIndex] || SBRAILLE_TOUR_SLIDES[0];
    const msg =
      language === 'ur'
        ? `سلائیڈ ${s.index} از ${SBRAILLE_TOUR_SLIDES.length}: ${s.titleUr}۔ ${s.platformTagUr}۔ آواز: ${s.voiceRoleUr}۔ ${s.subtitleUr}`
        : `Slide ${s.index} of ${SBRAILLE_TOUR_SLIDES.length}: ${s.titleEn}. ${s.platformTagEn}. Voice: ${s.voiceRoleEn}. ${s.subtitleEn}`;
    setSlideLiveAnnouncement('');
    const t = setTimeout(() => setSlideLiveAnnouncement(msg), 35);
    return () => clearTimeout(t);
  }, [activeIndex, language]);

  const announceControlStatus = useCallback((msg: string) => {
    setControlLiveAnnouncement('');
    setTimeout(() => setControlLiveAnnouncement(msg), 30);
  }, []);

  // Compute cumulative elapsed seconds across the 10-chapter tour
  const elapsedBeforeCurrentSlide = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < activeIndex; i++) {
      sum += SBRAILLE_TOUR_SLIDES[i].durationSec;
    }
    return sum;
  }, [activeIndex]);

  const totalElapsedSec = elapsedBeforeCurrentSlide + Math.min(slideProgressSec, activeSlide.durationSec);
  const overallProgressPct = Math.min(100, (totalElapsedSec / TOUR_TOTAL_DURATION_SEC) * 100);

  const recordedCount = useMemo(
    () => SBRAILLE_TOUR_SLIDES.filter((s) => recordedMap[`${language}:${s.id}`]).length,
    [recordedMap, language]
  );

  // Animate interactive demo stage every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setDemoTick((t) => t + 1);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  // Query server for already-recorded disk WAVs whenever language changes
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/tour-status?lang=${language}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.slides) return;
        setRecordedMap((prev) => {
          const next = { ...prev };
          for (const [slideId, info] of Object.entries(data.slides as Record<string, { recorded: boolean; url: string }>)) {
            if (info.recorded) {
              next[`${language}:${slideId}`] = true;
              if (info.url) {
                recordedUrlMapRef.current[`${language}:${slideId}`] = info.url;
              }
            }
          }
          return next;
        });
      })
      .catch(() => {
        // Offline or server unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [language]);

  // Sync background music mood & volume
  useEffect(() => {
    tourBackgroundMusic.setMood(musicMood);
    tourBackgroundMusic.setVolume(musicVolume);
    if (isPlaying && musicMood !== 'off') {
      tourBackgroundMusic.start();
    } else if (!isPlaying) {
      tourBackgroundMusic.stop();
    }
  }, [musicMood, musicVolume, isPlaying]);

  // Sync active audio element volume & playback rate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = voiceVolume;
      audioRef.current.playbackRate = voiceRate;
    }
  }, [voiceVolume, voiceRate]);

  // Clean up audio & music on unmount
  useEffect(() => {
    return () => {
      playRequestIdRef.current++;
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
      if (slideTransitionTimerRef.current) clearTimeout(slideTransitionTimerRef.current);
      if (recordFrameIntervalRef.current) clearInterval(recordFrameIntervalRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      audioLoadedSlideKeyRef.current = '';
      tourBackgroundMusic.setDucked(false);
      tourBackgroundMusic.stop();
    };
  }, []);

  /**
   * Fetches (or returns cached) recorded studio WAV for a given slide & language.
   * Checks in-memory cache first, then static pre-recorded WAV, then /api/tour-voice studio recorder.
   */
  const fetchSlideStudioAudio = useCallback(
    async (lang: TourLanguage, slide: TourSlideItem): Promise<SlideAudioEntry> => {
      const cacheKey = `${lang}:${slide.id}`;
      const existing = audioCacheRef.current.get(cacheKey);
      if (existing) return existing;

      // Fast path: if already known recorded on disk, use static MP3/WAV URL directly (cache-busted v2)
      const baseStaticUrl = recordedUrlMapRef.current[cacheKey] || `/tour-audio/${lang}/${slide.id}.mp3`;
      const staticUrl = baseStaticUrl.includes('?') ? `${baseStaticUrl}&v=2` : `${baseStaticUrl}?v=2`;
      if (recordedMap[cacheKey]) {
        const entry: SlideAudioEntry = {
          url: staticUrl,
          voiceId: slide.voiceName,
          voiceLabel: lang === 'ur' ? slide.voiceRoleUr : slide.voiceRoleEn,
          cached: true
        };
        audioCacheRef.current.set(cacheKey, entry);
        return entry;
      }

      const res = await fetch(`/api/tour-voice?lang=${lang}&slideId=${encodeURIComponent(slide.id)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Voiceover service returned ${res.status}`);
      }

      let audioUrl = data.staticUrl || staticUrl;
      if (data.audioBase64) {
        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        audioUrl = URL.createObjectURL(blob);
      }

      const entry: SlideAudioEntry = {
        url: audioUrl,
        voiceId: data.voiceId || slide.voiceName,
        voiceLabel: data.voiceLabel || (lang === 'ur' ? slide.voiceRoleUr : slide.voiceRoleEn),
        cached: Boolean(data.cached)
      };

      audioCacheRef.current.set(cacheKey, entry);
      setRecordedMap((prev) => ({ ...prev, [cacheKey]: true }));
      return entry;
    },
    [recordedMap]
  );

  // Stop any current playback cleanly and invalidate loaded slide state so stale audio never resumes
  const stopPlaybackMedia = useCallback(() => {
    playRequestIdRef.current++;
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    if (slideTransitionTimerRef.current) {
      clearTimeout(slideTransitionTimerRef.current);
      slideTransitionTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onloadedmetadata = null;
      audioRef.current.onerror = null;
      try {
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore seek reset error when no media is loaded
      }
    }
    audioLoadedSlideKeyRef.current = '';
    tourBackgroundMusic.setDucked(false);
    tourBackgroundMusic.stop();
  }, []);

  /**
   * Plays a specific slide visually AND with its recorded natural voice + copyright-free music,
   * smoothly advancing through all 10 slides with synchronized visual bullet reveal.
   */
  const playSlideAtIndex = useCallback(
    async (idx: number, lang: TourLanguage) => {
      const targetSlide = SBRAILLE_TOUR_SLIDES[idx];
      if (!targetSlide) {
        setIsPlaying(false);
        stopPlaybackMedia();
        return;
      }

      stopPlaybackMedia();
      const reqId = ++playRequestIdRef.current;

      setActiveIndex(idx);
      activeIndexRef.current = idx;
      setSlideProgressSec(0);
      setSlideActualDurationSec(targetSlide.durationSec);
      setVoiceError(null);
      setIsLoadingVoice(true);
      setIsPlaying(true);

      if (musicMood !== 'off') {
        tourBackgroundMusic.start();
        tourBackgroundMusic.setDucked(false);
      }

      // Silently pre-fetch next slide in background so transitions are gapless
      const nextSlide = SBRAILLE_TOUR_SLIDES[idx + 1];
      if (nextSlide) {
        fetchSlideStudioAudio(lang, nextSlide).catch(() => {});
      }

      const advanceAfterCurrentSlide = () => {
        if (reqId !== playRequestIdRef.current) return;
        if (playbackTimerRef.current) {
          clearInterval(playbackTimerRef.current);
          playbackTimerRef.current = null;
        }
        tourBackgroundMusic.setDucked(false);
        if (idx + 1 < SBRAILLE_TOUR_SLIDES.length) {
          // Brief 500ms studio transition pause before entering the next slide
          slideTransitionTimerRef.current = setTimeout(() => {
            if (reqId === playRequestIdRef.current) {
              void playSlideAtIndexRef.current(idx + 1, lang);
            }
          }, 500);
        } else {
          setIsPlaying(false);
          audioLoadedSlideKeyRef.current = '';
          tourBackgroundMusic.stop();
          // If full-tour HD video recording is active, finalize & download cleanly
          if (isRecordingVideoRef.current) {
            if (recordFrameIntervalRef.current) {
              clearInterval(recordFrameIntervalRef.current);
              recordFrameIntervalRef.current = null;
            }
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            setIsRecordingVideo(false);
          }
          screenReader.announce(
            lang === 'ur' ? 'ایس بریل ٹور مکمل ہو گیا۔' : 'SBraille Practical Tour completed.',
            'polite'
          );
        }
      };

      const startVisualSlideFallbackTimer = () => {
        if (reqId !== playRequestIdRef.current) return;
        if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
        tourBackgroundMusic.setDucked(false);
        const startMs = Date.now();
        playbackTimerRef.current = setInterval(() => {
          if (reqId !== playRequestIdRef.current) return;
          const elapsed = (Date.now() - startMs) / 1000;
          setSlideProgressSec(elapsed);
          if (elapsed >= targetSlide.durationSec) {
            advanceAfterCurrentSlide();
          }
        }, 200);
      };

      try {
        const audioEntry = await fetchSlideStudioAudio(lang, targetSlide);
        if (reqId !== playRequestIdRef.current) return;

        setIsLoadingVoice(false);

        if (!audioRef.current) {
          audioRef.current = new Audio();
          audioRef.current.crossOrigin = 'anonymous';
        }

        const el = audioRef.current;
        el.src = audioEntry.url;
        el.volume = voiceVolume;
        el.playbackRate = voiceRate;
        audioLoadedSlideKeyRef.current = `${lang}:${targetSlide.id}`;

        // If video recording is active, ensure audio element is routed into recording bus
        if (recordDestRef.current && !voiceAudioSourceNodeRef.current) {
          const ctx = tourBackgroundMusic.getAudioContext();
          if (ctx) {
            try {
              const srcNode = ctx.createMediaElementSource(el);
              srcNode.connect(ctx.destination);
              srcNode.connect(recordDestRef.current);
              voiceAudioSourceNodeRef.current = srcNode;
            } catch {
              // Already connected or unsupported
            }
          }
        }

        let slideFinished = false;
        const triggerFinishOnce = () => {
          if (slideFinished || reqId !== playRequestIdRef.current) return;
          slideFinished = true;
          advanceAfterCurrentSlide();
        };

        el.onloadedmetadata = () => {
          if (reqId !== playRequestIdRef.current) return;
          if (Number.isFinite(el.duration) && el.duration > 1) {
            setSlideActualDurationSec(el.duration);
          }
        };

        el.ontimeupdate = () => {
          if (reqId !== playRequestIdRef.current) return;
          setSlideProgressSec(el.currentTime);
        };

        el.onended = () => {
          triggerFinishOnce();
        };

        el.onerror = () => {
          if (reqId !== playRequestIdRef.current) return;
          setVoiceError(
            lang === 'ur'
              ? 'اس سلائیڈ کی آواز لوڈ نہیں ہو سکی — سلائیڈز خودکار طور پر جاری رہیں گی۔'
              : 'Recorded audio could not load for this slide — visual slideshow continues automatically.'
          );
          startVisualSlideFallbackTimer();
        };

        el.load();
        tourBackgroundMusic.setDucked(true);
        await el.play();

        // Reliable 200ms progress & completion watcher so slide highlights and auto-advance never stall
        playbackTimerRef.current = setInterval(() => {
          if (reqId !== playRequestIdRef.current) return;
          if (Number.isFinite(el.duration) && el.duration > 1) {
            setSlideActualDurationSec(el.duration);
          }
          if (!el.paused) {
            setSlideProgressSec(el.currentTime);
          }
          if (el.ended) {
            triggerFinishOnce();
          }
        }, 200);
      } catch (err) {
        if (reqId !== playRequestIdRef.current) return;
        setIsLoadingVoice(false);
        const msg = err instanceof Error ? err.message : 'Unable to load recorded voiceover.';
        setVoiceError(
          lang === 'ur'
            ? `وائس اوور دستیاب نہیں (${msg}) — سلائیڈ پریزنٹیشن جاری ہے۔`
            : `Voiceover unavailable (${msg}) — visual slide presentation continuing.`
        );
        startVisualSlideFallbackTimer();
      }
    },
    [fetchSlideStudioAudio, musicMood, stopPlaybackMedia, voiceRate, voiceVolume]
  );

  playSlideAtIndexRef.current = playSlideAtIndex;

  const scrollStageIntoView = useCallback(() => {
    try {
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {
      // Ignore scrollIntoView errors in restricted browsers
    }
  }, []);

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      // Pause cleanly while preserving current slide position and event listeners
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      if (slideTransitionTimerRef.current) {
        clearTimeout(slideTransitionTimerRef.current);
        slideTransitionTimerRef.current = null;
      }
      tourBackgroundMusic.setDucked(false);
      tourBackgroundMusic.stop();
      setIsPlaying(false);
      const pauseMsg = isUr ? 'ٹور موقوف کر دیا گیا' : 'SBraille Tour paused';
      announceControlStatus(pauseMsg);
      screenReader.announce(pauseMsg, 'polite');
    } else {
      scrollStageIntoView();
      const expectedKey = `${language}:${activeSlide.id}`;
      // Resume ONLY if the exact active slide is still loaded with intact handlers; otherwise start slide fresh
      if (
        audioRef.current &&
        audioLoadedSlideKeyRef.current === expectedKey &&
        audioRef.current.onended !== null &&
        audioRef.current.currentTime > 0 &&
        !audioRef.current.ended
      ) {
        setIsPlaying(true);
        if (musicMood !== 'off') {
          tourBackgroundMusic.start();
          tourBackgroundMusic.setDucked(true);
        }
        audioRef.current.play().catch(() => {
          void playSlideAtIndex(activeIndex, language);
        });
      } else {
        void playSlideAtIndex(activeIndex, language);
      }
      const playMsg = isUr
        ? `ایس بریل عملی ٹور شروع ہو گیا — سلائیڈ ${activeSlide.index} از ${SBRAILLE_TOUR_SLIDES.length}: ${activeSlide.titleUr}`
        : `Playing SBraille Practical Tour — Slide ${activeSlide.index} of ${SBRAILLE_TOUR_SLIDES.length}: ${activeSlide.titleEn}`;
      announceControlStatus(playMsg);
      screenReader.announce(playMsg, 'polite');
    }
  };

  const handleSelectLanguage = (nextLang: TourLanguage) => {
    if (nextLang === language) return;
    const wasPlaying = isPlaying;
    stopPlaybackMedia();
    setLanguage(nextLang);
    onLanguageChange?.(nextLang);
    setSlideProgressSec(0);
    setVoiceError(null);
    screenReader.announce(
      nextLang === 'ur' ? 'ٹور کی زبان اردو منتخب کی گئی' : 'Tour language switched to English',
      'polite'
    );
    if (wasPlaying) {
      void playSlideAtIndex(activeIndex, nextLang);
    } else {
      setIsPlaying(false);
    }
  };

  const handleSelectSlide = (idx: number, autoStart = false) => {
    const safeIdx = Math.max(0, Math.min(SBRAILLE_TOUR_SLIDES.length - 1, idx));
    scrollStageIntoView();
    if (isPlaying || autoStart) {
      void playSlideAtIndex(safeIdx, language);
    } else {
      stopPlaybackMedia();
      setActiveIndex(safeIdx);
      setSlideProgressSec(0);
      setSlideActualDurationSec(SBRAILLE_TOUR_SLIDES[safeIdx].durationSec);
      setVoiceError(null);
    }
  };

  /**
   * Batch pre-records all 10 studio chapters for the active language onto server disk
   * so the entire ~7-minute guided tour plays instantaneously and offline.
   */
  const handleRecordAllChapters = async () => {
    if (batchRecording?.active) return;
    setBatchRecording({
      active: true,
      done: recordedCount,
      total: SBRAILLE_TOUR_SLIDES.length,
      currentTitle: isUr ? 'اسٹوڈیو ریکارڈنگ شروع ہو رہی ہے...' : 'Starting studio voice recording...'
    });

    let completed = 0;
    for (const slide of SBRAILLE_TOUR_SLIDES) {
      const title = isUr ? slide.titleUr : slide.titleEn;
      setBatchRecording({
        active: true,
        done: completed,
        total: SBRAILLE_TOUR_SLIDES.length,
        currentTitle: title
      });
      try {
        await fetchSlideStudioAudio(language, slide);
        completed++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Recording stopped';
        setBatchRecording({
          active: false,
          done: completed,
          total: SBRAILLE_TOUR_SLIDES.length,
          currentTitle: title,
          error: msg
        });
        return;
      }
    }

    setBatchRecording({
      active: false,
      done: SBRAILLE_TOUR_SLIDES.length,
      total: SBRAILLE_TOUR_SLIDES.length,
      currentTitle: isUr
        ? `تمام ${SBRAILLE_TOUR_SLIDES.length} ابواب کی اسٹوڈیو ریکارڈنگ مکمل!`
        : `All ${SBRAILLE_TOUR_SLIDES.length} studio voiceover chapters recorded!`
    });
    screenReader.announce(
      isUr
        ? `تمام ${SBRAILLE_TOUR_SLIDES.length} ابواب کی اردو وائس اوور ریکارڈنگ مکمل ہو گئی۔`
        : `All ${SBRAILLE_TOUR_SLIDES.length} tour voiceover chapters recorded and cached.`,
      'assertive'
    );
  };

  /**
   * Downloads the COMPLETE offline Urdu or English presentation bundle (.zip):
   * standalone offline HTML5 player + all 5 high-res images + all 10 recorded studio WAV voiceovers + 10-slide PDF + JSON data.
   */
  const handleDownloadCompleteZip = async (targetLang: TourLanguage) => {
    if (packageExport?.active) return;
    const label = targetLang === 'ur' ? 'Urdu' : 'English';
    setPackageExport({
      active: true,
      kind: 'zip',
      lang: targetLang,
      percent: 4,
      stage:
        targetLang === 'ur'
          ? 'اردو مکمل پریزنٹیشن پیکج تیار کیا جا رہا ہے...'
          : 'Building complete English presentation package...'
    });
    screenReader.announce(
      `Preparing complete offline ${label} presentation package with slides, images, and studio voiceovers.`,
      'polite'
    );
    try {
      const zipBlob = await buildCompleteTourZipBlob(targetLang, (info) => {
        setPackageExport({
          active: true,
          kind: 'zip',
          lang: targetLang,
          percent: info.percent,
          stage: info.stage
        });
      });
      triggerBlobDownload(zipBlob, `SBraille_v1_Tour_${label}_Complete_Offline.zip`);
      setPackageExport({
        active: false,
        kind: 'zip',
        lang: targetLang,
        percent: 100,
        stage:
          targetLang === 'ur'
            ? 'اردو مکمل آف لائن پریزنٹیشن پیکج (.zip) ڈاؤن لوڈ ہو گیا!'
            : 'Complete English offline presentation package (.zip) downloaded!'
      });
      screenReader.announce(`Downloaded complete offline ${label} presentation ZIP package.`, 'assertive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Package export failed.';
      setPackageExport({
        active: false,
        kind: 'zip',
        lang: targetLang,
        percent: 0,
        stage: msg,
        error: msg
      });
    }
  };

  /**
   * Downloads the 10-slide 16:9 widescreen PDF presentation deck in Urdu or English.
   */
  const handleDownloadSlidesPdf = async (targetLang: TourLanguage) => {
    if (packageExport?.active) return;
    const label = targetLang === 'ur' ? 'Urdu' : 'English';
    setPackageExport({
      active: true,
      kind: 'pdf',
      lang: targetLang,
      percent: 6,
      stage:
        targetLang === 'ur'
          ? `اردو ${SBRAILLE_TOUR_SLIDES.length} سلائیڈز کی پی ڈی ایف تیار کی جا رہی ہے...`
          : `Rendering ${SBRAILLE_TOUR_SLIDES.length}-slide English PDF presentation...`
    });
    try {
      const pdfBlob = await buildTourSlidesPdfBlob(targetLang, (info) => {
        setPackageExport({
          active: true,
          kind: 'pdf',
          lang: targetLang,
          percent: info.percent,
          stage: info.stage
        });
      });
      triggerBlobDownload(pdfBlob, `SBraille_v1_Tour_${label}_Slides.pdf`);
      setPackageExport({
        active: false,
        kind: 'pdf',
        lang: targetLang,
        percent: 100,
        stage:
          targetLang === 'ur'
            ? 'اردو سلائیڈز پی ڈی ایف (.pdf) ڈاؤن لوڈ ہو گئی!'
            : 'English presentation slides (.pdf) downloaded!'
      });
      screenReader.announce(`Downloaded ${label} presentation slides PDF.`, 'assertive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Slides PDF export failed.';
      setPackageExport({
        active: false,
        kind: 'pdf',
        lang: targetLang,
        percent: 0,
        stage: msg,
        error: msg
      });
    }
  };

  /**
   * Builds and downloads the complete 10-chapter universal H.264/AAC .mp4 video
   * in Urdu ('ur') or English ('en') with all slides, images, recorded voices, and gentle music bed.
   */
  const handleDownloadCompleteMp4 = async (targetLang: TourLanguage) => {
    if (packageExport?.active) return;
    const label = targetLang === 'ur' ? 'Urdu' : 'English';
    const startMsg =
      targetLang === 'ur'
        ? 'اردو مکمل HD MP4 ویڈیو تیار کی جا رہی ہے...'
        : 'Preparing complete English HD MP4 tour video...';
    setPackageExport({
      active: true,
      kind: 'mp4',
      lang: targetLang,
      percent: 5,
      stage: startMsg
    });
    announceControlStatus(startMsg);
    screenReader.announce(startMsg, 'polite');

    try {
      const result = await buildCompleteTourMp4Video(targetLang, (info) => {
        setPackageExport({
          active: true,
          kind: 'mp4',
          lang: targetLang,
          percent: info.percent,
          stage: info.stage
        });
      });

      const a = document.createElement('a');
      a.href = result.url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setRecordedVideoUrl(result.url);
      setRecordedVideoLang(targetLang);

      const sizeMb = result.sizeBytes > 0 ? ` (${(result.sizeBytes / (1024 * 1024)).toFixed(1)} MB)` : '';
      const doneMsg =
        targetLang === 'ur'
          ? `اردو یونیورسل MP4 ویڈیو تیار ہے اور ڈاؤن لوڈ شروع ہو گیا${sizeMb}`
          : `Complete English HD MP4 video ready and downloaded${sizeMb}!`;
      setPackageExport({
        active: false,
        kind: 'mp4',
        lang: targetLang,
        percent: 100,
        stage: doneMsg,
        downloadUrl: result.url,
        downloadFilename: result.filename
      });
      announceControlStatus(doneMsg);
      screenReader.announce(doneMsg, 'assertive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Could not generate ${label} MP4 video.`;
      setPackageExport({
        active: false,
        kind: 'mp4',
        lang: targetLang,
        percent: 0,
        stage: msg,
        error: msg
      });
      announceControlStatus(msg);
    }
  };

  /**
   * Records a live downloadable 1280x720 HD video clip of the SBraille Tour
   * and converts it cleanly to universal H.264/AAC .mp4 before download.
   */
  const handleStartOrStopVideoExport = async (targetLang: TourLanguage, restartFromSlideOne = false) => {
    if (isRecordingVideo) {
      if (recordFrameIntervalRef.current) {
        clearInterval(recordFrameIntervalRef.current);
        recordFrameIntervalRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingVideo(false);
      announceControlStatus(
        targetLang === 'ur'
          ? 'ویڈیو ریکارڈنگ بند کر دی گئی — MP4 فائل تیار کی جا رہی ہے...'
          : 'Live video recording stopped. Finalizing universal MP4 file...'
      );
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      const errMsg = isUr
        ? 'آپ کا براؤزر براہِ راست ریکارڈنگ سپورٹ نہیں کرتا۔ براہِ کرم نیچے دیے گئے MP4 ویڈیو ڈاؤن لوڈ بٹن استعمال کریں۔'
        : 'Live recording is not supported in this browser. Use the Complete MP4 Download buttons below.';
      setVoiceError(errMsg);
      announceControlStatus(errMsg);
      return;
    }

    try {
      if (targetLang !== language) {
        setLanguage(targetLang);
        languageRef.current = targetLang;
        onLanguageChange?.(targetLang);
      }
      setVideoRecordLang(targetLang);
      setRecordedVideoUrl(null);

      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      recordCanvasRef.current = canvas;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const audioCtx = tourBackgroundMusic.getAudioContext();
      const audioDest = audioCtx ? audioCtx.createMediaStreamDestination() : null;
      recordDestRef.current = audioDest;
      if (audioDest) {
        tourBackgroundMusic.connectRecordingDestination(audioDest);
      }

      if (audioRef.current && audioDest && audioCtx && !voiceAudioSourceNodeRef.current) {
        try {
          const srcNode = audioCtx.createMediaElementSource(audioRef.current);
          srcNode.connect(audioCtx.destination);
          srcNode.connect(audioDest);
          voiceAudioSourceNodeRef.current = srcNode;
        } catch {
          // Already connected or browser restriction
        }
      }

      const imgCache = new Map<string, HTMLImageElement>();
      for (const s of SBRAILLE_TOUR_SLIDES) {
        if (!imgCache.has(s.imageUrl)) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = s.imageUrl;
          imgCache.set(s.imageUrl, img);
        }
      }

      const drawCurrentFrame = () => {
        const curIdx = activeIndexRef.current;
        const curLang = languageRef.current;
        const s = SBRAILLE_TOUR_SLIDES[curIdx] || SBRAILLE_TOUR_SLIDES[0];
        const bgImg = imgCache.get(s.imageUrl) || null;
        const dur = Math.max(1, slideDurationRef.current || s.durationSec);
        const prog = Math.min(1, slideProgressRef.current / dur);
        const totalRatio = (curIdx + prog) / SBRAILLE_TOUR_SLIDES.length;

        renderTourSlideCanvasFrame(ctx, s, curLang, bgImg, {
          progressRatio: totalRatio,
          kenBurnsScale: 1.0 + prog * 0.06
        });
      };

      drawCurrentFrame();
      recordFrameIntervalRef.current = setInterval(drawCurrentFrame, 66);

      const videoStream = canvas.captureStream(15);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      if (audioDest) {
        tracks.push(...audioDest.stream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);

      // Prefer native MP4 if supported by browser, otherwise capture WebM and transcode to MP4 on server
      const preferredMime = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E,mp4a.40.2')
        ? 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'
        : MediaRecorder.isTypeSupported('video/mp4')
        ? 'video/mp4'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(combined, { mimeType: preferredMime });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        tourBackgroundMusic.connectRecordingDestination(null);
        const rawBlob = new Blob(recordedChunksRef.current, { type: preferredMime });
        if (rawBlob.size <= 2000) return;

        const label = targetLang === 'ur' ? 'Urdu' : 'English';
        try {
          setIsConvertingMp4(true);
          const mp4Blob = await convertWebmBlobToMp4Blob(rawBlob);
          const url = URL.createObjectURL(mp4Blob);
          setRecordedVideoUrl(url);
          setRecordedVideoLang(targetLang);
          triggerBlobDownload(mp4Blob, `SBraille_v1_Tour_${label}_Clip.mp4`);
          const doneMsg =
            targetLang === 'ur'
              ? 'ریکارڈ شدہ MP4 ویڈیو کلپ محفوظ ہو گیا!'
              : `Saved ${label} tour MP4 video file!`;
          announceControlStatus(doneMsg);
          screenReader.announce(doneMsg, 'assertive');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Could not finalize MP4 video.';
          setVoiceError(msg);
          announceControlStatus(msg);
        } finally {
          setIsConvertingMp4(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      setIsRecordingVideo(true);

      const startIdx = restartFromSlideOne ? 0 : activeIndex;
      void playSlideAtIndex(startIdx, targetLang);
      const startRecMsg =
        targetLang === 'ur'
          ? 'لائیو MP4 ویڈیو ریکارڈنگ شروع ہو گئی ہے'
          : 'Live MP4 tour video recording started';
      announceControlStatus(startRecMsg);
      screenReader.announce(startRecMsg, 'polite');
    } catch (err) {
      setIsRecordingVideo(false);
      setVoiceError(err instanceof Error ? err.message : 'Unable to start video recording.');
    }
  };

  return (
    <section
      role="region"
      aria-roledescription={isUr ? 'ملٹی میڈیا پریزنٹیشن' : 'multimedia presentation'}
      aria-labelledby="sbraille-tour-heading"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isExpanded) {
          e.stopPropagation();
          e.preventDefault();
          setIsExpanded(false);
          announceControlStatus(isUr ? 'فل اسکرین موڈ بند کر دیا گیا' : 'Exited Cinema Full View');
        }
      }}
      className={`rounded-2xl border border-slate-700/90 bg-slate-950 overflow-hidden shadow-2xl ${
        isExpanded ? 'fixed inset-3 z-[60] flex flex-col' : ''
      }`}
    >
      {/* Dedicated ARIA Live Regions for Slide Transitions & Audio/Video Control Updates */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {slideLiveAnnouncement}
      </div>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {controlLiveAnnouncement}
      </div>

      {/* Top Studio Header Bar — clean unboxed metadata + language switch */}
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <h3 id="sbraille-tour-heading" className="text-sm sm:text-base font-bold text-white truncate">
              {isUr ? 'ایس بریل عملی ویڈیو اور آڈیو ٹور' : 'SBraille Practical Guided Tour'}
            </h3>
          </div>
          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
            {isUr
              ? `${SBRAILLE_TOUR_SLIDES.length} ابواب · کل دورانیہ ${formatMMSS(TOUR_TOTAL_DURATION_SEC)} · ہر فیچر کے لیے الگ قدرتی آواز · کاپی رائٹ فری بیک گراؤنڈ میوزک`
              : `${SBRAILLE_TOUR_SLIDES.length} Chapters · ${formatMMSS(TOUR_TOTAL_DURATION_SEC)} Total · Distinct Natural Studio Voice per Feature · Copyright-Free Music`}
          </p>
        </div>

        {/* Urdu (Default) / English Language Segmented Control + Expand */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="radiogroup"
            aria-label={isUr ? 'ٹور کی زبان منتخب کریں' : 'Tour Voiceover and Presentation Language'}
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800"
          >
            <button
              type="button"
              role="radio"
              aria-checked={language === 'ur'}
              onClick={() => handleSelectLanguage('ur')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                language === 'ur'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              اردو (ڈیفالٹ)
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={language === 'en'}
              onClick={() => handleSelectLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                language === 'en'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !isExpanded;
              setIsExpanded(next);
              announceControlStatus(
                next
                  ? isUr
                    ? 'سنیما فل ویو کھول دیا گیا'
                    : 'Expanded Tour Cinema Full View'
                  : isUr
                  ? 'سنیما فل ویو بند کر دیا گیا'
                  : 'Exited Cinema Full View'
              );
            }}
            aria-pressed={isExpanded}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label={
              isExpanded
                ? isUr
                  ? 'سنیما فل ویو بند کریں'
                  : 'Exit Cinema Full View'
                : isUr
                ? 'سنیما فل ویو کھولیں'
                : 'Expand Tour Cinema View'
            }
            title={isExpanded ? 'Exit Full View' : 'Expand Cinema View'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Interactive Visual Slide Presentation Stage with Editorial Photography, Animated Slide Deck Bullets & Live Feature Demo */}
      <div
        ref={stageRef}
        role="group"
        aria-roledescription={isUr ? 'سلائیڈ' : 'slide'}
        aria-label={
          isUr
            ? `سلائیڈ ${activeSlide.index} از ${SBRAILLE_TOUR_SLIDES.length}: ${activeSlide.titleUr}`
            : `Slide ${activeSlide.index} of ${SBRAILLE_TOUR_SLIDES.length}: ${activeSlide.titleEn}`
        }
        className={`relative w-full overflow-hidden bg-slate-950 ${
          isExpanded ? 'flex-1 min-h-[380px]' : 'min-h-[390px] sm:min-h-[440px]'
        }`}
      >
        {/* Top Golden Presentation Hairline */}
        <div className="absolute top-0 inset-x-0 h-1 bg-amber-400 z-20" aria-hidden="true" />

        {/* Background Editorial Photo with smooth Ken Burns zoom motion */}
        <img
          key={`${activeSlide.id}-${activeSlide.imageUrl}`}
          src={activeSlide.imageUrl}
          alt={isUr ? activeSlide.imageAltUr : activeSlide.imageAltEn}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[12000ms] ease-out ${
            isPlaying ? 'scale-110' : 'scale-100'
          }`}
        />

        {/* Measured Contrast Scrim ensuring >= 4.5:1 text contrast over photography */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/78 to-slate-950/95"
          aria-hidden="true"
        />

        {/* Stage Foreground Slide Content (re-keyed per slide so every slide transition visibly updates) */}
        <div
          key={`${language}-${activeSlide.id}`}
          className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-6 gap-3.5 transition-opacity duration-300"
        >
          {/* Top Slide Metadata & Live Playing Indicator Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-extrabold tabular-nums">
                {isUr
                  ? `سلائیڈ ${activeSlide.index} / ${SBRAILLE_TOUR_SLIDES.length}`
                  : `Slide ${String(activeSlide.index).padStart(2, '0')} / ${SBRAILLE_TOUR_SLIDES.length}`}
              </span>
              <span className="text-sky-300 font-bold">
                {isUr ? activeSlide.platformTagUr : activeSlide.platformTagEn}
              </span>
              {isPlaying && (
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                  <span>{isUr ? 'سلائیڈ چل رہی ہے' : 'Playing Slide'}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 font-medium text-slate-200">
              <Mic className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>{isUr ? activeSlide.voiceRoleUr : activeSlide.voiceRoleEn}</span>
              {recordedMap[`${language}:${activeSlide.id}`] && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-semibold">
                    {isUr ? 'اسٹوڈیو ریکارڈ شدہ' : 'Studio Recorded'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Center Slide Deck Body: Headline + Synchronized Visual Highlights Card + Live Demo */}
          <div className="space-y-3 my-auto">
            <div dir={isUr ? 'rtl' : 'ltr'} className="space-y-1.5">
              <h4 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white leading-snug [text-wrap:balance] drop-shadow">
                {isUr ? activeSlide.titleUr : activeSlide.titleEn}
              </h4>
              <p className="text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed drop-shadow">
                {isUr ? activeSlide.subtitleUr : activeSlide.subtitleEn}
              </p>
            </div>

            {/* Responsive Split: Synchronized 3-Point Slide Deck Bullets + Interactive Visual Feature Demo */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              {/* Visible Slide Deck Highlights Card (each point highlights in sync with playback progress) */}
              <div
                dir={isUr ? 'rtl' : 'ltr'}
                className="lg:col-span-7 bg-slate-950/82 border border-amber-400/40 rounded-xl p-3 sm:p-3.5 shadow-xl space-y-2"
              >
                <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300 flex items-center justify-between gap-2">
                  <span>{isUr ? 'اس سلائیڈ کے اہم نکات' : 'Key Slide Highlights'}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {formatMMSS(slideProgressSec)} / {formatMMSS(slideActualDurationSec)}
                  </span>
                </div>
                <ul
                  aria-label={isUr ? 'اس سلائیڈ کے اہم نکات' : 'Key highlights on this slide'}
                  className="space-y-1.5"
                >
                  {(isUr ? activeSlide.highlightsUr : activeSlide.highlightsEn).map((pt, pIdx) => {
                    const isActiveBullet = isPlaying && pIdx === activeHighlightIndex;
                    const isPassedBullet = isPlaying && pIdx < activeHighlightIndex;
                    return (
                      <li
                        key={pIdx}
                        className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm leading-snug transition-all duration-300 ${
                          isActiveBullet
                            ? 'bg-amber-400/20 border border-amber-400/60 text-white font-bold shadow-sm'
                            : isPassedBullet
                            ? 'text-slate-200 border border-transparent'
                            : 'text-slate-100 border border-transparent'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 transition-colors ${
                            isActiveBullet
                              ? 'bg-amber-400 scale-125'
                              : isPassedBullet
                              ? 'bg-emerald-400'
                              : 'bg-amber-400/60'
                          }`}
                        />
                        <span>{pt}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Live Video-Style Interactive Visual Demonstration */}
              <div className="lg:col-span-5" aria-hidden="true">
                <SlideLiveMotionDemo
                  slide={activeSlide}
                  lang={language}
                  tick={demoTick}
                  isPlaying={isPlaying}
                />
              </div>
            </div>
          </div>

          {/* Bottom Synchronized Captions & Loading/Error Status */}
          <div className="space-y-2">
            {isLoadingVoice && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 text-xs font-semibold text-amber-300 bg-slate-950/85 px-3 py-2 rounded-lg w-fit"
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {isUr
                    ? `قدرتی آواز (${activeSlide.voiceName}) تیار کی جا رہی ہے...`
                    : `Preparing recorded natural voice (${activeSlide.voiceName})...`}
                </span>
              </div>
            )}

            {voiceError && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs text-rose-200 bg-rose-950/85 border border-rose-500/40 px-3 py-2 rounded-lg"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                <span>{voiceError}</span>
              </div>
            )}

            {showCaptions && (
              <div
                id="tour-captions-panel"
                role="region"
                aria-label={isUr ? 'سلائیڈ کی تحریری آواز (سب ٹائٹلز)' : 'Synchronized Narration Captions'}
                dir={isUr ? 'rtl' : 'ltr'}
                tabIndex={0}
                className="bg-slate-950/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-amber-50 leading-relaxed max-h-24 overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {isUr ? activeSlide.narrationUr : activeSlide.narrationEn}
              </div>
            )}

            {activeSlide.demoType === 'shortcuts-support' && onOpenShortcutsChapter && (
              <button
                type="button"
                onClick={onOpenShortcutsChapter}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs min-h-[40px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isUr ? 'شارٹ کٹس اینڈ کمانڈز چیپٹر کھولیں (Alt + /)' : 'Open Shortcuts & Commands Chapter (Alt + /)'}
              </button>
            )}
          </div>
        </div>

        {/* Live Slide Progress Hairline along Bottom Edge of Stage */}
        <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-800/80 z-20" aria-hidden="true">
          <div
            className="h-full bg-amber-400 transition-all duration-200"
            style={{ width: `${Math.round(slideProgressRatio * 100)}%` }}
          />
        </div>
      </div>

      {/* Transport Timeline & Controls Deck */}
      <div
        className="p-3.5 sm:p-4 bg-slate-900 border-t border-slate-800 space-y-3.5"
        role="group"
        aria-label={isUr ? 'ویڈیو اور آڈیو پلے بیک کنٹرولز' : 'Tour Audio and Video Playback Controls'}
      >
        {/* Progress Timeline Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
            <span>
              {isUr
                ? `سلائیڈ ${activeSlide.index} از ${SBRAILLE_TOUR_SLIDES.length} · ${formatMMSS(slideProgressSec)} / ${formatMMSS(slideActualDurationSec)}`
                : `Slide ${activeSlide.index} of ${SBRAILLE_TOUR_SLIDES.length} · ${formatMMSS(slideProgressSec)} / ${formatMMSS(slideActualDurationSec)}`}
            </span>
            <span aria-label={`Total elapsed time ${formatMMSS(totalElapsedSec)} of ${formatMMSS(TOUR_TOTAL_DURATION_SEC)}`}>
              {formatMMSS(totalElapsedSec)} / {formatMMSS(TOUR_TOTAL_DURATION_SEC)}
            </span>
          </div>
          <div
            role="group"
            aria-label={isUr ? 'ٹور سلائیڈز ٹائم لائن' : 'Tour chapter timeline'}
            className="w-full h-3 bg-slate-800 rounded-full overflow-hidden flex gap-0.5"
          >
            {SBRAILLE_TOUR_SLIDES.map((s, idx) => {
              const segPct = (s.durationSec / TOUR_TOTAL_DURATION_SEC) * 100;
              const isPast = idx < activeIndex;
              const isCurrent = idx === activeIndex;
              const fillPct = isPast
                ? 100
                : isCurrent
                ? Math.min(100, (slideProgressSec / Math.max(1, slideActualDurationSec)) * 100)
                : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSlide(idx)}
                  style={{ width: `${segPct}%` }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="h-full bg-slate-700/80 relative overflow-hidden hover:bg-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  aria-label={
                    isUr
                      ? `سلائیڈ ${s.index} از ${SBRAILLE_TOUR_SLIDES.length} پر جائیں: ${s.titleUr}`
                      : `Jump to Slide ${s.index} of ${SBRAILLE_TOUR_SLIDES.length}: ${s.titleEn}`
                  }
                  title={`${s.index}. ${isUr ? s.titleUr : s.titleEn}`}
                >
                  <span
                    className="block h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${fillPct}%` }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <div className="sr-only">
            Tour overall progress {Math.round(overallProgressPct)} percent.
          </div>
        </div>

        {/* Main Playback Transport Row */}
        <div
          role="toolbar"
          aria-label={isUr ? 'ٹور پلے بیک بٹن' : 'Tour playback transport controls'}
          className="flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              aria-label={
                prevSlide
                  ? isUr
                    ? `پچھلی سلائیڈ: سلائیڈ ${prevSlide.index}، ${prevSlide.titleUr}`
                    : `Previous Slide: Slide ${prevSlide.index}, ${prevSlide.titleEn}`
                  : isUr
                  ? 'پچھلی سلائیڈ دستیاب نہیں'
                  : 'Previous Slide unavailable'
              }
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlayPause}
              aria-pressed={isPlaying}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px] flex items-center gap-2 transition shadow whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={
                isPlaying
                  ? isUr
                    ? `ٹور موقوف کریں — فی الحال سلائیڈ ${activeSlide.index} چل رہی ہے`
                    : `Pause SBraille Tour — currently on Slide ${activeSlide.index}`
                  : isUr
                  ? `مکمل ایس بریل ٹور چلائیں — سلائیڈ ${activeSlide.index} سے`
                  : `Play SBraille Guided Tour from Slide ${activeSlide.index}`
              }
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{isUr ? 'توقف (Pause)' : 'Pause Tour'}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{isUr ? 'مکمل ٹور چلائیں' : 'Play Full Tour'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectSlide(activeIndex + 1)}
              disabled={activeIndex === SBRAILLE_TOUR_SLIDES.length - 1}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              aria-label={
                nextSlideItem
                  ? isUr
                    ? `اگلی سلائیڈ: سلائیڈ ${nextSlideItem.index}، ${nextSlideItem.titleUr}`
                    : `Next Slide: Slide ${nextSlideItem.index}, ${nextSlideItem.titleEn}`
                  : isUr
                  ? 'اگلی سلائیڈ دستیاب نہیں'
                  : 'Next Slide unavailable'
              }
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !showCaptions;
                setShowCaptions(next);
                announceControlStatus(
                  next
                    ? isUr
                      ? 'سب ٹائٹلز آن کر دیے گئے'
                      : 'Synchronized captions turned on'
                    : isUr
                    ? 'سب ٹائٹلز آف کر دیے گئے'
                    : 'Synchronized captions turned off'
                );
              }}
              aria-pressed={showCaptions}
              aria-controls="tour-captions-panel"
              aria-label={
                showCaptions
                  ? isUr
                    ? 'سب ٹائٹلز چھپائیں'
                    : 'Hide synchronized narration captions'
                  : isUr
                  ? 'سب ٹائٹلز دکھائیں'
                  : 'Show synchronized narration captions'
              }
              className={`px-3 py-2 rounded-xl border text-xs font-semibold min-h-[44px] flex items-center gap-1.5 transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                showCaptions
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Subtitles className="w-4 h-4" aria-hidden="true" />
              <span>{isUr ? 'سب ٹائٹلز' : 'Captions'}</span>
            </button>
          </div>

          {/* Studio Offline Recording & Live MP4 Video Capture Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(batchRecording?.active)}
              aria-busy={Boolean(batchRecording?.active)}
              onClick={handleRecordAllChapters}
              className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 border border-emerald-500/40 text-emerald-200 text-xs font-semibold min-h-[44px] flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              aria-label={
                isUr
                  ? `آف لائن چلانے کے لیے تمام ${SBRAILLE_TOUR_SLIDES.length} اسٹوڈیو آوازیں ریکارڈ کریں، فی الحال ${recordedCount} از ${SBRAILLE_TOUR_SLIDES.length} ریکارڈ شدہ ہیں`
                  : `Pre-record all ${SBRAILLE_TOUR_SLIDES.length} studio voiceover chapters for offline playback, currently ${recordedCount} of ${SBRAILLE_TOUR_SLIDES.length} recorded`
              }
            >
              {batchRecording?.active ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isUr
                  ? `تمام آوازیں ریکارڈ کریں (${recordedCount}/${SBRAILLE_TOUR_SLIDES.length})`
                  : `Record All Voices (${recordedCount}/${SBRAILLE_TOUR_SLIDES.length})`}
              </span>
            </button>

            <button
              type="button"
              disabled={isConvertingMp4}
              aria-busy={isConvertingMp4}
              onClick={() => void handleStartOrStopVideoExport(language, false)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold min-h-[44px] flex items-center gap-1.5 transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isRecordingVideo
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              aria-pressed={isRecordingVideo}
              aria-label={
                isRecordingVideo
                  ? isUr
                    ? 'لائیو ویڈیو ریکارڈنگ روکیں اور MP4 فائل محفوظ کریں'
                    : 'Stop live recording and save as MP4 video'
                  : isUr
                  ? 'اس ٹور کا لائیو MP4 ویڈیو کلپ ریکارڈ کریں'
                  : 'Record live MP4 video clip of the current tour playback'
              }
            >
              {isConvertingMp4 ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isConvertingMp4
                  ? isUr
                    ? 'MP4 تیار ہو رہی ہے...'
                    : 'Finalizing MP4...'
                  : isRecordingVideo
                  ? isUr
                    ? 'MP4 محفوظ کریں (بند کریں)'
                    : 'Stop & Save MP4'
                  : isUr
                  ? 'لائیو MP4 ریکارڈ کریں'
                  : 'Record Live MP4'}
              </span>
            </button>

            {recordedVideoUrl && (
              <a
                href={recordedVideoUrl}
                download={`SBraille_v1_Tour_${recordedVideoLang === 'ur' ? 'Urdu' : 'English'}.mp4`}
                className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs min-h-[44px] flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={
                  recordedVideoLang === 'ur'
                    ? 'تیار شدہ اردو MP4 ویڈیو دوبارہ ڈاؤن لوڈ کریں'
                    : 'Download ready English MP4 video file'
                }
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  {recordedVideoLang === 'ur' ? 'اردو ویڈیو ڈاؤن لوڈ (.mp4)' : 'Download Video (.mp4)'}
                </span>
              </a>
            )}
          </div>
        </div>

        {/* Dedicated Urdu & English Complete Presentation Download Center (Offline ZIP with Images + Voiceovers + Slides, PDF Deck & Universal HD MP4 Video) */}
        <div
          role="region"
          aria-labelledby="tour-downloads-heading"
          className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <h4 id="tour-downloads-heading" className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                {isUr
                  ? 'مکمل پریزنٹیشن ڈاؤن لوڈ کریں — اردو اور انگریزی (سلائیڈز، تصاویر، وائس اوور اور MP4 ویڈیو)'
                  : 'Download Complete Presentation — Urdu & English (Slides, Images, Voiceover & MP4 Video)'}
              </span>
            </h4>
            <span className="text-[11px] text-slate-400">
              {isUr ? '۱۰۰٪ آف لائن · یونیورسل H.264 MP4' : '100% Offline · Universal H.264 MP4'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* URDU DOWNLOAD CARD */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-amber-400/35 space-y-2.5" dir="rtl" lang="ur">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-xs sm:text-sm text-amber-300">
                  اردو پریزنٹیشن (ڈیفالٹ)
                </div>
                <span className="text-[11px] text-slate-400">{SBRAILLE_TOUR_SLIDES.length} ابواب · تمام آوازیں اور تصاویر</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'ur' && packageExport.kind === 'zip')}
                  aria-label={`Download Complete Urdu Offline Presentation Package (.zip) with HTML5 player, all images, all ${SBRAILLE_TOUR_SLIDES.length} Urdu studio voiceovers, and PDF slides`}
                  onClick={() => void handleDownloadCompleteZip('ur')}
                  className="flex-1 min-w-[165px] px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FileArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>مکمل سلائیڈز + آوازیں (.zip)</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'ur' && packageExport.kind === 'pdf')}
                  aria-label={`Download Urdu ${SBRAILLE_TOUR_SLIDES.length}-Slide Widescreen Presentation Deck (.pdf)`}
                  onClick={() => void handleDownloadSlidesPdf('ur')}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <FileText className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>سلائیڈز (.pdf)</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'ur' && packageExport.kind === 'mp4')}
                  aria-label={`Download Complete Urdu HD MP4 Video (.mp4) with all ${SBRAILLE_TOUR_SLIDES.length} slides, images, Urdu studio voiceovers, and background music`}
                  onClick={() => void handleDownloadCompleteMp4('ur')}
                  className="px-3 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 border border-emerald-400/50 text-emerald-100 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {packageExport?.active && packageExport.lang === 'ur' && packageExport.kind === 'mp4' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Video className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  )}
                  <span>اردو ویڈیو (.mp4)</span>
                </button>
              </div>
            </div>

            {/* ENGLISH DOWNLOAD CARD */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-sky-400/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-xs sm:text-sm text-sky-300">
                  English Presentation
                </div>
                <span className="text-[11px] text-slate-400">{SBRAILLE_TOUR_SLIDES.length} Chapters · All Voices &amp; Images</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'en' && packageExport.kind === 'zip')}
                  aria-label={`Download Complete English Offline Presentation Package (.zip) with HTML5 player, all images, all ${SBRAILLE_TOUR_SLIDES.length} English studio voiceovers, and PDF slides`}
                  onClick={() => void handleDownloadCompleteZip('en')}
                  className="flex-1 min-w-[165px] px-3 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FileArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Complete Slides + Voices (.zip)</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'en' && packageExport.kind === 'pdf')}
                  aria-label={`Download English ${SBRAILLE_TOUR_SLIDES.length}-Slide Widescreen Presentation Deck (.pdf)`}
                  onClick={() => void handleDownloadSlidesPdf('en')}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Slides (.pdf)</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(packageExport?.active)}
                  aria-busy={Boolean(packageExport?.active && packageExport.lang === 'en' && packageExport.kind === 'mp4')}
                  aria-label={`Download Complete English HD MP4 Video (.mp4) with all ${SBRAILLE_TOUR_SLIDES.length} slides, images, English studio voiceovers, and background music`}
                  onClick={() => void handleDownloadCompleteMp4('en')}
                  className="px-3 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 border border-emerald-400/50 text-emerald-100 font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {packageExport?.active && packageExport.lang === 'en' && packageExport.kind === 'mp4' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Video className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  )}
                  <span>English Video (.mp4)</span>
                </button>
              </div>
            </div>
          </div>

          {packageExport && (
            <div
              role="status"
              aria-live="polite"
              className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${
                packageExport.error
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  : 'bg-slate-900 border-amber-400/40 text-amber-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold flex items-center gap-1.5">
                  {packageExport.active ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" aria-hidden="true" />
                  ) : packageExport.error ? (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  )}
                  <span>{packageExport.stage}</span>
                </span>
                <div className="flex items-center gap-2">
                  {packageExport.downloadUrl && packageExport.downloadFilename && (
                    <a
                      href={packageExport.downloadUrl}
                      download={packageExport.downloadFilename}
                      className="underline font-bold text-amber-300 hover:text-amber-200"
                    >
                      {isUr ? 'دوبارہ ڈاؤن لوڈ کریں' : 'Download Again'}
                    </a>
                  )}
                  <span className="font-mono tabular-nums">{packageExport.percent}%</span>
                </div>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={packageExport.percent}
                aria-label={packageExport.stage}
                className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-amber-400 transition-all duration-200"
                  style={{ width: `${packageExport.percent}%` }}
                />
              </div>
            </div>
          )}

          {isRecordingVideo && (
            <div
              role="status"
              aria-live="polite"
              className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/50 text-xs text-rose-100 flex flex-wrap items-center justify-between gap-2"
            >
              <span className="font-semibold">
                {videoRecordLang === 'ur'
                  ? `لائیو HD MP4 ریکارڈنگ جاری ہے (سلائیڈ ${activeSlide.index} از ${SBRAILLE_TOUR_SLIDES.length}) — مکمل ہونے پر خودکار MP4 ڈاؤن لوڈ ہو جائے گی یا ابھی محفوظ کریں۔`
                  : `Recording live HD MP4 video (Slide ${activeSlide.index} of ${SBRAILLE_TOUR_SLIDES.length}) — auto-saves as .mp4 when Slide ${SBRAILLE_TOUR_SLIDES.length} ends, or click Stop & Save anytime.`}
              </span>
              <button
                type="button"
                onClick={() => void handleStartOrStopVideoExport(videoRecordLang, false)}
                className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {videoRecordLang === 'ur' ? 'ابھی MP4 محفوظ کریں' : 'Stop & Save MP4'}
              </button>
            </div>
          )}
        </div>

        {/* Batch Pre-Record Progress Banner */}
        {batchRecording && (
          <div
            role="status"
            aria-live="polite"
            className={`p-3 rounded-xl border text-xs space-y-1.5 ${
              batchRecording.error
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                : batchRecording.active
                ? 'bg-slate-950 border-emerald-500/40 text-emerald-200'
                : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold flex items-center gap-1.5">
                {batchRecording.active ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : batchRecording.error ? (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                )}
                <span>
                  {batchRecording.error
                    ? batchRecording.error
                    : `${batchRecording.currentTitle} (${batchRecording.done}/${batchRecording.total})`}
                </span>
              </span>
              <span className="font-mono tabular-nums">
                {Math.round((batchRecording.done / batchRecording.total) * 100)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={batchRecording.total}
              aria-valuenow={batchRecording.done}
              className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${Math.round((batchRecording.done / batchRecording.total) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Audio Mixer Row: Copyright-Free Music Mood + Music Volume + Voice Pace & Volume */}
        <div
          role="group"
          aria-label={isUr ? 'آواز اور بیک گراؤنڈ میوزک مکسر کنٹرولز' : 'Voiceover and Background Music Audio Mixer Controls'}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-xs"
        >
          {/* Background Copyright-Free Music Selector */}
          <div className="space-y-1">
            <label htmlFor="tourMusicMoodSelect" className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{isUr ? 'کاپی رائٹ فری میوزک' : 'Copyright-Free Music'}</span>
            </label>
            <select
              id="tourMusicMoodSelect"
              value={musicMood}
              onChange={(e) => {
                const nextMood = e.target.value as TourMusicMood;
                setMusicMood(nextMood);
                const meta = TOUR_MUSIC_MOODS.find((m) => m.id === nextMood);
                announceControlStatus(
                  isUr
                    ? `بیک گراؤنڈ میوزک: ${meta?.labelUr || nextMood}`
                    : `Background music changed to ${meta?.labelEn || nextMood}`
                );
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {TOUR_MUSIC_MOODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {isUr ? m.labelUr : m.labelEn}
                </option>
              ))}
            </select>
          </div>

          {/* Music Volume Slider */}
          <div className="space-y-1">
            <label htmlFor="tourMusicVolSlider" className="text-slate-300 font-semibold flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                {musicVolume === 0 || musicMood === 'off' ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                )}
                <span>{isUr ? 'میوزک والیوم' : 'Music Volume'}</span>
              </span>
              <span className="font-mono tabular-nums text-amber-300">{Math.round(musicVolume * 100)}%</span>
            </label>
            <input
              id="tourMusicVolSlider"
              type="range"
              min={0}
              max={100}
              step={2}
              value={Math.round(musicVolume * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(musicVolume * 100)}
              aria-valuetext={`${Math.round(musicVolume * 100)} percent background music volume`}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
              onMouseUp={(e) =>
                announceControlStatus(
                  isUr
                    ? `میوزک والیوم ${Math.round(Number((e.target as HTMLInputElement).value))} فیصد`
                    : `Background music volume ${Math.round(Number((e.target as HTMLInputElement).value))} percent`
                )
              }
              onKeyUp={(e) =>
                announceControlStatus(
                  isUr
                    ? `میوزک والیوم ${Math.round(Number((e.target as HTMLInputElement).value))} فیصد`
                    : `Background music volume ${Math.round(Number((e.target as HTMLInputElement).value))} percent`
                )
              }
              className="w-full accent-amber-400 h-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            />
          </div>

          {/* Voiceover Speed & Volume */}
          <div className="space-y-1">
            <div className="text-slate-300 font-semibold flex items-center justify-between">
              <label htmlFor="tourVoiceVolSlider">{isUr ? 'آواز کی رفتار اور والیوم' : 'Voice Pace & Volume'}</label>
              <span className="font-mono tabular-nums text-emerald-300">
                {voiceRate.toFixed(1)}x · {Math.round(voiceVolume * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div
                role="radiogroup"
                aria-label={isUr ? 'وائس اوور کی رفتار' : 'Voiceover narration speed'}
                className="flex items-center gap-1"
              >
                {[0.9, 1.0, 1.1].map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={voiceRate === r}
                    aria-label={
                      r === 1.0
                        ? isUr
                          ? 'فطری رفتار ایک گنا'
                          : 'Natural narration speed 1.0x'
                        : isUr
                        ? `آواز کی رفتار ${r} گنا`
                        : `Narration speed ${r}x`
                    }
                    onClick={() => {
                      setVoiceRate(r);
                      announceControlStatus(
                        isUr ? `آواز کی رفتار ${r.toFixed(1)}x منتخب کی گئی` : `Voiceover speed set to ${r.toFixed(1)}x`
                      );
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      voiceRate === r
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {r === 1.0 ? (isUr ? 'فطری 1x' : 'Natural 1x') : `${r}x`}
                  </button>
                ))}
              </div>
              <input
                id="tourVoiceVolSlider"
                type="range"
                aria-label={isUr ? 'وائس اوور والیوم' : 'Voiceover narration volume'}
                min={20}
                max={100}
                step={5}
                value={Math.round(voiceVolume * 100)}
                aria-valuemin={20}
                aria-valuemax={100}
                aria-valuenow={Math.round(voiceVolume * 100)}
                aria-valuetext={`${Math.round(voiceVolume * 100)} percent voiceover narration volume`}
                onChange={(e) => setVoiceVolume(Number(e.target.value) / 100)}
                onMouseUp={(e) =>
                  announceControlStatus(
                    isUr
                      ? `وائس اوور والیوم ${Math.round(Number((e.target as HTMLInputElement).value))} فیصد`
                      : `Voiceover volume ${Math.round(Number((e.target as HTMLInputElement).value))} percent`
                  )
                }
                onKeyUp={(e) =>
                  announceControlStatus(
                    isUr
                      ? `وائس اوور والیوم ${Math.round(Number((e.target as HTMLInputElement).value))} فیصد`
                      : `Voiceover volume ${Math.round(Number((e.target as HTMLInputElement).value))} percent`
                  )
                }
                className="flex-1 accent-emerald-400 h-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              />
            </div>
          </div>
        </div>

        {/* Interactive Storyboard Strip */}
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <h4 id="tour-chapters-heading" className="font-semibold text-slate-200">
              {isUr
                ? `ٹور کے ${SBRAILLE_TOUR_SLIDES.length} عملی ابواب (کلک کر کے سنیں)`
                : `${SBRAILLE_TOUR_SLIDES.length} Practical Tour Chapters (Click any slide to jump)`}
            </h4>
            <span className="tabular-nums">
              {isUr
                ? `${recordedCount} از ${SBRAILLE_TOUR_SLIDES.length} ریکارڈ شدہ`
                : `${recordedCount} of ${SBRAILLE_TOUR_SLIDES.length} cached`}
            </span>
          </div>
          <div
            role="list"
            aria-labelledby="tour-chapters-heading"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1"
          >
            {SBRAILLE_TOUR_SLIDES.map((s, idx) => {
              const isCurrent = idx === activeIndex;
              const isCached = Boolean(recordedMap[`${language}:${s.id}`]);
              return (
                <div key={s.id} role="listitem">
                  <button
                    type="button"
                    onClick={() => handleSelectSlide(idx, true)}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={
                      isUr
                        ? `باب ${s.index} از ${SBRAILLE_TOUR_SLIDES.length}: ${s.titleUr}، آواز ${s.voiceRoleUr}، دورانیہ ${formatMMSS(s.durationSec)}${isCached ? '، اسٹوڈیو ریکارڈ شدہ' : ''}`
                        : `Chapter ${s.index} of ${SBRAILLE_TOUR_SLIDES.length}: ${s.titleEn}, Voice ${s.voiceRoleEn}, duration ${formatMMSS(s.durationSec)}${isCached ? ', Studio Recorded' : ''}`
                    }
                    dir={isUr ? 'rtl' : 'ltr'}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-center gap-2.5 min-h-[52px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isCurrent
                        ? 'bg-amber-400/15 border-amber-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isCurrent ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {s.index}
                    </span>
                    <div className={`min-w-0 flex-1 ${isUr ? 'text-right' : 'text-left'}`}>
                      <div className="text-xs font-bold truncate">
                        {isUr ? s.titleUr : s.titleEn}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate tabular-nums">
                        {isUr ? s.voiceRoleUr : s.voiceRoleEn} · {formatMMSS(s.durationSec)}
                        {isCached ? (isUr ? ' · محفوظ' : ' · Recorded') : ''}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
