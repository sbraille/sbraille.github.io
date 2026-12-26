/**
 * Types and Interfaces for SBraille v1.0
 */

import type {
  BrailleDisplayBrand,
  BrailleConnectionType,
  BrailleCursorType,
  BrailleDisplayCode,
  BrailleDisplaySource,
  BrailleDisplayDeviceInfo,
  BrailleDisplayConfig
} from '../utils/brailleDisplayCatalog';

import type {
  EmbosserBrand,
  EmbosserConnectionMode,
  EmbosserDeviceModel,
  EmbosserConfig
} from '../utils/embosserEngine';

export type {
  BrailleDisplayBrand,
  BrailleConnectionType,
  BrailleCursorType,
  BrailleDisplayCode,
  BrailleDisplaySource,
  BrailleDisplayDeviceInfo,
  BrailleDisplayConfig,
  EmbosserBrand,
  EmbosserConnectionMode,
  EmbosserDeviceModel,
  EmbosserConfig
};

export type PagePreset = 
  | '11.5x12'   // Default Embosser Paper (28 total lines = 27 content + 1 header/page#, 34 content cells, 6-cell left margin outside 34)
  | '11x11.5'   // Duxbury/BANA Standard Braille Paper (25 × 40)
  | '11x8.5'    // Compact / Landscape Sheet (20 × 40)
  | '12x11.5'   // Large Production Sheet (27 × 42)
  | '11.5x11'   // Duxbury US Continuous FanFold (27 × 42)
  | 'A4'        // Duxbury European A4 (28 × 32)
  | 'Letter'    // Duxbury US Letter (25 × 30)
  | 'B5'        // B5 Sheet (24 × 28)
  | 'Pocket'    // Pocket Braille / Index Card (18 × 20)
  | 'Custom';   // Fully custom dimensions

export type HeaderLocation = 'top-left' | 'top-center' | 'top-right' | 'none';
export type FooterLocation = 'bottom-left' | 'bottom-center' | 'bottom-right' | 'none';

export type PageNumberType = 'braille-arabic' | 'braille-roman' | 'print-reference' | 'none';
export type PageNumberLocation = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'bottom-center' | 'none';

export type ParagraphIndentStyle = 'bana-2cell' | 'indent-3cell' | 'block';

export interface PageLayoutSettings {
  preset: PagePreset;
  linesPerPage: number;       // Total lines per page (default 28: header & page numbers are off by default so all 28 hold content; turning either on reserves 1 line, leaving 27 content lines)
  charsPerLine: number;       // Content characters per line (NOT reduced by left margin; default 34, range 15-55)
  margins: {
    top: number;              // Extra blank lines ABOVE page block (0-5, default 0)
    bottom: number;           // Extra blank lines BELOW page block (0-5, default 0)
    left: number;             // Binding margin cells added OUTSIDE charsPerLine on save/export/emboss (hidden on screen for easier reading; 0-10, default 6)
    right: number;            // reserved right cells inside charsPerLine (0-8, default 0)
  };
  header: {
    text: string;
    location: HeaderLocation;
    suppressFirstPage: boolean;
  };
  footer: {
    text: string;
    location: FooterLocation;
    suppressFirstPage?: boolean;
  };
  pageNumber: {
    type: PageNumberType;
    location: PageNumberLocation;
    startNumber: number;
    prefix: string;
  };
  paragraphIndent: ParagraphIndentStyle;
  appearance: {
    brailleSize: 'normal' | 'large' | 'xlarge';
    showLineRuler: boolean;
    showBindingGuide: boolean;
    highContrastDots: boolean;
  };
  brailleDisplay?: BrailleDisplayConfig;
  embosser?: EmbosserConfig;
}

export type DisplayMode = 
  | 'book-pages'    // Default Braille Page Layout (Braille dots page-by-page like Braille paper, left margin hidden on screen)
  | 'print'         // Print Display (back-translated readable text, left margin hidden on screen)
  | 'dots'          // Unicode Braille Dots (⠁⠃⠉)
  | 'ascii'         // ASCII Braille (.BRF file format)
  | 'dual'          // Dual Print & Braille View
  | 'grid'          // 6-Dot Cell Inspector / Tactile Touch
  | 'unformatted'   // Raw unformatted stream
  | 'reading';      // Focused Braille/Text Reader with customizable Auto-Scroll

export type TableCategory = 
  | 'english' 
  | 'european' 
  | 'asian' 
  | 'middle-east' 
  | 'african'
  | 'technical';

