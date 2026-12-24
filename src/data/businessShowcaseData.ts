export interface BusinessShowcaseScene {
  id: string;
  index: number;
  titleEn: string;
  titleUr: string;
  voiceName: string;
  fallbackVoiceName: string;
  narrationEn: string;
  narrationUr: string;
  voiceStyleEn: string;
  voiceStyleUr: string;
}

export const BUSINESS_SHOWCASE_SCENES: BusinessShowcaseScene[] = [
  {
    id: 'scene-01',
    index: 1,
    titleEn: 'Introduction to SBraille v1.0',
    titleUr: 'ایس بریل ورژن ۱.۰ کا تعارف',
    voiceName: 'Aoede',
    fallbackVoiceName: 'Kore',
    narrationEn:
      'Welcome to SBraille v1.0 — a complete, accessible, offline-capable Braille transcription and embossing platform built for educators, NGOs, schools, and publishing presses.',
    narrationUr:
      'ایس بریل ورژن ۱.۰ میں خوش آمدید۔ یہ تعلیمی اداروں، این جی اوز اور بریل پریس کے لیے ایک مکمل اور قابلِ رسائی پلیٹ فارم ہے۔',
    voiceStyleEn: 'Confident, warm executive narrator.',
    voiceStyleUr: 'معتمد اور پُرخلوص انداز۔',
  },
  {
    id: 'scene-02',
    index: 2,
    titleEn: 'Multilingual Precision & Hardware Control',
    titleUr: 'کثیر لسانی درستگی اور ہارڈویئر کنٹرول',
    voiceName: 'Charon',
    fallbackVoiceName: 'Orus',
    narrationEn:
      'With 372 Braille tables across 331 languages, 260 embosser profiles, and 73 refreshable Braille displays, SBraille empowers teams across Windows, macOS, Linux, Android, and Web.',
    narrationUr:
      '۳۳۱ زبانوں کے ۳۷۲ بریل ٹیبلز، ۲۶۰ ایمبوسر پروفائلز اور ۷۳ بریل ڈسپلے کے ساتھ ایس بریل تمام پلیٹ فارمز پر بہترین کارکردگی دیتا ہے۔',
    voiceStyleEn: 'Clear, authoritative product specialist.',
    voiceStyleUr: 'واضح اور پُراثر انداز۔',
  },
  {
    id: 'scene-03',
    index: 3,
    titleEn: 'Affordable Licensing & Personal Support',
    titleUr: 'آسان لائسنسنگ اور ذاتی رہنمائی',
    voiceName: 'Aoede',
    fallbackVoiceName: 'Leda',
    narrationEn:
      'Personal use remains free forever, while schools, NGOs, and commercial presses enjoy simple annual plans and pay-as-you-go book conversion backed directly by the SBraille Team.',
    narrationUr:
      'ذاتی استعمال ہمیشہ مفت ہے اور اداروں کے لیے آسان سالانہ پلانز اور فی صفحہ بک کنورژن کی سہولت دستیاب ہے۔',
    voiceStyleEn: 'Warm, reassuring closing voice.',
    voiceStyleUr: 'پُرخلوص اور رہنما اختتامی انداز۔',
  },
];

export function getBusinessShowcaseSceneById(sceneId: string): BusinessShowcaseScene | undefined {
  return BUSINESS_SHOWCASE_SCENES.find((scene) => scene.id === sceneId);
}
