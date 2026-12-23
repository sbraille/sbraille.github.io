/**
 * SBraille — Humanized Release Changelog ("What's New & Updates")
 * Written in plain, friendly language for transcribers, students, and teachers.
 */

export type ChangelogCategory = 'feature' | 'improvement' | 'fix';

export interface ChangelogEntry {
  category: ChangelogCategory;
  title: string;
  description: string;
}

export interface ReleaseLog {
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
  { label: string; shortLabel: string; dotClass: string; textClass: string }
> = {
  feature: {
    label: 'New Feature',
    shortLabel: 'New',
    dotClass: 'bg-emerald-400',
    textClass: 'text-emerald-300'
  },
  improvement: {
    label: 'Improvement',
    shortLabel: 'Improved',
    dotClass: 'bg-sky-400',
    textClass: 'text-sky-300'
  },
  fix: {
    label: 'Standards & Fix',
    shortLabel: 'Fixed',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-300'
  }
};

export const SBRAILLE_CHANGELOG: ReleaseLog[] = [
  {
    id: '2026-12-hardware-notetakers',
    version: '1.5',
    dateLabel: 'December 2026',
    headline: 'Complete Embosser Control, Live Braille Displays & Notetaker Support',
    summary:
      'Every embosser and refreshable Braille display now ships with complete hardware profiles, live USB/Serial/Bluetooth display streaming, piezoelectric pin checks, and tailored installation inside standalone devices like BrailleNote Touch Plus.',
    isCurrent: true,
    entries: [
      {
        category: 'feature',
        title: 'Live Braille Display Bridge & Pin Check Patterns',
        description:
          'Connect a physical refreshable Braille display directly via USB-HID, WebSerial, or Bluetooth LE, stream the active reading line automatically, and run pin checks (all up, checkerboard, ascending 1–8, clear) to spot stuck dots.'
      },
      {
        category: 'feature',
        title: 'Built-In Browser & BrailleNote Touch Plus Install Support',
        description:
          'The Install App button now stays visible even inside KeyWeb, Android WebView, and embedded browsers. Added tailored steps, a Copy Link for Chrome button, one-tap offline caching, Android 8.1 compatibility, and dedicated profiles for the original BrailleNote Touch, ElBraille 40/14, and InsideOne+ (73 displays total).'
      },
      {
        category: 'feature',
        title: 'Full Embosser Protocols, Manual Duplex & Serial Framing',
        description:
          'All 260 embossers now map to proper hardware protocol profiles (including thermal swell-paper guidance for Piaf, Zychem, and TactileView). Added odd/even page subsets, reverse order, collate copies, serial data/parity/stop presets (8N1, 7E1, 8E1, 8O1, 8N2), readable init stream previews, and a quick reset-and-eject action.'
      },
      {
        category: 'improvement',
        title: 'Fine-Tuned Braille Reading & Wearable Controls',
        description:
          'Adjust auto-advance speed, pan overlap, skip blank lines, expand the current word to Grade 1, view brand-specific physical button shortcuts, and correctly configure compact 4-cell wearables like the Dot Watch.'
      }
    ]
  },
  {
    id: '2026-12-tactile-duxbury',
    version: '1.4',
    dateLabel: 'December 2026',
    headline: 'Tactile Images from JPG, Duxbury-Standard Pages & A Friendlier Updates View',
    summary:
      'We focused on making tactile graphics and physical embossing easier to prepare. You can now turn photos and diagrams right into raised-dot images inside your document, and page margins now follow Duxbury Braille Translator standards so your lines stay full and accurate.',
    entries: [
      {
        category: 'feature',
        title: 'Turn JPG & PNG Images into Tactile Graphics',
        description:
          'Upload any photo, map, or classroom diagram straight into your document and convert it into tactile Braille cells. Choose outline detection for diagrams or shading patterns for pictures, preview how the raised dots feel, add a short caption, and insert directly — or download a crisp vector SVG for swell paper (PIAF, Zyfuse) and Tiger embossers.'
      },
      {
        category: 'fix',
        title: 'Left Margin No Longer Eats Into Characters per Line',
        description:
          'Previously, setting a left binding margin subtracted spaces from your usable characters per line. Now, just like Duxbury Braille Translator, your line length stays untouched — a 34-character line with a 7-cell left binding margin gives you all 34 readable cells plus the 7-cell binding margin beside it.'
      },
      {
        category: 'fix',
        title: 'Duxbury-Standard Paper Presets & Top/Bottom Margins',
        description:
          'Paper presets now follow real Duxbury DBT conventions: US FanFold (11.5" × 11", 42 × 27), Standard US Braille (11" × 11.5", 40 × 25), European A4 (32 × 28), and US Letter (30 × 25). Top and bottom blank margin lines sit outside your line count, matching physical sheets in exports, proofreading PDFs, and direct embossing.'
      },
      {
        category: 'improvement',
        title: 'A Clearer, More Human What’s New Page',
        description:
          'Updates are now organized into plain-English New Features, Improvements, and Standards & Fixes with quick filters, so you can see exactly what changed without digging through technical jargon.'
      },
      {
        category: 'improvement',
        title: 'Cleaner Layout & Easier Scanning Across Dialogs',
        description:
          'We tidied up page settings, margins, and menus with clearer spacing, sharper alignment for numbers and sheet dimensions, and more generous touch targets for screen-reader and keyboard navigation.'
      }
    ]
  },
  {
    id: '2026-12-trial-catalog',
    version: '1.3',
    dateLabel: 'December 2026',
    headline: 'One-Time 1-Day Pro Trial & Expanded Global Hardware Library',
    summary:
      'New users can now explore every Pro feature immediately with a one-time full-day trial, and we added hundreds more world languages, embossers, and refreshable Braille displays.',
    entries: [
      {
        category: 'feature',
        title: 'Automatic One-Time 1-Day Pro Trial via WhatsApp',
        description:
          'When you create a new account and tap to request your free trial on WhatsApp, SBraille automatically unlocks full Pro features for 24 hours so you can test multi-page embossing, Proofreading PDFs, and custom tables firsthand.'
      },
      {
        category: 'improvement',
        title: '372 Braille Tables Across 331 Languages',
        description:
          'We expanded our built-in Liblouis language collection so transcribers worldwide can work with more scripts, contracted grades, and regional conventions right out of the box — offline included.'
      },
      {
        category: 'improvement',
        title: '260 Embossers & 70 Refreshable Braille Displays',
        description:
          'Added broader device profiles spanning 33 embosser brands and 18 refreshable Braille display brands for smoother cell-width matching and direct hardware output.'
      }
    ]
  },
  {
    id: '2026-11-urdu-arabic-precision',
    version: '1.2',
    dateLabel: 'November 2026',
    headline: 'Sharper Urdu Pakistan & Arabic Braille Accuracy',
    summary:
      'Guided directly by feedback from Urdu and Arabic Braille transcribers, we refined several subtle diacritic, contraction, and word-ending rules in Urdu Pakistan Grade 1 & Grade 2.',
    entries: [
      {
        category: 'fix',
        title: 'Distinct Arabic Vowel Marks Inside ==...== Blocks',
        description:
          'Arabic sections now clearly tell apart zabar (dot 2) from khari zabar (dot 4), zair (dots 1-5) from khari zair (dots 4-5), and paish (dots 1-3-6) from ulta paish (dots 3-4-6) — matching words like الرحمن accurately.'
      },
      {
        category: 'fix',
        title: 'Arabic Lam-Alif & Alif Hamza Corrections',
        description:
          'Updated Arabic Lam-Alif (لا) to dots 1-2-3-6, alif zabar tanween variants (اً / ًا) to dots 1-2-3, and corrected the Arabic alif hamza dot pattern to dots 3-4 in both Urdu Pakistan Grade 1 and Grade 2.'
      },
      {
        category: 'fix',
        title: 'Urdu Grade 2 Contractions & Word Endings',
        description:
          'Fixed the dots 5 + 1-2-5 contraction for words like انہیں, and updated the word-ending pattern for یاں to dots 1-3-4-5-6 followed by dots 5-6 while leaving the start and middle of words unchanged.'
      }
    ]
  },
  {
    id: '2026-10-cloud-bookmarks',
    version: '1.1',
    dateLabel: 'October 2026',
    headline: 'Cloud Document Library, Bookmarks & Smooth Offline Access',
    summary:
      'Keep your work handy wherever you go and pick up right where you left off in long books.',
    entries: [
      {
        category: 'feature',
        title: 'Personal Cloud Library & Auto-Resume Bookmarks',
        description:
          'Save drafts securely to your account and drop bookmarks anywhere in a long document so you can jump straight back to the page and line you were proofreading.'
      },
      {
        category: 'improvement',
        title: 'Reliable Offline Caching with PKT Release Timestamps',
        description:
          'SBraille keeps its translation tables, audio feedback, and interface cached on your device so you can keep working even without an internet connection, with update times shown in Pakistan Standard Time (PKT).'
      }
    ]
  }
];