export type BuiltInLiblouisTableId =
  // African Standards (39)
  | 'af-g1'            // Afrikaans Braille Grade 1
  | 'af-g2'            // Afrikaans Braille Grade 2 (Contracted)
  | 'ak-g1'            // Akan / Twi Braille (Ghana)
  | 'am-g1'            // Amharic / Ethiopic Braille (አማርኛ)
  | 'bem-g1'           // Bemba Braille (Ichibemba — Zambia)
  | 'bm-g1'            // Bambara Braille (Bamanankan)
  | 'din-g1'           // Dinka Braille (Thuɔŋjäŋ — South Sudan)
  | 'ee-g1'            // Ewe Braille (Eʋegbe — Ghana / Togo)
  | 'ff-g1'            // Fula / Fulfulde Braille (Pulaar)
  | 'gaa-g1'           // Ga Braille (Gã — Ghana)
  | 'ha-g1'            // Hausa Braille (Hausa)
  | 'ig-g1'            // Igbo Braille (Asụsụ Igbo)
  | 'kam-g1'           // Kamba Braille (Kikamba — Kenya)
  | 'kg-g1'            // Kongo Braille (Kikongo)
  | 'ki-g1'            // Kikuyu Braille (Gĩkũyũ — Kenya)
  | 'kr-g1'            // Kanuri Braille (Nigeria / Chad)
  | 'lg-g1'            // Luganda Braille (Oluganda)
  | 'ln-g1'            // Lingala Braille (Lingála — Congo)
  | 'loz-g1'           // Lozi Braille (Silozi — Zambia)
  | 'luo-g1'           // Luo / Dholuo Braille (Kenya / Tanzania)
  | 'mg-g1'            // Malagasy Braille (Madagascar)
  | 'mos-g1'           // Mossi / Mooré Braille (Burkina Faso)
  | 'nso-g1'           // Northern Sotho / Sepedi Braille (South Africa)
  | 'ny-g1'            // Chichewa / Nyanja Braille
  | 'om-g1'            // Oromo Braille (Afaan Oromoo — Ethiopia)
  | 'rn-g1'            // Kirundi Braille (Ikirundi — Burundi)
  | 'rw-g1'            // Kinyarwanda Braille
  | 'sg-g1'            // Sango Braille (Yângâ tî Sängö — CAR)
  | 'sn-g1'            // Shona Braille (chiShona)
  | 'so-g1'            // Somali Braille (Soomaali)
  | 'ss-g1'            // Swazi / siSwati Braille (Eswatini / South Africa)
  | 'st-g1'            // Sesotho / Southern Sotho Braille
  | 'sw-g1'            // Swahili Braille Grade 1
  | 'sw-g2'            // Swahili Braille Grade 2 (Kiswahili Contracted)
  | 'ti-g1'            // Tigrinya / Ethiopic Braille (ትግርኛ)
  | 'tn-g1'            // Setswana / Tswana Braille
  | 'ts-g1'            // Xitsonga / Tsonga Braille (South Africa)
  | 've-g1'            // Tshivenda / Venda Braille (South Africa)
  | 'wo-g1'            // Wolof Braille (Senegal / Gambia)
  | 'xh-g1'            // isiXhosa Braille Grade 1
  | 'yo-g1'            // Yoruba Braille (Yorùbá)
  | 'zu-g1'            // isiZulu Braille Grade 1
  // Asian & Pacific Standards (57)
  | 'as-g1'            // Bharati Braille - Assamese (অসমীয়া)
  | 'as-g2'            // Bharati Braille - Assamese Grade 2 (Contracted)
  | 'awa-g1'           // Awadhi Braille (Bharati Devanagari)
  | 'bho-g1'           // Bhojpuri Braille (Bharati Devanagari)
  | 'bn-g1'            // Bharati Braille - Bengali (বাংলা)
  | 'bo-g1'            // Tibetan Braille (བོད་སྐད་)
  | 'ceb-g1'           // Cebuano / Bisaya Braille
  | 'ch-g1'            // Chamorro Braille (Finuʼ Chamoru — Guam)
  | 'doi-g1'           // Dogri Braille (Bharati Devanagari — डोगरी)
  | 'dz-g1'            // Dzongkha Braille (རྫོང་ཁ)
  | 'fj-g1'            // Fijian Braille (Vosa Vakaviti)
  | 'gon-g1'           // Gondi Braille (Bharati Devanagari)
  | 'gu-g1'            // Bharati Braille - Gujarati (ગુજરાતી)
  | 'haw-g1'           // Hawaiian Braille (ʻŌlelo Hawaiʻi)
  | 'hi-g1'            // Bharati Braille - Hindi (हिन्दी)
  | 'hil-g1'           // Hiligaynon / Ilonggo Braille (Philippines)
  | 'id-g1'            // Indonesian Braille (Bahasa Indonesia)
  | 'ilo-g1'           // Ilocano Braille (Ilokano — Philippines)
  | 'ja-kana'          // Japanese Braille (Tenji 点字)
  | 'jv-g1'            // Javanese Latin Braille (Basa Jawa)
  | 'km-g1'            // Khmer Braille (ភាសាខ្មែរ)
  | 'kn-g1'            // Bharati Braille - Kannada (ಕನ್ನಡ)
  | 'ko-hangul'        // Korean Braille (점자)
  | 'ko-g2'            // Korean Braille Grade 2 (Contracted 점자 약자)
  | 'kok-g1'           // Konkani Braille (Bharati Devanagari)
  | 'kru-g1'           // Kurukh / Oraon Braille (Bharati Devanagari)
  | 'lo-g1'            // Lao Braille (ພາສາລາວ)
  | 'mag-g1'           // Magahi Braille (Bharati Devanagari)
  | 'mai-g1'           // Maithili Braille (Bharati Devanagari)
  | 'mh-g1'            // Marshallese Braille (Kajin M̧ajeļ)
  | 'mi-g1'            // Māori Braille (Te Reo Māori)
  | 'ml-g1'            // Bharati Braille - Malayalam (മലയാളം)
  | 'mn-g1'            // Mongolian Braille (Монгол)
  | 'mni-g1'           // Manipuri / Meitei Braille (Bharati)
  | 'mr-g1'            // Bharati Braille - Marathi (मराठी)
  | 'ms-g1'            // Malay Braille (Bahasa Melayu)
  | 'my-g1'            // Burmese / Myanmar Braille (မြန်မာ)
  | 'ne-g1'            // Nepali Braille (नेपाली)
  | 'new-g1'           // Newari / Nepal Bhasa Braille (नेपाल भाषा)
  | 'or-g1'            // Bharati Braille - Odia / Oriya (ଓଡ଼ିଆ)
  | 'pa-g1'            // Bharati Braille - Punjabi Gurmukhi (ਪੰਜਾਬੀ)
  | 'pi-g1'            // Pali Braille (Bharati / Classical Pali)
  | 'sa-g1'            // Bharati Braille - Sanskrit (संस्कृतम्)
  | 'sat-g1'           // Santali Braille (Bharati / Ol Chiki Standard)
  | 'sd-dev-g1'        // Sindhi Devanagari Braille (Bharati)
  | 'si-g1'            // Sinhala Braille (සිංහල)
  | 'sm-g1'            // Samoan Braille (Gagana Samoa)
  | 'su-g1'            // Sundanese Latin Braille (Basa Sunda)
  | 'ta-g1'            // Bharati Braille - Tamil (தமிழ்)
  | 'te-g1'            // Bharati Braille - Telugu (తెలుగు)
  | 'tet-g1'           // Tetum Braille (Timor-Leste)
  | 'th-g1'            // Thai Braille (ภาษาไทย)
  | 'tl-g1'            // Filipino / Tagalog Braille Grade 1
  | 'tl-g2'            // Filipino / Tagalog Braille Grade 2
  | 'to-g1'            // Tongan Braille (Lea Faka-Tonga)
  | 'tpi-g1'           // Tok Pisin Braille (Papua New Guinea)
  | 'vi-g1'            // Vietnamese Braille (Tiếng Việt)
  | 'zh-hk-cantonese'  // Chinese Cantonese Braille (香港粵語點字)
  | 'zh-pinyin'        // Chinese Mandarin Pinyin Braille
  | 'zh-tw-bopomofo'   // Chinese Traditional Taiwan Bopomofo Braille (注音符號)
  // English Standards (16)
  | 'en-au-g1'         // English Australia UEB Grade 1 (ABA Uncontracted)
  | 'en-au-g2'         // English Australia UEB Grade 2 (ABA)
  | 'en-ca-g1'         // English Canada UEB Grade 1 (BLC Uncontracted)
  | 'en-ca-g2'         // English Canada UEB Grade 2 (BLC)
  | 'en-ie-g2'         // English Ireland UEB Grade 2 (INAB)
  | 'en-in-g1'         // English India Braille Grade 1 (Bharati-Aligned)
  | 'en-nz-g2'         // English New Zealand UEB Grade 2 (BANZAT)
  | 'en-ueb-g2'        // Unified English Braille Grade 2 (Contracted)
  | 'en-ueb-g1'        // Unified English Braille Grade 1 (Uncontracted)
  | 'en-ueb-comp'      // UEB Literary + Computer Technical Notation
  | 'en-us-g2'         // English US Grade 2 (BANA Contracted EBAE)
  | 'en-us-g1'         // English US Grade 1 (BANA Pre-UEB)
  | 'en-us-comp8'      // English US 8-Dot Computer Braille (en-us-comp8.ctb)
  | 'en-uk-g2'         // Standard English Braille (SEB) Grade 2
  | 'en-uk-g1'         // Standard English Braille (SEB) Grade 1
  | 'en-za-g2'         // English South Africa Grade 2 (SABA / UEB-ZA)
  // European, Eurasian & Americas Standards (91)
  | 'ab-g1'            // Abkhaz Cyrillic Braille (Аҧсуа)
  | 'ast-g1'           // Asturian Braille (Asturianu)
  | 'av-g1'            // Avar Cyrillic Braille (Авар)
  | 'ay-g1'            // Aymara Braille (Aymar aru — Andes)
  | 'az-g1'            // Azerbaijani Braille (Azərbaycan)
  | 'ba-g1'            // Bashkir Cyrillic Braille (Башҡортса)
  | 'be-g1'            // Belarusian Braille (Беларуская)
  | 'bg-g1'            // Bulgarian Braille (Български)
  | 'br-g1'            // Breton Braille (Brezhoneg)
  | 'bs-g1'            // Bosnian Braille (Bosanski)
  | 'ca-g1'            // Catalan Braille (Català)
  | 'ce-g1'            // Chechen Cyrillic Braille (Нохчийн)
  | 'chr-g1'           // Cherokee Syllabary Braille (ᏣᎳᎩ)
  | 'co-g1'            // Corsican Braille (Corsu)
  | 'cr-g1'            // Cree Canadian Syllabics Braille (ᓀᐦᐃᔭᐍᐏᐣ)
  | 'cs-g1'            // Czech Braille (Čeština)
  | 'csb-g1'           // Kashubian Braille (Kaszëbsczi)
  | 'cv-g1'            // Chuvash Cyrillic Braille (Чӑвашла)
  | 'cy-g1'            // Welsh Braille Grade 1 (Cymraeg)
  | 'cy-g2'            // Welsh Braille Grade 2 (Cymraeg Contracted)
  | 'da-g1'            // Danish Braille Grade 1 (Dansk)
  | 'da-g2'            // Danish Braille Grade 2 (Dansk Forkortet)
  | 'de-g1'            // German Grade 1 (Basisschrift)
  | 'de-g2'            // German Grade 2 (Vollschrift)
  | 'de-g3'            // German Grade 3 (Kurzschrift)
  | 'dsb-g1'           // Lower Sorbian Braille (Dolnoserbski)
  | 'el-g1'            // Greek Braille (Ελληνικά)
  | 'es-g1'            // Spanish Grade 1 (ONCE Sin contracciones)
  | 'es-g2'            // Spanish Grade 2 (ONCE Contratado)
  | 'es-mx-g1'         // Spanish Latin America / Mexico Braille Grade 1
  | 'et-g1'            // Estonian Braille (Eesti)
  | 'eu-g1'            // Basque Braille (Euskara)
  | 'fi-g1'            // Finnish Braille (Suomi)
  | 'fo-g1'            // Faroese Braille (Føroyskt)
  | 'fr-g1'            // French Grade 1 (AVH Intégral)
  | 'fr-g2'            // French Grade 2 (AVH Abrégé)
  | 'fur-g1'           // Friulian Braille (Furlan)
  | 'fy-g1'            // West Frisian Braille (Frysk)
  | 'ga-g1'            // Irish Braille (Gaeilge)
  | 'gd-g1'            // Scottish Gaelic Braille (Gàidhlig)
  | 'gl-g1'            // Galician Braille (Galego)
  | 'gn-g1'            // Guarani Braille (Avañeʼẽ — Paraguay)
  | 'gv-g1'            // Manx Gaelic Braille (Gaelg)
  | 'hr-g1'            // Croatian Braille (Hrvatski)
  | 'hsb-g1'           // Upper Sorbian Braille (Hornjoserbsce)
  | 'ht-g1'            // Haitian Creole Braille (Kreyòl Ayisyen)
  | 'hu-g1'            // Hungarian Braille (Magyar)
  | 'hy-g1'            // Armenian Braille (Հայերեն)
  | 'is-g1'            // Icelandic Braille (Íslenska)
  | 'it-g1'            // Italian Braille Grade 1
  | 'it-g2'            // Italian Braille Grade 2 (Sistema Abbreviato)
  | 'iu-g1'            // Inuktitut Canadian Syllabics Braille (ᐃᓄᒃᑎᑐᑦ)
  | 'ka-g1'            // Georgian Braille (ქართული)
  | 'kk-g1'            // Kazakh Braille (Қазақша)
  | 'kl-g1'            // Greenlandic / Kalaallisut Braille
  | 'kv-g1'            // Komi Cyrillic Braille (Коми)
  | 'kw-g1'            // Cornish Braille (Kernewek)
  | 'ky-g1'            // Kyrgyz Braille (Кыргызча)
  | 'lb-g1'            // Luxembourgish Braille (Lëtzebuergesch)
  | 'lt-g1'            // Lithuanian Braille (Lietuvių)
  | 'lv-g1'            // Latvian Braille (Latviešu)
  | 'mk-g1'            // Macedonian Braille (Македонски)
  | 'mt-g1'            // Maltese Braille (Malti)
  | 'nl-g1'            // Dutch Braille Grade 1
  | 'nl-g2'            // Dutch Braille Grade 2 (Kortschrift)
  | 'no-g1'            // Norwegian Braille Grade 1 (Norsk)
  | 'no-g2'            // Norwegian Braille Grade 2 (Norsk Kortskrift)
  | 'oc-g1'            // Occitan Braille (Occitan)
  | 'os-g1'            // Ossetian Cyrillic Braille (Ирон)
  | 'pap-g1'           // Papiamento Braille (Caribbean)
  | 'pl-g1'            // Polish Braille Grade 1 (Polski)
  | 'pl-g2'            // Polish Braille Grade 2 (Skróty Polskie)
  | 'pt-br-g1'         // Portuguese Brazil Braille Grade 1 (Grafia Braille)
  | 'pt-g1'            // Portuguese Braille Grade 1
  | 'pt-g2'            // Portuguese Braille Grade 2
  | 'qu-g1'            // Quechua Braille (Runasimi — Andes)
  | 'rm-g1'            // Romansh Braille (Rumantsch — Switzerland)
  | 'ro-g1'            // Romanian Braille (Română)
  | 'ru-g1'            // Russian Braille (Русский Брайль)
  | 'sah-g1'           // Yakut / Sakha Cyrillic Braille (Саха тыла)
  | 'sc-g1'            // Sardinian Braille (Sardu)
  | 'se-g1'            // Northern Sami Braille (Davvisámegiella)
  | 'sk-g1'            // Slovak Braille (Slovenčina)
  | 'sl-g1'            // Slovenian Braille (Slovenščina)
  | 'sq-g1'            // Albanian Braille (Shqip)
  | 'sr-g1'            // Serbian Braille (Српски)
  | 'sv-g1'            // Swedish Braille Grade 1 (Svenska)
  | 'sv-g2'            // Swedish Braille Grade 2 (Svensk Kortskrift)
  | 'tg-g1'            // Tajik Cyrillic Braille (Тоҷикӣ)
  | 'tk-g1'            // Turkmen Braille (Türkmençe)
  | 'tr-g1'            // Turkish Braille (Türkçe)
  | 'tt-g1'            // Tatar Cyrillic Braille (Татарча)
  | 'udm-g1'           // Udmurt Cyrillic Braille (Удмурт)
  | 'uk-g1'            // Ukrainian Braille (Українська)
  | 'uz-g1'            // Uzbek Latin Braille (Oʻzbekcha)
  | 'yi-g1'            // Yiddish Braille (ייִדיש)
  // Middle Eastern & Urdu / Regional Pakistani Standards (30)
  | 'ar-dz-g1'         // Arabic Algeria / Maghreb Braille Grade 1
  | 'ar-eg-g1'         // Arabic Egypt Braille Grade 1 (Egyptian Regional)
  | 'ar-g1'            // Unified Arabic Braille Grade 1
  | 'ar-g1-comp'       // Arabic Computer Braille (Technical 8-Dot / ASCII)
  | 'ar-g2'            // Unified Arabic Braille Grade 2 (Contracted)
  | 'ar-quran-g1'      // Arabic Quranic & Full Harakaat Braille (القرآن والتشكيل)
  | 'ar-sa-g1'         // Arabic Saudi Arabia / Gulf Braille Grade 1
  | 'bal-g1'           // Balochi Braille (بلوچی)
  | 'brh-g1'           // Brahui Braille (براہوئی)
  | 'ckb-g1'           // Kurdish Sorani Braille (کوردی سۆرانی)
  | 'dv-g1'            // Dhivehi / Thaana Braille (ދިވެހި)
  | 'fa-g1'            // Persian / Farsi Braille Grade 1 (فارسی)
  | 'fa-g2'            // Persian / Farsi Braille Grade 2 (فارسی - با مخفف)
  | 'he-g1'            // Israeli Hebrew Braille
  | 'hnd-g1'           // Hindko Braille (ہندکو)
  | 'khw-g1'           // Khowar / Chitrali Braille (کھوار — Pakistan)
  | 'ks-g1'            // Kashmiri Braille (کٲشُر)
  | 'ku-kmr-g1'        // Kurdish Kurmanji Braille (Kurdî)
  | 'pnb-g1'           // Punjabi Shahmukhi Braille (پنجابی شاہ مکھی)
  | 'prs-g1'           // Dari / Afghan Persian Braille (دری)
  | 'ps-g1'            // Pashto Braille (پښتو)
  | 'scl-g1'           // Shina Braille (شنا — Gilgit-Baltistan Pakistan)
  | 'sd-g1'            // Sindhi Braille (سنڌي)
  | 'skr-g1'           // Saraiki Braille (سرائیکی)
  | 'syr-g1'           // Syriac / Aramaic Classical Braille
  | 'ug-g1'            // Uyghur Braille (ئۇيغۇرچە)
  | 'ur-pk-g2'         // Urdu Pakistan Grade 2 (اردو پاکستان درجہ دوم - با مخفف)
  | 'ur-pk-g1'         // Urdu Pakistan Grade 1 (اردو پاکستان درجہ اول غیر مخفف)
  | 'ur-in-g1'         // Urdu India Braille Grade 1 (Bharati Urdu Standard)
  | 'ur-g1'            // General Urdu Braille (اردو)
  // Technical, Math & International Codes (19)
  | 'chess-braille'    // International Chess & Board Notation Braille
  | 'computer-braille' // Computer Braille Code (CBC 6/8-dot ASCII)
  | 'eo-g1'            // Esperanto Braille
  | 'fr-bfu-math'      // French Mathematical Braille (Notation Mathématique)
  | 'grc-g1'           // Ancient / Polytonic Greek Braille (Ἑλληνικά)
  | 'ia-g1'            // Interlingua International Auxiliary Braille
  | 'io-g1'            // Ido International Auxiliary Braille
  | 'ipa-braille'      // International Phonetic Alphabet Braille
  | 'la-g1'            // Classical & Liturgical Latin Braille
  | 'latex-math'       // LaTeX / TeX Scientific Source to Nemeth Math Braille
  | 'marburg-math'     // Marburg Mathematics Braille Standard
  | 'music-braille'    // International Music Braille Notation
  | 'nemeth-chem'      // Nemeth Chemistry & Science Braille Notation
  | 'nemeth-math'      // Nemeth Braille Code (Mathematics & Science)
  | 'ru-math'          // Russian / Cyrillic Scientific & Mathematical Braille
  | 'ueb-chem'         // UEB Chemistry & Chemical Equations Braille
  | 'ueb-math'         // Unified English Braille Mathematics
  | 'uk-math'          // UK / BAUK Mathematics Braille Code
  | 'wolu-math'        // Woluwe International Scientific & Math Braille
  // Additional Pakistani Regional, Middle Eastern, South Asian, African, European & Technical Standards (+49 -> 312 total)
  | 'ur-pk-quran'      // Urdu & Quranic Bilingual Braille (پاکستان اردو و قرآنی بریل)
  | 'bft-g1'           // Balti Perso-Arabic Braille (بلتی — Gilgit-Baltistan Pakistan)
  | 'bsk-g1'           // Burushaski Braille (بروشسکی — Hunza/Nagar Pakistan)
  | 'phr-g1'           // Pahari-Pothwari Braille (پہاڑی پوٹھوہاری — Azad Kashmir / Pothohar)
  | 'mvy-g1'           // Indus Kohistani Braille (کوہستانی — Khyber Pakhtunkhwa)
  | 'trw-g1'           // Torwali Braille (توروالی — Swat Kohistan Pakistan)
  | 'kls-g1'           // Kalasha Braille (کلاشہ — Chitral Pakistan)
  | 'ar-ma-g1'         // Arabic Morocco Braille Grade 1 (المغرب)
  | 'ar-iq-g1'         // Arabic Iraq / Mesopotamia Braille Grade 1 (العراق)
  | 'ar-lev-g1'        // Arabic Levant (Syria / Jordan / Lebanon / Palestine) Grade 1
  | 'hi-g2'            // Bharati Braille - Hindi Grade 2 (हिन्दी संक्षिप्त ब्रेल)
  | 'bn-g2'            // Bharati Braille - Bengali Grade 2 (বাংলা সংক্ষিপ্ত ব্রেইল)
  | 'ta-g2'            // Bharati Braille - Tamil Grade 2 (தமிழ் சுருக்க பிரெய்லி)
  | 'mr-g2'            // Bharati Braille - Marathi Grade 2 (मराठी संक्षिप्त ब्रेल)
  | 'pa-g2'            // Bharati Braille - Punjabi Gurmukhi Grade 2
  | 'gu-g2'            // Bharati Braille - Gujarati Grade 2
  | 'te-g2'            // Bharati Braille - Telugu Grade 2
  | 'raj-g1'           // Rajasthani / Marwari Braille (Bharati Devanagari)
  | 'hne-g1'           // Chhattisgarhi Braille (Bharati Devanagari)
  | 'bgc-g1'           // Haryanvi Braille (Bharati Devanagari)
  | 'tcy-g1'           // Tulu Braille (Bharati Kannada Script)
  | 'en-pk-ueb-g2'     // English Pakistan Curriculum UEB Grade 2
  | 'en-pk-ueb-g1'     // English Pakistan Curriculum UEB Grade 1
  | 'en-ie-g1'         // English Ireland UEB Grade 1 (INAB Uncontracted)
  | 'en-nz-g1'         // English New Zealand UEB Grade 1 (BANZAT Uncontracted)
  | 'en-za-g1'         // English South Africa UEB Grade 1 (SABA Uncontracted)
  | 'en-in-g2'         // English India UEB Grade 2 (Contracted)
  | 'Adlm-g1'          // Adlam / Fulani Script Braille
  | 'ady-g1'           // Adyghe / West Circassian Cyrillic Braille (Адыгабзэ)
  | 'kbd-g1'           // Kabardian / East Circassian Cyrillic Braille (Адыгэбзэ)
  | 'krc-g1'           // Karachay-Balkar Cyrillic Braille (Къарачай-Малкъар)
  | 'kum-g1'           // Kumyk Cyrillic Braille (Къумукъ)
  | 'lez-g1'           // Lezgian Cyrillic Braille (Лезги)
  | 'inh-g1'           // Ingush Cyrillic Braille (Гӏалгӏай)
  | 'myv-g1'           // Erzya Mordvin Cyrillic Braille (Эрзянь)
  | 'mdf-g1'           // Moksha Mordvin Cyrillic Braille (Мокшень)
  | 'chm-g1'           // Mari / Cheremis Cyrillic Braille (Марий)
  | 'ach-g1'           // Acholi Braille (Lwo — Uganda)
  | 'cgg-g1'           // Chiga / Rukiga Braille (Uganda)
  | 'nyn-g1'           // Nkore / Runyankore Braille (Uganda)
  | 'teo-g1'           // Teso / Ateso Braille (Uganda / Kenya)
  | 'mer-g1'           // Meru / Kimeru Braille (Kenya)
  | 'kln-g1'           // Kalenjin Braille (Kenya)
  | 'tum-g1'           // Tumbuka Braille (chiTumbuka — Malawi / Zambia)
  | 'gs8-braille'      // Gardner-Salinas 8-Dot Scientific & Math Braille Code (GS8)
  | 'nemeth-physics'   // Nemeth Physics & Engineering Formulas Braille
  | 'ueb-logic'        // UEB Symbolic Logic & Set Theory Braille Notation
  | 'comp-unicode-8dot'// Direct Unicode 8-Dot Technical & Terminal Braille
  | 'music-chord-braille' // International Braille Music Chord & Vocal Score Code
  // Global Expansion (+60 -> 372 total)
  // Middle East, South & Central Asia (+16)
  | 'ar-tn-g1'           // Arabic Tunisia Braille Grade 1
  | 'ar-ye-g1'           // Arabic Yemen Braille Grade 1
  | 'ar-sd-g1'           // Arabic Sudan Braille Grade 1
  | 'ar-ly-g1'           // Arabic Libya Braille Grade 1
  | 'glk-g1'             // Gilaki Perso-Arabic Braille (Iran)
  | 'mzn-g1'             // Mazanderani Perso-Arabic Braille (Iran)
  | 'lrc-g1'             // Northern Luri Perso-Arabic Braille (Iran)
  | 'sdh-g1'             // Southern Kurdish Perso-Arabic Braille
  | 'hno-g1'             // Northern Hindko / Hazara Braille (Pakistan)
  | 'pbt-g1'             // Southern Pashto Braille (Afghanistan / Pakistan)
  | 'haz-g1'             // Hazaragi Perso-Arabic Braille
  | 'brx-g1'             // Bodo Devanagari Braille (India)
  | 'ks-dev-g1'          // Kashmiri Devanagari Braille
  | 'bhb-g1'             // Bhili Devanagari Braille (India)
  | 'sck-g1'             // Sadri / Nagpuri Devanagari Braille
  | 'lus-g1'             // Mizo / Lushai Braille (India / Myanmar)
  // Southeast Asia & Pacific (+10)
  | 'ban-g1'             // Balinese Latin Braille (Indonesia)
  | 'bug-g1'             // Buginese Latin Braille (Indonesia)
  | 'min-g1'             // Minangkabau Braille (Indonesia)
  | 'mad-g1'             // Madurese Braille (Indonesia)
  | 'ace-g1'             // Acehnese Braille (Indonesia)
  | 'pam-g1'             // Kapampangan Braille (Philippines)
  | 'war-g1'             // Waray-Waray Braille (Philippines)
  | 'bik-g1'             // Bikol Braille (Philippines)
  | 'pag-g1'             // Pangasinan Braille (Philippines)
  | 'bi-g1'              // Bislama Braille (Vanuatu)
  // Europe & Eurasia (+15)
  | 'lij-g1'             // Ligurian Braille (Italy)
  | 'lmo-g1'             // Lombard Braille (Italy)
  | 'nap-g1'             // Neapolitan Braille (Italy)
  | 'pms-g1'             // Piedmontese Braille (Italy)
  | 'scn-g1'             // Sicilian Braille (Italy)
  | 'vec-g1'             // Venetian Braille (Italy)
  | 'gsw-g1'             // Swiss German / Alemannic Braille
  | 'nds-g1'             // Low German / Plattdeutsch Braille
  | 'bar-g1'             // Bavarian / Boarisch Braille
  | 'an-g1'              // Aragonese Braille (Spain)
  | 'wa-g1'              // Walloon Braille (Belgium)
  | 'vls-g1'             // West Flemish Braille (Belgium / Netherlands)
  | 'szl-g1'             // Silesian Braille (Poland)
  | 'rue-g1'             // Rusyn Cyrillic Braille (Carpathian)
  | 'tyv-g1'             // Tuvan Cyrillic Braille (Siberia)
  // Africa (+12)
  | 'ewo-g1'             // Ewondo Braille (Cameroon)
  | 'fuc-g1'             // Pulaar Braille (Senegal / Guinea)
  | 'dyu-g1'             // Dyula / Jula Braille (Ivory Coast / Burkina Faso)
  | 'sus-g1'             // Susu Braille (Guinea / Sierra Leone)
  | 'tem-g1'             // Temne Braille (Sierra Leone)
  | 'men-g1'             // Mende Braille (Sierra Leone / Liberia)
  | 'tiv-g1'             // Tiv Braille (Nigeria)
  | 'efi-g1'             // Efik Braille (Nigeria)
  | 'kmb-g1'             // Kimbundu Braille (Angola)
  | 'umb-g1'             // Umbundu Braille (Angola)
  | 'her-g1'             // Herero Braille (Namibia)
  | 'lgg-g1'             // Lugbara Braille (Uganda / DRC)
  // Americas Indigenous & International Variants (+7)
  | 'nv-g1'              // Navajo Braille (Diné bizaad)
  | 'nah-g1'             // Nahuatl Braille (Mexico)
  | 'yua-g1'             // Yucatec Maya Braille (Mexico)
  | 'arn-g1'             // Mapudungun Braille (Chile / Argentina)
  | 'en-sg-g2'           // English Singapore UEB Grade 2
  | 'pt-ao-g1'           // Portuguese Angola Braille Grade 1
  | 'fr-ca-g1';          // French Canada Braille Grade 1

