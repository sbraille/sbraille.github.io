/**
 * SBraille v1.0 Bilingual Practical Multimedia Tour Script & Slide Catalog (~5 Minutes / 300 Seconds)
 * - Default voiceover & presentation language: Urdu (ur)
 * - Optional switchable language: English (en)
 * - 12 practical chapters covering every platform, recent upgrade & market comparison (12 x 25s = 300s / 05:00)
 * - Every feature chapter uses a distinct natural Gemini studio voice with humanized broadcast direction
 */

export type TourLanguage = 'ur' | 'en';

export type TourDemoType =
  | 'intro-studio'
  | 'braille-strip'
  | 'low-vision'
  | 'android-talkback'
  | 'apple-voiceover'
  | 'windows-web'
  | 'perkins-bell'
  | 'urdu-braille'
  | 'direct-emboss'
  | 'proofread-pdf'
  | 'market-comparison'
  | 'shortcuts-support';

export interface TourSlideItem {
  id: string;
  index: number;
  durationSec: number;
  voiceName: string;
  fallbackVoiceName: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
  voiceRoleEn: string;
  voiceRoleUr: string;
  speechStyleEn: string;
  speechStyleUr: string;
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
  imageUrl: string;
  imageAltEn: string;
  imageAltUr: string;
  demoType: TourDemoType;
}

export const TOUR_IMAGES = {
  heroStudio: '/src/assets/images/tour_hero_studio_1795652211192.jpg',
  androidMobile: '/src/assets/images/tour_android_mobile_1795652210475.jpg',
  appleVoiceover: '/src/assets/images/tour_apple_voiceover_1795652210772.jpg',
  windowsPerkins: '/src/assets/images/tour_windows_perkins_1795652212850.jpg',
  urduProofread: '/src/assets/images/tour_urdu_proofread_1795652213816.jpg',
} as const;

