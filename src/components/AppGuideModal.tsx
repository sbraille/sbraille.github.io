import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  BookOpen,
  Smartphone,
  Keyboard,
  Sliders,
  FileCode,
  HelpCircle,
  Layers,
  CheckCircle2,
  Mail,
  Sparkles,
  Tv,
  Bluetooth,
  Usb,
  ArrowLeft,
  Compass,
  Star,
  HeartHandshake,
  Search,
  Grid,
  Monitor,
  Globe,
  Laptop,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Volume2,
  Bell,
  Film,
  Award,
  Download
} from 'lucide-react';
import { LiblouisTableId } from '../types/braille';
import { getAllAvailableTables } from '../utils/liblouisTables';
import { getBrailleChart } from '../utils/brailleCharts';
import { screenReader } from '../utils/screenReaderAssistant';
import { SBrailleTourPlayer } from './SBrailleTourPlayer';
import { NativeDownloadsPanel } from './NativeDownloadsPanel';
import { TourLanguage } from '../data/sbrailleTourData';

interface AppGuideModalProps {
  isOpen: boolean;
  asWindow?: boolean;
  initialChapter?: string;
  initialChartTableId?: LiblouisTableId;
  onClose: () => void;
}

export const AppGuideModal: React.FC<AppGuideModalProps> = ({
  isOpen,
  asWindow = false,
  initialChapter = 'introduction',
  initialChartTableId = 'ur-pk-g2',
  onClose
}) => {
  const [activeChapter, setActiveChapter] = useState<string>(initialChapter);
  const [selectedChartTableId, setSelectedChartTableId] = useState<LiblouisTableId>(initialChartTableId);
  const [chartSearchQuery, setChartSearchQuery] = useState<string>('');
  const [shortcutSearchQuery, setShortcutSearchQuery] = useState<string>('');
  const [tourLanguage, setTourLanguage] = useState<TourLanguage>('ur');
  const [businessVideoLang, setBusinessVideoLang] = useState<'en' | 'ur'>('en');
  const dialogRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && initialChapter) {
      setActiveChapter(initialChapter);
    }
    if (isOpen && initialChartTableId) {
      setSelectedChartTableId(initialChartTableId);
    }
    if (isOpen) {
      setTimeout(() => dialogRef.current?.focus(), 40);
    }
  }, [isOpen, initialChapter, initialChartTableId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        screenReader.announce('Closed user guide', 'polite');
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const availableTables = useMemo(() => getAllAvailableTables(), [isOpen, activeChapter]);

  const chapters = [
    { id: 'introduction', title: '1. SBraille Tour & Welcome', icon: Film },
    { id: 'features', title: '2. Features Overview', icon: Star },
    { id: 'market-comparison', title: '3. SBraille vs. Duxbury & Pricing', icon: Award },
    { id: 'low-vision', title: '4. Low-Vision & Top Menu', icon: Contrast },
    { id: 'ways-to-use', title: '5. Ways to Use SBraille', icon: Compass },
    { id: 'getting-started', title: '6. Quick Start Steps', icon: CheckCircle2 },
    { id: 'talkback-android', title: '7. Android & TalkBack', icon: Smartphone },
    { id: 'ios-mac-voiceover', title: '8. iPhone, iPad & Mac (VoiceOver)', icon: Laptop },
    { id: 'windows-guide', title: '9. Windows (NVDA, JAWS, Narrator)', icon: Monitor },
    { id: 'web-and-offline', title: '10. Downloads, Updates & Daily Check', icon: Globe },
    { id: 'perkins-keyboard', title: '11. Perkins & All 64 Cells', icon: Keyboard },
    { id: 'braille-displays', title: '12. Refreshable Braille Displays', icon: Tv },
    { id: 'typing-sounds', title: '13. Typing Sounds & 5-Cell Bell', icon: Volume2 },
    { id: 'page-layout-margins', title: '14. Page Setup, Margins & Header/Footer', icon: Sliders },
    { id: 'urdu-pakistan', title: '15. Languages & Urdu Braille', icon: Layers },
    { id: 'custom-tables-unknown-chars', title: '16. Custom Tables & Unknown Chars', icon: SlidersHorizontal },
    { id: 'braille-charts', title: `17. Braille Charts (${availableTables.length} Tables)`, icon: Grid },
    { id: 'brf-standards', title: '18. Files, Direct Embosser & .BRF', icon: FileCode },
    { id: 'shortcuts-reference', title: '19. Shortcuts & Commands', icon: HelpCircle },
    { id: 'support', title: '20. Support & Contact', icon: HeartHandshake },
  ];

  const currentChapterIndex = Math.max(0, chapters.findIndex(c => c.id === activeChapter));
  const previousChapter = currentChapterIndex > 0 ? chapters[currentChapterIndex - 1] : null;
  const nextChapter = currentChapterIndex < chapters.length - 1 ? chapters[currentChapterIndex + 1] : null;

  const goToChapter = (chapterId: string, chapterTitle: string) => {
    setActiveChapter(chapterId);
    screenReader.announce(`${chapterTitle} opened`, 'polite');
    requestAnimationFrame(() => {
      if (contentScrollRef.current) {
        contentScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        contentScrollRef.current.focus();
      }
    });
  };

  const activeChart = useMemo(() => getBrailleChart(selectedChartTableId), [selectedChartTableId, isOpen]);
  const filteredChartSections = useMemo(() => {
    const q = chartSearchQuery.trim().toLowerCase();
    if (!q) return activeChart.sections;
    return activeChart.sections
      .map(sec => ({
        ...sec,
        entries: sec.entries.filter(
          e =>
            e.print.toLowerCase().includes(q) ||
            e.note.toLowerCase().includes(q) ||
            e.dots.toLowerCase().includes(q) ||
            e.ascii.toLowerCase().includes(q)
        )
      }))
      .filter(sec => sec.entries.length > 0 || sec.title.toLowerCase().includes(q));
  }, [activeChart, chartSearchQuery]);

  const shortcutGroups = useMemo(
    () => [
      {
        id: 'windows-desktop',
        title: 'Windows Desktop & Power Navigation',
        accentClass: 'text-sky-300',
        items: [
          { command: 'Focus or Leave Menu Bar (File, Edit, View, Braille, Insert, Tools, Help)', keys: 'Alt  (tap)  or  F10', scope: 'Desktop & Wide Screens' },
          { command: 'Open File, Edit, View, Braille, Insert, Tools, or Help Menu Directly', keys: 'Alt + F / E / V / B / I / T / H', scope: 'Desktop & Wide Screens' },
          { command: 'Open Unified Editor & Document Options Panel', keys: 'F8', scope: 'Typing Workspace' },
          { command: 'Open Quick Command Palette (Search & Run Any Command)', keys: 'Ctrl + K  or  Ctrl + Shift + P', scope: 'Everywhere' },
          { command: 'Open Keyboard Shortcuts Reference', keys: 'F1  or  Ctrl + /  or  Alt + /', scope: 'Everywhere' },
          { command: 'New Blank Document (Word / Duxbury standard)', keys: 'Ctrl + N  or  Alt + N', scope: 'Everywhere' },
          { command: 'Open File / Open Cloud Document Library', keys: 'Ctrl + O  /  Ctrl + Shift + O', scope: 'Everywhere' },
          { command: 'Go to Start Menu / Home Screen', keys: 'Ctrl + Shift + H', scope: 'Everywhere' },
          { command: 'Save & Export / Save As (.BRF, DOCX, PDF)', keys: 'Ctrl + S / Ctrl + Shift + S / F12', scope: 'Active Document' },
          { command: 'Print / Direct Braille Emboss Center', keys: 'Ctrl + P  or  Alt + X', scope: 'Active Document' },
          { command: 'Rename Active Document', keys: 'F2', scope: 'Typing Workspace' },
          { command: 'Close Current Document (Keep Draft)', keys: 'Ctrl + W  or  Ctrl + F4', scope: 'Active Document' },
          { command: 'Exit SBraille (Checks Pending Actions & Says Allah Hafiz)', keys: 'Alt + F4  or  Alt + Shift + Q', scope: 'Desktop App / Everywhere' },
          { command: 'Switch Language / Braille Table (372 Tables)', keys: 'F7', scope: 'Everywhere' },
          { command: 'Open Reading Mode (Auto-Scroll)', keys: 'F9  or  Alt + 8', scope: 'Active Document' },
          { command: 'Cycle Workspace Regions: Menu Bar → Display → Typing Area → Status Bar', keys: 'F6  /  Shift + F6', scope: 'Everywhere' },
          { command: 'Translate Print to Braille / Refresh Braille View', keys: 'Ctrl + T  /  F5', scope: 'Typing Workspace' },
          { command: 'Back-Translate Braille to Print', keys: 'Ctrl + Shift + T', scope: 'Typing Workspace' },
          { command: 'Toggle Auto-Translate While Typing', keys: 'Ctrl + Shift + A', scope: 'Translate Mode' },
          { command: 'Convert ASCII Text to Braille Dots', keys: 'Ctrl + Shift + G', scope: 'Direct Braille Mode' },
          { command: 'Switch Direct Braille / Translate Mode', keys: 'Ctrl + Shift + D', scope: 'Typing Workspace' },
          { command: 'Previous / Next Braille Page', keys: 'Ctrl + PageUp / Ctrl + PageDown', scope: 'Typing Workspace' },
          { command: 'Cut / Copy Selection / Paste', keys: 'Ctrl + X / Ctrl + C / Ctrl + V', scope: 'Typing Workspace' },
          { command: 'Copy Full Braille Output', keys: 'Ctrl + Shift + C', scope: 'Typing Workspace' },
          { command: 'Clear Document Text (Confirmation Prompt)', keys: 'Ctrl + Shift + Del', scope: 'Typing Workspace' },
          { command: 'Undo / Redo Last Edit', keys: 'Ctrl + Z  /  Ctrl + Y (or Ctrl + Shift + Z)', scope: 'Typing Workspace' },
          { command: 'Find / Find Next / Previous / Replace / Go To', keys: 'Ctrl + F / F3 / Shift + F3 / Ctrl + H / Ctrl + G', scope: 'Typing Workspace' },
          { command: 'Toggle Full Page Preview', keys: 'Ctrl + Shift + V', scope: 'Typing Workspace' },
          { command: 'Toggle Word Wrap in Editor', keys: 'Ctrl + Shift + W', scope: 'Typing Workspace' },
          { command: 'Toggle Expanded / Compact Editor Height', keys: 'Ctrl + Shift + E', scope: 'Typing Workspace' },
          { command: 'Increase / Decrease / Reset Editor Text Size', keys: 'Ctrl + ]  /  Ctrl + [  /  Ctrl + \\', scope: 'Typing Workspace' },
          { command: 'Drop Quick Bookmark / Open Bookmarks Panel', keys: 'Ctrl + Shift + B  /  Alt + Shift + B', scope: 'Typing Workspace' },
          { command: 'Announce Full Document Status (Title, Table, Page, Words, Saved)', keys: 'Alt + Shift + S', scope: 'Everywhere' },
          { command: 'Speak Current Line / Cursor Cell Braille Dots', keys: 'Alt + Shift + L  /  Alt + Shift + D', scope: 'Typing Workspace' },
          { command: 'Toggle Full Screen (Desktop & Browser)', keys: 'F11', scope: 'Everywhere' },
          { command: 'Zoom In / Out / Reset (Low Vision)', keys: 'Ctrl + = / Ctrl + - / Ctrl + 0', scope: 'Desktop App' },
        ],
      },
      {
        id: 'global',
        title: 'Global Navigation & Windows',
        accentClass: 'text-amber-400',
        items: [
          { command: 'Open or Close Main Menu', keys: 'Alt + M', scope: 'Everywhere' },
          { command: 'Go to Home / Start Menu', keys: 'Ctrl + Shift + H', scope: 'Everywhere' },
          { command: 'New Blank Braille Document', keys: 'Ctrl + N  or  Alt + N', scope: 'Everywhere' },
          { command: 'Open Document or Braille File (.brf, .docx, .pdf, .txt, etc.)', keys: 'Ctrl + O  or  Alt + O', scope: 'Everywhere' },
          { command: 'Open Save & Export Window / Save As', keys: 'Ctrl + S / Ctrl + Shift + S / F12 / Alt + S', scope: 'Active Document' },
          { command: 'Open Direct Braille Embossing Center (USB, Serial, OS Queue & LAN)', keys: 'Ctrl + P  or  Alt + X', scope: 'Everywhere' },
          { command: 'Open 330+ Languages & 372 Braille Tables Window (A–Z Directory)', keys: 'F7', scope: 'Everywhere' },
          { command: 'Open Customise, Import & Export Braille Tables', keys: 'Alt + C', scope: 'Everywhere' },
          { command: 'Open Startup Setup Wizard (Table, Display, Embosser, Numbers & Audio)', keys: 'Alt + U', scope: 'Everywhere' },
          { command: 'Open Settings (Paper, Braille Display, Visual, Voice & Updates)', keys: 'Alt + P', scope: 'Everywhere' },
          { command: 'Open Braille Display Settings Directly', keys: 'Alt + D', scope: 'Everywhere' },
          { command: 'Open Embosser Paper Size & Layout Settings Directly', keys: 'Alt + L', scope: 'Everywhere' },
          { command: 'Open Running Header & Footer Settings Directly', keys: 'Alt + Shift + F', scope: 'Everywhere' },
          { command: 'Open Page Numbers Settings Directly', keys: 'Alt + Y', scope: 'Everywhere' },
          { command: 'Open Typing Sounds & Margin Bell Settings Directly', keys: 'Alt + Shift + N', scope: 'Everywhere' },
          { command: 'Check for Updates & Downloads in Settings', keys: 'Alt + Shift + U', scope: 'Everywhere' },
          { command: 'Insert Manual Page Break (Force New Braille Page)', keys: 'Ctrl + Enter', scope: 'Typing Workspace' },
          { command: 'Open Tactile Image Converter (JPG / PNG to Braille)', keys: 'Alt + Shift + I', scope: 'Typing Workspace' },
          { command: 'Open User Guide (Introduction)', keys: 'Alt + G', scope: 'Everywhere' },
          { command: 'Open Braille Reference Charts for Active Table', keys: 'Alt + J', scope: 'Everywhere' },
          { command: 'Open Shortcuts & Commands Chapter Directly', keys: 'F1  or  Alt + /', scope: 'Everywhere' },
          { command: 'Open Focused Reading Mode with Auto-Scroll', keys: 'F9  or  Alt + 8', scope: 'Active Document' },
          { command: 'Cycle Low-Vision High-Contrast Color Theme', keys: 'Alt + Z', scope: 'Everywhere' },
          { command: 'Toggle Perkins Typing Sounds On / Off', keys: 'Alt + Q', scope: 'Everywhere' },
          { command: 'Cycle In-App Speech Mode (Off / ARIA Cues / App Voice On)', keys: 'Alt + Shift + V', scope: 'Everywhere' },
          { command: 'Play or Stop Welcome Voice Greeting', keys: 'Alt + W', scope: 'Everywhere' },
          { command: 'Exit SBraille (Checks Pending Actions, Plays Rotating Allah Hafiz Voice & Music, Then Closes)', keys: 'Alt + F4  or  Alt + Shift + Q', scope: 'Everywhere' },
          { command: 'Close Open Menu, Dialog, Reading Mode, or User Guide', keys: 'Esc', scope: 'Active Overlay / Window' }
        ]
      },
      {
        id: 'braille-display',
        title: 'Braille Display, Line & Preview View Commands',
        accentClass: 'text-sky-400',
        items: [
          { command: 'Previous Braille Line (also button above the Braille line)', keys: 'P', scope: 'Outside typing input' },
          { command: 'Next Braille Line (also button below the Braille line)', keys: 'N', scope: 'Outside typing input' },
          { command: 'Toggle Braille Display Auto-Scroll On / Off', keys: 'Alt + A', scope: 'Workspace' },
          { command: 'Jump to Top of Document (First Line)', keys: 'Alt + Home', scope: 'Workspace' },
          { command: 'Jump to End of Document (Last Line)', keys: 'Alt + End', scope: 'Workspace' },
          { command: 'Previous Embossed Braille Page', keys: 'Ctrl + PageUp  or  Alt + Left Arrow', scope: 'Workspace' },
          { command: 'Next Embossed Braille Page', keys: 'Ctrl + PageDown  or  Alt + Right Arrow', scope: 'Workspace' },
          { command: 'Full Preview: Braille Page Layout (Default — Braille Dots on Paper)', keys: 'Alt + 1', scope: 'Workspace' },
          { command: 'Full Preview: Print Display', keys: 'Alt + 2', scope: 'Workspace' },
          { command: 'Full Preview: Braille Dots View', keys: 'Alt + 3', scope: 'Workspace' },
          { command: 'Full Preview: ASCII .BRF View', keys: 'Alt + 4', scope: 'Workspace' },
          { command: 'Full Preview: Dual Print & Braille View', keys: 'Alt + 5', scope: 'Workspace' },
          { command: 'Full Preview: 6-Dot Cell Inspector', keys: 'Alt + 6', scope: 'Workspace' },
          { command: 'Full Preview: Unformatted Continuous Stream', keys: 'Alt + 7', scope: 'Workspace' }
        ]
      },
      {
        id: 'workspace-editing',
        title: 'Workspace Editing & Input Modes',
        accentClass: 'text-emerald-400',
        items: [
          { command: 'Open Unified Editor & Document Options Panel', keys: 'F8', scope: 'Workspace' },
          { command: 'Switch Direct Braille Mode vs. Table Translate Mode', keys: 'Ctrl + Shift + D', scope: 'Workspace' },
          { command: 'Open or Close On-Screen Perkins & All 64 Cells Keypad', keys: 'Alt + K', scope: 'Workspace' },
          { command: 'Toggle Physical Keyboard Perkins FDS-JKL Chording On / Off', keys: 'Alt + Shift + E', scope: 'Workspace' },
          { command: 'Open Find & Replace Bar (Focus Find Input)', keys: 'Ctrl / Cmd + F', scope: 'Workspace' },
          { command: 'Open Find & Replace Bar (Focus Replace Input)', keys: 'Ctrl / Cmd + H', scope: 'Workspace' },
          { command: 'Cut / Copy Selection / Copy Full Braille Output / Paste', keys: 'Ctrl + X / C / Shift + C / V', scope: 'Typing Area' },
          { command: 'Clear Document Text (With Confirmation)', keys: 'Ctrl + Shift + Del', scope: 'Workspace' }
        ]
      },
      {
        id: 'perkins-hardware',
        title: 'Physical Keyboard Perkins Chording (when Alt + Shift + E is On)',
        accentClass: 'text-amber-300',
        items: [
          { command: 'Left Hand Braille Dots 1, 2, 3', keys: 'F = Dot 1 · D = Dot 2 · S = Dot 3', scope: 'Hardware Perkins On' },
          { command: 'Right Hand Braille Dots 4, 5, 6', keys: 'J = Dot 4 · K = Dot 5 · L = Dot 6', scope: 'Hardware Perkins On' },
          { command: '8-Dot Braille Extension Dots 7 & 8 (when 8-Dot enabled in Settings)', keys: 'A = Dot 7 · ; = Dot 8', scope: '8-Dot Mode On' },
          { command: 'Commit Chording Cell (hold dots together, then release)', keys: 'Release Keys', scope: 'Hardware Perkins On' },
          { command: 'Commit Active Chord or Insert Blank Braille Space', keys: 'Space', scope: 'Hardware Perkins On' },
          { command: 'Delete Previous Braille Cell', keys: 'Backspace', scope: 'Hardware Perkins On' },
          { command: 'Insert New Line (plays Perkins Carriage Return sound if enabled)', keys: 'Enter', scope: 'Hardware Perkins On' },
          { command: 'Move Cursor Normally Without Typing Dots', keys: 'Arrow Keys · Home · End · Tab', scope: 'Hardware Perkins On' }
        ]
      },
      {
        id: 'reading-mode',
        title: 'Reading Mode Auto-Scroll & Pace Commands (F9 or Alt + 8)',
        accentClass: 'text-sky-300',
        items: [
          { command: 'Start or Pause Auto-Scroll Reading', keys: 'Space', scope: 'Reading Mode' },
          { command: 'Move Up to Previous Line', keys: 'Up Arrow  or  P', scope: 'Reading Mode' },
          { command: 'Move Down to Next Line', keys: 'Down Arrow  or  N', scope: 'Reading Mode' },
          { command: 'Turn to Previous Braille Page', keys: 'Left Arrow  or  Page Up', scope: 'Reading Mode' },
          { command: 'Turn to Next Braille Page', keys: 'Right Arrow  or  Page Down', scope: 'Reading Mode' },
          { command: 'Speed Up Auto-Scroll (-0.5s per line)', keys: '+  or  =', scope: 'Reading Mode' },
          { command: 'Fine-Tune Faster Pace (-0.1s per line)', keys: 'Shift + +', scope: 'Reading Mode' },
          { command: 'Slow Down Auto-Scroll (+0.5s per line)', keys: '-  or  _', scope: 'Reading Mode' },
          { command: 'Fine-Tune Slower Pace (+0.1s per line)', keys: 'Shift + -', scope: 'Reading Mode' },
          { command: 'Reset Auto-Scroll Speed to Default (3.0s / line)', keys: '0', scope: 'Reading Mode' },
          { command: 'Pause Auto-Scroll and Return to Workspace', keys: 'Esc', scope: 'Reading Mode' }
        ]
      },
      {
        id: 'screen-reader-gestures',
        title: 'Touch & Screen Reader Gestures (TalkBack, VoiceOver, NVDA/JAWS)',
        accentClass: 'text-emerald-300',
        items: [
          { command: 'Android TalkBack: Next / Previous Control', keys: 'Swipe Right / Swipe Left', scope: 'Android Touch' },
          { command: 'Android TalkBack: Activate Button or Start Typing', keys: 'Double Tap', scope: 'Android Touch' },
          { command: 'Android TalkBack: Scroll Braille Pages or Lists', keys: 'Two-Finger Swipe', scope: 'Android Touch' },
          { command: 'iPhone / iPad VoiceOver: Switch to Braille Screen Input (BSI)', keys: 'Two-Finger Rotor (or Dual-Thumb Double Tap iOS 18+)', scope: 'iOS / iPadOS' },
          { command: 'Mac VoiceOver: Step Through Controls or Open Web Rotor', keys: 'VO + Left/Right  ·  VO + U', scope: 'macOS' },
          { command: 'Windows NVDA / JAWS: Jump Directly to Typing Area (Focus Mode)', keys: 'E  (Next Edit Field)', scope: 'Windows Browse Mode' }
        ]
      }
    ],
    []
  );

  const filteredShortcutGroups = useMemo(() => {
    const q = shortcutSearchQuery.trim().toLowerCase();
    if (!q) return shortcutGroups;
    return shortcutGroups
      .map(group => ({
        ...group,
        items: group.items.filter(
          item =>
            item.command.toLowerCase().includes(q) ||
            item.keys.toLowerCase().includes(q) ||
            item.scope.toLowerCase().includes(q) ||
            group.title.toLowerCase().includes(q)
        )
      }))
      .filter(group => group.items.length > 0);
  }, [shortcutGroups, shortcutSearchQuery]);

  if (!isOpen) return null;

  const whatsappHref =
    'https://wa.me/923005155202?text=' +
    encodeURIComponent('Hello Shahid Sohail Zafar, I am writing to you from SBraille v1.0.');
  const emailHref = 'mailto:rjssz@live.com?subject=SBraille%20v1.0%20Support%20%26%20Feedback';

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={
        asWindow
          ? 'flex-1 flex flex-col overflow-hidden p-2 sm:p-4 items-center focus:outline-none'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto focus:outline-none'
      }
      role={asWindow ? 'region' : 'dialog'}
      aria-modal={asWindow ? undefined : true}
      aria-labelledby="app-guide-title"
    >
      <div
        className={`w-full max-w-6xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col ${
          asWindow ? 'flex-1 min-h-0' : 'my-auto max-h-[92vh]'
        } text-slate-100`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-800 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-3">
            {asWindow && (
              <button
                type="button"
                onClick={() => {
                  screenReader.announce('Closed user guide', 'polite');
                  onClose();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5 min-h-[44px]"
                aria-label="Back to previous window"
              >
                <ArrowLeft className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <h1 id="app-guide-title" className="text-base sm:text-lg font-bold text-white">
                SBraille v1.0 User Guide
              </h1>
              <p className="text-xs text-slate-400">
                Every Dot. Every Device. Everywhere. — Your Universal Braille Transcriber by Shahid Sohail Zafar
              </p>
            </div>
          </div>
          {!asWindow && (
            <button
              type="button"
              onClick={() => {
                screenReader.announce('Closed user guide', 'polite');
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close user guide"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Body Split */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Chapter Navigation Sidebar */}
          <nav
            className="w-full md:w-64 max-h-40 md:max-h-none bg-slate-950/80 border-b md:border-b-0 md:border-r border-slate-800 p-2 sm:p-3 overflow-y-auto shrink-0 space-y-1"
            aria-label="User Guide Chapters"
          >
            {chapters.map((c) => {
              const Icon = c.icon;
              const isSelected = activeChapter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => goToChapter(c.id, c.title)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-2.5 min-h-[44px] ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                  aria-pressed={isSelected}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-slate-950' : 'text-amber-400'}`} aria-hidden="true" />
                  <span className="truncate">{c.title}</span>
                </button>
              );
            })}
          </nav>

          {/* Chapter Content Viewport */}
          <div
            ref={contentScrollRef}
            className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5 text-sm leading-relaxed focus:outline-none"
            tabIndex={-1}
          >
            {/* CHAPTER 1: SBRAILLE PRACTICAL TOUR & WELCOME */}
            {activeChapter === 'introduction' && (
              <section className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <Film className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>SBraille Practical Tour &amp; Welcome</span>
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-amber-300" dir="rtl" lang="ur">
                    ایس بریل عملی تعارفی ٹور — اردو (ڈیفالٹ) اور انگریزی
                  </p>
                </div>

                {/* Bilingual Interactive Multimedia Tour (Urdu Default + English, Multi-Voice, Slides, Pictures, Motion Demos & Music) */}
                <SBrailleTourPlayer
                  initialLanguage="ur"
                  onLanguageChange={setTourLanguage}
                  onOpenShortcutsChapter={() =>
                    goToChapter('shortcuts-reference', '19. Shortcuts & Commands')
                  }
                />

                {/* 5-Minute Bilingual Business & Industry Showcase HD MP4 Videos (English & Urdu) */}
                <div
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/25 border border-amber-500/35 space-y-4"
                  aria-labelledby="business-showcase-video-heading"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="space-y-1">
                      <h3
                        id="business-showcase-video-heading"
                        className="text-base sm:text-lg font-bold text-white flex items-center gap-2"
                      >
                        <Film className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>
                          {businessVideoLang === 'en'
                            ? 'SBraille 1.0 — 5-Minute English Business Showcase (HD MP4)'
                            : 'SBraille 1.0 — 5-Minute Urdu Business Showcase (HD MP4)'}
                        </span>
                      </h3>
                      {businessVideoLang === 'en' ? (
                        <p className="text-xs sm:text-sm text-slate-300">
                          Complete 5-minute English commercial demonstration featuring real SBraille 1.0 snapshots, Duxbury comparison, licensing value, and banking, education &amp; publishing use cases.
                        </p>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-300" dir="rtl" lang="ur">
                          ایس بریل ۱.۰ کی ۵ منٹ کی مکمل اردو کاروباری و تعارفی ویڈیو — اصل پلیٹ فارم اسکرین شاٹس، ڈکسبری سے موازنہ، بینکنگ، تعلیم اور اشاعت کے استعمال کے ساتھ
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <div
                        className="inline-flex rounded-xl bg-slate-950/90 border border-slate-700 p-1"
                        role="group"
                        aria-label="Business showcase video language"
                      >
                        <button
                          type="button"
                          onClick={() => setBusinessVideoLang('en')}
                          aria-pressed={businessVideoLang === 'en'}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[36px] ${
                            businessVideoLang === 'en'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          English
                        </button>
                        <button
                          type="button"
                          onClick={() => setBusinessVideoLang('ur')}
                          aria-pressed={businessVideoLang === 'ur'}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[36px] ${
                            businessVideoLang === 'ur'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          اردو (Urdu)
                        </button>
                      </div>

                      <a
                        href={
                          businessVideoLang === 'en'
                            ? '/api/download-business-video-en'
                            : '/api/download-business-video'
                        }
                        download={
                          businessVideoLang === 'en'
                            ? 'SBraille_v1_English_Business_Showcase_5Min.mp4'
                            : 'SBraille_v1_Urdu_Business_Showcase_5Min.mp4'
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition min-h-[44px] shadow-sm"
                      >
                        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{businessVideoLang === 'en' ? 'Download English MP4' : 'Download Urdu MP4'}</span>
                      </a>
                    </div>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-black">
                    <video
                      key={businessVideoLang}
                      controls
                      preload="metadata"
                      playsInline
                      className="w-full aspect-video bg-black"
                      src={
                        businessVideoLang === 'en'
                          ? '/business-showcase/SBraille_v1_English_Business_Showcase_5Min.mp4'
                          : '/business-showcase/SBraille_v1_Urdu_Business_Showcase_5Min.mp4'
                      }
                      aria-label={
                        businessVideoLang === 'en'
                          ? 'SBraille 1.0 five-minute English business showcase presentation video'
                          : 'SBraille 1.0 five-minute Urdu business showcase presentation video'
                      }
                    >
                      Your browser does not support HTML5 video playback. Use the Download MP4 button above.
                    </video>
                  </div>
                </div>

                {/* Unified Native Downloads & All-Platform Offline Install Hub */}
                <NativeDownloadsPanel
                  isOnline={typeof navigator !== 'undefined' ? navigator.onLine : true}
                  language={tourLanguage}
                  compact
                />

                <div className="pt-2 border-t border-slate-800 space-y-4">
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-amber-400" aria-hidden="true" />
                    <span>Welcome to SBraille v1.0</span>
                  </h3>

                <p className="text-slate-300 leading-relaxed">
                  <strong>SBraille</strong> is a personal, accessible Braille transcriber thoughtfully crafted by <strong>Shahid Sohail Zafar</strong> for blind authors, students, proofreaders, and Braille educators. Whether you are composing a short note on your phone, preparing an Urdu or English textbook, or checking an embosser file before printing, SBraille keeps every Braille cell clear, dependable, and completely under your control.
                </p>

                <p className="text-slate-300 leading-relaxed">
                  Most writing tools treat Braille as an afterthought. SBraille turns that idea around: the live Braille display always sits cleanly at the top of your workspace—just like a real hardware Brailler or notetaker—while a calm, screen-reader friendly typing area rests right underneath it. You can open it on an Android phone with TalkBack, an iPhone, iPad, or Mac with VoiceOver, a Windows PC with NVDA, JAWS, or Narrator, or in any modern web browser—even offline.
                </p>

                <blockquote className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-slate-800/60 to-slate-900 border border-amber-400/40 text-slate-100 italic">
                  &ldquo;SBraille V1.0 Made with love and care by Shahid Sohail Zafar.&rdquo;
                </blockquote>

                <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300">
                  <h3 className="font-bold text-amber-300 text-sm">Built Around Four Promises</h3>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li><strong>Zero Surprise Edits:</strong> What you type stays exactly as you wrote it—every dot combination and space remains untouched unless you explicitly ask for translation.</li>
                    <li><strong>No Double Speaking with Screen Readers:</strong> In-App Speech is <strong>Off by default</strong> so Android TalkBack, Apple VoiceOver, NVDA, and JAWS speak cleanly once without overlapping voices, while the natural recorded <strong>Welcome Announcement</strong> plays automatically on launch by default (turn On/Off anytime in <em>Settings &rarr; Voice &amp; Sound</em>).</li>
                    <li><strong>Safe Exit with Rotating &ldquo;Allah Hafiz&rdquo; Farewell:</strong> Every page includes a high-contrast <strong>Exit</strong> button in the footer (or press <kbd className="text-amber-300">Alt + Shift + Q</kbd>). If you are editing a document, have unsaved Settings/Wizard changes, or are embossing/importing a file, SBraille asks for your chosen action first, then plays a rotating natural recorded <strong>&ldquo;Allah Hafiz&rdquo;</strong> farewell with gentle closing music (changing voice, message, and music each time) and holds closing the app until the announcement finishes playing.</li>
                    <li><strong>Braille Page Layout by Default (One Clear Display):</strong> Opens directly in <strong>Braille Page Layout</strong> (<kbd className="text-amber-300">Alt + 1</kbd>), showing crisp Braille dots page by page just like reading on Braille paper—with no second hardware Braille bar stacked underneath. Left margins are hidden on screen for easier reading and automatically included when saving, exporting, or embossing. A <strong>Previous Page</strong> button sits above the display and a <strong>Next Page</strong> button sits below it. Switch to Print Display (<kbd className="text-amber-300">Alt + 2</kbd>) or toggle Single-Line Bar mode (<kbd className="text-amber-300">Ctrl + Shift + V</kbd>) anytime.</li>
                    <li><strong>Smart Default Page Layout (11.5&Prime; &times; 12&Prime;):</strong> Uses <strong>28 total lines per page</strong>. Both <strong>header and page numbers are Off by default</strong>, so all <strong>28 lines</strong> hold content automatically. If you turn on a header or page numbers anytime (via <kbd className="text-amber-300">Alt + Shift + F</kbd>, <kbd className="text-amber-300">Alt + Y</kbd>, or Settings), 1 top line is reserved for them (leaving <strong>27 content lines</strong>). Lines hold <strong>34 content characters</strong> plus a <strong>6-cell left margin added outside</strong> (40 embossed columns total). On screen, the left margin is hidden for easy reading—while saving, exporting, and embossing always include it. The same header, content, and margin rules apply to every other paper size.</li>
                    <li><strong>Works Everywhere, Online or Offline:</strong> Fonts, <strong>330+ world languages and 372 Braille tables</strong> (including complete Pakistan Urdu Grade 2 with all verified Dot-5 contractions), <strong>260 hardware embosser profiles</strong> (defaulting to <strong>Index FanFold-D V5</strong>), tactile pin graphics, Perkins typing sound packs, drafts, Word/PDF/BRF tools, and welcome/farewell audio work across Android, iPhone, iPad, Mac, Windows, and Web.</li>
                  </ul>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => goToChapter('market-comparison', '3. SBraille vs. Duxbury & Pricing')}
                      className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-300 font-semibold text-xs min-h-[44px]"
                    >
                      Compare SBraille vs. Duxbury &amp; Market Software
                    </button>
                    <button
                      type="button"
                      onClick={() => goToChapter('shortcuts-reference', '19. Shortcuts & Commands')}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-semibold text-xs min-h-[44px]"
                    >
                      Jump to Shortcuts &amp; Commands Chapter (Alt + /)
                    </button>
                    <button
                      type="button"
                      onClick={() => goToChapter('typing-sounds', '13. Typing Sounds & 5-Cell Bell')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 font-semibold text-xs min-h-[44px]"
                    >
                      Explore Typing Sound Packs &amp; 5-Cell Bell
                    </button>
                  </div>
                </div>
                </div>
              </section>
            )}

            {/* CHAPTER 2: FEATURES OVERVIEW */}
            {activeChapter === 'features' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>What Makes SBraille Special</span>
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Every feature in SBraille was shaped around real everyday workflows—so blind and low-vision users spend their time writing and reading instead of fighting cluttered menus.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">Braille Page Layout Default &amp; Page Navigation</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Every document opens in crisp <strong>Braille Page Layout</strong> (<kbd className="text-amber-400">Alt + 1</kbd>), displaying raised Braille dots page by page just like Braille paper—with one clean display on screen at a time (no confusing second bar underneath) and left margins hidden on screen while preserved when saving, exporting, or embossing. A clear <strong>Previous Page</strong> button sits right above the page and a <strong>Next Page</strong> button sits right below it. Switch to Print Display (<kbd className="text-amber-400">Alt + 2</kbd>), Braille Dots stream (<kbd className="text-amber-400">Alt + 3</kbd>), or Single-Line Bar (<kbd className="text-amber-400">Ctrl + Shift + V</kbd>) anytime.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-sm">Unified Top Low-Vision Menu</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Defaults to ultra-crisp <strong>Black Dots on White</strong> (21:1 contrast). All low-vision options—4 color themes, <strong>Text Size (100% / 115% / 130%)</strong>, <strong>Braille Display Size (Large / XL)</strong>, and <strong>Extra-Bold Borders</strong>—are unified inside one <strong>Low Vision</strong> menu at the top of every page.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">In-App Speech Off for Screen Readers</h3>
                    <p className="text-slate-300 leading-relaxed">
                      In-App Speech defaults to <strong>Off</strong> so TalkBack, VoiceOver, NVDA, and JAWS never speak double. You can switch to <strong>ARIA Cues</strong> or <strong>Built-in App Voice</strong> anytime (<kbd className="text-amber-400">Alt + Shift + V</kbd>).
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">Unified Document Options Menu</h3>
                    <p className="text-slate-300 leading-relaxed">
                      All secondary workspace tools—File actions, Braille Display Width vs Embossing Page Layout, Full Page Preview formats, Perkins Keyboard, Editing, Speech, and Low-Vision controls—are neatly grouped inside one <strong>Document Options</strong> drawer above the Braille Display.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-sm">180+ World Languages, 372 Braille Tables &amp; All Document Formats</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Includes <strong>330+ world languages across 372 searchable Braille tables</strong> (UEB, EBAE, authentic Urdu Pakistan Grade 1 &amp; Grade 2 with complete Dot-5 contractions and Islamic signs, Arabic, Nemeth Math, STEM, Music &amp; regional languages), Custom Table Editor (<kbd className="text-amber-400">Alt + C</kbd>), and imports/exports <code>.brf</code>, <code>.brl</code>, <code>.pef</code>, <code>.docx</code>, <code>.doc</code>, <code>.pdf</code>, <code>.rtf</code>, <code>.odt</code>, <code>.epub</code>, <code>.html</code>, <code>.txt</code>, and Proofreading PDF.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">Direct Braille Embossing — 260 Models &amp; Index FanFold-D V5 Default</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Press <kbd className="text-amber-400">Alt + X</kbd> to emboss straight from SBraille over <strong>WebUSB, WebSerial (COM), OS Print Queue, or LAN</strong>. Defaults to <strong>Index FanFold-D V5</strong> with V5 escape sequences—<strong>Double-Sided (Interpoint)</strong> by default for <strong>SBraille Pro</strong> users (on supported embossers) and <strong>Single-Sided (Simplex)</strong> by default for <strong>Free Personal Edition</strong> users—and supports <strong>260 embosser models across 33 global brands</strong>.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">First Sign-In Startup Wizard, Recommended Settings &amp; 1-Day Pro Trial Offer</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Upon your first sign-in after confirming your email, SBraille presents the <strong>Startup Setup Wizard</strong> (<kbd className="text-amber-400">Alt + U</kbd>) with a one-click <strong>Use Recommended Settings</strong> button. When you finish customising SBraille, the <strong>Thank You for Customising SBraille</strong> screen offers a complimentary one-time <strong>1-Day Full Pro Trial</strong> by messaging Shahid Sohail Zafar on WhatsApp (<code>+92 300 5155202</code>).
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">Perkins Typing Sound Packs &amp; 5-Cell Bell</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Includes authentic offline <strong>Perkins Brailler</strong> sounds by default—complete with emboss strike, carriage return, and brass <strong>margin bell when 5 cells remain</strong>—plus Typewriter, Mechanical, Braille Notetaker, Soft Tap, Off, and volume controls in <strong>Settings &rarr; Voice &amp; Sound</strong>.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5 sm:col-span-2">
                    <h3 className="font-bold text-rose-300 text-sm">Footer Exit Button &amp; Rotating &ldquo;Allah Hafiz&rdquo; Farewell</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Available in the footer of every page (and via <kbd className="text-amber-300">Alt + Shift + Q</kbd>), the <strong>Exit</strong> button protects your active work before closing. If a document is open, Settings have unsaved edits, a file is importing, or a Braille embosser job is running, SBraille prompts you for the related action first (such as Save &amp; Export, Save Draft &amp; Exit, Discard, or Stay). Once confirmed, SBraille plays one of <strong>5 rotating natural recorded &ldquo;Allah Hafiz&rdquo; announcements</strong> accompanied by <strong>5 matching gentle closing musical themes</strong>, and holds closing the app until the announcement finishes playing.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 3: MARKET COMPARISON VS. DUXBURY & PRICING PROMISE */}
            {activeChapter === 'market-comparison' && (
              <section className="space-y-5">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Why SBraille? Comparison vs. Duxbury (DBT) &amp; Market Software</span>
                </h2>

                <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-emerald-500/40 space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-emerald-300">
                    Free Personal Edition vs. SBraille Pro — Honest &amp; Transparent Licensing
                  </h3>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
                    <li>
                      <strong>Free Forever Personal Edition:</strong> Includes 330+ languages &amp; 372 Braille tables (with complete Pakistan Urdu Grade 1 &amp; Grade 2), Refreshable Braille Display Mode (up to 32 cells), <strong>Page 1 Preview in Embossing Display Mode</strong>, unlimited pages when typed manually with <strong>6-Key Perkins Entry</strong>, and unlimited daily single-page downloads or embossing (any 1 page of your choice per attempt for imported files, up to 28 lines &times; 40 cells) with clean output and zero forced footer lines.
                    </li>
                    <li>
                      <strong>SBraille Pro Features:</strong> Full multi-page Embossing Display Mode (browse every page), instant Clipboard Copy for Formatted &amp; Unformatted BRF / Unicode Braille / Print Text on the Export screen, full multi-page book export &amp; embossing in one click, Sighted Proofreading PDF, PEF XML press output, Custom Braille Table Editor, and wide 40–80 cell Braille Displays.
                    </li>
                    <li>
                      <strong>Simple 4-Step Activation &amp; 1-Day Free Pro Trial:</strong> Message Shahid Sohail Zafar on WhatsApp (<code className="font-mono text-amber-300">+92 300 5155202</code>) with your SBraille username and chosen plan (or ask for a complimentary 1-Day Pro Trial). Our SBraille Team will share payment account details; once you make payment and send your receipt, your Pro Plan will be approved and activated.
                    </li>
                  </ul>
                </div>

                {/* Official Annual Pro Plans & Book Conversion Pricing */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-amber-300">
                        Annual Pro Plans (Pakistan — Heavy &amp; Regular Usage)
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Available at <strong className="text-slate-200">sbraille.ai.studio</strong> · Every extra seat &amp; every annual renewal is <strong className="text-emerald-300">50% off</strong>.
                      </p>
                    </div>
                    <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-950/60 text-xs">
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <div>
                          <div className="font-semibold text-white">Personal Pro Plan</div>
                          <div className="text-slate-400">Educators, transcribers &amp; creators · Extra seat PKR 25,000</div>
                        </div>
                        <div className="font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">PKR 50,000 / yr</div>
                      </div>
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <div>
                          <div className="font-semibold text-white">NGO Plan (Organizations for the Blind)</div>
                          <div className="text-slate-400">Non-profits, special schools &amp; foundations · Extra seat PKR 50,000</div>
                        </div>
                        <div className="font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">PKR 100,000 / yr</div>
                      </div>
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <div>
                          <div className="font-semibold text-white">Commercial Market Plan</div>
                          <div className="text-slate-400">Publishers, presses &amp; corporate teams · Extra seat PKR 75,000</div>
                        </div>
                        <div className="font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">PKR 150,000 / yr</div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong>International Customers:</strong> Please WhatsApp Shahid at <code className="font-mono text-emerald-300">+92 300 5155202</code> for a personalized international quote.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-emerald-300">
                        Book Conversion Charges (Pay-As-You-Go — Few Books Only)
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Ideal if you only need to convert a few Nursery to Matric books, key notes, or similar materials without buying an annual plan.
                      </p>
                    </div>
                    <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-950/60 text-xs">
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <span className="text-slate-200">PDF to Screen-Reader Word Document</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">Rs. 10 / PDF page</span>
                      </div>
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <span className="text-slate-200">Braille-Ready (.brf) File</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">Rs. 20 / page</span>
                      </div>
                      <div className="p-3 flex items-baseline justify-between gap-2">
                        <span className="text-slate-200">Duxbury (.dbt) File Ready to Emboss</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">Rs. 20 / Braille page</span>
                      </div>
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300 leading-relaxed">
                      <li><strong>Advance payment</strong> is required before work begins.</li>
                      <li><strong>Proofreading:</strong> You review and approve the Word document before Braille production starts.</li>
                      <li><strong>Turnaround:</strong> Files ready for embossing in under 3 days (physical embossing not included). For college/university/custom material, send your PDF to <code className="font-mono text-emerald-300">+92 300 5155202</code>.</li>
                    </ul>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-950/60">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-700 text-slate-200">
                        <th scope="col" className="p-3 font-bold">Capability</th>
                        <th scope="col" className="p-3 font-extrabold text-amber-300">SBraille v1.0</th>
                        <th scope="col" className="p-3 font-bold text-slate-300">Duxbury (DBT)</th>
                        <th scope="col" className="p-3 font-bold text-slate-300">Other Market Tools (BrailleBlaster, SMB, Biblos)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Personal Use Cost</th>
                        <td className="p-3 font-bold text-emerald-300">Free forever (Unlimited pages for 6-Key manual entry + 1 page of choice/attempt for imported files)</td>
                        <td className="p-3">Expensive (~$695+ single-user license + paid upgrades)</td>
                        <td className="p-3">Free or freemium, but desktop-bound &amp; narrower scope</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Professional / Institutional Cost</th>
                        <td className="p-3 font-bold text-emerald-300">Far less costly + 1-Day Free Pro Trial via WhatsApp</td>
                        <td className="p-3">High multi-seat / network licensing fees</td>
                        <td className="p-3">Varies; often requires extra paid utilities</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Platforms &amp; Offline Support</th>
                        <td className="p-3 font-semibold text-white">Android, iPhone, iPad, Mac, Windows &amp; Web (100% offline PWA)</td>
                        <td className="p-3">Windows &amp; macOS desktop only (no mobile/tablet)</td>
                        <td className="p-3">Windows/Java desktop only (no iOS/Android)</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Braille Tables &amp; Urdu Grade 2</th>
                        <td className="p-3 font-semibold text-white">330+ languages &amp; 372 built-in tables, complete Urdu PK Grade 1 &amp; 2 (all Dot-5 contractions), live Custom Editor (.ctb) &amp; Charts</td>
                        <td className="p-3">Broad proprietary tables; limited Urdu PK Grade 2 customization</td>
                        <td className="p-3">Smaller table subset; minimal Urdu PK Grade 2 polish</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Direct Braille Embossing</th>
                        <td className="p-3 font-semibold text-white">Built-in Direct Emboss (260 models / 33 brands, Default Index FanFold-D V5, USB/Serial/OS/LAN)</td>
                        <td className="p-3">Strong desktop embosser drivers (Windows/Mac only)</td>
                        <td className="p-3">Basic driver or external spooler often needed</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Running Header/Footer &amp; Proofreading PDF</th>
                        <td className="p-3 font-semibold text-white">Built-in Running Header/Footer (Alt + Shift + F) &amp; Vector Braille-to-Print Proofreading PDF</td>
                        <td className="p-3">Running headers supported; no built-in interline PDF proofreader</td>
                        <td className="p-3">Partial formatting; rarely includes overlaid Proofreading PDF</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Braille Display Mode, Perkins Sounds &amp; Low Vision</th>
                        <td className="p-3 font-semibold text-white">BrailleNote Touch Plus 32 strip, 6 Perkins sound packs + 5-cell bell, 21:1 Low-Vision menu, zero double-speech</td>
                        <td className="p-3">Traditional desktop editor; no built-in Perkins sound transcriber or mobile Touch UI</td>
                        <td className="p-3">Standard text window; limited low-vision theming</td>
                      </tr>
                      <tr>
                        <th scope="row" className="p-3 font-semibold text-white">Guided Onboarding &amp; Safe Exit</th>
                        <td className="p-3 font-semibold text-white">Startup Wizard (Alt + U), Bilingual 12-Chapter Audio Tour, Footer Exit with Allah Hafiz &amp; unsaved checks</td>
                        <td className="p-3">Steep manual learning curve</td>
                        <td className="p-3">Manual setup &amp; technical menus</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Note: Product names such as Duxbury Braille Translator (DBT), BrailleBlaster, Sao Mai Braille, and Biblos belong to their respective owners and are referenced strictly for fair educational and feature comparison.
                </p>
              </section>
            )}

            {/* CHAPTER 3: LOW-VISION & HIGH-CONTRAST MODE */}
            {activeChapter === 'low-vision' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Contrast className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>Low-Vision &amp; High-Contrast Options</span>
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  SBraille v1.0 is engineered from the ground up for comfortable reading by low-vision and partially sighted users on every screen—with every low-vision option unified inside the <strong>Low Vision</strong> menu at the top header.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm">1. Four Clinical Low-Vision Color Combinations</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Black on White (Default — Best for Low Vision):</strong> Pure pitch-black Braille dots and crisp black text on clean white surfaces (maximum 21:1 WCAG AAA contrast) for effortless daytime and close-up reading.</li>
                      <li><strong>Yellow on Black (Zero Glare):</strong> Vivid electric yellow text and dots on pure <code>#000000</code> black—ideal for photophobia, cataracts, and light-sensitive eyes.</li>
                      <li><strong>Yellow on Deep Navy (RNIB Comfort):</strong> Soft high-contrast gold on deep midnight navy—designed to reduce visual fatigue during long reading sessions.</li>
                      <li><strong>Gold on Dark Slate:</strong> Warm amber accents and bright white text on dark charcoal slate.</li>
                    </ul>
                    <p className="leading-relaxed pt-1">
                      Open the unified <strong>Low Vision</strong> button in the top header anytime to switch color themes, text size, Braille display magnification, and extra-bold borders from one place on every screen.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">2. System-Wide Text Magnification, Bold Dots &amp; Outlines</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Text Size (100% / 115% / 130%):</strong> Inside the top <strong>Low Vision</strong> menu (or <em>Settings &rarr; Visual Look</em>), pick <em>100%</em>, <em>115%</em>, or <em>130%</em> to enlarge all buttons, headings, menus, and controls across the entire app.</li>
                      <li><strong>Extra-Bold Borders &amp; Focus Rings (On by Default):</strong> Strengthens button edges, text box borders, and keyboard focus outlines so active controls stand out unmistakably.</li>
                      <li><strong>Bold, High-Visibility Braille Dots (Large &amp; XL):</strong> Braille cells render bold, crisp dots by default with cursor routing buttons off, <strong>Previous Line (P)</strong> above the Braille line, and <strong>Next Line (N)</strong> below it. Toggle <strong>Large / XL</strong> in the top <strong>Low Vision</strong> menu or directly on the Braille Display bar.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">3. Clean Screen Reader Compatibility (Zero Double Speech)</h3>
                    <p className="leading-relaxed">
                      Many low-vision users combine screen magnification with TalkBack, VoiceOver, NVDA, or JAWS. SBraille keeps <strong>In-App Speech Off by default</strong> so your own screen reader speaks once cleanly without competing app announcements. If you are not running a screen reader and want SBraille to speak aloud, tap <strong>App Speech: Off</strong> in the top header (or press <kbd className="text-amber-400">Alt + Shift + V</kbd>) to switch to <strong>App Voice: On</strong>.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 3: WAYS TO USE SBRAILLE */}
            {activeChapter === 'ways-to-use' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <span>Practical Ways to Use SBraille</span>
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Depending on your task and device, here are five natural ways people work with SBraille every day:
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1">
                    <h3 className="font-bold text-amber-300 text-sm">1. Braille-First Writing on a Phone</h3>
                    <p className="leading-relaxed">
                      Open a <strong>New Blank Document</strong>, tap <strong>Activate Typing Area</strong>, and write directly with your TalkBack Braille Keyboard or normal touch keyboard. Because Direct Braille saves characters verbatim without auto-translating, contractions and dot prefixes stay right where you put them.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1">
                    <h3 className="font-bold text-sky-300 text-sm">2. Converting Print or Urdu Text into Braille</h3>
                    <p className="leading-relaxed">
                      Open <strong>Braille Tables</strong> from the Menu to search and choose a table—such as Urdu Pakistan Grade 2 or Unified English Braille—then switch the Workspace input toggle to <strong>Table Translate</strong>. As you write or paste print sentences, the live Braille display above updates line by line.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1">
                    <h3 className="font-bold text-emerald-300 text-sm">3. Typing Like a Six-Key Perkins Brailler</h3>
                    <p className="leading-relaxed">
                      On a touchscreen, open <strong>Editor Options (<kbd className="text-amber-400">F8</kbd>) &rarr; Perkins &amp; 64 Cells</strong> (<kbd className="text-amber-400">Alt + K</kbd>) to tap dots individually (ideal with TalkBack) or press chords simultaneously. If you plug in a USB or Bluetooth keyboard, turn on <strong>Hardware Keys</strong> inside <em>Editor Options</em> (<kbd className="text-amber-400">Alt + Shift + E</kbd>) and chord with <code>F D S</code> and <code>J K L</code>—complete with authentic Perkins Brailler sound effects and the brass 5-cell margin bell.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1">
                    <h3 className="font-bold text-amber-300 text-sm">4. Comfortable Book Reading &amp; Proofreading</h3>
                    <p className="leading-relaxed">
                      Open any <code>.brf</code>, <code>.brl</code>, <code>.bra</code>, <code>.pef</code>, <code>.docx</code>, <code>.doc</code>, <code>.pdf</code>, <code>.rtf</code>, <code>.odt</code>, <code>.epub</code>, <code>.html</code>, or <code>.txt</code> file from your device and switch to <strong>Reading Mode</strong> (<kbd className="text-amber-400">F9</kbd> or <kbd className="text-amber-400">Alt + 8</kbd>). Adjust Auto-Scroll speed from slow careful study to brisk fluent reading with the speed slider, presets, or <kbd className="text-amber-400">+</kbd>/<kbd className="text-amber-400">-</kbd> keys.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1">
                    <h3 className="font-bold text-sky-300 text-sm">5. Formatting Books for Embossers</h3>
                    <p className="leading-relaxed">
                      Pick your Braille paper dimensions, margins, page numbering, and running header inside <strong>Settings</strong>, then open <strong>Save &amp; Export</strong> (<kbd className="text-amber-400">Alt + S</kbd>) to download either a Ready-to-Emboss file or a continuous file for electronic displays.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 6: QUICK START */}
            {activeChapter === 'getting-started' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>Quick Start: Welcome Screen, Account Sign-In &amp; First Document</span>
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Here is how to go from opening SBraille on the Welcome Screen to writing, reading, and exporting your first Braille document:
                </p>

                <div className="space-y-3 pt-1">
                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      Step 1: Welcome Screen — Username &amp; Password Sign In, Sign Up, Email Confirmation &amp; Built-In User Guide
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      When you open SBraille while signed out, the <strong>Welcome Screen</strong> gives you direct access to the <strong>20-Chapter User Guide</strong>, 5-minute Urdu &amp; English Guided Audio Tours and Business Showcase videos, and account sign-in / sign-up:
                    </p>
                    <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1 leading-relaxed">
                      <li>
                        <strong>Sign In Automatically Next Time:</strong> Enter your registered username or email and password. Keep <em>&ldquo;Sign in automatically next time you open SBraille&rdquo;</em> checked so your Braille transcriber opens right where you left off and checks for updates automatically in the background.
                      </li>
                      <li>
                        <strong>Sign Up for Free Personal Account:</strong> Complete the sign-up form with your Full Name, Username (with instant availability checker), E-Mail ID, WhatsApp Number, Password, Retype Password, Message for Shahid, and Mathematical Challenge Captcha, then confirm your email with the 6-digit verification code to activate your Free Forever Personal Edition account.
                      </li>
                      <li>
                        <strong>Automatic Startup Setup Wizard &amp; 1-Day Pro Trial Offer:</strong> Upon your first sign-in after confirming your email, SBraille automatically opens the <strong>Startup Setup Wizard</strong> so you can tailor your Braille table, display, embosser paper size, and audio—or click <strong>Use Recommended Settings</strong> in one tap. You can also message Shahid Sohail Zafar on WhatsApp (<code>+92 300 5155202</code>) anytime to try a complimentary 1-Day Pro Trial.
                      </li>
                    </ul>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      Step 2: Your Free Personal Edition — Everyday Typing, Page 1 Preview &amp; Pro Upgrades
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Once signed in, your Free Personal Edition includes <strong>Refreshable Braille Display Mode</strong> (up to 32 cells), <strong>Page 1 Preview in Embossing Display Mode</strong>, and clean document downloads/embossing with <strong>no forced footer line</strong>:
                    </p>
                    <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1 leading-relaxed">
                      <li>
                        <strong>6-Key Manual Typing = Unlimited Pages:</strong> Whenever you write manually using 6-Key Perkins Entry (F-D-S J-K-L keyboard chording or on-screen Perkins keypad), you can save and emboss <strong>unlimited pages together</strong> on your Free Personal Edition.
                      </li>
                      <li>
                        <strong>Imported Files = Any 1 Page at a Time:</strong> When saving or embossing an imported external document on a Free Personal account, you can download or emboss <strong>any 1 page of your choice per attempt</strong> (unlimited daily use, up to 28 lines &times; 40 characters per line). Multi-page Embossing Display browsing and clipboard copy on the Export screen are included in SBraille Pro.
                      </li>
                      <li>
                        <strong>Upgrade to a Pro Plan Anytime:</strong> Open <strong>Plans &amp; Upgrade to Pro</strong> from your account menu, then WhatsApp your username and chosen plan to <code>+92 300 5155202</code>. Our SBraille Team will share payment account details; once you complete payment and send your receipt, your Pro Plan will be approved and activated.
                      </li>
                    </ul>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      Step 3: Choose Where to Begin &amp; Compose Above/Below the Braille Display
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Pick <strong>New Blank Braille Document</strong> to start fresh, <strong>Open Last Saved Draft</strong> to continue previous work, or <strong>Open Document or Braille File</strong> to import <code>.brf</code>, <code>.brl</code>, <code>.pef</code>, Word <code>.docx/.doc</code>, <code>.pdf</code>, <code>.rtf</code>, <code>.odt</code>, <code>.epub</code>, <code>.html</code>, or <code>.txt</code> with a live loading and translation progress bar. Inside the Workspace, your 32-cell <strong>BrailleNote Touch Plus 32</strong> display sits directly above your typing box.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      Step 4: Name &amp; Export or Emboss Your Document Cleanly
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Your draft saves automatically in the background while Perkins Brailler audio and the 5-cell margin bell guide your line length. When ready to share or emboss across <strong>260 hardware embosser models</strong>, tap <strong>Save &amp; Export</strong> (<kbd className="text-amber-400">Alt + S</kbd>) or <strong>Direct Emboss</strong> (<kbd className="text-amber-400">Alt + X</kbd>) to produce clean, production-grade Braille files with no forced footer watermark.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 7: ANDROID TALKBACK & TOUCH KEYBOARDS */}
            {activeChapter === 'talkback-android' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <span>TalkBack Braille Keyboard &amp; Phone Touch Keyboards</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  SBraille is designed to feel calm and predictable with Google TalkBack (Android 8 through Android 17) as well as standard phone keyboards such as Gboard and Samsung Keyboard.
                </p>

                <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2.5 text-xs text-slate-300">
                  <h3 className="font-bold text-white text-sm">Tips for Smooth Touch &amp; TalkBack Typing</h3>
                  <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                    <li><strong>In-App Speech Off by Default (Zero Double Speaking):</strong> SBraille starts with <em>App Speech: Off</em> so TalkBack announces every button and text field cleanly once without overlapping voices. You can switch to <em>ARIA Cues</em> or <em>App Voice: On</em> anytime in the top Header or with <kbd className="text-amber-400">Alt + Shift + V</kbd>.</li>
                    <li><strong>Jump Straight into Writing:</strong> Swipe to <em>Type Here</em> and double-tap to raise your keyboard cleanly inside the typing box right below the Braille Display.</li>
                    <li><strong>Typing with TalkBack Braille Keyboard:</strong> Switch your keyboard to TalkBack Braille Keyboard and write 6-dot or 8-dot patterns directly into the box. Every dot cell and space stays intact as you compose.</li>
                    <li><strong>Typing Prefix Symbols on Normal Touch Keyboards:</strong> Standalone dot symbols like Dot 5 (<code>&quot;</code>), Dots 1-4-6 (<code>%</code>), or Dot 4 (<code>@</code>) are preserved cleanly after pressing Space. If you would like visual dots inside the input box itself, open <em>Document Options &rarr; Convert Text to Dots</em>.</li>
                    <li><strong>Seeing Dots Clearly on Screens:</strong> Braille Dots show in pure Black on White by default. Tap <em>Pins</em> on the Braille Display bar to view raised vector pins with empty dot sockets, or tap <em>XL</em> for extra-large cells.</li>
                  </ul>
                </div>
              </section>
            )}

            {/* CHAPTER 8: IPHONE, IPAD & MAC (VOICEOVER) */}
            {activeChapter === 'ios-mac-voiceover' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Laptop className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <span>Using SBraille on iPhone, iPad &amp; Mac (VoiceOver)</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  SBraille works naturally with Apple VoiceOver on iPhone, iPad, and macOS—whether you type with Braille Screen Input, an on-screen keyboard, a Mac keyboard, or a paired Bluetooth Braille display.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm">iPhone &amp; iPad with VoiceOver &amp; Braille Screen Input (BSI)</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Keep Audio Clean (No Double Speech):</strong> Leave SBraille in its default <em>App Speech: Off</em> mode so VoiceOver speaks every control once cleanly without overlapping voices.</li>
                      <li><strong>Using Braille Screen Input:</strong> Swipe to <em>Type Here</em> and double-tap. Rotate two fingers on the Rotor to select <em>Braille Screen Input</em> (or double-tap with both thumbs on iOS 18+), then write in Screen Away or Tabletop mode. Direct Braille preserves every dot cell without altering your contractions.</li>
                      <li><strong>Quick Copy &amp; Paste:</strong> Tap the <strong>Paste</strong> button right above the typing box to insert copied text or Braille at your cursor, or use VoiceOver&rsquo;s Rotor <em>Edit</em> actions.</li>
                      <li><strong>Install on Your Home Screen:</strong> Open SBraille in Safari, tap the <em>Share</em> button, and choose <em>Add to Home Screen</em>. SBraille then opens full-screen like a native iOS app and stays usable offline.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">Mac (macOS) with VoiceOver</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Navigating Windows:</strong> Press <kbd className="text-amber-400">VO + Left/Right Arrow</kbd> to step cleanly through the Header, Braille Display strip, and Typing Console, or use <kbd className="text-amber-400">VO + U</kbd> (Web Rotor) to jump directly by Headings, Landmarks, or Form Controls.</li>
                      <li><strong>Typing &amp; Shortcuts:</strong> Use <kbd className="text-amber-400">Command + S</kbd> to open Save &amp; Export, <kbd className="text-amber-400">Command + O</kbd> to open a file, and <kbd className="text-amber-400">Command + F</kbd> to search inside your document.</li>
                      <li><strong>Perkins Chording on Mac Keyboard:</strong> Turn on <em>FDS-JKL Hardware Keys</em> inside <em>Editor Options</em> (<kbd className="text-amber-400">F8</kbd> or <kbd className="text-amber-400">Option + Shift + E</kbd>) whenever you want to chord Braille dots using <code>F-D-S J-K-L</code>. Turn it off for normal Mac typing.</li>
                      <li><strong>Pairing a Braille Display on Apple Devices:</strong> Pair your BrailleNote Touch Plus, Focus, Brailliant, Mantis, or Orbit Reader in <em>Settings &gt; Accessibility &gt; VoiceOver &gt; Braille</em> (iOS/iPadOS) or <em>VoiceOver Utility &gt; Braille</em> (macOS), then match your cell count inside SBraille&rsquo;s <em>Settings &gt; Braille Displays</em>.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 9: USING SBRAILLE ON WINDOWS (NVDA, JAWS & NARRATOR) */}
            {activeChapter === 'windows-guide' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <span>Using SBraille on Windows (NVDA, JAWS &amp; Narrator)</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  SBraille for Windows 10 and Windows 11 is a full, keyboard-first Braille workspace built from the ground up for <strong>NVDA, JAWS, Windows Narrator</strong>, refreshable Braille displays, and direct embossing. You can install the standalone desktop app (recommended), run the portable edition, or use SBraille in Edge, Chrome, or Firefox.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm">Standalone Windows Installer &amp; Startup Experience</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Setup Wizard &amp; Portable Editions:</strong> Download <code>SBraille-nsis-1.0.0-Windows.exe</code> for the full guided, keyboard-friendly Setup Wizard (with custom SBraille Start Menu/Taskbar icon, Desktop shortcut, and choice of install folder), or <code>SBraille-portable-1.0.0-Windows.exe</code> to run directly without installing.</li>
                      <li><strong>Open Braille Files Directly from File Explorer:</strong> Once installed, double-clicking or pressing <kbd className="text-amber-400">Enter</kbd> on any <code>.brf</code>, <code>.brl</code>, <code>.btf</code>, or <code>.txt</code> file opens it straight inside your SBraille workspace.</li>
                      <li><strong>Accessible Startup Screen &amp; Window Memory:</strong> On launch, a brief high-contrast startup screen announces readiness while SBraille prepares your offline Braille tables and fonts. SBraille remembers your window size and position, shows the active document title and unsaved changes in the title bar, and gently warns before closing if you have unsaved edits.</li>
                      <li><strong>All 372 Tables &amp; Multilingual Fonts Ready:</strong> Full Unicode Braille cells plus built-in fonts for Urdu (Nastaliq), Arabic (Naskh), Indic scripts, Hebrew, Thai, Armenian, Georgian, Tibetan, Khmer, Myanmar, Lao, and European languages are bundled and ready to read cleanly.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-emerald-300 text-sm">Clean Desktop Layout, Unified Editor Options &amp; Screen-Reader Navigation</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Clean Desktop Software Layout:</strong> SBraille opens with a sleek, focused application window—title bar, compact desktop menu bar, single workspace toolbar, <strong>Braille Page Layout</strong> (showing Braille dots page by page like Braille paper, with one clear display on screen at a time), typing area, and one quiet status bar at the bottom. Website contact links (WhatsApp, Email, and <code>sbraille.github.io</code>) live neatly inside the <strong>Help</strong> menu so your top bar stays completely uncluttered.</li>
                      <li><strong>Unified Editor &amp; Document Options (<kbd className="text-amber-400">F8</kbd>):</strong> Instead of scattered buttons above the typing area, every editing, formatting, view, text-size, word-wrap, header/footer, bookmark, tactile image, and translation tool is now gathered in ONE predictable place—press <kbd className="text-amber-400">F8</kbd> anytime to open <em>Editor Options</em>, or use the matching desktop menus above.</li>
                      <li><strong>Direct Desktop Menu Bar (<kbd className="text-amber-400">Alt + F / E / V / B / I / T / H</kbd>, solo <kbd className="text-amber-400">Alt</kbd>, or <kbd className="text-amber-400">F10</kbd>):</strong> Just like Microsoft Word and Duxbury, press <kbd className="text-amber-400">Alt + F</kbd>, <kbd className="text-amber-400">Alt + E</kbd>, <kbd className="text-amber-400">Alt + V</kbd>, <kbd className="text-amber-400">Alt + B</kbd>, <kbd className="text-amber-400">Alt + I</kbd>, <kbd className="text-amber-400">Alt + T</kbd>, or <kbd className="text-amber-400">Alt + H</kbd> directly from anywhere to open File, Edit, View, Braille, Insert, Tools, or Help immediately—or tap <kbd className="text-amber-400">Alt</kbd> alone / press <kbd className="text-amber-400">F10</kbd>.</li>
                      <li><strong>4-Region Focus Cycle (<kbd className="text-amber-400">F6</kbd> / <kbd className="text-amber-400">Shift + F6</kbd>):</strong> Jump straight between the <strong>Menu Bar</strong>, <strong>Braille Page Display</strong>, <strong>Typing Area</strong>, and the concise <strong>Editor Status Bar</strong> without tabbing through dozens of buttons. Both typing boxes link directly to the Status Bar so JAWS, NVDA, and Narrator keep announcements short and calm.</li>
                      <li><strong>JAWS Menu Tip:</strong> Every menu item is focusable (unavailable items announce as unavailable) with exact item counts and smooth scrolling. If your JAWS stays in Virtual PC Cursor mode while browsing menus, press <kbd className="text-amber-400">Insert + Z</kbd> to turn it off temporarily—or press <kbd className="text-amber-400">Ctrl + K</kbd> anytime to search and run any command from one simple list.</li>
                      <li><strong>Recent Files &amp; Drag-and-Drop:</strong> SBraille remembers your last opened Windows files inside the <strong>File</strong> menu and lets you drag and drop <code>.brf</code>, <code>.brl</code>, <code>.btf</code>, <code>.txt</code>, and other supported documents right onto the window.</li>
                      <li><strong>Expanded Help Menu:</strong> Open <em>Help</em> (<kbd className="text-amber-400">Alt + H</kbd>) to reach the User Guide (<kbd className="text-amber-400">Alt + G</kbd>), this Windows Guide, Keyboard Shortcuts (<kbd className="text-amber-400">F1</kbd>), Search All Commands (<kbd className="text-amber-400">Ctrl + K</kbd>), Guided Audio Tour, Welcome Audio (<kbd className="text-amber-400">Alt + W</kbd>), Account &amp; Subscription, What&rsquo;s New, Updates &amp; Downloads (<kbd className="text-amber-400">Alt + Shift + U</kbd>), WhatsApp support, Email support, the official website (<code>sbraille.github.io</code>), and About SBraille.</li>
                      <li><strong>Keep One Clear Voice:</strong> Leave SBraille on its default <em>App Speech: Off</em> mode so NVDA, JAWS, or Narrator speaks cleanly without duplicate announcements.</li>
                      <li><strong>Quiet 6-Key Perkins Chording on Windows (<kbd className="text-amber-400">Alt + Shift + E</kbd>):</strong> Press <kbd className="text-amber-400">Alt + Shift + E</kbd> to switch to Direct Braille with SBraille&rsquo;s <strong>Quiet 6-Key Pad</strong> so JAWS, NVDA, and Narrator stop announcing raw <code>F, D, S, J, K, L</code> letters and Quick Nav shortcuts while you chord. Use physical key positions even with Urdu, Arabic, or Indic keyboard layouts active. Press <kbd className="text-amber-400">Esc</kbd> anytime to return to the standard textbox, or <kbd className="text-amber-400">Alt + Shift + E</kbd> again to turn 6-key entry off. (Tip: in the standard textbox, press <kbd className="text-amber-400">Insert + 2</kbd> in JAWS to cycle typing echo to None.)</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">Standard Windows, Word &amp; Duxbury Shortcuts</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Desktop Menu Bar (Direct):</span>
                        <kbd className="font-mono text-amber-400 font-bold">Alt + F/E/V/B/I/T/H · F10</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Unified Editor Options:</span>
                        <kbd className="font-mono text-amber-400 font-bold">F8</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Command Palette (Search All):</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + K / Ctrl + Shift + P</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>New / Open / Cloud Library:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + N / O / Shift + O</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Save &amp; Export / Save As:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + S / Shift + S / F12</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Print / Direct Braille Emboss:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + P / Alt + X</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Cut / Copy Selection / Paste:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + X / C / V</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Copy All Braille / Clear Text:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Shift + C / Del</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Rename / Close / Exit App:</span>
                        <kbd className="font-mono text-amber-400 font-bold">F2 / Ctrl + W / Alt + F4</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Translate / Back-Translate:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + T / Ctrl + Shift + T</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Direct vs Translate / Auto-Tx:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Shift + D / A</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>ASCII to Dots / Refresh View:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Shift + G / F5</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Tables / Reading Mode:</span>
                        <kbd className="font-mono text-amber-400 font-bold">F7 / F9 (Alt + 8)</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Undo / Redo Edit:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Z / Ctrl + Y</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Find / Next / Replace / Go To:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + F / F3 / H / G</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Previous / Next Braille Page:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + PgUp / PgDn</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Page Preview / Wrap / Expand:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Shift + V / W / E</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Editor Text Size (- / Reset / +):</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + [ / \ / ]</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Start Menu / Bookmarks:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Ctrl + Shift + H / B</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Status / Line / Cell Dots:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Alt + Shift + S / L / D</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Hardware Keys / Speech / Sounds:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Alt + Shift + E / V / N</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Headers / Image / Updates:</span>
                        <kbd className="font-mono text-amber-400 font-bold">Alt + Shift + F / I / U</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Switch Areas / Shortcuts Help:</span>
                        <kbd className="font-mono text-amber-400 font-bold">F6 (Shift+F6) / F1</kbd>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex justify-between gap-2">
                        <span>Full Screen / App Zoom:</span>
                        <kbd className="font-mono text-amber-400 font-bold">F11 / Ctrl + = - 0</kbd>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">Accounts, Sign-In &amp; Subscriptions on Windows Desktop</h3>
                    <p className="leading-relaxed">
                      SBraille for Windows connects securely to your single SBraille account shared with <strong>sbraille.ai.studio</strong> and <strong>sbraille.github.io</strong>. You can create a new account (with username, WhatsApp number, and full profile details), verify your email, edit your profile, request Pro, or start a 1-Day Full Pro Trial right inside the desktop app.
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Persistent Sessions &amp; Drafts:</strong> SBraille keeps a consistent local address on your computer so your signed-in account, saved drafts, preferences, and 24-hour offline security pass stay safely stored across every restart.</li>
                      <li><strong>Recommended Sign-In Methods:</strong> Use <strong>Email &amp; Password</strong> or <strong>Google Sign-In</strong> (opens in a clean, accessible sign-in window) inside the Windows desktop app. Passwordless Email Link sign-in works best in a web browser at <code>sbraille.ai.studio</code> because clicking a link in your email client opens the browser.</li>
                      <li><strong>Offline Editing Continues Anytime:</strong> Once signed in, your Pro pass remains active offline for up to 24 hours, and all 372 Braille tables, formatting, audio, and core editing keep working offline seamlessly.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">Windows Narrator &amp; Braille Displays</h3>
                    <p className="leading-relaxed">
                      In Windows Settings under <em>Accessibility &gt; Narrator &gt; Braille</em> (or NVDA&rsquo;s <em>Preferences &gt; Settings &gt; Braille</em> / JAWS <em>Braille Basic Settings</em>), select your connected USB or Bluetooth display. Then match your cell count in SBraille&rsquo;s <em>Settings &gt; Braille Displays</em> (<kbd className="text-amber-400">Alt + D</kbd>) so panning aligns line for line.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 10: DOWNLOADS, ACCOUNTS, ONLINE CHECK & AUTOMATIC UPDATES */}
            {activeChapter === 'web-and-offline' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2 font-display">
                  <Globe className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>Downloads, Accounts, Daily Online Check &amp; Auto Updates</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  The <strong>SBraille web app</strong> and the <strong>official SBraille website</strong> share one unified design and account system. Native standalone installers are available for Windows, Android, and Linux, so SBraille no longer pops up confusing browser install prompts while you are already using the app.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">Unified Downloads Page &amp; Build Numbering (v1.0 Build 1+)</h3>
                    <p className="leading-relaxed">
                      Open the <strong>Downloads</strong> page from the top bar on the Welcome screen, inside your signed-in Account Hub, or anytime from the <a href="https://sbraille.github.io/downloads.html" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline font-semibold">official SBraille Download Center</a>. Starting now, every release includes a sequential build number (<strong>v1.0 Build 1</strong>, <strong>Build 2</strong>, etc.) alongside its date and time (PKT and UTC), shown clearly in the app footer and update notices:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Windows 10 &amp; 11 (64-bit):</strong> Setup Wizard (<code>SBraille-nsis-1.0.x-Windows.exe</code>) and Portable (<code>SBraille-portable-1.0.x-Windows.exe</code>) with NVDA, JAWS, and Narrator accessibility enabled.</li>
                      <li><strong>Android 8+ &amp; Smart Notetakers:</strong> Standalone APK (<code>SBraille-1.0.x-Android.apk</code>) for phones, tablets, BrailleNote Touch Plus, and Braille Sense 6. On first launch, SBraille automatically prompts you once to add a <strong>Home Screen shortcut</strong>.</li>
                      <li><strong>Linux (64-bit):</strong> Debian package (<code>SBraille-1.0.x-Linux.deb</code>) and portable <code>.AppImage</code> for Orca screen reader users.</li>
                      <li><strong>iPhone, iPad &amp; Mac:</strong> Use directly from Safari (<em>Share &rarr; Add to Home Screen</em> or <em>File &rarr; Add to Dock&hellip;</em>), or check the Release Archive for optional <code>.dmg</code> builds.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-emerald-300 text-sm">Clear Build-Number Update Notices</h3>
                    <p className="leading-relaxed">
                      Installed Windows, Android, and Linux apps compare your current build number (for example, <strong>v1.0 Build 1</strong>) against the latest published release and show an accessible <strong>Update Available</strong> banner with the new build number and a direct download link for your exact device.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-amber-300 text-sm">Strict 24-Hour Pro Check &amp; Automatic Sign-In</h3>
                    <p className="leading-relaxed">
                      Signing in on the web app or any installed desktop or mobile app connects directly to your live SBraille cloud account. With <strong>Automatic Sign-In</strong> enabled, your account refreshes silently whenever you are online.
                    </p>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Pro Edition (24-Hour Online Verification):</strong> Pro features remain active offline for up to <strong>24 hours</strong> using a signed security pass. After 24 hours with no internet check (zero grace period), Pro features automatically pause into Free Personal mode until you reconnect once. Moving the device clock backwards also pauses Pro until verified online.</li>
                      <li><strong>Personal Edition (Free Forever):</strong> Core editing, 6-Key Perkins entry with unlimited pages, 1-page imported file conversion, display previews up to 32 cells, and saved drafts stay available offline.</li>
                    </ul>
                    <p className="leading-relaxed pt-1">
                      <strong>One Unified Account Everywhere:</strong> Whether you register on <strong>sbraille.ai.studio</strong> or inside the standalone Windows desktop app, your login, verified email, profile details, trial status, and Pro subscription stay in sync automatically. On Windows desktop, use <strong>Email &amp; Password</strong> or <strong>Google Sign-In</strong> for the smoothest direct login.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-sm">Forgot Password &amp; Accessible Math Security Check</h3>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Forgot Password:</strong> Select <em>Forgot password?</em> on the Sign-In tab, complete the math check, and enter the <strong>6-digit reset code</strong> emailed to your verified address (valid for 20 minutes) to set a new password securely.</li>
                      <li><strong>Math Security Check (60-Minute Expiry):</strong> Sign-up and password reset math questions stay valid for a full 60 minutes, announce clearly when refreshed, and automatically fetch a fresh question if expired or answered incorrectly so screen-reader users never get stuck mid-form.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-sm">Pakistan Standard Time (PKT) Web Updates &amp; Offline Coverage</h3>
                    <p className="leading-relaxed">
                      Inside <strong>Settings &rarr; Wizard &amp; Install</strong> (<kbd className="text-amber-400">Alt + Shift + U</kbd>), clicking <strong>Check for Offline Updates</strong> verifies your local offline cache and shows PKT timestamps for both your last installed update and the latest web release.
                    </p>
                    <p className="leading-relaxed">
                      <strong>What Works Offline:</strong> Direct Braille typing, all {availableTables.length}+ built-in Braille tables, 260 embosser profiles, 73 refreshable Braille displays, Perkins &amp; All 64 Cells, Reading Mode with Auto-Scroll, tactile Braille fonts, natural recorded welcome/farewell audio, and opening/saving <code>.brf</code>, <code>.txt</code>, and <code>.ctb</code> files.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 6: PERKINS KEYPAD, ALL 64 CELLS & HARDWARE FDS-JKL */}
            {activeChapter === 'perkins-keyboard' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <span>On-Screen Perkins, All 64 Cells &amp; Hardware FDS-JKL</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  You always have two ways to enter exact Braille dot patterns—on screen or on a physical keyboard.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-700 space-y-2">
                    <h3 className="font-bold text-amber-300">On-Screen Perkins &amp; All 64 Cells</h3>
                    <p className="text-slate-300 leading-relaxed">
                      Open <strong>Document Options &rarr; Perkins &amp; 64 Cells</strong> above the Braille Display (or press <kbd className="text-amber-400">Alt + K</kbd>):
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      <li><strong>Tap One-by-One Mode:</strong> Built especially for TalkBack—select any dots you want, then tap <em>Insert Cell</em>.</li>
                      <li><strong>Hold Together Mode:</strong> Press multiple dot keys together on a touchscreen and lift to insert the cell immediately.</li>
                      <li><strong>All 64 Cells Picker:</strong> Open the searchable drawer to find and insert any of the 64 dot combinations—such as Dot 5 or Dots 1-4-6—in one tap.</li>
                    </ul>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-700 space-y-2">
                    <h3 className="font-bold text-emerald-400">Physical Keyboard (F-D-S J-K-L)</h3>
                    <p className="text-slate-300">
                      Turn on <strong>Hardware Keys</strong> inside <em>Editor Options</em> (<kbd className="text-amber-400">F8</kbd>) or press <kbd className="text-amber-400">Alt + Shift + E</kbd> to use a USB or Bluetooth keyboard like a Perkins Brailler:
                    </p>
                    <div className="grid grid-cols-2 gap-2 font-mono text-emerald-300 font-bold bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                      <div>F=1 · D=2 · S=3</div>
                      <div>J=4 · K=5 · L=6</div>
                    </div>
                    <p className="text-slate-400">
                      Hold your dot keys together and release to enter the cell with Perkins typing audio and the 5-cell margin bell. Leave Hardware Keys Off whenever you want standard QWERTY typing. Enable 8-Dot mode in Settings to add A (Dot 7) and ; (Dot 8).
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-emerald-950/50 border border-emerald-500/50 rounded-xl space-y-1.5 text-xs">
                  <h3 className="font-extrabold text-emerald-300 text-sm">
                    Unlimited Pages Export &amp; Embossing for 6-Key Manual Entry on Personal Accounts
                  </h3>
                  <p className="text-slate-200 leading-relaxed">
                    When you type your Braille document manually using <strong>6-Key Perkins Entry</strong> (either via the physical keyboard <code>F-D-S J-K-L</code> chording or the on-screen 6-dot Perkins keypad), SBraille rewards your manual Braille authoring by unlocking <strong>unlimited multi-page export and hardware embossing in a single attempt</strong>—even on a Free Personal Edition account!
                  </p>
                </div>
              </section>
            )}

            {/* CHAPTER 7: REFRESHABLE BRAILLE DISPLAYS */}
            {activeChapter === 'braille-displays' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Tv className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <span>Refreshable Braille Displays &amp; Hardware Presets</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  SBraille works naturally with refreshable Braille displays and notetakers connected over Bluetooth or USB-C / USB-OTG on Android 8 through Android 17.
                </p>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Bluetooth className="w-4 h-4 text-sky-400" aria-hidden="true" />
                      <span>Android 13 to 17 Built-in TalkBack Braille Support</span>
                    </h3>
                    <p className="text-slate-300 leading-relaxed">
                      On Android 13 and newer, TalkBack includes built-in Braille display support inside <em>Android Settings &gt; Accessibility &gt; TalkBack &gt; Settings &gt; Braille display</em>. Pair your hardware display once and SBraille follows along cleanly.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                    <h3 className="font-bold text-sky-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Usb className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <span>Android 8 to 12 Support</span>
                    </h3>
                    <p className="text-slate-300 leading-relaxed">
                      On Android 8 through 12, pair your display using Google BrailleBack or USB-HID mode. SBraille keeps focus order, routing keys, and live regions clear for legacy displays too.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      Default BrailleNote Touch Plus 32, Above/Below P &amp; N Controls &amp; Layout Source
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-slate-300 leading-relaxed">
                      <li><strong>Default Hardware Display &amp; Bold Dots:</strong> SBraille starts configured for <strong>HumanWare BrailleNote Touch Plus 32</strong> (32 cells) in <strong>Braille Display Mode</strong> with bold, high-contrast <strong>Braille Dots</strong> directly above the typing area and zero extra items between them.</li>
                      <li><strong>Cursor Routing Off by Default:</strong> On-screen cursor routing buttons stay hidden by default so Braille cells remain large and distraction-free. You can re-enable routing buttons anytime in <em>Settings &gt; Braille Displays</em>.</li>
                      <li><strong>Previous Line (P) Above &amp; Next Line (N) Below:</strong> The <strong>Previous Line (P / ⠏)</strong> button sits cleanly above the Braille line and the <strong>Next Line (N / ⠝)</strong> button sits cleanly below it—leaving every cell on the strip dedicated to Braille dots. Pressing <kbd className="text-amber-400">P</kbd> or <kbd className="text-amber-400">N</kbd> on any keyboard jumps lines immediately.</li>
                      <li><strong>Display Width vs. Embossing Page Layout:</strong> Switch right on the Braille Display bar (or in <em>Settings &gt; Braille Displays</em>) between wrapping lines to your Braille display&rsquo;s exact cell count or mirroring your full embossed book page layout (with margins, headers, footers, and page numbers).</li>
                      <li><strong>All Major Models &amp; Variants:</strong> Open <strong>Settings &gt; Braille Displays</strong> to pick your exact model and variant cell count—BrailleNote Touch Plus (32/18), Focus (14/40/80), Brailliant BI series (20X/40X), Mantis Q40, Orbit Reader (20/40), Braille Sense 6, VarioUltra, Esys, Alva BC640/680, Braille Me 20, Seika, Canute 360, or Dot Pad.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 12: TYPING SOUND PACKS & PERKINS 5-CELL BELL */}
            {activeChapter === 'typing-sounds' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <span>Typing Sound Packs &amp; Perkins 5-Cell Margin Bell</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  SBraille includes built-in, 100% offline synthesized typing sound packs that give rich tactile audio feedback while writing in the typing area, on the on-screen Perkins keypad, or on a physical FDS-JKL keyboard—without interfering with your screen reader.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      <span>Default: Perkins Brailler Pack + 5-Cell Remaining Margin Bell</span>
                    </h3>
                    <p className="leading-relaxed">
                      Out of the box, SBraille uses the classic <strong>Perkins Brailler</strong> sound pack. Every character plays an authentic mechanical emboss strike, spaces play a crisp Perkins spacebar thump, new lines play a carriage-return zip, and a bright brass <strong>Margin Bell rings automatically when 5 cells remain</strong> before the end of your current Braille line (measured against your active Braille display width or embosser line width).
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">Six Built-In Sound Packs</h3>
                    <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                      <li><strong>Perkins Brailler (Default):</strong> Classic mechanical Brailler strike, spacebar thump, carriage return zip, and brass 5-cell margin bell.</li>
                      <li><strong>Vintage Typewriter:</strong> Crisp metallic striker snap with classic brass carriage return bell.</li>
                      <li><strong>Mechanical Keyboard:</strong> Tactile blue-switch key clicks with a subtle electronic double-ping line warning.</li>
                      <li><strong>Braille Notetaker:</strong> Modern soft membrane taps and gentle chime inspired by BrailleNote Touch and Brailliant.</li>
                      <li><strong>Soft Quiet Tap:</strong> Low-profile muted acoustic taps ideal for classrooms, libraries, and late-night work.</li>
                      <li><strong>Sound Effects Off:</strong> Completely silent typing whenever you want zero keystroke audio.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-emerald-300 text-sm">Customising Volume, Margin Bell &amp; Carriage Return</h3>
                    <p className="leading-relaxed">
                      Open <strong>Settings &rarr; Voice &amp; Sound</strong> (<kbd className="text-amber-400">Alt + P</kbd>) to fine-tune every sound option, or quickly switch sound packs and turn typing sounds on/off inside <strong>Document Options</strong>:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Typing Volume Slider &amp; Presets:</strong> Adjust from <code>0%</code> to <code>100%</code> smoothly or pick <em>25%</em>, <em>50%</em>, <em>75%</em>, or <em>100%</em>.</li>
                      <li><strong>Margin Bell Trigger:</strong> Keep the default <strong>5 cells remaining</strong>, pick anywhere from <strong>3 to 8 cells remaining</strong>, or turn the margin bell off.</li>
                      <li><strong>Carriage Return Sound:</strong> Toggle the mechanical line-return sound played on Enter.</li>
                      <li><strong>Live Sound Preview Buttons:</strong> Audition <em>Test Key</em>, <em>Test 5-Cell Bell</em>, and <em>Test Return</em> right inside Settings.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 8: PAGE LAYOUT & MARGINS */}
            {activeChapter === 'page-layout-margins' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <span>Page Size, Binding Margins &amp; Book Formatting</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Unlike regular print documents, Braille pages need exact cell spacing so embossed dots never clip on binding edges or overflow onto extra lines.
                </p>

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <strong className="text-white">Default Embosser Sheet (11.5&Prime; &times; 12&Prime; — 28 lines &times; 34 cells):</strong> Pre-configured with Top Margin 1, Left Binding Margin 7, and Braille Page Numbers at Top Right. You can switch to 11&Prime; &times; 11.5&Prime; (25 &times; 40), A4, Letter, B5, Pocket, or custom dimensions in <strong>Settings &rarr; Paper Size</strong> (<kbd className="text-amber-400">Alt + L</kbd>) or via the <strong>Startup Setup Wizard</strong> (<kbd className="text-amber-400">Alt + U</kbd>).
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <strong className="text-white">Binding &amp; Right Margins:</strong> Adjust top, bottom, left binding, and right margins precisely so embossed dots never clip on binder holes.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <strong className="text-white">Paragraph Indent:</strong> Choose BANA 2-cell indent, 3-cell indent, or block style.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <strong className="text-white">Running Header &amp; Footer (<kbd className="text-amber-400">Alt + Shift + F</kbd>):</strong> Open <strong>Insert &rarr; Running Header &amp; Footer</strong>, <strong>Editor Options (<kbd className="text-amber-400">F8</kbd>)</strong>, <strong>Settings &rarr; Header &amp; Footer</strong>, or Step 4 of the <strong>Startup Setup Wizard</strong> (<kbd className="text-amber-400">Alt + U</kbd>) to add a running book title or footer across embossed pages and exported BRF/PEF files. Any English, Urdu, Arabic (<code>==...==</code>), or Unicode Braille text is automatically translated with your active Braille table, with a live Braille dots preview and independent <strong>Suppress on Page 1</strong> options for both header and footer (while keeping Page 1&apos;s page number intact).
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <strong className="text-white">Braille Page Numbers (<kbd className="text-amber-400">Alt + Y</kbd>):</strong> Place Braille Arabic, Roman, or print-reference page numbers at any top or bottom corner, with custom starting page number and optional prefix.
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 9: LANGUAGES & URDU BRAILLE */}
            {activeChapter === 'urdu-pakistan' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>180+ World Languages, {availableTables.length} Braille Tables &amp; Urdu Pakistan Standards</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  When working in <strong>Table Translate</strong> mode, SBraille provides <strong>330+ world languages across {availableTables.length} built-in Braille tables</strong> sorted strictly alphabetically (A–Z) with an instant A–Z Quick-Jump bar, language filters, live test preview, and custom rule overrides—defaulting to <strong>Urdu Pakistan Grade 2</strong>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <div className="font-bold text-amber-300">English, European, Eurasian &amp; Americas</div>
                    <div className="text-slate-300 mt-1">UEB Grade 1, Grade 2 &amp; Computer Braille, English Australia (ABA), Canada (BLC), India &amp; South Africa Grade 2, US EBAE &amp; US 8-Dot Computer Braille, UK SEB, Abkhaz, Albanian, Armenian, Aymara, Azerbaijani, Bashkir, Basque, Belarusian, Bosnian, Breton, Bulgarian, Catalan, Cherokee Syllabary, Chuvash, Corsican, Croatian, Czech, Danish (G1 &amp; G2), Dutch (G1 &amp; G2), Estonian, Faroese, Finnish, French (G1 &amp; G2), Galician, Georgian, German (G1, G2 &amp; G3), Greek (Modern &amp; Ancient Polytonic), Guarani, Haitian Creole, Hungarian, Icelandic, Inuktitut Syllabics, Irish, Italian (G1 &amp; G2), Kazakh, Kyrgyz, Latvian, Lithuanian, Luxembourgish, Macedonian, Maltese, Norwegian (G1 &amp; G2), Occitan, Papiamento, Polish (G1 &amp; G2), Portuguese (G1 &amp; G2), Quechua, Romanian, Romansh, Russian, Scottish Gaelic, Serbian, Slovak, Slovenian, Spanish (ONCE G1/G2 &amp; Latin America/Mexico), Swedish (G1 &amp; G2), Tajik, Tatar, Turkish, Turkmen, Ukrainian, Uzbek, Welsh (G1 &amp; G2), and West Frisian.</div>
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <div className="font-bold text-amber-300">Urdu, Regional Pakistani &amp; Middle Eastern</div>
                    <div className="text-slate-300 mt-1">Urdu Pakistan Grade 2 (Default Multilingual) &amp; Grade 1, Urdu India (Bharati), General Urdu, Arabic Grade 1, Grade 2, Arabic Egypt Grade 1, Quranic Arabic with Harakaat &amp; Waqf, &amp; Arabic 8-Dot Computer Braille, Balochi, Brahui, Dhivehi (Thaana), Hindko, Kashmiri, Kurdish (Sorani &amp; Kurmanji), Pashto, Persian / Farsi (Grade 1 &amp; Grade 2), Punjabi (Shahmukhi), Saraiki, Sindhi (Arabic &amp; Devanagari), Uyghur, and Hebrew.</div>
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <div className="font-bold text-amber-300">South, Southeast, East Asian &amp; Pacific</div>
                    <div className="text-slate-300 mt-1">Assamese (Grade 1 &amp; Grade 2), Bengali, Bhojpuri, Burmese (Myanmar), Cebuano, Chinese Mandarin Pinyin &amp; Taiwan Bopomofo, Dzongkha, Fijian, Filipino / Tagalog (Grade 1 &amp; 2), Gujarati, Hawaiian, Hindi, Indonesian, Japanese Tenji, Javanese, Kannada, Khmer, Konkani, Korean Hangul, Lao, Maithili, Malay, Malayalam, Manipuri (Meitei), Māori, Marathi, Mongolian, Nepali, Odia (Oriya), Punjabi (Gurmukhi), Samoan, Sanskrit, Sinhala, Sundanese, Tamil, Telugu, Thai, Tibetan, Tok Pisin, Tongan, and Vietnamese.</div>
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800">
                    <div className="font-bold text-amber-300">African, Classical &amp; Technical Standards</div>
                    <div className="text-slate-300 mt-1">Afrikaans (Grade 1 &amp; 2), Akan (Twi / Fante), Amharic (Ethiopic), Bambara, Bemba, Chichewa (Nyanja), Ewe, Fula (Fulfulde / Pulaar), Hausa, Igbo, isiXhosa, isiZulu, Kikuyu, Kinyarwanda, Lingala, Lozi, Luganda, Malagasy, Northern Sotho (Sepedi), Oromo, Sesotho, Setswana, Shona, Somali, Swahili, Tigrinya, Wolof, Yoruba, Classical Latin, Esperanto, Nemeth Math, Nemeth Chemistry, UEB Math, UEB Chemistry, French Mathematics (BFU), UK Maths, Marburg Mathematics, Computer Braille Code (CBC), International Music Braille, and IPA Phonetics.</div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-800/40 rounded-xl border border-slate-700 space-y-2 text-xs">
                  <h3 className="font-bold text-emerald-400 text-sm">Multilingual Urdu Pakistan Grade 2 (Default — Complete Dot-5 Contractions) &amp; Grade 1</h3>
                  <p className="text-slate-300 leading-relaxed">
                    <strong>Urdu Pakistan Grade 2 (درجہ دوم)</strong> now includes the <strong>complete official set of Dot-5 (<code>&quot;</code> / <code>⠐</code>) two-cell whole-word, phrase, and part-word contractions</strong>:
                    <em>آئندہ</em> (<code>&quot;&gt;</code>), <em>اکثر</em> (<code>&quot;u</code>), <em>اس میں</em> (<code>&quot;e</code>), <em>پرو</em> (<code>&quot;p</code>), <em>تیر</em> (<code>&quot;t</code>), <em>تھوڑ</em> (<code>&quot;\</code>), <em>ٹھہر</em> (<code>&quot;o</code>), <em>ثواب</em> (<code>&quot;?</code>), <em>چار</em> (<code>&quot;c</code>), <em>چھوڑ</em> (<code>&quot;*</code>), <em>حال</em> (<code>&quot;:</code>), <em>خوش</em> (<code>&quot;x</code>), <em>دار</em> (<code>&quot;d</code>), <em>ڈال</em> (<code>&quot;+</code>), <em>ذریع / ذریعہ / ذریعے</em> (<code>&quot;! / &quot;!h / &quot;!/</code>), <em>روز</em> (<code>&quot;r</code>), <em>کوئی</em> (<code>&quot;]</code>), <em>سار</em> (<code>&quot;s</code>), <em>شاد</em> (<code>&quot;%</code>), <em>صاحب</em> (<code>&quot;&amp;</code>), <em>ضرور</em> (<code>&quot;$</code>), <em>طرف</em> (<code>&quot;)</code>), <em>ظاہر</em> (<code>&quot;=</code>), <em>عام</em> (<code>&quot;(</code>), <em>غیر</em> (<code>&quot;&lt;</code>), <em>فرق</em> (<code>&quot;f</code>), <em>قریب</em> (<code>&quot;q</code>), <em>کار</em> (<code>&quot;k</code>), <em>کھول</em> (<code>&quot;.</code>), <em>گزار</em> (<code>&quot;g</code> — Dot 5 + Dots 1-2-4-5), <em>لیے / لئے</em> (<code>&quot;l</code>), <em>میر</em> (<code>&quot;m</code>), <em>نظر</em> (<code>&quot;n</code>), <em>وار</em> (<code>&quot;w</code>), <em>ہیں</em> (<code>&quot;h</code>), <em>یقین</em> (<code>&quot;i</code>), and <em>یوں</em> (<code>&quot;/</code>)—alongside all Dot-4 (<code>@</code>), Dots 4-5 (<code>^</code>), Dots 4-5-6 (<code>_</code>, including <em>استعمال</em> as <code>_e</code> and <em>گزر</em> as <code>_g</code>), Dot-6 (<code>,</code>, including word-final <em>اٖ</em> in Grade 1 &amp; Grade 2), Dots 5-6 (<code>;</code>), word-initial prefix <em>الا</em> (<code>ala</code> — Dots 1, 1-2-3, 1), seamless <strong>English UEB Grade 2</strong>, and <code>==Arabic==</code> Grade 1 passages enclosed in Dots 5-6, 2-3-6 (<code>⠰⠦</code>) and Dots 3-5-6, 2-3 (<code>⠴⠆</code>)!
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] pt-1">
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">آ: </span>
                      <strong className="text-amber-400">Dots 3-4-5</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">ٹ: </span>
                      <strong className="text-amber-400">Dots 2-4-6</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">ڈ: </span>
                      <strong className="text-amber-400">Dots 3-4-6</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">ڑ: </span>
                      <strong className="text-amber-400">Dots 1-2-4-5-6</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">چ: </span>
                      <strong className="text-amber-400">Dots 1-4</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">ں: </span>
                      <strong className="text-amber-400">Dots 5-6</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">ے: </span>
                      <strong className="text-amber-400">Dots 3-4</strong>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="text-slate-400">۔: </span>
                      <strong className="text-amber-400">Dots 2-5-6</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChartTableId('ur-pk-g1');
                        setActiveChapter('braille-charts');
                        screenReader.announce('Opened Urdu Pakistan Grade 1 Braille Chart', 'polite');
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-semibold text-xs min-h-[44px]"
                    >
                      Open Urdu Pakistan Grade 1 Chart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChartTableId('ur-pk-g2');
                        setActiveChapter('braille-charts');
                        screenReader.announce('Opened Urdu Pakistan Grade 2 Braille Chart', 'polite');
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-semibold text-xs min-h-[44px]"
                    >
                      Open Urdu Pakistan Grade 2 Contractions Chart
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 13: CUSTOMISING BRAILLE TABLES & UNKNOWN CHARACTERS */}
            {activeChapter === 'custom-tables-unknown-chars' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <span>Customising Braille Tables &amp; Handling Unknown Characters</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Every language community, school, and reader sometimes needs special symbols, personal contractions, or custom Braille tables. SBraille makes both everyday symbol fixing and full table customisation effortless with a screen reader.
                </p>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm">1. Fixing Unknown Characters While Saving / Exporting</h3>
                    <p className="leading-relaxed">
                      Whenever you open <strong>Save &amp; Export</strong> (<kbd className="text-amber-400">Alt + S</kbd>), SBraille automatically scans your document against your active Braille table. If any special symbol (such as <code>©</code>, <code>€</code>, or a rare punctuation mark) is not yet defined, SBraille lists each unknown character with its own labeled box and a dot-typing tip:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>One Cell:</strong> Type dot numbers 1 to 6 together, like <code>146</code> or <code>1-4-6</code> (⠩).</li>
                      <li><strong>Multiple Cells:</strong> Separate cells with a space, like <code>45 14</code> (⠘⠉ for ©) or <code>4 15</code> (⠈⠑ for €).</li>
                      <li><strong>Direct Braille Dots:</strong> You may also type Braille dots straight from TalkBack Braille Keyboard or VoiceOver BSI.</li>
                      <li><strong>Save for Future Books:</strong> Leave the checkbox ticked to save those dot mappings permanently into your active Braille table so you never have to assign them twice.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-emerald-300 text-sm">2. Editing Built-in Tables &amp; Creating Your Own Table</h3>
                    <p className="leading-relaxed">
                      Open <strong>Menu &rarr; Customise &amp; Import Tables</strong> (or <strong>Settings &rarr; Braille Tables</strong>) and switch to the <em>Customise, Import &amp; Export</em> tab:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Edit Any Table:</strong> Pick any built-in table (such as Urdu Pakistan Grade 2 or UEB Grade 2) to add new symbols, override existing contractions, or reset your overrides back to defaults anytime.</li>
                      <li><strong>Rule Scope:</strong> Choose whether a rule applies <em>Anywhere / Symbol</em>, <em>Whole Word Only</em>, <em>Word Beginning (Prefix)</em>, or <em>Word Ending (Suffix)</em>.</li>
                      <li><strong>Create a New Table:</strong> Build a brand-new standalone table or inherit rules from an existing table as your starting point.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">3. Importing &amp; Exporting Braille Tables</h3>
                    <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                      <li><strong>Import Existing Tables:</strong> Tap <em>Import Table File</em> to load standard Braille table files (<code>.ctb</code>, <code>.utb</code>, <code>.cti</code>, <code>.uti</code>, <code>.txt</code>) or SBraille JSON backups (<code>.json</code>). You can also pick an optional fallback base table for any symbols not listed in the imported file.</li>
                      <li><strong>Export &amp; Share:</strong> Export any built-in, customised, or newly created table as a standard <code>.ctb</code> file or an SBraille <code>.sbraille-table.json</code> file to share with students, colleagues, or another device.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 14: BRAILLE CHARTS (ALL TABLES) */}
            {activeChapter === 'braille-charts' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Grid className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>Complete Braille Charts ({availableTables.length} Tables)</span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Browse the authentic Braille dot chart for all <strong>{availableTables.length}</strong> built-in and custom tables in SBraille—sorted alphabetically A–Z, including Urdu Pakistan Grade 1 &amp; 2 contractions, regional Pakistani languages (Balochi, Kashmiri, Pashto, Punjabi, Saraiki, Sindhi), Unified English Braille, Arabic, South &amp; Southeast Asian scripts, European &amp; African tables, Nemeth &amp; Marburg Math, and your own custom rules.
                </p>

                {/* Table Selector & Filter */}
                <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label htmlFor="guideChartTableSelect" className="text-xs font-bold text-amber-400 shrink-0">
                      Select Braille Table Chart:
                    </label>
                    <select
                      id="guideChartTableSelect"
                      value={selectedChartTableId}
                      onChange={e => {
                        const next = e.target.value as LiblouisTableId;
                        setSelectedChartTableId(next);
                        setChartSearchQuery('');
                        const meta = availableTables.find(t => t.id === next);
                        screenReader.announce(`Loaded Braille chart for ${meta?.name || next}`, 'polite');
                      }}
                      className="flex-1 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-white min-h-[44px]"
                    >
                      {availableTables.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.language} · {t.grade}{t.isCustom ? ' · Custom' : ''})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Jump Buttons */}
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick chart shortcuts">
                    {(
                      [
                        ['ur-pk-g2', 'Urdu PK G2'],
                        ['ur-pk-g1', 'Urdu PK G1'],
                        ['en-ueb-g2', 'UEB G2'],
                        ['en-ueb-g1', 'UEB G1'],
                        ['ar-g1', 'Arabic'],
                        ['hi-g1', 'Hindi'],
                        ['nemeth-math', 'Nemeth Math'],
                        ['computer-braille', 'Computer'],
                        ['music-braille', 'Music']
                      ] as [LiblouisTableId, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSelectedChartTableId(id);
                          setChartSearchQuery('');
                        }}
                        aria-pressed={selectedChartTableId === id}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition min-h-[38px] ${
                          selectedChartTableId === id
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Search Within Selected Chart */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="search"
                      value={chartSearchQuery}
                      onChange={e => setChartSearchQuery(e.target.value)}
                      placeholder="Filter symbols, words, or dot numbers in this chart (e.g. Dots 3-4, پاکستان, ing)..."
                      className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 min-h-[44px]"
                      aria-label="Filter entries in current Braille chart"
                    />
                  </div>
                </div>

                {/* Active Table Overview */}
                <div className="p-3.5 bg-amber-500/10 border border-amber-500/35 rounded-xl space-y-1">
                  <div className="text-sm font-bold text-white">{activeChart.tableName}</div>
                  <div className="text-xs text-amber-300">{activeChart.language} · {activeChart.grade}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{activeChart.summary}</p>
                </div>

                {/* Chart Sections */}
                <div className="space-y-4">
                  {filteredChartSections.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-slate-800">
                      No chart entries match &ldquo;{chartSearchQuery}&rdquo;.
                    </div>
                  ) : (
                    filteredChartSections.map((sec, sIdx) => (
                      <div key={sIdx} className="bg-slate-950/70 border border-slate-800 rounded-xl overflow-hidden">
                        <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800">
                          <h3 className="text-xs sm:text-sm font-bold text-amber-300">{sec.title}</h3>
                          {sec.description && (
                            <p className="text-xs text-slate-400 mt-0.5">{sec.description}</p>
                          )}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950">
                                <th scope="col" className="py-2 px-3 font-semibold">Print / Sign</th>
                                <th scope="col" className="py-2 px-3 font-semibold">Braille Dots</th>
                                <th scope="col" className="py-2 px-3 font-semibold">Dot Numbers</th>
                                <th scope="col" className="py-2 px-3 font-semibold">BRF Cell</th>
                                <th scope="col" className="py-2 px-3 font-semibold">Description</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {sec.entries.map((entry, eIdx) => (
                                <tr
                                  key={eIdx}
                                  className="hover:bg-slate-900/60"
                                  aria-label={`${entry.print}, ${entry.dots}, ${entry.note}`}
                                >
                                  <td className="py-2 px-3 font-semibold text-white whitespace-nowrap">{entry.print}</td>
                                  <td className="py-2 px-3 font-mono text-lg text-amber-300 braille-font tracking-widest whitespace-nowrap">
                                    {entry.unicode}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-sky-300 whitespace-nowrap">{entry.dots}</td>
                                  <td className="py-2 px-3 font-mono text-emerald-400 whitespace-nowrap">{entry.ascii}</td>
                                  <td className="py-2 px-3 text-slate-300">{entry.note}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* CHAPTER 17: FILES, EMBOSSER & .BRF FORMATS */}
            {activeChapter === 'brf-standards' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <span>Supported File Formats, Embossers &amp; .BRF Standards</span>
                </h2>
                <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                  <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-400/40 space-y-2">
                    <h3 className="font-bold text-emerald-300 text-sm">Direct Braille Embossing via SBraille (<kbd className="text-amber-300">Alt + X</kbd>)</h3>
                    <p>
                      Emboss physical Braille pages directly from SBraille without needing intermediate translation software. Open the <strong>Direct Braille Embossing Center</strong> from the Home Screen, the Document Editor toolbar (<strong>Emboss</strong>), Document Options, Main Menu, Settings &rarr; <strong>Braille Embosser</strong>, or by pressing <kbd className="text-amber-300">Alt + X</kbd>.
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>260 Built-In Embosser Hardware Profiles (33 Brands — Default: Index FanFold-D V5):</strong> Index Braille (FanFold-D V5/V4, Everest-D V5/V4/V3, Basic-D V5/V4/V3, Basic-S V3, BrailleBox V5/V4, 4Waves PRO, 4x4 PRO V3/V2, Acoustic Hood V5 editions), Braillo (200, 270, 300 S2, 400 S/SR, 450 S2, 600 S2/SR, 650 SF/SW, 650 SW2), ViewPlus (Columbia, Delta, Tiger Premier 100/80, Tiger Pro + Ink, EmBraille, SpotDot, Max, Tiger Cub/Cub Jr., Elite 150/200, Rogue Sheet/Track, Columbia 2, Delta 2), Enabling Technologies (Juliet 120/Pro 60/Classic, Romeo 60/Pro 50/Attaché/25, Thomas Pro, Braille Express 150/100, Bookmaker, BraillePlace, Marathon, Cyclone, Trident, Phoenix), HumanWare (Mountbatten Tutor, Whisperer, Pro, Learning System), Perkins, Blista, Nippon Telesoft (Gemini Super, TP-32/TP-40), IRIE (BrailleBuddy, Braigo), Interpoint 55/NV, Thiel / Handy Tech, Harpo, KGS Corporation, APH (PageBlaster &amp; PixBlaster), ONCE / CIDAT (Impacto), Eurobraille, Karishma / National, SinoBraille / Reizen, Nattiq, and Generic 6-Dot/8-Dot/Interpoint presses.</li>
                      <li><strong>Four Real Transport Methods:</strong> Direct <strong>USB (WebUSB)</strong> on Chrome/Edge, Direct <strong>Serial / COM (WebSerial)</strong> with configurable baud rate and RTS/CTS flow control, <strong>OS Embosser Print Queue</strong> (Windows Generic/Text-Only, Index, ViewPlus Tiger, macOS/Linux CUPS Raw), and <strong>Network LAN Port 9100 &amp; Raw .PRN Spool</strong> with copyable one-line commands.</li>
                      <li><strong>Interpoint Double-Sided &amp; Mirrored Margins:</strong> Automatically halves paper sheets on interpoint embossers and optionally shifts binding margins on even (back) pages so spiral or comb holes never punch through raised dots.</li>
                      <li><strong>6-Key Manual Entry Unlimited Pages &amp; 1-Page-of-Choice for Imported Files:</strong> On Personal accounts, manually typed 6-Key Perkins documents emboss unlimited pages in 1 attempt, while imported documents emboss 1 page of your choice per attempt with clean output (no forced footer line).</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-amber-300 text-sm">Wide Document Import &amp; Export with Live Progress</h3>
                    <p>
                      SBraille opens and exports both Braille-native files and mainstream office/book documents while displaying a clear live progress indicator during loading and saving:
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Import Formats:</strong> <code>.brf</code>, <code>.brl</code>, <code>.bra</code>, <code>.pef</code> (Portable Embosser Format), Word <code>.docx</code> and legacy <code>.doc</code>, <code>.pdf</code>, <code>.rtf</code>, OpenDocument <code>.odt</code>, <code>.epub</code>, <code>.html</code>, <code>.md</code>, and plain <code>.txt</code>.</li>
                      <li><strong>Export Formats:</strong> Ready-to-Emboss <code>.brf</code>, <code>.brl</code>, <code>.pef</code>, <strong>Print-Readable Proofreading <code>.pdf</code></strong> (with overlaid Braille-to-print simulation), Unicode Braille <code>.txt</code>, Word <code>.docx</code>, <code>.rtf</code>, <code>.html</code>, <code>.md</code>, and print <code>.txt</code>.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-sky-500/10 rounded-xl border border-sky-400/40 space-y-2">
                    <h3 className="font-bold text-sky-300 text-sm">Print-Readable Proofreading PDF (Overlaid Braille-to-Print Simulation)</h3>
                    <p>
                      Need a sighted teacher, editor, or Braille press proofreader to verify your formatted Braille pages before embossing? Open <strong>Save &amp; Export</strong> (<kbd className="text-amber-400">Alt + S</kbd>) and use the <strong>Print-Readable Proofreading PDF</strong> exporter.
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Exact Formatted Braille Layout:</strong> Renders every book page with exact line numbers, 5-cell column rulers, binding margin guide, headers, footers, page numbers, and crisp vector 6-dot Braille cells (with optional faint unraised dot sockets).</li>
                      <li><strong>Interline + Cell Overlay Mode (Recommended):</strong> Prints each cell&rsquo;s simulated ASCII/print character directly beneath its 6-dot cell plus a full back-translated Urdu (RTL) or English line above for effortless side-by-side proofing.</li>
                      <li><strong>Direct Print-Over-Dots (SimBraille) Mode:</strong> Overlays translucent bold print characters directly over the raised 6-dot Braille cells on every page.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <h3 className="font-bold text-emerald-300 text-sm">Ready-to-Emboss (.BRF) vs. Continuous Electronic Displays</h3>
                    <p>
                      <strong>What is a .BRF file?</strong> Braille Ready Format (<code>.brf</code>) is the universal file type understood by Braille embossers and refreshable Braille displays around the world. Each character stores one of the 64 possible 6-dot Braille patterns—including standalone prefixes such as Dot 5 (<code>&quot;</code>) and Dots 1-4-6 (<code>%</code>).
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Ready-to-Emboss (.BRF / .PEF):</strong> Includes exact lines per page, cells per line, binding margins, headers, page numbers, and embosser page breaks so physical printers advance cleanly from page to page.</li>
                      <li><strong>Continuous Flow (Unformatted):</strong> Keeps your exact typed text and dot cells flowing naturally without forced page breaks—ideal for BrailleNote Touch Plus, Focus, Orbit Reader, and Brailliant displays.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* CHAPTER 18: COMPLETE SHORTCUTS & COMMANDS */}
            {activeChapter === 'shortcuts-reference' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Complete Shortcuts &amp; Commands Reference</span>
                  </h2>
                  <span className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2.5 py-1 rounded-lg self-start sm:self-auto">
                    Quick Open: F1 / Alt + /
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Every keyboard shortcut, Braille display command, Perkins chording key, Reading Mode pace control, and screen-reader gesture in SBraille v1.0—organized by category. On macOS, use <kbd className="text-amber-300 font-mono">Option</kbd> for <kbd className="text-amber-300 font-mono">Alt</kbd> and <kbd className="text-amber-300 font-mono">Cmd</kbd> for <kbd className="text-amber-300 font-mono">Ctrl</kbd>.
                </p>

                {/* Live Shortcut Filter */}
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={shortcutSearchQuery}
                    onChange={e => setShortcutSearchQuery(e.target.value)}
                    placeholder="Filter shortcuts or commands (e.g. Save, Perkins, Reading, P, Alt+7, TalkBack)..."
                    aria-label="Filter shortcuts and commands"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 min-h-[44px]"
                  />
                </div>

                {filteredShortcutGroups.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300">
                    No shortcuts matched &ldquo;{shortcutSearchQuery}&rdquo;. Clear the search box to view all commands.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredShortcutGroups.map(group => (
                      <div
                        key={group.id}
                        className="rounded-xl border border-slate-800 bg-slate-800/35 overflow-hidden"
                      >
                        <div className="px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
                          <h3 className={`font-bold text-xs sm:text-sm uppercase tracking-wider ${group.accentClass}`}>
                            {group.title}
                          </h3>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {group.items.length} {group.items.length === 1 ? 'command' : 'commands'}
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/40">
                                <th scope="col" className="py-2 px-3 font-semibold">Action / Command</th>
                                <th scope="col" className="py-2 px-3 font-semibold">Shortcut / Gesture</th>
                                <th scope="col" className="py-2 px-3 font-semibold hidden sm:table-cell">Where It Works</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {group.items.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-900/60">
                                  <td className="py-2.5 px-3 text-slate-100 font-medium">{item.command}</td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <kbd className="font-mono text-amber-300 font-bold bg-slate-950 border border-slate-700 px-2 py-0.5 rounded-md">
                                      {item.keys}
                                    </kbd>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-400 hidden sm:table-cell whitespace-nowrap">
                                    {item.scope}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* CHAPTER 19: PERSONAL PROJECT ATTRIBUTION & SUPPORT (SHAHID SOHAIL ZAFAR ONLY) */}
            {activeChapter === 'support' && (
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  <span>About &amp; Direct Support</span>
                </h2>

                <div className="p-5 bg-gradient-to-br from-amber-500/15 via-slate-800/70 to-slate-900 rounded-2xl border border-amber-500/35 space-y-3">
                  <div className="flex items-center gap-2 text-amber-300 text-xs uppercase tracking-wider font-semibold">
                    <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>A Personal Dedication</span>
                  </div>
                  <blockquote className="text-base sm:text-lg font-bold text-white leading-snug">
                    &ldquo;SBraille V1.0 Made with love and care by Shahid Sohail Zafar.&rdquo;
                  </blockquote>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    SBraille is an independent project created solely by <strong>Shahid Sohail Zafar</strong> to give blind writers, students, and educators a dependable, human-friendly workspace for reading and composing Braille books anywhere.
                  </p>
                </div>

                <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 space-y-3">
                  <h3 className="font-bold text-amber-300 text-sm">
                    Reach Out Directly to Shahid Sohail Zafar
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Have feedback, ideas for improvement, or a question about using SBraille on your computer, phone, or Braille display? Direct <strong>WhatsApp</strong>, <strong>Email</strong>, and <strong>Official Website</strong> links are always available in the top header, inside the Windows <strong>Help menu</strong> (<kbd className="text-amber-400">F10</kbd>), and right below:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                          e.preventDefault();
                          screenReader.announce(
                            'Offline mode: WhatsApp requires an internet connection. Shahid Sohail Zafar WhatsApp number is +923005155202.',
                            'assertive'
                          );
                        }
                      }}
                      className="p-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 hover:text-white transition flex items-center justify-center gap-2 min-h-[48px] font-semibold text-xs"
                      aria-label="Message Shahid Sohail Zafar on WhatsApp at +923005155202"
                    >
                      <svg className="w-5 h-5 fill-current text-emerald-400" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                      </svg>
                      <span>WhatsApp: +923005155202</span>
                    </a>

                    <a
                      href={emailHref}
                      className="p-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 hover:text-white transition flex items-center justify-center gap-2 min-h-[48px] font-semibold text-xs"
                      aria-label="Send email to Shahid Sohail Zafar at rjssz@live.com"
                    >
                      <Mail className="w-5 h-5 text-sky-400" aria-hidden="true" />
                      <span>Email: rjssz@live.com</span>
                    </a>
                  </div>
                </div>
              </section>
            )}

            {/* PREVIOUS / NEXT CHAPTER NAVIGATION CONTROLS */}
            <nav
              aria-label="Chapter pagination"
              className="pt-5 mt-6 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
            >
              <button
                type="button"
                disabled={!previousChapter}
                onClick={() => previousChapter && goToChapter(previousChapter.id, previousChapter.title)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center justify-center sm:justify-start gap-2 min-h-[44px] ${
                  previousChapter
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                    : 'bg-slate-900/50 border-slate-800/70 text-slate-500 cursor-not-allowed'
                }`}
                aria-label={previousChapter ? `Previous chapter: ${previousChapter.title}` : 'No previous chapter'}
              >
                <ChevronLeft className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {previousChapter ? `Previous: ${previousChapter.title}` : 'Start of Guide'}
                </span>
              </button>

              <span className="text-xs text-slate-400 text-center tabular-nums shrink-0" aria-live="polite">
                Chapter {currentChapterIndex + 1} of {chapters.length}
              </span>

              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && goToChapter(nextChapter.id, nextChapter.title)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center sm:justify-end gap-2 min-h-[44px] ${
                  nextChapter
                    ? 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-slate-950'
                    : 'bg-slate-900/50 border-slate-800/70 text-slate-500 cursor-not-allowed'
                }`}
                aria-label={nextChapter ? `Next chapter: ${nextChapter.title}` : 'No next chapter'}
              >
                <span className="truncate">
                  {nextChapter ? `Next: ${nextChapter.title}` : 'End of Guide'}
                </span>
                <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </nav>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span className="text-xs text-slate-400">
            &ldquo;SBraille V1.0 Made with love and care by Shahid Sohail Zafar.&rdquo;
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition min-h-[44px]"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