export type LiblouisTableId = BuiltInLiblouisTableId | (string & {});

export type CustomRuleScope = 'always' | 'word' | 'prefix' | 'suffix';

export interface CustomBrailleRule {
  id: string;
  print: string;
  scope: CustomRuleScope;
  dotsInput: string;
  ascii: string;
  note?: string;
}

export interface CustomBrailleTable {
  id: string;
  name: string;
  language: string;
  grade: string;
  category: TableCategory;
  description: string;
  baseTableId?: BuiltInLiblouisTableId | 'none';
  rules: CustomBrailleRule[];
  updatedAt: number;
}

export interface LiblouisTableMeta {
  id: LiblouisTableId;
  name: string;
  language: string;
  grade: string;
  category: TableCategory;
  description: string;
  isCustom?: boolean;
  baseTableId?: BuiltInLiblouisTableId | 'none';
  customRuleCount?: number;
}

export interface UnknownCharInfo {
  char: string;
  codePoint: string;
  count: number;
  sampleContext: string;
}

export type PerkinsInputMode = 'accumulator' | 'direct-chord';
export type PerkinsKeyLayout = 'standard-arc' | 'natural-v' | 'straight';

export type ExternalKeyMapping = 'fds-jkl' | 'sdf-jkl';

export interface ExternalKeyboardConfig {
  enabled: boolean;
  mapping: ExternalKeyMapping;
  chordWindowMs: number;       // default 50ms window for simultaneous physical keypresses
  eightDot: boolean;
}

export interface FormattedPage {
  pageNumber: number;
  lines: string[];           // ASCII braille lines formatted to exact width
  unicodeLines: string[];    // Unicode braille lines
  printLines: string[];      // Back-translated or paired print lines
  unformattedText?: string;  // Raw continuous ASCII braille body text for this page (no margins, headers, footers, page numbers, or forced line breaks)
}

export interface FormattedBook {
  pages: FormattedPage[];
  totalPages: number;
  formattedBrf: string;       // with Form Feeds (\x0C) and margin padding
  unformattedBrf: string;     // continuous ASCII braille stream
  formattedUnicode: string;
  unformattedUnicode: string;
}
