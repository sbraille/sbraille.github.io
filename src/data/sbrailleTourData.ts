export type TourLanguage = 'ur' | 'en';

export type TourDemoType =
  | 'braille-strip'
  | 'low-vision'
  | 'perkins-bell'
  | 'urdu-braille'
  | 'proofread-pdf'
  | 'direct-emboss'
  | 'market-comparison'
  | 'shortcuts-support'
  | 'highlights';

export interface TourSlideItem {
  id: string;
  index: number;
  durationSec: number;
  voiceName: string;
  voiceRoleEn: string;
  voiceRoleUr: string;
  platformTagEn: string;
  platformTagUr: string;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  highlightsEn: string[];
  highlightsUr: string[];
  narrationEn: string;
  narrationUr: string;
  speechStyleEn: string;
  speechStyleUr: string;
  imageUrl: string;
  imageAltEn?: string;
  imageAltUr?: string;
  fallbackVoiceName: string;
  demoType: TourDemoType;
}

export const TOUR_IMAGES = {
  heroStudio: '/pwa-512x512.png',
  androidMobile: '/pwa-512x512.png',
  appleVoiceover: '/pwa-512x512.png',
  windowsPerkins: '/pwa-512x512.png',
  urduProofread: '/pwa-512x512.png',
} as const;

