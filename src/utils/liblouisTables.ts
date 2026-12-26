/**
 * Liblouis Braille Translation Tables & Translation Engine
 * Comprehensive global Liblouis translation tables for Urdu (Pakistan), English,
 * European, Middle Eastern, Asian, and Technical/Mathematical braille systems.
 * Implements authentic Pakistan Urdu Braille (ur-pk-g1.utb & ur-pk-g2.ctb) and
 * verified 6-dot Braille mappings using North American Braille ASCII (ASCII 32..95).
 */

import {
  BuiltInLiblouisTableId,
  CustomBrailleRule,
  LiblouisTableId,
  LiblouisTableMeta,
  UnknownCharInfo
} from '../types/braille';
import {
  asciiCharToMask,
  asciiToUnicode,
  describeCell,
  dotListToMask,
  maskToAsciiChar,
  maskToDotList,
  unicodeToAscii
} from './brailleCore';
import {
  getCustomTableById,
  getRulesForTable,
  loadCustomTables,
  loadTableOverrides
} from './customTablesStore';
import {
  ABKHAZ_EXTRA,
  AFRIKAANS_G2_WORDS,
  AKAN_SPECIAL,
  ALBANIAN_SPECIAL,
  ARABIC_QURAN_EXTRA,
  ARMENIAN_BRAILLE,
  ASSAMESE_EXTRA,
  ASSAMESE_G2_WORDS,
  AYMARA_SPECIAL,
  AZERBAIJANI_SPECIAL,
  BALOCHI_EXTRA,
  BAMBARA_SPECIAL,
  BASHKIR_EXTRA,
  BASQUE_SPECIAL,
  BELARUSIAN_EXTRA,
  BOPOMOFO_BRAILLE,
  BRAHUI_EXTRA,
  BRETON_SPECIAL,
  CATALAN_SPECIAL,
  CHEROKEE_SYLLABARY,
  CHUVASH_EXTRA,
  CORSICAN_SPECIAL,
  CROATIAN_SPECIAL,
  DANISH_G2_WORDS,
  DHIVEHI_THAANA_BRAILLE,
  DUTCH_G2_WORDS,
  ESTONIAN_SPECIAL,
  EWE_SPECIAL,
  FAROESE_SPECIAL,
  FILIPINO_G2_WORDS,
  FILIPINO_SPECIAL,
  FRENCH_MATH_SYMBOLS,
  FRISIAN_SPECIAL,
  FULA_SPECIAL,
  GALICIAN_SPECIAL,
  GEORGIAN_BRAILLE,
  GUARANI_SPECIAL,
  HAITIAN_SPECIAL,
  HAUSA_SPECIAL,
  HAWAIIAN_SPECIAL,
  HINDKO_EXTRA,
  ICELANDIC_SPECIAL,
  IGBO_SPECIAL,
  INUKTITUT_SYLLABICS,
  ITALIAN_G2_WORDS,
  KASHMIRI_EXTRA,
  KAZAKH_EXTRA,
  KHMER_BRAILLE,
  KIKUYU_SPECIAL,
  KURDISH_KURMANJI_SPECIAL,
  KURDISH_SORANI_EXTRA,
  KYRGYZ_EXTRA,
  LAO_BRAILLE,
  LATIN_SPECIAL,
  LATVIAN_SPECIAL,
  LINGALA_SPECIAL,
  LITHUANIAN_SPECIAL,
  LUXEMBOURGISH_SPECIAL,
  MACEDONIAN_EXTRA,
  MALTESE_SPECIAL,
  MAORI_SPECIAL,
  MARBURG_MATH_SYMBOLS,
  MONGOLIAN_EXTRA,
  MYANMAR_BRAILLE,
  NORWEGIAN_G2_WORDS,
  OCCITAN_SPECIAL,
  ODIA_BRAILLE,
  PAPIAMENTO_SPECIAL,
  PERSIAN_G2_WORDS,
  POLISH_G2_WORDS,
  POLYNESIAN_SPECIAL,
  POLYTONIC_GREEK_EXTRA,
  PUNJABI_SHAHMUKHI_EXTRA,
  QUECHUA_SPECIAL,
  ROMANSH_SPECIAL,
  SANSKRIT_EXTRA,
  SARAIKI_EXTRA,
  SCOTTISH_GAELIC_SPECIAL,
  SEPEDI_SPECIAL,
  SERBIAN_EXTRA,
  SETSWANA_SPECIAL,
  SLOVAK_SPECIAL,
  SLOVENIAN_SPECIAL,
  SUNDANESE_SPECIAL,
  SWEDISH_G2_WORDS,
  TAJIK_EXTRA,
  TATAR_EXTRA,
  THAI_BRAILLE,
  TIBETAN_BRAILLE,
  translateEthiopicChar,
  TURKMEN_SPECIAL,
  UEB_CHEM_SYMBOLS,
  UK_MATH_SYMBOLS,
  UYGHUR_EXTRA,
  UZBEK_SPECIAL,
  WELSH_G2_WORDS,
  WOLOF_SPECIAL,
  YORUBA_SPECIAL
} from './extendedBrailleMaps';

export const LIBLOUIS_TABLES: LiblouisTableMeta[] = [
  {
    id: 'af-g1',
    name: 'Afrikaans Braille (Grade 1)',
    language: 'Afrikaans',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Standard South African Afrikaans uncontracted braille with circumflex and diaeresis vowels (ê, ë, î, ï, ô, ö, û, ü).'
  },
  {
    id: 'sq-g1',
    name: 'Albanian Braille (Shqip)',
    language: 'Albanian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Albanian Braille (sq.ctb) with ç and ë letters.'
  },
  {
    id: 'am-g1',
    name: 'Amharic / Ethiopic Braille (አማርኛ)',
    language: 'Amharic',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ethiopic Ge\'ez 6-dot Braille for Amharic syllabary (ሀ–ፐ), Ethiopic numerals, and punctuation.'
  },
  {
    id: 'ar-g1',
    name: 'Arabic Grade 1 — Unified Arabic (العربية - غیر مخفف)',
    language: 'Arabic',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Unified Arabic Braille code (ar-ar-g1) for Arabic letters, hamza forms, shadda, and harakat.'
  },
  {
    id: 'ar-g2',
    name: 'Arabic Grade 2 — Contracted Unified Arabic (العربية - با مخفف)',
    language: 'Arabic',
    grade: 'Contracted (Grade 2)',
    category: 'middle-east',
    description: 'Contracted Unified Arabic Braille (ar-ar-g2) with standard high-frequency Arabic word and preposition contractions.'
  },
  {
    id: 'hy-g1',
    name: 'Armenian Braille (Հայերեն)',
    language: 'Armenian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Armenian 6-dot Braille (hy.ctb) covering the full Armenian alphabet (ա–ֆ) and punctuation.'
  },
  {
    id: 'as-g1',
    name: 'Assamese Braille — Bharati (অসমীয়া)',
    language: 'Assamese',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Assamese script including ৰ and ৱ, vowels, matras, and numerals.'
  },
  {
    id: 'az-g1',
    name: 'Azerbaijani Braille (Azərbaycan)',
    language: 'Azerbaijani',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Azerbaijani Latin Braille with ç, ə, ğ, ı, ö, ş, and ü.'
  },
  {
    id: 'bal-g1',
    name: 'Balochi Braille (بلوچی)',
    language: 'Balochi',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Pakistan and Iran Balochi Perso-Arabic Braille covering Balochi consonants, retroflex letters, and numerals.'
  },
  {
    id: 'eu-g1',
    name: 'Basque Braille (Euskara)',
    language: 'Basque',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Basque literary Braille (eu.ctb) with ñ and accented vowels.'
  },
  {
    id: 'be-g1',
    name: 'Belarusian Braille (Беларуская)',
    language: 'Belarusian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Belarusian Cyrillic Braille (be-in-g1) including і and ў.'
  },
  {
    id: 'bn-g1',
    name: 'Bengali Braille — Bharati (বাংলা)',
    language: 'Bengali',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Bengali script, consonants, independent vowels, and vowel matras.'
  },
  {
    id: 'bg-g1',
    name: 'Bulgarian Braille (Български)',
    language: 'Bulgarian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Bulgarian Cyrillic Braille (bg.ctb) covering the full Bulgarian alphabet.'
  },
  {
    id: 'my-g1',
    name: 'Burmese / Myanmar Braille (မြန်မာ)',
    language: 'Burmese (Myanmar)',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Myanmar 6-dot Braille (my-g1) for Burmese consonants, vowel signs, medials, and numerals.'
  },
  {
    id: 'ca-g1',
    name: 'Catalan Braille (Català)',
    language: 'Catalan',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Catalan Braille (ca-g1) with accented vowels (à, é, è, í, ï, ó, ò, ú, ü), ç, and punt volat (·).'
  },
  {
    id: 'zh-pinyin',
    name: 'Chinese Mandarin Braille (汉语拼音点字)',
    language: 'Chinese',
    grade: 'Standard Pinyin',
    category: 'asian',
    description: 'Mainland Chinese Pinyin Braille initials, finals, and tone marks.'
  },
  {
    id: 'la-g1',
    name: 'Classical Latin Braille (Latina)',
    language: 'Latin',
    grade: 'Uncontracted (Grade 1)',
    category: 'technical',
    description: 'Classical and Liturgical Latin Braille with macron vowels (ā, ē, ī, ō, ū) and æ/œ ligatures.'
  },
  {
    id: 'computer-braille',
    name: 'Computer Braille Code (CBC)',
    language: 'Code',
    grade: 'Verbatim 6/8-dot',
    category: 'technical',
    description: 'Direct 1-to-1 verbatim ASCII Braille code representation without literary indicators.'
  },
  {
    id: 'hr-g1',
    name: 'Croatian Braille (Hrvatski)',
    language: 'Croatian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Croatian Braille (hr-g1) with č, ć, đ, š, and ž.'
  },
  {
    id: 'cs-g1',
    name: 'Czech Braille (Čeština)',
    language: 'Czech',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Czech Braille (cs-g1) with háček and acute accented letters (á, č, ď, é, ě, í, ň, ó, ř, š, ť, ú, ů, ý, ž).'
  },
  {
    id: 'da-g1',
    name: 'Danish Braille (Dansk)',
    language: 'Danish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Danish 6-dot Braille (da-dk-g16) with æ, ø, and å.'
  },
  {
    id: 'nl-g1',
    name: 'Dutch Braille (Nederlands)',
    language: 'Dutch',
    grade: 'Standard',
    category: 'european',
    description: 'Standard Dutch unified braille code with accented vowels and ij digraph.'
  },
  {
    id: 'en-uk-g1',
    name: 'English (UK SEB) Grade 1',
    language: 'English (UK)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'United Kingdom Standard English Braille uncontracted letter-by-letter table.'
  },
  {
    id: 'en-uk-g2',
    name: 'English (UK SEB) Grade 2',
    language: 'English (UK)',
    grade: 'Contracted (SEB)',
    category: 'english',
    description: 'United Kingdom Standard English Braille contracted rules.'
  },
  {
    id: 'en-us-g1',
    name: 'English (US / BANA) Grade 1',
    language: 'English (US)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Traditional American uncontracted braille.'
  },
  {
    id: 'en-us-g2',
    name: 'English (US / BANA) Grade 2',
    language: 'English (US)',
    grade: 'Contracted (EBAE)',
    category: 'english',
    description: 'Traditional American Pre-UEB contracted braille (EBAE).'
  },
  {
    id: 'en-ueb-g1',
    name: 'English — Unified English Braille (UEB) Grade 1',
    language: 'English',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Letter-for-letter Unified English Braille without contractions.'
  },
  {
    id: 'en-ueb-g2',
    name: 'English — Unified English Braille (UEB) Grade 2',
    language: 'English',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'International standard contracted Unified English Braille with whole-word, initial-letter, final-letter, and shortform signs.'
  },
  {
    id: 'eo-g1',
    name: 'Esperanto Braille',
    language: 'Esperanto',
    grade: 'Standard',
    category: 'technical',
    description: 'International Esperanto Braille with circumflex consonants (ĉ, ĝ, ĥ, ĵ, ŝ, ŭ).'
  },
  {
    id: 'et-g1',
    name: 'Estonian Braille (Eesti)',
    language: 'Estonian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Estonian Braille (et-g0) with ä, ö, õ, ü, š, and ž.'
  },
  {
    id: 'tl-g1',
    name: 'Filipino / Tagalog Braille (Grade 1)',
    language: 'Filipino (Tagalog)',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Philippine uncontracted Filipino/Tagalog Braille including ñ and accented vowels.'
  },
  {
    id: 'tl-g2',
    name: 'Filipino / Tagalog Braille (Grade 2)',
    language: 'Filipino (Tagalog)',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Philippine contracted Filipino/Tagalog Braille (fil-g2) with high-frequency word contractions (ang, mga, ng, sa, na, para, hindi).'
  },
  {
    id: 'fi-g1',
    name: 'Finnish Braille (Suomi)',
    language: 'Finnish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Finnish Braille (fi.utb) with ä, ö, and å.'
  },
  {
    id: 'fr-g1',
    name: 'French Grade 1 (Intégral)',
    language: 'French',
    grade: 'Intégral (Grade 1)',
    category: 'european',
    description: 'AVH French uncontracted braille with accents, cedillas, and ligature signs.'
  },
  {
    id: 'fr-g2',
    name: 'French Grade 2 (Abrégé)',
    language: 'French',
    grade: 'Abrégé (Grade 2)',
    category: 'european',
    description: 'AVH French contracted braille standard.'
  },
  {
    id: 'ka-g1',
    name: 'Georgian Braille (ქართული)',
    language: 'Georgian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Georgian Mkhedruli Braille (ka.utb) covering all 33 Georgian letters (ა–ჰ).'
  },
  {
    id: 'de-g1',
    name: 'German Grade 1 (Basisschrift)',
    language: 'German',
    grade: 'Basisschrift (Grade 1)',
    category: 'european',
    description: 'BLISTA German standard uncontracted braille with umlauts (ä, ö, ü) and ß.'
  },
  {
    id: 'de-g2',
    name: 'German Grade 2 (Vollschrift)',
    language: 'German',
    grade: 'Vollschrift (Grade 2)',
    category: 'european',
    description: 'Standard German groupsign braille (sch, ch, ei, au, eu, äu, ie, st).'
  },
  {
    id: 'de-g3',
    name: 'German Grade 3 (Kurzschrift)',
    language: 'German',
    grade: 'Kurzschrift (Grade 3)',
    category: 'european',
    description: 'Advanced condensed German shorthand braille.'
  },
  {
    id: 'el-g1',
    name: 'Greek Braille (Ελληνικά)',
    language: 'Greek',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Modern Greek Braille (el.ctb) covering Greek alphabet, diphthongs, and tonic accented vowels.'
  },
  {
    id: 'gu-g1',
    name: 'Gujarati Braille — Bharati (ગુજરાતી)',
    language: 'Gujarati',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille standard for Gujarati script, vowels, matras, and Gujarati numerals.'
  },
  {
    id: 'ha-g1',
    name: 'Hausa Braille (Hausa)',
    language: 'Hausa',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Hausa Braille (ha-g1) including hooked implosive consonants (ɓ, ɗ, ƙ, ƴ).'
  },
  {
    id: 'he-g1',
    name: 'Hebrew Braille (עברית)',
    language: 'Hebrew',
    grade: 'Standard',
    category: 'middle-east',
    description: 'Standard Israeli Hebrew Braille (Alef to Tav).'
  },
  {
    id: 'hi-g1',
    name: 'Hindi Braille — Bharati (हिन्दी)',
    language: 'Hindi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Bharati Braille for Devanagari Hindi script & vowel matras.'
  },
  {
    id: 'hu-g1',
    name: 'Hungarian Braille (Magyar)',
    language: 'Hungarian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Hungarian Braille (hu-hu-g1) with acute, umlaut, and double-acute vowels (á, é, í, ó, ö, ő, ú, ü, ű).'
  },
  {
    id: 'is-g1',
    name: 'Icelandic Braille (Íslenska)',
    language: 'Icelandic',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Icelandic Braille (is.ctb) with á, ð, é, í, ó, ú, ý, þ, æ, and ö.'
  },
  {
    id: 'id-g1',
    name: 'Indonesian Braille (Bahasa Indonesia)',
    language: 'Indonesian',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Indonesian uncontracted literary Braille (id-g1).'
  },
  {
    id: 'ipa-braille',
    name: 'International Phonetic Alphabet (IPA)',
    language: 'Linguistics',
    grade: 'Standard',
    category: 'technical',
    description: 'Standard IPA Braille for phonetic transcriptions.'
  },
  {
    id: 'ga-g1',
    name: 'Irish Braille (Gaeilge)',
    language: 'Irish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Irish Gaelic Braille (ga-g1) with síneadh fada vowels (á, é, í, ó, ú).'
  },
  {
    id: 'xh-g1',
    name: 'isiXhosa Braille (Grade 1)',
    language: 'isiXhosa',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South African isiXhosa uncontracted literary Braille (xh-za-g1).'
  },
  {
    id: 'zu-g1',
    name: 'isiZulu Braille (Grade 1)',
    language: 'isiZulu',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South African isiZulu uncontracted literary Braille (zu-za-g1).'
  },
  {
    id: 'it-g1',
    name: 'Italian Braille (Italiano)',
    language: 'Italian',
    grade: 'Standard',
    category: 'european',
    description: 'Italian standard uncontracted braille with accented vowels (à, è, é, ì, ò, ù).'
  },
  {
    id: 'ja-kana',
    name: 'Japanese Braille (Tenji 日本点字)',
    language: 'Japanese',
    grade: 'Standard Kana',
    category: 'asian',
    description: 'Traditional 6-dot Japanese Tenji Hiragana & Katakana syllabary.'
  },
  {
    id: 'kn-g1',
    name: 'Kannada Braille — Bharati (ಕನ್ನಡ)',
    language: 'Kannada',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Kannada alphabet, vowel signs, and numerals.'
  },
  {
    id: 'ks-g1',
    name: 'Kashmiri Braille (کٲشُر)',
    language: 'Kashmiri',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Kashmiri Perso-Arabic Braille including Kashmiri vowel signs (ٲ، ٳ، ۆ، ۄ، ؠ، ێ، ۍ) and consonants.'
  },
  {
    id: 'kk-g1',
    name: 'Kazakh Braille (Қазақша)',
    language: 'Kazakh',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Kazakh Cyrillic Braille (kk.utb) including ә, ғ, қ, ң, ө, ұ, ү, һ, and і.'
  },
  {
    id: 'km-g1',
    name: 'Khmer Braille (ភាសាខ្មែរ)',
    language: 'Khmer',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Cambodian Khmer Braille (km-g1) covering Khmer consonants, dependent vowels, and numerals.'
  },
  {
    id: 'ko-hangul',
    name: 'Korean Braille (Hangul 점자)',
    language: 'Korean',
    grade: 'Standard',
    category: 'asian',
    description: 'Korean 6-dot Hangul Jamo braille engine.'
  },
  {
    id: 'ckb-g1',
    name: 'Kurdish Sorani Braille (کوردی سۆرانی)',
    language: 'Kurdish (Sorani)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Central Kurdish Sorani Braille (ckb-g1) covering ڕ، ڵ، ڤ، ێ، ۆ، ە، پ، چ، ژ، گ and Arabic-Kurdish letters.'
  },
  {
    id: 'lo-g1',
    name: 'Lao Braille (ພາສາລາວ)',
    language: 'Lao',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Lao 6-dot Braille (lo-g1) for Lao consonants, vowels, tone marks, and numerals.'
  },
  {
    id: 'lv-g1',
    name: 'Latvian Braille (Latviešu)',
    language: 'Latvian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Latvian Braille (lv.ctb) with macrons, cedillas, and carons (ā, č, ē, ģ, ī, ķ, ļ, ņ, š, ū, ž).'
  },
  {
    id: 'lt-g1',
    name: 'Lithuanian Braille (Lietuvių)',
    language: 'Lithuanian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Lithuanian Braille (lt-6dot.utb) with ą, č, ę, ė, į, š, ų, ū, and ž.'
  },
  {
    id: 'ms-g1',
    name: 'Malay Braille (Bahasa Melayu)',
    language: 'Malay',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Malaysian Bahasa Melayu uncontracted literary Braille.'
  },
  {
    id: 'ml-g1',
    name: 'Malayalam Braille — Bharati (മലയാളം)',
    language: 'Malayalam',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Malayalam script, vowels, chillu letters, and matras.'
  },
  {
    id: 'mr-g1',
    name: 'Marathi Braille — Bharati (मराठी)',
    language: 'Marathi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Devanagari Marathi script including ळ and vowel matras.'
  },
  {
    id: 'marburg-math',
    name: 'Marburg Mathematics Braille',
    language: 'Technical',
    grade: 'Math/Science',
    category: 'technical',
    description: 'European Marburg mathematical Braille standard for algebra, calculus, and scientific notation.'
  },
  {
    id: 'mn-g1',
    name: 'Mongolian Braille (Монгол)',
    language: 'Mongolian',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Mongolian Cyrillic Braille (mn-in-g1) including ө and ү.'
  },
  {
    id: 'music-braille',
    name: 'Music Braille (International)',
    language: 'Music',
    grade: 'Standard',
    category: 'technical',
    description: 'International music braille notation for notes, octave marks, accidentals, and barlines.'
  },
  {
    id: 'nemeth-math',
    name: 'Nemeth Braille Code (Mathematics)',
    language: 'Technical',
    grade: 'Math/Science',
    category: 'technical',
    description: 'BANA standard Nemeth Code with dropped digits and mathematical operators.'
  },
  {
    id: 'ne-g1',
    name: 'Nepali Braille — Bharati (नेपाली)',
    language: 'Nepali',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Nepali Devanagari Bharati Braille with vowels, consonants, and Nepali numerals.'
  },
  {
    id: 'no-g1',
    name: 'Norwegian Braille (Norsk)',
    language: 'Norwegian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Norwegian Braille (no-no-g0) with æ, ø, and å.'
  },
  {
    id: 'or-g1',
    name: 'Odia / Oriya Braille — Bharati (ଓଡ଼ିଆ)',
    language: 'Odia',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille standard for Odia (Oriya) script, consonants, vowels, matras, and numerals.'
  },
  {
    id: 'ps-g1',
    name: 'Pashto Braille (پښتو)',
    language: 'Pashto',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Standard Pashto Braille covering all Pashto letters (ټ، ځ، څ، ډ، ړ، ږ، ښ، ګ، ڼ، ې، ۍ) and numerals.'
  },
  {
    id: 'fa-g1',
    name: 'Persian / Farsi Braille (فارسی)',
    language: 'Persian (Farsi)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Standard Iranian Persian Braille (fa-ir-g1) for پ، چ، ژ، گ، ک، ی and Persian numerals.'
  },
  {
    id: 'pl-g1',
    name: 'Polish Braille (Polski)',
    language: 'Polish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Polish 6-dot Braille with Polish diacritics (ą, ć, ę, ł, ń, ó, ś, ź, ż).'
  },
  {
    id: 'pt-g1',
    name: 'Portuguese Grade 1 (Português)',
    language: 'Portuguese',
    grade: 'Grau 1',
    category: 'european',
    description: 'Standard Portuguese braille with tilde (ã, õ), circumflex, grave, acute, and cedilla (ç).'
  },
  {
    id: 'pt-g2',
    name: 'Portuguese Grade 2 (Abreviado)',
    language: 'Portuguese',
    grade: 'Grau 2 Contratado',
    category: 'european',
    description: 'Contracted Portuguese braille.'
  },
  {
    id: 'pa-g1',
    name: 'Punjabi Braille — Gurmukhi (ਪੰਜਾਬੀ)',
    language: 'Punjabi (Gurmukhi)',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Gurmukhi Punjabi script, vowels, tippi, bindi, and addak.'
  },
  {
    id: 'ro-g1',
    name: 'Romanian Braille (Română)',
    language: 'Romanian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Romanian Braille (ro-g0) with ă, â, î, ș, and ț.'
  },
  {
    id: 'ru-g1',
    name: 'Russian Braille (Русский Брайль)',
    language: 'Russian',
    grade: 'Standard',
    category: 'european',
    description: 'Standard Russian Cyrillic Braille (А-Я, punctuation, numbers).'
  },
  {
    id: 'sa-g1',
    name: 'Sanskrit Braille — Bharati (संस्कृतम्)',
    language: 'Sanskrit',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Classical Sanskrit Devanagari Bharati Braille (sa-in-g1) with avagraha (ऽ), visarga, anusvara, and double danda.'
  },
  {
    id: 'skr-g1',
    name: 'Saraiki Braille (سرائیکی)',
    language: 'Saraiki',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Pakistan Saraiki Braille covering Saraiki implosive and retroflex letters (ٻ، ڄ، ݙ، ڳ، ݨ) plus full Urdu letters.'
  },
  {
    id: 'sr-g1',
    name: 'Serbian Braille (Српски)',
    language: 'Serbian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Serbian Cyrillic and Latin Braille (sr-g1) with ђ, ј, љ, њ, ћ, џ and č, ć, đ, š, ž.'
  },
  {
    id: 'sd-g1',
    name: 'Sindhi Braille (سنڌي)',
    language: 'Sindhi',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Pakistan Sindhi Braille covering Sindhi implosive and aspirated letters (ٻ، ڀ، ٿ، ٽ، ٺ، ڦ، ڄ، ڃ، ڇ، ڌ، ڊ، ڍ، ڏ، ڙ، ڱ، ڳ، ڻ) and numerals.'
  },
  {
    id: 'si-g1',
    name: 'Sinhala Braille (සිංහල)',
    language: 'Sinhala',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Sri Lankan Sinhala Braille (si-lk-g1) for Sinhala consonants and vowel signs.'
  },
  {
    id: 'sk-g1',
    name: 'Slovak Braille (Slovenčina)',
    language: 'Slovak',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Slovak Braille (sk-g1) with á, ä, č, ď, é, í, ĺ, ľ, ň, ó, ô, ŕ, š, ť, ú, ý, and ž.'
  },
  {
    id: 'sl-g1',
    name: 'Slovenian Braille (Slovenščina)',
    language: 'Slovenian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Slovenian Braille (sl-si-g1) with č, š, and ž.'
  },
  {
    id: 'so-g1',
    name: 'Somali Braille (Soomaali)',
    language: 'Somali',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Standard Somali Latin uncontracted literary Braille.'
  },
  {
    id: 'es-g1',
    name: 'Spanish Grade 1 (Grado 1)',
    language: 'Spanish',
    grade: 'Sin contracciones',
    category: 'european',
    description: 'ONCE standard Spanish braille with accented vowels (á, é, í, ó, ú, ü, ñ) and inverted punctuation.'
  },
  {
    id: 'es-g2',
    name: 'Spanish Grade 2 (Grado 2)',
    language: 'Spanish',
    grade: 'Contratado',
    category: 'european',
    description: 'ONCE contracted Spanish braille with common word and syllable signs.'
  },
  {
    id: 'sw-g1',
    name: 'Swahili Braille (Kiswahili)',
    language: 'Swahili',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'East African Swahili uncontracted literary Braille (sw-ke-g1).'
  },
  {
    id: 'sv-g1',
    name: 'Swedish Braille (Svenska)',
    language: 'Swedish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Swedish Braille (sv-g0) with å, ä, and ö.'
  },
  {
    id: 'ta-g1',
    name: 'Tamil Braille — Bharati (தமிழ்)',
    language: 'Tamil',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Tamil alphabet and vowel markers.'
  },
  {
    id: 'te-g1',
    name: 'Telugu Braille — Bharati (తెలుగు)',
    language: 'Telugu',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Braille for Telugu script, consonants, independent vowels, and vowel matras.'
  },
  {
    id: 'th-g1',
    name: 'Thai Braille (ภาษาไทย)',
    language: 'Thai',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Thai 6-dot Braille (th-g0) covering Thai consonants (ก–ฮ), vowels, tone marks, and Thai digits.'
  },
  {
    id: 'tr-g1',
    name: 'Turkish Braille (Türkçe)',
    language: 'Turkish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Turkish Braille (tr-g1) with ç, ğ, ı, İ, ö, ş, and ü.'
  },
  {
    id: 'ueb-math',
    name: 'UEB Technical & Mathematics',
    language: 'Technical',
    grade: 'UEB Math',
    category: 'technical',
    description: 'Unified English Braille guidelines for technical and mathematical material.'
  },
  {
    id: 'uk-g1',
    name: 'Ukrainian Braille (Українська)',
    language: 'Ukrainian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Ukrainian Cyrillic Braille (uk.utb) including ґ, є, і, and ї.'
  },
  {
    id: 'ur-g1',
    name: 'Urdu Braille General (اردو)',
    language: 'Urdu',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'General unified Urdu Nastaliq uncontracted braille standard.'
  },
  {
    id: 'ur-pk-g1',
    name: 'Urdu Pakistan Grade 1 (اردو پاکستان درجہ اول - غیر مخفف)',
    language: 'Urdu (Pakistan) · English · Arabic',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Multilingual Grade 1 table: Urdu Pakistan Grade 1 (uncontracted) + English UEB Grade 1 (wrapped in Dots 6 2-3-5-6 ... 2-3-5-6 3) + Arabic Grade 1 uncontracted via ==Arabic==.'
  },
  {
    id: 'ur-pk-g2',
    name: 'Urdu Pakistan Grade 2 (اردو پاکستان درجہ دوم - با مخفف)',
    language: 'Urdu (Pakistan) · English · Arabic',
    grade: 'Contracted (Grade 2)',
    category: 'middle-east',
    description: 'Default multilingual book table: Urdu Pakistan Grade 2 (contracted) + English UEB Grade 2 (wrapped in Dots 6 2-3-5-6 ... 2-3-5-6 3) + Arabic Grade 1 uncontracted via ==Arabic==.'
  },
  {
    id: 'ug-g1',
    name: 'Uyghur Braille (ئۇيغۇرچە)',
    language: 'Uyghur',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Standard Uyghur Arabic-script Braille (ug-g1) covering all Uyghur vowels (ە، ۆ، ۇ، ۈ، ې، ى) and consonants.'
  },
  {
    id: 'vi-g1',
    name: 'Vietnamese Braille (Tiếng Việt)',
    language: 'Vietnamese',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Unified Vietnamese Braille (vi-vn-g1) with tonal vowels (ă, â, đ, ê, ô, ơ, ư) and tone indicators.'
  },
  {
    id: 'cy-g1',
    name: 'Welsh Braille (Cymraeg)',
    language: 'Welsh',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Welsh Braille (cy-cy-g1) with Welsh digraphs (ch, dd, ff, ng, ll, rh, th) and circumflex vowels.'
  },
  {
    id: 'yo-g1',
    name: 'Yoruba Braille (Yorùbá)',
    language: 'Yoruba',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Yoruba Braille (yo-g1) supporting sub-dot letters (ẹ, ọ, ṣ) and tonal vowels.'
  },
  // --- 35 Additional Built-in Liblouis Braille Tables (Expanding Directory to 140 Tables) ---
  {
    id: 'af-g2',
    name: 'Afrikaans Braille (Grade 2 — Contracted)',
    language: 'Afrikaans',
    grade: 'Contracted (Grade 2)',
    category: 'african',
    description: 'Contracted South African Afrikaans Braille (af-za-g2.ctb) with standard Afrikaans wordsigns and contractions.'
  },
  {
    id: 'grc-g1',
    name: 'Ancient / Polytonic Greek Braille (Ἑλληνικά)',
    language: 'Ancient Greek',
    grade: 'Polytonic Literary',
    category: 'technical',
    description: 'Classical and Biblical Polytonic Greek Braille (grc-international-en) with breathings, accents, and iota subscript.'
  },
  {
    id: 'ar-g1-comp',
    name: 'Arabic Computer Braille (Technical 8-Dot)',
    language: 'Arabic',
    grade: 'Computer / Technical',
    category: 'middle-east',
    description: 'Technical 1-to-1 Arabic Computer Braille (ar-ar-comp8.utb) for URLs, programming, and exact symbol preservation.'
  },
  {
    id: 'bs-g1',
    name: 'Bosnian Braille (Bosanski)',
    language: 'Bosnian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Bosnian Latin Braille with č, ć, đ, š, and ž letters.'
  },
  {
    id: 'ceb-g1',
    name: 'Cebuano / Bisaya Braille (Sinugboanon)',
    language: 'Cebuano',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Philippine Cebuano / Visayan 6-dot Braille with ñ and accented vowels.'
  },
  {
    id: 'ny-g1',
    name: 'Chichewa / Nyanja Braille (Chinyanja)',
    language: 'Chichewa',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Malawi and Zambia Chichewa / Chinyanja literary 6-dot Braille.'
  },
  {
    id: 'zh-tw-bopomofo',
    name: 'Chinese Traditional / Taiwan Braille (注音符號)',
    language: 'Chinese (Taiwan)',
    grade: 'Bopomofo Standard',
    category: 'asian',
    description: 'Taiwan Traditional Mandarin Braille (zh-tw.ctb) supporting Bopomofo initials, finals, and tone marks.'
  },
  {
    id: 'da-g2',
    name: 'Danish Braille Grade 2 (Dansk Forkortet)',
    language: 'Danish',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Danish 6-dot Braille (da-dk-g26.ctb) with standard Danish wordsigns and æ, ø, å.'
  },
  {
    id: 'dv-g1',
    name: 'Dhivehi / Thaana Braille (ދިވެހި)',
    language: 'Dhivehi',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Maldivian Dhivehi Thaana script 6-dot Braille covering Thaana consonants and fili vowel signs.'
  },
  {
    id: 'dz-g1',
    name: 'Dzongkha Braille (རྫོང་ཁ)',
    language: 'Dzongkha',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bhutanese Dzongkha Braille using the Tibetan-script 6-dot Braille standard.'
  },
  {
    id: 'en-us-comp8',
    name: 'English (US) 8-Dot Computer Braille',
    language: 'English (US)',
    grade: '8-Dot Computer (CBC)',
    category: 'english',
    description: 'North American 8-Dot Computer Braille (en-us-comp8.ctb) for verbatim code, terminal, and technical symbols.'
  },
  {
    id: 'en-ueb-comp',
    name: 'English — UEB Technical & Computer Notation',
    language: 'English',
    grade: 'UEB Technical',
    category: 'english',
    description: 'Unified English Braille uncontracted mode tailored for emails, web addresses, filenames, and programming.'
  },
  {
    id: 'gl-g1',
    name: 'Galician Braille (Galego)',
    language: 'Galician',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Galician Braille (gl.ctb) with ñ, ç, and accented Spanish/Portuguese vowels.'
  },
  {
    id: 'haw-g1',
    name: 'Hawaiian Braille (ʻŌlelo Hawaiʻi)',
    language: 'Hawaiian',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Hawaiian 6-dot Braille (haw-us-g1.ctb) supporting kahakō macron vowels (ā, ē, ī, ō, ū) and ʻokina.'
  },
  {
    id: 'ig-g1',
    name: 'Igbo Braille (Asụsụ Igbo)',
    language: 'Igbo',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Nigerian Igbo Braille supporting sub-dot vowels (ị, ọ, ụ), ṅ, and tonal accents.'
  },
  {
    id: 'jv-g1',
    name: 'Javanese Braille (Basa Jawa)',
    language: 'Javanese',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Indonesian Javanese Latin literary Braille standard.'
  },
  {
    id: 'rw-g1',
    name: 'Kinyarwanda Braille (Ikinyarwanda)',
    language: 'Kinyarwanda',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Rwandan Kinyarwanda 6-dot literary Braille (rw-rw-g1.utb).'
  },
  {
    id: 'ku-kmr-g1',
    name: 'Kurdish Kurmanji Braille (Kurdî)',
    language: 'Kurdish (Kurmanji)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Latin-script Kurdish Kurmanji Braille with ç, ê, î, ş, and û.'
  },
  {
    id: 'ky-g1',
    name: 'Kyrgyz Braille (Кыргызча)',
    language: 'Kyrgyz',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Kyrgyz Cyrillic Braille covering ө, ү, and ң alongside the Cyrillic alphabet.'
  },
  {
    id: 'mk-g1',
    name: 'Macedonian Braille (Македонски)',
    language: 'Macedonian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Macedonian Cyrillic Braille with ѓ, ѕ, ј, љ, њ, ќ, and џ.'
  },
  {
    id: 'mg-g1',
    name: 'Malagasy Braille (Madagascar)',
    language: 'Malagasy',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Malagasy 6-dot literary Braille standard used in Madagascar.'
  },
  {
    id: 'mt-g1',
    name: 'Maltese Braille (Malti)',
    language: 'Maltese',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Maltese Braille (mt.ctb) with ċ, ġ, ħ, ż, and accented vowels.'
  },
  {
    id: 'mi-g1',
    name: 'Māori Braille (Te Reo Māori)',
    language: 'Māori',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'New Zealand Te Reo Māori Braille (mao-nz-g1.ctb) with macron vowels (ā, ē, ī, ō, ū) and wh/ng digraphs.'
  },
  {
    id: 'no-g2',
    name: 'Norwegian Braille Grade 2 (Norsk Kortskrift)',
    language: 'Norwegian',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Norwegian Grade 2 Braille (no-no-g2.ctb) with common Norwegian wordsigns and æ, ø, å.'
  },
  {
    id: 'fa-g2',
    name: 'Persian / Farsi Braille Grade 2 (فارسی - با مخفف)',
    language: 'Persian',
    grade: 'Contracted (Grade 2)',
    category: 'middle-east',
    description: 'Contracted Persian / Farsi Braille with frequent Persian word contractions and full Perso-Arabic alphabet.'
  },
  {
    id: 'pnb-g1',
    name: 'Punjabi Shahmukhi Braille (پنجابی شاہ مکھی)',
    language: 'Punjabi (Shahmukhi)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Pakistan Shahmukhi Perso-Arabic Punjabi Braille supporting retroflex letters (ٹ، ڈ، ڑ، ݨ) and Punjabi vocabulary.'
  },
  {
    id: 'gd-g1',
    name: 'Scottish Gaelic Braille (Gàidhlig)',
    language: 'Scottish Gaelic',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Scottish Gaelic 6-dot Braille (gd.ctb) with grave-accented vowels (à, è, ì, ò, ù).'
  },
  {
    id: 'st-g1',
    name: 'Sesotho / Southern Sotho Braille',
    language: 'Sesotho',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South Africa and Lesotho Sesotho 6-dot Braille standard (st-za-g1.ctb).'
  },
  {
    id: 'sd-dev-g1',
    name: 'Sindhi Devanagari Braille — Bharati (सिन्धी)',
    language: 'Sindhi (Devanagari)',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari script Braille for Sindhi alongside Perso-Arabic Sindhi.'
  },
  {
    id: 'sv-g2',
    name: 'Swedish Braille Grade 2 (Svensk Kortskrift)',
    language: 'Swedish',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Swedish Grade 2 Braille (sv-g2.ctb) with Swedish high-frequency wordsigns and å, ä, ö.'
  },
  {
    id: 'bo-g1',
    name: 'Tibetan Braille (བོད་སྐད་)',
    language: 'Tibetan',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Standard Tibetan 6-dot Braille (bo.ctb) covering Tibetan consonants, vowel marks, shad punctuation, and numerals.'
  },
  {
    id: 'ti-g1',
    name: 'Tigrinya / Ethiopic Braille (ትግርኛ)',
    language: 'Tigrinya',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Eritrean and Ethiopian Tigrinya Ge\'ez syllabary 6-dot Braille with Ethiopic punctuation and numerals.'
  },
  {
    id: 'ueb-chem',
    name: 'UEB Chemistry & Chemical Equations Braille',
    language: 'Chemistry',
    grade: 'UEB Science',
    category: 'technical',
    description: 'Unified English Braille scientific notation for chemical formulas, subscripts (H₂O), ionic charges (Fe²⁺), and reaction arrows (→, ⇌).'
  },
  {
    id: 'uz-g1',
    name: 'Uzbek Latin Braille (Oʻzbekcha)',
    language: 'Uzbek',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Uzbek Latin Braille supporting oʻ, gʻ, sh, ch, and ng digraphs.'
  },
  {
    id: 'cy-g2',
    name: 'Welsh Braille Grade 2 (Cymraeg Contracted)',
    language: 'Welsh',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Welsh Grade 2 Braille (cy-cy-g2.ctb) with Welsh wordsigns, digraphs (ch, dd, ff, ng, ll, rh, th), and circumflex vowels.'
  },
  // Additional 30 Global Liblouis Tables (140 -> 170)
  {
    id: 'ak-g1',
    name: 'Akan / Twi Braille (Ghana)',
    language: 'Akan / Twi',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ghanaian Akan, Asante Twi, and Fante 6-dot Braille supporting open vowels ɛ and ɔ.'
  },
  {
    id: 'ar-quran-g1',
    name: 'Arabic Quranic & Full Harakaat Braille (القرآن والتشكيل)',
    language: 'Arabic (Quranic)',
    grade: 'Full Diacritics / Waqf',
    category: 'middle-east',
    description: 'Dedicated Arabic Quranic Braille preserving full harakaat, superscript alef (ٰ), alef wasla (ٱ), waqf pause signs (ۖ ۗ ۘ ۙ ۚ), and ayah markers (۝).'
  },
  {
    id: 'bm-g1',
    name: 'Bambara Braille (Bamanankan)',
    language: 'Bambara',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Bambara / Manding 6-dot Braille supporting ɛ, ɔ, ɲ, and ŋ.'
  },
  {
    id: 'brh-g1',
    name: 'Brahui Braille — Pakistan (براہوئی)',
    language: 'Brahui',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Balochistan / Pakistan Brahui Perso-Arabic Braille supporting lateral fricative ڷ and full regional letters.'
  },
  {
    id: 'br-g1',
    name: 'Breton Braille (Brezhoneg)',
    language: 'Breton',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'French-aligned Celtic Breton Braille with accented vowels, ñ, and ç.'
  },
  {
    id: 'co-g1',
    name: 'Corsican Braille (Corsu)',
    language: 'Corsican',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Corsican uncontracted Braille with Italian/French grave and circumflex vowels.'
  },
  {
    id: 'nl-g2',
    name: 'Dutch Braille Grade 2 (Kortschrift)',
    language: 'Dutch',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Dutch Grade 2 Braille (nl-NL-g2) with high-frequency Dutch wordsigns and ij digraph.'
  },
  {
    id: 'en-in-g1',
    name: 'English India Braille Grade 1 (Bharati-Aligned)',
    language: 'English (India)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Indian educational uncontracted English Braille aligned with Bharati Braille classroom standards.'
  },
  {
    id: 'en-za-g2',
    name: 'English South Africa Grade 2 (SABA / UEB-ZA)',
    language: 'English (South Africa)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'South African Braille Authority (SABA) contracted UEB Grade 2 English Braille.'
  },
  {
    id: 'fo-g1',
    name: 'Faroese Braille (Føroyskt)',
    language: 'Faroese',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Nordic Faroese 6-dot Braille supporting eth (ð), æ, ø, and acute vowels (á, í, ó, ú, ý).'
  },
  {
    id: 'fj-g1',
    name: 'Fijian Braille (Vosa Vakaviti)',
    language: 'Fijian',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Pacific Fijian uncontracted 6-dot Braille with long vowel macrons (ā, ē, ī, ō, ū).'
  },
  {
    id: 'fr-bfu-math',
    name: 'French Mathematical Braille (Notation Mathématique)',
    language: 'Mathematics (French)',
    grade: 'BFU Math Standard',
    category: 'technical',
    description: 'Official French mathematical Braille code (fr-bfu-g2 / Math) for arithmetic, algebra, fractions, roots, and calculus.'
  },
  {
    id: 'hnd-g1',
    name: 'Hindko Braille — Pakistan (ہندکو)',
    language: 'Hindko',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Pakistani Hindko Perso-Arabic Braille supporting retroflex consonants (ٹ، ڈ، ڑ، ݨ) and Urdu/Punjabi conventions.'
  },
  {
    id: 'it-g2',
    name: 'Italian Braille Grade 2 (Sistema Abbreviato)',
    language: 'Italian',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Italian Grade 2 Braille (it-it-comp / abbreviato) with common Italian wordsigns and accented vowels.'
  },
  {
    id: 'kok-g1',
    name: 'Konkani Braille — Bharati (कोंकणी)',
    language: 'Konkani',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Indian Konkani Devanagari Braille following Bharati Braille letter and matra mappings.'
  },
  {
    id: 'lg-g1',
    name: 'Luganda Braille (Oluganda — Uganda)',
    language: 'Luganda',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ugandan Luganda 6-dot Braille standard for education and literary texts.'
  },
  {
    id: 'lb-g1',
    name: 'Luxembourgish Braille (Lëtzebuergesch)',
    language: 'Luxembourgish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Standard Luxembourgish 6-dot Braille supporting ä, ë, é, ö, and ü.'
  },
  {
    id: 'mai-g1',
    name: 'Maithili Braille — Bharati (मैथिली)',
    language: 'Maithili',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari Braille standard for Maithili literature and textbooks.'
  },
  {
    id: 'mni-g1',
    name: 'Manipuri / Meitei Braille — Bharati (মৈতৈলোন্)',
    language: 'Manipuri',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Bengali-script Braille standard for Manipuri (Meitei) in Northeast India.'
  },
  {
    id: 'nemeth-chem',
    name: 'Nemeth Chemistry & Science Braille Notation',
    language: 'Chemistry (Nemeth)',
    grade: 'Nemeth Science',
    category: 'technical',
    description: 'Nemeth-based chemical formulas, dropped lower numerals, subscripts, charges, and reaction arrows.'
  },
  {
    id: 'pl-g2',
    name: 'Polish Braille Grade 2 (Skróty Polskie)',
    language: 'Polish',
    grade: 'Contracted (Grade 2)',
    category: 'european',
    description: 'Contracted Polish Grade 2 Braille (pl-pl-g2) with Polish wordsigns and diacritics (ą, ć, ę, ł, ń, ó, ś, ź, ż).'
  },
  {
    id: 'sm-g1',
    name: 'Samoan Braille (Gagana Samoa)',
    language: 'Samoan',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Pacific Samoan 6-dot Braille with faʻamata (ʻ) glottal stop and long vowel macrons (ā, ē, ī, ō, ū).'
  },
  {
    id: 'tn-g1',
    name: 'Setswana / Tswana Braille',
    language: 'Setswana',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Botswana and South African Setswana 6-dot Braille supporting circumflex vowels ê, ô and š.'
  },
  {
    id: 'sn-g1',
    name: 'Shona Braille (chiShona — Zimbabwe)',
    language: 'Shona',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Zimbabwean Shona 6-dot literary Braille standard.'
  },
  {
    id: 'su-g1',
    name: 'Sundanese Braille (Basa Sunda)',
    language: 'Sundanese',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Indonesian Sundanese Latin-script 6-dot Braille supporting é and standard punctuation.'
  },
  {
    id: 'tg-g1',
    name: 'Tajik Cyrillic Braille (Тоҷикӣ)',
    language: 'Tajik',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Central Asian Tajik Cyrillic Braille supporting ғ, ӣ, қ, ӯ, ҳ, and ҷ.'
  },
  {
    id: 'to-g1',
    name: 'Tongan Braille (Lea Faka-Tonga)',
    language: 'Tongan',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Pacific Tongan 6-dot Braille with fakauʻa (ʻ) and toloi long vowel macrons (ā, ē, ī, ō, ū).'
  },
  {
    id: 'uk-math',
    name: 'UK / BAUK Mathematics Braille Code',
    language: 'Mathematics (UK)',
    grade: 'BAUK Math Standard',
    category: 'technical',
    description: 'British Association of Visually Impaired Persons (BAUK) traditional mathematical Braille notation.'
  },
  {
    id: 'ur-in-g1',
    name: 'Urdu India Braille Grade 1 (Bharati Urdu Standard)',
    language: 'Urdu (India)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Bharati-aligned uncontracted Urdu Grade 1 Braille used in Indian schools and Braille libraries.'
  },
  {
    id: 'fy-g1',
    name: 'West Frisian Braille (Frysk)',
    language: 'West Frisian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Dutch-aligned West Frisian 6-dot Braille supporting â, ê, î, ô, û, ú, and diaeresis vowels.'
  },
  // 30 Extended Global Liblouis Tables (170 -> 200 Built-In Tables)
  {
    id: 'ab-g1',
    name: 'Abkhaz Cyrillic Braille (Аҧсуа)',
    language: 'Abkhaz',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Caucasian Abkhaz Cyrillic 6-dot Braille supporting ҕ, җ, қ, ҧ, ҭ, ҳ, ҵ, ҷ, ҩ, and џ.'
  },
  {
    id: 'ar-eg-g1',
    name: 'Arabic Egypt Braille Grade 1 (العربية مصر)',
    language: 'Arabic (Egypt)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Egyptian regional Unified Arabic Grade 1 Braille aligned with Cairo and Arab League educational standards.'
  },
  {
    id: 'as-g2',
    name: 'Assamese Braille Grade 2 (অসমীয়া — Contracted)',
    language: 'Assamese',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Bharati Assamese Grade 2 Braille with whole-word contractions and dedicated ৰ / ৱ mappings.'
  },
  {
    id: 'ay-g1',
    name: 'Aymara Braille (Aymar aru — Andes)',
    language: 'Aymara',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Andean Aymara 6-dot Braille supporting long vowel diaereses (ä, ï, ü) and ñ.'
  },
  {
    id: 'ba-g1',
    name: 'Bashkir Cyrillic Braille (Башҡортса)',
    language: 'Bashkir',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Turkic Bashkir Cyrillic 6-dot Braille supporting ә, ө, ү, ғ, ҡ, ң, ҙ, ҫ, and һ.'
  },
  {
    id: 'bem-g1',
    name: 'Bemba Braille (Ichibemba — Zambia)',
    language: 'Bemba',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Zambian Bemba (Ichibemba) 6-dot uncontracted literary Braille standard.'
  },
  {
    id: 'bho-g1',
    name: 'Bhojpuri Braille (भोजपुरी — Bharati Devanagari)',
    language: 'Bhojpuri',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Bhojpuri literature and regional education.'
  },
  {
    id: 'chr-g1',
    name: 'Cherokee Syllabary Braille (ᏣᎳᎩ)',
    language: 'Cherokee',
    grade: 'Syllabary (Grade 1)',
    category: 'european',
    description: 'Cherokee Syllabary (U+13A0–U+13F4) 6-dot Braille covering all 85 Cherokee syllables.'
  },
  {
    id: 'cv-g1',
    name: 'Chuvash Cyrillic Braille (Чӑвашла)',
    language: 'Chuvash',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Chuvash Cyrillic 6-dot Braille supporting ӑ, ӗ, ҫ, and ӳ alongside full Russian Cyrillic.'
  },
  {
    id: 'en-au-g2',
    name: 'English Australia Braille Grade 2 (UEB — ABA)',
    language: 'English (Australia)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Australian Braille Authority (ABA) Unified English Braille Grade 2 standard.'
  },
  {
    id: 'en-ca-g2',
    name: 'English Canada Braille Grade 2 (UEB — BLC)',
    language: 'English (Canada)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Braille Literacy Canada (BLC) Unified English Braille Grade 2 literary standard.'
  },
  {
    id: 'ee-g1',
    name: 'Ewe Braille (Eʋegbe — Ghana / Togo)',
    language: 'Ewe',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Ewe 6-dot Braille supporting ɖ, ɛ, ƒ, ɣ, ŋ, ɔ, ʋ, and nasalized vowels.'
  },
  {
    id: 'ff-g1',
    name: 'Fula / Fulfulde Braille (Pulaar)',
    language: 'Fula',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Fula / Pulaar 6-dot Braille supporting implosive ɓ, ɗ, ƴ, ŋ, and ñ.'
  },
  {
    id: 'gn-g1',
    name: 'Guarani Braille (Avañeʼẽ — Paraguay)',
    language: 'Guarani',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Paraguayan Guarani 6-dot Braille supporting nasal tilde vowels (ã, ẽ, ĩ, õ, ũ, ỹ), ñ, and puso (ʼ).'
  },
  {
    id: 'ht-g1',
    name: 'Haitian Creole Braille (Kreyòl Ayisyen)',
    language: 'Haitian Creole',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Haitian Creole 6-dot Braille supporting grave and acute accented vowels (à, è, ò, é, ù).'
  },
  {
    id: 'iu-g1',
    name: 'Inuktitut Syllabics Braille (ᐃᓄᒃᑎᑐᑦ)',
    language: 'Inuktitut',
    grade: 'Canadian Syllabics',
    category: 'european',
    description: 'Canadian Inuktitut Syllabics 6-dot Braille covering full vowel, consonant-vowel, and final syllabic signs.'
  },
  {
    id: 'ki-g1',
    name: 'Kikuyu Braille (Gĩkũyũ — Kenya)',
    language: 'Kikuyu',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Kenyan Kikuyu (Gĩkũyũ) 6-dot Braille supporting distinctive ĩ and ũ vowels.'
  },
  {
    id: 'ln-g1',
    name: 'Lingala Braille (Lingála — Congo)',
    language: 'Lingala',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Central African Lingala 6-dot Braille supporting ɛ, ɔ, and tonal vowel diacritics.'
  },
  {
    id: 'loz-g1',
    name: 'Lozi Braille (Silozi — Zambia)',
    language: 'Lozi',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Southern African Lozi (Silozi) uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'nso-g1',
    name: 'Northern Sotho / Sepedi Braille (South Africa)',
    language: 'Northern Sotho',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South African Sepedi / Northern Sotho 6-dot Braille supporting š, ê, and ô.'
  },
  {
    id: 'oc-g1',
    name: 'Occitan Braille (Occitan)',
    language: 'Occitan',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Romance Occitan 6-dot Braille supporting à, á, è, é, í, ï, ò, ó, ú, ü, ç, and interpunct (·).'
  },
  {
    id: 'om-g1',
    name: 'Oromo Braille (Afaan Oromoo — Ethiopia)',
    language: 'Oromo',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ethiopian Oromo (Qubee Latin script) 6-dot literary Braille standard.'
  },
  {
    id: 'pap-g1',
    name: 'Papiamento Braille (Caribbean)',
    language: 'Papiamento',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Aruba, Bonaire, and Curaçao Papiamento 6-dot Braille supporting acute, grave, ñ, and ç.'
  },
  {
    id: 'qu-g1',
    name: 'Quechua Braille (Runasimi — Andes)',
    language: 'Quechua',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Andean Quechua (Runasimi) 6-dot Braille supporting ñ, ejective apostrophe (ʼ), and accents.'
  },
  {
    id: 'rm-g1',
    name: 'Romansh Braille (Rumantsch — Switzerland)',
    language: 'Romansh',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Swiss Romansh 6-dot Braille supporting à, ä, è, é, ì, ò, ö, ù, and ü.'
  },
  {
    id: 'es-mx-g1',
    name: 'Spanish Latin America / Mexico Braille Grade 1',
    language: 'Spanish (Latin America)',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Latin American & Mexican Spanish 6-dot Braille with full accents, ñ, ¿, ¡, and regional punctuation.'
  },
  {
    id: 'tt-g1',
    name: 'Tatar Cyrillic Braille (Татарча)',
    language: 'Tatar',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Volga Tatar Cyrillic 6-dot Braille supporting ә, ө, ү, җ, ң, and һ.'
  },
  {
    id: 'tpi-g1',
    name: 'Tok Pisin Braille (Papua New Guinea)',
    language: 'Tok Pisin',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Papua New Guinea Tok Pisin uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'tk-g1',
    name: 'Turkmen Braille (Türkmençe)',
    language: 'Turkmen',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Turkmen Latin-script 6-dot Braille supporting ä, ç, ň, ö, ş, ü, ý, and ž.'
  },
  {
    id: 'wo-g1',
    name: 'Wolof Braille (Senegal / Gambia)',
    language: 'Wolof',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Wolof 6-dot Braille supporting à, é, ë, ñ, ó, and ŋ.'
  },
  {
    id: 'din-g1',
    name: 'Dinka Braille (Thuɔŋjäŋ — South Sudan)',
    language: 'Dinka',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South Sudanese Dinka (Thuɔŋjäŋ) 6-dot literary Braille supporting open vowels (ɛ, ɔ), ŋ, ɣ, and diaeresis.'
  },
  {
    id: 'gaa-g1',
    name: 'Ga Braille (Gã — Ghana)',
    language: 'Ga',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ghanaian Ga (Gã) 6-dot literary Braille standard supporting ɛ, ɔ, and ŋ.'
  },
  {
    id: 'kam-g1',
    name: 'Kamba Braille (Kikamba — Kenya)',
    language: 'Kamba',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Kenyan Kikamba 6-dot literary Braille supporting ĩ and ũ tilde vowels.'
  },
  {
    id: 'kg-g1',
    name: 'Kongo Braille (Kikongo)',
    language: 'Kongo',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Central African Kikongo uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'kr-g1',
    name: 'Kanuri Braille (Nigeria / Chad)',
    language: 'Kanuri',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Lake Chad Basin Kanuri 6-dot literary Braille supporting ə and tonal accents.'
  },
  {
    id: 'luo-g1',
    name: 'Luo / Dholuo Braille (Kenya / Tanzania)',
    language: 'Luo',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'East African Dholuo uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'mos-g1',
    name: 'Mossi / Mooré Braille (Burkina Faso)',
    language: 'Mooré',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Burkinabé Mooré 6-dot literary Braille supporting ɛ, ɩ, ʊ, and nasal tilde vowels.'
  },
  {
    id: 'rn-g1',
    name: 'Kirundi Braille (Ikirundi — Burundi)',
    language: 'Kirundi',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Burundian Ikirundi uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'sg-g1',
    name: 'Sango Braille (Yângâ tî Sängö — CAR)',
    language: 'Sango',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Central African Sango 6-dot literary Braille supporting circumflex and diaeresis tonal vowels.'
  },
  {
    id: 'ss-g1',
    name: 'Swazi / siSwati Braille (Eswatini / South Africa)',
    language: 'siSwati',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Southern African siSwati uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 'sw-g2',
    name: 'Swahili Braille Grade 2 (Kiswahili Contracted)',
    language: 'Swahili',
    grade: 'Contracted (Grade 2)',
    category: 'african',
    description: 'East African contracted Kiswahili Grade 2 Braille supporting ch, sh, th, gh, ng, ny, and high-frequency word signs.'
  },
  {
    id: 'ts-g1',
    name: 'Xitsonga / Tsonga Braille (South Africa)',
    language: 'Xitsonga',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South African and Mozambican Xitsonga uncontracted 6-dot literary Braille standard.'
  },
  {
    id: 've-g1',
    name: 'Tshivenda / Venda Braille (South Africa)',
    language: 'Tshivenda',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'South African Tshivenda 6-dot literary Braille supporting dental circumflex consonants (ḓ, ḽ, ṋ, ṱ) and ṅ.'
  },
  {
    id: 'awa-g1',
    name: 'Awadhi Braille — Bharati (अवधी)',
    language: 'Awadhi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Awadhi literary and classical texts.'
  },
  {
    id: 'ch-g1',
    name: 'Chamorro Braille (Finuʼ Chamoru — Guam)',
    language: 'Chamorro',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Mariana Islands Chamorro 6-dot Braille supporting å, ñ, and glottal lonnat (ʼ).'
  },
  {
    id: 'doi-g1',
    name: 'Dogri Braille — Bharati (डोगरी)',
    language: 'Dogri',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Dogri language and literature.'
  },
  {
    id: 'gon-g1',
    name: 'Gondi Braille — Bharati (गोंडी)',
    language: 'Gondi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Central Indian Gondi language.'
  },
  {
    id: 'hil-g1',
    name: 'Hiligaynon / Ilonggo Braille (Philippines)',
    language: 'Hiligaynon',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Western Visayas Hiligaynon (Ilonggo) 6-dot literary Braille standard.'
  },
  {
    id: 'ilo-g1',
    name: 'Ilocano Braille (Ilokano — Philippines)',
    language: 'Ilocano',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Northern Luzon Ilocano 6-dot literary Braille supporting ñ and ng.'
  },
  {
    id: 'ko-g2',
    name: 'Korean Braille Grade 2 (한국어 점자 약자)',
    language: 'Korean',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Standard Korean Hangul Braille (ko-g2.ctb) with official syllable, particle, and conjunction contractions.'
  },
  {
    id: 'kru-g1',
    name: 'Kurukh / Oraon Braille — Bharati (कुड़ुख़)',
    language: 'Kurukh',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Kurukh (Oraon) language.'
  },
  {
    id: 'mag-g1',
    name: 'Magahi Braille — Bharati (मगही)',
    language: 'Magahi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati Devanagari 6-dot Braille for Magahi language.'
  },
  {
    id: 'mh-g1',
    name: 'Marshallese Braille (Kajin M̧ajeļ)',
    language: 'Marshallese',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Micronesian Marshallese 6-dot literary Braille supporting macron and cedilla letters.'
  },
  {
    id: 'new-g1',
    name: 'Newari / Nepal Bhasa Braille (नेपाल भाषा)',
    language: 'Newari',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Kathmandu Valley Nepal Bhasa (Newari) Devanagari 6-dot Bharati Braille standard.'
  },
  {
    id: 'pi-g1',
    name: 'Pali Braille — Bharati / Classical (पालि)',
    language: 'Pali',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Classical Pali 6-dot Braille supporting both Devanagari Bharati and Romanized Pali diacritics (ā, ī, ū, ṃ, ṅ, ñ, ṭ, ḍ, ṇ, ḷ).'
  },
  {
    id: 'sat-g1',
    name: 'Santali Braille — Bharati (संताली)',
    language: 'Santali',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Bharati 6-dot Braille standard for Santali language.'
  },
  {
    id: 'tet-g1',
    name: 'Tetum Braille (Timor-Leste)',
    language: 'Tetum',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'East Timorese Tetum 6-dot literary Braille supporting acute accented vowels (á, é, í, ó, ú) and ñ.'
  },
  {
    id: 'zh-hk-cantonese',
    name: 'Chinese Cantonese Braille (香港粵語點字)',
    language: 'Chinese (Cantonese)',
    grade: 'Cantonese Romanization',
    category: 'asian',
    description: 'Hong Kong Cantonese 6-dot Braille for Jyutping / Cantonese initials, finals, and tones.'
  },
  {
    id: 'en-au-g1',
    name: 'English Australia — UEB Grade 1 (ABA Uncontracted)',
    language: 'English (Australia)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Australian Braille Authority (ABA) uncontracted Unified English Braille Grade 1.'
  },
  {
    id: 'en-ca-g1',
    name: 'English Canada — UEB Grade 1 (BLC Uncontracted)',
    language: 'English (Canada)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Braille Literacy Canada (BLC) uncontracted Unified English Braille Grade 1.'
  },
  {
    id: 'en-ie-g2',
    name: 'English Ireland — UEB Grade 2 (INAB)',
    language: 'English (Ireland)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Irish National Authority for Braille (INAB) contracted Unified English Braille Grade 2.'
  },
  {
    id: 'en-nz-g2',
    name: 'English New Zealand — UEB Grade 2 (BANZAT)',
    language: 'English (New Zealand)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Braille Authority of New Zealand Aotearoa Trust (BANZAT) contracted Unified English Braille Grade 2.'
  },
  {
    id: 'ast-g1',
    name: 'Asturian Braille (Asturianu)',
    language: 'Asturian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Northern Iberian Asturian 6-dot Braille supporting á, é, í, ó, ú, ü, ñ, and ḷḷ / ḥ.'
  },
  {
    id: 'av-g1',
    name: 'Avar Cyrillic Braille (Авар)',
    language: 'Avar',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Northeast Caucasian Avar Cyrillic 6-dot Braille including palochка (Ӏ) and digraphs.'
  },
  {
    id: 'ce-g1',
    name: 'Chechen Cyrillic Braille (Нохчийн)',
    language: 'Chechen',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'North Caucasian Chechen Cyrillic 6-dot literary Braille including palochka (Ӏ).'
  },
  {
    id: 'cr-g1',
    name: 'Cree Syllabics Braille (ᓀᐦᐃᔭᐍᐏᐣ)',
    language: 'Cree',
    grade: 'Canadian Syllabics',
    category: 'european',
    description: 'Canadian Plains and Woods Cree Syllabics 6-dot Braille.'
  },
  {
    id: 'csb-g1',
    name: 'Kashubian Braille (Kaszëbsczi)',
    language: 'Kashubian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Pomeranian West Slavic Kashubian 6-dot Braille supporting ą, ã, é, ë, ł, ń, ò, ó, ô, ù, and ż.'
  },
  {
    id: 'dsb-g1',
    name: 'Lower Sorbian Braille (Dolnoserbski)',
    language: 'Lower Sorbian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Lusatian Lower Sorbian 6-dot Braille supporting ć, č, ě, ł, ń, ó, ŕ, ś, š, ź, and ž.'
  },
  {
    id: 'fur-g1',
    name: 'Friulian Braille (Furlan)',
    language: 'Friulian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Alpine Rhaeto-Romance Friulian 6-dot Braille supporting grave and circumflex vowels (à, â, è, ê, ì, î, ò, ô, ù, û) and ç.'
  },
  {
    id: 'gv-g1',
    name: 'Manx Gaelic Braille (Gaelg)',
    language: 'Manx Gaelic',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Isle of Man Goidelic Manx Gaelic 6-dot literary Braille supporting çh.'
  },
  {
    id: 'hsb-g1',
    name: 'Upper Sorbian Braille (Hornjoserbsce)',
    language: 'Upper Sorbian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Saxony Upper Sorbian 6-dot Braille supporting ć, č, dź, ě, ł, ń, ó, ř, š, and ž.'
  },
  {
    id: 'kl-g1',
    name: 'Greenlandic / Kalaallisut Braille',
    language: 'Greenlandic',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Greenlandic Kalaallisut 6-dot literary Braille supporting æ, ø, å, and kra (ĸ).'
  },
  {
    id: 'kv-g1',
    name: 'Komi Cyrillic Braille (Коми)',
    language: 'Komi',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Uralic Komi Cyrillic 6-dot Braille supporting і and ӧ.'
  },
  {
    id: 'kw-g1',
    name: 'Cornish Braille (Kernewek)',
    language: 'Cornish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Brittonic Celtic Cornish 6-dot literary Braille.'
  },
  {
    id: 'os-g1',
    name: 'Ossetian Cyrillic Braille (Ирон)',
    language: 'Ossetian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Caucasian Ossetian Cyrillic 6-dot Braille supporting ӕ.'
  },
  {
    id: 'pt-br-g1',
    name: 'Portuguese Brazil Braille Grade 1 (Grafia Braille)',
    language: 'Portuguese (Brazil)',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Brazilian Ministry of Education Grafia Braille para a Língua Portuguesa uncontracted Grade 1.'
  },
  {
    id: 'sah-g1',
    name: 'Yakut / Sakha Cyrillic Braille (Саха тыла)',
    language: 'Yakut (Sakha)',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Siberian Sakha (Yakut) Cyrillic 6-dot Braille supporting Ҕ, Ҥ, Ө, Һ, and Ү.'
  },
  {
    id: 'sc-g1',
    name: 'Sardinian Braille (Sardu)',
    language: 'Sardinian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Mediterranean Romance Sardinian 6-dot literary Braille supporting à, è, é, ì, ò, ó, and ù.'
  },
  {
    id: 'se-g1',
    name: 'Northern Sami Braille (Davvisámegiella)',
    language: 'Northern Sami',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Nordic Sápmi Northern Sami 6-dot Braille supporting á, č, đ, ŋ, š, ŧ, and ž.'
  },
  {
    id: 'udm-g1',
    name: 'Udmurt Cyrillic Braille (Удмурт)',
    language: 'Udmurt',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Volga-Uralic Udmurt Cyrillic 6-dot Braille supporting ӝ, ӟ, ӥ, ӧ, and ӵ.'
  },
  {
    id: 'yi-g1',
    name: 'Yiddish Braille (ייִדיש)',
    language: 'Yiddish',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Hebrew-script Yiddish 6-dot literary Braille standard.'
  },
  {
    id: 'ar-dz-g1',
    name: 'Arabic Algeria / Maghreb Braille Grade 1',
    language: 'Arabic (Maghreb)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'North African / Maghrebi Unified Arabic 6-dot Braille Grade 1.'
  },
  {
    id: 'ar-sa-g1',
    name: 'Arabic Saudi Arabia / Gulf Braille Grade 1',
    language: 'Arabic (Saudi / Gulf)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Saudi Arabian & GCC Unified Arabic 6-dot Braille Grade 1.'
  },
  {
    id: 'khw-g1',
    name: 'Khowar / Chitrali Braille (کھوار — Pakistan)',
    language: 'Khowar',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Northern Pakistan Chitrali Khowar Perso-Arabic 6-dot Braille built on Pakistan Urdu Braille.'
  },
  {
    id: 'prs-g1',
    name: 'Dari / Afghan Persian Braille (دری)',
    language: 'Dari',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Afghan Dari Perso-Arabic 6-dot literary Braille standard.'
  },
  {
    id: 'scl-g1',
    name: 'Shina Braille (شنا — Gilgit-Baltistan Pakistan)',
    language: 'Shina',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Gilgit-Baltistan Shina Perso-Arabic 6-dot Braille built on Pakistan Urdu Braille.'
  },
  {
    id: 'syr-g1',
    name: 'Syriac / Aramaic Classical Braille',
    language: 'Syriac',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Classical Syriac / Aramaic 6-dot literary Braille.'
  },
  {
    id: 'chess-braille',
    name: 'International Chess & Board Notation Braille',
    language: 'Chess Notation',
    grade: 'Algebraic & PGN Chess',
    category: 'technical',
    description: 'FIDE & IBCA International Chess Braille notation for algebraic moves, pieces, castling, and check/mate symbols.'
  },
  {
    id: 'ia-g1',
    name: 'Interlingua International Auxiliary Braille',
    language: 'Interlingua',
    grade: 'Uncontracted (Grade 1)',
    category: 'technical',
    description: 'International Auxiliary Language Association (IALA) Interlingua 6-dot literary Braille.'
  },
  {
    id: 'io-g1',
    name: 'Ido International Auxiliary Braille',
    language: 'Ido',
    grade: 'Uncontracted (Grade 1)',
    category: 'technical',
    description: 'Ido reformed Esperanto international auxiliary language 6-dot Braille.'
  },
  {
    id: 'latex-math',
    name: 'LaTeX / TeX Scientific Source to Nemeth Math Braille',
    language: 'LaTeX / Math',
    grade: 'Scientific & Math',
    category: 'technical',
    description: 'Translates LaTeX / TeX mathematical expressions and equations directly into Nemeth Math Braille.'
  },
  {
    id: 'ru-math',
    name: 'Russian / Cyrillic Scientific & Mathematical Braille',
    language: 'Russian Math',
    grade: 'Cyrillic Math Code',
    category: 'technical',
    description: 'Russian and post-Soviet Cyrillic mathematical, algebraic, and scientific 6-dot Braille notation.'
  },
  {
    id: 'wolu-math',
    name: 'Woluwe International Scientific & Math Braille',
    language: 'Woluwe Math',
    grade: 'Flemish / Belgian Math',
    category: 'technical',
    description: 'Woluwe scientific and mathematical 6-dot Braille code used in Belgium and the Netherlands.'
  },
  // Pakistani Regional & Middle Eastern Additions (+10)
  {
    id: 'ur-pk-quran',
    name: 'Urdu & Quranic Bilingual Braille (پاکستان اردو و قرآنی بریل)',
    language: 'Urdu / Quranic Arabic',
    grade: 'Grade 2 Urdu + Full Harakaat Arabic',
    category: 'middle-east',
    description: 'Pakistan NCRD bilingual Urdu Grade 2 Literary Braille with inline uncontracted Quranic Arabic and full Tashkeel/Harakaat.'
  },
  {
    id: 'bft-g1',
    name: 'Balti Perso-Arabic Braille (بلتی — Gilgit-Baltistan)',
    language: 'Balti',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Gilgit-Baltistan Balti Perso-Arabic 6-dot Braille built on the Pakistan Urdu Braille code.'
  },
  {
    id: 'bsk-g1',
    name: 'Burushaski Braille (بروشسکی — Hunza & Nagar)',
    language: 'Burushaski',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Northern Pakistan Hunza, Nagar, and Yasin Burushaski Perso-Arabic 6-dot literary Braille.'
  },
  {
    id: 'phr-g1',
    name: 'Pahari-Pothwari Braille (پہاڑی پوٹھوہاری — AJK & Pothohar)',
    language: 'Pahari-Pothwari',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Azad Jammu & Kashmir and Pothohar plateau Pahari-Pothwari Perso-Arabic 6-dot Braille.'
  },
  {
    id: 'mvy-g1',
    name: 'Indus Kohistani Braille (کوہستانی — Khyber Pakhtunkhwa)',
    language: 'Indus Kohistani',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Khyber Pakhtunkhwa Indus Kohistani Perso-Arabic 6-dot literary Braille.'
  },
  {
    id: 'trw-g1',
    name: 'Torwali Braille (توروالی — Swat Kohistan)',
    language: 'Torwali',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Swat Kohistan Dardic Torwali Perso-Arabic 6-dot Braille built on Pakistan Urdu Braille.'
  },
  {
    id: 'kls-g1',
    name: 'Kalasha Braille (کلاشہ — Chitral Pakistan)',
    language: 'Kalasha',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Chitral valleys Kalasha-mun Perso-Arabic and phonetic 6-dot literary Braille.'
  },
  {
    id: 'ar-ma-g1',
    name: 'Arabic Morocco Braille Grade 1 (المغرب)',
    language: 'Arabic (Morocco)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Moroccan Ministry of Education Unified Arabic 6-dot Braille Grade 1.'
  },
  {
    id: 'ar-iq-g1',
    name: 'Arabic Iraq / Mesopotamia Braille Grade 1 (العراق)',
    language: 'Arabic (Iraq)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Iraqi institutional Unified Arabic 6-dot literary Braille Grade 1.'
  },
  {
    id: 'ar-lev-g1',
    name: 'Arabic Levant Braille Grade 1 (الشام — Syria / Jordan / Lebanon / Palestine)',
    language: 'Arabic (Levant)',
    grade: 'Uncontracted (Grade 1)',
    category: 'middle-east',
    description: 'Levantine Unified Arabic 6-dot literary Braille Grade 1 for schools and universities.'
  },
  // South Asian & Pacific Additions (+11)
  {
    id: 'hi-g2',
    name: 'Bharati Braille - Hindi Grade 2 (हिन्दी संक्षिप्त ब्रेल)',
    language: 'Hindi',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Hindi Bharati Braille with standard Devanagari frequency abbreviations and word signs.'
  },
  {
    id: 'bn-g2',
    name: 'Bharati Braille - Bengali Grade 2 (বাংলা সংক্ষিপ্ত ব্রেইল)',
    language: 'Bengali',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Bengali / Bangla Bharati Braille for Bangladesh and West Bengal literature.'
  },
  {
    id: 'ta-g2',
    name: 'Bharati Braille - Tamil Grade 2 (தமிழ் சுருக்க பிரெய்லி)',
    language: 'Tamil',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Tamil Bharati Braille used in Tamil Nadu, Sri Lanka, and Singapore.'
  },
  {
    id: 'mr-g2',
    name: 'Bharati Braille - Marathi Grade 2 (मराठी संक्षिप्त ब्रेल)',
    language: 'Marathi',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Marathi Devanagari Bharati Braille standard.'
  },
  {
    id: 'pa-g2',
    name: 'Bharati Braille - Punjabi Gurmukhi Grade 2 (ਪੰਜਾਬੀ ਸੰਖੇਪ ਬ੍ਰੇਲ)',
    language: 'Punjabi (Gurmukhi)',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Gurmukhi Punjabi Bharati Braille standard.'
  },
  {
    id: 'gu-g2',
    name: 'Bharati Braille - Gujarati Grade 2 (ગુજરાતી સંક્ષિપ્ત બ્રેઇલ)',
    language: 'Gujarati',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Gujarati Bharati Braille standard for textbooks and literature.'
  },
  {
    id: 'te-g2',
    name: 'Bharati Braille - Telugu Grade 2 (తెలుగు సంక్షిప్త బ్రెయిలీ)',
    language: 'Telugu',
    grade: 'Contracted (Grade 2)',
    category: 'asian',
    description: 'Contracted Telugu Bharati Braille standard.'
  },
  {
    id: 'raj-g1',
    name: 'Rajasthani / Marwari Braille (Bharati Devanagari — राजस्थानी)',
    language: 'Rajasthani',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Rajasthani and Marwari Devanagari 6-dot Bharati Braille standard.'
  },
  {
    id: 'hne-g1',
    name: 'Chhattisgarhi Braille (Bharati Devanagari — छत्तीसगढ़ी)',
    language: 'Chhattisgarhi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Chhattisgarhi Devanagari 6-dot Bharati Braille standard.'
  },
  {
    id: 'bgc-g1',
    name: 'Haryanvi Braille (Bharati Devanagari — हरियाणवी)',
    language: 'Haryanvi',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Haryanvi Devanagari 6-dot Bharati Braille standard.'
  },
  {
    id: 'tcy-g1',
    name: 'Tulu Braille (Bharati Kannada Script — ತುಳು)',
    language: 'Tulu',
    grade: 'Uncontracted (Grade 1)',
    category: 'asian',
    description: 'Coastal Karnataka and Kasaragod Tulu 6-dot Bharati Braille.'
  },
  // English Regional Additions (+6)
  {
    id: 'en-pk-ueb-g2',
    name: 'English Pakistan Curriculum UEB Grade 2 (Contracted)',
    language: 'English (Pakistan)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Unified English Braille Grade 2 tailored for Pakistan Special Education & HEC university textbooks.'
  },
  {
    id: 'en-pk-ueb-g1',
    name: 'English Pakistan Curriculum UEB Grade 1 (Uncontracted)',
    language: 'English (Pakistan)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Unified English Braille Grade 1 for primary schools and bilingual Urdu-English textbooks in Pakistan.'
  },
  {
    id: 'en-ie-g1',
    name: 'English Ireland UEB Grade 1 (INAB Uncontracted)',
    language: 'English (Ireland)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Irish National Braille Authority uncontracted Unified English Braille Grade 1.'
  },
  {
    id: 'en-nz-g1',
    name: 'English New Zealand UEB Grade 1 (BANZAT Uncontracted)',
    language: 'English (New Zealand)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'Braille Authority of New Zealand & Australia Trust uncontracted UEB Grade 1.'
  },
  {
    id: 'en-za-g1',
    name: 'English South Africa UEB Grade 1 (SABA Uncontracted)',
    language: 'English (South Africa)',
    grade: 'Uncontracted (Grade 1)',
    category: 'english',
    description: 'South African Braille Authority uncontracted Unified English Braille Grade 1.'
  },
  {
    id: 'en-in-g2',
    name: 'English India UEB Grade 2 (Contracted)',
    language: 'English (India)',
    grade: 'Contracted (Grade 2)',
    category: 'english',
    description: 'Contracted Unified English Braille Grade 2 used across Indian universities and NIEPVD presses.'
  },
  // European & Eurasian Additions (+10)
  {
    id: 'Adlm-g1',
    name: 'Adlam / Fulani Script Phonetic Braille',
    language: 'Fulani (Adlam)',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'West African Fulfulde / Pulaar Adlam script 6-dot literary Braille.'
  },
  {
    id: 'ady-g1',
    name: 'Adyghe / West Circassian Cyrillic Braille (Адыгабзэ)',
    language: 'Adyghe',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Northwest Caucasian Adyghe Cyrillic 6-dot literary Braille supporting палочка (Ӏ).'
  },
  {
    id: 'kbd-g1',
    name: 'Kabardian / East Circassian Cyrillic Braille (Адыгэбзэ)',
    language: 'Kabardian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Kabardino-Balkaria & Karachay-Cherkessia Circassian Cyrillic 6-dot Braille.'
  },
  {
    id: 'krc-g1',
    name: 'Karachay-Balkar Cyrillic Braille (Къарачай-Малкъар)',
    language: 'Karachay-Balkar',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Caucasian Turkic Karachay-Balkar Cyrillic 6-dot literary Braille.'
  },
  {
    id: 'kum-g1',
    name: 'Kumyk Cyrillic Braille (Къумукъ)',
    language: 'Kumyk',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Dagestan Kumyk Cyrillic 6-dot literary Braille.'
  },
  {
    id: 'lez-g1',
    name: 'Lezgian Cyrillic Braille (Лезги)',
    language: 'Lezgian',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Southern Dagestan & northern Azerbaijan Lezgian Cyrillic 6-dot Braille.'
  },
  {
    id: 'inh-g1',
    name: 'Ingush Cyrillic Braille (Гӏалгӏай)',
    language: 'Ingush',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Nakh Caucasian Ingush Cyrillic 6-dot literary Braille.'
  },
  {
    id: 'myv-g1',
    name: 'Erzya Mordvin Cyrillic Braille (Эрзянь)',
    language: 'Erzya',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Uralic Mordvin Erzya Cyrillic 6-dot literary Braille.'
  },
  {
    id: 'mdf-g1',
    name: 'Moksha Mordvin Cyrillic Braille (Мокшень)',
    language: 'Moksha',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Uralic Mordvin Moksha Cyrillic 6-dot literary Braille.'
  },
  {
    id: 'chm-g1',
    name: 'Mari / Cheremis Cyrillic Braille (Марий)',
    language: 'Mari',
    grade: 'Uncontracted (Grade 1)',
    category: 'european',
    description: 'Volga-Uralic Meadow & Hill Mari Cyrillic 6-dot Braille supporting ҥ, ӧ, and ӱ.'
  },
  // African Additions (+7)
  {
    id: 'ach-g1',
    name: 'Acholi Braille (Lwo — Uganda)',
    language: 'Acholi',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Northern Uganda Nilotic Acholi / Lwo 6-dot literary Braille.'
  },
  {
    id: 'cgg-g1',
    name: 'Chiga / Rukiga Braille (Uganda)',
    language: 'Rukiga',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Southwestern Uganda Bantu Rukiga / Chiga 6-dot literary Braille.'
  },
  {
    id: 'nyn-g1',
    name: 'Nkore / Runyankore Braille (Uganda)',
    language: 'Runyankore',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Ankole Runyankore-Rukiga 6-dot literary Braille.'
  },
  {
    id: 'teo-g1',
    name: 'Teso / Ateso Braille (Uganda & Kenya)',
    language: 'Ateso',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Eastern Uganda & Western Kenya Eastern Nilotic Ateso 6-dot Braille.'
  },
  {
    id: 'mer-g1',
    name: 'Meru / Kimeru Braille (Kenya)',
    language: 'Kimeru',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Mount Kenya Kimeru Bantu 6-dot literary Braille.'
  },
  {
    id: 'kln-g1',
    name: 'Kalenjin Braille (Kenya)',
    language: 'Kalenjin',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Rift Valley Kenya Nilotic Kalenjin 6-dot literary Braille.'
  },
  {
    id: 'tum-g1',
    name: 'Tumbuka Braille (chiTumbuka — Malawi & Zambia)',
    language: 'Tumbuka',
    grade: 'Uncontracted (Grade 1)',
    category: 'african',
    description: 'Northern Malawi and Eastern Zambia Bantu chiTumbuka 6-dot literary Braille.'
  },
  // Technical, Scientific & Music Additions (+5)
  {
    id: 'gs8-braille',
    name: 'Gardner-Salinas 8-Dot Scientific & Math Braille (GS8)',
    language: 'GS8 Math & Science',
    grade: '8-Dot STEM Notation',
    category: 'technical',
    description: 'Oregon State University / ViewPlus compact 8-dot linear scientific, calculus, and physics Braille code.'
  },
  {
    id: 'nemeth-physics',
    name: 'Nemeth Physics & Engineering Formulas Braille',
    language: 'Nemeth Physics',
    grade: 'STEM & Vector Calculus',
    category: 'technical',
    description: 'Extended Nemeth Braille Code for physics, vectors, tensors, differential equations, and SI units.'
  },
  {
    id: 'ueb-logic',
    name: 'UEB Symbolic Logic & Set Theory Braille Notation',
    language: 'UEB Logic & Sets',
    grade: 'Formal Logic & Discrete Math',
    category: 'technical',
    description: 'Unified English Braille technical notation for formal logic, quantifiers, set theory, and proofs.'
  },
  {
    id: 'comp-unicode-8dot',
    name: 'Direct Unicode 8-Dot Technical & Terminal Braille',
    language: '8-Dot Terminal',
    grade: 'ISO/TR 11548-1 8-Dot',
    category: 'technical',
    description: 'Direct 8-dot technical Braille mapping for programming, Linux/Windows console output, and refreshable 8-dot displays.'
  },
  {
    id: 'music-chord-braille',
    name: 'International Braille Music Chord & Vocal Score Code',
    language: 'Music & Vocal Scores',
    grade: 'BANA / MBC Music',
    category: 'technical',
    description: 'International Braille Music Code for polyphonic chords, interval doubling, figured bass, and vocal lyrics.'
  },
  // Global Expansion (+60 -> 372 total)
  // Middle East, South & Central Asia (+16)
  { id: 'ar-tn-g1', name: 'Arabic Tunisia Braille (Grade 1 — تونس)', language: 'Arabic (Tunisia)', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Tunisian Unified Arabic Braille standard for literature and education.' },
  { id: 'ar-ye-g1', name: 'Arabic Yemen Braille (Grade 1 — اليمن)', language: 'Arabic (Yemen)', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Yemeni and Peninsular Unified Arabic Braille Grade 1.' },
  { id: 'ar-sd-g1', name: 'Arabic Sudan Braille (Grade 1 — السودان)', language: 'Arabic (Sudan)', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Sudanese Unified Arabic Braille Grade 1 for schools and presses.' },
  { id: 'ar-ly-g1', name: 'Arabic Libya Braille (Grade 1 — ليبيا)', language: 'Arabic (Libya)', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Libyan Unified Arabic Braille Grade 1 literary table.' },
  { id: 'glk-g1', name: 'Gilaki Perso-Arabic Braille (گیلکی)', language: 'Gilaki', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Northern Iran Caspian Gilaki Perso-Arabic 6-dot Braille.' },
  { id: 'mzn-g1', name: 'Mazanderani Perso-Arabic Braille (مازرونی)', language: 'Mazanderani', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Northern Iran Mazanderani Perso-Arabic 6-dot Braille.' },
  { id: 'lrc-g1', name: 'Northern Luri Perso-Arabic Braille (لری)', language: 'Northern Luri', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Western Iran Luri Perso-Arabic 6-dot literary Braille.' },
  { id: 'sdh-g1', name: 'Southern Kurdish Braille (کوردی خوارگ)', language: 'Southern Kurdish', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Iran/Iraq Southern Kurdish Perso-Arabic 6-dot Braille.' },
  { id: 'hno-g1', name: 'Northern Hindko / Hazara Braille (ہندکو شمالی)', language: 'Northern Hindko', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Hazara division Khyber Pakhtunkhwa Northern Hindko 6-dot Braille.' },
  { id: 'pbt-g1', name: 'Southern Pashto Braille (پښتو سویلي)', language: 'Southern Pashto', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Balochistan & Kandahar Southern Pashto Perso-Arabic 6-dot Braille.' },
  { id: 'haz-g1', name: 'Hazaragi Perso-Arabic Braille (آزرگی)', language: 'Hazaragi', grade: 'Uncontracted (Grade 1)', category: 'middle-east', description: 'Central Afghanistan & Quetta Hazaragi Perso-Arabic 6-dot Braille.' },
  { id: 'brx-g1', name: 'Bodo Devanagari Braille (बड़ो — Bharati)', language: 'Bodo', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Assam & Northeast India Bodo language in Bharati Devanagari Braille.' },
  { id: 'ks-dev-g1', name: 'Kashmiri Devanagari Braille (कॉशुर — Bharati)', language: 'Kashmiri (Devanagari)', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Bharati Devanagari script 6-dot Braille for Kashmiri.' },
  { id: 'bhb-g1', name: 'Bhili Devanagari Braille (भीली — Bharati)', language: 'Bhili', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Western India Bhili literary Braille aligned with Bharati Devanagari.' },
  { id: 'sck-g1', name: 'Sadri / Nagpuri Devanagari Braille (सादरी)', language: 'Sadri', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Jharkhand & Eastern India Sadri/Nagpuri Bharati Devanagari Braille.' },
  { id: 'lus-g1', name: 'Mizo / Lushai Braille (Mizo ṭawng)', language: 'Mizo', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Northeast India & Myanmar Mizo Latin-script 6-dot Braille.' },
  // Southeast Asia & Pacific (+10)
  { id: 'ban-g1', name: 'Balinese Latin Braille (Basa Bali)', language: 'Balinese', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Indonesia Balinese Latin-script 6-dot literary Braille.' },
  { id: 'bug-g1', name: 'Buginese Latin Braille (Basa Ugi)', language: 'Buginese', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Sulawesi Indonesia Buginese Latin-script 6-dot Braille.' },
  { id: 'min-g1', name: 'Minangkabau Braille (Baso Minang)', language: 'Minangkabau', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'West Sumatra Minangkabau Latin-script 6-dot Braille.' },
  { id: 'mad-g1', name: 'Madurese Braille (Bhâsa Madhurâ)', language: 'Madurese', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'East Java & Madura Latin-script 6-dot literary Braille.' },
  { id: 'ace-g1', name: 'Acehnese Braille (Bahsa Acèh)', language: 'Acehnese', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Aceh Sumatra Latin-script 6-dot Braille.' },
  { id: 'pam-g1', name: 'Kapampangan Braille (Amánung Kapampángan)', language: 'Kapampangan', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Central Luzon Philippines Kapampangan 6-dot Braille.' },
  { id: 'war-g1', name: 'Waray-Waray Braille (Winaray)', language: 'Waray', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Eastern Visayas Philippines Waray-Waray 6-dot Braille.' },
  { id: 'bik-g1', name: 'Bikol Braille (Bikol Central)', language: 'Bikol', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Bicol Region Philippines Central Bikol 6-dot Braille.' },
  { id: 'pag-g1', name: 'Pangasinan Braille (Salitan Pangasinan)', language: 'Pangasinan', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Northern Luzon Philippines Pangasinan 6-dot Braille.' },
  { id: 'bi-g1', name: 'Bislama Braille (Vanuatu)', language: 'Bislama', grade: 'Uncontracted (Grade 1)', category: 'asian', description: 'Vanuatu national creole Bislama 6-dot literary Braille.' },
  // Europe & Eurasia (+15)
  { id: 'lij-g1', name: 'Ligurian Braille (Lìgure — Italy)', language: 'Ligurian', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Northern Italy Ligurian Romance 6-dot literary Braille.' },
  { id: 'lmo-g1', name: 'Lombard Braille (Lombard — Italy)', language: 'Lombard', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Lombardy Italy & Ticino Switzerland Lombard 6-dot Braille.' },
  { id: 'nap-g1', name: 'Neapolitan Braille (Napulitano — Italy)', language: 'Neapolitan', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Southern Italy Neapolitan Romance 6-dot literary Braille.' },
  { id: 'pms-g1', name: 'Piedmontese Braille (Piemontèis — Italy)', language: 'Piedmontese', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Piedmont Italy regional Romance 6-dot Braille.' },
  { id: 'scn-g1', name: 'Sicilian Braille (Sicilianu — Italy)', language: 'Sicilian', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Sicily Italy regional Romance 6-dot literary Braille.' },
  { id: 'vec-g1', name: 'Venetian Braille (Vèneto — Italy)', language: 'Venetian', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Veneto Italy regional Romance 6-dot literary Braille.' },
  { id: 'gsw-g1', name: 'Swiss German / Alemannic Braille (Schwiizerdütsch)', language: 'Swiss German', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Swiss Alemannic German 6-dot literary Braille supporting umlauts.' },
  { id: 'nds-g1', name: 'Low German Braille (Plattdüütsch)', language: 'Low German', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Northern Germany & Netherlands Low German 6-dot Braille.' },
  { id: 'bar-g1', name: 'Bavarian Braille (Boarisch)', language: 'Bavarian', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Bavaria & Austria regional Germanic 6-dot Braille.' },
  { id: 'an-g1', name: 'Aragonese Braille (Aragonés — Spain)', language: 'Aragonese', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Aragon Spain Romance 6-dot Braille aligned with Spanish standard.' },
  { id: 'wa-g1', name: 'Walloon Braille (Walon — Belgium)', language: 'Walloon', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Belgium Walloon Romance 6-dot Braille aligned with French standard.' },
  { id: 'vls-g1', name: 'West Flemish Braille (West-Vlams)', language: 'West Flemish', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Belgium/Netherlands West Flemish 6-dot Braille.' },
  { id: 'szl-g1', name: 'Silesian Braille (Ślōnski — Poland)', language: 'Silesian', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Upper Silesia West Slavic 6-dot Braille aligned with Polish standard.' },
  { id: 'rue-g1', name: 'Rusyn Cyrillic Braille (Русиньскый)', language: 'Rusyn', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Carpathian East Slavic Rusyn Cyrillic 6-dot Braille.' },
  { id: 'tyv-g1', name: 'Tuvan Cyrillic Braille (Тыва дыл)', language: 'Tuvan', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Southern Siberia Turkic Tuvan Cyrillic 6-dot Braille.' },
  // Africa (+12)
  { id: 'ewo-g1', name: 'Ewondo Braille (Cameroon)', language: 'Ewondo', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Cameroon Bantu Ewondo 6-dot literary Braille.' },
  { id: 'fuc-g1', name: 'Pulaar Braille (Senegal / Guinea)', language: 'Pulaar', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'West African Pulaar / Fulani Latin-script 6-dot Braille.' },
  { id: 'dyu-g1', name: 'Dyula / Jula Braille (Ivory Coast / Burkina Faso)', language: 'Dyula', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Mande trade language Dyula 6-dot literary Braille.' },
  { id: 'sus-g1', name: 'Susu Braille (Sosoxui — Guinea)', language: 'Susu', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Guinea & Sierra Leone Susu 6-dot literary Braille.' },
  { id: 'tem-g1', name: 'Temne Braille (Sierra Leone)', language: 'Temne', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Sierra Leone Temne 6-dot literary Braille.' },
  { id: 'men-g1', name: 'Mende Braille (Mɛnde — Sierra Leone)', language: 'Mende', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Sierra Leone & Liberia Mende 6-dot literary Braille.' },
  { id: 'tiv-g1', name: 'Tiv Braille (Nigeria)', language: 'Tiv', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Benue Nigeria Tiv 6-dot literary Braille.' },
  { id: 'efi-g1', name: 'Efik Braille (Nigeria)', language: 'Efik', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Cross River Nigeria Efik 6-dot literary Braille.' },
  { id: 'kmb-g1', name: 'Kimbundu Braille (Angola)', language: 'Kimbundu', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Northern Angola Bantu Kimbundu 6-dot Braille.' },
  { id: 'umb-g1', name: 'Umbundu Braille (Angola)', language: 'Umbundu', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Central Angola Bantu Umbundu 6-dot literary Braille.' },
  { id: 'her-g1', name: 'Herero Braille (Otjiherero — Namibia)', language: 'Herero', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'Namibia & Botswana Otjiherero 6-dot Braille.' },
  { id: 'lgg-g1', name: 'Lugbara Braille (Uganda / DRC)', language: 'Lugbara', grade: 'Uncontracted (Grade 1)', category: 'african', description: 'West Nile Uganda & DRC Lugbara 6-dot Braille.' },
  // Americas Indigenous & International Variants (+7)
  { id: 'nv-g1', name: 'Navajo Braille (Diné bizaad)', language: 'Navajo', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Indigenous Diné bizaad (Navajo) Latin-script 6-dot Braille.' },
  { id: 'nah-g1', name: 'Nahuatl Braille (Nāhuatl — Mexico)', language: 'Nahuatl', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Classical & modern Mexican Nahuatl 6-dot Braille.' },
  { id: 'yua-g1', name: 'Yucatec Maya Braille (Maaya tʼaan)', language: 'Yucatec Maya', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Yucatán Peninsula Mayan 6-dot literary Braille.' },
  { id: 'arn-g1', name: 'Mapudungun Braille (Chile / Argentina)', language: 'Mapudungun', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Southern Andes Mapudungun 6-dot literary Braille.' },
  { id: 'en-sg-g2', name: 'English Singapore UEB Grade 2 (SAVH)', language: 'English (Singapore)', grade: 'Contracted (UEB Grade 2)', category: 'english', description: 'Singapore Unified English Braille Grade 2 standard for schools and exams.' },
  { id: 'pt-ao-g1', name: 'Portuguese Angola Braille (Grade 1)', language: 'Portuguese (Angola)', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Angolan Lusophone Portuguese 6-dot literary Braille.' },
  { id: 'fr-ca-g1', name: 'French Canada Braille (Grade 1 — Québec)', language: 'French (Canada)', grade: 'Uncontracted (Grade 1)', category: 'european', description: 'Canadian French uncontracted 6-dot literary Braille standard.' }
];

export const LETTER_TO_ASCII: Record<string, string> = {
  a: 'a', b: 'b', c: 'c', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i', j: 'j',
  k: 'k', l: 'l', m: 'm', n: 'n', o: 'o', p: 'p', q: 'q', r: 'r', s: 's', t: 't',
  u: 'u', v: 'v', w: 'w', x: 'x', y: 'y', z: 'z'
};

export const DIGIT_UPPER_ASCII: Record<string, string> = {
  '1': 'a', '2': 'b', '3': 'c', '4': 'd', '5': 'e',
  '6': 'f', '7': 'g', '8': 'h', '9': 'i', '0': 'j'
};

export const DIGIT_LOWER_NEMETH: Record<string, string> = {
  '1': '1', '2': '2', '3': '3', '4': '4', '5': '5',
  '6': '6', '7': '7', '8': '8', '9': '9', '0': '0'
};

// Standard North American ASCII Braille equivalents for UEB punctuation
export const UEB_PUNCTUATION: Record<string, string> = {
  ',': '1', ';': '2', ':': '3', '.': '4', '!': '6', '?': '8',
  '-': '-', '—': ',-', '\'': '\'', '"': '8', '“': '8', '”': '0',
  '(': '"<', ')': '">', '[': '.<', ']': '.>', '/': '_/', '\\': '_*',
  '@': '@a', '&': '@&', '*': '"9', '#': '_?', '$': '@s', '%': '.0',
  '+': '"6', '=': '"7'
};

// Traditional EBAE / SEB / Literary punctuation
export const CLASSIC_PUNCTUATION: Record<string, string> = {
  ',': '1', ';': '2', ':': '3', '.': '4', '!': '6', '?': '8',
  '-': '-', '—': '--', '\'': '\'', '"': '8', '“': '8', '”': '0',
  '(': '7', ')': '7', '[': ',7', ']': '7,', '/': '/', '\\': '_*',
  '@': ',@', '&': '&', '*': '99', '#': '#', '$': '$', '%': ',p',
  '+': '+', '=': '77'
};

export const UEB_WHOLE_WORD_CONTRACTIONS: Record<string, string> = {
  // Strong wordsigns & alphabetic wordsigns
  'the': '!', 'and': '&', 'for': '=', 'of': '(', 'with': ')',
  'child': '*', 'shall': '%', 'this': '?', 'which': ':', 'out': '\\',
  'still': '/', 'but': 'b', 'can': 'c', 'do': 'd', 'every': 'e', 'from': 'f',
  'go': 'g', 'have': 'h', 'just': 'j', 'knowledge': 'k', 'like': 'l',
  'more': 'm', 'not': 'n', 'people': 'p', 'quite': 'q', 'rather': 'r',
  'so': 's', 'that': 't', 'us': 'u', 'very': 'v', 'will': 'w',
  'it': 'x', 'you': 'y', 'as': 'z',
  // Official UEB lower whole-word signs
  'be': '2', 'enough': '5', 'were': '7', 'his': '8', 'in': '9', 'was': '0',
  // Dot 5 initial-letter contractions
  'day': '"d', 'ever': '"e', 'father': '"f', 'here': '"h', 'know': '"k',
  'lord': '"l', 'mother': '"m', 'name': '"n', 'one': '"o', 'part': '"p',
  'question': '"q', 'right': '"r', 'some': '"s', 'time': '"t', 'under': '"u',
  'work': '"w', 'young': '"y', 'character': '"*', 'there': '"!', 'through': '"?',
  'where': '":', 'ought': '"\\',
  // Dots 4-5 initial-letter contractions
  'upon': '^u', 'word': '^w', 'these': '^!', 'those': '^?', 'whose': '^:',
  // Dots 4-5-6 initial-letter contractions
  'cannot': '_c', 'had': '_h', 'many': '_m', 'spirit': '_s', 'their': '_!', 'world': '_w',
  // Complete official UEB shortforms
  'about': 'ab', 'above': 'abv', 'according': 'ac', 'across': 'acr',
  'after': 'af', 'afternoon': 'afn', 'afterward': 'afw', 'afterwards': 'afws',
  'again': 'ag', 'against': 'ag/', 'almost': 'alm', 'already': 'alr', 'also': 'al',
  'although': 'alt', 'altogether': 'altg', 'always': 'alw',
  'because': '2c', 'before': '2f', 'behind': '2h', 'below': '2l',
  'beneath': '2n', 'beside': '2s', 'between': '2t', 'beyond': '2y',
  'blind': 'bl', 'braille': 'brl', 'brailled': 'brld', 'brailling': 'brlg',
  'children': '*n', 'conceive': '3cv', 'conceiving': '3cvg', 'could': 'cd',
  'deceive': 'dcv', 'deceiving': 'dcvg', 'declare': 'dcl', 'declaring': 'dclg',
  'either': 'ei', 'first': 'f/', 'friend': 'fr', 'friends': 'frs',
  'good': 'gd', 'great': 'grt', 'herself': 'hrf', 'him': 'hm', 'himself': 'hmf',
  'immediate': 'imm', 'itself': 'xf', 'letter': 'lr', 'little': 'll',
  'much': 'm*', 'must': 'm/', 'myself': 'myf', 'necessary': 'nec', 'neither': 'nei',
  'oneself': '"of', 'ourselves': '\\rvs', 'paid': 'pd',
  'perceive': 'p]cv', 'perceiving': 'p]cvg', 'perhaps': 'p]h',
  'quick': 'qk', 'receive': 'rcv', 'receiving': 'rcvg',
  'rejoice': 'rjc', 'rejoicing': 'rjcg', 'said': 'sd', 'should': '%d', 'such': 's*',
  'themselves': '!mvs', 'thyself': '?yf', 'today': 'td', 'together': 'tgr',
  'tomorrow': 'tm', 'tonight': 'tn', 'would': 'wd',
  'your': 'yr', 'yourself': 'yrf', 'yourselves': 'yrvs'
};

// UEB beginning-of-word lower groupsigns (idx === 0 and followed by additional letters)
export const UEB_PREFIX_CONTRACTIONS: [string, string][] = [
  ['con', '3'], ['dis', '4'], ['be', '2']
];

// UEB initial-letter contractions valid inside longer words (longest-first)
export const UEB_INITIAL_LETTER_PART_WORDS: [string, string][] = [
  ['character', '"*'], ['question', '"q'], ['through', '"?'], ['cannot', '_c'],
  ['father', '"f'], ['mother', '"m'], ['spirit', '_s'], ['ought', '"\\'],
  ['right', '"r'], ['there', '"!'], ['these', '^!'], ['those', '^?'],
  ['their', '_!'], ['under', '"u'], ['where', '":'], ['whose', '^:'],
  ['world', '_w'], ['young', '"y'], ['ever', '"e'], ['here', '"h'],
  ['know', '"k'], ['lord', '"l'], ['many', '_m'], ['name', '"n'],
  ['part', '"p'], ['some', '"s'], ['time', '"t'], ['upon', '^u'],
  ['word', '^w'], ['work', '"w'], ['day', '"d'], ['had', '_h'], ['one', '"o']
];

// Official UEB Final-Letter Groupsigns (used in middle or end of word, idx > 0)
export const UEB_FINAL_LETTER_GROUPSIGNS: [string, string][] = [
  ['ound', '.d'], ['ance', '.e'], ['sion', '.n'], ['less', '.s'], ['ount', '.t'],
  ['ence', ';e'], ['tion', ';n'], ['ness', ';s'], ['ment', ';t'],
  ['ong', ';g'], ['ful', ';l'], ['ity', ';y']
];

// UEB Middle-only lower groupsigns (strictly between letters: idx > 0 && idx + len < word.length)
export const UEB_MIDDLE_LOWER_GROUPSIGNS: [string, string][] = [
  ['ea', '1'], ['bb', '2'], ['cc', '3'], ['ff', '6'], ['gg', '7']
];

// Core UEB Strong & General Groupsigns (valid anywhere; 'ing' restricted to idx > 0 in scanner)
export const UEB_PART_WORD_CONTRACTIONS: [string, string][] = [
  ['with', ')'], ['and', '&'], ['for', '='], ['the', '!'], ['ing', '+'],
  ['of', '('], ['ch', '*'], ['sh', '%'], ['th', '?'], ['wh', ':'],
  ['ed', '$'], ['er', ']'], ['ou', '\\'], ['ow', '['], ['st', '/'],
  ['ar', '>'], ['gh', '<'], ['en', '5'], ['in', '9']
];

// Spanish Braille (ONCE - es-chardefs.cti)
export const SPANISH_SPECIAL: Record<string, string> = {
  'á': '(', 'é': '!', 'í': '/', 'ó': '+', 'ú': ')', 'ü': '\\',
  'ñ': ']', '¿': '5', '¡': '6', '«': '8', '»': '8'
};
export const SPANISH_G2_WORDS: Record<string, string> = {
  'que': 'q', 'para': 'p', 'por': '*', 'con': '3', 'como': 'c',
  'de': 'd', 'del': 'dl', 'el': 'l', 'la': 'a', 'los': 'ls', 'las': 'as',
  'un': 'u', 'una': 'ua', 'unos': 'us', 'en': '5', 'es': 'e',
  'y': '&', 'se': 's', 'su': '(', 'sus': 's(', 'más': 'm(',
  'pero': 'pr', 'sin': 's9', 'sobre': 'sb', 'entre': '5t', 'este': '/e'
};

// French Braille (AVH - fr-bfu-comp6.utb)
export const FRENCH_SPECIAL: Record<string, string> = {
  'é': '=', 'à': '(', 'è': '!', 'ù': ')', 'â': '*', 'ê': '<',
  'î': '%', 'ô': '?', 'û': ':', 'ë': '$', 'ï': ']', 'ü': '\\',
  'ç': '&', 'œ': '[', '«': '7', '»': '7'
};
export const FRENCH_G2_WORDS: Record<string, string> = {
  'le': 'l', 'la': 'a', 'les': 'ls', 'un': 'u', 'une': 'n',
  'de': 'd', 'des': 'ds', 'du': '(', 'et': '&', 'est': 'e',
  'dans': 'dn', 'pour': 'p', 'avec': 'av', 'sur': 's', 'vous': 'v',
  'nous': 'ns', 'tout': 't', 'tous': 'ts', 'qui': 'q', 'que': 'qu',
  'être': '<t', 'avoir': 'av:', 'faire': 'f', 'mais': 'm', 'plus': '+'
};

// German Braille (BLISTA - de-chardefs6.cti & de-g1-core.cti)
export const GERMAN_SPECIAL: Record<string, string> = {
  'ä': '>', 'ö': '[', 'ü': '\\', 'ß': '!'
};
export const GERMAN_VOL_GROUPS: [string, string][] = [
  ['sch', ':'], ['ch', '?'], ['ei', '%'], ['au', '*'], ['eu', '<'],
  ['äu', '/'], ['ie', '+'], ['st', ')']
];
export const GERMAN_G3_WORDS: Record<string, string> = {
  'und': '&', 'der': 'd', 'die': '!', 'das': 's', 'den': 'dn',
  'dem': 'dm', 'des': 'ds', 'ein': '%', 'eine': '%e', 'ich': '?',
  'ist': ')', 'mit': 'm', 'von': 'v', 'nicht': 'n', 'auf': '*',
  'für': 'f', 'auch': '*?', 'oder': 'o', 'aber': 'ab', 'wie': 'w+'
};

// Italian Braille (it-it-comp6.utb)
export const ITALIAN_SPECIAL: Record<string, string> = {
  'à': '(', 'è': '!', 'é': '=', 'ì': '/', 'ò': '+', 'ù': ')'
};

// Portuguese Braille (pt-pt-g1.utb)
export const PORTUGUESE_SPECIAL: Record<string, string> = {
  'á': '(', 'à': '$', 'â': '*', 'ã': '>', 'é': '=', 'ê': '<',
  'í': '/', 'ó': '+', 'ô': '?', 'õ': '[', 'ú': ')', 'ü': '\\', 'ç': '&'
};
export const PORTUGUESE_G2_WORDS: Record<string, string> = {
  'que': 'q', 'para': 'p', 'com': '3', 'não': 'n>', 'uma': 'u',
  'dos': 'ds', 'das': 'da', 'por': '*', 'mais': 'm', 'como': 'c',
  'em': '5', 'se': 's', 'ele': 'l', 'ela': 'a', 'mas': 'ms'
};

// Dutch Braille
export const DUTCH_SPECIAL: Record<string, string> = {
  'é': '=', 'è': '!', 'ë': '$', 'ï': ']', 'ü': '\\', 'ä': '>', 'ö': '['
};

// Russian Braille (Cyrillic А-Я, Liblouis ru-litbrl.ctb)
export const RUSSIAN_BRAILLE: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'w', 'г': 'g', 'д': 'd',
  'е': 'e', 'ё': '*', 'ж': 'j', 'з': 'z', 'и': 'i',
  'й': '&', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'q',
  'ш': ':', 'щ': 'x', 'ъ': '(', 'ы': '!', 'ь': ')',
  'э': '[', 'ю': '\\', 'я': '$'
};

// Hebrew Braille (Liblouis he-common-consonants.uti)
export const HEBREW_BRAILLE: Record<string, string> = {
  'א': 'a', 'ב': 'v', 'ג': 'g', 'ד': 'd', 'ה': 'h',
  'ו': 'w', 'ז': 'z', 'ח': 'x', 'ט': 't', 'י': 'j',
  'כ': '*', 'ך': '*', 'ל': 'l', 'מ': 'm', 'ם': 'm',
  'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': '$', 'פ': 'f',
  'ף': 'f', 'צ': '!', 'ץ': '!', 'ק': 'q', 'ר': 'r',
  'ש': '%', 'ת': '?',
  '׳': '\'', '״': '8', '־': '-'
};

// Unified Arabic Braille (Liblouis ar-ar-g1-core.uti)
export const ARABIC_BRAILLE: Record<string, string> = {
  'ا': 'a', 'آ': '>', 'أ': '/', 'إ': '.', 'ؤ': '\\', 'ئ': 'y', 'ء': '\'',
  'ب': 'b', 'ت': 't', 'ث': '?', 'ج': 'j', 'ح': ':', 'خ': 'x',
  'د': 'd', 'ذ': '!', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': '%',
  'ص': '&', 'ض': '$', 'ط': ')', 'ظ': '=', 'ع': '(', 'غ': '<',
  'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'و': 'w', 'ي': 'i', 'ى': 'o', 'ة': '*',
  'َ': '1', 'ِ': 'e', 'ُ': 'u', 'ً': '2', 'ٌ': '5', 'ٍ': '9', 'ّ': ',', 'ْ': '3',
  '،': '"', '؟': '8', '؛': '"2', '۔': '4',
  '٠': '#j', '١': '#a', '٢': '#b', '٣': '#c', '٤': '#d',
  '٥': '#e', '٦': '#f', '٧': '#g', '٨': '#h', '٩': '#i'
};

// ============================================================================
// OFFICIAL PAKISTAN URDU BRAILLE STANDARDS (ur-pk-g1.utb & ur-pk-g2.ctb)
// ============================================================================

export const URDU_PAKISTAN_ALPHABET: Record<string, string> = {
  // Consonants & Vowels (ur-pk-g1.utb)
  'ا': 'a',       // Alef (Dot 1)
  'آ': '>',       // Alef with Madda (Dots 3-4-5)
  'أ': '/',       // Alef with Hamza above (Dots 3-4 — Arabic)
  'إ': '/',       // Alef with Hamza below (Dots 3-4 — Arabic)
  'ب': 'b',       // Beh (Dots 1-2)
  'پ': 'p',       // Peh (Dots 1-2-3-4)
  'ت': 't',       // Teh (Dots 2-3-4-5)
  'ٹ': '[',       // Tteh (Dots 2-4-6)
  'ث': '?',       // Theh (Dots 1-4-5-6)
  'ج': 'j',       // Jeem (Dots 2-4-5)
  'چ': 'c',       // Cheh (Dots 1-4)
  'ح': ':',       // Hah (Dots 1-5-6)
  'خ': 'x',       // Khah (Dots 1-3-4-6)
  'د': 'd',       // Dal (Dots 1-4-5)
  'ڈ': '+',       // Ddal (Dots 3-4-6)
  'ذ': '!',       // Thal (Dots 2-3-4-6)
  'ر': 'r',       // Reh (Dots 1-2-3-5)
  'ڑ': ']',       // Rreh (Dots 1-2-4-5-6)
  'ز': 'z',       // Zain (Dots 1-3-5-6)
  'ژ': '"z',      // Jeh / Zheh (2-cell: Dot 5 + Dots 1-3-5-6 -> ⠐⠵)
  'س': 's',       // Seen (Dots 2-3-4)
  'ش': '%',       // Sheen (Dots 1-4-6)
  'ص': '&',       // Sad (Dots 1-2-3-4-6)
  'ض': '$',       // Dad (Dots 1-2-4-6)
  'ط': ')',       // Tah (Dots 2-3-4-5-6)
  'ظ': '=',       // Zah (Dots 1-2-3-4-5-6)
  'ع': '(',       // Ain (Dots 1-2-3-5-6)
  'غ': '<',       // Ghain (Dots 1-2-6)
  'ف': 'f',       // Feh (Dots 1-2-4)
  'ق': 'q',       // Qaf (Dots 1-2-3-4-5)
  'ک': 'k',       // Keheh (Dots 1-3)
  'ك': 'k',       // Arabic Kaf variant (Dots 1-3)
  'گ': 'g',       // Gaf (Dots 1-2-4-5)
  'ل': 'l',       // Lam (Dots 1-2-3)
  'م': 'm',       // Meem (Dots 1-3-4)
  'ن': 'n',       // Noon (Dots 1-3-4-5)
  'ں': ';',       // Noon Ghunna (Dots 5-6)
  'و': 'w',       // Waw (Dots 2-4-5-6)
  'ؤ': '\'w',     // Waw with Hamza above (Dot 3 + Dots 2-4-5-6)
  'ہ': 'h',       // Heh Goal (Dots 1-2-5)
  'ه': 'h',       // Arabic Heh (Dots 1-2-5)
  'ھ': '8',       // Heh Doachashmee (Dots 2-3-6)
  'ۂ': 'h\'',     // Heh Goal with Hamza (Dots 1-2-5, Dot 3)
  'ۃ': 't',       // Teh Marbuta Goal (Dots 2-3-4-5)
  'ة': '*',       // Arabic Teh Marbuta (Dots 1-6)
  'ء': '\'',      // Hamza (Dot 3)
  'ئ': '\'',      // Yeh with Hamza above (Dot 3 in ur-pk-g1.utb)
  'ی': 'i',       // Choti Yeh (Dots 2-4)
  'ي': 'i',       // Arabic Yeh (Dots 2-4)
  'ے': '/',       // Badi Yeh / Yeh Barree (Dots 3-4)
  'ى': 'o',       // Alef Maksura (Dots 1-3-5)

  // Standard Pakistan Urdu Braille Islamic Religious Signs (shared across Grade 1 and Grade 2)
  'ؐ': '&4',                        // U+0610 Sallallahu Alayhi Wa Aalihi Wasallam (Dots 12346 256)
  'ﷺ': '&4',                       // U+FDFA Sallallahu Alayhi Wa Aalihi Wasallam (Dots 12346 256)
  'ؑ': '(4',                        // U+0611 Alayhis Salam (Dots 12356 256)
  'ؒ': 'r:4',                       // U+0612 Rahmatullah Alayh (Dots 1235 156 256)
  'ؓ': 'rg4',                       // U+0613 Radi Allahu Ta'ala Anhu/Anha/Anhum (Dots 1235 1245 256)
  'ﷻ': 'jl jlalh',                  // U+FDFB Jalla Jalaluhu (جل جلالہ)
  'ﷲ': 'a,lh',                      // U+FDF2 Ligature Allah (اللہ — Dots 1, 6, 1-2-3, 1-2-5 in Grade 1 & Grade 2)
  '﷽': 'bsm a,lh alr:mn alr:im',   // U+FDFD Bismillah ir-Rahman ir-Rahim (بسم اللہ الرحمن الرحیم)

  // Urdu Vowel Diacritics / Aerab (ur-pk-g1.utb)
  'َ': '1',       // Zabar / Fatha (Dot 2)
  'ِ': 'e',       // Zer / Kasra (Dots 1-5)
  'ُ': 'u',       // Pesh / Damma (Dots 1-3-6)
  'ً': '2',       // Do Zabar / Fathatan (Dots 2-3)
  'ٌ': '5',       // Do Pesh / Dammatan (Dots 2-6)
  'ٍ': '9',       // Do Zer / Kasratan (Dots 3-5)
  'ّ': ',',       // Tashdeed / Shadda (Dot 6 — placed before consonant in Braille)
  'ْ': '3',       // Jazm / Sukun (Dots 2-5)
  'ٓ': '\'',      // Maddah above (Dot 3)
  'ٔ': '\'',      // Hamza above (Dot 3)
  'ٰ': '@',       // Khari Zabar / Superscript Alef (Dot 4)
  '\u0656': 'e',  // Khari Zer / Subscript Alef (note: word-final اٖ maps to Dot 6 ',' in Grade 1 & Grade 2)

  // Urdu & Arabic Punctuation (ur-pk-g1.utb)
  '۔': '4',       // Urdu Full Stop / Khatma (Dots 2-5-6)
  '؟': '8',       // Urdu Question Mark (Dots 2-3-6)
  '،': '1',       // Urdu Comma / Waqf (Dot 2)
  '؛': '2',       // Urdu Semicolon (Dots 2-3)
  '٪': '3p',      // Arabic Percent Sign
  '«': '8',       // Left Double Angle Quote (Dots 2-3-6)
  '»': '0',       // Right Double Angle Quote (Dots 3-5-6)
  '…': '444',     // Ellipsis (Dots 2-5-6 repeated)

  // Extended Arabic / Urdu Numerals (۰-۹ and ٠-٩) -> grouped with single '#'
  '۰': '#j', '۱': '#a', '۲': '#b', '۳': '#c', '۴': '#d',
  '۵': '#e', '۶': '#f', '۷': '#g', '۸': '#h', '۹': '#i',
  '٠': '#j', '١': '#a', '٢': '#b', '٣': '#c', '٤': '#d',
  '٥': '#e', '٦': '#f', '٧': '#g', '٨': '#h', '٩': '#i'
};

export const URDU_PUNCTUATION_MAP: Record<string, string> = {
  '۔': '4', '،': '1', '؛': '2', '؟': '8',
  '«': '8', '»': '0', '…': '444', '٪': '3p',
  '٫': '4', '٬': '1', '؍': '_/', '؞': '444', '٭': '99',
  '.': '4', ',': '1', ';': '2', ':': '3', '!': '6', '?': '8',
  '-': '-', '–': '-', '—': '--', '\'': '\'', '’': '\'', '‘': '\'',
  '"': '8', '“': '8', '”': '0',
  '(': '7', ')': '7', '[': ',7', ']': '7,', '{': '.7', '}': '7.',
  '/': '_/', '\\': '_*', '*': '99', '+': '"6', '=': '"7',
  '@': '@a', '&': '@&', '$': '@s', '%': '3p', '~': '@9', '|': '_l', '_': '.-'
};

// Honorific signs commonly typed directly after a name without a space (e.g., محمدﷺ, علیؓ, اقبالؒ, موسیٰؑ)
const URDU_INLINE_HONORIFIC_SIGNS = new Set<string>([
  '\u0610', // ؐ Sallallahu Alayhi Wasallam
  '\u0611', // ؑ Alayhis Salam
  '\u0612', // ؒ Rahmatullah Alayh
  '\u0613', // ؓ Radi Allahu Anhu
  '\uFDFA', // ﷺ Sallallahu Alayhi Wasallam
  '\uFDFB', // ﷻ Jalla Jalaluhu
]);

function isUrduPunctChar(ch: string): boolean {
  return Boolean(ch) && URDU_PUNCTUATION_MAP[ch] !== undefined;
}

function translateUrduPunctRun(punct: string, isTrailing: boolean): string {
  let out = '';
  for (const ch of punct) {
    if (ch === '"') {
      out += isTrailing ? '0' : '8';
    } else if (URDU_PUNCTUATION_MAP[ch] !== undefined) {
      out += URDU_PUNCTUATION_MAP[ch];
    } else {
      out += ' ';
    }
  }
  return out;
}

// Urdu names for single Braille ASCII characters (used by describeCellForTable & charts)
export const URDU_CELL_LABELS: Record<string, string> = {
  'a': 'ا (Alif)',
  '>': 'آ (Alif Madda)',
  '/': 'ے / أ / إ (Badi Yeh / Alif Hamza)',
  '.': 'کھ (G2) / 4-6 Prefix',
  'b': 'ب (Beh)',
  'p': 'پ (Peh)',
  't': 'ت (Teh)',
  '[': 'ٹ (Tteh)',
  '?': 'ث (Theh)',
  'j': 'ج (Jeem)',
  'c': 'چ (Cheh)',
  ':': 'ح (Hah)',
  'x': 'خ (Khah)',
  'd': 'د (Dal)',
  '+': 'ڈ (Ddal)',
  '!': 'ذ (Thal)',
  'r': 'ر (Reh)',
  ']': 'ڑ (Rreh)',
  'z': 'ز (Zain)',
  's': 'س (Seen)',
  '%': 'ش (Sheen)',
  '&': 'ص (Sad)',
  '$': 'ض (Dad)',
  ')': 'ط (Tah)',
  '=': 'ظ (Zah)',
  '(': 'ع (Ain)',
  '<': 'غ (Ghain)',
  'f': 'ف (Feh)',
  'q': 'ق (Qaf)',
  'k': 'ک (Keheh)',
  'g': 'گ (Gaf)',
  'l': 'ل (Lam)',
  'm': 'م (Meem)',
  'n': 'ن (Noon)',
  ';': 'ں (Noon Ghunna / Dots 5-6 Prefix)',
  'w': 'و (Waw)',
  'h': 'ہ (Heh Goal)',
  '8': 'ھ / ؟ (Heh Doachashmee / Question)',
  '\'': 'ء (Hamza)',
  'i': 'ی (Choti Yeh)',
  'o': 'ى / ٹھیک (G2)',
  '1': 'َ / ، (Zabar / Comma)',
  'e': 'ِ / اس (Zer)',
  'u': 'ُ / اور (Pesh / G2)',
  '2': 'ً / بھ / ؛ (Do Zabar / Bhi / Semicolon)',
  '5': 'ٌ / نا / نہ (Do Pesh / G2)',
  '9': 'ٍ / ان (Do Zer / G2)',
  ',': 'ّ / Dot 6 (Shadda / Conjunction Prefix)',
  '3': 'ْ / : (Jazm / Colon)',
  '@': 'ٰ / ائ (Khari Zabar)',
  '4': '۔ / . (Full Stop)',
  '6': '! / پھ / پھر (Exclamation / G2)',
  '0': 'جھ / » (G2 / Close Quote)',
  '\\': 'تھ / تک (G2)',
  '*': 'چھ (G2)',
  '-': 'بے / - (Prefix / Hyphen)',
  'v': 'لا (G2)',
  'y': 'یا (G2)',
  '"': 'Dot 5 Prefix',
  '^': 'Dots 4-5 Prefix',
  '_': 'Dots 4-5-6 Prefix',
  '#': 'Number Sign / نے (G2)'
};

// Official Pakistan Urdu Braille Islamic Religious Honorific Phrases (applied in BOTH Grade 1 and Grade 2)
// Sorted longest-first so multi-word variants (عنہم / عنہا before عنہ, وآلہ وسلم before وسلم) match cleanly.
export const URDU_PAKISTAN_RELIGIOUS_PHRASES: [string, string][] = (
  [
    // صلی اللہ علیہ وآلہ وسلم -> Dots 12346 256 (&4)
    ['صلی اللہ علیہ و آلہٖ وسلم', '&4'],
    ['صلی اللہ علیہ و آلہ وسلم', '&4'],
    ['صلی اللہ علیہ و آلِہ وسلم', '&4'],
    ['صلی اللہ علیہ وآلہٖ وسلم', '&4'],
    ['صلی اللہ علیہ وآلہ وسلم', '&4'],
    ['صلی اللّٰہ علیہ وآلہ وسلم', '&4'],
    ['صلی اللّٰہ علیہ و آلہ وسلم', '&4'],
    ['صلّی اللہ علیہ وآلہ وسلم', '&4'],
    ['صلّی اللہ علیہ و آلہ وسلم', '&4'],
    ['صلی ﷲ علیہ وآلہ وسلم', '&4'],
    ['صلی اللہ علیہ و آلہ و سلم', '&4'],
    ['صلی اللہ علیہ وآلہ و سلم', '&4'],
    ['صلی اللّٰہ علیہ و آلہ و سلم', '&4'],
    ['صلّی اللہ علیہ و آلہ و سلم', '&4'],
    ['صلى اللہ علیہ و آلہ و سلم', '&4'],
    ['صلی ﷲ علیہ و آلہ وسلم', '&4'],
    ['صلى اللہ علیہ وآلہ وسلم', '&4'],
    ['صلى اللہ علیہ و آلہ وسلم', '&4'],
    ['صلی اللہ علیہ و سلم', '&4'],
    ['صلی اللہ علیہ وسلم', '&4'],
    ['صلی اللّٰہ علیہ وسلم', '&4'],
    ['صلّی اللہ علیہ وسلم', '&4'],
    ['صلی ﷲ علیہ وسلم', '&4'],
    ['صلى اللہ علیہ و سلم', '&4'],
    ['صلى اللہ علیہ وسلم', '&4'],

    // علیہ السلام -> Dots 12356 256 ((4)
    ['علیہ السَّلام', '(4'],
    ['علیہ السّلام', '(4'],
    ['علیہ السلام', '(4'],

    // رضی اللہ تعالیٰ عنہ / عنہا / عنہم -> Dots 1235 1245 256 (rg4)
    ['رضی اللہ تعالیٰ عنہم', 'rg4'],
    ['رضی اللہ تعالٰی عنہم', 'rg4'],
    ['رضی اللہ تعالی عنہم', 'rg4'],
    ['رضی اللہ تعالىٰ عنہم', 'rg4'],
    ['رضی اللہ تعالى عنہم', 'rg4'],
    ['رضی اللہ تعالےٰ عنہم', 'rg4'],
    ['رضی اللّٰہ تعالیٰ عنہم', 'rg4'],
    ['رضی ﷲ تعالیٰ عنہم', 'rg4'],
    ['رضی اللہ تعالیٰ عنہا', 'rg4'],
    ['رضی اللہ تعالٰی عنہا', 'rg4'],
    ['رضی اللہ تعالی عنہا', 'rg4'],
    ['رضی اللہ تعالىٰ عنہا', 'rg4'],
    ['رضی اللہ تعالى عنہا', 'rg4'],
    ['رضی اللہ تعالےٰ عنہا', 'rg4'],
    ['رضی اللّٰہ تعالیٰ عنہا', 'rg4'],
    ['رضی ﷲ تعالیٰ عنہا', 'rg4'],
    ['رضی اللہ تعالیٰ عنہ', 'rg4'],
    ['رضی اللہ تعالٰی عنہ', 'rg4'],
    ['رضی اللہ تعالی عنہ', 'rg4'],
    ['رضی اللہ تعالىٰ عنہ', 'rg4'],
    ['رضی اللہ تعالى عنہ', 'rg4'],
    ['رضی اللہ تعالےٰ عنہ', 'rg4'],
    ['رضی اللّٰہ تعالیٰ عنہ', 'rg4'],
    ['رضی ﷲ تعالیٰ عنہ', 'rg4'],
    ['رضی اللہ عنہم', 'rg4'],
    ['رضی اللّٰہ عنہم', 'rg4'],
    ['رضی ﷲ عنہم', 'rg4'],
    ['رضی اللہ عنہا', 'rg4'],
    ['رضی اللّٰہ عنہا', 'rg4'],
    ['رضی ﷲ عنہا', 'rg4'],
    ['رضی اللہ عنہ', 'rg4'],
    ['رضی اللّٰہ عنہ', 'rg4'],
    ['رضی ﷲ عنہ', 'rg4'],

    // رحمتہ اللہ علیہ -> Dots 1235 156 256 (r:4)
    ['رحمتہ اللہ تعالیٰ علیہ', 'r:4'],
    ['رحمۃ اللہ تعالیٰ علیہ', 'r:4'],
    ['رحمتہ اللہ علیہم', 'r:4'],
    ['رحمۃ اللہ علیہم', 'r:4'],
    ['رحمتہ اللہ علیہا', 'r:4'],
    ['رحمۃ اللہ علیہا', 'r:4'],
    ['رحمتہ اللّٰہ علیہ', 'r:4'],
    ['رحمۃ اللّٰہ علیہ', 'r:4'],
    ['رحمتہ ﷲ علیہ', 'r:4'],
    ['رحمۃ ﷲ علیہ', 'r:4'],
    ['رحمتہ اللہ علیہ', 'r:4'],
    ['رحمۃ اللہ علیہ', 'r:4'],
    ['رحمة اللہ علیہ', 'r:4'],
    ['رحمت اللہ علیہ', 'r:4']
  ] as [string, string][]
).sort((a, b) => b[0].length - a[0].length);

// Official Pakistan Urdu Grade 2 Multi-Word Contractions (authentic ur-pk-g2.ctb)
export const URDU_PK_G2_PHRASES: [string, string][] = [
  ['میں نے', 'm #'],
  ['مَیں نے', 'm #'],
  ['روح القدس', 'rqs'],
  ['رُوحُ القدس', 'rqs'],
  ['روح اللہ', 'ruw:a,lh'],
  ['رُوحُ اللہ', 'ruw:a,lh'],
  ['روح اللّٰہ', 'ruw:a,lh'],
  ['رُوحُ اللّٰہ', 'ruw:a,lh'],
  ['اب تک', 'at'],
  ['جب تک', 'jt'],
  ['کب تک', 'kt'],
  ['جس طرح', 'j)'],
  ['جِس طرح', 'j)'],
  ['جس طرف', 'j)f'],
  ['جِس طرف', 'j)f'],
  ['کس طرح', 'k)'],
  ['کِس طرح', 'k)'],
  ['کس طرف', 'k)f'],
  ['کِس طرف', 'k)f'],
  ['اس میں', '"e'],
  ['اِس میں', '"e'],
  ['اُس میں', '"e'],
  ['اس مَیں', '"e'],
  ['اِس مَیں', '"e'],
  ['اُس مَیں', '"e'],
  ['اس قدر', 'eq'],
  ['کس قدر', 'kq'],
  ['تم سے', 'ts'],
  ['ہم سے', 'hs'],
  ['کیوں کر', 'kk'],
  // Two-word typed variants of standard Urdu Grade 2 Dot-6 conjunctions
  ['کیوں کہ', ',k'],
  ['جب کہ', ',j'],
  ['تا کہ', ',t'],
  ['چوں کہ', ',c'],
  ['حالاں کہ', ',:'],
  ['بل کہ', ',b'],
  ['بوٹے دار', 'buw[/"d'],
  ['بُو ٹے دار', 'buw[/"d'],
  ['ٹھیک ٹھیک', 'o\'\''],
  ['ٹِھیک ٹِھیک', 'o\'\''],
  ['آگے آگے', '>g/\'\''],
  ['بڑے بڑے', 'b]/\'\''],
  ['اپنی اپنی', 'apni\'\''],
  ['کرتا کرتا', 'krta\'\''],
  ['جلدی جلدی', 'jldi\'\''],
  ['اچھے اچھے', 'a,*/\'\''],
  ['اچھّے اچھّے', 'a,*/\'\''],
  ['اچّھے اچّھے', 'a,*/\'\''],
  ['تھوڑا تھوڑا', '"\\w]a\'\''],
  ['تُھوڑا تُھوڑا', '"\\w]a\'\''],
  ['ساتھ ساتھ', '#s\'\''],
  ['ساتِھ ساتِھ', '#s\'\''],
  ['باغ باغ', 'ba<\'\''],
  ['دیکھتے دیکھتے', 'di.t/\'\''],
  ['چلا چلا', 'ce,v\'\''],
  ['ڈبو ڈبو', '+bw\'\''],
  ['عضو عضو', '(uw\'\''],
  ['نے وال', ';l']
];

// Official Pakistan Urdu Grade 2 Whole-Word Signs & Shortforms (ur-pk-g2.ctb)
export const URDU_PK_G2_WORDS: Record<string, string> = {
  // 1-Cell Whole-Word Contractions
  'ایک': 'a', 'اِیک': 'a',
  'بہت': 'b', 'بُہت': 'b', 'بہُت': 'b',
  'پر': 'p', 'پَر': 'p',
  'تو': 't',
  'ثابت': '?', 'ثابِت': '?',
  'جو': 'j',
  'چاہیے': 'c', 'چاہئے': 'c', 'چاہِئے': 'c', 'چاہیئے': 'c',
  'حاصل': ':', 'حاصِل': ':',
  'خالی': 'x',
  'دونوں': 'd',
  'ڈاکٹر': '+',
  'ذرا': '!', 'ذَرا': '!',
  'رائے': 'r',
  'کو': ']', 'کِو': ']',
  'زیادہ': 'z', 'زِیادہ': 'z',
  'سے': 's',
  'شاید': '%', 'شایَد': '%',
  'صرف': '&', 'صِرف': '&',
  'ضائع': '$',
  'طرح': ')', 'طَرح': ')',
  'غرض': '<', 'غَرض': '<',
  'فرض': 'f', 'فَرض': 'f',
  'قبل': 'q', 'قَبل': 'q',
  'کہ': 'k', 'کِہ': 'k',
  'اگر': 'g', 'اَگر': 'g',
  'لیکن': 'l', 'لِیکن': 'l', 'لَیکن': 'l',
  'میں': 'm', 'مَیں': 'm',
  'نہیں': 'n', 'نَہیں': 'n',
  'وہ': 'w', 'وَہ': 'w', 'وُہ': 'w',
  'ہے': 'h', 'ہَے': 'h',
  'یہ': 'i', 'یِہ': 'i',
  'یہی': '/', 'یِہی': '/',
  'پھر': '6', 'پھِر': '6', 'پِھر': '6',
  'تک': '\\', 'تَک': '\\',
  'جب': '0', 'جَب': '0',
  'اور': 'u', 'اَور': 'u',
  'بھی': '2', 'بِھی': '2',
  'ٹھیک': 'o', 'ٹھِیک': 'o', 'ٹِھیک': 'o',
  'چھ': '*/',
  'ہر': '8', 'ہَر': '8',
  'نے': '#',
  'نہ': '5', 'نَہ': '5',
  'عرض': '(', 'عَرض': '(',
  'دیے': 'di/', 'دِئے': 'di/', 'دئے': 'di/', 'دیئے': 'di/', 'دئیے': 'di/',
  'کیے': 'ki/', 'کِئے': 'ki/', 'کئے': 'ki/', 'کیئے': 'ki/', 'کئیے': 'ki/',
  'دھنئے': 'd8ni/', 'دھنیے': 'd8ni/', 'دھنئیے': 'd8ni/',
  'بیٹھ': 'b1i[8',
  'سترھویں': 'strwei;',
  'دِکھانے': 'd.9/',

  // Dot-5 Whole-Word & Standalone Signs (Official Pakistan Urdu Grade 2 ur-pk-g2.ctb)
  'آئندہ': '">', 'آیندہ': '">',
  'اکثر': '"u', 'اَکثر': '"u', 'اکثَر': '"u', 'اَکثَر': '"u',
  'پرو': '"p', 'پَرو': '"p',
  'تیر': '"t', 'تِیر': '"t',
  'تھوڑ': '"\\', 'تُھوڑ': '"\\',
  'ٹھہر': '"o', 'ٹَھہر': '"o', 'ٹَہیر': '"o', 'ٹَھیر': '"o', 'ٹھیر': '"o',
  'ثواب': '"?', 'ثَواب': '"?',
  'چار': '"c',
  'چھوڑ': '"*', 'چُھوڑ': '"*',
  'حال': '":',
  'خوش': '"x', 'خُوش': '"x',
  'دار': '"d',
  'ڈال': '"+',
  'ذریع': '"!', 'ذریعہ': '"!h', 'ذَریعہ': '"!h', 'ذریعے': '"!/', 'ذَریعے': '"!/',
  'روز': '"r', 'رُوز': '"r',
  'کوئی': '"]', 'کوئِی': '"]', 'کُوئی': '"]',
  'سار': '"s',
  'شاد': '"%',
  'صاحب': '"&', 'صاحِب': '"&',
  'ضرور': '"$', 'ضرُور': '"$',
  'طرف': '")', 'طَرف': '")',
  'ظاہر': '"=', 'ظاہِر': '"=',
  'عام': '"(',
  'غیر': '"<', 'غَیر': '"<',
  'فرق': '"f', 'فَرق': '"f',
  'قریب': '"q', 'قرِیب': '"q',
  'کار': '"k',
  'کھول': '".', 'کُھول': '".',
  'گزار': '"g', 'گُزار': '"g',
  'لیے': '"l', 'لئے': '"l', 'لِیے': '"l', 'لِئے': '"l', 'لیئے': '"l', 'لئیے': '"l',
  'میر': '"m', 'مِیر': '"m',
  'نظر': '"n', 'نَظر': '"n',
  'وار': '"w',
  'ہیں': '"h', 'ہَیں': '"h', 'ہِیں': '"h',
  'یقین': '"i', 'یقِین': '"i', 'یَقین': '"i', 'یَقِین': '"i', 'یَقیِن': '"i',
  'یوں': '"/', 'یُوں': '"/',

  // Dot-4-5 Whole-Word Signs
  'شامل': '^%', 'شامِل': '^%',

  // Dot-4-5-6 Whole-Word Signs
  'استعمال': '_e', 'اِستعمال': '_e', 'اِستِعمال': '_e', 'استِعمال': '_e',
  'طالب': '_)', 'طالِب': '_)', 'طَالِب': '_)', 'طَالب': '_)',
  'کہاں': '_k',
  'گزر': '_g', 'گُزر': '_g',

  // Dot-6 Conjunctions
  'بلکہ': ',b',
  'باوجودیکہ': ',bw',
  'بشرطیکہ': ',b%',
  'تاکہ': ',t',
  'تاوقتیکہ': ',tw',
  'جبکہ': ',j',
  'چونکہ': ',c', 'چُونکہ': ',c',
  'حالانکہ': ',:', 'حالانکِہ': ',:',
  'کیونکہ': ',k', 'کیُونکہ': ',k',
  'غرضیکہ': ',<',

  // Shortforms & Standard Abbreviations (ur-pk-g2.ctb)
  'آئی': 'a2i',
  'اتفاق': 'atf', 'اتّفاق': 'atf',
  'اتفاقات': 'atft',
  'اچانک': 'ac',
  'اگرچہ': 'agc',
  'البتہ': 'alb', 'البتّہ': 'alb',
  'امکان': 'amk',
  'امکانات': 'amkt',
  'تبھی': 't2', 'تَبھی': 't2',
  'جبھی': 'j2', 'جَبھی': 'j2',
  'سبھی': 's2', 'سَبھی': 's2',
  'کبھی': 'k2', 'کَبھی': 'k2',
  'عنقریب': '(nk', 'عنقَرِیب': '(nk',
  'لحاظ': 'l:',
  'لہٰذا': 'lh', 'لہذا': 'lh',
  'مرتبہ': 'mrt',
  'مزید': 'mz',
  'مطابق': 'm)', 'مُطابِق': 'm)',
  'ممکن': 'mm', 'مُمکِن': 'mm',
  'ممکنات': 'mmt', 'مُمکِنات': 'mmt',
  'معمول': 'm(m', 'معمُول': 'm(m',
  'معمولات': 'm(mt', 'معمُولات': 'm(mt',
  'نزدیک': 'nz', 'نزدِیک': 'nz',
  'وجہ': 'wj',
  'وغیرہ': 'w<', 'وغَیرہ': 'w<',
  'ورنہ': 'wr', 'ورنا': 'wr',
  'یعنی': 'i(',
  'باعث': 'b?', 'باعِث': 'b?',
  'بعض': 'b$',
  'ہرگز': 'hz', 'ہرگِز': 'hz',
  'ہمیشہ': 'hh',
  'مناسب': 'mb', 'مُناسِب': 'mb',
  'پیشتر': 'p%',
  'دیگر': 'dg',
  'برابر': 'bb',
  'جستجو': 'jj', 'جُستجُو': 'jj',
  'چنانچہ': 'cc', 'چُنانچہ': 'cc',
  'خواہمخواہ': 'xx',
  'سلسلہ': 'ss', 'سِلسِلہ': 'ss',
  'کیونکر': 'kk',
  'گفتگو': 'gg', 'گُفتگُو': 'gg',
  'یکایک': 'ii',
  // Religious honorific & respectful title contractions (ur-pk-g2)
  'تعالیٰ': 't(4', 'تعالٰی': 't(4', 'تعالی': 't(4',
  'تعالےٰ': 't(4', 'تعالٰے': 't(4', 'تعالے': 't(4',
  'تعالىٰ': 't(4', 'تعالٰى': 't(4', 'تعالى': 't(4',
  'تعالا': 't(4',
  'تَعالیٰ': 't(4', 'تَعالٰی': 't(4', 'تَعَالیٰ': 't(4', 'تَعَالٰی': 't(4',
  'تَعَالی': 't(4', 'تَعالی': 't(4', 'تَعالىٰ': 't(4', 'تَعالٰى': 't(4', 'تَعالےٰ': 't(4',
  'حضرت': ':$4', 'حَضرَت': ':$4', 'حَضْرَت': ':$4', 'حَضرت': ':$4', 'حضرَت': ':$4',
  'الخیر': 'alx',
  'نگاہ': 'n.h', 'نِگاہ': 'n.h',
  'فوراً': 'fwr,',
  'مختلف': '#m', 'مُختلف': '#m', 'مُختَلِف': '#m',

  // Authentic ur-pk-g1 / ur-pk-g2 Allah (Dots 1, 6, 1-2-3, 1-2-5 -> a,lh) & Pakistan Urdu Braille Religious Honorific Signs
  'اللہ': 'a,lh', 'اللّٰہ': 'a,lh', 'اللّٰہ': 'a,lh', 'اللّہ': 'a,lh', 'اللٰہ': 'a,lh', 'ﷲ': 'a,lh',
  'ﷺ': '&4', 'ؐ': '&4',
  'ؑ': '(4',
  'ؒ': 'r:4',
  'ؓ': 'rg4',
  'ﷻ': 'jl jvlh',
  '﷽': 'bsm a,lh alr:mn alr:im'
};

// Prefix-only rules (begword / prfword) sorted longest-first
export const URDU_PK_G2_PREFIXES: [string, string][] = [
  ['استعمال', '_e'],
  ['اِستعمال', '_e'],
  ['اِستِعمال', '_e'],
  ['استِعمال', '_e'],
  ['بوٹِ', 'buw['],
  ['مست', '_m'],
  ['مُست', '_m'],
  ['الا', 'ala'],
  ['اَلا', 'ala'],
  ['اِلا', 'ala'],
  ['یوں', '"/'],
  ['یُوں', '"/'],
  ['پرو', '"p'],
  ['اس', 'e'],
  ['اِس', 'e'],
  ['اُس', 'e'],
  ['بے', '-']
];

// Suffix-only rules (endword / sufword) sorted longest-first
export const URDU_PK_G2_SUFFIXES: [string, string][] = [
  ['انگیز', '.z'],
  ['اندیش', '.%'],
  ['ترین', '.n'],
  ['نشین', ';n'],
  ['فروش', ';%'],
  ['یقین', '"i'],
  ['یقِین', '"i'],
  ['یَقین', '"i'],
  ['یَقِین', '"i'],
  ['خانہ', ';h'],
  ['خانا', ';h'],
  ['سار', '"s'],
  ['طرف', '")'],
  ['گار', ';r'],
  ['گیر', '.r'],
  ['گاہ', '.h'],
  ['باد', '.d'],
  ['ہیں', '"h'],
  ['ہَیں', '"h'],
  ['ہِیں', '"h'],
  ['یاں', 'y;'],
  ['یوں', '"/'],
  ['یُوں', '"/'],
  ['\u0627\u0656', ','],
  ['نے', '#']
];

// Always / Part-Word Contractions (ur-pk-g2.ctb) — ordered longest-first to avoid partial clashes
export const URDU_PK_G2_PART_WORDS: [string, string][] = [
  // Multi-letter overrides & Dot 4-5-6 / 4-5 / 5 signs
  ['استعمال', '_e'], ['اِستعمال', '_e'], ['اِستِعمال', '_e'], ['استِعمال', '_e'],
  ['بالکل', '_b'], ['بِالکُل', '_b'], ['بالکُل', '_b'],
  ['علاحدہ', '_('],
  ['نہایت', '_n'], ['نِہایت', '_n'],
  ['آہستہ', '^>'],
  ['تمہار', '_t'], ['تُمہار', '_t'], ['تمھار', '_t'], ['تُمھار', '_t'],
  ['پہونچ', '^p'], ['پُہنچ', '^p'], ['پہنچ', '^p'],
  ['زندگی', '^z'], ['زِندگی', '^z'],
  ['کدھر', '_]'], ['کِدھر', '_]'],
  ['کوشش', '^]'], ['کوشِش', '^]'],
  ['معلوم', '^m'], ['معلُوم', '^m'],
  ['آئندہ', '">'], ['آیندہ', '">'],
  ['آمادہ', '_>'],
  ['خصوص', '_x'], ['خصُوص', '_x'],
  ['صورت', '_&'], ['صُورت', '_&'],
  ['شروع', '_%'], ['شرُوع', '_%'],
  ['فائدہ', '_f'],
  ['اکثر', '"u'], ['اَکثر', '"u'], ['اکثَر', '"u'], ['اَکثَر', '"u'],
  ['تھوڑ', '"\\'], ['تُھوڑ', '"\\'],
  ['ٹھہر', '"o'], ['ٹَھہر', '"o'], ['ٹَہیر', '"o'], ['ٹَھیر', '"o'], ['ٹھیر', '"o'],
  ['چھوڑ', '"*'], ['چُھوڑ', '"*'],
  ['کھول', '".'], ['کُھول', '".'],
  ['ذریع', '"!'], ['ذَریع', '"!'],
  ['یقین', '"i'], ['یقِین', '"i'], ['یَقین', '"i'], ['یَقِین', '"i'], ['یَقیِن', '"i'],
  ['تعلق', '^t'],
  ['حقیق', '^:'], ['حقِیق', '^:'],
  ['طریق', '^)'],
  ['علاوہ', '^('],
  ['قاعد', '^q'],
  ['ثواب', '"?'], ['ثَواب', '"?'],
  ['ثبوت', '^?'],
  ['صاحب', '"&'], ['صاحِب', '"&'],
  ['ضرور', '"$'], ['ضرُور', '"$'],
  ['ظاہر', '"='], ['ظاہِر', '"='],
  ['قریب', '"q'], ['قرِیب', '"q'],
  ['کوئی', '"]'], ['کوئِی', '"]'], ['کُوئی', '"]'],
  ['ناؤُ', 'n@uw'], ['ناؤ', 'n@w'], ['نائ', 'n@'],
  ['لاؤُ', 'l@uw'], ['لاؤ', 'l@w'], ['لائ', 'l@'],
  ['آؤُ', '@uw'], ['اؤُ', '@uw'], ['اؤ', '@w'], ['ائ', '@'],
  ['نیوال', ';l'], ['نےوال', ';l'],
  ['یجیے', ';y'], ['ِیجئے', ';y'], ['یجئے', ';y'],
  ['داشت', ';t'],
  ['وہاں', '_w'],
  ['جہاں', '_j'],
  ['یہاں', '_i'],
  ['ہمار', '_h'],
  ['طالب', '_)'], ['طالِب', '_)'], ['طَالِب', '_)'], ['طَالب', '_)'],
  ['قابل', '_q'], ['قابِل', '_q'],
  ['گزار', '"g'], ['گُزار', '"g'],
  ['مختلف', '#m'], ['مُختلف', '#m'], ['مُختَلِف', '#m'],
  ['واپس', '#w'],
  ['آواز', '#>'],
  ['پسند', '#p'], ['پزند', '#p'],
  ['کافی', '#]'],
  ['ساتھ', '#s'], ['ساتِھ', '#s'],
  ['تمام', '#t'],
  ['اوپر', '^u'], ['اُوپر', '^u'],
  ['واقع', '^w'], ['واقِع', '^w'],
  ['چاہ', '_c'], ['چہاہ', '_c'],
  ['پہل', '_p'],
  ['سبک', '_s'],
  ['رنگ', '_r'],
  ['خاص', '#x'],
  ['کسی', '#k'], ['کِسی', '#k'],
  ['سوا', '^s'], ['سِوا', '^s'],
  ['خود', '^x'], ['خُود', '^x'],
  ['صحیح', '^&'],
  ['کئی', '^k'],
  ['نکل', '^n'], ['نِکل', '^n'],
  ['پرو', '"p'], ['پَرو', '"p'],
  ['خوش', '"x'], ['خُوش', '"x'],
  ['چار', '"c'],
  ['تیر', '"t'], ['تِیر', '"t'],
  ['حال', '":'],
  ['دار', '"d'],
  ['ڈال', '"+'],
  ['روز', '"r'], ['رُوز', '"r'],
  ['سار', '"s'],
  ['شاد', '"%'],
  ['طرف', '")'], ['طَرف', '")'],
  ['عام', '"('],
  ['غیر', '"<'], ['غَیر', '"<'],
  ['فرق', '"f'], ['فَرق', '"f'],
  ['کار', '"k'],
  ['گزر', '_g'], ['گُزر', '_g'],
  ['لیے', '"l'], ['لئے', '"l'], ['لِیے', '"l'], ['لِئے', '"l'],
  ['میر', '"m'], ['مِیر', '"m'],
  ['نظر', '"n'], ['نَظر', '"n'],
  ['وار', '"w'],
  ['یوں', '"/'], ['یُوں', '"/'],
  ['مند', ';d'],
  ['خیز', ';z'],
  ['وئی', ';i'],
  ['وئے', ';/'],
  ['ہوئی', 'h;i'], ['ہُوئی', 'h;i'], ['ہُوئِی', 'h;i'],
  ['ہوئے', 'h;/'], ['ہُوئے', 'h;/'],
  ['ہوا', 'hwa'], ['ہُوا', 'hwa'], ['ہُؤا', 'hwa'],
  ['چُھوئے', '*u;/'], ['چُھوئے', '*u;/'],
  ['بُھلا', '2uv'], ['پَھلا', '61v'], ['چِھنا', '*e5'], ['کِھلا', '.ev'], ['پِھر', '6er'],
  ['تانا', 'ta5'],
  ['بیا', 'by'],
  ['یاں', 'yn'],
  // Official Liblouis ur-pk-g2.ctb vowel-interleaved Do Chashmi Heh (ھ) aspirated digraphs
  // (when Zabar َ, Zer ِ, or Pesh ُ is typed between the base consonant and ھ)
  ['بُھ', '2u'], ['بِھ', '2e'], ['بَھ', '21'],
  ['پِھ', '6e'], ['پَھ', '61'], ['پُھ', '6u'],
  ['تِھ', '\\e'], ['تَھ', '\\1'], ['تُھ', '\\u'],
  ['جُھ', '0u'], ['جِھ', '0e'], ['جَھ', '01'],
  ['چِھ', '*e'], ['چُھ', '*u'], ['چَھ', '*1'],
  ['کُھ', '.u'], ['کِھ', '.e'], ['کَھ', '.1'],
  ['ٹِھ', '[8e'], ['ٹَھ', '[81'], ['ٹُھ', '[8u'],
  ['دُھ', 'd8u'], ['دِھ', 'd8e'], ['دَھ', 'd81'],
  ['ڈَھ', '+81'], ['ڈُھ', '+8u'], ['ڈِھ', '+8e'],
  ['گُھ', 'g8u'], ['گِھ', 'g8e'], ['گَھ', 'g81'],
  ['ڑُھ', ']8u'], ['ڑِھ', ']8e'], ['ڑَھ', ']81'],
  // Core 1-cell Do Chashmi Heh (ھ) aspirated digraphs
  ['بھ', '2'],
  ['پھ', '6'],
  ['تھ', '\\'],
  ['جھ', '0'],
  ['چھ', '*'],
  ['کھ', '.'],
  ['كھ', '.'],
  ['یا', 'y'],
  ['نا', '5'],
  ['ان', '9'],
  ['اِن', '9'],
  ['اُن', '9'],
  ['لا', 'v']
];

// ============================================================================
// ADDITIONAL WORLD LIBLOUIS BRAILLE MAPS (Middle East, South Asia, Europe, Africa)
// ============================================================================

// Unified Arabic Grade 2 (ar-ar-g2.ctb) standard whole-word & preposition contractions
export const ARABIC_G2_WORDS: Record<string, string> = {
  'في': 'f', 'من': 'm', 'إلى': '.', 'الى': '.', 'على': '(', 'عن': '9',
  'أن': '/', 'ان': 'a', 'إن': '.', 'لا': 'v', 'ما': 'm', 'هو': 'h',
  'هي': 'hi', 'هذا': 'h!', 'هذه': 'h*', 'ذلك': '!k', 'التي': 'al*',
  'الذي': 'al!', 'الذين': 'al!n', 'كان': 'k', 'كانت': 'kt', 'يكون': 'ik',
  'ليس': 'ls', 'مع': 'm(', 'بين': 'bn', 'عند': '(d', 'بعد': 'b(',
  'قبل': 'qb', 'حتى': ':o', 'كل': 'kl', 'بعض': 'b$', 'غير': '<r',
  'قد': 'q', 'لقد': 'lq', 'ثم': '?', 'أو': '/w', 'بل': 'bl', 'لكن': 'lk',
  'كما': 'km', 'إذا': '.!', 'اذا': '.!', 'لماذا': 'lm!', 'كيف': 'kf',
  'أين': '/n', 'متى': 'mo', 'نعم': 'n(', 'نحن': 'n:', 'أنتم': '/tm',
  'هم': 'hm', 'جداً': 'j2', 'جدا': 'jd', 'الله': 'allh', 'محمد': 'm:md'
};

// Persian / Farsi Braille (fa-ir-g1.utb)
export const PERSIAN_BRAILLE: Record<string, string> = {
  ...ARABIC_BRAILLE,
  'پ': 'p', 'چ': 'c', 'ژ': '"z', 'گ': 'g', 'ک': 'k', 'ی': 'i',
  'ہ': 'h', 'ۀ': 'h\'', 'ھ': 'h', 'ے': '/',
  '۰': '#j', '۱': '#a', '۲': '#b', '۳': '#c', '۴': '#d',
  '۵': '#e', '۶': '#f', '۷': '#g', '۸': '#h', '۹': '#i'
};

// Pashto Braille (ps-g1)
export const PASHTO_BRAILLE: Record<string, string> = {
  ...PERSIAN_BRAILLE,
  'ټ': '[', 'ځ': '"j', 'څ': '"c', 'ډ': '+', 'ړ': ']',
  'ږ': '"<', 'ښ': '"%', 'ګ': 'g', 'ڼ': ';', 'ې': '/', 'ۍ': '_i', 'ئ': 'y'
};

// Sindhi Braille (sd-g1 — Pakistan Sindhi standard)
export const SINDHI_BRAILLE: Record<string, string> = {
  ...URDU_PAKISTAN_ALPHABET,
  'ٻ': '"b', 'ڀ': '2', 'ٿ': '\\', 'ٽ': '[', 'ٺ': '"[', 'ڦ': '6',
  'ڄ': '"j', 'ڃ': '"n', 'ڇ': '*', 'ڌ': '"d', 'ڊ': '+', 'ڍ': '"+',
  'ڏ': '"!', 'ڙ': ']', 'ڱ': '"g', 'ڳ': '^g', 'ڻ': ';', 'ڪ': 'k', 'ھ': '8'
};

// Punjabi Gurmukhi Bharati Braille (pa-in-g1.utb)
export const PUNJABI_BRAILLE: Record<string, string> = {
  'ਅ': 'a', 'ਆ': '>', 'ਇ': 'i', 'ਈ': '9', 'ਉ': 'u', 'ਊ': '\\', 'ਏ': 'e', 'ਐ': '/', 'ਓ': 'o', 'ਔ': '[',
  'ਾ': '>', 'ਿ': 'i', 'ੀ': '9', 'ੁ': 'u', 'ੂ': '\\', 'ੇ': 'e', 'ੈ': '/', 'ੋ': 'o', 'ੌ': '[',
  'ਕ': 'k', 'ਖ': '.', 'ਗ': 'g', 'ਘ': '<', 'ਙ': '+',
  'ਚ': 'c', 'ਛ': '*', 'ਜ': 'j', 'ਝ': '0', 'ਞ': '3',
  'ਟ': ')', 'ਠ': 'w', 'ਡ': '$', 'ਢ': '=', 'ਣ': '#',
  'ਤ': 't', 'ਥ': '?', 'ਦ': 'd', 'ਧ': '!', 'ਨ': 'n',
  'ਪ': 'p', 'ਫ': 'f', 'ਬ': 'b', 'ਭ': '^', 'ਮ': 'm',
  'ਯ': 'y', 'ਰ': 'r', 'ਲ': 'l', 'ਵ': 'v', 'ੜ': ']', 'ਸ': 's', 'ਹ': 'h',
  'ਸ਼': '%', 'ਖ਼': '".', 'ਗ਼': '"g', 'ਜ਼': '"j', 'ਫ਼': '"f', 'ਲ਼': '_',
  'ੰ': ';', 'ਂ': ';', 'ੱ': ',', '।': '4',
  '੦': '#j', '੧': '#a', '੨': '#b', '੩': '#c', '੪': '#d',
  '੫': '#e', '੬': '#f', '੭': '#g', '੮': '#h', '੯': '#i'
};

// Gujarati Bharati Braille (gu-in-g1.utb)
export const GUJARATI_BRAILLE: Record<string, string> = {
  'અ': 'a', 'આ': '>', 'ઇ': 'i', 'ઈ': '9', 'ઉ': 'u', 'ઊ': '\\', 'એ': 'e', 'ઐ': '/', 'ઓ': 'o', 'ઔ': '[',
  'ા': '>', 'િ': 'i', 'ી': '9', 'ુ': 'u', 'ૂ': '\\', 'ે': 'e', 'ૈ': '/', 'ો': 'o', 'ૌ': '[',
  'ક': 'k', 'ખ': '.', 'ગ': 'g', 'ઘ': '<', 'ઙ': '+',
  'ચ': 'c', 'છ': '*', 'જ': 'j', 'ઝ': '0', 'ઞ': '3',
  'ટ': ')', 'ઠ': 'w', 'ડ': '$', 'ઢ': '=', 'ણ': '#',
  'ત': 't', 'થ': '?', 'દ': 'd', 'ધ': '!', 'ન': 'n',
  'પ': 'p', 'ફ': 'f', 'બ': 'b', 'ભ': '^', 'મ': 'm',
  'ય': 'y', 'ર': 'r', 'લ': 'l', 'ળ': '_', 'વ': 'v', 'શ': '%', 'ષ': '&', 'સ': 's', 'હ': 'h',
  'ં': ';', 'ઃ': ',', 'ઁ': '\'', '્': '@',
  '૦': '#j', '૧': '#a', '૨': '#b', '૩': '#c', '૪': '#d',
  '૫': '#e', '૬': '#f', '૭': '#g', '૮': '#h', '૯': '#i'
};

// Telugu Bharati Braille (te-in-g1.utb)
export const TELUGU_BRAILLE: Record<string, string> = {
  'అ': 'a', 'ఆ': '>', 'ఇ': 'i', 'ఈ': '9', 'ఉ': 'u', 'ఊ': '\\', 'ఎ': '5', 'ఏ': 'e', 'ఐ': '/', 'ఒ': 'x', 'ఓ': 'o', 'ఔ': '[',
  'ా': '>', 'ి': 'i', 'ీ': '9', 'ు': 'u', 'ూ': '\\', 'ె': '5', 'ే': 'e', 'ై': '/', 'ొ': 'x', 'ో': 'o', 'ౌ': '[',
  'క': 'k', 'ఖ': '.', 'గ': 'g', 'ఘ': '<', 'ఙ': '+',
  'చ': 'c', 'ఛ': '*', 'జ': 'j', 'ఝ': '0', 'ఞ': '3',
  'ట': ')', 'ఠ': 'w', 'డ': '$', 'ఢ': '=', 'ణ': '#',
  'త': 't', 'థ': '?', 'ద': 'd', 'ధ': '!', 'న': 'n',
  'ప': 'p', 'ఫ': 'f', 'బ': 'b', 'భ': '^', 'మ': 'm',
  'య': 'y', 'ర': 'r', 'ల': 'l', 'ళ': '_', 'వ': 'v', 'శ': '%', 'ష': '&', 'స': 's', 'హ': 'h',
  'ం': ';', 'ః': ',', '్': '@'
};

// Kannada Bharati Braille (kn-in-g1.utb)
export const KANNADA_BRAILLE: Record<string, string> = {
  'ಅ': 'a', 'ಆ': '>', 'ಇ': 'i', 'ಈ': '9', 'ಉ': 'u', 'ಊ': '\\', 'ಎ': '5', 'ಏ': 'e', 'ಐ': '/', 'ಒ': 'x', 'ಓ': 'o', 'ಔ': '[',
  'ಾ': '>', 'ಿ': 'i', 'ೀ': '9', 'ು': 'u', 'ೂ': '\\', 'ೆ': '5', 'ೇ': 'e', 'ೈ': '/', 'ೊ': 'x', 'ೋ': 'o', 'ೌ': '[',
  'ಕ': 'k', 'ಖ': '.', 'ಗ': 'g', 'ಘ': '<', 'ಙ': '+',
  'ಚ': 'c', 'ಛ': '*', 'ಜ': 'j', 'ಝ': '0', 'ಞ': '3',
  'ಟ': ')', 'ಠ': 'w', 'ಡ': '$', 'ಢ': '=', 'ಣ': '#',
  'ತ': 't', 'ಥ': '?', 'ದ': 'd', 'ಧ': '!', 'ನ': 'n',
  'ಪ': 'p', 'ಫ': 'f', 'ಬ': 'b', 'ಭ': '^', 'ಮ': 'm',
  'ಯ': 'y', 'ರ': 'r', 'ಲ': 'l', 'ಳ': '_', 'ವ': 'v', 'ಶ': '%', 'ಷ': '&', 'ಸ': 's', 'ಹ': 'h',
  'ಂ': ';', 'ಃ': ',', '್': '@'
};

// Malayalam Bharati Braille (ml-in-g1.utb)
export const MALAYALAM_BRAILLE: Record<string, string> = {
  'അ': 'a', 'ആ': '>', 'ഇ': 'i', 'ഈ': '9', 'ഉ': 'u', 'ഊ': '\\', 'എ': '5', 'ഏ': 'e', 'ഐ': '/', 'ഒ': 'x', 'ഓ': 'o', 'ഔ': '[',
  'ാ': '>', 'ി': 'i', 'ീ': '9', 'ു': 'u', 'ൂ': '\\', 'െ': '5', 'േ': 'e', 'ൈ': '/', 'ൊ': 'x', 'ോ': 'o', 'ൌ': '[',
  'ക': 'k', 'ഖ': '.', 'ഗ': 'g', 'ഘ': '<', 'ങ': '+',
  'ച': 'c', 'ഛ': '*', 'ജ': 'j', 'ഝ': '0', 'ഞ': '3',
  'ട': ')', 'ഠ': 'w', 'ഡ': '$', 'ഢ': '=', 'ണ': '#',
  'ത': 't', 'ഥ': '?', 'ദ': 'd', 'ധ': '!', 'ന': 'n',
  'പ': 'p', 'ഫ': 'f', 'ബ': 'b', 'ഭ': '^', 'മ': 'm',
  'യ': 'y', 'ര': 'r', 'ല': 'l', 'ള': '_', 'വ': 'v', 'ശ': '%', 'ഷ': '&', 'സ': 's', 'ഹ': 'h',
  'ം': ';', 'ഃ': ',', '്': '@'
};

// Sinhala Braille (si-lk-g1.utb)
export const SINHALA_BRAILLE: Record<string, string> = {
  'අ': 'a', 'ආ': '>', 'ඇ': '<', 'ඈ': '3', 'ඉ': 'i', 'ඊ': '9', 'උ': 'u', 'ඌ': '\\',
  'එ': '5', 'ඒ': 'e', 'ඓ': '/', 'ඔ': 'x', 'ඕ': 'o', 'ඖ': '[',
  'ා': '>', 'ැ': '<', 'ෑ': '3', 'ි': 'i', 'ී': '9', 'ු': 'u', 'ූ': '\\', 'ෙ': '5', 'ේ': 'e', 'ො': 'x', 'ෝ': 'o',
  'ක': 'k', 'ඛ': '.', 'ග': 'g', 'ඝ': '<', 'ච': 'c', 'ඡ': '*', 'ජ': 'j', 'ට': ')', 'ඨ': 'w', 'ඩ': '$', 'ණ': '#',
  'ත': 't', 'ථ': '?', 'ද': 'd', 'ධ': '!', 'න': 'n', 'ප': 'p', 'ඵ': 'f', 'බ': 'b', 'භ': '^', 'ම': 'm',
  'ය': 'y', 'ර': 'r', 'ල': 'l', 'ව': 'v', 'ශ': '%', 'ෂ': '&', 'ස': 's', 'හ': 'h', 'ළ': '_', 'ං': ';', '්': '@'
};

// European, Greek, Ukrainian, Vietnamese & African Diacritic Maps
export const TURKISH_SPECIAL: Record<string, string> = {
  'ç': '*', 'ğ': '<', 'ı': '9', 'ö': '[', 'ş': '%', 'ü': '\\', 'â': '>', 'î': '/', 'û': ':'
};
export const POLISH_SPECIAL: Record<string, string> = {
  'ą': '*', 'ć': '%', 'ę': ':', 'ł': '<', 'ń': ']', 'ó': '+', 'ś': '/', 'ź': '=', 'ż': '!'
};
export const GREEK_BRAILLE: Record<string, string> = {
  'α': 'a', 'ά': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'έ': 'e', 'ζ': 'z',
  'η': ':', 'ή': ':', 'θ': '?', 'ι': 'i', 'ί': 'i', 'ϊ': 'i', 'κ': 'k', 'λ': 'l',
  'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'ό': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's',
  'ς': 's', 'τ': 't', 'υ': 'y', 'ύ': 'y', 'ϋ': 'y', 'φ': 'f', 'χ': '&', 'ψ': ')', 'ω': 'w', 'ώ': 'w'
};
export const NORDIC_SPECIAL: Record<string, string> = {
  'å': '*', 'ä': '>', 'æ': '>', 'ö': '[', 'ø': '[', 'é': '=', 'ü': '\\'
};
export const CZECH_SPECIAL: Record<string, string> = {
  'á': '*', 'č': '%', 'ď': '?', 'é': '+', 'ě': '<', 'í': '/', 'ň': ']', 'ó': '[',
  'ř': 'w', 'š': ':', 'ť': ')', 'ú': '(', 'ů': '\\', 'ý': '&', 'ž': '!'
};
export const HUNGARIAN_SPECIAL: Record<string, string> = {
  'á': '*', 'é': '=', 'í': '/', 'ó': '+', 'ö': '[', 'ő': ']', 'ú': ')', 'ü': '\\', 'ű': ':'
};
export const ROMANIAN_SPECIAL: Record<string, string> = {
  'ă': '*', 'â': '<', 'î': '%', 'ș': ':', 'ş': ':', 'ț': ']', 'ţ': ']'
};
export const UKRAINIAN_BRAILLE: Record<string, string> = {
  ...RUSSIAN_BRAILLE,
  'ґ': '<', 'є': '>', 'і': '/', 'ї': '%'
};
export const VIETNAMESE_SPECIAL: Record<string, string> = {
  'ă': '>', 'â': '*', 'đ': '!', 'ê': '<', 'ô': '?', 'ơ': '[', 'ư': '\\',
  'á': 'a', 'à': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
  'é': 'e', 'è': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
  'í': 'i', 'ì': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
  'ó': 'o', 'ò': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
  'ú': 'u', 'ù': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
  'ý': 'y', 'ỳ': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y'
};
export const WELSH_SPECIAL: Record<string, string> = {
  'â': '*', 'ê': '<', 'î': '%', 'ô': '?', 'û': ':', 'ŵ': '"w', 'ŷ': '"y'
};
export const WELSH_DIGRAPHS: [string, string][] = [
  ['ch', '*'], ['dd', '4'], ['ff', '6'], ['ng', ']'], ['ll', 'l'], ['rh', 'r'], ['th', '?']
];
export const IRISH_SPECIAL: Record<string, string> = {
  'á': '*', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')'
};
export const AFRIKAANS_SPECIAL: Record<string, string> = {
  'ê': '<', 'ë': '$', 'î': '%', 'ï': ']', 'ô': '?', 'ö': '[', 'û': ':', 'ü': '\\', 'á': '(', 'é': '='
};

// Bharati Braille - Hindi (Liblouis devanagari.cti)
export const HINDI_BRAILLE: Record<string, string> = {
  'अ': 'a', 'आ': '>', 'इ': 'i', 'ई': '9', 'उ': 'u', 'ऊ': '\\',
  'ऋ': '"r', 'ए': 'e', 'ऐ': '/', 'ओ': 'o', 'औ': '[',
  'ा': '>', 'ि': 'i', 'ी': '9', 'ु': 'u', 'ू': '\\',
  'ृ': '"r', 'े': 'e', 'ै': '/', 'ो': 'o', 'ौ': '[',
  'क': 'k', 'ख': '.', 'ग': 'g', 'घ': '<', 'ङ': '+',
  'च': 'c', 'छ': '*', 'ज': 'j', 'झ': '0', 'ञ': '3',
  'ट': ')', 'ठ': 'w', 'ड': '$', 'ढ': '=', 'ण': '#',
  'त': 't', 'थ': '?', 'द': 'd', 'ध': '!', 'न': 'n',
  'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': '^', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': '_', 'व': 'v', 'श': '%',
  'ष': '&', 'स': 's', 'ह': 'h',
  'क़': '"k', 'ख़': '".', 'ग़': '"g', 'ज़': '"j', 'ड़': ']', 'ढ़': '"]', 'फ़': '"f',
  'ं': ';', 'ः': ',', 'ँ': '\'', '्': '@', '़': '"',
  '।': '4', '॥': '44',
  '०': '#j', '१': '#a', '२': '#b', '३': '#c', '४': '#d',
  '५': '#e', '६': '#f', '७': '#g', '८': '#h', '९': '#i'
};

// Bharati Braille - Tamil (Liblouis ta-ta-g1.ctb)
export const TAMIL_BRAILLE: Record<string, string> = {
  'அ': 'a', 'ஆ': '>', 'இ': 'i', 'ஈ': '9', 'உ': 'u', 'ஊ': '\\',
  'எ': '5', 'ஏ': 'e', 'ஐ': '/', 'ஒ': 'x', 'ஓ': 'o', 'ஔ': '[',
  'ா': '>', 'ி': 'i', 'ீ': '9', 'ு': 'u', 'ூ': '\\',
  'ெ': '5', 'ே': 'e', 'ை': '/', 'ொ': 'x', 'ோ': 'o', 'ௌ': '[',
  'க': 'k', 'ங': '+', 'ச': 'c', 'ஞ': '3', 'ட': ')', 'ண': '#',
  'த': 't', 'ந': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y', 'ர': 'r',
  'ல': 'l', 'வ': 'v', 'ழ': '(', 'ள': '_', 'ற': ']', 'ன': ';',
  'ஜ': 'j', 'ஷ': '&', 'ஸ': 's', 'ஹ': 'h', '்': '@', 'ஃ': ',', 'ஂ': ';'
};

// Bharati Braille - Bengali
export const BENGALI_BRAILLE: Record<string, string> = {
  'অ': 'a', 'আ': '>', 'ই': 'i', 'ঈ': '9', 'উ': 'u', 'ঊ': '\\',
  'এ': 'e', 'ঐ': '/', 'ও': 'o', 'ঔ': '[',
  'া': '>', 'ি': 'i', 'ী': '9', 'ু': 'u', 'ূ': '\\',
  'ে': 'e', 'ৈ': '/', 'ো': 'o', 'ৌ': '[',
  'ক': 'k', 'খ': '.', 'গ': 'g', 'ঘ': '<', 'ঙ': '+',
  'চ': 'c', 'ছ': '*', 'জ': 'j', 'ঝ': '0', 'ঞ': '3',
  'ট': ')', 'ঠ': 'w', 'ড': '$', 'ঢ': '=', 'ণ': '#',
  'ত': 't', 'থ': '?', 'দ': 'd', 'ধ': '!', 'ন': 'n',
  'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': '^', 'ম': 'm',
  'য': 'y', 'র': 'r', 'ল': 'l', 'শ': '%', 'ষ': '&',
  'স': 's', 'হ': 'h', 'ং': ';', 'ঃ': ',', 'ঁ': '\'', '্': '@', '।': '4',
  '০': '#j', '১': '#a', '২': '#b', '৩': '#c', '৪': '#d',
  '৫': '#e', '৬': '#f', '৭': '#g', '৮': '#h', '৯': '#i'
};

// Authentic 6-dot Japanese Tenji table (Vowel dots 1,2,4 | Consonant dots 3,5,6)
const JA_V: Record<'a' | 'i' | 'u' | 'e' | 'o', number> = {
  a: dotListToMask([1]),
  i: dotListToMask([1, 2]),
  u: dotListToMask([1, 4]),
  e: dotListToMask([1, 2, 4]),
  o: dotListToMask([2, 4])
};
const JA_C = {
  none: 0,
  k: dotListToMask([6]),
  s: dotListToMask([5, 6]),
  t: dotListToMask([3, 5]),
  n: dotListToMask([3]),
  h: dotListToMask([3, 6]),
  m: dotListToMask([3, 5, 6]),
  r: dotListToMask([5])
};
const jCell = (v: 'a' | 'i' | 'u' | 'e' | 'o', c: number) => maskToAsciiChar(JA_V[v] | c);

export const JA_KANA_MAP: Record<string, string> = {
  'あ': jCell('a', JA_C.none), 'い': jCell('i', JA_C.none), 'う': jCell('u', JA_C.none), 'え': jCell('e', JA_C.none), 'お': jCell('o', JA_C.none),
  'か': jCell('a', JA_C.k), 'き': jCell('i', JA_C.k), 'く': jCell('u', JA_C.k), 'け': jCell('e', JA_C.k), 'こ': jCell('o', JA_C.k),
  'さ': jCell('a', JA_C.s), 'し': jCell('i', JA_C.s), 'す': jCell('u', JA_C.s), 'せ': jCell('e', JA_C.s), 'そ': jCell('o', JA_C.s),
  'た': jCell('a', JA_C.t), 'ち': jCell('i', JA_C.t), 'つ': jCell('u', JA_C.t), 'て': jCell('e', JA_C.t), 'と': jCell('o', JA_C.t),
  'な': jCell('a', JA_C.n), 'に': jCell('i', JA_C.n), 'ぬ': jCell('u', JA_C.n), 'ね': jCell('e', JA_C.n), 'の': jCell('o', JA_C.n),
  'は': jCell('a', JA_C.h), 'ひ': jCell('i', JA_C.h), 'ふ': jCell('u', JA_C.h), 'へ': jCell('e', JA_C.h), 'ほ': jCell('o', JA_C.h),
  'ま': jCell('a', JA_C.m), 'み': jCell('i', JA_C.m), 'む': jCell('u', JA_C.m), 'め': jCell('e', JA_C.m), 'も': jCell('o', JA_C.m),
  'や': '/', 'ゆ': '+', 'よ': '>',
  'ら': jCell('a', JA_C.r), 'り': jCell('i', JA_C.r), 'る': jCell('u', JA_C.r), 'れ': jCell('e', JA_C.r), 'ろ': jCell('o', JA_C.r),
  'わ': '\'', 'を': '9', 'ん': '0',
  'が': '"' + jCell('a', JA_C.k), 'ぎ': '"' + jCell('i', JA_C.k), 'ぐ': '"' + jCell('u', JA_C.k), 'げ': '"' + jCell('e', JA_C.k), 'ご': '"' + jCell('o', JA_C.k),
  'ざ': '"' + jCell('a', JA_C.s), 'じ': '"' + jCell('i', JA_C.s), 'ず': '"' + jCell('u', JA_C.s), 'ぜ': '"' + jCell('e', JA_C.s), 'ぞ': '"' + jCell('o', JA_C.s),
  'だ': '"' + jCell('a', JA_C.t), 'ぢ': '"' + jCell('i', JA_C.t), 'づ': '"' + jCell('u', JA_C.t), 'で': '"' + jCell('e', JA_C.t), 'ど': '"' + jCell('o', JA_C.t),
  'ば': '"' + jCell('a', JA_C.h), 'び': '"' + jCell('i', JA_C.h), 'ぶ': '"' + jCell('u', JA_C.h), 'べ': '"' + jCell('e', JA_C.h), 'ぼ': '"' + jCell('o', JA_C.h),
  'ぱ': ',' + jCell('a', JA_C.h), 'ぴ': ',' + jCell('i', JA_C.h), 'ぷ': ',' + jCell('u', JA_C.h), 'ぺ': ',' + jCell('e', JA_C.h), 'ぽ': ',' + jCell('o', JA_C.h),
  'っ': '1', 'ー': '3', '。': '4 ', '、': '1 ', '？': '8'
};

// Korean Hangul Jamo to Braille ASCII
const KO_INITIAL_MAP: Record<number, string> = {
  0: '@', 1: ',@', 2: 'c', 3: 'i', 4: ',i', 5: '"', 6: 'm', 7: '^',
  8: ',^', 9: 's', 10: ',s', 11: '', 12: '.', 13: ',.', 14: ';',
  15: 'j', 16: 'f', 17: 'h', 18: 'j'
};
const KO_MEDIAL_MAP: Record<number, string> = {
  0: 'k', 1: 'r', 2: '>', 3: '>r', 4: 't', 5: 'e', 6: '*', 7: '*r',
  8: ')', 9: '(', 10: '(r', 11: 'w', 12: '\\', 13: 'p', 14: 'p!',
  15: 'y', 16: 'y=', 17: 'u', 18: '!', 19: '7', 20: 'o'
};
const KO_FINAL_MAP: Record<number, string> = {
  0: '', 1: '1', 2: '11', 3: '1s', 4: '2', 5: '2.', 6: '2h', 7: '3',
  8: '"', 9: '"1', 10: '"5', 11: '"b', 12: '"s', 13: '"t', 14: '"p',
  15: '"h', 16: '5', 17: 'b', 18: 'bs', 19: '6', 20: '66', 21: '=',
  22: '0', 23: '8', 24: 'k', 25: 'p', 26: '?', 27: '7'
};

// Chinese Pinyin Braille tones
export const ZH_PINYIN_TONES: Record<string, [string, string]> = {
  'ā': ['a', '1'], 'á': ['a', '2'], 'ǎ': ['a', '3'], 'à': ['a', '4'],
  'ē': ['e', '1'], 'é': ['e', '2'], 'ě': ['e', '3'], 'è': ['e', '4'],
  'ī': ['i', '1'], 'í': ['i', '2'], 'ǐ': ['i', '3'], 'ì': ['i', '4'],
  'ō': ['o', '1'], 'ó': ['o', '2'], 'ǒ': ['o', '3'], 'ò': ['o', '4'],
  'ū': ['u', '1'], 'ú': ['u', '2'], 'ǔ': ['u', '3'], 'ù': ['u', '4'],
  'ǖ': ['v', '1'], 'ǘ': ['v', '2'], 'ǚ': ['v', '3'], 'ǜ': ['v', '4'], 'ü': ['v', '']
};

// Esperanto Braille (Liblouis eo-g1.ctb)
export const ESPERANTO_SPECIAL: Record<string, string> = {
  'ĉ': '%', 'ĝ': ']', 'ĥ': '\\', 'ĵ': 'w', 'ŝ': '!', 'ŭ': '+'
};

// International Music Braille (C D E F G A B notes in 4th octave default)
export const MUSIC_NOTES: Record<string, string> = {
  c: 'd', d: 'e', e: 'f', f: 'g', g: 'h', a: 'i', b: 'j',
  '#': '+', '♯': '+', '♭': '<', '♮': '*', '|': '_', '.': '\''
};

// IPA Braille phonemes
export const IPA_SPECIAL: Record<string, string> = {
  'ə': ']', 'ɛ': '<', 'æ': '>', 'ɪ': 'i', 'ʊ': 'u', 'ɔ': '[', 'ɑ': '*',
  'ʃ': '%', 'ʒ': ':', 'θ': '?', 'ð': '!', 'ŋ': '+', 'ˈ': ',', 'ˌ': '-', 'ː': '3'
};

// Nemeth Math symbols
export const NEMETH_SYMBOLS: Record<string, string> = {
  '+': '+', '-': '-', '×': '@*', '*': '@*', '÷': './', '/': '/',
  '=': ' .k ', '<': '"k', '>': '.1', '(': '(', ')': ')',
  '[': '@(', ']': '@)', '{': '.(', '}': '.)', '%': '@0',
  '.': '.', ',': ', ', ':': ' .3 ', '^': '~', '√': '>'
};

// Merged composite script maps for the 40 extended global Liblouis tables
const BALOCHI_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...BALOCHI_EXTRA };
const SARAIKI_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...SARAIKI_EXTRA };
const KASHMIRI_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...KASHMIRI_EXTRA };
const KURDISH_SORANI_BRAILLE: Record<string, string> = { ...ARABIC_BRAILLE, ...KURDISH_SORANI_EXTRA };
const UYGHUR_BRAILLE: Record<string, string> = { ...ARABIC_BRAILLE, ...UYGHUR_EXTRA };
const ASSAMESE_BRAILLE: Record<string, string> = { ...BENGALI_BRAILLE, ...ASSAMESE_EXTRA };
const SANSKRIT_BRAILLE: Record<string, string> = { ...HINDI_BRAILLE, ...SANSKRIT_EXTRA };
const BELARUSIAN_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...BELARUSIAN_EXTRA };
const KAZAKH_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...KAZAKH_EXTRA };
const MONGOLIAN_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...MONGOLIAN_EXTRA };
const SERBIAN_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...SERBIAN_EXTRA };
const KYRGYZ_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...KYRGYZ_EXTRA };
const MACEDONIAN_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...MACEDONIAN_EXTRA };
const TAJIK_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...TAJIK_EXTRA };
const ABKHAZ_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...ABKHAZ_EXTRA };
const BASHKIR_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...BASHKIR_EXTRA };
const CHUVASH_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...CHUVASH_EXTRA };
const TATAR_BRAILLE: Record<string, string> = { ...RUSSIAN_BRAILLE, ...TATAR_EXTRA };
const PUNJABI_SHAHMUKHI_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...PUNJABI_SHAHMUKHI_EXTRA };
const BRAHUI_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...BRAHUI_EXTRA };
const HINDKO_BRAILLE: Record<string, string> = { ...URDU_PAKISTAN_ALPHABET, ...HINDKO_EXTRA };
const ARABIC_QURAN_BRAILLE: Record<string, string> = { ...ARABIC_BRAILLE, ...ARABIC_QURAN_EXTRA };
const POLYTONIC_GREEK_BRAILLE: Record<string, string> = { ...GREEK_BRAILLE, ...POLYTONIC_GREEK_EXTRA };

function translateAssameseGrade2(text: string): string {
  return text
    .split('\n')
    .map(line =>
      line
        .split(/(\s+)/)
        .map(tok => {
          if (/^\s+$/.test(tok)) return tok;
          if (ASSAMESE_G2_WORDS[tok]) return ASSAMESE_G2_WORDS[tok];
          return translateCharMap(tok, ASSAMESE_BRAILLE, CLASSIC_PUNCTUATION, false);
        })
        .join('')
    )
    .join('\n');
}

function translateSymbolMath(text: string, symbols: Record<string, string>, lowerDigits = false): string {
  let out = '';
  let inNum = false;
  const digits = lowerDigits ? DIGIT_LOWER_NEMETH : DIGIT_UPPER_ASCII;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += digits[ch] || ch;
    } else {
      inNum = false;
      if (symbols[ch]) out += symbols[ch];
      else if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
      else out += CLASSIC_PUNCTUATION[ch] || ' ';
    }
  }
  return out;
}

function translatePersianGrade2(text: string): string {
  return text
    .split('\n')
    .map(line =>
      line
        .split(/(\s+)/)
        .map(tok => {
          if (/^\s+$/.test(tok)) return tok;
          if (PERSIAN_G2_WORDS[tok]) return PERSIAN_G2_WORDS[tok];
          return translateCharMap(tok, PERSIAN_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
        })
        .join('')
    )
    .join('\n');
}

function translateUebChemistry(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else {
      const wasNum = inNum;
      inNum = false;
      if (UEB_CHEM_SYMBOLS[ch]) out += UEB_CHEM_SYMBOLS[ch];
      else if (ch >= 'a' && ch <= 'j' && wasNum) out += ';' + ch;
      else if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (UEB_PUNCTUATION[ch]) out += UEB_PUNCTUATION[ch];
      else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
      else out += ' ';
    }
  }
  return out;
}

function translateAmharicEthiopic(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
      continue;
    }
    inNum = false;
    const eth = translateEthiopicChar(ch);
    if (eth !== null) {
      out += eth;
    } else if (ch >= 'A' && ch <= 'Z') {
      out += ',' + ch.toLowerCase();
    } else if (ch >= 'a' && ch <= 'z') {
      out += ch;
    } else if (CLASSIC_PUNCTUATION[ch]) {
      out += CLASSIC_PUNCTUATION[ch];
    } else if (ch === '\n' || ch === '\r' || ch === ' ') {
      out += ch;
    } else {
      out += ' ';
    }
  }
  return out;
}

function translateMarburgMath(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else {
      inNum = false;
      if (MARBURG_MATH_SYMBOLS[ch]) out += MARBURG_MATH_SYMBOLS[ch];
      else if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (CLASSIC_PUNCTUATION[ch]) out += CLASSIC_PUNCTUATION[ch];
      else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
      else out += ' ';
    }
  }
  return out;
}

/**
 * Normalizes invisible Urdu formatting marks cleanly (and omits U+0614 Takhallus per official ur-pk-g1.utb / ur-pk-g2.ctb)
 */
function stripUrduInvisibleMarks(text: string): string {
  return text.replace(/[\u200C\u200D\u200E\u200F\u0640\u0614]/g, '');
}

/**
 * Normalizes Arabic-keyboard variants commonly typed/pasted in Urdu text (ي->ی, ك->ک, ه->ہ, ا+ٓ->آ)
 * ONLY used for Urdu runs (never inside ==Arabic== blocks), preventing skipped Urdu Grade 2 contractions.
 */
function normalizeUrduScriptForMatching(text: string): string {
  return stripUrduInvisibleMarks(text.normalize('NFC'))
    .replace(/\u0627\u0653/g, '\u0622') // ا + ٓ -> آ
    .replace(/\u064A/g, '\u06CC')       // Arabic Yeh ي -> Urdu Choti Yeh ی
    .replace(/\u0643/g, '\u06A9')       // Arabic Kaf ك -> Urdu Keheh ک
    .replace(/\u0647/g, '\u06C1');      // Arabic Heh ه -> Urdu Heh Goal ہ
}

const URDU_WORD_LETTER_RE = /[\u0621-\u064A\u0671-\u06D5\u06FA-\u06FF]/;

/**
 * Checks if index `i` starts a standalone Urdu conjunction " و " (spaces + و + spaces)
 * sitting between a preceding word and a following word where BOTH words have at least
 * 2 base Urdu/Arabic letter characters (excluding diacritics and punctuation).
 * Returns the total matched character length to consume (turning into '-' dots 3-6,
 * omitting surrounding spaces), or 0.
 */
function matchUrduConjunctionWaw(text: string, i: number): number {
  if (i <= 0 || /\s/.test(text[i - 1]) || isUrduPunctChar(text[i - 1])) return 0;

  // Verify the previous word has at least 2 base letter characters
  let prevIdx = i - 1;
  let prevLetters = 0;
  while (prevIdx >= 0 && !/\s/.test(text[prevIdx]) && !isUrduPunctChar(text[prevIdx])) {
    if (URDU_WORD_LETTER_RE.test(text[prevIdx])) prevLetters++;
    prevIdx--;
  }
  if (prevLetters < 2) return 0;

  // Match horizontal whitespace before standalone 'و'
  let j = i;
  while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j++;
  if (j === i || text[j] !== '\u0648') return 0;
  j++;

  // Match horizontal whitespace after standalone 'و'
  const afterWawStart = j;
  while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j++;
  if (j === afterWawStart || j >= text.length || /\s/.test(text[j]) || isUrduPunctChar(text[j])) return 0;

  // Verify the next word has at least 2 base letter characters
  let nextIdx = j;
  let nextLetters = 0;
  while (nextIdx < text.length && !/\s/.test(text[nextIdx]) && !isUrduPunctChar(text[nextIdx])) {
    if (URDU_WORD_LETTER_RE.test(text[nextIdx])) nextLetters++;
    nextIdx++;
  }
  if (nextLetters < 2) return 0;

  return j - i;
}

/**
 * Matches a multi-word Pakistan Urdu Braille religious honorific phrase at a clean word/punctuation boundary.
 * Shared across BOTH Urdu Pakistan Grade 1 and Urdu Pakistan Grade 2.
 */
function matchUrduReligiousPhraseAt(
  normalized: string,
  index: number
): { length: number; braille: string } | null {
  const atBoundaryStart =
    index === 0 || /\s/.test(normalized[index - 1]) || isUrduPunctChar(normalized[index - 1]);
  if (!atBoundaryStart) return null;

  const sliceFromI = normalized.slice(index);
  for (const [phrase, braille] of URDU_PAKISTAN_RELIGIOUS_PHRASES) {
    if (sliceFromI.startsWith(phrase)) {
      const afterCh = sliceFromI[phrase.length];
      if (!afterCh || /\s/.test(afterCh) || isUrduPunctChar(afterCh)) {
        return { length: phrase.length, braille };
      }
    }
  }
  return null;
}

const URDU_ALLAH_VARIANT_RE =
  /^(?:\uFDF2[\u064E\u064F\u0650\u0651\u0670\u0652]*|\u0627[\u064E\u064F\u0650\u0652]*\u0644[\u064E\u064F\u0650\u0651\u0652]*\u0644[\u064E\u064F\u0650\u0651\u0670\u0652]*[\u06C1\u0647\u06D5][\u064E\u064F\u0650\u0652]*)/;

/**
 * Matches the word اللہ and all of its spelling, diacritic, and Unicode ligature variants
 * (e.g. اللہ، اللّٰہ، اللّٰہ، اللّہ، اللٰہ، الّلہ، اَللہ، اَللّٰہ، اللہُ، اللہِ، اللہَ، الله، اللّٰه، ﷲ)
 * both standalone and at the end of compound words (e.g. عبداللہ، انشاءاللہ، ماشاءاللہ، واللہ، باللہ).
 * Returns the matched length to output 'a,lh' (Dots 1, 6, 1-2-3, 1-2-5), or 0.
 */
function matchUrduAllahAt(normalized: string, index: number): number {
  const m = normalized.slice(index).match(URDU_ALLAH_VARIANT_RE);
  if (!m) return 0;
  const len = m[0].length;
  const afterCh = normalized[index + len];
  if (!afterCh || /\s/.test(afterCh) || isUrduPunctChar(afterCh) || URDU_INLINE_HONORIFIC_SIGNS.has(afterCh)) {
    return len;
  }
  return 0;
}

/**
 * Translates an Urdu character stream in Grade 1 (ur-pk-g1.utb), handling
 * Islamic religious signs & honorific phrases, standalone و conjunction (dots 3-6 between words),
 * Shadda-before-consonant reordering, Alif+Madda, Waw+Hamza, aspirated vowel order,
 * multi-digit numbers, and Urdu punctuation.
 */
function translateUrduSegmentGrade1(segment: string): string {
  const s = normalizeUrduScriptForMatching(segment);
  let out = '';
  let inNum = false;
  let i = 0;

  while (i < s.length) {
    // Shared Pakistan Urdu Braille religious honorific phrases (before و-conjunction so 'و آلہ' / 'و سلم' match intact)
    const relHit = matchUrduReligiousPhraseAt(s, i);
    if (relHit) {
      inNum = false;
      out += relHit.braille;
      i += relHit.length;
      continue;
    }

    // Word اللہ and all its variants -> Dots 1, 6, 1-2-3, 1-2-5 ('a,lh') in Grade 1 & Grade 2
    const allahLen = matchUrduAllahAt(s, i);
    if (allahLen > 0) {
      inNum = false;
      out += 'a,lh';
      i += allahLen;
      continue;
    }

    // Rule: standalone ' و ' with spaces before and after becomes dots 3-6 ('-') between surrounding words
    const wawJoinLen = matchUrduConjunctionWaw(s, i);
    if (wawJoinLen > 0) {
      inNum = false;
      out += '-';
      i += wawJoinLen;
      continue;
    }

    const ch = s[i];
    const next = s[i + 1];
    const next2 = s[i + 2];

    // Urdu/Arabic/ASCII Digits grouped under single '#'
    if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(ch)) {
      if (!inNum) {
        out += '#';
        inNum = true;
      }
      if (/[0-9]/.test(ch)) {
        out += DIGIT_UPPER_ASCII[ch] || ch;
      } else {
        const mapped = URDU_PAKISTAN_ALPHABET[ch];
        out += mapped ? mapped.replace('#', '') : ch;
      }
      i++;
      continue;
    }

    inNum = false;

    // Inline attached Islamic honorific signs (e.g., محمدﷺ, نبیؐ, علیؓ, اقبالؒ, موسیٰؑ, اللہﷻ)
    if (URDU_INLINE_HONORIFIC_SIGNS.has(ch)) {
      const prev = i > 0 ? s[i - 1] : '';
      const needsLeadingSpace =
        Boolean(prev) && !/\s/.test(prev) && !isUrduPunctChar(prev) && !URDU_INLINE_HONORIFIC_SIGNS.has(prev);
      if (needsLeadingSpace && !out.endsWith(' ')) {
        out += ' ';
      }
      out += URDU_PAKISTAN_ALPHABET[ch];
      i++;
      continue;
    }

    // Word-final اٖ (Alif + Subscript Alef \u0627\u0656) -> Dot 6 (',') in Urdu Pakistan Grade 1 & Grade 2
    if (
      ch === '\u0627' &&
      next === '\u0656' &&
      (i + 2 >= s.length || /\s/.test(s[i + 2]) || isUrduPunctChar(s[i + 2]) || URDU_INLINE_HONORIFIC_SIGNS.has(s[i + 2]))
    ) {
      out += ',';
      i += 2;
      continue;
    }

    // Alif + Madd above (\u0627\u0653) -> '>'
    if (ch === '\u0627' && next === '\u0653') {
      out += '>';
      i += 2;
      continue;
    }

    // Waw + Hamza above (+ optional Pesh) -> "'w" or "'uw"
    if (ch === '\u0648' && next === '\u0654' && next2 === '\u064F') {
      out += '\'uw';
      i += 3;
      continue;
    }
    if (ch === '\u0648' && next === '\u064F' && next2 === '\u0654') {
      out += '\'uw';
      i += 3;
      continue;
    }
    if (ch === '\u0648' && next === '\u0654') {
      out += '\'w';
      i += 2;
      continue;
    }

    // Aspirated digraph with vowel between base consonant and Doachashmee Heh (ھ)
    if (next && (next === '\u064E' || next === '\u064F' || next === '\u0650') && next2 === '\u06BE') {
      const baseAscii = URDU_PAKISTAN_ALPHABET[ch];
      const vowelAscii = URDU_PAKISTAN_ALPHABET[next];
      if (baseAscii && vowelAscii) {
        out += baseAscii + '8' + vowelAscii;
        i += 3;
        continue;
      }
    }

    // Shadda (\u0651) placed BEFORE consonant in Braille (ur-pk-g1.utb)
    if (next === '\u0651' && URDU_PAKISTAN_ALPHABET[ch]) {
      out += ',' + URDU_PAKISTAN_ALPHABET[ch];
      i += 2;
      continue;
    }
    if (
      (next === '\u064E' || next === '\u064F' || next === '\u0650') &&
      next2 === '\u0651' &&
      URDU_PAKISTAN_ALPHABET[ch]
    ) {
      out += ',' + URDU_PAKISTAN_ALPHABET[ch] + (URDU_PAKISTAN_ALPHABET[next] || '');
      i += 3;
      continue;
    }
    if (next === '\u06BE' && next2 === '\u0651' && URDU_PAKISTAN_ALPHABET[ch]) {
      out += ',' + URDU_PAKISTAN_ALPHABET[ch] + '8';
      i += 3;
      continue;
    }

    if (ch === '\n' || ch === '\r' || ch === ' ') {
      out += ch;
    } else if (URDU_PAKISTAN_ALPHABET[ch] !== undefined) {
      out += URDU_PAKISTAN_ALPHABET[ch];
    } else if (URDU_PUNCTUATION_MAP[ch] !== undefined) {
      out += URDU_PUNCTUATION_MAP[ch];
    } else if (ch >= 'A' && ch <= 'Z') {
      out += ',' + ch.toLowerCase();
    } else if (ch >= 'a' && ch <= 'z') {
      out += ch;
    } else {
      out += ' ';
    }
    i++;
  }
  return out;
}

/**
 * Translates a single Urdu word/token using official Pakistan Grade 2 (ur-pk-g2.ctb) rules.
 * Properly isolates ALL leading, trailing, and internal Urdu/ASCII punctuation so whole-word
 * contractions and abbreviations always contract as Grade 2 even when touching punctuation.
 */
function translateUrduPakistanWordGrade2(word: string): string {
  if (!word) return '';
  const cleaned = normalizeUrduScriptForMatching(word);
  if (!cleaned) return '';

  // Strip ALL leading & trailing punctuation (both Urdu: ۔ ، ؛ ؟ « » ٪ ... and ASCII: . , ; : ! ? ( ) " ' ...)
  let start = 0;
  let end = cleaned.length;
  while (start < end && isUrduPunctChar(cleaned[start])) start++;
  while (end > start && isUrduPunctChar(cleaned[end - 1])) end--;

  const leadPunct = cleaned.slice(0, start);
  const core = cleaned.slice(start, end);
  const trailPunct = cleaned.slice(end);

  const leadAscii = leadPunct ? translateUrduPunctRun(leadPunct, false) : '';
  const trailAscii = trailPunct ? translateUrduPunctRun(trailPunct, true) : '';

  if (!core) return leadAscii + trailAscii;

  // 1. Pure number (including decimal/comma-grouped numbers like 3.14, 1,000, ۳٫۱۴, ۱٬۰۰۰)
  if (/^[0-9\u0660-\u0669\u06F0-\u06F9]+([.,\u066B\u066C][0-9\u0660-\u0669\u06F0-\u06F9]+)*$/.test(core)) {
    return leadAscii + translateUrduSegmentGrade1(core) + trailAscii;
  }

  // 1b. If core still contains internal punctuation (e.g., ہے،لیکن or اور/یا or بہت—زیادہ),
  // split into word and punctuation runs so every word sub-part contracts as Grade 2!
  let hasInternalPunct = false;
  for (let k = 0; k < core.length; k++) {
    if (isUrduPunctChar(core[k])) {
      hasInternalPunct = true;
      break;
    }
  }
  if (hasInternalPunct) {
    let combined = '';
    let pos = 0;
    while (pos < core.length) {
      if (isUrduPunctChar(core[pos])) {
        let pEnd = pos;
        while (pEnd < core.length && isUrduPunctChar(core[pEnd])) pEnd++;
        combined += translateUrduPunctRun(core.slice(pos, pEnd), pos > 0);
        pos = pEnd;
      } else {
        let wEnd = pos;
        while (wEnd < core.length && !isUrduPunctChar(core[wEnd])) wEnd++;
        combined += translateUrduPakistanWordGrade2(core.slice(pos, wEnd));
        pos = wEnd;
      }
    }
    return leadAscii + combined + trailAscii;
  }

  // 1c. Separate inline trailing Islamic honorific sign(s) attached directly to a word (e.g., محمدﷺ, علیؓ, اقبالؒ, اللہﷻ)
  if (core.length > 1 && URDU_INLINE_HONORIFIC_SIGNS.has(core[core.length - 1])) {
    let splitIdx = core.length;
    while (splitIdx > 0 && URDU_INLINE_HONORIFIC_SIGNS.has(core[splitIdx - 1])) {
      splitIdx--;
    }
    if (splitIdx > 0) {
      const stem = core.slice(0, splitIdx);
      const honorifics = core.slice(splitIdx);
      const stemBraille = translateUrduPakistanWordGrade2(stem);
      const honorificBraille = Array.from(honorifics)
        .map(h => URDU_PK_G2_WORDS[h] || URDU_PAKISTAN_ALPHABET[h] || '')
        .filter(Boolean)
        .join(' ');
      return leadAscii + stemBraille + (honorificBraille ? ' ' + honorificBraille : '') + trailAscii;
    }
  }

  // 2. Exact whole-word Grade 2 sign or shortform (now guaranteed to match with any surrounding punctuation!)
  if (URDU_PK_G2_WORDS[core]) {
    return leadAscii + URDU_PK_G2_WORDS[core] + trailAscii;
  }

  // 3. Left-to-right rule scanner emitting directly into Braille ASCII
  let out = '';
  let idx = 0;

  while (idx < core.length) {
    // 3a0. Word اللہ and all its variants -> Dots 1, 6, 1-2-3, 1-2-5 ('a,lh') in Grade 1 & Grade 2
    const allahLen = matchUrduAllahAt(core, idx);
    if (allahLen > 0) {
      out += 'a,lh';
      idx += allahLen;
      continue;
    }

    const remaining = core.slice(idx);
    let matched = false;

    // 3a. Prefix-only rules at start of core
    if (idx === 0) {
      for (const [pat, braille] of URDU_PK_G2_PREFIXES) {
        if (remaining.startsWith(pat)) {
          out += braille;
          idx += pat.length;
          matched = true;
          break;
        }
      }
      if (matched) continue;
    }

    // 3b. Suffix-only rules matching strictly up to end of core
    for (const [pat, braille] of URDU_PK_G2_SUFFIXES) {
      if (remaining === pat) {
        out += braille;
        idx += pat.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 3c. Final Yeh Barree ('ے' at middle/end of word) -> '/' (dots 3-4)
    if (remaining[0] === '\u06D2') {
      out += '/';
      idx += 1;
      continue;
    }

    // 3d. Grade 2 Shadda + Aspirated / Contraction special rules (official Liblouis ur-pk-g2.ctb lines 126-151)
    if (remaining.startsWith('\u0646\u0651\u0627') && remaining !== '\u0646\u0651\u0627\u0656') {
      out += ',5';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u06CC\u0651\u0627') && remaining !== '\u06CC\u0651\u0627\u0656') {
      out += ',y';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u0686\u06BE\u0651\u064F') || remaining.startsWith('\u0686\u0651\u06BE\u064F')) {
      out += ',*u';
      idx += 4;
      continue;
    }
    if (remaining.startsWith('\u0686\u06BE\u0651') || remaining.startsWith('\u0686\u0651\u06BE')) {
      out += ',*';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u062A\u06BE\u0651') || remaining.startsWith('\u062A\u0651\u06BE')) {
      out += ',\\';
      idx += 3;
      continue;
    }
    if (
      remaining.startsWith('\u06A9\u06BE\u0650\u0651') ||
      remaining.startsWith('\u06A9\u06BE\u0651\u0650') ||
      remaining.startsWith('\u06A9\u0651\u06BE\u0650')
    ) {
      out += ',.e';
      idx += 4;
      continue;
    }
    if (
      remaining.startsWith('\u06A9\u06BE\u064F\u0651') ||
      remaining.startsWith('\u06A9\u06BE\u0651\u064F') ||
      remaining.startsWith('\u06A9\u0651\u06BE\u064F')
    ) {
      out += ',.u';
      idx += 4;
      continue;
    }
    if (remaining.startsWith('\u06A9\u06BE\u0651') || remaining.startsWith('\u06A9\u0651\u06BE') || remaining.startsWith('\u0643\u06BE\u0651') || remaining.startsWith('\u0643\u0651\u06BE')) {
      out += ',.';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u0628\u06BE\u0651') || remaining.startsWith('\u0628\u0651\u06BE')) {
      out += ',2';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u067E\u06BE\u0651') || remaining.startsWith('\u067E\u0651\u06BE')) {
      out += ',6';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u062C\u06BE\u0651') || remaining.startsWith('\u062C\u0651\u06BE')) {
      out += ',0';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u0679\u06BE\u0651') || remaining.startsWith('\u0679\u0651\u06BE')) {
      out += ',[8';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u062F\u06BE\u0651') || remaining.startsWith('\u062F\u0651\u06BE')) {
      out += ',d8';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u0688\u06BE\u0651') || remaining.startsWith('\u0688\u0651\u06BE')) {
      out += ',+8';
      idx += 3;
      continue;
    }
    if (remaining.startsWith('\u06AF\u06BE\u0651') || remaining.startsWith('\u06AF\u0651\u06BE')) {
      out += ',g8';
      idx += 3;
      continue;
    }
    if (
      (remaining.startsWith('\u0644\u0627\u0651') || remaining.startsWith('\u0644\u0651\u0627')) &&
      remaining !== '\u0644\u0651\u0627\u0656'
    ) {
      out += ',v';
      idx += 3;
      continue;
    }

    // 3e. Grade 2 Part-word rules (always / midword / partword)
    // Protect word-final 'نے' ('#'), word-final 'اٖ' (','), AND fused/compound 'نےوال'/'نیوال' (';l') so a preceding part-word
    // like 'ان' ('9') or 'لا' ('v') cannot steal the trailing letter (e.g., جانے -> ja#, مثلاٖ -> m?l,)
    for (const [pat, braille] of URDU_PK_G2_PART_WORDS) {
      if (remaining.endsWith('\u0646\u06D2') && pat.length === remaining.length - 1) {
        continue;
      }
      if (remaining.endsWith('\u0627\u0656') && pat.length === remaining.length - 1) {
        continue;
      }
      if (
        pat.length >= 2 &&
        pat.endsWith('\u0646') &&
        (remaining.slice(pat.length - 1).startsWith('\u0646\u06D2\u0648\u0627\u0644') ||
          remaining.slice(pat.length - 1).startsWith('\u0646\u06CC\u0648\u0627\u0644'))
      ) {
        continue;
      }
      if (remaining.startsWith(pat)) {
        out += braille;
        idx += pat.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 3f. Fall back cleanly to Grade 1 handling for next character/cluster (including 3-char Shadda+aspirated or vowel+aspirated clusters)
    if (
      remaining.length >= 3 &&
      ((remaining[1] === '\u06BE' && remaining[2] === '\u0651') ||
        ((remaining[1] === '\u064E' || remaining[1] === '\u064F' || remaining[1] === '\u0650') &&
          (remaining[2] === '\u06BE' || remaining[2] === '\u0651'))) &&
      URDU_PAKISTAN_ALPHABET[remaining[0]]
    ) {
      const cluster3 = remaining.slice(0, 3);
      out += translateUrduSegmentGrade1(cluster3);
      idx += 3;
    } else if (
      (remaining[0] === '\u0627' && remaining[1] === '\u0653') ||
      (remaining[0] === '\u0648' && remaining[1] === '\u0654') ||
      (remaining[1] === '\u0651' && URDU_PAKISTAN_ALPHABET[remaining[0]])
    ) {
      const cluster = remaining.slice(0, 2);
      out += translateUrduSegmentGrade1(cluster);
      idx += 2;
    } else if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(remaining[0])) {
      const numMatch = remaining.match(/^[0-9\u0660-\u0669\u06F0-\u06F9]+/);
      const numStr = numMatch ? numMatch[0] : remaining[0];
      out += translateUrduSegmentGrade1(numStr);
      idx += numStr.length;
    } else if (URDU_INLINE_HONORIFIC_SIGNS.has(remaining[0])) {
      const hBraille = URDU_PK_G2_WORDS[remaining[0]] || URDU_PAKISTAN_ALPHABET[remaining[0]] || '';
      if (out && !out.endsWith(' ')) out += ' ';
      out += hBraille;
      idx += 1;
    } else {
      out += translateUrduSegmentGrade1(remaining[0]);
      idx += 1;
    }
  }

  return leadAscii + out + trailAscii;
}

/**
 * Translates a full Urdu Pakistan Grade 2 line with multi-word phrase contractions,
 * Islamic honorific phrases, standalone و conjunction (dots 3-6), and full punctuation support.
 */
function translateUrduPakistanLineGrade2(line: string): string {
  const cleaned = normalizeUrduScriptForMatching(line);
  let i = 0;
  let out = '';

  while (i < cleaned.length) {
    // Shared Pakistan Urdu Braille religious honorific phrases (checked before و-conjunction so 'و آلہ' / 'و سلم' match intact)
    const relHit = matchUrduReligiousPhraseAt(cleaned, i);
    if (relHit) {
      out += relHit.braille;
      i += relHit.length;
      continue;
    }

    // Word-join ' و ' with spaces before and after -> '-' (dots 3-6 between surrounding words)
    const wawJoinLen = matchUrduConjunctionWaw(cleaned, i);
    if (wawJoinLen > 0) {
      out += '-';
      i += wawJoinLen;
      continue;
    }

    // Consume whitespace run
    if (/\s/.test(cleaned[i])) {
      out += cleaned[i];
      i++;
      continue;
    }

    // Emit leading/standalone punctuation immediately so phrases inside quotes/brackets match
    if (isUrduPunctChar(cleaned[i])) {
      const isTrailing = i > 0 && !/\s/.test(cleaned[i - 1]) && !isUrduPunctChar(cleaned[i - 1]);
      out += translateUrduPunctRun(cleaned[i], isTrailing);
      i++;
      continue;
    }

    // Check multi-word phrases at word or punctuation boundaries
    const atBoundaryStart = i === 0 || /\s/.test(cleaned[i - 1]) || isUrduPunctChar(cleaned[i - 1]);
    if (atBoundaryStart) {
      let phraseMatched = false;
      const sliceFromI = cleaned.slice(i);
      for (const [phrase, braille] of URDU_PK_G2_PHRASES) {
        if (sliceFromI.startsWith(phrase)) {
          const afterCh = sliceFromI[phrase.length];
          if (!afterCh || /\s/.test(afterCh) || isUrduPunctChar(afterCh)) {
            out += braille;
            i += phrase.length;
            phraseMatched = true;
            break;
          }
        }
      }
      if (phraseMatched) continue;
    }

    // Consume next non-space token
    let end = i;
    while (end < cleaned.length && !/\s/.test(cleaned[end])) {
      end++;
    }
    const token = cleaned.slice(i, end);

    // Cross-word Urdu Pakistan Grade 2 rule for prefix 'بے' (Dots 3-6 = '-'):
    // Do NOT put a space between Dots 3-6 for prefix 'بے' and the following Urdu word
    // (e.g. بے شک -> -%k, بے شمار -> -%mar, بے حد -> -:d, بے یقین -> -"i, بے وقوف -> -wqwf).
    if (/^(?:[^\u0621-\u06FF]*)(?:\u0628\u064E?\u06D2)$/.test(token)) {
      let wsEnd = end;
      while (wsEnd < cleaned.length && (cleaned[wsEnd] === ' ' || cleaned[wsEnd] === '\t')) {
        wsEnd++;
      }
      if (wsEnd > end && wsEnd < cleaned.length) {
        let nextEnd = wsEnd;
        while (nextEnd < cleaned.length && !/\s/.test(cleaned[nextEnd])) {
          nextEnd++;
        }
        const nextToken = cleaned.slice(wsEnd, nextEnd);
        if (URDU_WORD_LETTER_RE.test(nextToken[0]) && nextToken !== '\u0648') {
          const normalizedBe = token.replace(/\u0628\u064E\u06D2$/, '\u0628\u06D2');
          out += translateUrduPakistanWordGrade2(normalizedBe + nextToken);
          i = nextEnd;
          continue;
        }
      }
    }

    // Cross-word Urdu Pakistan Grade 2 rule:
    // If a word ends with 'نے' and the next word starts with 'وال' (e.g. کرنے والا, جانے والے, آنے والی, رہنے والوں),
    // contract 'نے وال' across the word boundary as Dots 5-6, 1-2-3 (';l') without an intervening space.
    if (token.endsWith('\u0646\u06D2')) {
      let wsEnd = end;
      while (wsEnd < cleaned.length && (cleaned[wsEnd] === ' ' || cleaned[wsEnd] === '\t')) {
        wsEnd++;
      }
      if (wsEnd > end && wsEnd < cleaned.length) {
        let nextEnd = wsEnd;
        while (nextEnd < cleaned.length && !/\s/.test(cleaned[nextEnd])) {
          nextEnd++;
        }
        const nextToken = cleaned.slice(wsEnd, nextEnd);
        if (/^\u0648\u064E?\u0627\u0644/.test(nextToken)) {
          const normalizedNext = nextToken.replace(/^\u0648\u064E\u0627\u0644/, '\u0648\u0627\u0644');
          out += translateUrduPakistanWordGrade2(token + normalizedNext);
          i = nextEnd;
          continue;
        }
      }
    }

    out += translateUrduPakistanWordGrade2(token);
    i = end;
  }

  return out;
}

function translateEnglishGrade2Core(core: string, dialect: 'ueb' | 'us' | 'uk'): string {
  if (!core) return '';

  // Numbers
  if (/^\d+$/.test(core)) {
    let numAscii = '#';
    for (const d of core) numAscii += DIGIT_UPPER_ASCII[d] || d;
    return numAscii;
  }

  // Handle hyphenated English compounds (e.g. mother-in-law, well-known, twenty-one)
  if (core.includes('-')) {
    return core
      .split('-')
      .map(part => (part ? translateEnglishGrade2Core(part, dialect) : ''))
      .join('-');
  }

  // Handle apostrophe contractions & possessives (e.g. don't, can't, it's, children's, people's)
  if (core.includes('\'')) {
    const aposIdx = core.indexOf('\'');
    const left = core.slice(0, aposIdx);
    const right = core.slice(aposIdx + 1);
    const leftLower = left.toLowerCase();
    const rightLower = right.toLowerCase();
    // Standard UEB standing-alone words before 's / 'll / 'd / 've / 're / 'm
    if (left && right && /^(s|ll|d|ve|re|m)$/i.test(rightLower)) {
      const leftOut = translateEnglishGrade2Core(left, dialect);
      const rightOut = rightLower === 're' ? 're' : rightLower === 've' ? 've' : rightLower;
      return leftOut + '\'' + rightOut;
    }
    // Common n't contractions (can't, don't, won't, shouldn't, wouldn't, couldn't, didn't, isn't, aren't, wasn't, weren't, hasn't, haven't, hadn't)
    if (left && rightLower === 't' && leftLower.endsWith('n')) {
      const isAllUpper = core.length > 1 && core === core.toUpperCase() && /[A-Z]/.test(core);
      const isFirstUpper = !isAllUpper && core[0] === core[0].toUpperCase() && /[A-Z]/.test(core[0]);
      const capPrefix = isAllUpper ? ',,' : isFirstUpper ? ',' : '';
      const ntSpecial: Record<string, string> = {
        'can': 'c', 'couldn': 'cdn', 'shouldn': '%dn', 'wouldn': 'wdn',
        'hadn': '_hn', 'doesn': 'does' + 'n'
      };
      if (leftLower === 'can') return capPrefix + 'c\'t';
      if (ntSpecial[leftLower]) return capPrefix + ntSpecial[leftLower] + '\'t';
    }
  }

  const isAllUpper = core.length > 1 && core === core.toUpperCase() && /[A-Z]/.test(core);
  const isFirstUpper = !isAllUpper && core[0] === core[0].toUpperCase() && /[A-Z]/.test(core[0]);
  const lowerCore = core.toLowerCase();

  // EBAE / SEB specific whole-word abbreviations
  if (dialect === 'us' || dialect === 'uk') {
    const ebaeExtras: Record<string, string> = {
      'to': '6', 'into': '96', 'by': '0', 'ble': '#', 'dd': '4',
      'ally': ',y', 'ation': ',n', 'ness': ';s', 'ment': ';t', 'tion': ';n'
    };
    if (ebaeExtras[lowerCore]) {
      let c = ebaeExtras[lowerCore];
      if (isAllUpper) c = ',,' + c;
      else if (isFirstUpper) c = ',' + c;
      return c;
    }
  }

  if (UEB_WHOLE_WORD_CONTRACTIONS[lowerCore]) {
    let contracted = UEB_WHOLE_WORD_CONTRACTIONS[lowerCore];
    if (isAllUpper) contracted = ',,' + contracted;
    else if (isFirstUpper) contracted = ',' + contracted;
    return contracted;
  }

  // Left-to-right authentic UEB Grade 2 contraction scanner
  let body = '';
  let idx = 0;
  let inNum = false;
  while (idx < lowerCore.length) {
    const rem = lowerCore.slice(idx);
    let sub: string | null = null;
    let len = 1;

    // 1. Beginning-of-word prefixes (be, con, dis; plus 'com' in EBAE/SEB) when followed by more letters
    if (idx === 0) {
      const prefixes: [string, string][] =
        dialect === 'ueb'
          ? UEB_PREFIX_CONTRACTIONS
          : [...UEB_PREFIX_CONTRACTIONS, ['com', '-']];
      for (const [pref, contracted] of prefixes) {
        if (rem.startsWith(pref) && lowerCore.length > pref.length) {
          sub = contracted;
          len = pref.length;
          break;
        }
      }
    }

    // 2. Initial-letter contractions inside compound/longer words (e.g. something, working, motherhood, worldwide, without, therefore)
    if (sub === null) {
      for (const [part, contracted] of UEB_INITIAL_LETTER_PART_WORDS) {
        if (rem.startsWith(part)) {
          sub = contracted;
          len = part.length;
          break;
        }
      }
    }

    // 3. Final-letter groupsigns (idx > 0: ound, ance, sion, less, ount, ence, tion, ness, ment, ong, ful, ity; plus ation/ally in EBAE/SEB)
    if (sub === null && idx > 0) {
      const finals: [string, string][] =
        dialect === 'ueb'
          ? UEB_FINAL_LETTER_GROUPSIGNS
          : [['ation', ',n'], ['ally', ',y'], ...UEB_FINAL_LETTER_GROUPSIGNS];
      for (const [fin, contracted] of finals) {
        if (rem.startsWith(fin)) {
          sub = contracted;
          len = fin.length;
          break;
        }
      }
    }

    // 4. Strong & general groupsigns (with, and, for, the, ing [idx > 0], of, ch, sh, th, wh, ed, er, ou, ow, st, ar, gh, en, in; plus ble in EBAE/SEB)
    if (sub === null) {
      const parts: [string, string][] =
        dialect === 'ueb'
          ? UEB_PART_WORD_CONTRACTIONS
          : [['ble', '#'], ...UEB_PART_WORD_CONTRACTIONS];
      for (const [part, contracted] of parts) {
        if ((part === 'ing' || part === 'ble') && idx === 0) continue;
        if (rem.startsWith(part)) {
          sub = contracted;
          len = part.length;
          break;
        }
      }
    }

    // 5. Middle-only lower groupsigns (strictly inside word: ea, bb, cc, ff, gg; plus dd in EBAE/SEB)
    if (sub === null && idx > 0) {
      const middles: [string, string][] =
        dialect === 'ueb'
          ? UEB_MIDDLE_LOWER_GROUPSIGNS
          : [...UEB_MIDDLE_LOWER_GROUPSIGNS, ['dd', '4']];
      for (const [mid, contracted] of middles) {
        if (rem.startsWith(mid) && idx + mid.length < lowerCore.length) {
          sub = contracted;
          len = mid.length;
          break;
        }
      }
    }

    if (sub !== null) {
      inNum = false;
      body += sub;
      idx += len;
    } else {
      const ch = rem[0];
      if (/\d/.test(ch)) {
        if (!inNum) {
          body += '#';
          inNum = true;
        }
        body += DIGIT_UPPER_ASCII[ch] || ch;
      } else {
        inNum = false;
        body += LETTER_TO_ASCII[ch] || (ch === '\'' ? '\'' : ch);
      }
      idx += 1;
    }
  }

  if (isAllUpper) body = ',,' + body;
  else if (isFirstUpper) body = ',' + body;
  return body;
}

function translateEnglishGrade2Word(word: string, dialect: 'ueb' | 'us' | 'uk'): string {
  if (!word) return '';
  const punctTable = dialect === 'ueb' ? UEB_PUNCTUATION : CLASSIC_PUNCTUATION;
  const match = word.match(/^([^a-zA-Z0-9]*)(.*?)([^a-zA-Z0-9]*)$/);
  if (!match) return word;

  const [, leadPunct, core, trailPunct] = match;
  let leadAscii = '';
  for (const ch of leadPunct) leadAscii += punctTable[ch] || ' ';
  let trailAscii = '';
  for (const ch of trailPunct) {
    if (ch === '"') trailAscii += '0';
    else trailAscii += punctTable[ch] || ' ';
  }

  if (!core) return leadAscii + trailAscii;
  return leadAscii + translateEnglishGrade2Core(core, dialect) + trailAscii;
}

/**
 * Translates English text using Unified English Braille (UEB) Grade 2 (contracted).
 */
function translateEnglishUebGrade2(text: string): string {
  const normalized = text.replace(/\u2019|\u2018/g, '\'');
  return normalized.split('\n').map(line =>
    line.split(/(\s+)/).map(tok => (/^\s+$/.test(tok) ? tok : translateEnglishGrade2Word(tok, 'ueb'))).join('')
  ).join('\n');
}

/**
 * Translates English text using Unified English Braille (UEB) Grade 1 (uncontracted).
 */
function translateEnglishUebGrade1(text: string): string {
  const normalized = text.replace(/\u2019|\u2018/g, '\'');
  let out = '';
  let inNum = false;
  let openDoubleQuote = false;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else {
      const wasNum = inNum;
      inNum = false;
      if (ch >= 'a' && ch <= 'j' && wasNum) out += ';' + ch;
      else if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (ch === '"') {
        out += openDoubleQuote ? '0' : '8';
        openDoubleQuote = !openDoubleQuote;
      } else if (UEB_PUNCTUATION[ch]) out += UEB_PUNCTUATION[ch];
      else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
      else out += ' ';
    }
  }
  return out;
}

/**
 * Translates Arabic text strictly as Simple / Uncontracted Arabic Braille Grade 1 (ar-ar-g1).
 * No contractions are applied. Handles Shadda (dot 6 placed before consonant), harakat,
 * grouped numerals, and Urdu-keyboard Arabic character variants (ک/ی/ہ/ۃ/ٱ/ٰ).
 */
const ARABIC_G1_EXTENDED_MAP: Record<string, string> = {
  ...ARABIC_BRAILLE,
  // Safe Urdu-keyboard & Quranic variants for users typing Arabic inside ==...== on an Urdu keyboard
  '\u06A9': 'k',  // Keheh (ک) -> Kaf
  '\u06CC': 'i',  // Farsi Yeh (ی) -> Arabic Yeh
  '\u06C1': 'h',  // Heh Goal (ہ) -> Arabic Heh
  '\u06BE': 'h',  // Doachashmee Heh (ھ) -> Arabic Heh
  '\u06C3': '*',  // Teh Marbuta Goal (ۃ) -> Teh Marbuta
  '\u06D2': 'o',  // Yeh Barree (ے) -> Alef Maksura
  '\u0671': 'a',  // Alef Wasla (ٱ) -> Alef
  '\u0670': '@',  // Superscript Alef / Khari Zabar (ٰ) -> Dot 4
  '\u0656': '^',  // Subscript Alef / Khari Zair (ٖ) -> Dots 4-5 (Arabic section & ar-g1)
  '\u0657': '+',  // Inverted Damma / Ulta Paish (ٗ) -> Dots 3-4-6 (Arabic section & ar-g1)
  '\uFEFB': 'v',  // Arabic Ligature Lam with Alef isolated (ﻻ) -> Dots 1-2-3-6
  '\uFEFC': 'v',  // Arabic Ligature Lam with Alef final (ﻼ) -> Dots 1-2-3-6
  '\u0653': '>',  // Standalone Maddah above
  '\u0654': '\'', // Hamza above
  '\u0655': '.'   // Hamza below
};

const ARABIC_VOWEL_MARKS = new Set([
  '\u064E', '\u064F', '\u0650', '\u064B', '\u064C', '\u064D', '\u0652', '\u0656', '\u0657', '\u0670'
]);

function normalizeArabicDigit(ch: string): string | null {
  const code = ch.charCodeAt(0);
  if (code >= 0x30 && code <= 0x39) return ch;
  if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
  if (code >= 0x06F0 && code <= 0x06F9) return String(code - 0x06F0);
  return null;
}

function translateArabicGrade1(text: string, pakistanUrduArabic = false): string {
  if (!text) return '';
  // Strip invisible bidi marks and Tatweel (kashida) so pasted Quranic/Arabic text stays clean
  const norm = text
    .normalize('NFC')
    .replace(/[\u0640\u200C\u200D\u200E\u200F\uFEFF]/g, '');

  let out = '';
  let inNum = false;
  let i = 0;

  while (i < norm.length) {
    const ch = norm[i];
    const next = norm[i + 1];
    const next2 = norm[i + 2];

    // Contiguous Western / Arabic-Indic / Eastern-Arabic digits -> single '#' indicator + upper digits
    const digit = normalizeArabicDigit(ch);
    if (digit !== null) {
      if (!inNum) {
        out += '#';
        inNum = true;
      }
      out += DIGIT_UPPER_ASCII[digit] || digit;
      i += 1;
      continue;
    }

    inNum = false;

    // Alef + Maddah above (\u0627\u0653) -> '>'
    if (ch === '\u0627' && next === '\u0653') {
      out += '>';
      i += 2;
      continue;
    }

    // Alif + Zabar Tanween (اً = \u0627\u064B) and Zabar Tanween + Alif (ًا = \u064B\u0627)
    // Both output Dots 1, 2-3 ('a2' -> ⠁⠆) in Arabic condition (ur-pk-g1 / ur-pk-g2 ==...== & ar-g1)
    if ((ch === '\u0627' && next === '\u064B') || (ch === '\u064B' && next === '\u0627')) {
      out += 'a2';
      i += 2;
      continue;
    }

    // Combined Zabar + Khari Zabar (\u064E\u0670 or \u0670\u064E) -> Dot 4 ('@') only (never Dot 2 + Dot 4)
    if ((ch === '\u064E' && next === '\u0670') || (ch === '\u0670' && next === '\u064E')) {
      out += '@';
      i += 2;
      continue;
    }

    // Lam Alif (لا / لّا / لاّ) -> Dots 1-2-3-6 ('v' -> ⠧) in Arabic section & Arabic standard table
    // Preserve لاً (\u0644\u0627\u064B) so Alif Zabar Tanween ('a2') stays intact (e.g., مثلاً -> m?la2)
    if (ch === '\u0644' && next === '\u0651' && next2 === '\u0627' && norm[i + 3] !== '\u064B') {
      out += ',v';
      i += 3;
      continue;
    }
    if (ch === '\u0644' && next === '\u0627' && next2 === '\u0651' && norm[i + 3] !== '\u064B') {
      out += ',v';
      i += 3;
      continue;
    }
    if (ch === '\u0644' && next === '\u0627' && next2 !== '\u064B') {
      out += 'v';
      i += 2;
      continue;
    }

    // Shadda (\u0651) placed BEFORE consonant in Unified Arabic Braille Grade 1
    // Supports [consonant + Shadda + vowel], [consonant + vowel + Shadda], and [consonant + Shadda/Fathatan + Alif]
    // In Pakistan Urdu Grade 1/2 Arabic condition (==...==), إ (Alif Hamza Below) maps to Dots 3-4 ('/')
    const baseMapped =
      pakistanUrduArabic && ch === '\u0625'
        ? '/'
        : ARABIC_G1_EXTENDED_MAP[ch];
    if (baseMapped && !ARABIC_VOWEL_MARKS.has(ch) && ch !== '\u0651') {
      if (next === '\u0651') {
        if (next2 === '\u064B' && norm[i + 3] === '\u0627') {
          out += ',' + baseMapped + 'a2';
          i += 4;
          continue;
        }
        if (
          (next2 === '\u064E' && norm[i + 3] === '\u0670') ||
          (next2 === '\u0670' && norm[i + 3] === '\u064E')
        ) {
          out += ',' + baseMapped + '@';
          i += 4;
          continue;
        }
        if (next2 && ARABIC_VOWEL_MARKS.has(next2) && ARABIC_G1_EXTENDED_MAP[next2]) {
          out += ',' + baseMapped + ARABIC_G1_EXTENDED_MAP[next2];
          i += 3;
          continue;
        }
        out += ',' + baseMapped;
        i += 2;
        continue;
      }
      if (next && ARABIC_VOWEL_MARKS.has(next) && next2 === '\u0651') {
        if (next === '\u064B' && norm[i + 3] === '\u0627') {
          out += ',' + baseMapped + 'a2';
          i += 4;
          continue;
        }
        out += ',' + baseMapped + (ARABIC_G1_EXTENDED_MAP[next] || '');
        i += 3;
        continue;
      }
      if (
        ((next === '\u064E' && next2 === '\u0670') || (next === '\u0670' && next2 === '\u064E')) &&
        norm[i + 3] === '\u0651'
      ) {
        out += ',' + baseMapped + '@';
        i += 4;
        continue;
      }
    }

    if (ch === '\n' || ch === '\r' || ch === ' ' || ch === '\t') {
      out += ch === '\t' ? ' ' : ch;
    } else if (baseMapped !== undefined) {
      out += baseMapped;
    } else if (CLASSIC_PUNCTUATION[ch] !== undefined) {
      out += CLASSIC_PUNCTUATION[ch];
    } else if (URDU_PUNCTUATION_MAP[ch] !== undefined) {
      out += URDU_PUNCTUATION_MAP[ch];
    } else if (ch >= 'A' && ch <= 'Z') {
      out += ',' + ch.toLowerCase();
    } else if (ch >= 'a' && ch <= 'z') {
      out += ch;
    } else {
      out += ' ';
    }
    i += 1;
  }

  return out;
}

/**
 * Matches contiguous English (Latin-script) runs inside a multilingual Urdu + English line
 * without swallowing surrounding Urdu script, Urdu punctuation, or whitespace before Urdu text.
 */
const MULTILINGUAL_ENGLISH_RUN_REGEX =
  /(?:[("'\[{“‘]*[A-Za-z][A-Za-z0-9'’\-]*)(?:[ \t.,!?;:'"“”‘’()\-–—/%&+$#*]*[A-Za-z0-9][A-Za-z0-9'’\-]*)*[.,!?;:'"”’)\]}]*/g;

function translateUrduAndEnglishLine(line: string, grade: 1 | 2): string {
  if (!line) return '';
  // Fast path when line has no Latin/English letters
  if (!/[A-Za-z]/.test(line)) {
    return grade === 2 ? translateUrduPakistanLineGrade2(line) : translateUrduSegmentGrade1(line);
  }

  let out = '';
  let lastIndex = 0;
  MULTILINGUAL_ENGLISH_RUN_REGEX.lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = MULTILINGUAL_ENGLISH_RUN_REGEX.exec(line)) !== null) {
    if (m.index > lastIndex) {
      const urduGap = line.slice(lastIndex, m.index);
      out += grade === 2 ? translateUrduPakistanLineGrade2(urduGap) : translateUrduSegmentGrade1(urduGap);
    }

    // Keep unmatched outer brackets/parentheses on the Urdu side so e.g. "(English)"
    // becomes Urdu bracket + English indicator + English + English end indicator + Urdu bracket.
    let rawRun = m[0];
    let outerLead = '';
    let outerTrail = '';
    while (rawRun.length > 0 && /^[\(\[\{]/.test(rawRun)) {
      const opener = rawRun[0];
      const closer = opener === '(' ? ')' : opener === '[' ? ']' : '}';
      const openCount = (rawRun.match(new RegExp('\\' + opener, 'g')) || []).length;
      const closeCount = (rawRun.match(new RegExp('\\' + closer, 'g')) || []).length;
      if (openCount === closeCount && rawRun.endsWith(closer)) {
        outerLead += opener;
        outerTrail = closer + outerTrail;
        rawRun = rawRun.slice(1, -1);
      } else if (openCount > closeCount) {
        outerLead += opener;
        rawRun = rawRun.slice(1);
      } else {
        break;
      }
    }
    while (rawRun.length > 0 && /[\)\]\}]$/.test(rawRun)) {
      const closer = rawRun[rawRun.length - 1];
      const opener = closer === ')' ? '(' : closer === ']' ? '[' : '{';
      const openCount = (rawRun.match(new RegExp('\\' + opener, 'g')) || []).length;
      const closeCount = (rawRun.match(new RegExp('\\' + closer, 'g')) || []).length;
      if (closeCount > openCount) {
        outerTrail = closer + outerTrail;
        rawRun = rawRun.slice(0, -1);
      } else {
        break;
      }
    }

    if (outerLead) {
      out += grade === 2 ? translateUrduPakistanLineGrade2(outerLead) : translateUrduSegmentGrade1(outerLead);
    }

    const engBraille = grade === 2 ? translateEnglishUebGrade2(rawRun) : translateEnglishUebGrade1(rawRun);
    // In Pakistan Urdu Grade 1 & Grade 2, English passages start with Dots 6, 2-3-5-6 (,7)
    // and end with Dots 2-3-5-6, 3 (7').
    out += ',7' + engBraille + '7\'';

    if (outerTrail) {
      out += grade === 2 ? translateUrduPakistanLineGrade2(outerTrail) : translateUrduSegmentGrade1(outerTrail);
    }

    lastIndex = m.index + m[0].length;
  }

  if (lastIndex < line.length) {
    const trailingUrdu = line.slice(lastIndex);
    out += grade === 2 ? translateUrduPakistanLineGrade2(trailingUrdu) : translateUrduSegmentGrade1(trailingUrdu);
  }

  return out;
}

/**
 * Multilingual Urdu Pakistan Book Translator:
 * - Grade 2 ('ur-pk-g2'): Urdu Pakistan Grade 2 + English UEB Grade 2 + Arabic Grade 1 (inside ==...== wrapped in Dots 56 236 ... 356 23 -> ⠰⠦...⠴⠆)
 * - Grade 1 ('ur-pk-g1'): Urdu Pakistan Grade 1 + English UEB Grade 1 + Arabic Grade 1 (inside ==...== wrapped in Dots 56 236 ... 356 23 -> ⠰⠦...⠴⠆)
 */
function translateUrduPakistanMultilingual(text: string, grade: 1 | 2): string {
  if (!text) return '';

  const arabicDelimiterRegex = /==([\s\S]*?)==/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = arabicDelimiterRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const mixedChunk = text.slice(lastIndex, match.index);
      out += mixedChunk
        .split('\n')
        .map(line => translateUrduAndEnglishLine(line, grade))
        .join('\n');
    }

    // Text inside ==...== is transcribed strictly as uncontracted Arabic Grade 1 enclosed in Dots 56 236 ... 356 23 (;8 ... 02 -> ⠰⠦ ... ⠴⠆)
    const rawArabic = match[1].replace(/^[ \t]+|[ \t]+$/g, '');
    if (rawArabic.length > 0) {
      out += ';8' + translateArabicGrade1(rawArabic, true) + '02';
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    const remainingChunk = text.slice(lastIndex);
    out += remainingChunk
      .split('\n')
      .map(line => translateUrduAndEnglishLine(line, grade))
      .join('\n');
  }

  return out;
}

function translateTokenizedEuropean(
  text: string,
  specialMap: Record<string, string>,
  punctTable: Record<string, string>,
  wordContractions?: Record<string, string>,
  groupSubs?: [string, string][]
): string {
  const lines = text.split('\n');
  return lines.map(line => {
    const tokens = line.split(/(\s+)/);
    return tokens.map(token => {
      if (/^\s+$/.test(token)) return token;
      const match = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
      if (!match) return token;
      const [, lead, core, trail] = match;
      let leadOut = '';
      for (const ch of lead) leadOut += specialMap[ch.toLowerCase()] || punctTable[ch] || ' ';
      let trailOut = '';
      for (const ch of trail) trailOut += specialMap[ch.toLowerCase()] || punctTable[ch] || ' ';
      if (!core) return leadOut + trailOut;

      if (/^\d+$/.test(core)) {
        let num = '#';
        for (const d of core) num += DIGIT_UPPER_ASCII[d] || d;
        return leadOut + num + trailOut;
      }

      const isAllUpper = core.length > 1 && core === core.toUpperCase() && /\p{L}/u.test(core);
      const isFirstUpper = !isAllUpper && core[0] === core[0].toUpperCase() && /\p{L}/u.test(core[0]);
      const lower = core.toLowerCase();

      if (wordContractions && wordContractions[lower]) {
        let c = wordContractions[lower];
        if (isAllUpper) c = ',,' + c;
        else if (isFirstUpper) c = ',' + c;
        return leadOut + c + trailOut;
      }

      let body = '';
      let idx = 0;
      let inNum = false;
      while (idx < lower.length) {
        const rem = lower.slice(idx);
        let grpMatched = false;
        if (groupSubs) {
          for (const [src, sub] of groupSubs) {
            if (rem.startsWith(src)) {
              inNum = false;
              body += sub;
              idx += src.length;
              grpMatched = true;
              break;
            }
          }
        }
        if (grpMatched) continue;

        const ch = rem[0];
        if (/\d/.test(ch)) {
          if (!inNum) { body += '#'; inNum = true; }
          body += DIGIT_UPPER_ASCII[ch] || ch;
        } else {
          inNum = false;
          body += specialMap[ch] || LETTER_TO_ASCII[ch] || punctTable[ch] || ch;
        }
        idx += 1;
      }

      if (isAllUpper) body = ',,' + body;
      else if (isFirstUpper) body = ',' + body;
      return leadOut + body + trailOut;
    }).join('');
  }).join('\n');
}

function translateCharMap(
  text: string,
  charMap: Record<string, string>,
  punctTable: Record<string, string>,
  prefixUpperCaps = false,
  shaddaBeforeConsonant = false
): string {
  const norm = text.normalize('NFC');
  let out = '';
  let inNum = false;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    const next = norm[i + 1];
    const pair = next ? ch + next : '';

    if (shaddaBeforeConsonant && next === '\u0651' && charMap[ch]) {
      inNum = false;
      out += ',' + charMap[ch];
      i++;
      continue;
    }

    if (pair && charMap[pair] !== undefined) {
      inNum = false;
      out += charMap[pair];
      i++;
      continue;
    }

    if (ch === '\n' || ch === '\r' || ch === ' ') {
      inNum = false;
      out += ch;
    } else if (charMap[ch] !== undefined) {
      inNum = false;
      out += charMap[ch];
    } else if (prefixUpperCaps && charMap[ch.toLowerCase()] !== undefined) {
      inNum = false;
      out += (ch !== ch.toLowerCase() ? ',' : '') + charMap[ch.toLowerCase()];
    } else if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else if (ch >= 'A' && ch <= 'Z') {
      inNum = false;
      out += ',' + ch.toLowerCase();
    } else if (ch >= 'a' && ch <= 'z') {
      inNum = false;
      out += ch;
    } else if (punctTable[ch]) {
      inNum = false;
      out += punctTable[ch];
    } else {
      inNum = false;
      out += ' ';
    }
  }
  return out;
}

function translateKoreanHangul(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      inNum = false;
      const offset = code - 0xAC00;
      const cho = Math.floor(offset / 588);
      const jung = Math.floor((offset % 588) / 28);
      const jong = offset % 28;
      out += (KO_INITIAL_MAP[cho] || '') + (KO_MEDIAL_MAP[jung] || '') + (KO_FINAL_MAP[jong] || '');
    } else if (ch === '\n' || ch === '\r' || ch === ' ') {
      inNum = false;
      out += ch;
    } else if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else if (LETTER_TO_ASCII[ch.toLowerCase()]) {
      inNum = false;
      out += (ch >= 'A' && ch <= 'Z' ? ',' : '') + ch.toLowerCase();
    } else if (CLASSIC_PUNCTUATION[ch]) {
      inNum = false;
      out += CLASSIC_PUNCTUATION[ch];
    } else {
      inNum = false;
      out += ' ';
    }
  }
  return out;
}

function translateJapaneseTenji(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    let ch = text[i];
    const code = ch.charCodeAt(0);
    if (code >= 0x30A1 && code <= 0x30F6) {
      ch = String.fromCharCode(code - 0x60);
    }
    if (JA_KANA_MAP[ch] !== undefined) {
      inNum = false;
      out += JA_KANA_MAP[ch];
    } else if (ch === '\n' || ch === '\r' || ch === ' ') {
      inNum = false;
      out += ch;
    } else if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else if (LETTER_TO_ASCII[ch.toLowerCase()]) {
      inNum = false;
      out += ch.toLowerCase();
    } else if (CLASSIC_PUNCTUATION[ch]) {
      inNum = false;
      out += CLASSIC_PUNCTUATION[ch];
    } else {
      inNum = false;
      out += ' ';
    }
  }
  return out;
}

function translateChinesePinyin(text: string): string {
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const lower = ch.toLowerCase();
    if (ZH_PINYIN_TONES[lower]) {
      inNum = false;
      const [base, tone] = ZH_PINYIN_TONES[lower];
      out += base + tone;
    } else if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else if (ch >= 'A' && ch <= 'Z') {
      inNum = false;
      out += ',' + lower;
    } else if (ch >= 'a' && ch <= 'z') {
      inNum = false;
      out += ch;
    } else if (ch === '\n' || ch === '\r' || ch === ' ') {
      inNum = false;
      out += ch;
    } else if (CLASSIC_PUNCTUATION[ch]) {
      inNum = false;
      out += CLASSIC_PUNCTUATION[ch];
    } else {
      inNum = false;
      out += ' ';
    }
  }
  return out;
}

/**
 * Translates Arabic text using Unified Arabic Grade 2 (contracted whole-word & preposition signs).
 */
function translateArabicGrade2(text: string): string {
  if (!text) return '';
  return text
    .split('\n')
    .map(line =>
      line
        .split(/(\s+)/)
        .map(tok => {
          if (!tok || /^\s+$/.test(tok)) return tok;
          const m = tok.match(/^([،؛؟.!?,;:()"«»[\]]*)(.*?)([،؛؟.!?,;:()"«»[\]]*)$/);
          if (!m) return translateArabicGrade1(tok);
          const [, lead, core, trail] = m;
          const leadOut = lead ? translateArabicGrade1(lead) : '';
          const trailOut = trail ? translateArabicGrade1(trail) : '';
          if (!core) return leadOut + trailOut;
          if (ARABIC_G2_WORDS[core]) {
            return leadOut + ARABIC_G2_WORDS[core] + trailOut;
          }
          // Contract 'لا' (Lam + Alef) -> 'v' inside Arabic G2 words
          const withLa = core.replace(/لا/g, '\uE001');
          let body = '';
          for (const seg of withLa.split(/(\uE001)/)) {
            if (seg === '\uE001') body += 'v';
            else if (seg) body += translateArabicGrade1(seg);
          }
          return leadOut + body + trailOut;
        })
        .join('')
    )
    .join('\n');
}

/**
 * Returns all built-in (170) and user-created/imported custom Braille tables, sorted alphabetically A -> Z.
 */
export function getAllAvailableTables(): LiblouisTableMeta[] {
  const overrides = loadTableOverrides();
  const builtInWithCounts: LiblouisTableMeta[] = LIBLOUIS_TABLES.map(t => {
    const count = overrides[t.id]?.length || 0;
    return count > 0 ? { ...t, customRuleCount: count } : t;
  });
  const customMetas: LiblouisTableMeta[] = loadCustomTables().map(ct => ({
    id: ct.id,
    name: ct.name,
    language: ct.language,
    grade: ct.grade,
    category: ct.category,
    description: ct.description,
    isCustom: true,
    baseTableId: ct.baseTableId,
    customRuleCount: ct.rules.length
  }));
  return [...customMetas, ...builtInWithCounts].sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  );
}

export function getTableMetaById(tableId: LiblouisTableId): LiblouisTableMeta {
  const all = getAllAvailableTables();
  return all.find(t => t.id === tableId) || all.find(t => t.id === 'ur-pk-g2') || LIBLOUIS_TABLES[0];
}

function resolveEffectiveBaseTableId(tableId: LiblouisTableId): BuiltInLiblouisTableId | 'none' {
  const custom = getCustomTableById(tableId);
  if (custom) {
    return custom.baseTableId || 'none';
  }
  return tableId as BuiltInLiblouisTableId;
}

/**
 * Translates print text using a built-in Liblouis table only (no custom overlay).
 */
function translateBuiltInToAsciiBraille(text: string, tableId: BuiltInLiblouisTableId | 'none'): string {
  if (!text) return '';
  if (tableId === 'none') {
    return text.replace(/[^\n\r\x0C ]/g, ' ');
  }

  // 1. Urdu Pakistan Grade 2 (Multilingual: Urdu G2 + English UEB G2 + Arabic G1 in ==...== inverted commas)
  if (tableId === 'ur-pk-g2') {
    return translateUrduPakistanMultilingual(text, 2);
  }

  // 2. Urdu Pakistan Grade 1 (Multilingual: Urdu G1 + English UEB G1 + Arabic G1 in ==...== inverted commas)
  if (tableId === 'ur-pk-g1') {
    return translateUrduPakistanMultilingual(text, 1);
  }

  // 2b. General Urdu & Urdu India (uncontracted)
  if (tableId === 'ur-g1' || tableId === 'ur-in-g1') {
    return text.split('\n').map(translateUrduSegmentGrade1).join('\n');
  }

  // 3. Computer Braille Code (CBC 1-to-1 Verbatim ASCII cell mapping)
  if (tableId === 'computer-braille' || tableId === 'en-us-comp8') {
    return text.split('').map(ch => {
      if (ch === '\n' || ch === '\r' || ch === '\x0C' || ch === ' ') return ch;
      if (ch >= 'A' && ch <= 'Z') return ',' + ch.toLowerCase();
      if (ch >= 'a' && ch <= 'z') return ch;
      if (/\d/.test(ch)) return ch;
      const cbcMap: Record<string, string> = {
        '.': '4', ',': '1', ':': '3', ';': '2', '!': '&', '?': '?',
        '(': '(', ')': ')', '[': '[', ']': ']', '/': '/', '\\': '\\',
        '-': '-', '+': '+', '=': '=', '*': '*', '#': '#', '@': '@',
        '"': '"', '\'': '\'', '<': '<', '>': '>', '_': '_'
      };
      return cbcMap[ch] || ' ';
    }).join('');
  }

  // 3b. UEB Technical & Computer Notation
  if (tableId === 'en-ueb-comp' || tableId === 'ueb-logic' || tableId === 'comp-unicode-8dot') {
    return translateEnglishUebGrade1(text);
  }

  // 4. Nemeth Math, LaTeX Math, GS8 Math, Nemeth Physics & Nemeth Chemistry (Dropped lower digits + Nemeth operators)
  if (tableId === 'nemeth-math' || tableId === 'latex-math' || tableId === 'gs8-braille' || tableId === 'nemeth-physics') {
    return translateSymbolMath(text, NEMETH_SYMBOLS, true);
  }
  if (tableId === 'nemeth-chem') {
    return translateSymbolMath(text, { ...NEMETH_SYMBOLS, ...UEB_CHEM_SYMBOLS }, true);
  }

  // 5. UEB Math, UEB Chemistry, French Math, UK Math, Marburg Math, Woluwe Math & Russian Math
  if (tableId === 'ueb-math') {
    let out = '';
    let inNum = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (/\d/.test(ch)) {
        if (!inNum) { out += '#'; inNum = true; }
        out += DIGIT_UPPER_ASCII[ch] || ch;
      } else {
        const wasNum = inNum;
        inNum = false;
        if (NEMETH_SYMBOLS[ch]) out += NEMETH_SYMBOLS[ch];
        else if (ch >= 'a' && ch <= 'j' && wasNum) out += ';' + ch;
        else if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
        else if (ch >= 'a' && ch <= 'z') out += ch;
        else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
        else out += UEB_PUNCTUATION[ch] || ' ';
      }
    }
    return out;
  }
  if (tableId === 'ueb-chem') return translateUebChemistry(text);
  if (tableId === 'fr-bfu-math' || tableId === 'wolu-math') return translateSymbolMath(text, FRENCH_MATH_SYMBOLS, false);
  if (tableId === 'uk-math') return translateSymbolMath(text, UK_MATH_SYMBOLS, false);
  if (tableId === 'ru-math') return translateSymbolMath(text, { ...RUSSIAN_BRAILLE, ...MARBURG_MATH_SYMBOLS }, false);

  // 5b. Marburg Mathematics Braille
  if (tableId === 'marburg-math') return translateMarburgMath(text);

  // 5c. Urdu & Quranic Bilingual Braille (ur-pk-quran)
  if (tableId === 'ur-pk-quran') {
    return text.split('\n').map(line => translateUrduPakistanLineGrade2(line)).join('\n');
  }

  // 6. Cyrillic, Caucasian, Greek, Hebrew, Arabic, Regional Pakistani & Middle Eastern Scripts
  if (tableId === 'ru-g1' || tableId === 'bg-g1' || tableId === 'av-g1' || tableId === 'ce-g1' || tableId === 'kv-g1' || tableId === 'os-g1' || tableId === 'sah-g1' || tableId === 'udm-g1' || tableId === 'ady-g1' || tableId === 'kbd-g1' || tableId === 'krc-g1' || tableId === 'kum-g1' || tableId === 'lez-g1' || tableId === 'inh-g1' || tableId === 'myv-g1' || tableId === 'mdf-g1' || tableId === 'chm-g1' || tableId === 'tyv-g1') return translateCharMap(text, RUSSIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'rue-g1') return translateCharMap(text, UKRAINIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'ab-g1') return translateCharMap(text, ABKHAZ_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'ba-g1') return translateCharMap(text, BASHKIR_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'be-g1') return translateCharMap(text, BELARUSIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'cv-g1') return translateCharMap(text, CHUVASH_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'kk-g1') return translateCharMap(text, KAZAKH_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'ky-g1') return translateCharMap(text, KYRGYZ_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'mk-g1') return translateCharMap(text, MACEDONIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'mn-g1') return translateCharMap(text, MONGOLIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'sr-g1') return translateCharMap(text, SERBIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'tg-g1') return translateCharMap(text, TAJIK_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'tt-g1') return translateCharMap(text, TATAR_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'uk-g1') return translateCharMap(text, UKRAINIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'el-g1') return translateCharMap(text, GREEK_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'grc-g1') return translateCharMap(text, POLYTONIC_GREEK_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'hy-g1') return translateCharMap(text, ARMENIAN_BRAILLE, CLASSIC_PUNCTUATION, true);
  if (tableId === 'ka-g1') return translateCharMap(text, GEORGIAN_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'chr-g1') return translateCharMap(text, CHEROKEE_SYLLABARY, CLASSIC_PUNCTUATION, false);
  if (tableId === 'iu-g1' || tableId === 'cr-g1') return translateCharMap(text, INUKTITUT_SYLLABICS, CLASSIC_PUNCTUATION, false);
  if (tableId === 'he-g1' || tableId === 'yi-g1' || tableId === 'syr-g1') return translateCharMap(text, HEBREW_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'ar-g1' || tableId === 'ar-g1-comp' || tableId === 'ar-eg-g1' || tableId === 'ar-sa-g1' || tableId === 'ar-dz-g1' || tableId === 'ar-ma-g1' || tableId === 'ar-iq-g1' || tableId === 'ar-lev-g1' || tableId === 'ar-tn-g1' || tableId === 'ar-ye-g1' || tableId === 'ar-sd-g1' || tableId === 'ar-ly-g1') return translateArabicGrade1(text);
  if (tableId === 'ar-quran-g1') return translateCharMap(text, ARABIC_QURAN_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'ar-g2') return translateArabicGrade2(text);
  if (tableId === 'dv-g1') return translateCharMap(text, DHIVEHI_THAANA_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'fa-g1' || tableId === 'prs-g1' || tableId === 'glk-g1' || tableId === 'mzn-g1' || tableId === 'lrc-g1' || tableId === 'haz-g1') return translateCharMap(text, PERSIAN_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'fa-g2') return translatePersianGrade2(text);
  if (tableId === 'ps-g1' || tableId === 'pbt-g1') return translateCharMap(text, PASHTO_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'sd-g1') return translateCharMap(text, SINDHI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'bal-g1') return translateCharMap(text, BALOCHI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'brh-g1') return translateCharMap(text, BRAHUI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'hnd-g1' || tableId === 'hno-g1' || tableId === 'khw-g1' || tableId === 'scl-g1' || tableId === 'bft-g1' || tableId === 'bsk-g1' || tableId === 'phr-g1' || tableId === 'mvy-g1' || tableId === 'trw-g1' || tableId === 'kls-g1') return translateCharMap(text, HINDKO_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'skr-g1') return translateCharMap(text, SARAIKI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'pnb-g1') return translateCharMap(text, PUNJABI_SHAHMUKHI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'ks-g1') return translateCharMap(text, KASHMIRI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'ckb-g1' || tableId === 'sdh-g1') return translateCharMap(text, KURDISH_SORANI_BRAILLE, URDU_PUNCTUATION_MAP, false, true);
  if (tableId === 'ku-kmr-g1') return translateTokenizedEuropean(text, KURDISH_KURMANJI_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ug-g1') return translateCharMap(text, UYGHUR_BRAILLE, URDU_PUNCTUATION_MAP, false, true);

  // 7. South Asian, Southeast Asian, Pacific & East Asian Scripts
  if (tableId === 'hi-g1' || tableId === 'hi-g2' || tableId === 'mr-g1' || tableId === 'mr-g2' || tableId === 'ne-g1' || tableId === 'new-g1' || tableId === 'sd-dev-g1' || tableId === 'kok-g1' || tableId === 'mai-g1' || tableId === 'bho-g1' || tableId === 'awa-g1' || tableId === 'doi-g1' || tableId === 'gon-g1' || tableId === 'kru-g1' || tableId === 'mag-g1' || tableId === 'sat-g1' || tableId === 'raj-g1' || tableId === 'hne-g1' || tableId === 'bgc-g1' || tableId === 'brx-g1' || tableId === 'ks-dev-g1' || tableId === 'bhb-g1' || tableId === 'sck-g1') return translateCharMap(text, HINDI_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'sa-g1' || tableId === 'pi-g1') return translateCharMap(text, SANSKRIT_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'pa-g1' || tableId === 'pa-g2') return translateCharMap(text, PUNJABI_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'gu-g1' || tableId === 'gu-g2') return translateCharMap(text, GUJARATI_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'ta-g1' || tableId === 'ta-g2') return translateCharMap(text, TAMIL_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'te-g1' || tableId === 'te-g2') return translateCharMap(text, TELUGU_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'kn-g1' || tableId === 'tcy-g1') return translateCharMap(text, KANNADA_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'ml-g1') return translateCharMap(text, MALAYALAM_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'bn-g1' || tableId === 'bn-g2' || tableId === 'mni-g1') return translateCharMap(text, BENGALI_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'as-g1') return translateCharMap(text, ASSAMESE_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'as-g2') return translateAssameseGrade2(text);
  if (tableId === 'or-g1') return translateCharMap(text, ODIA_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'si-g1') return translateCharMap(text, SINHALA_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'bo-g1' || tableId === 'dz-g1') return translateCharMap(text, TIBETAN_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'th-g1') return translateCharMap(text, THAI_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'my-g1') return translateCharMap(text, MYANMAR_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'km-g1') return translateCharMap(text, KHMER_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'lo-g1') return translateCharMap(text, LAO_BRAILLE, CLASSIC_PUNCTUATION, false);
  if (tableId === 'vi-g1') return translateTokenizedEuropean(text, VIETNAMESE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'tl-g1' || tableId === 'ceb-g1' || tableId === 'hil-g1' || tableId === 'ilo-g1' || tableId === 'ch-g1' || tableId === 'tet-g1' || tableId === 'pam-g1' || tableId === 'war-g1' || tableId === 'bik-g1' || tableId === 'pag-g1') return translateTokenizedEuropean(text, FILIPINO_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'tl-g2') return translateTokenizedEuropean(text, FILIPINO_SPECIAL, CLASSIC_PUNCTUATION, FILIPINO_G2_WORDS, [['ng', ']']]);
  if (tableId === 'id-g1' || tableId === 'ms-g1' || tableId === 'jv-g1' || tableId === 'tpi-g1' || tableId === 'mh-g1' || tableId === 'ban-g1' || tableId === 'bug-g1' || tableId === 'min-g1' || tableId === 'bi-g1' || tableId === 'lus-g1') return translateTokenizedEuropean(text, {}, CLASSIC_PUNCTUATION);
  if (tableId === 'su-g1' || tableId === 'mad-g1' || tableId === 'ace-g1') return translateTokenizedEuropean(text, SUNDANESE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'haw-g1') return translateTokenizedEuropean(text, HAWAIIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'fj-g1' || tableId === 'sm-g1' || tableId === 'to-g1') return translateTokenizedEuropean(text, POLYNESIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'mi-g1') return translateTokenizedEuropean(text, MAORI_SPECIAL, CLASSIC_PUNCTUATION, undefined, [['wh', ':'], ['ng', ']']]);
  if (tableId === 'ko-hangul' || tableId === 'ko-g2') return translateKoreanHangul(text);
  if (tableId === 'ja-kana') return translateJapaneseTenji(text);
  if (tableId === 'zh-pinyin' || tableId === 'zh-hk-cantonese') return translateChinesePinyin(text);
  if (tableId === 'zh-tw-bopomofo') return translateCharMap(text, BOPOMOFO_BRAILLE, CLASSIC_PUNCTUATION, false);

  // 8. European, Americas, Classical & African Standards
  if (tableId === 'es-g1' || tableId === 'es-mx-g1' || tableId === 'ast-g1' || tableId === 'an-g1' || tableId === 'nah-g1' || tableId === 'yua-g1' || tableId === 'arn-g1' || tableId === 'nv-g1') return translateTokenizedEuropean(text, SPANISH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'es-g2') return translateTokenizedEuropean(text, SPANISH_SPECIAL, CLASSIC_PUNCTUATION, SPANISH_G2_WORDS, [['ción', '3n'], ['mente', 'm5']]);
  if (tableId === 'gl-g1') return translateTokenizedEuropean(text, GALICIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ay-g1') return translateTokenizedEuropean(text, AYMARA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'gn-g1') return translateTokenizedEuropean(text, GUARANI_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ht-g1') return translateTokenizedEuropean(text, HAITIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'oc-g1' || tableId === 'fur-g1' || tableId === 'sc-g1' || tableId === 'lij-g1' || tableId === 'lmo-g1' || tableId === 'nap-g1' || tableId === 'pms-g1' || tableId === 'scn-g1' || tableId === 'vec-g1') return translateTokenizedEuropean(text, OCCITAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'pap-g1') return translateTokenizedEuropean(text, PAPIAMENTO_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'qu-g1') return translateTokenizedEuropean(text, QUECHUA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'rm-g1') return translateTokenizedEuropean(text, ROMANSH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'tk-g1') return translateTokenizedEuropean(text, TURKMEN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'fr-g1' || tableId === 'fr-ca-g1' || tableId === 'wa-g1') return translateTokenizedEuropean(text, FRENCH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'fr-g2') return translateTokenizedEuropean(text, FRENCH_SPECIAL, CLASSIC_PUNCTUATION, FRENCH_G2_WORDS, [['ment', 'm5'], ['tion', '3n'], ['ou', '\\'], ['en', '5']]);
  if (tableId === 'br-g1' || tableId === 'kw-g1' || tableId === 'gv-g1') return translateTokenizedEuropean(text, BRETON_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'co-g1') return translateTokenizedEuropean(text, CORSICAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'de-g1' || tableId === 'gsw-g1' || tableId === 'nds-g1' || tableId === 'bar-g1') return translateTokenizedEuropean(text, GERMAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'de-g2') return translateTokenizedEuropean(text, GERMAN_SPECIAL, CLASSIC_PUNCTUATION, undefined, GERMAN_VOL_GROUPS);
  if (tableId === 'de-g3') return translateTokenizedEuropean(text, GERMAN_SPECIAL, CLASSIC_PUNCTUATION, GERMAN_G3_WORDS, [...GERMAN_VOL_GROUPS, ['ung', '='], ['lich', 'l'], ['keit', 'k']]);
  if (tableId === 'lb-g1') return translateTokenizedEuropean(text, LUXEMBOURGISH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'it-g1') return translateTokenizedEuropean(text, ITALIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'it-g2') return translateTokenizedEuropean(text, ITALIAN_SPECIAL, CLASSIC_PUNCTUATION, ITALIAN_G2_WORDS);
  if (tableId === 'mt-g1') return translateTokenizedEuropean(text, MALTESE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'pt-g1' || tableId === 'pt-br-g1' || tableId === 'pt-ao-g1') return translateTokenizedEuropean(text, PORTUGUESE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'pt-g2') return translateTokenizedEuropean(text, PORTUGUESE_SPECIAL, CLASSIC_PUNCTUATION, PORTUGUESE_G2_WORDS, [['ção', '3o'], ['mente', 'm5']]);
  if (tableId === 'nl-g1' || tableId === 'vls-g1') return translateTokenizedEuropean(text, DUTCH_SPECIAL, CLASSIC_PUNCTUATION, undefined, [['ij', 'y']]);
  if (tableId === 'nl-g2') return translateTokenizedEuropean(text, DUTCH_SPECIAL, CLASSIC_PUNCTUATION, DUTCH_G2_WORDS, [['ij', 'y']]);
  if (tableId === 'fy-g1') return translateTokenizedEuropean(text, FRISIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'tr-g1') return translateTokenizedEuropean(text, TURKISH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'az-g1') return translateTokenizedEuropean(text, AZERBAIJANI_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'uz-g1') return translateTokenizedEuropean(text, UZBEK_SPECIAL, CLASSIC_PUNCTUATION, undefined, [['sh', '%'], ['ch', '*'], ['ng', ']']]);
  if (tableId === 'pl-g1' || tableId === 'csb-g1' || tableId === 'szl-g1') return translateTokenizedEuropean(text, POLISH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'pl-g2') return translateTokenizedEuropean(text, POLISH_SPECIAL, CLASSIC_PUNCTUATION, POLISH_G2_WORDS);
  if (tableId === 'sv-g1' || tableId === 'no-g1' || tableId === 'da-g1' || tableId === 'fi-g1' || tableId === 'kl-g1' || tableId === 'se-g1') return translateTokenizedEuropean(text, NORDIC_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'da-g2') return translateTokenizedEuropean(text, NORDIC_SPECIAL, CLASSIC_PUNCTUATION, DANISH_G2_WORDS);
  if (tableId === 'no-g2') return translateTokenizedEuropean(text, NORDIC_SPECIAL, CLASSIC_PUNCTUATION, NORWEGIAN_G2_WORDS);
  if (tableId === 'sv-g2') return translateTokenizedEuropean(text, NORDIC_SPECIAL, CLASSIC_PUNCTUATION, SWEDISH_G2_WORDS);
  if (tableId === 'fo-g1') return translateTokenizedEuropean(text, FAROESE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'is-g1') return translateTokenizedEuropean(text, ICELANDIC_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'et-g1') return translateTokenizedEuropean(text, ESTONIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'lv-g1') return translateTokenizedEuropean(text, LATVIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'lt-g1') return translateTokenizedEuropean(text, LITHUANIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'cs-g1' || tableId === 'hsb-g1' || tableId === 'dsb-g1') return translateTokenizedEuropean(text, CZECH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'sk-g1') return translateTokenizedEuropean(text, SLOVAK_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'sl-g1') return translateTokenizedEuropean(text, SLOVENIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'hr-g1' || tableId === 'bs-g1') return translateTokenizedEuropean(text, CROATIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'hu-g1') return translateTokenizedEuropean(text, HUNGARIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ro-g1') return translateTokenizedEuropean(text, ROMANIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'sq-g1') return translateTokenizedEuropean(text, ALBANIAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ca-g1') return translateTokenizedEuropean(text, CATALAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'eu-g1') return translateTokenizedEuropean(text, BASQUE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'cy-g1') return translateTokenizedEuropean(text, WELSH_SPECIAL, CLASSIC_PUNCTUATION, undefined, WELSH_DIGRAPHS);
  if (tableId === 'cy-g2') return translateTokenizedEuropean(text, WELSH_SPECIAL, CLASSIC_PUNCTUATION, WELSH_G2_WORDS, WELSH_DIGRAPHS);
  if (tableId === 'ga-g1') return translateTokenizedEuropean(text, IRISH_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'gd-g1') return translateTokenizedEuropean(text, SCOTTISH_GAELIC_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'af-g1') return translateTokenizedEuropean(text, AFRIKAANS_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'af-g2') return translateTokenizedEuropean(text, AFRIKAANS_SPECIAL, CLASSIC_PUNCTUATION, AFRIKAANS_G2_WORDS);
  if (tableId === 'ak-g1' || tableId === 'gaa-g1') return translateTokenizedEuropean(text, AKAN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'bm-g1' || tableId === 'mos-g1' || tableId === 'din-g1' || tableId === 'dyu-g1' || tableId === 'men-g1') return translateTokenizedEuropean(text, BAMBARA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ee-g1' || tableId === 'ewo-g1') return translateTokenizedEuropean(text, EWE_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ff-g1' || tableId === 'fuc-g1' || tableId === 'kr-g1' || tableId === 'Adlm-g1') return translateTokenizedEuropean(text, FULA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ki-g1' || tableId === 'kam-g1') return translateTokenizedEuropean(text, KIKUYU_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ln-g1' || tableId === 'sg-g1') return translateTokenizedEuropean(text, LINGALA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'nso-g1' || tableId === 've-g1' || tableId === 'ts-g1' || tableId === 'ss-g1') return translateTokenizedEuropean(text, SEPEDI_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'tn-g1') return translateTokenizedEuropean(text, SETSWANA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'wo-g1' || tableId === 'sus-g1' || tableId === 'tem-g1') return translateTokenizedEuropean(text, WOLOF_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'am-g1' || tableId === 'ti-g1') return translateAmharicEthiopic(text);
  if (tableId === 'ha-g1') return translateTokenizedEuropean(text, HAUSA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'ig-g1' || tableId === 'efi-g1') return translateTokenizedEuropean(text, IGBO_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'yo-g1') return translateTokenizedEuropean(text, YORUBA_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'sw-g2') return translateTokenizedEuropean(text, {}, CLASSIC_PUNCTUATION, undefined, [['ch', '*'], ['sh', '%'], ['th', '?'], ['gh', '<'], ['ng', ']'], ['ny', ':']]);
  if (tableId === 'sw-g1' || tableId === 'so-g1' || tableId === 'zu-g1' || tableId === 'xh-g1' || tableId === 'mg-g1' || tableId === 'ny-g1' || tableId === 'rw-g1' || tableId === 'rn-g1' || tableId === 'kg-g1' || tableId === 'luo-g1' || tableId === 'st-g1' || tableId === 'lg-g1' || tableId === 'sn-g1' || tableId === 'bem-g1' || tableId === 'loz-g1' || tableId === 'om-g1' || tableId === 'ach-g1' || tableId === 'cgg-g1' || tableId === 'nyn-g1' || tableId === 'teo-g1' || tableId === 'mer-g1' || tableId === 'kln-g1' || tableId === 'tum-g1' || tableId === 'tiv-g1' || tableId === 'kmb-g1' || tableId === 'umb-g1' || tableId === 'her-g1' || tableId === 'lgg-g1') return translateTokenizedEuropean(text, {}, CLASSIC_PUNCTUATION);
  if (tableId === 'la-g1' || tableId === 'ia-g1' || tableId === 'io-g1') return translateTokenizedEuropean(text, LATIN_SPECIAL, CLASSIC_PUNCTUATION);
  if (tableId === 'eo-g1') return translateTokenizedEuropean(text, ESPERANTO_SPECIAL, CLASSIC_PUNCTUATION);

  // 9. Music, Chess & IPA Technical Standards
  if (tableId === 'music-braille' || tableId === 'music-chord-braille') return translateCharMap(text.toLowerCase(), MUSIC_NOTES, CLASSIC_PUNCTUATION, false);
  if (tableId === 'ipa-braille') return translateCharMap(text, IPA_SPECIAL, CLASSIC_PUNCTUATION, false);
  if (tableId === 'chess-braille') return translateEnglishUebGrade1(text);

  // 10. English Grade 2 Standards (UEB, UEB-PK, UEB-IN, UEB-AU, UEB-CA, UEB-ZA, UEB-IE, UEB-NZ, UEB-SG, US EBAE, UK SEB)
  if (tableId === 'en-ueb-g2' || tableId === 'en-pk-ueb-g2' || tableId === 'en-in-g2' || tableId === 'en-za-g2' || tableId === 'en-au-g2' || tableId === 'en-ca-g2' || tableId === 'en-ie-g2' || tableId === 'en-nz-g2' || tableId === 'en-sg-g2') {
    return translateEnglishUebGrade2(text);
  }
  if (tableId === 'en-us-g2' || tableId === 'en-uk-g2') {
    const dialect = tableId === 'en-us-g2' ? 'us' : 'uk';
    return text.split('\n').map(line =>
      line.split(/(\s+)/).map(tok => (/^\s+$/.test(tok) ? tok : translateEnglishGrade2Word(tok, dialect))).join('')
    ).join('\n');
  }

  // 11. Uncontracted English (UEB G1, PK G1, AU G1, CA G1, IE G1, NZ G1, ZA G1, India G1, US G1, UK G1)
  if (tableId === 'en-ueb-g1' || tableId === 'en-pk-ueb-g1' || tableId === 'en-in-g1' || tableId === 'en-au-g1' || tableId === 'en-ca-g1' || tableId === 'en-ie-g1' || tableId === 'en-nz-g1' || tableId === 'en-za-g1') {
    return translateEnglishUebGrade1(text);
  }
  const punct = CLASSIC_PUNCTUATION;
  let out = '';
  let inNum = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\d/.test(ch)) {
      if (!inNum) { out += '#'; inNum = true; }
      out += DIGIT_UPPER_ASCII[ch] || ch;
    } else {
      inNum = false;
      if (ch >= 'A' && ch <= 'Z') out += ',' + ch.toLowerCase();
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (punct[ch]) out += punct[ch];
      else if (ch === '\n' || ch === '\r' || ch === ' ') out += ch;
      else out += ' ';
    }
  }
  return out;
}

function translateLineWithCustomRules(
  line: string,
  baseTableId: BuiltInLiblouisTableId | 'none',
  rules: CustomBrailleRule[]
): string {
  if (!line) return '';
  // Fast path: if none of the custom rules appear in this line, preserve full-line multi-word contractions & ' و ' intact!
  const lowerLine = line.toLowerCase();
  const hasAnyRuleHit = rules.some(r => r.print && r.ascii && (line.includes(r.print) || lowerLine.includes(r.print.toLowerCase())));
  if (!hasAnyRuleHit && baseTableId !== 'none') {
    return translateBuiltInToAsciiBraille(line, baseTableId);
  }
  const wordMap = new Map<string, string>();
  const prefixRules: CustomBrailleRule[] = [];
  const suffixRules: CustomBrailleRule[] = [];
  const alwaysRules: CustomBrailleRule[] = [];

  for (const r of rules) {
    if (!r.print || !r.ascii) continue;
    if (r.scope === 'word') {
      if (!wordMap.has(r.print)) wordMap.set(r.print, r.ascii);
    } else if (r.scope === 'prefix') {
      prefixRules.push(r);
    } else if (r.scope === 'suffix') {
      suffixRules.push(r);
    } else {
      alwaysRules.push(r);
    }
  }
  prefixRules.sort((a, b) => b.print.length - a.print.length);
  suffixRules.sort((a, b) => b.print.length - a.print.length);
  alwaysRules.sort((a, b) => b.print.length - a.print.length);

  const tokens = line.split(/(\s+)/);
  return tokens
    .map(tok => {
      if (!tok || /^\s+$/.test(tok)) return tok;

      // Exact whole-word rule match (also matches when wrapped in leading/trailing punctuation)
      if (wordMap.has(tok)) return wordMap.get(tok)!;
      const lowerTok = tok.toLowerCase();
      if (wordMap.has(lowerTok)) {
        const isAllCap = tok.length > 1 && tok === tok.toUpperCase() && /[A-Z]/.test(tok);
        const isCap = !isAllCap && tok[0] === tok[0].toUpperCase() && /[A-Z]/.test(tok[0]);
        return (isAllCap ? ',,' : isCap ? ',' : '') + wordMap.get(lowerTok)!;
      }
      let pStart = 0;
      let pEnd = tok.length;
      while (pStart < pEnd && isUrduPunctChar(tok[pStart])) pStart++;
      while (pEnd > pStart && isUrduPunctChar(tok[pEnd - 1])) pEnd--;
      if (pStart > 0 || pEnd < tok.length) {
        const coreTok = tok.slice(pStart, pEnd);
        const lowerCoreTok = coreTok.toLowerCase();
        if (coreTok && (wordMap.has(coreTok) || wordMap.has(lowerCoreTok))) {
          const leadBraille = pStart > 0 ? translateBuiltInToAsciiBraille(tok.slice(0, pStart), baseTableId) : '';
          const trailBraille = pEnd < tok.length ? translateBuiltInToAsciiBraille(tok.slice(pEnd), baseTableId) : '';
          const mapped = wordMap.get(coreTok) || wordMap.get(lowerCoreTok)!;
          return leadBraille + mapped + trailBraille;
        }
      }

      // Scan token left-to-right, flushing unmatched print spans cleanly through the base translator
      let out = '';
      let pending = '';
      let i = 0;

      const flushPending = () => {
        if (pending) {
          out += translateBuiltInToAsciiBraille(pending, baseTableId);
          pending = '';
        }
      };

      while (i < tok.length) {
        const rem = tok.slice(i);
        let hit: CustomBrailleRule | null = null;

        if (i === 0 && prefixRules.length > 0) {
          for (const r of prefixRules) {
            if (rem.startsWith(r.print)) {
              hit = r;
              break;
            }
          }
        }
        if (!hit && suffixRules.length > 0) {
          for (const r of suffixRules) {
            if (rem === r.print) {
              hit = r;
              break;
            }
          }
        }
        if (!hit && alwaysRules.length > 0) {
          for (const r of alwaysRules) {
            if (rem.startsWith(r.print)) {
              hit = r;
              break;
            }
          }
        }

        if (hit) {
          flushPending();
          out += hit.ascii;
          i += hit.print.length;
        } else {
          pending += tok[i];
          i += 1;
        }
      }

      flushPending();
      return out;
    })
    .join('');
}

/**
 * Translates print text to ASCII Braille using the selected Liblouis table (built-in or custom)
 * plus any custom rule overrides or export-time character overrides.
 */
export function translateTextToAsciiBraille(
  text: string,
  tableId: LiblouisTableId,
  tempCharOverrides?: Record<string, string>
): string {
  if (!text) return '';

  // Preserve manual Form Feed (\x0C) page breaks untouched across all Braille tables and custom rules
  if (text.includes('\x0C')) {
    return text
      .split('\x0C')
      .map(part => translateTextToAsciiBraille(part, tableId, tempCharOverrides))
      .join('\x0C');
  }

  const baseTableId = resolveEffectiveBaseTableId(tableId);
  const storedRules = getRulesForTable(tableId);
  const tempRules: CustomBrailleRule[] = [];

  if (tempCharOverrides) {
    Object.entries(tempCharOverrides).forEach(([ch, ascii], idx) => {
      if (ch && ascii) {
        tempRules.push({
          id: `temp-${idx}`,
          print: ch,
          scope: 'always',
          dotsInput: ascii,
          ascii
        });
      }
    });
  }

  const combinedRules = [...tempRules, ...storedRules];
  if (combinedRules.length === 0 && baseTableId !== 'none') {
    return translateBuiltInToAsciiBraille(text, baseTableId);
  }

  // Preserve ==Arabic== uncontracted Grade 1 blocks (;8 ... 02 -> Dots 56 236 ... 356 23) even when custom Urdu/English rules exist
  if ((baseTableId === 'ur-pk-g2' || baseTableId === 'ur-pk-g1') && text.includes('==')) {
    const arabicDelimiterRegex = /==([\s\S]*?)==/g;
    let out = '';
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = arabicDelimiterRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const chunk = text.slice(lastIndex, match.index);
        out += chunk
          .split('\n')
          .map(line => translateLineWithCustomRules(line, baseTableId, combinedRules))
          .join('\n');
      }
      const rawArabic = match[1].replace(/^[ \t]+|[ \t]+$/g, '');
      if (rawArabic.length > 0) {
        out += ';8' + translateArabicGrade1(rawArabic, true) + '02';
      }
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      const tail = text.slice(lastIndex);
      out += tail
        .split('\n')
        .map(line => translateLineWithCustomRules(line, baseTableId, combinedRules))
        .join('\n');
    }
    return out;
  }

  return text
    .split('\n')
    .map(line => translateLineWithCustomRules(line, baseTableId, combinedRules))
    .join('\n');
}

/**
 * Translates print text to both ASCII and Unicode Braille representations
 */
export function translateText(
  text: string,
  tableId: LiblouisTableId,
  tempCharOverrides?: Record<string, string>
): { ascii: string; unicode: string } {
  const ascii = translateTextToAsciiBraille(text, tableId, tempCharOverrides);
  const unicode = asciiToUnicode(ascii);
  return { ascii, unicode };
}

/**
 * Checks whether a single character is natively supported by a built-in table.
 */
function isCharKnownInBuiltInTable(ch: string, tableId: BuiltInLiblouisTableId | 'none'): boolean {
  if (tableId === 'none') return false;
  if (/^[\s\x0C\u200C\u200D\u200E\u200F\u0640\u0614]$/.test(ch)) return true;

  if (tableId === 'computer-braille' || tableId === 'en-us-comp8') {
    const code = ch.charCodeAt(0);
    return (code >= 32 && code <= 126) || ch === '\n' || ch === '\r';
  }

  if (tableId === 'ur-pk-g2' || tableId === 'ur-pk-g1' || tableId === 'ur-g1' || tableId === 'ur-in-g1') {
    if (/[a-zA-Z0-9\u0660-\u0669\u06F0-\u06F9]/.test(ch)) return true;
    return (
      URDU_PAKISTAN_ALPHABET[ch] !== undefined ||
      URDU_PUNCTUATION_MAP[ch] !== undefined ||
      ARABIC_G1_EXTENDED_MAP[ch] !== undefined ||
      UEB_PUNCTUATION[ch] !== undefined
    );
  }

  if (tableId === 'nemeth-math') {
    return /[a-zA-Z0-9]/.test(ch) || NEMETH_SYMBOLS[ch] !== undefined;
  }
  if (tableId === 'nemeth-chem') {
    return /[a-zA-Z0-9]/.test(ch) || NEMETH_SYMBOLS[ch] !== undefined || UEB_CHEM_SYMBOLS[ch] !== undefined;
  }
  if (tableId === 'ueb-math') {
    return /[a-zA-Z0-9]/.test(ch) || NEMETH_SYMBOLS[ch] !== undefined || UEB_PUNCTUATION[ch] !== undefined;
  }
  if (tableId === 'ueb-chem') {
    return /[a-zA-Z0-9]/.test(ch) || UEB_CHEM_SYMBOLS[ch] !== undefined || UEB_PUNCTUATION[ch] !== undefined;
  }
  if (tableId === 'fr-bfu-math') {
    return /[a-zA-Z0-9]/.test(ch) || FRENCH_MATH_SYMBOLS[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
  }
  if (tableId === 'uk-math') {
    return /[a-zA-Z0-9]/.test(ch) || UK_MATH_SYMBOLS[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
  }

  if (/[a-zA-Z0-9]/.test(ch)) return true;

  switch (tableId) {
    case 'marburg-math':
      return MARBURG_MATH_SYMBOLS[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ru-g1':
    case 'bg-g1':
      return RUSSIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ab-g1':
      return ABKHAZ_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ba-g1':
      return BASHKIR_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'be-g1':
      return BELARUSIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'cv-g1':
      return CHUVASH_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'kk-g1':
      return KAZAKH_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ky-g1':
      return KYRGYZ_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'mk-g1':
      return MACEDONIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'mn-g1':
      return MONGOLIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sr-g1':
      return SERBIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tg-g1':
      return TAJIK_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tt-g1':
      return TATAR_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'uk-g1':
    case 'rue-g1':
      return UKRAINIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tyv-g1':
      return RUSSIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'el-g1':
      return GREEK_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'grc-g1':
      return POLYTONIC_GREEK_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'hy-g1':
      return ARMENIAN_BRAILLE[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ka-g1':
      return GEORGIAN_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'chr-g1':
      return CHEROKEE_SYLLABARY[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'iu-g1':
      return INUKTITUT_SYLLABICS[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'he-g1':
      return HEBREW_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ar-g1':
    case 'ar-g1-comp':
    case 'ar-eg-g1':
    case 'ar-sa-g1':
    case 'ar-dz-g1':
    case 'ar-ma-g1':
    case 'ar-iq-g1':
    case 'ar-lev-g1':
    case 'ar-tn-g1':
    case 'ar-ye-g1':
    case 'ar-sd-g1':
    case 'ar-ly-g1':
    case 'ar-g2':
      return ARABIC_G1_EXTENDED_MAP[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'ar-quran-g1':
      return ARABIC_QURAN_BRAILLE[ch] !== undefined || ARABIC_G1_EXTENDED_MAP[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'dv-g1':
      return DHIVEHI_THAANA_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'fa-g1':
    case 'fa-g2':
    case 'prs-g1':
    case 'glk-g1':
    case 'mzn-g1':
    case 'lrc-g1':
    case 'haz-g1':
      return PERSIAN_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'ps-g1':
    case 'pbt-g1':
      return PASHTO_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'sd-g1':
      return SINDHI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'bal-g1':
      return BALOCHI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'brh-g1':
      return BRAHUI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'hnd-g1':
    case 'hno-g1':
      return HINDKO_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'skr-g1':
      return SARAIKI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'pnb-g1':
      return PUNJABI_SHAHMUKHI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'ks-g1':
      return KASHMIRI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'ckb-g1':
    case 'sdh-g1':
      return KURDISH_SORANI_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'ku-kmr-g1':
      return KURDISH_KURMANJI_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ug-g1':
      return UYGHUR_BRAILLE[ch] !== undefined || URDU_PUNCTUATION_MAP[ch] !== undefined;
    case 'hi-g1':
    case 'mr-g1':
    case 'ne-g1':
    case 'sd-dev-g1':
    case 'kok-g1':
    case 'mai-g1':
    case 'bho-g1':
    case 'brx-g1':
    case 'ks-dev-g1':
    case 'bhb-g1':
    case 'sck-g1':
      return HINDI_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sa-g1':
      return SANSKRIT_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'pa-g1':
      return PUNJABI_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'gu-g1':
      return GUJARATI_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ta-g1':
      return TAMIL_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'te-g1':
      return TELUGU_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'kn-g1':
      return KANNADA_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ml-g1':
      return MALAYALAM_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'bn-g1':
    case 'mni-g1':
      return BENGALI_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'as-g1':
    case 'as-g2':
      return ASSAMESE_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'or-g1':
      return ODIA_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'si-g1':
      return SINHALA_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'bo-g1':
    case 'dz-g1':
      return TIBETAN_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'th-g1':
      return THAI_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'my-g1':
      return MYANMAR_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'km-g1':
      return KHMER_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'lo-g1':
      return LAO_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'vi-g1':
      return VIETNAMESE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tl-g1':
    case 'tl-g2':
    case 'ceb-g1':
      return FILIPINO_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'su-g1':
      return SUNDANESE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'haw-g1':
      return HAWAIIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'fj-g1':
    case 'sm-g1':
    case 'to-g1':
      return POLYNESIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'mi-g1':
      return MAORI_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ko-hangul': {
      const code = ch.charCodeAt(0);
      return (code >= 0xAC00 && code <= 0xD7A3) || CLASSIC_PUNCTUATION[ch] !== undefined;
    }
    case 'ja-kana': {
      const code = ch.charCodeAt(0);
      const hira = code >= 0x30A1 && code <= 0x30F6 ? String.fromCharCode(code - 0x60) : ch;
      return JA_KANA_MAP[hira] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    }
    case 'zh-pinyin':
      return ZH_PINYIN_TONES[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'zh-tw-bopomofo':
      return BOPOMOFO_BRAILLE[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'es-g1':
    case 'es-g2':
    case 'es-mx-g1':
      return SPANISH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'gl-g1':
      return GALICIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ay-g1':
      return AYMARA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'gn-g1':
      return GUARANI_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ht-g1':
      return HAITIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'oc-g1':
      return OCCITAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'pap-g1':
      return PAPIAMENTO_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'qu-g1':
      return QUECHUA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'rm-g1':
      return ROMANSH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tk-g1':
      return TURKMEN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'fr-g1':
    case 'fr-g2':
      return FRENCH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'br-g1':
      return BRETON_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'co-g1':
      return CORSICAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'de-g1':
    case 'de-g2':
    case 'de-g3':
      return GERMAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'lb-g1':
      return LUXEMBOURGISH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'it-g1':
    case 'it-g2':
      return ITALIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'mt-g1':
      return MALTESE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'pt-g1':
    case 'pt-g2':
      return PORTUGUESE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'nl-g1':
    case 'nl-g2':
      return DUTCH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'fy-g1':
      return FRISIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tr-g1':
      return TURKISH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'az-g1':
      return AZERBAIJANI_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'uz-g1':
      return UZBEK_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'pl-g1':
    case 'pl-g2':
      return POLISH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sv-g1':
    case 'sv-g2':
    case 'no-g1':
    case 'no-g2':
    case 'da-g1':
    case 'da-g2':
    case 'fi-g1':
      return NORDIC_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'fo-g1':
      return FAROESE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'is-g1':
      return ICELANDIC_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'et-g1':
      return ESTONIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'lv-g1':
      return LATVIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'lt-g1':
      return LITHUANIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'cs-g1':
      return CZECH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sk-g1':
      return SLOVAK_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sl-g1':
      return SLOVENIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'hr-g1':
    case 'bs-g1':
      return CROATIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'hu-g1':
      return HUNGARIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ro-g1':
      return ROMANIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'sq-g1':
      return ALBANIAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ca-g1':
      return CATALAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'eu-g1':
      return BASQUE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'cy-g1':
    case 'cy-g2':
      return WELSH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ga-g1':
      return IRISH_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'gd-g1':
      return SCOTTISH_GAELIC_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'af-g1':
    case 'af-g2':
      return AFRIKAANS_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ak-g1':
      return AKAN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'bm-g1':
      return BAMBARA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ee-g1':
      return EWE_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ff-g1':
      return FULA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ki-g1':
      return KIKUYU_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ln-g1':
      return LINGALA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'nso-g1':
      return SEPEDI_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'tn-g1':
      return SETSWANA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'wo-g1':
      return WOLOF_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'am-g1':
    case 'ti-g1':
      return translateEthiopicChar(ch) !== null || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ha-g1':
      return HAUSA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ig-g1':
      return IGBO_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'yo-g1':
      return YORUBA_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'la-g1':
      return LATIN_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'eo-g1':
      return ESPERANTO_SPECIAL[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'music-braille':
      return MUSIC_NOTES[ch.toLowerCase()] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'ipa-braille':
      return IPA_SPECIAL[ch] !== undefined || CLASSIC_PUNCTUATION[ch] !== undefined;
    case 'en-ueb-g1':
    case 'en-ueb-g2':
    case 'en-ueb-comp':
    case 'en-in-g1':
    case 'en-za-g2':
    case 'en-au-g2':
    case 'en-ca-g2':
      return UEB_PUNCTUATION[ch] !== undefined;
    default:
      return CLASSIC_PUNCTUATION[ch] !== undefined;
  }
}

/**
 * Scans a document for characters that have no Braille dot mapping in the active table
 * (or non-Braille/non-BRF characters pasted into Direct Braille mode), returning unique items
 * with counts and context snippets so the user can assign dots before exporting.
 */
export function findUnknownCharacters(
  text: string,
  tableId: LiblouisTableId,
  editorMode: 'print' | 'braille' = 'print'
): UnknownCharInfo[] {
  if (!text) return [];
  const baseTableId = resolveEffectiveBaseTableId(tableId);
  const customRules = getRulesForTable(tableId);
  const customSingleChars = new Set<string>();
  const customMultiPrints: string[] = [];

  for (const r of customRules) {
    if (!r.print || !r.ascii) continue;
    if (r.print.length === 1) {
      customSingleChars.add(r.print);
    } else {
      customMultiPrints.push(r.print);
    }
  }

  const found = new Map<string, UnknownCharInfo>();
  const norm = text.normalize('NFC');

  for (let i = 0; i < norm.length; ) {
    const cp = norm.codePointAt(i);
    if (cp === undefined) break;
    const ch = String.fromCodePoint(cp);
    const step = ch.length;

    // Skip whitespace and invisible zero-width / bidi / BOM formatting marks
    if (
      /^[\s\x0C\r\n\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]$/.test(ch)
    ) {
      i += step;
      continue;
    }

    let known = false;
    if (editorMode === 'braille') {
      // Unicode Braille (U+2800..U+28FF) or standard 6-dot BRF ASCII (32..95 or lowercase a..z)
      known =
        (cp >= 0x2800 && cp <= 0x28FF) ||
        (cp >= 32 && cp <= 95) ||
        (cp >= 97 && cp <= 122);
    } else {
      if (customSingleChars.has(ch)) {
        known = true;
      } else if (isCharKnownInBuiltInTable(ch, baseTableId)) {
        known = true;
      } else if (customMultiPrints.some(p => p.includes(ch) && norm.includes(p))) {
        known = true;
      }
    }

    if (!known) {
      const existing = found.get(ch);
      if (existing) {
        existing.count += 1;
      } else {
        const start = Math.max(0, i - 12);
        const end = Math.min(norm.length, i + step + 12);
        const snippet = norm.slice(start, end).replace(/\s+/g, ' ').trim();
        const hex = cp.toString(16).toUpperCase().padStart(4, '0');
        found.set(ch, {
          char: ch,
          codePoint: `U+${hex}`,
          count: 1,
          sampleContext: snippet
        });
      }
    }

    i += step;
  }

  return Array.from(found.values());
}

/**
 * Applies export-time character-to-Braille-ASCII overrides to a Direct Braille input string
 * before converting to ASCII BRF.
 */
export function applyDirectBrailleOverrides(
  directText: string,
  charOverrides: Record<string, string>
): string {
  if (!directText) return '';
  let out = '';
  for (const ch of directText) {
    if (charOverrides[ch]) {
      out += charOverrides[ch];
    } else {
      out += unicodeToAscii(ch);
    }
  }
  return out;
}

/**
 * Shared paired-bracket state across mixed Urdu / Arabic / English segments in a document
 * so Dots 2-3-5-6 ('7') always pairs cleanly into '(' and ')'.
 */
interface UrduBracketState {
  openParen: boolean;
}

/**
 * Back-translates English UEB Braille (Grade 1 or Grade 2) cleanly into English print text
 * without leaving the Urdu-table English indicator markers (,7 / 7').
 */
function backTranslateEnglishUeb(ascii: string, isGrade2: boolean): string {
  const REVERSE_WHOLE: Record<string, string> = {};
  if (isGrade2) {
    Object.entries(UEB_WHOLE_WORD_CONTRACTIONS).forEach(([w, b]) => {
      if (!REVERSE_WHOLE[b]) REVERSE_WHOLE[b] = w;
    });
  }

  const REVERSE_PART_ENGLISH: Record<string, string> = {
    '+': 'ing', '&': 'and', '=': 'for', '(': 'of', '!': 'the', ')': 'with',
    '*': 'ch', '%': 'sh', '?': 'th', ':': 'wh', '$': 'ed', ']': 'er',
    '\\': 'ou', '[': 'ow', '/': 'st', '>': 'ar', '<': 'gh', '5': 'en', '9': 'in'
  };

  let openDoubleQuote = false;
  let openParen = false;

  const decodeChunk = (raw: string): string => {
    const lower = raw.toLowerCase();
    let capMode: 'none' | 'first' | 'all' = 'none';
    let body = lower;
    let lead = '';
    let trail = '';

    // Peel UEB outer punctuation sequences before checking whole-word contractions
    while (body.length > 1) {
      if (body.startsWith('"<')) { lead += '('; body = body.slice(2); continue; }
      if (body.startsWith('.<')) { lead += '['; body = body.slice(2); continue; }
      if (body.startsWith('8')) { lead += '"'; openDoubleQuote = true; body = body.slice(1); continue; }
      if (body.startsWith('\'')) { lead += '\''; body = body.slice(1); continue; }
      break;
    }
    while (body.length > 1) {
      if (body.endsWith('">')) { trail = ')' + trail; body = body.slice(0, -2); continue; }
      if (body.endsWith('.>')) { trail = ']' + trail; body = body.slice(0, -2); continue; }
      if (body.endsWith('0') && (!isGrade2 || !REVERSE_WHOLE[body])) {
        trail = '"' + trail; openDoubleQuote = false; body = body.slice(0, -1); continue;
      }
      if (body.endsWith('1') && !isGrade2) { trail = ',' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('2') && (!isGrade2 || body.length > 1)) { trail = ';' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('3')) { trail = ':' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('4')) { trail = '.' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('6')) { trail = '!' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('8') && (!isGrade2 || body.length > 1)) { trail = '?' + trail; body = body.slice(0, -1); continue; }
      if (body.endsWith('\'')) { trail = '\'' + trail; body = body.slice(0, -1); continue; }
      break;
    }

    if (body.startsWith(',,')) {
      capMode = 'all';
      body = body.slice(2);
    } else if (body.startsWith(',') && body.length > 1 && body[1] !== '-') {
      capMode = 'first';
      body = body.slice(1);
    }

    if (isGrade2 && REVERSE_WHOLE[body]) {
      const w = REVERSE_WHOLE[body];
      const cased = capMode === 'all' ? w.toUpperCase() : capMode === 'first' ? w[0].toUpperCase() + w.slice(1) : w;
      return lead + cased + trail;
    }

    let out = '';
    let i = 0;
    let inNum = false;
    while (i < body.length) {
      const ch = body[i];
      const next = body[i + 1];

      if (ch === '#') {
        inNum = true;
        i++;
        while (i < body.length && /[a-j]/.test(body[i])) {
          const code = body[i].charCodeAt(0) - 97;
          out += code === 9 ? '0' : String(code + 1);
          i++;
        }
        continue;
      }

      if (ch === ';' && inNum && next && /[a-j]/.test(next)) {
        out += next;
        inNum = false;
        i += 2;
        continue;
      }
      inNum = false;

      if (ch === '"' && next === '<') { out += '('; i += 2; continue; }
      if (ch === '"' && next === '>') { out += ')'; i += 2; continue; }
      if (ch === '.' && next === '<') { out += '['; i += 2; continue; }
      if (ch === '.' && next === '>') { out += ']'; i += 2; continue; }
      if (ch === ',' && next === '-') { out += '—'; i += 2; continue; }
      if (ch === '_' && next === '/') { out += '/'; i += 2; continue; }
      if (ch === '_' && next === '*') { out += '\\'; i += 2; continue; }
      if (ch === '@' && next === 'a') { out += '@'; i += 2; continue; }
      if (ch === '@' && next === '&') { out += '&'; i += 2; continue; }
      if (ch === '@' && next === 's') { out += '$'; i += 2; continue; }
      if (ch === '"' && next === '9') { out += '*'; i += 2; continue; }
      if (ch === '"' && next === '6') { out += '+'; i += 2; continue; }
      if (ch === '"' && next === '7') { out += '='; i += 2; continue; }
      if (ch === '.' && next === '0') { out += '%'; i += 2; continue; }

      if (ch === '1') { out += ','; i++; continue; }
      if (ch === '2') { out += ';'; i++; continue; }
      if (ch === '3') { out += ':'; i++; continue; }
      if (ch === '4') { out += '.'; i++; continue; }
      if (ch === '6') { out += '!'; i++; continue; }
      if (ch === '7' && !isGrade2) {
        out += openParen ? ')' : '(';
        openParen = !openParen;
        i++;
        continue;
      }
      if (ch === '8') {
        out += !openDoubleQuote && i === 0 ? '"' : '?';
        if (i === 0) openDoubleQuote = true;
        i++;
        continue;
      }
      if (ch === '0' && !isGrade2) {
        out += '"';
        openDoubleQuote = false;
        i++;
        continue;
      }

      if (isGrade2 && REVERSE_PART_ENGLISH[ch]) {
        out += REVERSE_PART_ENGLISH[ch];
      } else {
        out += ch;
      }
      i++;
    }

    const cased =
      capMode === 'all'
        ? out.toUpperCase()
        : capMode === 'first' && out.length > 0
        ? out[0].toUpperCase() + out.slice(1)
        : out;
    return lead + cased + trail;
  };

  return ascii
    .split('\n')
    .map(line =>
      line
        .split(/(\s+)/)
        .map(tok => (/^\s+$/.test(tok) ? tok : decodeChunk(tok)))
        .join('')
    )
    .join('\n');
}

/**
 * Back-translates uncontracted Arabic Grade 1 Braille (as used inside Urdu Pakistan ;8...02 blocks)
 * cleanly into Arabic script without leaving indicator markers or == delimiters.
 */
function backTranslateArabicGrade1(ascii: string, bracketState: UrduBracketState): string {
  const REVERSE_ARABIC_LETTERS: Record<string, string> = {
    a: 'ا', '>': 'آ', '/': 'أ', '.': 'إ', '\\': 'ؤ', y: 'ئ', '\'': 'ء',
    b: 'ب', t: 'ت', '?': 'ث', j: 'ج', ':': 'ح', x: 'خ',
    d: 'د', '!': 'ذ', r: 'ر', z: 'ز', s: 'س', '%': 'ش',
    '&': 'ص', '$': 'ض', ')': 'ط', '=': 'ظ', '(': 'ع', '<': 'غ',
    f: 'ف', q: 'ق', k: 'ك', l: 'ل', m: 'م', n: 'ن',
    h: 'ه', w: 'و', i: 'ي', o: 'ى', '*': 'ة'
  };

  const REVERSE_ARABIC_VOWELS: Record<string, string> = {
    '1': 'َ', e: 'ِ', u: 'ُ', '2': 'ً', '5': 'ٌ', '9': 'ٍ', '3': 'ْ',
    '@': 'ٰ', '^': 'ٖ', '+': 'ٗ'
  };

  return ascii.split('\n').map(line => {
    const lower = line.toLowerCase();
    let out = '';
    let i = 0;

    while (i < lower.length) {
      const ch = lower[i];
      const next = lower[i + 1];
      const next2 = lower[i + 2];

      if (ch === ' ' || ch === '\t' || ch === '\r') {
        out += ch;
        i++;
        continue;
      }

      // Contiguous digits (# followed by a..j)
      if (ch === '#' && next && /[a-j]/.test(next)) {
        i++;
        while (i < lower.length && /[a-j]/.test(lower[i])) {
          const idx = lower[i].charCodeAt(0) - 97;
          out += idx === 9 ? '0' : String(idx + 1);
          i++;
        }
        continue;
      }

      // Brackets (Dots 2-3-5-6 -> '7')
      if (ch === '7') {
        out += bracketState.openParen ? ')' : '(';
        bracketState.openParen = !bracketState.openParen;
        i++;
        continue;
      }

      // Shadda (',' precedes the consonant in Unified Arabic Braille Grade 1)
      if (ch === ',' && next) {
        if (next === 'v') {
          out += 'لّا';
          i += 2;
          continue;
        }
        const shaddaLetter = REVERSE_ARABIC_LETTERS[next];
        if (shaddaLetter) {
          if (next2 === 'a' && lower[i + 3] === '2') {
            out += shaddaLetter + 'ّا';
            i += 4;
            continue;
          }
          if (next2 && REVERSE_ARABIC_VOWELS[next2]) {
            out += shaddaLetter + 'ّ' + REVERSE_ARABIC_VOWELS[next2];
            i += 3;
            continue;
          }
          out += shaddaLetter + 'ّ';
          i += 2;
          continue;
        }
      }

      // Alif + Zabar Tanween ('a2') -> اً
      if (ch === 'a' && next === '2') {
        out += 'اً';
        i += 2;
        continue;
      }

      // Lam-Alif ('v') -> لا
      if (ch === 'v') {
        out += 'لا';
        i++;
        continue;
      }

      // Arabic punctuation
      if (ch === '"' && next === '2') {
        out += '؛';
        i += 2;
        continue;
      }
      if (ch === '"') {
        out += '،';
        i++;
        continue;
      }
      if (ch === '8') {
        out += '؟';
        i++;
        continue;
      }
      if (ch === '4') {
        if (next === '4' && next2 === '4') {
          out += '…';
          i += 3;
          continue;
        }
        out += '۔';
        i++;
        continue;
      }

      if (REVERSE_ARABIC_LETTERS[ch]) {
        out += REVERSE_ARABIC_LETTERS[ch];
        i++;
        continue;
      }
      if (REVERSE_ARABIC_VOWELS[ch]) {
        out += REVERSE_ARABIC_VOWELS[ch];
        i++;
        continue;
      }

      out += line[i];
      i++;
    }

    return out;
  }).join('\n');
}

/**
 * Back-translates an Urdu-only Braille segment (Grade 1 or Grade 2) cleanly into Urdu script
 */
function backTranslateUrduSegment(ascii: string, isGrade2: boolean, bracketState: UrduBracketState): string {
  const REVERSE_URDU_LETTERS: Record<string, string> = {
    a: 'ا', '>': 'آ', b: 'ب', p: 'پ', t: 'ت', '[': 'ٹ', '?': 'ث',
    j: 'ج', c: 'چ', ':': 'ح', x: 'خ', d: 'د', '+': 'ڈ', '!': 'ذ',
    r: 'ر', ']': 'ڑ', z: 'ز', s: 'س', '%': 'ش', '&': 'ص', '$': 'ض',
    ')': 'ط', '=': 'ظ', '(': 'ع', '<': 'غ', f: 'ف', q: 'ق', k: 'ک',
    g: 'گ', l: 'ل', m: 'م', n: 'ن', ';': 'ں', w: 'و', h: 'ہ',
    '8': 'ھ', '\'': 'ء', i: 'ی', '/': 'ے', o: 'ى',
    '1': 'َ', e: 'ِ', u: 'ُ', '3': 'ْ', '@': 'ٰ'
  };

  const REVERSE_URDU_G2_WORDS: Record<string, string> = {};
  if (isGrade2) {
    // Load base words first so unaccented forms win on reverse lookup
    Object.entries(URDU_PK_G2_WORDS).forEach(([word, brf]) => {
      if (!REVERSE_URDU_G2_WORDS[brf]) REVERSE_URDU_G2_WORDS[brf] = word;
    });
    if (!REVERSE_URDU_G2_WORDS['"e']) REVERSE_URDU_G2_WORDS['"e'] = 'اس میں';
  }

  const reversePairsRaw: [string, string][] = isGrade2
    ? [
        ...URDU_PK_G2_PART_WORDS.map(([u, b]): [string, string] => [b, u]),
        ...URDU_PK_G2_SUFFIXES.map(([u, b]): [string, string] => [b, u]),
        ...URDU_PK_G2_PREFIXES.map(([u, b]): [string, string] => [b, u]),
        ['2', 'بھ'], ['6', 'پھ'], ['\\', 'تھ'], ['0', 'جھ'], ['*', 'چھ'], ['.', 'کھ']
      ]
    : [];
  const REVERSE_G2_PARTS: [string, string][] = reversePairsRaw.sort((a, b) => b[0].length - a[0].length);

  return ascii.split('\n').map(line => {
    const tokens = line.split(/(\s+)/);
    return tokens.map(tok => {
      if (/^\s+$/.test(tok)) return tok;
      const lower = tok.toLowerCase();

      // Numbers (# followed by a..j)
      if (/^#[a-j]+$/.test(lower)) {
        let num = '';
        for (const d of lower.slice(1)) {
          const idx = d.charCodeAt(0) - 97;
          num += idx === 9 ? '0' : String(idx + 1);
        }
        return num;
      }

      // Pakistan Urdu Braille Religious Signs (shared across Grade 1 & Grade 2 — checked BEFORE stripping trailing '4')
      const REVERSE_URDU_RELIGIOUS_SIGNS: Record<string, string> = {
        '&4': 'صلی اللہ علیہ وآلہ وسلم',
        '(4': 'علیہ السلام',
        'rg4': 'رضی اللہ تعالیٰ عنہ',
        'r:4': 'رحمتہ اللہ علیہ',
        ...(isGrade2
          ? {
              't(4': 'تعالیٰ',
              ':$4': 'حضرت'
            }
          : {})
      };
      if (REVERSE_URDU_RELIGIOUS_SIGNS[lower]) {
        return REVERSE_URDU_RELIGIOUS_SIGNS[lower];
      }
      if (lower.length > 2 && /[4812]/.test(lower[lower.length - 1])) {
        const baseRel = lower.slice(0, -1);
        if (REVERSE_URDU_RELIGIOUS_SIGNS[baseRel]) {
          const p = lower[lower.length - 1];
          const relTrail = p === '4' ? '۔' : p === '8' ? '؟' : p === '1' ? '،' : '؛';
          return REVERSE_URDU_RELIGIOUS_SIGNS[baseRel] + relTrail;
        }
      }

      // Strip leading/trailing bracket tokens (',7' -> '[', '7,' -> ']', '.7' -> '{', '7.' -> '}', '7' -> '(' / ')')
      // so whole-word contractions inside brackets like "(میں)" still decode cleanly!
      let core = lower;
      let lead = '';
      let trail = '';
      while (core.length > 0) {
        if (core.startsWith(',7')) {
          lead += '[';
          core = core.slice(2);
          continue;
        }
        if (core.startsWith('7,')) {
          lead += ']';
          core = core.slice(2);
          continue;
        }
        if (core.startsWith('.7')) {
          lead += '{';
          core = core.slice(2);
          continue;
        }
        if (core.startsWith('7.')) {
          lead += '}';
          core = core.slice(2);
          continue;
        }
        if (core[0] === '7') {
          lead += bracketState.openParen ? ')' : '(';
          bracketState.openParen = !bracketState.openParen;
          core = core.slice(1);
          continue;
        }
        break;
      }

      // Separate trailing punctuation & closing brackets
      while (core.length > 0) {
        if (core.endsWith('7,')) {
          trail = ']' + trail;
          core = core.slice(0, -2);
          continue;
        }
        if (core.endsWith('7.')) {
          trail = '}' + trail;
          core = core.slice(0, -2);
          continue;
        }
        if (core.endsWith('7')) {
          trail = (bracketState.openParen ? ')' : '(') + trail;
          bracketState.openParen = !bracketState.openParen;
          core = core.slice(0, -1);
          continue;
        }
        if (core.length > 1 && /[4812]/.test(core[core.length - 1])) {
          const p = core[core.length - 1];
          core = core.slice(0, -1);
          trail = (p === '4' ? '۔' : p === '8' ? '؟' : p === '1' ? '،' : '؛') + trail;
          continue;
        }
        break;
      }

      if (!core) return lead + trail;
      if (core === '4') return lead + '۔' + trail;
      if (core === '8') return lead + '؟' + trail;
      if (core === '1') return lead + '،' + trail;
      if (core === '2' && !isGrade2) return lead + '؛' + trail;

      if (isGrade2 && REVERSE_URDU_G2_WORDS[core]) {
        return lead + REVERSE_URDU_G2_WORDS[core] + trail;
      }

      let out = '';
      let i = 0;
      while (i < core.length) {
        const rem = core.slice(i);

        // Number block inline
        if (rem[0] === '#' && /^[a-j]+/.test(rem.slice(1))) {
          i++;
          while (i < core.length && /[a-j]/.test(core[i])) {
            const idx = core[i].charCodeAt(0) - 97;
            out += idx === 9 ? '0' : String(idx + 1);
            i++;
          }
          continue;
        }

        // Inline brackets inside a token
        if (rem.startsWith(',7')) {
          out += '[';
          i += 2;
          continue;
        }
        if (rem.startsWith('7,')) {
          out += ']';
          i += 2;
          continue;
        }
        if (rem.startsWith('.7')) {
          out += '{';
          i += 2;
          continue;
        }
        if (rem.startsWith('7.')) {
          out += '}';
          i += 2;
          continue;
        }
        if (rem[0] === '7') {
          out += bracketState.openParen ? ')' : '(';
          bracketState.openParen = !bracketState.openParen;
          i++;
          continue;
        }

        // Two-cell Urdu character ژ (Dot 5 + Dots 1-3-5-6 -> "z)
        if (rem.startsWith('"z')) {
          out += 'ژ';
          i += 2;
          continue;
        }

        // Word اللہ (Dots 1, 6, 1-2-3, 1-2-5 -> a,lh) in both Grade 1 & Grade 2
        if (rem.startsWith('a,lh')) {
          out += 'اللہ';
          i += 4;
          continue;
        }

        // Shadda (',' precedes consonant in ur-pk-g1/g2, except Dot-6 conjunctions handled above)
        if (rem[0] === ',' && rem[1] && REVERSE_URDU_LETTERS[rem[1]]) {
          out += REVERSE_URDU_LETTERS[rem[1]] + 'ّ';
          i += 2;
          continue;
        }

        let partHit = false;
        if (isGrade2) {
          for (const [brf, urdu] of REVERSE_G2_PARTS) {
            if (rem.startsWith(brf)) {
              out += urdu;
              i += brf.length;
              partHit = true;
              break;
            }
          }
        }
        if (partHit) continue;

        out += REVERSE_URDU_LETTERS[rem[0]] || rem[0];
        i++;
      }

      return lead + out + trail;
    }).join('');
  }).join('\n');
}

/**
 * Back-translates Urdu Pakistan Braille (Grade 1 or Grade 2):
 * - Arabic Grade 1 blocks wrapped in Dots 5-6, 2-3-6 (;8) ... Dots 3-5-6, 2-3 (02) -> clean Arabic script
 * - English blocks wrapped in Dots 6, 2-3-5-6 (,7) ... Dots 2-3-5-6, 3 (7') -> clean English UEB
 *   (Grade 1 in ur-pk-g1, Grade 2 in ur-pk-g2)
 * - Paired brackets (Dots 2-3-5-6 -> '7') -> '(' and ')' cleanly across segments
 */
function backTranslateUrdu(ascii: string, isGrade2: boolean): string {
  const bracketState: UrduBracketState = { openParen: false };
  if (!ascii.includes(';8') && !ascii.includes(',7')) {
    return backTranslateUrduSegment(ascii, isGrade2, bracketState);
  }

  const embeddedBlockRegex = /;8([\s\S]*?)02|,7([\s\S]*?)7'/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = embeddedBlockRegex.exec(ascii)) !== null) {
    if (match.index > lastIndex) {
      out += backTranslateUrduSegment(ascii.slice(lastIndex, match.index), isGrade2, bracketState);
    }
    if (match[1] !== undefined) {
      out += backTranslateArabicGrade1(match[1], bracketState);
    } else if (match[2] !== undefined) {
      // Preserve outer Urdu square brackets when input is "[English]" -> ",7,7...7'7,"
      let engBody = match[2];
      const hasOuterSquareClose = ascii.slice(match.index + match[0].length).startsWith('7,');
      if (engBody.startsWith(',7') && hasOuterSquareClose) {
        out += '[';
        engBody = engBody.slice(2);
      }
      out += backTranslateEnglishUeb(engBody, isGrade2);
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < ascii.length) {
    out += backTranslateUrduSegment(ascii.slice(lastIndex), isGrade2, bracketState);
  }

  return out;
}

/**
 * Back-translates Braille ASCII/Unicode into readable Print Text respecting the active Liblouis table
 */
export function backTranslateBrailleToText(brailleInput: string, tableId: LiblouisTableId = 'ur-pk-g2'): string {
  if (!brailleInput) return '';

  const hasUnicode = /[\u2800-\u28FF]/.test(brailleInput);
  const ascii = hasUnicode ? unicodeToAscii(brailleInput) : brailleInput;

  const resolvedBase = resolveEffectiveBaseTableId(tableId);
  const customRules = getRulesForTable(tableId);

  if (resolvedBase === 'none' && customRules.length > 0) {
    const revMap: [string, string][] = customRules
      .filter(r => r.ascii && r.print)
      .map((r): [string, string] => [r.ascii.toLowerCase(), r.print])
      .sort((a, b) => b[0].length - a[0].length);
    return ascii
      .split('\n')
      .map(line => {
        let out = '';
        let i = 0;
        const lower = line.toLowerCase();
        while (i < lower.length) {
          const rem = lower.slice(i);
          let hit = false;
          for (const [brf, pr] of revMap) {
            if (rem.startsWith(brf)) {
              out += pr;
              i += brf.length;
              hit = true;
              break;
            }
          }
          if (!hit) {
            out += line[i];
            i++;
          }
        }
        return out;
      })
      .join('\n');
  }

  const effectiveTableId: BuiltInLiblouisTableId = resolvedBase === 'none' ? 'en-ueb-g2' : resolvedBase;

  // Urdu back-translation (Pakistan G2 / Pakistan G1 / General Urdu)
  if (effectiveTableId === 'ur-pk-g2' || effectiveTableId === 'ur-pk-g1' || effectiveTableId === 'ur-g1') {
    return backTranslateUrdu(ascii, effectiveTableId === 'ur-pk-g2');
  }

  // Russian / Ukrainian / Greek / Arabic / Persian / Pashto / Sindhi / Hebrew / South Asian / Esperanto back-translation
  const scriptTables: Partial<Record<LiblouisTableId, Record<string, string>>> = {
    'ru-g1': RUSSIAN_BRAILLE,
    'uk-g1': UKRAINIAN_BRAILLE,
    'el-g1': GREEK_BRAILLE,
    'ar-g1': ARABIC_BRAILLE,
    'ar-g2': ARABIC_BRAILLE,
    'fa-g1': PERSIAN_BRAILLE,
    'ps-g1': PASHTO_BRAILLE,
    'sd-g1': SINDHI_BRAILLE,
    'he-g1': HEBREW_BRAILLE,
    'hi-g1': HINDI_BRAILLE,
    'mr-g1': HINDI_BRAILLE,
    'ne-g1': HINDI_BRAILLE,
    'pa-g1': PUNJABI_BRAILLE,
    'gu-g1': GUJARATI_BRAILLE,
    'ta-g1': TAMIL_BRAILLE,
    'te-g1': TELUGU_BRAILLE,
    'kn-g1': KANNADA_BRAILLE,
    'ml-g1': MALAYALAM_BRAILLE,
    'bn-g1': BENGALI_BRAILLE,
    'si-g1': SINHALA_BRAILLE,
    'eo-g1': ESPERANTO_SPECIAL,
  };
  const activeScriptMap = scriptTables[effectiveTableId];
  if (activeScriptMap) {
    const reverseMap: Record<string, string> = {};
    Object.entries(activeScriptMap).forEach(([orig, brf]) => {
      if (brf.length === 1 && !reverseMap[brf]) reverseMap[brf] = orig;
    });
    return ascii.split('\n').map(line => {
      let out = '';
      let i = 0;
      while (i < line.length) {
        const ch = line[i];
        if (ch === '#') {
          i++;
          while (i < line.length && /[a-jA-J]/.test(line[i])) {
            const idx = line[i].toLowerCase().charCodeAt(0) - 97;
            out += idx === 9 ? '0' : String(idx + 1);
            i++;
          }
          continue;
        }
        if (ch === ',' && line[i + 1]) {
          const nextL = line[i + 1].toLowerCase();
          if (effectiveTableId === 'ar-g1' && reverseMap[nextL]) {
            out += reverseMap[nextL] + 'ّ';
            i += 2;
            continue;
          }
          out += (reverseMap[nextL] || nextL).toUpperCase();
          i += 2;
          continue;
        }
        const lower = ch.toLowerCase();
        out += reverseMap[lower] || lower;
        i++;
      }
      return out;
    }).join('\n');
  }

  // Reverse contractions for English / Spanish / French / German / Portuguese
  const REVERSE_WHOLE: Record<string, string> = {};
  const isContractedEnglish =
    effectiveTableId === 'en-ueb-g2' || effectiveTableId === 'en-us-g2' || effectiveTableId === 'en-uk-g2';
  if (effectiveTableId.startsWith('es-')) {
    Object.entries(SPANISH_G2_WORDS).forEach(([w, b]) => { REVERSE_WHOLE[b] = w; });
  } else if (effectiveTableId.startsWith('fr-')) {
    Object.entries(FRENCH_G2_WORDS).forEach(([w, b]) => { REVERSE_WHOLE[b] = w; });
  } else if (effectiveTableId === 'de-g3') {
    Object.entries(GERMAN_G3_WORDS).forEach(([w, b]) => { REVERSE_WHOLE[b] = w; });
  } else if (effectiveTableId.startsWith('pt-')) {
    Object.entries(PORTUGUESE_G2_WORDS).forEach(([w, b]) => { REVERSE_WHOLE[b] = w; });
  } else if (isContractedEnglish) {
    Object.entries(UEB_WHOLE_WORD_CONTRACTIONS).forEach(([w, b]) => { REVERSE_WHOLE[b] = w; });
  }

  const REVERSE_PART_ENGLISH: Record<string, string> = {
    '+': 'ing', '&': 'and', '=': 'for', '(': 'of', '!': 'the', ')': 'with',
    '*': 'ch', '%': 'sh', '?': 'th', ':': 'wh', '$': 'ed', ']': 'er',
    '\\': 'ou', '[': 'ow', '/': 'st', '>': 'ar', '<': 'gh', '5': 'en', '9': 'in'
  };

  const lines = ascii.split('\n');
  const resultLines = lines.map(line =>
    line.split(/(\s+)/).map(tok => {
      if (/^\s+$/.test(tok)) return tok;
      if (tok === '\x0C') return '\n--- PAGE BREAK ---\n';
      const lowerTok = tok.toLowerCase();

      // Whole-word capitalization or contraction check
      let capMode: 'none' | 'first' | 'all' = 'none';
      let body = lowerTok;
      if (body.startsWith(',,')) {
        capMode = 'all';
        body = body.slice(2);
      } else if (body.startsWith(',') && body.length > 1) {
        capMode = 'first';
        body = body.slice(1);
      }

      if (REVERSE_WHOLE[body]) {
        const w = REVERSE_WHOLE[body];
        return capMode === 'all' ? w.toUpperCase() : capMode === 'first' ? w[0].toUpperCase() + w.slice(1) : w;
      }

      let lineOut = '';
      let i = 0;
      while (i < body.length) {
        const ch = body[i];
        if (ch === '#' && tableId !== 'computer-braille') {
          i++;
          while (i < body.length && /[a-j]/.test(body[i])) {
            const charCode = body[i].charCodeAt(0) - 97;
            lineOut += charCode === 9 ? '0' : (charCode + 1).toString();
            i++;
          }
          continue;
        }
        if (ch === '1') { lineOut += ','; i++; continue; }
        if (ch === '2') { lineOut += ';'; i++; continue; }
        if (ch === '3') { lineOut += ':'; i++; continue; }
        if (ch === '4') { lineOut += '.'; i++; continue; }
        if (ch === '6') { lineOut += '!'; i++; continue; }
        if (ch === '8') { lineOut += '?'; i++; continue; }

        if (isContractedEnglish && REVERSE_PART_ENGLISH[ch]) {
          lineOut += REVERSE_PART_ENGLISH[ch];
        } else {
          lineOut += ch;
        }
        i++;
      }

      if (capMode === 'all') return lineOut.toUpperCase();
      if (capMode === 'first' && lineOut.length > 0) return lineOut[0].toUpperCase() + lineOut.slice(1);
      return lineOut;
    }).join('')
  );

  return resultLines.join('\n');
}

/**
 * Helper to convert a North American ASCII Braille sequence (e.g. '">') into a readable dot-pattern label
 * such as "Dot 5 + Dots 3-4-5" for screen readers and charts.
 */
export function asciiToDotsLabel(asciiSeq: string): string {
  if (!asciiSeq) return 'Blank';
  return Array.from(asciiSeq)
    .map(ch => {
      if (ch === ' ') return 'Blank';
      const dots = maskToDotList(asciiCharToMask(ch));
      if (dots.length === 0) return 'Blank';
      return dots.length === 1 ? `Dot ${dots[0]}` : `Dots ${dots.join('-')}`;
    })
    .join(' + ');
}

/**
 * Provides table-aware cell description so Urdu & multilingual cells announce authentic letter names
 * rather than English ASCII letter guesses.
 */
export function describeCellForTable(charOrMask: string | number, tableId?: LiblouisTableId): string {
  const effectiveId = tableId ? resolveEffectiveBaseTableId(tableId) : undefined;
  if (!effectiveId || (!effectiveId.startsWith('ur-') && effectiveId !== 'ar-g1')) {
    return describeCell(charOrMask);
  }
  const mask = typeof charOrMask === 'number'
    ? (charOrMask & 0x3F)
    : asciiCharToMask(charOrMask);
  if (mask === 0) return 'Blank cell, space';
  const dots = maskToDotList(mask);
  const asciiLower = maskToAsciiChar(mask).toLowerCase();
  const urduLabel = URDU_CELL_LABELS[asciiLower];
  const dotsSpoken = dots.join(', ');
  if (urduLabel) {
    return `Dots ${dotsSpoken}. Urdu Braille: ${urduLabel}`;
  }
  return `Dots ${dotsSpoken}. Braille cell ${asciiLower}`;
}

export interface BrailleTranslationProgress {
  completedLines: number;
  totalLines: number;
  cellsProduced: number;
  percent: number;
}

/**
 * Chunked asynchronous Braille translator that yields between batches of lines so large
 * documents show real-time live progress without freezing or triggering browser reloads.
 */
export async function translateTextToAsciiBrailleAsync(
  text: string,
  tableId: LiblouisTableId = 'ur-pk-g2',
  onProgress?: (progress: BrailleTranslationProgress) => void,
  signal?: AbortSignal
): Promise<string> {
  if (!text) {
    onProgress?.({ completedLines: 0, totalLines: 0, cellsProduced: 0, percent: 100 });
    return '';
  }

  const lines = text.split(/\r?\n/);
  const totalLines = lines.length;
  // Adaptive batch size: smaller chunks for huge lines, faster batches for short lines
  const avgLineLen = text.length / Math.max(1, totalLines);
  const batchSize = avgLineLen > 400 ? 15 : avgLineLen > 120 ? 40 : 90;
  const outLines: string[] = new Array(totalLines);
  let cellsProduced = 0;

  const yieldTick = () =>
    new Promise<void>((resolve) => {
      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => setTimeout(resolve, 0));
      } else {
        setTimeout(resolve, 0);
      }
    });

  for (let start = 0; start < totalLines; start += batchSize) {
    if (signal?.aborted) {
      throw new Error('Translation cancelled by user.');
    }
    const end = Math.min(totalLines, start + batchSize);
    for (let idx = start; idx < end; idx++) {
      const translatedLine = translateTextToAsciiBraille(lines[idx], tableId);
      outLines[idx] = translatedLine;
      cellsProduced += translatedLine.length;
    }
    const percent = Math.min(100, Math.round((end / Math.max(1, totalLines)) * 100));
    onProgress?.({
      completedLines: end,
      totalLines,
      cellsProduced,
      percent
    });
    if (end < totalLines) {
      await yieldTick();
    }
  }

  return outLines.join('\n');
}
