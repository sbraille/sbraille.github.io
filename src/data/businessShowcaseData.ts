export interface BusinessShowcaseScene {
  id: string;
  sceneNumber: number;
  durationSec: number;
  badgeUr: string;
  badgeEn: string;
  titleUr: string;
  titleEn: string;
  subtitleUr: string;
  subtitleEn: string;
  pointsUr: string[];
  pointsEn: string[];
  snapshotFile: string;
  snapshotCaptionEn: string;
  snapshotCaptionUr: string;
  insetSnapshotFile?: string;
  insetCaptionEn?: string;
  accentColor: string;
  voiceName: string;
  fallbackVoiceName: string;
  voiceStyleUr: string;
  voiceStyleEn: string;
  narrationUr: string;
  narrationEn: string;
  /** Highlight stat displayed as an executive callout on the slide */
  metricValue: string;
  metricLabelUr: string;
  metricLabelEn: string;
}

export const BUSINESS_SHOWCASE_SCENES: BusinessShowcaseScene[] = [
  {
    id: 'scene-01',
    sceneNumber: 1,
    durationSec: 30,
    badgeUr: 'تعارف • ایس بریل ۱.۰ (۵ منٹ شوکیس)',
    badgeEn: 'INTRODUCTION • SBRAILLE 1.0 (5-MIN SHOWCASE)',
    titleUr: 'ایس بریل ۱.۰ — جدید بریل ٹیکنالوجی کا نیا عالمی معیار',
    titleEn: 'SBraille 1.0 — The New Global Standard in Universal Braille',
    subtitleUr: 'ہر نقطہ، ہر ڈیوائس، ہر جگہ — ۱۸۰ سے زائد زبانیں، ۳۱۲ بریل ٹیبلز، ۲۲۰ ایمبوسرز اور ویلکم اسکرین یوزر گائیڈ کے ساتھ',
    subtitleEn: 'Every Dot. Every Device. Everywhere. — 330+ languages, 372 Braille tables, 260 embossers & Welcome Screen User Guide.',
    pointsUr: [
      'شاہد سہیل ظفر کی تخلیق — ویلکم اسکرین پر ہی مکمل اردو و انگریزی یوزر گائیڈ اور ۵ منٹ ٹور ویڈیوز',
      'بغیر پیچیدہ انسٹالیشن کے براہِ راست ویب، اینڈرائیڈ، آئی فون، آئی پیڈ، میک اور ونڈوز پر فوری دستیاب',
      '۱۸۰ سے زائد زبانوں کے ۳۱۲ بریل ٹیبلز اور ۲۲۰ ہارڈویئر ایمبوسرز کے ساتھ پرانے مہنگے سافٹ ویئرز سے کہیں آگے',
    ],
    pointsEn: [
      'Crafted by Shahid Sohail Zafar — complete Urdu & English User Guide and 5-minute tour right on the Welcome Screen',
      'Runs instantly online via browser or offline as an app on Android, iOS, Windows, and Mac',
      '330+ world languages across 372 Braille tables and 260 hardware embosser models built to outclass legacy desktop tools',
    ],
    snapshotFile: '01_home_default.png',
    snapshotCaptionEn: 'Live SBraille 1.0 Home & Welcome Workspace',
    snapshotCaptionUr: 'ایس بریل ۱.۰ کا اصل ہوم اور ویلکم انٹرفیس',
    insetSnapshotFile: '03_home_dark.png',
    insetCaptionEn: 'Gold-on-Slate High-Contrast Mode',
    accentColor: '#fbbf24',
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    voiceStyleUr:
      'Deliver in polished, charismatic, warm broadcast Urdu like a flagship global technology keynote presenter. Clear diction, confident welcoming energy, natural executive pacing.',
    voiceStyleEn:
      'Deliver in polished, charismatic, warm broadcast English like a flagship Apple or global tech keynote presenter. Crisp diction, confident welcoming energy, natural executive pacing.',
    narrationUr:
      'السلام علیکم! خوش آمدید ایس بریل ورژن ایک اعشاریہ صفر کے پانچ منٹ کے بزنس شوکیس میں۔ ہر نقطہ، ہر ڈیوائس، ہر جگہ۔ شاہد سہیل ظفر کا تیار کردہ ایس بریل اب ایک سو اسی سے زائد عالمی زبانوں کے تین سو بارہ بریل ٹیبلز، دو سو بیس ہارڈویئر ایمبوسرز، اور ویلکم اسکرین پر ہی مکمل یوزر گائیڈ کے ساتھ موبائل، کمپیوٹر اور ویب پر یکساں روانی سے چلتا ہے۔ یہ تعلیم، بینکنگ، اشاعت اور عالمی رسائی کے میدان میں ایک انقلابی پلیٹ فارم ہے۔',
    narrationEn:
      'Welcome to the five-minute business showcase of SBraille Version 1.0 — Every Dot, Every Device, Everywhere. Thoughtfully crafted by Shahid Sohail Zafar, SBraille now supports over one hundred eighty world languages across three hundred twelve Braille tables, two hundred twenty hardware embosser models, and a complete bilingual User Guide right on the Welcome Screen. Let us take a five-minute guided tour through real live screens of SBraille 1.0 and see why it is transforming global accessibility.',
    metricValue: '330+ Languages · 372 Tables',
    metricLabelUr: 'ہر ڈیوائس پر فوری دستیاب',
    metricLabelEn: 'Instant Access on Every Device',
  },
  {
    id: 'scene-02',
    sceneNumber: 2,
    durationSec: 30,
    badgeUr: 'لائیو بریل ایڈیٹر اور ۶ کلید آزادی',
    badgeEn: 'LIVE BRAILLE ENGINE & 6-KEY FREEDOM',
    titleUr: 'لائیو ۳۲ سیل ڈسپلے، مکمل اردو گریڈ ۲ (ڈاٹ ۵) اور ۶ کلید پر لامحدود صفحات',
    titleEn: 'Live 32-Cell Display, Complete Urdu Grade 2 Dot-5 & Unlimited 6-Key Pages',
    subtitleUr: 'ٹائپنگ کے عین اوپر ۳۲ سیل بریل پٹی، اردو گریڈ ۲ کے تمام ڈاٹ ۵ اختصارات اور ۶ کلید ٹائپنگ پر لامحدود صفحات',
    subtitleEn: 'Real-time 32-cell display, all Pakistan Urdu Grade 2 Dot-5 signs, and unlimited pages for 6-key manual entry.',
    pointsUr: [
      'براہِ راست ٹائپنگ کے اوپر لائیو ۳۲ سیل بریل نوٹ طرز کا ڈسپلے اور تمام ڈسپلے موڈز کھلے',
      'پاکستانی اردو گریڈ ۲ کے تمام ڈاٹ ۵ اور ڈاٹس ۴-۵-۶ اختصارات مکمل (پرو، ذریعہ، کھول، گزار، گزر، کوئی، ہیں، لیے، یوں)',
      '۶ کلید (F-D-S J-K-L) سے خود ٹائپ کردہ دستاویزات پر مفت پرسنل اکاؤنٹ میں بھی لامحدود صفحات کی سہولت',
    ],
    pointsEn: [
      'Live 32-cell refreshable Braille display anchored right above your typing area with all display modes unlocked',
      'Complete Urdu Pakistan Grade 2 Dot-5 & Dots 4-5-6 contractions (pro, zariya, khol, guzarish, guzar, koi, hain, liye, yoon)',
      'Manual 6-Key Perkins entry (F-D-S J-K-L) unlocks unlimited pages export & embossing on free Personal accounts',
    ],
    snapshotFile: '04_editor_urdu_braille.png',
    snapshotCaptionEn: 'Live Real-Time Braille Editor Workspace',
    snapshotCaptionUr: 'لائیو اردو بریل ایڈیٹر — اصل اسکرین شاٹ',
    accentColor: '#34d399',
    voiceName: 'Puck',
    fallbackVoiceName: 'Puck',
    voiceStyleUr:
      'Deliver in energetic, crisp, articulate professional male Urdu like a senior product demonstrator showcasing flagship innovation. Clear emphasis on key product strengths.',
    voiceStyleEn:
      'Deliver in energetic, crisp, articulate professional male English like a senior product specialist demonstrating flagship engineering innovation.',
    narrationUr:
      'اسکرین پر آپ ایس بریل کا اصل لائیو ایڈیٹر دیکھ رہے ہیں۔ اوپر موجود بتیس سیل بریل ڈسپلے فوراً درست بریل ترجمہ دکھاتا ہے۔ اس میں پاکستانی اردو گریڈ دو کے تمام ڈاٹ فائیو اور ڈاٹس فور فائیو سکس اختصارات—جیسے پرو، ذریعہ، کھول، گزار، گزر، کوئی، ہیں، لیے اور یوں—مکمل درستگی سے شامل ہیں۔ اور اگر آپ چھ کلیدوں کی مدد سے اپنی دستاویز خود ٹائپ کرتے ہیں تو مفت پرسنل اکاؤنٹ پر بھی لامحدود صفحات ایکسپورٹ اور ایمبوس کر سکتے ہیں۔',
    narrationEn:
      'Here you are looking at SBraille’s live editor with its integrated thirty-two-cell BrailleNote display directly above the typing area. It now features the complete official Pakistan Urdu Grade 2 Dot-5 and Dots 4-5-6 contractions—including pro, zariya, khol, guzarish, guzar, koi, hain, liye, and yoon—plus six Perkins sound packs and a five-cell margin bell. Even better, typing your document manually with six-key Perkins entry unlocks unlimited multi-page export and embossing on free Personal accounts.',
    metricValue: '32-Cell + 6-Key Unlimited',
    metricLabelUr: 'مکمل اردو گریڈ ۲ ڈاٹ ۵ اختصارات',
    metricLabelEn: 'Complete Urdu G2 + Unlimited 6-Key Pages',
  },
  {
    id: 'scene-03',
    sceneNumber: 3,
    durationSec: 30,
    badgeUr: '۱۸۰+ زبانیں · ۳۱۲ بریل ٹیبلز',
    badgeEn: '330+ WORLD LANGUAGES · 372 BRAILLE TABLES',
    titleUr: '۱۸۰ سے زائد عالمی زبانیں، ۳۱۲ بریل ٹیبلز اور کسٹم ٹیبل ایڈیٹر',
    titleEn: '180+ World Languages, 372 Braille Tables & Custom Rule Editor',
    subtitleUr: 'اردو، عربی، قرآن، یو ای بی، ریاضی، موسیقی، کمپیوٹر کوڈ اور دنیا کی تمام بڑی زبانیں ایک جگہ',
    subtitleEn: 'Unified English, Urdu, Arabic, Quranic, Nemeth Math, Braille Music, Computer Code & global A–Z languages.',
    pointsUr: [
      '۱۸۰ سے زائد عالمی زبانوں کے ۳۱۲ بریل ٹیبلز — اے سے زیڈ مکمل سرچ ایبل ڈائریکٹری کے ساتھ',
      'یو ای بی انگریزی، پاکستانی اردو گریڈ ۱ و ۲، عربی، نیمتھ ریاضی، کمپیوٹر بریل اور میوزک کی مکمل سہولت',
      'اداروں اور پبلشرز کے لیے اپنا کسٹم بریل ٹیبل (.ctb) بنانے اور ۳۱۲ بریل چارٹس دیکھنے کا نظام',
    ],
    pointsEn: [
      '330+ world languages across 372 Braille translation tables organized in a searchable A–Z directory',
      'Covers UEB English, Urdu Pakistan G1 & G2, Arabic, Quranic, Nemeth Math, Computer Braille & Music',
      'Built-in Custom Table Editor (.ctb) and 372 interactive Braille Reference Charts (Alt + J)',
    ],
    snapshotFile: '07_braille_tables_200.png',
    snapshotCaptionEn: '180+ World Languages & 372 Braille Translation Tables Directory',
    snapshotCaptionUr: '۱۸۰ سے زائد عالمی زبانوں اور ۳۱۲ بریل ٹیبلز کی لائیو ڈائریکٹری',
    accentColor: '#38bdf8',
    voiceName: 'Sulafat',
    fallbackVoiceName: 'Zephyr',
    voiceStyleUr:
      'Deliver in refined, articulate, inspiring female corporate Urdu with smooth cadence and confident clarity.',
    voiceStyleEn:
      'Deliver in refined, articulate, inspiring female executive English with smooth broadcast cadence and crisp clarity.',
    narrationUr:
      'عالمی سطح پر کام کرنے والے اداروں کو کثیر اللسانی طاقت درکار ہوتی ہے۔ ایس بریل میں اب ایک سو اسی سے زائد عالمی زبانوں کے تین سو بارہ بریل ٹیبلز شامل ہیں، جن میں پاکستانی اردو گریڈ ون اور ٹو، عربی، قرآنی رسم الخط، یونیفائیڈ انگلش بریل، نیمتھ ریاضی، بریل میوزک، اور ایشیائی، افریقی و یورپی زبانیں شامل ہیں۔ مزید یہ کہ ایس بریل کا کسٹم ٹیبل ایڈیٹر اداروں کو اپنے خصوصی بریل رولز بنانے اور محفوظ کرنے کی مکمل آزادی دیتا ہے۔',
    narrationEn:
      'Global organizations need comprehensive multilingual translation. SBraille 1.0 now supports over one hundred eighty world languages across three hundred twelve Braille tables in an instant searchable A-to-Z directory—spanning Unified English Braille, Urdu Pakistan Grade 1 and Grade 2, Arabic, Quranic notation, Nemeth Mathematics, Braille Music, and major world languages, plus a live Custom Table Editor and interactive reference charts for all three hundred twelve tables.',
    metricValue: '330+ Languages · 372 Tables',
    metricLabelUr: 'عالمی زبانیں اور کسٹم رولز',
    metricLabelEn: '180+ World Languages + Custom Rules',
  },
  {
    id: 'scene-04',
    sceneNumber: 4,
    durationSec: 30,
    badgeUr: 'ڈائریکٹ بریل ایمباسنگ • ۲۲۰ ماڈلز',
    badgeEn: 'DIRECT EMBOSSING • 260 MODELS',
    titleUr: '۲۲۰ ایمباسرز اور ۱۸ برانڈز پر براہِ راست بریل پرنٹنگ',
    titleEn: 'Direct Braille Embossing Across 260 Models & 33 Global Brands',
    subtitleUr: 'انڈیکس فین فولڈ ڈی وی ۵ بطور ڈیفالٹ — رننگ ہیڈر، فوٹر اور بغیر کسی زبردستی کی فوٹر لائن کے صاف آؤٹ پٹ',
    subtitleEn: 'Index FanFold-D V5 ready as smart default with WebUSB, WebSerial, OS Queue, LAN & clean unbranded output.',
    pointsUr: [
      '۱۸ عالمی برانڈز کے ۲۲۰ ہارڈویئر بریل ایمباسرز — انڈیکس فین فولڈ ڈی وی ۵ بطور اسمارٹ ڈیفالٹ',
      'ویب یو ایس بی، ویب سیریل، او ایس پرنٹ کیو اور نیٹ ورک لین کے ذریعے فوری ایمباسنگ',
      'کوئی زبردستی کی پروموشنل فوٹر لائن نہیں — خودکار رننگ ہیڈر، فوٹر، صفحہ نمبر اور انٹرپوائنٹ لے آؤٹ',
    ],
    pointsEn: [
      '260 embosser profiles across 33 brands — Index FanFold-D V5 pre-configured as default',
      'Direct embossing via WebUSB, WebSerial, OS Print Queue, or Network LAN with zero extra drivers',
      'Zero forced promotional footer line — automated Running Headers, Footers, and double-sided Interpoint',
    ],
    snapshotFile: '06_direct_emboss.png',
    snapshotCaptionEn: 'Direct Braille Embossing Center (260 Models / 33 Brands)',
    snapshotCaptionUr: 'ڈائریکٹ بریل ایمباسنگ سینٹر — ۲۲۰ ماڈلز',
    insetSnapshotFile: '08_running_header_footer.png',
    insetCaptionEn: 'Running Header & Footer Settings',
    accentColor: '#f59e0b',
    voiceName: 'Charon',
    fallbackVoiceName: 'Charon',
    voiceStyleUr:
      'Deliver in deep, authoritative, trustworthy executive male Urdu like an industrial engineering showcase narrator.',
    voiceStyleEn:
      'Deliver in deep, authoritative, trustworthy executive male English like a premium industrial technology showcase narrator.',
    narrationUr:
      'پیشہ ورانہ بریل پرنٹنگ اب پیچیدہ ڈرائیورز کی محتاج نہیں رہی۔ ایس بریل کے ڈائریکٹ ایمباسنگ سینٹر میں اب دنیا کے اٹھارہ معروف برانڈز کے دو سو بیس ہارڈویئر ایمباسر ماڈلز شامل ہیں، اور انڈیکس فین فولڈ ڈی وی فائیو کو بطور ڈیفالٹ مقرر کیا گیا ہے۔ یو ایس بی، سیریل پورٹ، سسٹم پرنٹر یا نیٹ ورک لین کے ذریعے ایک کلک پر کتابیں ایمباس کریں—اور ہر صفحہ بغیر کسی زبردستی کی فوٹر لائن کے عالمی اشاعتی معیار کے مطابق صاف پرنٹ ہوتا ہے۔',
    narrationEn:
      'Professional Braille production no longer depends on fragile legacy print drivers. SBraille’s Direct Embossing Center now supports two hundred twenty hardware embosser models across eighteen leading global brands—including Index Braille, Braillo, ViewPlus, Enabling Technologies, HumanWare, and Nippon Telesoft—with Index FanFold-D V5 set as the smart default. Print directly via USB, Serial, OS print queues, or LAN with running headers, footers, and clean pages free of any forced promotional footer.',
    metricValue: '260 Embossers',
    metricLabelUr: '۱۸ برانڈز • Index FanFold ڈیفالٹ',
    metricLabelEn: '33 Brands • Index FanFold Default',
  },
  {
    id: 'scene-05',
    sceneNumber: 5,
    durationSec: 30,
    badgeUr: 'بینا افراد کے لیے بے مثال آسانی',
    badgeEn: 'ZERO BRAILLE KNOWLEDGE REQUIRED',
    titleUr: 'بریل جانے بغیر بھی ہر بینا شخص بریل مواد تیار کر سکتا ہے!',
    titleEn: 'Sighted Staff Can Produce Braille Without Knowing a Single Dot!',
    subtitleUr: 'ورڈ، پی ڈی ایف یا عام متن لکھیں — پروف ریڈنگ پی ڈی ایف سے آنکھوں سے جانچیں اور پرنٹ کریں',
    subtitleEn: 'Type normally or import Word, PDF, EPUB, or TXT on any device — visually verify with Proofreading PDF.',
    pointsUr: [
      'ایسا بینا استاد، کلرک یا بینک افسر جسے بریل بالکل نہ آتی ہو، لمحوں میں بریل تیار کرے',
      'ورڈ، پی ڈی ایف، ای پب یا ٹیکسٹ فائل امپورٹ کریں اور فوری بی آر ایف یا پی ای ایف بنائیں',
      'اوورلے پروف ریڈنگ پی ڈی ایف ہر بریل نقطے کے اوپر عام حروف دکھا کر سو فیصد تصدیق دیتا ہے',
    ],
    pointsEn: [
      'Any sighted teacher, bank officer, or office clerk who knows zero Braille can compose Braille in seconds',
      'Import Word, PDF, EPUB, or TXT on mobile apps or online via web and export ready-to-print BRF or PEF',
      'Overlaid Proofreading PDF prints matching ink text above every Braille line for 100% visual verification',
    ],
    snapshotFile: '05_save_export_proofread.png',
    snapshotCaptionEn: 'Proofreading PDF, BRF, PEF & DOCX Export Hub',
    snapshotCaptionUr: 'پروف ریڈنگ پی ڈی ایف اور ایکسپورٹ سینٹر',
    insetSnapshotFile: '04_editor_urdu_braille.png',
    insetCaptionEn: 'Type Normally — Instant Braille Output',
    accentColor: '#10b981',
    voiceName: 'Zephyr',
    fallbackVoiceName: 'Zephyr',
    voiceStyleUr:
      'Deliver in bright, inspiring, crystal-clear Urdu with genuine enthusiasm highlighting a breakthrough everyday benefit.',
    voiceStyleEn:
      'Deliver in bright, enthusiastic, crystal-clear English highlighting a game-changing everyday accessibility breakthrough.',
    narrationUr:
      'ایس بریل کی سب سے بڑی کاروباری اور سماجی طاقت یہ ہے کہ اس کے لیے بریل جاننا ضروری نہیں! ایک بینا استاد، دفتر کا عملہ یا بینک افسر، جسے بریل کا ایک نقطہ بھی نہ آتا ہو، عام اردو یا انگریزی لکھے یا ورڈ اور پی ڈی ایف فائل امپورٹ کرے، ایس بریل اسے فوراً مستند بریل میں بدل دیتا ہے۔ اور اس کا پروف ریڈنگ پی ڈی ایف ہر بریل لائن کے اوپر عام متن دکھاتا ہے تاکہ بینا فرد خود آنکھوں سے تصدیق کر سکے۔',
    narrationEn:
      'Here is SBraille’s biggest game-changer for organizations worldwide: you do not need to know Braille to create Braille! Any sighted teacher, bank officer, or publisher who has never learned a single Braille dot can type normally or import Word, PDF, EPUB, or text files and produce accurate Braille instantly. Better still, SBraille’s Proofreading PDF overlays matching print letters directly above every Braille cell for effortless visual verification.',
    metricValue: 'Proofread PDF',
    metricLabelUr: 'بریل جانے بغیر درست تصدیق',
    metricLabelEn: 'Visual Verification for Sighted Teams',
  },
  {
    id: 'scene-06',
    sceneNumber: 6,
    durationSec: 30,
    badgeUr: 'اسٹارٹ اپ وزرڈ اور ۱ روزہ پرو ٹرائل',
    badgeEn: 'STARTUP WIZARD & 1-DAY PRO TRIAL',
    titleUr: 'پہلی بار سائن اِن پر اسٹارٹ اپ وزرڈ، ۱ روزہ پرو ٹرائل اور ۲۱:۱ تھیمز',
    titleEn: 'First Sign-In Startup Wizard, 1-Day Pro Trial Offer & 21:1 Themes',
    subtitleUr: 'ای میل تصدیق کے بعد خودکار سیٹ اپ وزرڈ، ریکمنڈڈ سیٹنگز اور ۱ روزہ مفت پرو ٹرائل کی دوستانہ پیشکش',
    subtitleEn: 'Automatic post-confirmation Setup Wizard with Recommended Settings and a warm 1-Day Pro Trial offer.',
    pointsUr: [
      'ای میل تصدیق کے بعد پہلی بار سائن اِن پر خودکار اسٹارٹ اپ وزرڈ مع ایک کلک "ریکمنڈڈ سیٹنگز"',
      'تھینک یو اسکرین پر شاہد سہیل ظفر کو واٹس ایپ پیغام بھیج کر ۱ دن کا مفت پرو ٹرائل حاصل کرنے کی پیشکش',
      '۲۱:۱ ہائی کنٹراسٹ تھیمز اور ذہین سیف ایگزٹ جو کام محفوظ کروا کر قدرتی آواز میں "اللہ حافظ" کہتا ہے',
    ],
    pointsEn: [
      'Automatic Startup Wizard upon first sign-in after email confirmation with one-click Recommended Settings',
      'Humanized 1-Day Pro Trial invitation on the Thank You screen via direct WhatsApp message to Shahid',
      'Ultra-crisp 21:1 Low-Vision themes and smart Safe Exit with natural rotating "Allah Hafiz" studio audio',
    ],
    snapshotFile: '02_low_vision_menu.png',
    snapshotCaptionEn: '21:1 Low-Vision Suite & Guided Startup Setup Wizard',
    snapshotCaptionUr: '۲۱:۱ ہائی کنٹراسٹ تھیمز اور اسٹارٹ اپ وزرڈ',
    insetSnapshotFile: '09_startup_wizard.png',
    insetCaptionEn: 'Startup Setup Wizard + 1-Day Pro Trial Offer',
    accentColor: '#a78bfa',
    voiceName: 'Aoede',
    fallbackVoiceName: 'Kore',
    voiceStyleUr:
      'Deliver in warm, graceful, reassuring female Urdu with smooth pacing and refined care.',
    voiceStyleEn:
      'Deliver in warm, graceful, reassuring female English with smooth executive pacing and refined polish.',
    narrationUr:
      'جب نیا صارف اپنی ای میل کی تصدیق کے بعد پہلی بار سائن اِن کرتا ہے تو ایس بریل کا اسٹارٹ اپ وزرڈ خودکار طور پر کھلتا ہے، جہاں ایک کلک سے ریکمنڈڈ سیٹنگز لگائی جا سکتی ہیں۔ کسٹمائزیشن مکمل ہونے پر تھینک یو پیغام کے ساتھ صارف کو دوستانہ پیشکش کی جاتی ہے کہ کیا آپ جانتے ہیں؟ آپ شاہد کو واٹس ایپ پر پیغام بھیج کر ایک دن کا مفت پرو ٹرائل ایکٹیویٹ کروا سکتے ہیں تاکہ ایس بریل کی مکمل صلاحیت آزما سکیں۔',
    narrationEn:
      'The moment a new user confirms their email and signs in for the first time, SBraille automatically presents the Startup Setup Wizard with a one-click Use Recommended Settings button. And right on the Thank You for Customising SBraille screen, users receive a warm, humanized invitation: Did you know you can activate a one-day Pro trial by messaging Shahid on WhatsApp so you can try SBraille at its full potential?',
    metricValue: '1-Day Pro Trial',
    metricLabelUr: 'اسٹارٹ اپ وزرڈ + ۲۱:۱ کنٹراسٹ',
    metricLabelEn: 'Guided Wizard + 21:1 Visual Comfort',
  },
  {
    id: 'scene-07',
    sceneNumber: 7,
    durationSec: 30,
    badgeUr: 'موازنہ • ایس بریل بمقابلہ ڈکسبری',
    badgeEn: 'MARKET COMPARISON • VS. DUXBURY DBT',
    titleUr: 'ایس بریل ۱.۰ بمقابلہ ڈکسبری (DBT) اور دیگر کمرشل سافٹ ویئرز',
    titleEn: 'SBraille 1.0 vs. Duxbury (DBT) & Legacy Commercial Software',
    subtitleUr: 'کم قیمت، ۳۱۲ ٹیبلز، ۲۲۰ ایمباسرز اور ہر پلیٹ فارم پر آزادی — واضح اور ناقابلِ تردید برتری',
    subtitleEn: 'Far lower cost, 372 tables, 260 embossers, and complete cross-platform freedom.',
    pointsUr: [
      'ڈکسبری (DBT) تقریباً ۶۹۵ ڈالر فی کمپیوٹر، صرف ڈیسک ٹاپ تک محدود اور ویب و موبائل سپورٹ سے محروم',
      'ایس بریل ۱.۰ ویب، موبائل اور ڈیسک ٹاپ پر چلتا ہے — ۳۱۲ ٹیبلز، ۲۲۰ ایمباسرز اور پروف ریڈنگ پی ڈی ایف کے ساتھ',
      'مکمل پاکستانی اردو گریڈ ۲ (ڈاٹ ۵)، لائیو ۳۲ سیل ڈسپلے اور ۶ کلید پر لامحدود صفحات صرف ایس بریل میں',
    ],
    pointsEn: [
      'Duxbury DBT costs ~$695+ per single desktop seat, locked to Windows/Mac with zero online web or mobile access',
      'SBraille 1.0 runs online & on every device with 372 tables, 260 embossers, and Proofreading PDF built in',
      'Delivers complete Pakistan Urdu Grade 2 Dot-5 signs, live 32-cell bar, and 6-key unlimited personal pages',
    ],
    snapshotFile: '10_market_comparison.png',
    snapshotCaptionEn: 'Live Feature-by-Feature Market Comparison Table',
    snapshotCaptionUr: 'ایس بریل بمقابلہ ڈکسبری اور دیگر سافٹ ویئرز',
    accentColor: '#f43f5e',
    voiceName: 'Fenrir',
    fallbackVoiceName: 'Fenrir',
    voiceStyleUr:
      'Deliver in bold, persuasive, sharp executive strategist male Urdu with confident contrast and clarity.',
    voiceStyleEn:
      'Deliver in bold, persuasive, sharp business strategist male English with confident competitive contrast and executive clarity.',
    narrationUr:
      'آئیے اب مارکیٹ کا حقیقت پسندانہ موازنہ کرتے ہیں۔ ڈکسبری ڈی بی ٹی کی قیمت تقریباً چھ سو پچانوے ڈالر فی لائسنس ہے اور وہ صرف ڈیسک ٹاپ تک محدود رہتا ہے۔ اس کے برعکس ایس بریل ایک اعشاریہ صفر ویب، موبائل اور کمپیوٹر ہر جگہ چلتا ہے، تین سو بارہ بریل ٹیبلز، دو سو بیس ایمباسرز، مکمل اردو گریڈ ٹو اور پروف ریڈنگ پی ڈی ایف فراہم کرتا ہے — یعنی فیچرز کہیں زیادہ اور لاگت نمایاں طور پر کم!',
    narrationEn:
      'Now let us look at the head-to-head market comparison. Legacy commercial software like Duxbury Braille Translator costs roughly six hundred ninety-five dollars per single desktop seat and remains locked to traditional computers. SBraille 1.0 shatters that barrier: it runs online and offline across every device, bundles three hundred twelve tables, two hundred twenty embossers, complete Urdu Grade 2 contractions, and proofreading PDFs—delivering far more features at a fraction of the cost.',
    metricValue: '10× Value',
    metricLabelUr: 'کم قیمت میں کئی گنا زیادہ فیچرز',
    metricLabelEn: 'Far Lower Cost, Far More Features',
  },
  {
    id: 'scene-08',
    sceneNumber: 8,
    durationSec: 30,
    badgeUr: 'صنعتی اور ادارہ جاتی استعمال',
    badgeEn: 'CROSS-INDUSTRY APPLICATIONS',
    titleUr: 'تعلیمی اداروں، بینکوں، پبلشرز اور سرکاری شعبے میں انقلابی استعمال',
    titleEn: 'Built for Education, Banking, Publishing & Public Sector Scale',
    subtitleUr: 'اسکولوں سے یونیورسٹیوں اور بینکنگ سے اشاعتی اداروں تک — ہر صنعت کے لیے تیار',
    subtitleEn: 'Empowering institutes, universities, banks, Braille presses, hospitals, and governments worldwide.',
    pointsUr: [
      'اسپیشل انسٹی ٹیوٹس، اسکولز، کالجز، یونیورسٹیز اور امتحانی بورڈز: فوری نصاب، نوٹس اور پرچے',
      'بینکس اور مالیاتی ادارے: بریل اکاؤنٹ اسٹیٹمنٹس، اے ٹی ایم و کارڈ گائیڈز اور کسٹمر نوٹسز',
      'بریل پبلشرز، پرنٹنگ پریس، اسپتال، ہوٹلز اور حکومتی ادارے: تیز رفتار عالمی معیار کی رسائی',
    ],
    pointsEn: [
      'Special Institutes, Schools, Colleges & Universities: rapid textbooks, lecture notes & exam papers',
      'Banks & Financial Services: Braille bank statements, ATM & debit card guides, and compliance notices',
      'Publishers, Braille Presses, Hospitals, Hotels & Governments: instant compliance without specialist bottlenecks',
    ],
    snapshotFile: '06_direct_emboss.png',
    snapshotCaptionEn: 'Production-Ready Direct Embossing for Institutions',
    snapshotCaptionUr: 'اداروں اور پبلشرز کے لیے براہِ راست ایمباسنگ',
    insetSnapshotFile: '05_save_export_proofread.png',
    insetCaptionEn: 'Instant Bank Statements & Exam Papers',
    accentColor: '#06b6d4',
    voiceName: 'Leda',
    fallbackVoiceName: 'Zephyr',
    voiceStyleUr:
      'Deliver in polished, intelligent, authoritative female business consultant Urdu, painting a vivid picture of institutional adoption.',
    voiceStyleEn:
      'Deliver in polished, intelligent, authoritative female corporate consultant English, clearly articulating enterprise adoption across industries.',
    narrationUr:
      'ایس بریل کا دائرہ کار بے حد وسیع ہے۔ اسپیشل ایجوکیشن انسٹی ٹیوٹس، اسکول، کالج، یونیورسٹیاں اور امتحانی بورڈز اب چند منٹوں میں نصابی کتابیں اور امتحانی پرچے بریل میں تیار کر سکتے ہیں۔ بینکس اپنے نابینا صارفین کو بینک اسٹیٹمنٹس، ڈیبٹ کارڈ اور اے ٹی ایم گائیڈز باآسانی بریل میں فراہم کر سکتے ہیں۔ اسی طرح پبلشرز، بریل پریس، اسپتال اور سرکاری محکمے بغیر بھاری تکنیکی عملے کے عالمی ایکسیسیبلٹی قوانین پر پورا اتر سکتے ہیں۔',
    narrationEn:
      'The real-world industry reach of SBraille 1.0 is extraordinary. Special education institutes, schools, colleges, universities, and examination boards can produce Braille textbooks and exam papers in minutes. Banks and financial institutions can deliver accessible account statements, ATM guides, and regulatory notices straight to blind customers. And Braille presses, hospitals, hotels, and government agencies can meet global accessibility mandates effortlessly.',
    metricValue: '7+ Industries',
    metricLabelUr: 'تعلیم، بینکنگ، پبلشنگ اور گورنمنٹ',
    metricLabelEn: 'Education, Banking, Publishing & Gov',
  },
  {
    id: 'scene-09',
    sceneNumber: 9,
    durationSec: 30,
    badgeUr: 'بزنس ماڈل اور پرسنل اکاؤنٹ کی آزادی',
    badgeEn: 'BUSINESS MODEL & PERSONAL TIER FREEDOM',
    titleUr: 'ذاتی استعمال کے لیے ہمیشہ مفت — اور کمرشل لائسنسنگ کا شاندار بزنس ماڈل',
    titleEn: 'Free Forever for Personal Use — High-ROI Commercial Licensing',
    subtitleUr: '۶ کلید ٹائپنگ پر لامحدود صفحات، امپورٹڈ فائلز میں اپنی پسند کا ۱ صفحہ فی کوشش، اور کم لاگت پرو لائسنس',
    subtitleEn: 'Unlimited pages for 6-key typing, 1 page of choice per attempt for imported files, and low-cost Pro licensing.',
    pointsUr: [
      'ذاتی استعمال (Personal Use) ہمیشہ مفت: ۶ کلید ٹائپنگ پر لامحدود صفحات، یا امپورٹڈ فائلز میں ہر بار اپنی پسند کا ۱ صفحہ (دن میں لامحدود بار)',
      'تمام ڈسپلے موڈز کھلے ہیں، کوئی زبردستی کی فوٹر لائن نہیں، اور ایڈمن پینل سے کسی بھی فیچر یا پرو ٹرائل کی فوری ایکٹیویشن',
      'کمرشل اور ادارہ جاتی لائسنس (Pro & Enterprise): مارکیٹ کے مقابلے میں نہایت کم قیمت، بے پناہ فیچرز',
    ],
    pointsEn: [
      'Free Forever Personal Use: Unlimited pages for 6-key manual entry, or 1 page of choice per attempt for imported files (no daily limit)',
      'All display modes unlocked, zero forced footer line, and flexible timed Pro feature grants via the Admin Panel',
      'Professional & Enterprise Licenses cost far less than legacy competitors while packing 372 tables & 260 embossers',
    ],
    snapshotFile: '10_market_comparison.png',
    snapshotCaptionEn: 'Free Forever Personal Tier + Affordable Institutional Licensing',
    snapshotCaptionUr: 'فری پرسنل پلان اور کم لاگت کمرشل لائسنس ماڈل',
    insetSnapshotFile: '07_braille_tables_200.png',
    insetCaptionEn: 'Global Multi-Language Scale (372 Tables)',
    accentColor: '#eab308',
    voiceName: 'Orus',
    fallbackVoiceName: 'Charon',
    voiceStyleUr:
      'Deliver in commanding, credible, visionary executive investor-pitch male Urdu with persuasive clarity on ROI and scale.',
    voiceStyleEn:
      'Deliver in commanding, credible, visionary investor-pitch male English with strong commercial authority on pricing, scale, and ROI.',
    narrationUr:
      'ایس بریل کا بزنس ماڈل اس کی اصل کامیابی کی ضمانت ہے۔ ذاتی استعمال کے لیے ایس بریل ہمیشہ بالکل مفت ہے: چھ کلید سے خود ٹائپ کردہ دستاویزات کے لامحدود صفحات ایکسپورٹ اور ایمبوس کریں، یا امپورٹ کی گئی فائلز میں ہر کوشش میں اپنی پسند کا کوئی بھی ایک صفحہ دن میں جتنی بار چاہیں پرنٹ کریں۔ جبکہ تعلیمی، بینکنگ اور کمرشل اداروں کے لیے پرو لائسنس دیگر تمام سافٹ ویئرز سے کہیں کم قیمت پر سب سے زیادہ فیچرز فراہم کرتا ہے۔',
    narrationEn:
      'What truly sets SBraille apart as a winning business model is its generous two-tier strategy. SBraille remains free forever for personal use—with all display modes unlocked, unlimited pages for documents typed manually using six-key entry, and one page of your choice per attempt for imported files with unlimited attempts per day. Meanwhile, Pro and institutional licenses for schools, banks, and publishers are priced dramatically lower than any competitor.',
    metricValue: 'Free Personal + Pro',
    metricLabelUr: 'کم لاگت کمرشل اور ادارہ جاتی لائسنس',
    metricLabelEn: 'Generous Free Tier & Low-Cost Pro',
  },
  {
    id: 'scene-10',
    sceneNumber: 10,
    durationSec: 30,
    badgeUr: 'شراکت اور رابطہ',
    badgeEn: 'PARTNER WITH SBRAILLE 1.0',
    titleUr: 'آج ہی ایس بریل ۱.۰ کے ساتھ جڑیں — ۱ روزہ پرو ٹرائل اور کمرشل لائسنسنگ',
    titleEn: 'Partner With SBraille 1.0 — 1-Day Pro Trial & Enterprise Licensing',
    subtitleUr: '۱ روزہ پرو ٹرائل، لائسنسنگ اور ادارہ جاتی شراکت کے لیے شاہد سہیل ظفر سے براہِ راست واٹس ایپ پر رابطہ کریں',
    subtitleEn: 'Message founder Shahid Sohail Zafar on WhatsApp for your 1-Day Pro Trial, licensing & enterprise partnerships.',
    pointsUr: [
      'ایک دن کا مفت پرو ٹرائل، ادارہ جاتی لائسنس اور کاروباری شراکت داری کے لیے خوش آمدید',
      'بانی و تخلیق کار: شاہد سہیل ظفر — فون و واٹس ایپ: 5155202 300 92+',
      'ای میل: rjssz@live.com — ہر نقطہ، ہر ڈیوائس، ہر جگہ',
    ],
    pointsEn: [
      'Open for 1-Day Full Pro Trial activations, institutional licensing, banking & university deployments',
      'Founder & Creator: Shahid Sohail Zafar — Phone & WhatsApp: +92 300 5155202',
      'Direct Email: rjssz@live.com — Every Dot. Every Device. Everywhere.',
    ],
    snapshotFile: '01_home_default.png',
    snapshotCaptionEn: 'SBraille v1.0 — Crafted by Shahid Sohail Zafar',
    snapshotCaptionUr: 'ایس بریل ۱.۰ — شاہد سہیل ظفر',
    insetSnapshotFile: '11_safe_exit_check.png',
    insetCaptionEn: 'Thoughtful Accessibility in Every Detail',
    accentColor: '#fbbf24',
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    voiceStyleUr:
      'Deliver in warm, dignified, inspiring closing keynote female Urdu with sincere gratitude and a graceful "Allah Hafiz" ending.',
    voiceStyleEn:
      'Deliver in warm, dignified, inspiring closing keynote female English with sincere gratitude and a graceful, memorable sign-off.',
    narrationUr:
      'ایس بریل ورژن ایک اعشاریہ صفر ایک روشن، خودمختار اور قابلِ رسائی مستقبل کا وژن ہے۔ چاہے آپ ایک دن کا مفت پرو ٹرائل ایکٹیویٹ کروانا چاہیں یا کسی تعلیمی ادارے، بینک یا پبلشنگ ہاؤس کے لیے کمرشل لائسنس چاہیں، تخلیق کار شاہد سہیل ظفر سے واٹس ایپ نمبر پلس نائن ٹو، تھری زیرو زیرو، فائیو ون فائیو، فائیو ٹو زیرو ٹو، یا ای میل rjssz@live.com پر براہِ راست رابطہ کریں۔ آپ کے وقت کا بے حد شکریہ۔ اللہ حافظ!',
    narrationEn:
      'SBraille Version 1.0 is a global vision where accessibility is universal, effortless, and affordable for every institution and individual. Whether you would like to activate a one-day Pro trial or deploy enterprise licensing for a university, bank, or publishing house, contact founder Shahid Sohail Zafar directly on WhatsApp at plus nine two, three zero zero, five one five, five two zero two, or by email at rjssz@live.com. Thank you for watching, and Allah Hafiz!',
    metricValue: '+92 300 5155202',
    metricLabelUr: 'rjssz@live.com • شاہد سہیل ظفر',
    metricLabelEn: 'rjssz@live.com • Shahid Sohail Zafar',
  },
];

export const BUSINESS_SHOWCASE_TOTAL_DURATION_SEC = BUSINESS_SHOWCASE_SCENES.reduce(
  (sum, s) => sum + s.durationSec,
  0
);

export function getBusinessShowcaseSceneById(sceneId: string): BusinessShowcaseScene | undefined {
  return BUSINESS_SHOWCASE_SCENES.find((s) => s.id === sceneId);
}
