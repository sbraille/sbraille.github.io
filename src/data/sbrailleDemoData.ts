export type DemoLanguage = 'ur' | 'en';

export type DemoActionVisual =
  | 'intro-unique-features'
  | 'unified-start-windows'
  | 'desktop-nvda-typing'
  | 'android-talkback-perkins'
  | 'macos-linux-display'
  | 'ios-web-offline'
  | 'urdu-mixed-translation'
  | 'export-sbraille-library'
  | 'embosser-duplex-index'
  | 'plans-pricing-studio'
  | 'all-platforms-closing';

export interface DemoSceneItem {
  id: string;
  index: number;
  voiceName: string;
  fallbackVoiceName: string;
  voiceGender: 'female' | 'male';
  voiceRoleEn: string;
  voiceRoleUr: string;
  platformBadgeEn: string;
  platformBadgeUr: string;
  titleEn: string;
  titleUr: string;
  captionEn: string;
  captionUr: string;
  narrationEn: string;
  narrationUr: string;
  speechStyleEn: string;
  speechStyleUr: string;
  actionType: DemoActionVisual;
  sfxProfile:
    | 'intro-chime'
    | 'ui-ticks'
    | 'perkins-bell'
    | 'touch-chords'
    | 'display-ripple'
    | 'offline-ping'
    | 'urdu-shimmer'
    | 'save-chime'
    | 'embosser-feed'
    | 'pricing-chime'
    | 'closing-swell';
  accentHex: string;
  estimatedSec: number;
}

export const DEMO_VIDEO_FILES = {
  en: 'SBraille_v1_Complete_Studio_English_v4.mp4',
  ur: 'SBraille_v1_Complete_Studio_Urdu_v4.mp4',
} as const;

export const SBRAILLE_DOWNLOAD_SITE = 'sbraille.github.io';
export const SBRAILLE_CONTACT_WHATSAPP = '+92 300 5155202';
export const SBRAILLE_CONTACT_EMAIL = 'rjssz@live.com';

