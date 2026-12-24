export type ChangelogCategory = 'feature' | 'improvement' | 'fix';

export interface ChangelogEntry {
  category: ChangelogCategory;
  title: string;
  description: string;
}

export interface ChangelogRelease {
  id: string;
  version: string;
  dateLabel: string;
  headline: string;
  summary: string;
  isCurrent?: boolean;
  entries: ChangelogEntry[];
}

export const CHANGELOG_CATEGORY_META: Record<
  ChangelogCategory,
  { label: string; textClass: string; dotClass: string }
> = {
  feature: {
    label: 'New Feature',
    textClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
  },
  improvement: {
    label: 'Improvement',
    textClass: 'text-sky-300',
    dotClass: 'bg-sky-400',
  },
  fix: {
    label: 'Standard & Fix',
    textClass: 'text-amber-300',
    dotClass: 'bg-amber-400',
  },
};

export const SBRAILLE_CHANGELOG: ChangelogRelease[] = [
  {
    id: 'v1-0-dec-24-windows-workspace',
    version: '1.0',
    dateLabel: 'December 2026',
    headline: 'Professional Windows Workspace, Full Keyboard Control & Language Fonts',
    summary:
      'Expanded SBraille for Windows into a complete keyboard-first Braille workspace with classic desktop menus, Command Palette, Go-to-Line/Page, Redo, file associations, multilingual fonts, and tuned JAWS, NVDA, and Narrator support.',
    isCurrent: true,
    entries: [
      {
        category: 'feature',
        title: 'Classic Desktop Menu Bar & Quick Command Palette',
        description:
          'Navigate File, Edit, View, Braille, Insert, Tools, and Help with arrow keys or F10, and press Ctrl+K to search and launch any SBraille command immediately from the keyboard.',
      },
      {
        category: 'feature',
        title: 'Enhanced Windows Editor: Redo, Go-to-Line/Page, Dot Readout & File Open',
        description:
          'Added full Redo (Ctrl+Y / Ctrl+Shift+Z), Go to Line or Page (Ctrl+G), cursor cell dot readout (Alt+D), split/expanded editor workspace, resizable typing pane, and Windows Explorer double-click opening for .brf, .brl, and .txt files.',
      },
      {
        category: 'improvement',
        title: 'Full Multilingual Script & Braille Dot Fonts',
        description:
          'Bundled web and Windows system font fallbacks for Braille Unicode dots, Urdu (Nastaliq & Naskh), Arabic, Devanagari, Bengali, Tamil, Gurmukhi, Hebrew, Thai, Cyrillic, and Greek.',
      },
      {
        category: 'fix',
        title: 'Profile Editing & Live Release Date Sync',
        description:
          'Resolved instant snap-back when editing account profile fields and ensured footer timestamps automatically display the latest build date.',
      },
    ],
  },
  {
    id: 'v1-0-dec-2026-hardware',
    version: '1.0',
    dateLabel: 'December 2026',
    headline: 'Complete Embosser Control, Live Braille Displays & Notetaker Support',
    summary:
      'Every embosser and refreshable Braille display now ships with complete hardware profiles, live USB/Serial/Bluetooth display streaming, piezoelectric pin checks, and tailored installation inside standalone devices like BrailleNote Touch Plus.',
    entries: [
      {
        category: 'feature',
        title: 'Live Braille Display Bridge & Pin Check Patterns',
        description:
          'Connect a physical refreshable Braille display directly via USB-HID, WebSerial, or Bluetooth LE, stream the active reading line automatically, and run pin checks to spot stuck dots.',
      },
      {
        category: 'feature',
        title: 'Built-In Browser & BrailleNote Touch Plus Install Support',
        description:
          'Tailored install guidance for KeyWeb, Android WebView, BrailleNote Touch Plus, ElBraille 40/14, and InsideOne+ (73 displays total).',
      },
      {
        category: 'feature',
        title: 'Full Embosser Protocols, Manual Duplex & Serial Framing',
        description:
          'All 260 embossers map to proper hardware protocol profiles with odd/even page subsets, reverse order, collate copies, and serial framing presets (8N1, 7E1, 8E1, 8O1, 8N2).',
      },
      {
        category: 'improvement',
        title: 'Fine-Tuned Braille Reading & Wearable Controls',
        description:
          'Adjust auto-advance speed, pan overlap, skip blank lines, expand the current word to Grade 1, and configure compact 4-cell wearables.',
      },
    ],
  },
  {
    id: 'v1-0-dec-2026-tactile',
    version: '1.0',
    dateLabel: 'December 2026',
    headline: 'Tactile Images from JPG, SBraille-Standard Pages & Friendlier Updates View',
    summary:
      'Convert images into tactile graphics, follow strict SBraille page margin standards, and read release notes in clear everyday language.',
    entries: [
      {
        category: 'feature',
        title: 'Turn JPG & PNG Images into Tactile Graphics',
        description:
          'Upload photos, maps, or diagrams to convert them into tactile Braille cells or vector SVG for swell paper (PIAF, Zyfuse) and Tiger embossers.',
      },
      {
        category: 'fix',
        title: 'Left, Top & Bottom Margins Follow SBraille Standards',
        description:
          'Binding margins and top/bottom blank lines sit cleanly outside the usable characters per line and line count.',
      },
      {
        category: 'improvement',
        title: 'Humanized What’s New & Cleaner Dialog Spacing',
        description:
          'Clear category filters and generous keyboard/screen-reader focus targets across settings.',
      },
    ],
  },
  {
    id: 'v1-0-nov-2026-urdu',
    version: '1.0',
    dateLabel: 'November 2026',
    headline: 'Sharper Urdu Pakistan & Arabic Braille Accuracy',
    summary:
      'Precision dot corrections for Urdu Pakistan Grade 1 & Grade 2 contractions and Arabic vowel marks.',
    entries: [
      {
        category: 'fix',
        title: 'Distinct Arabic Vowel Marks Inside ==...== Blocks',
        description:
          'Separated zabar vs khari zabar, zair vs khari zair, and paish vs ulta paish accurately.',
      },
      {
        category: 'fix',
        title: 'Arabic Lam-Alif, Alif Hamza & Urdu Word Endings',
        description:
          'Updated Lam-Alif (dots 1-2-3-6), Arabic alif hamza (dots 3-4), and Urdu Grade 2 word endings.',
      },
    ],
  },
  {
    id: 'v1-0-oct-2026-cloud',
    version: '1.0',
    dateLabel: 'October 2026',
    headline: 'Cloud Document Library, Bookmarks & Smooth Offline Access',
    summary:
      'Save drafts securely, resume long books at the exact page and line, and work reliably offline.',
    entries: [
      {
        category: 'feature',
        title: 'Personal Cloud Library & Auto-Resume Bookmarks',
        description:
          'Sync documents across devices and return right to your last reading position.',
      },
      {
        category: 'improvement',
        title: 'Reliable Offline Caching with PKT Release Timestamps',
        description:
          'Offline tables, audio feedback, and interface with Pakistan Standard Time timestamps.',
      },
    ],
  },
];