export const SBRAILLE_TOUR_SLIDES: TourSlideItem[] = [
  {
    id: 'slide-01',
    index: 1,
    durationSec: 25,
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    voiceRoleEn: 'Kore · Warm Studio Host',
    voiceRoleUr: 'کورے · پُرخلوص میزبان',
    speechStyleEn:
      'Warm, inviting, natural human documentary host. Speak with gentle pride, clear pacing, subtle conversational pauses, and zero robotic stiffness.',
    speechStyleUr:
      'پُرخلوص، شائستہ اور قدرتی انسانی دستاویزی میزبان کی آواز۔ صاف اردو تلفظ، ہلکے فطری وقفے اور دلنشین اپنائیت کے ساتھ گفتگو کریں۔',
    platformTagEn: 'Introduction · All Platforms (05:00 Tour)',
    platformTagUr: 'تعارف · تمام پلیٹ فارمز (۵ منٹ ٹور)',
    titleEn: 'Welcome to SBraille v1.0',
    titleUr: 'ایس بریل ورژن ۱.۰ میں خوش آمدید',
    subtitleEn: 'Every Dot. Every Device. Everywhere. — 330+ Languages, 372 Braille Tables, 260 Embossers & Free Forever for Personal Use.',
    subtitleUr: 'ہر نقطہ، ہر ڈیوائس، ہر جگہ — ۱۸۰ سے زائد زبانیں، ۳۱۲ بریل ٹیبلز، ۲۲۰ ایمبوسرز اور ذاتی استعمال کے لیے ہمیشہ مفت۔',
    highlightsEn: [
      'Crafted with love and care by Shahid Sohail Zafar — complete User Guide right on the Welcome Screen',
      '330+ world languages across 372 Braille tables, 260 embosser models (default Index FanFold-D V5) & Running Header/Footer',
      'Unlimited pages export & embossing for 6-key manually typed documents on Personal accounts'
    ],
    highlightsUr: [
      'شاہد سہیل ظفر کی محبت اور توجہ کے ساتھ تیار کردہ — ویلکم اسکرین پر ہی مکمل یوزر گائیڈ دستیاب',
      '۱۸۰ سے زائد عالمی زبانوں کے ۳۱۲ بریل ٹیبلز، ۲۲۰ ایمبوسرز (ڈیفالٹ Index FanFold-D V5) اور رننگ ہیڈر و فوٹر',
      'پرسنل اکاؤنٹ پر ۶ کلید (6-Key) سے خود ٹائپ کردہ دستاویزات کے لامحدود صفحات ایکسپورٹ اور ایمبوس کریں'
    ],
    narrationEn:
      'Assalam-o-Alaikum and welcome to the five-minute practical tour of S Braille, Version one point zero—made with love and care by Shahid Sohail Zafar. Every dot, every device, everywhere. S Braille now includes a full bilingual User Guide right on the Welcome Screen, over one hundred eighty world languages across three hundred twelve Braille tables, direct embossing for two hundred twenty hardware embossers across eighteen global brands with Index FanFold-D V5 as default, and unlimited pages export and embossing whenever you type your document manually using six-key Perkins entry—free forever for personal use.',
    narrationUr:
      'السلام علیکم، اور ایس بریل ورژن ایک اعشاریہ صفر کے پانچ منٹ کے عملی تعارفی ٹور میں خوش آمدید، جسے شاہد سہیل ظفر نے محبت اور توجہ کے ساتھ تیار کیا ہے۔ ہر نقطہ، ہر ڈیوائس، ہر جگہ۔ اب ایس بریل کی ویلکم اسکرین پر ہی مکمل یوزر گائیڈ، ایک سو اسی سے زائد عالمی زبانوں کے تین سو بارہ بریل ٹیبلز، اٹھارہ عالمی برانڈز کے دو سو بیس ہارڈویئر ایمبوسرز کے لیے براہِ راست ایمبوسنگ، اور پرسنل اکاؤنٹ پر چھ کلیدوں سے خود ٹائپ کردہ دستاویزات کے لامحدود صفحات ایکسپورٹ اور ایمبوس کرنے کی سہولت شامل ہے—جو ذاتی استعمال کے لیے ہمیشہ مفت ہے۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    imageAltEn: 'Accessible Braille workspace with a tactile refreshable Braille display on a bright modern desk',
    imageAltUr: 'جدید ڈیسک پر روشن ریفریش ایبل بریل ڈسپلے اور ایس بریل ورک اسپیس',
    demoType: 'intro-studio'
  },
  {
    id: 'slide-02',
    index: 2,
    durationSec: 25,
    voiceName: 'Puck',
    fallbackVoiceName: 'Puck',
    voiceRoleEn: 'Puck · Workspace & Startup Wizard Specialist',
    voiceRoleUr: 'پک · ورک اسپیس اور اسٹارٹ اپ وزرڈ ماہر',
    speechStyleEn:
      'Friendly, clear, energetic male product demonstrator. Speak conversationally as if walking a friend through a fresh, uncluttered workspace.',
    speechStyleUr:
      'دوستانہ، پُراعتماد اور واضح مرد آواز۔ ایسے بات کریں جیسے کسی ساتھی کو صاف ستھرا ورک اسپیس، اسٹارٹ اپ وزرڈ اور ون ڈے پرو ٹرائل دکھا رہے ہوں۔',
    platformTagEn: 'Workspace · Startup Wizard & 1-Day Pro Trial',
    platformTagUr: 'ورک اسپیس · اسٹارٹ اپ وزرڈ اور ۱ روزہ پرو ٹرائل',
    titleEn: 'First Sign-In Startup Wizard, Recommended Settings & 1-Day Pro Trial',
    titleUr: 'پہلی بار سائن اِن پر اسٹارٹ اپ وزرڈ، ریکمنڈڈ سیٹنگز اور ۱ روزہ پرو ٹرائل',
    subtitleEn: 'One-click Recommended Settings, Running Header & Footer (Alt + F) & complimentary 1-Day Pro Trial offer.',
    subtitleUr: 'ایک کلک میں ریکمنڈڈ سیٹنگز، رننگ ہیڈر و فوٹر (Alt + F) اور مفت ۱ روزہ پرو ٹرائل کی پیشکش۔',
    highlightsEn: [
      'Automatic Startup Wizard upon first sign-in after email confirmation with one-click "Use Recommended Settings"',
      'Humanized 1-Day Full Pro Trial offer on the Thank You screen — message Shahid on WhatsApp (+923005155202)',
      'All display modes unlocked for Personal accounts + Running Header & Footer (Alt + F)'
    ],
    highlightsUr: [
      'ای میل تصدیق کے بعد پہلی بار سائن اِن پر خودکار اسٹارٹ اپ وزرڈ مع "ریکمنڈڈ سیٹنگز" بٹن',
      'تھینک یو اسکرین پر دوستانہ انداز میں ۱ روزہ مفت پرو ٹرائل کی پیشکش — شاہد کو واٹس ایپ پر پیغام بھیجیں',
      'پرسنل اکاؤنٹ کے لیے تمام ڈسپلے موڈز کھلے ہیں + ہر صفحے پر رننگ ہیڈر اور فوٹر (Alt + F)'
    ],
    narrationEn:
      'The moment you confirm your email and sign in for the first time, S Braille welcomes you with the guided Startup Setup Wizard. With one click on Use Recommended Settings—or step by step—you can tailor your language table, Braille display, embosser, and typing sounds. And on the Thank You for Customising S Braille screen, you receive a warm personal invitation: Did you know you can activate a complimentary one-day Pro trial by messaging Shahid on WhatsApp so you can experience S Braille at its full potential?',
    narrationUr:
      'جیسے ہی آپ اپنی ای میل کی تصدیق کے بعد پہلی بار سائن اِن کرتے ہیں، ایس بریل کا اسٹارٹ اپ سیٹ اپ وزرڈ آپ کا استقبال کرتا ہے۔ آپ ایک کلک میں یوز ریکمنڈڈ سیٹنگز منتخب کر سکتے ہیں یا اپنی ضرورت کے مطابق ٹیبل، بریل ڈسپلے، ایمبوسر اور آوازیں سیٹ کر سکتے ہیں۔ اور کسٹمائزیشن مکمل ہونے پر تھینک یو پیغام کے ساتھ آپ کو ایک دوستانہ پیشکش ملتی ہے: کیا آپ جانتے ہیں؟ آپ شاہد سہیل ظفر کو واٹس ایپ پر پیغام بھیج کر ایک دن کا مفت پرو ٹرائل ایکٹیویٹ کروا سکتے ہیں تاکہ ایس بریل کی مکمل صلاحیت آزما سکیں۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    imageAltEn: 'Close-up of clean Braille display and structured editor workspace',
    imageAltUr: 'منظم ایس بریل ایڈیٹر اور لائیو بریل ڈسپلے کا منظر',
    demoType: 'braille-strip'
  },
  {
    id: 'slide-03',
    index: 3,
    durationSec: 25,
    voiceName: 'Zephyr',
    fallbackVoiceName: 'Zephyr',
    voiceRoleEn: 'Zephyr · Low-Vision & Safe Exit Guide',
    voiceRoleUr: 'زیفر · کم بینائی اور محفوظ ایگزٹ گائیڈ',
    speechStyleEn:
      'Bright, reassuring, empathetic female accessibility advocate. Warm natural cadence highlighting comfort, calm screen-reader manners, and warm Allah Hafiz farewells.',
    speechStyleUr:
      'نرم، بااعتماد اور پُراثر خاتون آواز۔ کم بینائی کی سہولیات، اسکرین ریڈر کی خاموشی، اور اللہ حافظ کے پُرخلوص الوداعی پیغام کو خلوص سے بیان کریں۔',
    platformTagEn: 'Low-Vision · Welcome & Allah Hafiz Exit',
    platformTagUr: 'کم بینائی · خوش آمدید اور اللہ حافظ ایگزٹ',
    titleEn: 'Low-Vision Clarity, Welcome Audio & "Allah Hafiz" Exit',
    titleUr: 'کم بینائی تھیمز، ویلکم آواز اور "اللہ حافظ" ایگزٹ',
    subtitleEn: 'Zero double-speech, automatic launch welcome & Footer Exit with rotating Allah Hafiz voices.',
    subtitleUr: 'بغیر ڈبل آواز، خودکار خوش آمدید، اور ہر صفحے کے فوٹر میں محفوظ ایگزٹ بٹن۔',
    highlightsEn: [
      'Unified Low-Vision menu (21:1 Black on White default, Yellow on Black, RNIB Navy, Text 100–130%)',
      'In-App Speech Off by default for zero double-speech; Welcome Announcement ON by default in Settings',
      'Footer Exit button (Alt + Shift + Q) checks unsaved work first, then plays rotating Allah Hafiz + music before closing'
    ],
    highlightsUr: [
      'یکجا لو وژن مینو: ۲۱:۱ سیاہ و سفید ڈیفالٹ، پیلا سیاہ پر، نیوی تھیم اور ۱۳۰ فیصد تک بڑا متن',
      'اسکرین ریڈر کے لیے ایپ اسپیچ ڈیفالٹ بند، جبکہ خوش آمدید اعلان سیٹنگز سے آن یا آف کیا جا سکتا ہے',
      'ہر صفحے کے فوٹر میں Exit بٹن (Alt + Shift + Q): پہلے محفوظ کام چیک کرے، پھر قدرتی اللہ حافظ و میوزک کے بعد بند ہو'
    ],
    narrationEn:
      'Accessibility comfort comes first on every screen. Open the unified Low Vision menu at the top to switch between Black on White twenty-one-to-one contrast, glare-free Yellow on Black, deep navy, or up to one hundred thirty percent text magnification. In-App Speech defaults to Off so TalkBack, VoiceOver, NVDA, and JAWS never speak twice, while a warm Welcome Announcement greets you automatically on launch. And when you press Exit in the footer or Alt Shift Q, S Braille protects unsaved work first and plays a natural Allah Hafiz farewell.',
    narrationUr:
      'ہر صفحے پر بصری اور سمعی آرام اولین ترجیح ہے۔ اوپر موجود یکجا لو وژن مینو سے اکیس نسبت ایک کے سیاہ و سفید تھیم، سیاہ پر پیلے رنگ، گہرے نیوی تھیم اور ایک سو تیس فیصد بڑے فونٹ کا انتخاب کریں۔ ایپ اسپیچ ڈیفالٹ طور پر بند رہتی ہے تاکہ ٹاک بیک، وائس اوور، این وی ڈی اے یا جاز کی آواز دوگنی نہ ہو۔ اور جب آپ فوٹر میں موجود Exit بٹن یا آلٹ شفٹ کیو دباتے ہیں تو ایس بریل پہلے آپ کا کام محفوظ کرواتا ہے اور پھر قدرتی آواز میں اللہ حافظ کہہ کر رخصت ہوتا ہے۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    imageAltEn: 'High-contrast low-vision workspace and persistent accessible footer',
    imageAltUr: 'کم بینائی کے لیے اعلیٰ کنٹراسٹ تھیم اور محفوظ فوٹر ایگزٹ',
    demoType: 'low-vision'
  },
  {
    id: 'slide-04',
    index: 4,
    durationSec: 25,
    voiceName: 'Charon',
    fallbackVoiceName: 'Charon',
    voiceRoleEn: 'Charon · Android & TalkBack Guide',
    voiceRoleUr: 'شیرون · اینڈرائیڈ اور ٹاک بیک گائیڈ',
    speechStyleEn:
      'Deep, calm, reassuring male narrator with steady documentary warmth. Speak naturally with subtle enthusiasm and clear pauses between steps.',
    speechStyleUr:
      'گہری، پُراعتماد اور پُرسکون مرد آواز۔ واضح اردو تلفظ، فطری ٹھہراؤ اور سنجیدہ دستاویزی انداز میں عملی رہنمائی کریں۔',
    platformTagEn: 'Platform · Android 8–17',
    platformTagUr: 'پلیٹ فارم · اینڈرائیڈ ۸ تا ۱۷',
    titleEn: 'Practical Tour on Android & TalkBack',
    titleUr: 'اینڈرائیڈ اور ٹاک بیک پر عملی استعمال',
    subtitleEn: 'Smooth touch navigation, TalkBack Braille Keyboard & Bluetooth or USB Braille displays.',
    subtitleUr: 'ہموار ٹچ نیویگیشن، ٹاک بیک بریل کی بورڈ اور بلیوٹوتھ یا یو ایس بی بریل ڈسپلے۔',
    highlightsEn: [
      'Double-tap Type Here to raise TalkBack Braille Keyboard or Gboard cleanly',
      'Direct Braille keeps every 6-dot and 8-dot pattern intact without surprise edits',
      'Full support for Android 13–17 built-in TalkBack Braille & Android 8–12 BrailleBack'
    ],
    highlightsUr: [
      'ٹائپ ہیئر پر ڈبل ٹیپ کریں اور ٹاک بیک بریل کی بورڈ یا عام کی بورڈ سے لکھیں',
      'ڈائریکٹ بریل موڈ میں ہر چھ یا آٹھ نقطوں کا پیٹرن بالکل محفوظ رہتا ہے',
      'اینڈرائیڈ ۱۳ تا ۱۷ کے بلٹ اِن بریل ڈسپلے اور پرانے ورژنز کے ساتھ مکمل مطابقت'
    ],
    narrationEn:
      'On Android phones and tablets—from Android eight right through Android seventeen—S Braille feels calm and predictable with Google TalkBack. Swipe to Type Here and double-tap to raise your TalkBack Braille Keyboard or regular touch keyboard. Every standalone prefix such as Dot Five or Dots one-four-six stays untouched when you press space. Pair your Focus, Orbit Reader, Brailliant, or BrailleNote Touch Plus via Bluetooth or USB-C, and install S Braille right onto your home screen for offline use anywhere.',
    narrationUr:
      'اینڈرائیڈ آٹھ سے لے کر اینڈرائیڈ سترہ تک، ایس بریل گوگل ٹاک بیک کے ساتھ نہایت ہموار اور پُرسکون انداز میں کام کرتا ہے۔ بس سوائپ کر کے ٹائپ ہیئر پر آئیں اور ڈبل ٹیپ کر کے ٹاک بیک بریل کی بورڈ یا عام کی بورڈ سے لکھنا شروع کر دیں۔ ڈاٹ فائیو جیسے تمام اختصارات اسپیس دبانے پر بالکل محفوظ رہتے ہیں۔ اپنا بریل نوٹ، فوکس، آربٹ ریڈر یا بریلینٹ بلیوٹوتھ یا یو ایس بی سے جوڑیں، اور کروم سے انسٹال ایپ کر کے آف لائن استعمال کریں۔',
    imageUrl: TOUR_IMAGES.androidMobile,
    imageAltEn: 'Hands reading a portable Bluetooth Braille display alongside an Android smartphone',
    imageAltUr: 'اینڈرائیڈ فون کے ساتھ پورٹیبل بلیوٹوتھ بریل ڈسپلے کا استعمال',
    demoType: 'android-talkback'
  },
  {
    id: 'slide-05',
    index: 5,
    durationSec: 25,
    voiceName: 'Fenrir',
    fallbackVoiceName: 'Fenrir',
    voiceRoleEn: 'Fenrir · Apple Ecosystem Presenter',
    voiceRoleUr: 'فینرر · آئی فون، آئی پیڈ اور میک ماہر',
    speechStyleEn:
      'Articulate, polished, confident male presenter. Modern Apple keynote clarity with warm human phrasing and natural tonal rises.',
    speechStyleUr:
      'شستہ، باوقار اور پُراعتماد مرد اناؤنسر۔ جدید انداز میں واضح اور دلنشین اردو لہجے کے ساتھ آئی فون، آئی پیڈ اور میک کی تفصیل بتائیں۔',
    platformTagEn: 'Platform · iPhone, iPad & Mac',
    platformTagUr: 'پلیٹ فارم · آئی فون، آئی پیڈ اور میک',
    titleEn: 'iPhone, iPad & Mac with Apple VoiceOver',
    titleUr: 'آئی فون، آئی پیڈ اور میک پر ایپل وائس اوور',
    subtitleEn: 'Braille Screen Input, Web Rotor landmarks, Command shortcuts & Safari Home Screen App.',
    subtitleUr: 'بریل اسکرین اِن پٹ، ویب روٹر نیویگیشن، کمانڈ شارٹ کٹس اور سفاری ہوم اسکرین ایپ۔',
    highlightsEn: [
      'Rotate VoiceOver Rotor to Braille Screen Input (BSI) in Tabletop or Screen Away mode',
      'On Mac: use VO + U Web Rotor, Cmd + S to export, Cmd + O to open & Cmd + F to find',
      'Add to Home Screen in Safari for a full-screen offline iOS & iPadOS experience'
    ],
    highlightsUr: [
      'آئی فون اور آئی پیڈ پر وائس اوور روٹر سے بریل اسکرین اِن پٹ کا فوری استعمال',
      'میک پر VO + U ویب روٹر اور کمانڈ S، کمانڈ O اور کمانڈ F کے تیز شارٹ کٹس',
      'سفاری میں ایڈ ٹو ہوم اسکرین کے ذریعے فل اسکرین آف لائن ایپ کا تجربہ'
    ],
    narrationEn:
      'Apple users on iPhone, iPad, and Mac enjoy first-class VoiceOver support throughout S Braille. On iPhone and iPad, activate the typing box and switch your Rotor to Braille Screen Input in Tabletop or Screen Away mode—your contractions and dot combinations remain faithfully preserved. On macOS, press VoiceOver plus U to jump cleanly by headings or landmarks, use Command O to open documents, Command S to export, and Option E to toggle physical Perkins chording on your Mac keyboard.',
    narrationUr:
      'آئی فون، آئی پیڈ اور میک استعمال کرنے والے صارفین کے لیے ایس بریل ایپل وائس اوور کے ساتھ مکمل ہم آہنگی رکھتا ہے۔ آئی فون اور آئی پیڈ پر ٹائپنگ باکس کھول کر وائس اوور روٹر کے ذریعے بریل اسکرین اِن پٹ استعمال کریں؛ آپ کے تمام اختصارات اور نقطے جوں کے توں محفوظ رہیں گے۔ میک پر وائس اوور پلس یو سے ہیڈنگز اور سیکشنز پر تیزی سے جائیں، کمانڈ او سے فائل کھولیں، کمانڈ ایس سے ایکسپورٹ کریں، اور آپشن ای سے میک کی بورڈ پر پرکنز ٹائپنگ شروع کریں۔',
    imageUrl: TOUR_IMAGES.appleVoiceover,
    imageAltEn: 'MacBook, iPad, iPhone, and compact Braille display neatly arranged on a bright studio desk',
    imageAltUr: 'میک بک، آئی پیڈ، آئی فون اور بریل ڈسپلے ایک روشن ڈیسک پر',
    demoType: 'apple-voiceover'
  },
  {
    id: 'slide-06',
    index: 6,
    durationSec: 25,
    voiceName: 'Aoede',
    fallbackVoiceName: 'Kore',
    voiceRoleEn: 'Aoede · Windows & Web Specialist',
    voiceRoleUr: 'اوئیڈے · ونڈوز اور ویب ماہر',
    speechStyleEn:
      'Poised, crisp, warmly professional female trainer. Clear instructional tone with natural conversational flow and gentle warmth.',
    speechStyleUr:
      'مؤثر، شائستہ اور پروفیشنل خاتون ٹرینر۔ صاف اردو تلفظ اور فطری تدریسی انداز میں ونڈوز اور ویب کی خصوصیات سمجھائیں۔',
    platformTagEn: 'Platform · Windows & Web PWA',
    platformTagUr: 'پلیٹ فارم · ونڈوز اور ویب ایپ',
    titleEn: 'Windows (NVDA, JAWS, Narrator) & Offline Web App',
    titleUr: 'ونڈوز (NVDA، JAWS، Narrator) اور آف لائن ویب ایپ',
    subtitleEn: 'Full keyboard mastery, Focus Mode clarity, auto-saved local drafts & desktop installation.',
    subtitleUr: 'مکمل کی بورڈ کنٹرول، فوکس موڈ کی سہولت، آٹو سیو اور ڈیسک ٹاپ انسٹالیشن۔',
    highlightsEn: [
      'Press E in NVDA or JAWS Browse Mode to jump straight into the typing area',
      'Organized Document Options menu keeps every tool above the Braille display',
      'Click Install App in Chrome or Edge for a private, offline Windows desktop app'
    ],
    highlightsUr: [
      'این وی ڈی اے یا جاز میں E دبا کر فوراً ٹائپنگ باکس میں داخل ہوں',
      'منظم ڈاکومنٹ آپشنز مینو میں تمام ٹولز بریل ڈسپلے کے اوپر یکجا ہیں',
      'کروم یا ایج سے انسٹال ایپ کر کے ونڈوز پر پرائیویٹ آف لائن ایپ بنائیں'
    ],
    narrationEn:
      'On Windows ten and eleven, S Braille runs smoothly in Microsoft Edge, Google Chrome, and Firefox alongside NVDA, JAWS, and Windows Narrator. Press E in Browse Mode to jump directly into the typing area, and use Alt key shortcuts for every window—Alt M for Menu, Alt T for Braille Tables, Alt P for Settings, and Alt Slash for the complete Shortcuts chapter. Because drafts and custom tables stay privately in your browser storage, you can click Install App once and work reliably offline.',
    narrationUr:
      'ونڈوز دس اور گیارہ پر ایس بریل، ایج، کروم اور فائر فاکس میں این وی ڈی اے، جاز اور ونڈوز نیریٹر کے ساتھ بہترین کارکردگی دکھاتا ہے۔ براؤز موڈ میں صرف E دبا کر آپ فوراً ٹائپنگ باکس میں پہنچ جاتے ہیں، جبکہ آلٹ شارٹ کٹس سے مینو، بریل ٹیبلز، سیٹنگز اور شارٹ کٹس گائیڈ ایک لمحے میں کھل جاتے ہیں۔ آپ کی تحریریں اور کسٹم ٹیبلز محفوظ طریقے سے آپ ہی کے کمپیوٹر میں رہتی ہیں، اور انسٹال ایپ پر کلک کر کے آپ اسے مکمل آف لائن ڈیسک ٹاپ ایپ بنا سکتے ہیں۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    imageAltEn: 'Mechanical Perkins Brailler beside a sleek laptop on a sunlit desk',
    imageAltUr: 'روشن ڈیسک پر لیپ ٹاپ کے ساتھ مکینیکل پرکنز بریلر',
    demoType: 'windows-web'
  },
  {
    id: 'slide-07',
    index: 7,
    durationSec: 25,
    voiceName: 'Orus',
    fallbackVoiceName: 'Puck',
    voiceRoleEn: 'Orus · 6-Key Perkins & Unlimited Pages Mentor',
    voiceRoleUr: 'اورَس · ۶ کلید پرکنز اور لامحدود صفحات ماہر',
    speechStyleEn:
      'Warm, rhythmic, tactile male mentor with engaging studio presence. Speak with affectionate enthusiasm for the classic Perkins Brailler feel and unlimited manual pages.',
    speechStyleUr:
      'پُراثر، دلچسپ اور رواں مرد استاد کا انداز۔ کلاسک پرکنز بریلر کی آوازوں، پانچ سیلز کی گھنٹی اور ۶ کلید سے ٹائپ کردہ دستاویزات کے لامحدود صفحات کا لطف محسوس کرائیں۔',
    platformTagEn: '6-Key Chording · Unlimited Pages & Bell',
    platformTagUr: '۶ کلید پرکنز · لامحدود صفحات اور گھنٹی',
    titleEn: '6-Key Perkins Entry (Unlimited Personal Pages), 6 Sound Packs & Bell',
    titleUr: '۶ کلید پرکنز ٹائپنگ (لامحدود صفحات)، ۶ ساؤنڈ پیکس اور ۵ سیلز کی گھنٹی',
    subtitleEn: 'Type manually with F-D-S J-K-L 6-key entry to export & emboss unlimited pages free on Personal accounts!',
    subtitleUr: 'پرسنل اکاؤنٹ پر F-D-S اور J-K-L سے خود ٹائپ کریں اور لامحدود صفحات مفت ایکسپورٹ اور ایمبوس کریں!',
    highlightsEn: [
      'Manual 6-Key Perkins Entry (Alt + E or Alt + K) unlocks UNLIMITED pages export & embossing on Personal accounts',
      'Default Perkins Brailler sound pack rings a brass margin bell when 5 cells remain',
      'Choose Perkins, Typewriter, Mechanical, Notetaker, Soft Tap, or Off + Volume control'
    ],
    highlightsUr: [
      '۶ کلید (Alt + E یا Alt + K) سے خود ٹائپ کردہ دستاویز پر پرسنل اکاؤنٹ میں لامحدود صفحات ایکسپورٹ اور ایمبوس کریں',
      'ڈیفالٹ پرکنز ساؤنڈ پیک سطر ختم ہونے سے ۵ سیلز پہلے اصلی گھنٹی بجاتا ہے',
      '۶ ساؤنڈ پیکس (پرکنز، ٹائپ رائٹر، مکینیکل، نوٹ ٹیکر، سافٹ، بند) اور والیوم کنٹرول'
    ],
    narrationEn:
      'Nothing matches the tactile rhythm of a classic Perkins Brailler. Press Alt E to turn your keyboard into a six-key Perkins Brailler using F, D, S and J, K, L—or open Alt K on a touchscreen. Even better: whenever you type your document manually using six-key Perkins entry, S Braille unlocks unlimited multi-page saving, exporting, and embossing on your free Personal account! Enjoy six realistic sound packs and an authentic brass margin bell that chimes when five cells remain on your line.',
    narrationUr:
      'کلاسک پرکنز بریلر پر لکھنے کا احساس ہی نرالا ہوتا ہے۔ ایس بریل میں آلٹ ای دباتے ہی آپ کا کی بورڈ ایف ڈی ایس اور جے کے ایل کے ساتھ اصلی چھ کلید والے پرکنز بریلر میں بدل جاتا ہے۔ اور سب سے بڑی خوشخبری: جب آپ اپنی دستاویز چھ کلید (6-Key) کی مدد سے خود ٹائپ کرتے ہیں، تو آپ اپنے مفت پرسنل اکاؤنٹ سے بھی لامحدود صفحات ایکسپورٹ اور ایمبوس کر سکتے ہیں! ساتھ ہی چھ حقیقی ساؤنڈ پیکس اور سطر کے آخر میں پانچ سیلز باقی رہنے پر بجنے والی گھنٹی آپ کے تجربے کو یادگار بناتی ہے۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    imageAltEn: 'Close-up of a Perkins Brailler with embossed paper and modern laptop keyboard',
    imageAltUr: 'ابھرے ہوئے بریل کاغذ کے ساتھ پرکنز بریلر اور کی بورڈ',
    demoType: 'perkins-bell'
  },
  {
    id: 'slide-08',
    index: 8,
    durationSec: 25,
    voiceName: 'Leda',
    fallbackVoiceName: 'Zephyr',
    voiceRoleEn: 'Leda · 372 Braille Tables & Urdu G2 Expert',
    voiceRoleUr: 'لیڈا · ۳۱۲ بریل ٹیبلز اور اردو گریڈ ۲ ماہر',
    speechStyleEn:
      'Clear, refined, scholarly yet warm female narrator. Gentle pride when pronouncing Urdu Pakistan Grade 1 and Grade 2 Dot-5 contractions and the 372 global Braille tables.',
    speechStyleUr:
      'فصیح، شائستہ اور باوقار ادبی خاتون آواز۔ تین سو بارہ عالمی بریل ٹیبلز اور اردو پاکستان گریڈ ٹو کے مکمل ڈاٹ ۵ اختصارات کو نہایت خوبصورتی سے بیان کریں۔',
    platformTagEn: '330+ Languages · 372 Braille Tables · Urdu PK G2',
    platformTagUr: '۱۸۰+ زبانیں · ۳۱۲ بریل ٹیبلز · اردو پاکستان گریڈ ۲',
    titleEn: '180+ World Languages, 372 Braille Tables & Complete Urdu Grade 2 Dot-5 Contractions',
    titleUr: '۱۸۰ سے زائد عالمی زبانیں، ۳۱۲ بریل ٹیبلز اور اردو گریڈ ۲ کے مکمل ڈاٹ ۵ اختصارات',
    subtitleEn: 'A–Z directory of 330+ languages and 372 Braille tables + complete Pakistan Urdu G2 Dot-5 signs.',
    subtitleUr: '۱۸۰ سے زائد زبانوں کے ۳۱۲ عالمی، اردو، عربی، ریاضی اور موسیقی ٹیبلز + پاکستانی اردو گریڈ ۲ کے تمام ڈاٹ ۵ اختصارات۔',
    highlightsEn: [
      '330+ world languages across 372 Braille tables (Alt + T): Urdu PK G1 & G2, UEB, Arabic, Quranic, Nemeth, IPA & Music',
      'Complete Pakistan Urdu Grade 2 Dot-5 (⠐) & Dots 4-5-6 (⠸) signs: پرو، ذریعہ، ذریعے، کھول، گزار (5+1245)، گزر (456+1245)، کوئی، ہیں، لیے، یوں',
      'Live Custom Table Editor (Alt + C), .ctb import/export & 372 interactive Braille Charts (Alt + J)'
    ],
    highlightsUr: [
      '۱۸۰ سے زائد زبانوں کے ۳۱۲ بریل ٹیبلز (Alt + T): اردو پاکستان گریڈ ۱ و ۲، عربی، قرآن، انگلش یو ای بی، ریاضی اور میوزک',
      'اردو گریڈ ۲ کے تمام ڈاٹ ۵ (⠐) اور ڈاٹس ۴-۵-۶ (⠸) اختصارات مکمل: پرو، ذریعہ، ذریعے، کھول، گزار (5+1245)، گزر (456+1245)، کوئی، ہیں، لیے، یوں',
      'لائیو کسٹم ٹیبل ایڈیٹر (Alt + C)، .ctb امپورٹ/ایکسپورٹ اور ۳۱۲ انٹرایکٹو بریل چارٹس (Alt + J)'
    ],
    narrationEn:
      'Switch to Table Translate mode with Alt B and explore over one hundred eighty world languages across three hundred twelve Braille tables—searchable alphabetically with Alt T. Alongside Unified English, Arabic, Quranic, South Asian, European, African, Nemeth Math, and Music Braille, S Braille now includes the complete official Pakistan Urdu Grade Two contractions—including Dot-Five signs like pro, zariya, khol, guzarish, koi, hain, liye, and yoon, plus Dots 4-5-6 guzar and verified Islamic signs—with all three hundred twelve interactive Braille Charts available via Alt J.',
    narrationUr:
      'آلٹ بی دبا کر ٹیبل ٹرانسلیٹ موڈ میں آئیں اور ایک سو اسی سے زائد عالمی زبانوں کے تین سو بارہ بریل ٹیبلز کے وسیع خزانے تک رسائی حاصل کریں۔ انگلش یو ای بی، عربی، قرآنی، نیمتھ ریاضی اور میوزک بریل کے ساتھ ساتھ، ایس بریل میں اب اردو پاکستان گریڈ ٹو کے تمام مستند ڈاٹ فائیو اور ڈاٹس فور فائیو سکس اختصارات مکمل کر دیے گئے ہیں—جیسے پرو، ذریعہ، ذریعے، کھول، گزار، گزر، کوئی، ہیں، لیے اور یوں—مع تصدیق شدہ اسلامی علامات۔ آلٹ جے سے کسی بھی ٹیبل کا مکمل بریل چارٹ دیکھیں۔',
    imageUrl: TOUR_IMAGES.urduProofread,
    imageAltEn: 'Open embossed Braille book beside printed multilingual Braille charts',
    imageAltUr: 'کثیر لسانی بریل چارٹس اور اردو بریل کتاب',
    demoType: 'urdu-braille'
  },
  {
    id: 'slide-09',
    index: 9,
    durationSec: 25,
    voiceName: 'Sulafat',
    fallbackVoiceName: 'Fenrir',
    voiceRoleEn: 'Sulafat · Direct Embossing Engineer (260 Models)',
    voiceRoleUr: 'سُلافَت · براہِ راست ایمبوسنگ ماہر (۲۲۰ ماڈلز)',
    speechStyleEn:
      'Crisp, confident, technical yet accessible female presenter. Speak clearly with warm authority about seamless hardware embossing across 260 models.',
    speechStyleUr:
      'واضح، پُراعتماد اور پیشہ ورانہ خاتون آواز۔ براہِ راست بریل ایمبوسنگ، دو سو بیس ایمبوسرز اور انڈیکس فین فولڈ ڈی وی فائیو کی سہولت کو سادہ اردو میں سمجھائیں۔',
    platformTagEn: 'Direct Embossing · 260 Models · 33 Brands',
    platformTagUr: 'براہِ راست ایمبوسنگ · ۲۶۰ ماڈلز · ۳۳ برانڈز',
    titleEn: 'Direct Braille Embossing — 260 Models & Default Index FanFold-D V5',
    titleUr: '۲۲۰ ایمبوسرز پر براہِ راست ایمبوسنگ — ڈیفالٹ Index FanFold-D V5',
    subtitleEn: 'Emboss straight from SBraille (Alt + X) to 260 embossers across 33 brands with no forced footer line.',
    subtitleUr: 'یو ایس بی، سیریل، پرنٹ کیو یا نیٹ ورک کے ذریعے ۲۲۰ ایمبوسرز پر بغیر کسی اضافی فوٹر لائن کے پرنٹ کریں۔',
    highlightsEn: [
      'Expanded to 260 hardware embosser models across 33 global brands (default Index FanFold-D V5 Interpoint)',
      'Clean professional output with zero forced promotional footer line on saved or embossed pages',
      'Direct WebUSB, WebSerial (COM), OS Print Queue & LAN / Raw TCP with live job progress & safe cancel'
    ],
    highlightsUr: [
      '۱۸ عالمی برانڈز کے ۲۲۰ ہارڈویئر ایمبوسر پروفائلز — ڈیفالٹ Index FanFold-D V5 انٹرپوائنٹ کے ساتھ',
      'محفوظ یا ایمبوس کیے گئے صفحات پر کوئی زبردستی کی فوٹر لائن شامل نہیں کی جاتی — بالکل صاف آؤٹ پٹ',
      'WebUSB، WebSerial، OS پرنٹ کیو اور LAN پر براہِ راست ایمبوسنگ، لائیو پروگریس اور محفوظ کینسل بٹن'
    ],
    narrationEn:
      'No separate embossing utility needed. Press Alt X to open the Direct Braille Embossing Center and print straight to two hundred twenty hardware embosser models across eighteen global brands. Index FanFold-D V5 is configured out of the box as your default embosser, alongside ViewPlus, Braillo, Enabling Technologies, HumanWare, Mountbatten, Nippon Telesoft, and Harpo. Connect over WebUSB, WebSerial, OS print queue, or office LAN—and every saved or embossed page prints cleanly with zero forced promotional footer line.',
    narrationUr:
      'اب علیحدہ ایمبوسنگ سافٹ ویئر کی ضرورت نہیں۔ صرف آلٹ ایکس دبائیں اور ایس بریل کے ڈائریکٹ بریل ایمبوسنگ سینٹر سے اٹھارہ عالمی برانڈز کے دو سو بیس ہارڈویئر ایمبوسر ماڈلز پر براہِ راست پرنٹ کریں۔ انڈیکس فین فولڈ ڈی وی فائیو ڈیفالٹ ایمبوسر کے طور پر سیٹ ہے، جبکہ ویو پلس، بریلو، اینیبلنگ ٹیکنالوجیز، ہیومن ویئر اور نپون کے تمام ماڈلز شامل ہیں۔ یو ایس بی، سیریل، پرنٹ کیو یا نیٹ ورک سے پرنٹ کریں—اور ہر صفحہ بغیر کسی زبردستی کی فوٹر لائن کے بالکل صاف پرنٹ ہوتا ہے۔',
    imageUrl: TOUR_IMAGES.windowsPerkins,
    imageAltEn: 'Direct Braille embossing hardware station connected to SBraille',
    imageAltUr: 'ایس بریل سے منسلک براہِ راست بریل ایمبوسنگ اسٹیشن',
    demoType: 'direct-emboss'
  },
  {
    id: 'slide-10',
    index: 10,
    durationSec: 25,
    voiceName: 'Achernar',
    fallbackVoiceName: 'Charon',
    voiceRoleEn: 'Achernar · Editorial & Publishing Specialist',
    voiceRoleUr: 'آکرنار · پبلشنگ اور پروف ریڈنگ ماہر',
    speechStyleEn:
      'Polished, articulate, editorial presenter. Confident publishing tone highlighting precision for both blind readers and sighted editors.',
    speechStyleUr:
      'نفیس، پُراعتماد اور پیشہ ورانہ ایڈیٹوریل اناؤنسر۔ ریڈنگ موڈ، ورڈ اور پی ڈی ایف، اور بصارت والے ایڈیٹرز کے لیے پروف ریڈنگ پی ڈی ایف کو واضح انداز میں بیان کریں۔',
    platformTagEn: 'Reading, Files & Proofreading PDF',
    platformTagUr: 'ریڈنگ موڈ، فائلیں اور پروف ریڈنگ پی ڈی ایف',
    titleEn: 'Reading Mode, All Office Formats & Proofreading PDF',
    titleUr: 'ریڈنگ موڈ، تمام فارمیٹس اور پروف ریڈنگ پی ڈی ایف',
    subtitleEn: 'Adjustable auto-scroll pace, Word/PDF/EPUB/BRF/PEF support & overlaid Braille-to-Print PDF.',
    subtitleUr: 'اپنی رفتار سے آٹو اسکرول مطالعہ، ورڈ و پی ڈی ایف، اور بین السطور پروف ریڈنگ پی ڈی ایف۔',
    highlightsEn: [
      'Reading Mode (Alt + 7) with custom Auto-Scroll speed slider, presets & +/- hotkeys',
      'Open & export .brf, .brl, .pef, .docx, .doc, .pdf, .rtf, .odt, .epub, .html & .txt with live progress',
      'Proofreading PDF renders vector 6-dot Braille overlaid with print characters for sighted editors'
    ],
    highlightsUr: [
      'ریڈنگ موڈ (Alt + 7) میں آٹو اسکرول کی رفتار کم یا زیادہ کرنے کا مکمل کنٹرول',
      'ورڈ، پی ڈی ایف، ای پب، آر ٹی ایف، بی آر ایف اور پی ای ایف کی لائیو پروگریس کے ساتھ درآمد و برآمد',
      'پروف ریڈنگ پی ڈی ایف: بصارت والے ایڈیٹرز کے لیے بریل نقطوں کے ساتھ پرنٹ متن کا اوورلے'
    ],
    narrationEn:
      'When it is time to read, proofread, or publish, S Braille shines for blind and sighted collaborators alike. Open Focused Reading Mode with Alt Seven and tailor your exact auto-scroll reading pace using the speed slider or plus and minus keys. Open or export Word, PDF, EPUB, RTF, ODT, PEF, and ready-to-emboss BRF files. And inside Save and Export, create a Print-Readable Proofreading PDF with crisp vector six-dot Braille cells and overlaid print characters so sighted editors verify every page effortlessly.',
    narrationUr:
      'مطالعے، پروف ریڈنگ اور اشاعت کے مرحلے میں ایس بریل نابینا اور بصارت رکھنے والے دونوں افراد کے لیے بے مثال سہولت دیتا ہے۔ آلٹ سیون سے ریڈنگ موڈ کھولیں اور اسپیڈ سلائیڈر سے آٹو اسکرول کی رفتار اپنی سہولت کے مطابق طے کریں۔ آپ ورڈ، پی ڈی ایف، ای پب، آر ٹی ایف، پی ای ایف اور بی آر ایف فائلیں کھول اور محفوظ کر سکتے ہیں۔ اور سیو اینڈ ایکسپورٹ میں پروف ریڈنگ پی ڈی ایف تیار کریں تاکہ بصارت والے ایڈیٹرز ہر بریل سطر کے اوپر پرنٹ حروف دیکھ کر آسانی سے تصدیق کر سکیں۔',
    imageUrl: TOUR_IMAGES.urduProofread,
    imageAltEn: 'Printed interline Braille-to-print proofreading sheet next to an embossed Braille book',
    imageAltUr: 'ابھری ہوئی بریل کتاب کے ساتھ بریل اور پرنٹ کا پروف ریڈنگ صفحہ',
    demoType: 'proofread-pdf'
  },
  {
    id: 'slide-11',
    index: 11,
    durationSec: 25,
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    voiceRoleEn: 'Kore · Market Comparison & Personal Tier Freedom',
    voiceRoleUr: 'کورے · مارکیٹ موازنہ اور پرسنل اکاؤنٹ کی آزادی',
    speechStyleEn:
      'Clear, authoritative, heartfelt host comparing SBraille against Duxbury and market alternatives with honest confidence, warmth, and pride in accessible pricing.',
    speechStyleUr:
      'پُراعتماد، واضح اور پُرخلوص میزبان۔ ایس بریل کا ڈکسبری اور دیگر مارکیٹ سافٹ ویئرز سے مؤثر موازنہ کریں اور پرسنل اکاؤنٹ کی فراخدلانہ سہولیات نمایاں کریں۔',
    platformTagEn: 'Market Comparison · SBraille vs. Duxbury & Others',
    platformTagUr: 'مارکیٹ موازنہ · ایس بریل بمقابلہ ڈکسبری و دیگر',
    titleEn: 'SBraille vs. Duxbury (DBT) — Generous Personal Tier & Affordable Pro',
    titleUr: 'ایس بریل بمقابلہ ڈکسبری (DBT) — فراخدلانہ پرسنل پلان اور کم لاگت پرو',
    subtitleEn: 'Unlimited pages for 6-key typing, 1 page of choice per attempt for imported files & no daily cap!',
    subtitleUr: '۶ کلید ٹائپنگ پر لامحدود صفحات، امپورٹڈ فائلز میں ہر بار اپنی پسند کا ۱ صفحہ اور کوئی روزانہ حد نہیں!',
    highlightsEn: [
      'Free Forever Personal Tier: Unlimited pages for 6-key manual typing, or 1 page of your choice per attempt for imported files (unlimited attempts/day)',
      'All display modes unlocked on Personal accounts & zero forced promotional footer line',
      'Pro & Institutional Edition: far less costly than Duxbury (~$695+) while packing 372 tables & 260 embossers'
    ],
    highlightsUr: [
      'ہمیشہ مفت پرسنل اکاؤنٹ: ۶ کلید ٹائپنگ پر لامحدود صفحات، اور امپورٹڈ فائلز میں ہر کوشش میں اپنی پسند کا ۱ صفحہ (دن میں لامحدود بار)',
      'پرسنل اکاؤنٹ پر تمام ڈسپلے موڈز کھلے ہیں اور کوئی زبردستی کی فوٹر لائن نہیں',
      'پروفیشنل و ادارہ جاتی لائسنس: ڈکسبری (~$695+) سے کہیں کم قیمت جبکہ ۳۱۲ ٹیبلز اور ۲۲۰ ایمبوسرز کے ساتھ سب سے زیادہ فیچرز'
    ],
    narrationEn:
      'How does S Braille compare with expensive legacy software like Duxbury Braille Translator? Duxbury costs nearly seven hundred dollars per seat and locks you onto desktop PCs. S Braille is free forever for personal use with generous freedom: unlock all display modes, export or emboss unlimited pages whenever you type manually with six-key entry, or export and emboss any single page of your choice per attempt for imported files with unlimited attempts every day. And for Pro and institutional publishing, S Braille costs a fraction of Duxbury while packing three hundred twelve tables and two hundred twenty embossers.',
    narrationUr:
      'ایس بریل روایتی مہنگے سافٹ ویئرز جیسے ڈکسبری کے مقابلے میں کہاں کھڑا ہے؟ ڈکسبری کی قیمت تقریباً سات سو ڈالر ہے اور وہ صرف ڈیسک ٹاپ تک محدود ہے۔ اس کے برعکس ایس بریل ذاتی استعمال کے لیے ہمیشہ مفت ہے اور شاندار آزادی دیتا ہے: تمام ڈسپلے موڈز کھلے ہیں، چھ کلید سے خود ٹائپ کردہ دستاویز کے لامحدود صفحات ایکسپورٹ اور ایمبوس کریں، یا امپورٹ کی گئی فائلوں میں ہر بار اپنی پسند کا کوئی بھی ایک صفحہ دن میں جتنی بار چاہیں ایکسپورٹ اور ایمبوس کریں۔ اور پروفیشنل لائسنس کی قیمت سب سے کم جبکہ فیچرز سب سے زیادہ ہیں۔',
    imageUrl: TOUR_IMAGES.heroStudio,
    imageAltEn: 'Comparison showcase of SBraille v1.0 versus Duxbury Braille Translator and other Braille software',
    imageAltUr: 'ایس بریل اور ڈکسبری سمیت دیگر بریل سافٹ ویئرز کا موازنہ',
    demoType: 'market-comparison'
  },
  {
    id: 'slide-12',
    index: 12,
    durationSec: 25,
    voiceName: 'Puck',
    fallbackVoiceName: 'Puck',
    voiceRoleEn: 'Puck · Closing Host & Direct Support',
    voiceRoleUr: 'پک · اختتامی میزبان اور براہِ راست رابطہ',
    speechStyleEn:
      'Warm, heartfelt, uplifting closing narrator. Speak clearly and sincerely, reviewing key shortcuts and leaving the listener feeling empowered and warmly supported.',
    speechStyleUr:
      'پُرخلوص، پُرامید اور دلنشین اختتامی آواز۔ اہم شارٹ کٹس، شاہد سہیل ظفر سے براہِ راست رابطے اور اللہ حافظ کے پُرمحبت پیغام کے ساتھ ٹور مکمل کریں۔',
    platformTagEn: 'Master Shortcuts & Direct Support',
    platformTagUr: 'مکمل شارٹ کٹس اور براہِ راست رابطہ',
    titleEn: 'Master Shortcuts, 1-Day Pro Trial & Direct Support from the Creator',
    titleUr: 'مکمل شارٹ کٹس، ۱ روزہ پرو ٹرائل اور خالق سے براہِ راست رابطہ',
    subtitleEn: 'Alt + / Shortcuts, Alt + X Emboss, Alt + F Header/Footer, Alt + U Wizard & WhatsApp +923005155202.',
    subtitleUr: 'Alt + / شارٹ کٹس، Alt + X ایمبوسنگ، Alt + U وزرڈ اور واٹس ایپ +923005155202 پر ۱ روزہ پرو ٹرائل۔',
    highlightsEn: [
      'Alt + / Shortcuts · Alt + X Direct Emboss · Alt + F Header/Footer · Alt + U Wizard · Alt + Shift + Q Exit',
      'Message Shahid Sohail Zafar on WhatsApp (+923005155202) anytime to activate your 1-Day Full Pro Trial or Pro upgrade',
      'SBraille V1.0 — Made with love and care by Shahid Sohail Zafar (rjssz@live.com)'
    ],
    highlightsUr: [
      'Alt + / شارٹ کٹس · Alt + X براہِ راست ایمبوسنگ · Alt + F ہیڈر/فوٹر · Alt + U وزرڈ · Alt + Shift + Q ایگزٹ',
      'اپنا ۱ روزہ مفت پرو ٹرائل یا پرو اپ گریڈ حاصل کرنے کے لیے شاہد سہیل ظفر کو واٹس ایپ (+923005155202) پر پیغام بھیجیں',
      'ایس بریل ورژن ۱.۰ — شاہد سہیل ظفر کی محبت اور توجہ کے ساتھ تیار کردہ (rjssz@live.com)'
    ],
    narrationEn:
      'You are now ready to make S Braille your everyday Braille home. Remember key shortcuts: Alt X for Direct Embossing, Alt F for Running Header and Footer, Alt U for the Startup Setup Wizard, Alt Shift Q for a safe Exit with Allah Hafiz, and Alt Slash for the Shortcuts chapter. Whenever you want to try S Braille at its full potential with a one-day Pro trial or upgrade to Pro, message Shahid Sohail Zafar directly on WhatsApp at plus nine two, three zero zero, five one five, five two zero two. Thank you, happy writing, and Allah Hafiz!',
    narrationUr:
      'اب آپ ایس بریل کو اپنے روزمرہ بریل مطالعے، تحریر اور ایمبوسنگ کا بہترین ساتھی بنانے کے لیے تیار ہیں۔ اہم شارٹ کٹس یاد رکھیں: آلٹ ایکس سے براہِ راست ایمبوسنگ، آلٹ ایف سے رننگ ہیڈر اور فوٹر، آلٹ یو سے اسٹارٹ اپ وزرڈ، اور آلٹ شفٹ کیو سے اللہ حافظ کے ساتھ محفوظ ایگزٹ۔ جب بھی آپ ایک دن کا مفت پرو ٹرائل یا مکمل پرو اپ گریڈ چاہیں، شاہد سہیل ظفر کو واٹس ایپ نمبر صفر تین سو، پانچ ایک پانچ، پانچ دو صفر دو پر براہِ راست پیغام بھیجیں۔ اس پانچ منٹ کے ٹور کا شکریہ، اور اللہ حافظ!',
    imageUrl: TOUR_IMAGES.heroStudio,
    imageAltEn: 'Bright welcoming SBraille workspace ready for Braille writing, reading, and embossing',
    imageAltUr: 'بریل تحریر، مطالعہ اور ایمبوسنگ کے لیے تیار روشن ایس بریل ورک اسپیس',
    demoType: 'shortcuts-support'
  }
];

export const TOUR_TOTAL_DURATION_SEC = SBRAILLE_TOUR_SLIDES.reduce((sum, s) => sum + s.durationSec, 0);

export function getTourSlideById(slideId: string): TourSlideItem | undefined {
  return SBRAILLE_TOUR_SLIDES.find((s) => s.id === slideId);
}