export const SBRAILLE_DEMO_SCENES: DemoSceneItem[] = [
  {
    id: 'demo-01',
    index: 1,
    voiceName: 'Kore',
    fallbackVoiceName: 'Aoede',
    voiceGender: 'female',
    voiceRoleEn: 'Studio Host · Kore',
    voiceRoleUr: 'میزبان · کورے',
    platformBadgeEn: 'Official Studio Introduction',
    platformBadgeUr: 'باقاعدہ اسٹوڈیو تعارف',
    titleEn: 'Welcome to SBraille v1.0 — Built Braille-First',
    titleUr: 'ایس بریل ۱.۰ میں خوش آمدید — نابینا صارفین کے لیے منفرد',
    captionEn: 'Zero double-speaking, tactile graphics, 372 offline tables, 260 embossers & 73 displays.',
    captionUr: 'اسکرین ریڈر سے کوئی ڈبل آواز نہیں، ٹیکٹائل گرافکس، ۳۷۲ آف لائن ٹیبلز اور ۲۶۰ ایمبوسرز۔',
    narrationEn:
      'Welcome to SBraille version one, thoughtfully crafted by Shahid Sohail Zafar for blind users, students, educators, and Braille presses worldwide. What makes SBraille truly unique? It is built Braille-first with zero double-speaking alongside your screen reader, rotating natural welcome and Allah Hafiz farewell voices, three hundred seventy-two offline Braille tables, two hundred sixty embosser profiles, and complete offline independence.',
    narrationUr:
      'ایس بریل ورژن ایک میں خوش آمدید، جسے شاہد سہیل ظفر نے نابینا صارفین، طلبہ، اساتذہ اور بریل پریس کے لیے بڑی محبت اور توجہ سے تیار کیا ہے۔ ایس بریل کو کیا چیز سب سے منفرد بناتی ہے؟ یہ بریل فرسٹ سوچ پر بنا ہے، اسکرین ریڈر کے ساتھ کبھی ڈبل آواز نہیں دیتا، ہر بار نئی قدرتی خوش آمدید اور اللہ حافظ آواز سناتا ہے، اور اس میں تین سو بہتر آف لائن بریل ٹیبلز اور دو سو ساٹھ ایمبوسر پروفائلز شامل ہیں۔',
    speechStyleEn: 'Warm, inspiring, polished broadcast studio host opening a flagship product showcase.',
    speechStyleUr: 'پُرخلوص، باوقار اور متاثر کن اسٹوڈیو میزبان کا انداز۔',
    actionType: 'intro-unique-features',
    sfxProfile: 'intro-chime',
    accentHex: '#F59E0B',
    estimatedSec: 21,
  },
  {
    id: 'demo-02',
    index: 2,
    voiceName: 'Charon',
    fallbackVoiceName: 'Orus',
    voiceGender: 'male',
    voiceRoleEn: 'Accessibility · Charon',
    voiceRoleUr: 'رسائی ماہر · کیرون',
    platformBadgeEn: 'Unified Start Menu · Low Vision',
    platformBadgeUr: 'یکساں اسٹارٹ مینو · کم بینائی',
    titleEn: 'One Unified Start Menu for Effortless Focus',
    titleUr: 'ایک سادہ اور یکساں اسٹارٹ مینو',
    captionEn: 'Arrow keys move smoothly through a single clear menu — zero clutter, plus 4 high-contrast themes.',
    captionUr: 'تیر کے بٹن سے ایک ہی صاف مینو میں آسانی سے آگے بڑھیں، بغیر کسی الجھن کے۔',
    narrationEn:
      'From the very first second, SBraille feels calm and clear. Instead of confusing duplicate menus, one unified Start Menu lets you move smoothly with arrow keys to start a document, open a file, adjust settings, or launch the guide — paired with four comfortable high-contrast themes.',
    narrationUr:
      'پہلے ہی لمحے سے ایس بریل پرسکون اور واضح محسوس ہوتا ہے۔ الجھانے والے کئی مینوز کے بجائے اب ایک ہی یکساں اسٹارٹ مینو ہے جہاں تیر کے بٹن سے نئی دستاویز شروع کریں، فائل کھولیں یا سیٹنگز دیکھیں۔ ساتھ ہی کم بینائی کے لیے چار ہائی کنٹراسٹ تھیمز بھی موجود ہیں۔',
    speechStyleEn: 'Calm, confident, reassuring male narrator.',
    speechStyleUr: 'پُرسکون، واضح اور پُراعتماد انداز۔',
    actionType: 'unified-start-windows',
    sfxProfile: 'ui-ticks',
    accentHex: '#38BDF8',
    estimatedSec: 17,
  },
  {
    id: 'demo-03',
    index: 3,
    voiceName: 'Aoede',
    fallbackVoiceName: 'Zephyr',
    voiceGender: 'female',
    voiceRoleEn: 'Windows Demo · Aoede',
    voiceRoleUr: 'ونڈوز ڈیمو · آئوڈے',
    platformBadgeEn: 'Windows PC · NVDA / JAWS / Narrator',
    platformBadgeUr: 'ونڈوز کمپیوٹر · این وی ڈی اے / جاز',
    titleEn: 'SBraille on Windows — Cell 1 & Margin Bell',
    titleUr: 'ونڈوز پر ایس بریل — سیل ۱ اور مارجن بیل',
    captionEn: 'Flush-left Braille lines starting at Cell 1, header & page# OFF by default, and authentic 5-cell bell.',
    captionUr: 'ہر سطر پہلے سیل سے شروع، ہیڈر اور صفحہ نمبر بند، اور اصل ۵ سیل مارجن بیل۔',
    narrationEn:
      'On Windows with NVDA, JAWS, or Narrator, enjoy classic menus, keyboard shortcuts, and authentic Perkins typing complete with tactile clicks and a five-cell margin bell. Every line starts cleanly at cell one with zero leading blank cells, and header and page numbers stay off by default so all twenty-eight lines hold your text.',
    narrationUr:
      'ونڈوز پر این وی ڈی اے، جاز یا نیریٹر کے ساتھ کلاسک مینو، کی بورڈ شارٹ کٹس اور اصل پرکنز ٹائپنگ کا لطف اٹھائیں، کلک کی آواز اور ۵ سیل مارجن بیل کے ساتھ۔ اب ہر سطر پہلے سیل سے شروع ہوتی ہے اور ہیڈر بند ہونے سے تمام ۲۸ سطریں آپ کی تحریر کے لیے صاف ملتی ہیں۔',
    speechStyleEn: 'Crisp, upbeat, engaging female desktop presenter.',
    speechStyleUr: 'واضح، پُرجوش اور آسان انداز۔',
    actionType: 'desktop-nvda-typing',
    sfxProfile: 'perkins-bell',
    accentHex: '#34D399',
    estimatedSec: 19,
  },
  {
    id: 'demo-04',
    index: 4,
    voiceName: 'Fenrir',
    fallbackVoiceName: 'Puck',
    voiceGender: 'male',
    voiceRoleEn: 'Android Demo · Fenrir',
    voiceRoleUr: 'اینڈرائیڈ ڈیمو · فینریر',
    platformBadgeEn: 'Android · TalkBack · BrailleNote Touch Plus',
    platformBadgeUr: 'اینڈرائیڈ · ٹاک بیک · بریل نوٹ ٹچ پلس',
    titleEn: 'SBraille on Android & TalkBack',
    titleUr: 'اینڈرائیڈ فون اور ٹاک بیک پر عملی مظاہرہ',
    captionEn: 'Direct home shortcut, clear first-launch permissions, and touch 6-key Perkins pad offline.',
    captionUr: 'براہِ راست شارٹ کٹ، پہلی بار ضروری اجازت اور ۶ کی پرکنز ٹچ پیڈ۔',
    narrationEn:
      'On Android phones, tablets, and BrailleNote Touch Plus, SBraille installs with a direct home shortcut and asks for required storage and Bluetooth permissions right on first launch. TalkBack navigates every control effortlessly, while the on-screen six-key Perkins pad lets you type Braille chords anywhere offline.',
    narrationUr:
      'اینڈرائیڈ فون، ٹیبلیٹ اور بریل نوٹ ٹچ پلس پر ایس بریل براہِ راست شارٹ کٹ کے ساتھ انسٹال ہوتا ہے اور پہلی بار کھلنے پر ضروری اجازت مانگتا ہے۔ ٹاک بیک کے ساتھ ہر بٹن آسانی سے کام کرتا ہے اور اسکرین کے ۶ کی پرکنز پیڈ سے کہیں بھی آف لائن لکھیں۔',
    speechStyleEn: 'Energetic, friendly, articulate male guide.',
    speechStyleUr: 'پُراثر، دوستانہ اور واضح انداز۔',
    actionType: 'android-talkback-perkins',
    sfxProfile: 'touch-chords',
    accentHex: '#22D3EE',
    estimatedSec: 19,
  },
  {
    id: 'demo-05',
    index: 5,
    voiceName: 'Zephyr',
    fallbackVoiceName: 'Kore',
    voiceGender: 'female',
    voiceRoleEn: 'Mac & Linux · Zephyr',
    voiceRoleUr: 'میک اور لینکس · زیفر',
    platformBadgeEn: 'macOS & Linux · VoiceOver / Orca',
    platformBadgeUr: 'میک اور لینکس · وائس اوور / اورکا',
    titleEn: 'macOS, Linux & Refreshable Displays',
    titleUr: 'میک، لینکس اور ریفریشیبل بریل ڈسپلے',
    captionEn: 'Dedicated desktop packages, USB/Bluetooth display sync, P/N stepping, and Ctrl+Enter page breaks.',
    captionUr: 'یو ایس بی اور بلوٹوتھ بریل ڈسپلے، P اور N نیویگیشن اور Ctrl+Enter نیا صفحہ۔',
    narrationEn:
      'On macOS with VoiceOver and Linux with Orca, SBraille gives you the exact same clean workspace and keyboard speed. Connect any of seventy-three refreshable Braille displays — like Focus, Orbit, or Braille Sense — step lines with P and N, and press Control Enter anytime for a manual page break.',
    narrationUr:
      'میک پر وائس اوور اور لینکس پر اورکا کے ساتھ آپ کو وہی تیز اور صاف ورک اسپیس ملتا ہے۔ ۷۳ ریفریشیبل بریل ڈسپلے، جیسے فوکس، اوربٹ یا بریل سینس، کو جوڑیں، P اور N سے سطریں پڑھیں، اور کنٹرول اینٹر سے نیا صفحہ شروع کریں۔',
    speechStyleEn: 'Smooth, reassuring, modern female narrator.',
    speechStyleUr: 'نرم، جدید اور پُرسکون انداز۔',
    actionType: 'macos-linux-display',
    sfxProfile: 'display-ripple',
    accentHex: '#A78BFA',
    estimatedSec: 19,
  },
  {
    id: 'demo-06',
    index: 6,
    voiceName: 'Puck',
    fallbackVoiceName: 'Charon',
    voiceGender: 'male',
    voiceRoleEn: 'iOS & Web · Puck',
    voiceRoleUr: 'آئی فون اور ویب · پک',
    platformBadgeEn: 'iPhone · iPad · Web Browser (Online & Offline)',
    platformBadgeUr: 'آئی فون · آئی پیڈ · ویب (آن لائن اور آف لائن)',
    titleEn: 'iPhone, iPad & Web — Online & Offline',
    titleUr: 'آئی فون، آئی پیڈ اور ویب — ہر جگہ آف لائن',
    captionEn: 'Installable web app runs smoothly online or in Airplane Mode — documents, audio & videos cached.',
    captionUr: 'ویب ایپ آن لائن اور آف لائن دونوں طرح کام کرتی ہے، دستاویزات اور ویڈیوز کے ساتھ۔',
    narrationEn:
      'Using an iPhone, iPad, or any modern browser? Open SBraille instantly on the web or install it to your home screen with VoiceOver support. Everything — including your documents, Braille tables, welcome audio, and these demonstration videos — works reliably both online and completely offline.',
    narrationUr:
      'چاہے آئی فون ہو، آئی پیڈ ہو یا کوئی بھی ویب براؤزر، ایس بریل فوراً کھل جاتا ہے اور ہوم اسکرین پر انسٹال ہو کر وائس اوور کے ساتھ بہترین کام کرتا ہے۔ آپ کی فائلیں، بریل ٹیبلز، آوازیں اور یہ ڈیمو ویڈیوز آن لائن اور مکمل آف لائن دونوں حالتوں میں کام کرتی ہیں۔',
    speechStyleEn: 'Bright, enthusiastic, trustworthy male host.',
    speechStyleUr: 'روشن، پُراعتماد اور دوستانہ انداز۔',
    actionType: 'ios-web-offline',
    sfxProfile: 'offline-ping',
    accentHex: '#60A5FA',
    estimatedSec: 18,
  },
  {
    id: 'demo-07',
    index: 7,
    voiceName: 'Leda',
    fallbackVoiceName: 'Aoede',
    voiceGender: 'female',
    voiceRoleEn: 'Languages · Leda',
    voiceRoleUr: 'زبانوں کی ماہر · لیڈا',
    platformBadgeEn: '331 Languages · 372 Offline Braille Tables',
    platformBadgeUr: '۳۳۱ زبانیں · ۳۷۲ آف لائن ٹیبلز',
    titleEn: 'Pakistan Urdu Grade 2 & Arabic Precision',
    titleUr: 'پاکستان اردو گریڈ ۲ اور عربی اعراب',
    captionEn: 'Verified Dot-5 Urdu contractions, right-to-left Nastaleeq display & mixed English in one document.',
    captionUr: 'درست ڈاٹ ۵ اختصارات، دائیں سے بائیں نستعلیق اور مخلوط انگریزی ایک ہی فائل میں۔',
    narrationEn:
      'SBraille leads in multilingual accuracy with three hundred seventy-two offline tables across three hundred thirty-one languages. Experience verified Pakistan Urdu Grade Two Dot-five contractions, distinct Arabic vowel marks, right-to-left print display, and seamless mixed English in one clean file.',
    narrationUr:
      'ایس بریل تین سو اکتیس زبانوں اور تین سو بہتر آف لائن ٹیبلز کے ساتھ عالمی معیار کی درستگی پیش کرتا ہے۔ اردو پاکستان گریڈ دو، ڈاٹ پانچ اختصارات، عربی اعراب، دائیں سے بائیں نستعلیق اور مخلوط انگریزی سب ایک ہی دستاویز میں بالکل درست منتقل ہوتے ہیں۔',
    speechStyleEn: 'Refined, respectful, proud linguistic specialist.',
    speechStyleUr: 'شائستہ، باوقار اور واضح انداز۔',
    actionType: 'urdu-mixed-translation',
    sfxProfile: 'urdu-shimmer',
    accentHex: '#C084FC',
    estimatedSec: 19,
  },
  {
    id: 'demo-08',
    index: 8,
    voiceName: 'Orus',
    fallbackVoiceName: 'Fenrir',
    voiceGender: 'male',
    voiceRoleEn: 'File Safety · Orus',
    voiceRoleUr: 'فائل سیفٹی · اورس',
    platformBadgeEn: 'Dedicated SBraille Library Folder',
    platformBadgeUr: 'مخصوص ایس بریل لائبریری فولڈر',
    titleEn: 'Direct Save — PDF, BRF, DBT & Tactile SVG',
    titleUr: 'ایس بریل لائبریری — پی ڈی ایف، بی آر ایف، ڈی بی ٹی اور گرافکس',
    captionEn: 'Every export & tactile SVG diagram saves straight to SBraille Library — never opens inline.',
    captionUr: 'پروف ریڈنگ پی ڈی ایف، بی آر ایف، ڈی بی ٹی اور ٹیکٹائل ایس وی جی سیدھے فولڈر میں محفوظ۔',
    narrationEn:
      'Your files always stay neatly organized on your device inside a dedicated SBraille Library folder — in Documents on desktop and Downloads on Android. Proofreading PDF, BRF, and DBT exports save straight to disk without opening inside the app, while live working drafts stay protected in the Temp folder.',
    narrationUr:
      'آپ کی تمام فائلیں ڈیوائس کے مخصوص ایس بریل لائبریری فولڈر میں محفوظ رہتی ہیں — کمپیوٹر پر ڈاکیومنٹس اور اینڈرائیڈ پر ڈاؤن لوڈز میں۔ پروف ریڈنگ پی ڈی ایف ایپ میں کھلنے کے بجائے براہِ راست محفوظ ہوتی ہے اور جاری کام عارضی ٹمپ فولڈر میں محفوظ رہتا ہے۔',
    speechStyleEn: 'Clear, grounded, reassuring male studio announcer.',
    speechStyleUr: 'مطمئن، واضح اور عملی انداز۔',
    actionType: 'export-sbraille-library',
    sfxProfile: 'save-chime',
    accentHex: '#FB923C',
    estimatedSec: 19,
  },
  {
    id: 'demo-09',
    index: 9,
    voiceName: 'Kore',
    fallbackVoiceName: 'Zephyr',
    voiceGender: 'female',
    voiceRoleEn: 'Embossing · Kore',
    voiceRoleUr: 'ایمبوسنگ ماہر · کورے',
    platformBadgeEn: '260 Embossers · Index FanFold-D V5',
    platformBadgeUr: '۲۶۰ ایمبوسرز · انڈیکس فین فولڈ ڈی وی ۵',
    titleEn: 'Direct Braille Embossing Control',
    titleUr: 'براہِ راست بریل ایمبوسنگ کنٹرول',
    captionEn: 'Defaults to Index FanFold-D V5 — Double-Sided for Pro, Single-Sided for Free, Perkins Unlimited Free.',
    captionUr: 'پرو میں ڈبل سائیڈڈ، مفت ایڈیشن میں سنگل سائیڈڈ اور پرکنز ۶ کی ہمیشہ لامحدود مفت۔',
    narrationEn:
      'Send crisp books directly to two hundred sixty Braille embosser profiles, defaulting to Index FanFold-D V5. Pro accounts default to double-sided interpoint embossing, while the free personal edition defaults to single-sided — and manual six-key Perkins pages stay unlimited and free forever.',
    narrationUr:
      'دو سو ساٹھ ایمبوسر پروفائلز کے ساتھ براہِ راست کتابیں ایمبوس کریں، انڈیکس فین فولڈ ڈی وی ۵ ڈیفالٹ کے ساتھ۔ پرو میں ڈبل سائیڈڈ اور مفت ذاتی ایڈیشن میں سنگل سائیڈڈ ڈیفالٹ ہے، جبکہ پرکنز ۶ کی سے خود ٹائپ کیے گئے صفحات ہمیشہ لامحدود اور مفت ہیں۔',
    speechStyleEn: 'Confident, polished, friendly female narrator.',
    speechStyleUr: 'معتمد، واضح اور شائستہ انداز۔',
    actionType: 'embosser-duplex-index',
    sfxProfile: 'embosser-feed',
    accentHex: '#F472B6',
    estimatedSec: 19,
  },
  {
    id: 'demo-10',
    index: 10,
    voiceName: 'Charon',
    fallbackVoiceName: 'Puck',
    voiceGender: 'male',
    voiceRoleEn: 'Plans & Value · Charon',
    voiceRoleUr: 'پلانز اور قیمت · کیرون',
    platformBadgeEn: 'Free · Annual Pro · Pay-As-You-Go',
    platformBadgeUr: 'مفت · سالانہ پرو · فی صفحہ پلان',
    titleEn: 'Simple Plans: Free, Pro & Pay-As-You-Go',
    titleUr: 'آسان پلانز: ذاتی مفت، پرو اور پے ایز یو گو',
    captionEn: 'Free Personal forever · Pro PKR 50k–150k/yr (50% off renewals) · Pay-As-You-Go Rs. 10–20/page.',
    captionUr: 'ذاتی مفت ہمیشہ · پرو ۵۰ ہزار تا ۱.۵ لاکھ سالانہ (تجدید آدھی قیمت) · فی صفحہ ۱۰ سے ۲۰ روپے۔',
    narrationEn:
      'Choose the plan that fits your work. The Personal Free edition is free forever for everyday typing, learning, and unlimited Perkins pages. For heavy production, Annual Pro plans offer Personal Pro at fifty thousand rupees per year, NGO Plan at one hundred thousand, and Commercial Market at one hundred fifty thousand — with extra seats and renewals always fifty percent off, plus a free one-day Pro trial. Need just a few books? Try Pay-As-You-Go conversion: ten rupees per page for editable Word, and twenty rupees per page for BRF or DBT, delivered in under three days.',
    narrationUr:
      'اپنی ضرورت کے مطابق آسان پلان منتخب کریں۔ ذاتی مفت ایڈیشن روزمرہ ٹائپنگ اور لامحدود پرکنز صفحات کے لیے ہمیشہ مفت ہے۔ بڑے کام کے لیے سالانہ پرو پلانز میں پرسنل پرو پچاس ہزار، این جی او پلان ایک لاکھ اور کمرشل پلان ڈیڑھ لاکھ روپے سالانہ ہے، اور اضافی سیٹ اور سالانہ تجدید ہمیشہ پچاس فیصد کم قیمت پر ہے۔ صرف چند کتابوں کے لیے پے ایز یو گو سروس موجود ہے: ورڈ فائل دس روپے فی صفحہ اور بی آر ایف یا ڈی بی ٹی بیس روپے فی صفحہ، تین دن سے بھی کم وقت میں۔',
    speechStyleEn: 'Clear, authoritative, trustworthy male business presenter.',
    speechStyleUr: 'واضح، معتمد اور پیشہ ورانہ کاروباری انداز۔',
    actionType: 'plans-pricing-studio',
    sfxProfile: 'pricing-chime',
    accentHex: '#10B981',
    estimatedSec: 30,
  },
  {
    id: 'demo-11',
    index: 11,
    voiceName: 'Orus',
    fallbackVoiceName: 'Kore',
    voiceGender: 'male',
    voiceRoleEn: 'Closing · Orus',
    voiceRoleUr: 'اختتامی پیغام · اورس',
    platformBadgeEn: 'Official Site: sbraille.github.io',
    platformBadgeUr: 'باقاعدہ ویب سائٹ: sbraille.github.io',
    titleEn: 'Download Now at sbraille.github.io',
    titleUr: 'ابھی ڈاؤن لوڈ کریں: sbraille.github.io',
    captionEn: 'Shahid Sohail Zafar · WhatsApp +92 300 5155202 · Email rjssz@live.com',
    captionUr: 'شاہد سہیل ظفر · واٹس ایپ +92 300 5155202 · ای میل rjssz@live.com',
    narrationEn:
      'Download SBraille today for Windows, Android, macOS, Linux, iPhone, iPad, and Web at sbraille dot github dot io. For guidance, a free one-day Pro trial, or international quotes, contact Shahid Sohail Zafar on WhatsApp at plus nine two, three zero zero, five one five five, two zero two, or send an email to R, J, S, S, Z, at live dot com. I repeat: R, J, S, S, Z, at live dot com. Every dot, on every device, every where. Thank you for watching SBraille. Allah Hafiz.',
    narrationUr:
      'ونڈوز، اینڈرائیڈ، میک، لینکس، آئی فون اور ویب کے لیے ایس بریل آج ہی ڈاؤن لوڈ کریں، ویب سائٹ ایس بریل ڈاٹ گٹ ہب ڈاٹ آئی او سے۔ یعنی sbraille dot github dot io۔ رہنمائی، ایک دن کے مفت پرو ٹرائل یا بین الاقوامی ریٹ کے لیے شاہد سہیل ظفر سے واٹس ایپ نمبر پلس نو، دو، تین، صفر، صفر، پانچ، ایک، پانچ، پانچ، دو، صفر، دو پر رابطہ کریں، یا ای میل کریں: R, J, S, S, Z, at live dot com۔ میں دوبارہ بتا دیتا ہوں: R, J, S, S, Z, at live dot com۔ ہر ڈاٹ، ہر ڈیوائس پر، ہر جگہ۔ ایس بریل دیکھنے کا شکریہ۔ اللہ حافظ۔',
    speechStyleEn: 'Warm, crystal-clear broadcast closing announcer. Carefully spell out each letter R, J, S, S, Z clearly with short pauses, and pronounce sbraille dot github dot io distinctly.',
    speechStyleUr: 'پُرخلوص، واضح اور محبت بھرا اختتامی انداز۔ ویب سائٹ sbraille dot github dot io اور ای میل کے حروف R, J, S, S, Z, at live dot com نہایت صاف اور الگ الگ ادا کریں۔',
    actionType: 'all-platforms-closing',
    sfxProfile: 'closing-swell',
    accentHex: '#FBBF24',
    estimatedSec: 27,
  },
];

export const DEMO_TOTAL_ESTIMATED_SEC = SBRAILLE_DEMO_SCENES.reduce(
  (sum, s) => sum + s.estimatedSec,
  0
);

export function getDemoSceneById(sceneId: string): DemoSceneItem | undefined {
  return SBRAILLE_DEMO_SCENES.find((s) => s.id === sceneId);
}