export const SBRAILLE_TOUR_SLIDES: TourSlideItem[] = [
  {
    id: 'slide-01',
    index: 1,
    durationSec: 28,
    voiceName: 'Aoede',
    voiceRoleEn: 'Lead Host · English',
    voiceRoleUr: 'میزبان · اردو',
    platformTagEn: 'All Platforms · Offline Ready',
    platformTagUr: 'تمام ڈیوائسز · آف لائن دستیاب',
    titleEn: 'Welcome to SBraille v1.0',
    titleUr: 'ایس بریل ورژن ۱.۰ میں خوش آمدید',
    subtitleEn: 'A complete, accessible Braille workspace made for blind users, teachers, and presses.',
    subtitleUr: 'نابینا صارفین، اساتذہ اور بریل پریس کے لیے مکمل اور قابلِ رسائی ورک اسپیس۔',
    highlightsEn: [
      '372 offline Braille tables across 331 world languages',
      '260 embossers & 73 refreshable Braille displays',
      'Works on Windows, macOS, Linux, Android, iOS & Web',
    ],
    highlightsUr: [
      '۳۳۱ زبانوں میں ۳۷۲ آف لائن بریل ٹیبلز',
      '۲۶۰ ایمبوسرز اور ۷۳ بریل ڈسپلے سپورٹ',
      'ونڈوز، میک، لینکس، اینڈرائیڈ، آئی فون اور ویب پر دستیاب',
    ],
    narrationEn: 'Welcome to SBraille v1.0 — a modern, accessible Braille workspace created with care for blind users, educators, students, and Braille presses worldwide.',
    narrationUr: 'ایس بریل ورژن ۱.۰ میں خوش آمدید۔ یہ ایک جدید اور مکمل بریل ورک اسپیس ہے جو نابینا صارفین، اساتذہ، طلبہ اور بریل پریس کے لیے تیار کیا گیا ہے۔',
    speechStyleEn: 'Warm, welcoming, clear professional announcer.',
    speechStyleUr: 'پُرخلوص، واضح اور پیشہ ورانہ انداز۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    fallbackVoiceName: 'Kore',
    demoType: 'highlights',
  },
  {
    id: 'slide-02',
    index: 2,
    durationSec: 24,
    voiceName: 'Puck',
    voiceRoleEn: 'Display Specialist',
    voiceRoleUr: 'ڈسپلے ماہر',
    platformTagEn: 'USB · Serial · Bluetooth LE',
    platformTagUr: 'یو ایس بی · سیریل · بلوٹوتھ',
    titleEn: 'Live Refreshable Braille Display Strip',
    titleUr: 'براہِ راست بریل ڈسپلے پٹی',
    subtitleEn: 'Read every line effortlessly with P (previous) and N (next) navigation and live hardware sync.',
    subtitleUr: 'P اوپر اور N نیچے بٹن کے ساتھ ہر سطر آسانی سے پڑھیں اور اپنے بریل ڈسپلے سے جوڑیں۔',
    highlightsEn: [
      'Supports BrailleNote Touch Plus, Braille Sense 6, Focus, Orbit & ElBraille',
      'Built-in pin checks to inspect stuck dots',
      'Clean synchronized print and Braille readout',
    ],
    highlightsUr: [
      'بریل نوٹ ٹچ پلس، بریل سینس ۶، فوکس اور اوربٹ سپورٹ',
      'پن چیک ٹول کے ذریعے ڈاٹس کی جانچ',
      'پرنٹ اور بریل کی صاف ہم آہنگی',
    ],
    narrationEn: 'Step smoothly through any Braille page using your refreshable Braille display or the P and N keys, with crystal-clear print alignment.',
    narrationUr: 'اپنے ریفریشیبل بریل ڈسپلے یا P اور N بٹن سے ہر سطر کو آسانی سے پڑھیں اور پرنٹ کے ساتھ مکمل مطابقت پائیں۔',
    speechStyleEn: 'Friendly, crisp instructional tone.',
    speechStyleUr: 'آسان اور رہنما انداز۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    fallbackVoiceName: 'Orus',
    demoType: 'braille-strip',
  },
  {
    id: 'slide-03',
    index: 3,
    durationSec: 26,
    voiceName: 'Kore',
    voiceRoleEn: 'Accessibility Designer',
    voiceRoleUr: 'رسائی ڈیزائنر',
    platformTagEn: 'Low Vision & Screen Readers',
    platformTagUr: 'کم بینائی اور اسکرین ریڈرز',
    titleEn: 'High-Contrast Low Vision Modes',
    titleUr: 'ہائی کنٹراسٹ اور کم بینائی تھیمز',
    subtitleEn: 'Four high-contrast visual themes, scalable fonts, and zero-clutter screen reader landmarks.',
    subtitleUr: 'چار ہائی کنٹراسٹ تھیمز، بڑا فونٹ، اور اسکرین ریڈر کے لیے صاف ترتیب۔',
    highlightsEn: [
      'High-Contrast Dark, Amber on Black, Light Paper & Classic themes',
      'Adjustable font scale and bold keyboard focus outlines',
      'Tuned for JAWS, NVDA, Narrator, TalkBack & VoiceOver',
    ],
    highlightsUr: [
      'چار واضح کنٹراسٹ تھیمز',
      'فونٹ سائز اور بولڈ فوکس بارڈر کنٹرول',
      'JAWS، NVDA، Narrator، TalkBack اور VoiceOver کے مطابق',
    ],
    narrationEn: 'Choose from four comfortable high-contrast themes, adjustable text sizes, and clear focus outlines tuned for JAWS, NVDA, Narrator, TalkBack, and VoiceOver.',
    narrationUr: 'اپنی سہولت کے مطابق چار ہائی کنٹراسٹ تھیمز اور بڑے حروف منتخب کریں۔ تمام کنٹرول اسکرین ریڈرز کے لیے مکمل موزوں ہیں۔',
    speechStyleEn: 'Calm, reassuring, accessible narrator.',
    speechStyleUr: 'پُرسکون اور واضح انداز۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    fallbackVoiceName: 'Aoede',
    demoType: 'low-vision',
  },
  {
    id: 'slide-04',
    index: 4,
    durationSec: 25,
    voiceName: 'Charon',
    voiceRoleEn: 'Perkins Trainer',
    voiceRoleUr: 'پرکنز ٹرینر',
    platformTagEn: '6-Key Braille Entry',
    platformTagUr: '۶ کی بریل ٹائپنگ',
    titleEn: '6-Key Perkins Typing & Margin Bell',
    titleUr: '۶ کی پرکنز ٹائپنگ اور مارجن بیل',
    subtitleEn: 'Type directly with F-D-S and J-K-L chords, tactile sounds, and authentic line-end bell.',
    subtitleUr: 'F-D-S اور J-K-L کے ساتھ اصل پرکنز جیسی ٹائپنگ اور لائن کے آخر پر گھنٹی کی آواز۔',
    highlightsEn: [
      'Simultaneous 6-key chord detection on desktop keyboards',
      'Optional key click, paper return & margin bell sounds',
      'On-screen Perkins chord pad for phones and tablets',
    ],
    highlightsUr: [
      'ڈیسک ٹاپ کی بورڈ پر ۶ کی بیک وقت ٹائپنگ',
      'اختیاری کلک اور مارجن بیل کی آواز',
      'موبائل اور ٹیبلیٹ کے لیے آن اسکرین پرکنز پیڈ',
    ],
    narrationEn: 'Enjoy authentic Perkins-style 6-key Braille typing with tactile audio feedback and a helpful margin bell before the end of every line.',
    narrationUr: 'اپنے کی بورڈ پر F-D-S اور J-K-L کی مدد سے اصل پرکنز جیسی بریل ٹائپ کریں اور ہر سطر کے اختتام سے پہلے مارجن بیل سنیں۔',
    speechStyleEn: 'Engaging, encouraging teacher.',
    speechStyleUr: 'دلکش اور حوصلہ افزا انداز۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    fallbackVoiceName: 'Puck',
    demoType: 'perkins-bell',
  },
  {
    id: 'slide-05',
    index: 5,
    durationSec: 24,
    voiceName: 'Zephyr',
    voiceRoleEn: 'Urdu Specialist',
    voiceRoleUr: 'اردو ماہر',
    platformTagEn: 'Urdu Pakistan G1 & G2',
    platformTagUr: 'اردو پاکستان گریڈ ۱ اور ۲',
    titleEn: 'Precision Urdu & Arabic Braille',
    titleUr: 'درست اردو اور عربی بریل',
    subtitleEn: 'Accurate Urdu Pakistan contractions, right-to-left print display, and distinct Arabic vowel marks.',
    subtitleUr: 'اردو پاکستان اختصارات، دائیں سے بائیں پرنٹ، اور عربی اعراب کی درست علامات۔',
    highlightsEn: [
      'Dedicated Urdu Pakistan Grade 1 & Grade 2 tables',
      'Distinct Arabic zabar, khari zabar, zair, paish & ulta paish',
      'Right-to-left Nastaliq/Naskh font support on Windows & Web',
    ],
    highlightsUr: [
      'مکمل اردو پاکستان گریڈ ۱ اور گریڈ ۲ ٹیبلز',
      'عربی اعراب کی الگ اور درست علامات',
      'دائیں سے بائیں نستعلیق اور نسخ فونٹس',
    ],
    narrationEn: 'SBraille delivers trusted Urdu Pakistan Grade 1 and Grade 2 Braille accuracy along with distinct Arabic diacritics inside mixed-language documents.',
    narrationUr: 'ایس بریل میں اردو پاکستان گریڈ ۱ اور گریڈ ۲ کے ساتھ عربی اعراب کی درست اور معیاری منتقلی شامل ہے۔',
    speechStyleEn: 'Clear, proud linguistic specialist.',
    speechStyleUr: 'واضح اور شائستہ انداز۔',
    imageUrl: TOUR_IMAGES.urduProofread,
    fallbackVoiceName: 'Aoede',
    demoType: 'urdu-braille',
  },
  {
    id: 'slide-06',
    index: 6,
    durationSec: 24,
    voiceName: 'Leda',
    voiceRoleEn: 'Document Editor',
    voiceRoleUr: 'دستاویز ایڈیٹر',
    platformTagEn: 'PDF · DOCX · BRF · DBT',
    platformTagUr: 'پی ڈی ایف · ورڈ · بی آر ایف · ڈی بی ٹی',
    titleEn: 'Import, Proofread & Back-Translate',
    titleUr: 'درآمد، پروف ریڈنگ اور بیک ٹرانسلیشن',
    subtitleEn: 'Open Word, PDF, TXT, BRF, or DBT files, proofread side-by-side, and export clean results.',
    subtitleUr: 'ورڈ، پی ڈی ایف، بی آر ایف اور ڈی بی ٹی فائلیں کھولیں اور آسانی سے پروف ریڈ کریں۔',
    highlightsEn: [
      'Instant print-to-Braille and Braille-to-print comparison',
      'Built-in Find & Replace, Go to Line/Page & cell dot inspector',
      'Automatic page numbers, running headers & footnotes',
    ],
    highlightsUr: [
      'پرنٹ اور بریل کا فوری تقابل',
      'تلاش، تبدیلی، لائن نمبر اور ڈاٹ انسپکٹر',
      'خودکار صفحہ نمبر اور ہیڈر سپورٹ',
    ],
    narrationEn: 'Import print or Braille documents effortlessly, compare every line side-by-side, fix wording fast, and export clean BRF, DBT, Word, or PDF files.',
    narrationUr: 'پرنٹ یا بریل دستاویزات کھولیں، ساتھ ساتھ پروف ریڈنگ کریں اور صاف BRF، DBT، Word یا PDF فائلیں تیار کریں۔',
    speechStyleEn: 'Steady, practical studio narrator.',
    speechStyleUr: 'پُراثر اور عملی انداز۔',
    imageUrl: TOUR_IMAGES.urduProofread,
    fallbackVoiceName: 'Kore',
    demoType: 'proofread-pdf',
  },
  {
    id: 'slide-07',
    index: 7,
    durationSec: 26,
    voiceName: 'Orus',
    voiceRoleEn: 'Hardware Engineer',
    voiceRoleUr: 'ہارڈویئر انجینئر',
    platformTagEn: '260 Embosser Profiles',
    platformTagUr: '۲۶۰ ایمبوسر پروفائلز',
    titleEn: 'Direct Braille Embossing Control',
    titleUr: 'براہِ راست بریل ایمبوسنگ کنٹرول',
    subtitleEn: 'Send pages directly to Index, Juliet, Romeo, ViewPlus, Braillo, and thermal swell-paper printers.',
    subtitleUr: 'انڈیکس، جولیٹ، رومیو، ویو پلس اور بریلو سمیت تمام ایمبوسرز پر براہِ راست پرنٹ۔',
    highlightsEn: [
      'Odd/even manual duplex, reverse order & collated copies',
      'Serial framing presets (8N1, 7E1, 8E1, 8O1, 8N2)',
      'Safe reset & eject controls before every job',
    ],
    highlightsUr: [
      'طاق اور جفت صفحات، ریورس آرڈر اور کاپیاں',
      'سیریل فریمنگ سیٹنگز',
      'محفوظ ری سیٹ اور پیج ایجیکٹ کنٹرول',
    ],
    narrationEn: 'Emboss directly from SBraille with accurate protocol profiles for 260 Braille embossers, complete with duplex options and safe serial framing.',
    narrationUr: '۲۶۰ ایمبوسر پروفائلز کے ساتھ براہِ راست ایمبوسنگ کریں۔ طاق اور جفت صفحات اور محفوظ سیریل سیٹنگز بھی موجود ہیں۔',
    speechStyleEn: 'Confident, technical-yet-friendly guide.',
    speechStyleUr: 'معتمد اور آسان انداز۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    fallbackVoiceName: 'Charon',
    demoType: 'direct-emboss',
  },
  {
    id: 'slide-08',
    index: 8,
    durationSec: 25,
    voiceName: 'Aoede',
    voiceRoleEn: 'Tactile Artist',
    voiceRoleUr: 'ٹیکٹائل ڈیزائنر',
    platformTagEn: 'Images to Tactile Braille',
    platformTagUr: 'تصاویر سے ٹیکٹائل بریل',
    titleEn: 'Tactile Graphics & Maps Studio',
    titleUr: 'ٹیکٹائل گرافکس اور نقشے',
    subtitleEn: 'Turn classroom photos, diagrams, and maps into embossed dot outlines or swell-paper SVG.',
    subtitleUr: 'تعلیمی تصاویر اور نقشوں کو ٹیکٹائل بریل یا سویل پیپر SVG میں تبدیل کریں۔',
    highlightsEn: [
      'Outline and shading conversion modes',
      'Adjustable contrast, size & captions',
      'Exports cleanly for PIAF, Zyfuse & Tiger embossers',
    ],
    highlightsUr: [
      'آؤٹ لائن اور شیڈنگ موڈز',
      'کنٹراسٹ، سائز اور کیپشن کنٹرول',
      'PIAF، Zyfuse اور Tiger ایمبوسرز کے لیے SVG ایکسپورٹ',
    ],
    narrationEn: 'Transform maps, science diagrams, and pictures into tactile graphics with clear outlines, captions, and ready-to-print SVG files.',
    narrationUr: 'نقشے اور تعلیمی تصاویر کو واضح ٹیکٹائل گرافکس اور پرنٹ کے لیے تیار SVG فائلوں میں بدلیں۔',
    speechStyleEn: 'Creative, bright educator.',
    speechStyleUr: 'تخلیقی اور روشن انداز۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    fallbackVoiceName: 'Leda',
    demoType: 'highlights',
  },
  {
    id: 'slide-09',
    index: 9,
    durationSec: 24,
    voiceName: 'Puck',
    voiceRoleEn: 'Mobile Guide',
    voiceRoleUr: 'موبائل گائیڈ',
    platformTagEn: 'Android & BrailleNote Touch Plus',
    platformTagUr: 'اینڈرائیڈ اور بریل نوٹ ٹچ پلس',
    titleEn: 'Android, TalkBack & Notetakers',
    titleUr: 'اینڈرائیڈ، ٹاک بیک اور نوٹ ٹیکرز',
    subtitleEn: 'Carry your entire Braille workspace on Android phones, tablets, and BrailleNote Touch Plus.',
    subtitleUr: 'اپنا پورا بریل ورک اسپیس اینڈرائیڈ فون اور بریل نوٹ ٹچ پلس پر ساتھ رکھیں۔',
    highlightsEn: [
      'Touch-friendly 6-key Perkins keyboard',
      'Optimized for TalkBack & KeySoft navigation',
      'Dedicated Android APK & offline browser caching',
    ],
    highlightsUr: [
      'ٹچ کے لیے آسان ۶ کی پرکنز کی بورڈ',
      'ٹاک بیک اور کی سافٹ کے مطابق',
      'مکمل آف لائن اینڈرائیڈ ایپ سپورٹ',
    ],
    narrationEn: 'Take SBraille anywhere on Android phones, tablets, and BrailleNote Touch Plus — complete with smooth TalkBack labels and offline reliability.',
    narrationUr: 'ایس بریل کو اپنے اینڈرائیڈ فون اور بریل نوٹ ٹچ پلس پر ہر جگہ آف لائن استعمال کریں۔',
    speechStyleEn: 'Upbeat, practical guide.',
    speechStyleUr: 'پُرجوش اور آسان انداز۔',
    imageUrl: TOUR_IMAGES.androidMobile,
    fallbackVoiceName: 'Orus',
    demoType: 'highlights',
  },
  {
    id: 'slide-10',
    index: 10,
    durationSec: 24,
    voiceName: 'Kore',
    voiceRoleEn: 'Cross-Platform Host',
    voiceRoleUr: 'کراس پلیٹ فارم میزبان',
    platformTagEn: 'Windows · macOS · Linux · iOS',
    platformTagUr: 'ونڈوز · میک · لینکس · آئی فون',
    titleEn: 'Desktop Power on Windows, Mac & Linux',
    titleUr: 'ونڈوز، میک اور لینکس پر مکمل طاقت',
    subtitleEn: 'Classic menus, keyboard shortcuts, file associations, and full offline independence.',
    subtitleUr: 'کلاسک مینو، کی بورڈ شارٹ کٹس اور مکمل آف لائن کام۔',
    highlightsEn: [
      'Full File, Edit, View, Braille, Insert, Tools & Help menus',
      'Ctrl+K Command Palette & F6 region switching',
      'Open .brf, .brl, and .txt files straight from File Explorer',
    ],
    highlightsUr: [
      'مکمل کلاسک مینو بار',
      'Ctrl+K کمانڈ پیلیٹ اور F6 نیویگیشن',
      'فائل ایکسپلورر سے براہِ راست .brf، .brl اور .txt کھولیں',
    ],
    narrationEn: 'On Windows, Mac, and Linux, SBraille feels like a dedicated desktop workspace with classic menus, full keyboard control, and offline installers.',
    narrationUr: 'ونڈوز، میک اور لینکس پر ایس بریل مکمل ڈیسک ٹاپ مینو، کی بورڈ شارٹ کٹس اور آف لائن سہولت فراہم کرتا ہے۔',
    speechStyleEn: 'Clear, modern desktop narrator.',
    speechStyleUr: 'واضح اور جدید انداز۔',
    imageUrl: TOUR_IMAGES.appleVoiceover,
    fallbackVoiceName: 'Zephyr',
    demoType: 'highlights',
  },
  {
    id: 'slide-11',
    index: 11,
    durationSec: 28,
    voiceName: 'Charon',
    voiceRoleEn: 'Comparison Advisor',
    voiceRoleUr: 'موازنہ ماہر',
    platformTagEn: 'Value & Accessibility',
    platformTagUr: 'معیار اور قیمت',
    titleEn: 'Why Choose SBraille v1.0',
    titleUr: 'ایس بریل ہی کیوں؟',
    subtitleEn: 'Free forever for personal use, lower cost for organizations, and built for modern devices.',
    subtitleUr: 'ذاتی استعمال کے لیے ہمیشہ مفت اور اداروں کے لیے کم قیمت پلانز۔',
    highlightsEn: [
      'Free personal edition for everyday typing & learning',
      'Affordable Annual Pro & Pay-As-You-Go book conversion',
      'Runs on mobile, tablet, desktop & web — not desktop-only',
    ],
    highlightsUr: [
      'روزمرہ ٹائپنگ کے لیے مفت ذاتی ایڈیشن',
      'مناسب سالانہ پرو اور فی صفحہ بک کنورژن',
      'موبائل، ٹیبلیٹ، ڈیسک ٹاپ اور ویب سب پر دستیاب',
    ],
    narrationEn: 'Unlike legacy desktop-only tools, SBraille stays free forever for personal use while giving schools and presses modern multi-platform speed at a fraction of the cost.',
    narrationUr: 'دوسرے مہنگے سافٹ ویئرز کے برعکس ایس بریل ذاتی استعمال کے لیے ہمیشہ مفت ہے اور اداروں کو کم قیمت میں جدید سہولتیں دیتا ہے۔',
    speechStyleEn: 'Balanced, confident advisor.',
    speechStyleUr: 'متوازن اور اعتماد بھرا انداز۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    fallbackVoiceName: 'Orus',
    demoType: 'market-comparison',
  },
  {
    id: 'slide-12',
    index: 12,
    durationSec: 26,
    voiceName: 'Aoede',
    voiceRoleEn: 'SBraille Team',
    voiceRoleUr: 'ایس بریل ٹیم',
    platformTagEn: 'Shortcuts & Personal Support',
    platformTagUr: 'شارٹ کٹس اور رہنمائی',
    titleEn: 'Keyboard Shortcuts & Team Support',
    titleUr: 'کی بورڈ شارٹ کٹس اور مدد',
    subtitleEn: 'Press F1 anytime for shortcuts, or reach Shahid Sohail Zafar directly for guidance.',
    subtitleUr: 'کسی بھی وقت F1 دبائیں یا براہِ راست شاہد سہیل ظفر سے رابطہ کریں۔',
    highlightsEn: [
      'F1 opens Keyboard Shortcuts · F10 focuses Menus · Ctrl+K opens Command Palette',
      'Personal help via WhatsApp +92 300 5155202',
      'Visit sbraille.github.io for downloads and updates',
    ],
    highlightsUr: [
      'شارٹ کٹس کے لیے F1، مینو کے لیے F10 اور کمانڈ پیلیٹ کے لیے Ctrl+K',
      'واٹس ایپ +92 300 5155202 پر براہِ راست مدد',
      'اپ ڈیٹس کے لیے sbraille.github.io ملاحظہ کریں',
    ],
    narrationEn: 'You are never alone while using SBraille. Press F1 anytime to browse every keyboard shortcut, or contact the SBraille Team on WhatsApp for friendly personal support.',
    narrationUr: 'ایس بریل استعمال کرتے ہوئے آپ کبھی اکیلے نہیں۔ شارٹ کٹس دیکھنے کے لیے کسی بھی وقت F1 دبائیں یا مدد کے لیے واٹس ایپ پر رابطہ کریں۔',
    speechStyleEn: 'Warm, appreciative closing host.',
    speechStyleUr: 'پُرخلوص اور دعائیہ اختتامی انداز۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    fallbackVoiceName: 'Kore',
    demoType: 'shortcuts-support',
  },
];

export const TOUR_TOTAL_DURATION_SEC = SBRAILLE_TOUR_SLIDES.reduce(
  (sum, slide) => sum + slide.durationSec,
  0
);

export function getTourSlideById(slideId: string): TourSlideItem | undefined {
  return SBRAILLE_TOUR_SLIDES.find((slide) => slide.id === slideId);
}
