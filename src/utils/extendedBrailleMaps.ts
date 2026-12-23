/**
 * Extended Global Liblouis Braille Character & Contraction Maps
 * Supports 40 additional international, regional Pakistani/Middle Eastern,
 * South/Southeast/East Asian, European/Eurasian, African, and Technical Braille tables
 * using North American Braille ASCII (ASCII 32..95).
 */

// ---------------------------------------------------------------------------
// 1. REGIONAL PAKISTANI & PERSO-ARABIC EXTENDED SCRIPTS
// ---------------------------------------------------------------------------

export const BALOCHI_EXTRA: Record<string, string> = {
  'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ں': ';', 'ے': '/',
  'پ': 'p', 'چ': 'c', 'ژ': 'j', 'گ': 'g', 'ک': 'k', 'ی': 'i', 'ھ': 'h', 'ہ': 'h',
  'ۆ': 'o', 'ێ': '/', 'ۂ': 'h\'', '۰': 'j', '۱': 'a', '۲': 'b', '۳': 'c',
  '۴': 'd', '۵': 'e', '۶': 'f', '۷': 'g', '۸': 'h', '۹': 'i'
};

export const SARAIKI_EXTRA: Record<string, string> = {
  'ٻ': '"b',  // Saraiki implosive bbe
  'ڄ': '"j',  // Saraiki implosive jje
  'ݙ': '"d',  // Saraiki implosive ddal
  'ڳ': '"g',  // Saraiki implosive gge
  'ݨ': '"n',  // Saraiki retroflex rnoon
  'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ں': ';', 'ے': '/'
};

export const KASHMIRI_EXTRA: Record<string, string> = {
  'ٲ': '>a',  // Alef with wavy hamza above
  'ٳ': '.a',  // Alef with wavy hamza below
  'ۆ': 'o',   // O vowel
  'ۄ': 'w',   // Waw with ring
  'ؠ': 'y',   // Kashmiri yeh
  'ێ': '/',   // Yeh with small v
  'ۍ': '/',   // Yeh with tail
  'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ں': ';', 'ے': '/',
  'پ': 'p', 'چ': 'c', 'ژ': 'j', 'گ': 'g', 'ک': 'k', 'ی': 'i', 'ھ': 'h', 'ہ': 'h'
};

export const KURDISH_SORANI_EXTRA: Record<string, string> = {
  'پ': 'p', 'چ': 'c', 'ژ': 'j', 'گ': 'g', 'ک': 'k', 'ڤ': 'v',
  'ڕ': ']',   // Rolled R (rreh)
  'ڵ': '_',   // Velar L (lam with small v)
  'ۆ': 'o',   // Sorani O
  'ێ': '/',   // Sorani E
  'ە': 'e',   // Sorani Ae (he)
  'ی': 'i', 'ى': 'i', 'ئ': '\'', 'و': 'w', 'وو': 'u',
  '٠': 'j', '١': 'a', '٢': 'b', '٣': 'c', '٤': 'd',
  '٥': 'e', '٦': 'f', '٧': 'g', '٨': 'h', '٩': 'i'
};

export const UYGHUR_EXTRA: Record<string, string> = {
  'ئ': '\'', 'ا': 'a', 'ە': 'e', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ج': 'j', 'چ': 'c',
  'خ': 'x', 'د': 'd', 'ر': 'r', 'ز': 'z', 'ژ': '0', 'س': 's', 'ش': '%', 'غ': '<',
  'ف': 'f', 'ق': 'q', 'ك': 'k', 'ک': 'k', 'گ': 'g', 'ڭ': '+', 'ل': 'l', 'م': 'm',
  'ن': 'n', 'ھ': 'h', 'ہ': 'h', 'و': 'o', 'ۇ': 'u', 'ۆ': '[', 'ۈ': '\\', 'ۋ': 'w',
  'ې': '/', 'ى': 'i', 'ی': 'i', 'ي': 'y'
};

// ---------------------------------------------------------------------------
// 2. SOUTH ASIAN BHARATI SCRIPTS (ODIA, ASSAMESE, SANSKRIT)
// ---------------------------------------------------------------------------

export const ASSAMESE_EXTRA: Record<string, string> = {
  'ৰ': 'r',   // Assamese Ra
  'ৱ': 'v',   // Assamese Wa
  '০': 'j', '১': 'a', '২': 'b', '৩': 'c', '৪': 'd',
  '৫': 'e', '৬': 'f', '৭': 'g', '৮': 'h', '৯': 'i'
};

export const SANSKRIT_EXTRA: Record<string, string> = {
  'ऽ': '@',   // Avagraha
  'ॐ': ',om', // Om
  'ॠ': '"r',  // Vocalic RR
  'ऌ': '"l',  // Vocalic L
  'ॡ': ';l',  // Vocalic LL
  '।': '4',   // Danda
  '॥': '44',  // Double Danda
  '०': 'j', '१': 'a', '२': 'b', '३': 'c', '४': 'd',
  '५': 'e', '६': 'f', '७': 'g', '८': 'h', '९': 'i'
};

export const ODIA_BRAILLE: Record<string, string> = {
  'ଅ': 'a', 'ଆ': '>', 'ଇ': 'i', 'ଈ': '9', 'ଉ': 'u', 'ଊ': '|',
  'ଋ': '"r', 'ଏ': 'e', 'ଐ': '/', 'ଓ': 'o', 'ଔ': '[',
  'ା': '>', 'ି': 'i', 'ୀ': '9', 'ୁ': 'u', 'ୂ': '|', 'ୃ': '"r',
  'େ': 'e', 'ୈ': '/', 'ୋ': 'o', 'ୌ': '[', '୍': '@',
  'ଂ': ';', 'ଃ': ',', 'ଁ': '\'',
  'କ': 'k', 'ଖ': '.', 'ଗ': 'g', 'ଘ': '<', 'ଙ': '+',
  'ଚ': 'c', 'ଛ': '*', 'ଜ': 'j', 'ଝ': '0', 'ଞ': '3',
  'ଟ': ')', 'ଠ': 'w', 'ଡ': '$', 'ଢ': '=', 'ଣ': '#',
  'ତ': 't', 'ଥ': '?', 'ଦ': 'd', 'ଧ': '!', 'ନ': 'n',
  'ପ': 'p', 'ଫ': '6', 'ବ': 'b', 'ଭ': '^', 'ମ': 'm',
  'ଯ': 'y', 'ୟ': 'y', 'ର': 'r', 'ଲ': 'l', 'ଳ': '_', 'ଵ': 'v', 'ୱ': 'v',
  'ଶ': '%', 'ଷ': '&', 'ସ': 's', 'ହ': 'h',
  '୦': 'j', '୧': 'a', '୨': 'b', '୩': 'c', '୪': 'd',
  '୫': 'e', '୬': 'f', '୭': 'g', '୮': 'h', '୯': 'i',
  '।': '4'
};

// ---------------------------------------------------------------------------
// 3. SOUTHEAST & EAST ASIAN SCRIPTS (THAI, BURMESE, KHMER, LAO, FILIPINO, MONGOLIAN)
// ---------------------------------------------------------------------------

export const THAI_BRAILLE: Record<string, string> = {
  'ก': 'g', 'ข': 'k', 'ค': 'k', 'ฆ': ',k', 'ง': ']',
  'จ': 'j', 'ฉ': 'c', 'ช': 'c', 'ซ': 'z', 'ฌ': ',c', 'ญ': ',y',
  'ฎ': ',d', 'ฏ': ',t', 'ฐ': ',?', 'ฑ': ',d', 'ฒ': ',d', 'ณ': ',n',
  'ด': 'd', 'ต': 't', 'ถ': '?', 'ท': '?', 'ธ': ',?', 'น': 'n',
  'บ': 'b', 'ป': 'p', 'ผ': '6', 'ฝ': 'f', 'พ': 'p', 'ฟ': 'f', 'ภ': ',p', 'ม': 'm',
  'ย': 'y', 'ร': 'r', 'ล': 'l', 'ว': 'w', 'ศ': ',s', 'ษ': ',s', 'ส': 's',
  'ห': 'h', 'ฬ': ',l', 'อ': 'o', 'ฮ': '\\',
  'ะ': 'a', 'ั': 'a', 'า': '>', 'ำ': 'am', 'ิ': 'i', 'ี': '9', 'ึ': '5', 'ื': '5',
  'ุ': 'u', 'ู': '|', 'เ': 'e', 'แ': '<', 'โ': 'o', 'ใ': '/', 'ไ': '/',
  '่': '2', '้': '3', '๊': '6', '๋': '7', '์': '@', 'ๆ': '2',
  '๐': 'j', '๑': 'a', '๒': 'b', '๓': 'c', '๔': 'd',
  '๕': 'e', '๖': 'f', '๗': 'g', '๘': 'h', '๙': 'i'
};

export const MYANMAR_BRAILLE: Record<string, string> = {
  'က': 'k', 'ခ': '.', 'ဂ': 'g', 'ဃ': '<', 'င': '+',
  'စ': 's', 'ဆ': '*', 'ဇ': 'z', 'ဈ': '0', 'ည': '3',
  'ဋ': ')', 'ဌ': 'w', 'ဍ': '$', 'ဎ': '=', 'ဏ': '#',
  'တ': 't', 'ထ': '?', 'ဒ': 'd', 'ဓ': '!', 'န': 'n',
  'ပ': 'p', 'ဖ': '6', 'ဗ': 'b', 'ဘ': '^', 'မ': 'm',
  'ယ': 'y', 'ရ': 'r', 'လ': 'l', 'ဝ': 'w', 'သ': '?',
  'ဟ': 'h', 'ဠ': '_', 'အ': 'a',
  'ာ': '>', 'ါ': '>', 'ိ': 'i', 'ီ': '9', 'ု': 'u', 'ူ': '|',
  'ေ': 'e', 'ဲ': '/', 'ံ': ';', '့': '\'', 'း': ':', '်': '@', 'ျ': 'y', 'ြ': 'r', 'ွ': 'w', 'ှ': 'h',
  '၊': '1', '။': '4',
  '၀': 'j', '၁': 'a', '၂': 'b', '၃': 'c', '၄': 'd',
  '၅': 'e', '၆': 'f', '၇': 'g', '၈': 'h', '၉': 'i'
};

export const KHMER_BRAILLE: Record<string, string> = {
  'ក': 'k', 'ខ': '.', 'គ': 'g', 'ឃ': '<', 'ង': '+',
  'ច': 'c', 'ឆ': '*', 'ជ': 'j', 'ឈ': '0', 'ញ': '3',
  'ដ': 'd', 'ឋ': 'w', 'ឌ': '$', 'ឍ': '=', 'ណ': '#',
  'ត': 't', 'ថ': '?', 'ទ': 't', 'ធ': '!', 'ន': 'n',
  'ប': 'b', 'ផ': 'p', 'ព': 'p', 'ភ': '^', 'ម': 'm',
  'យ': 'y', 'រ': 'r', 'ល': 'l', 'វ': 'v', 'ស': 's', 'ហ': 'h', 'ឡ': '_', 'អ': 'a',
  'ា': '>', 'ិ': 'i', 'ី': '9', 'ឹ': '5', 'ឺ': '5', 'ុ': 'u', 'ូ': '|',
  'ួ': 'w', 'ើ': 'e', 'ឿ': 'e', 'ៀ': 'i', 'េ': 'e', 'ែ': '<', 'ៃ': '/', 'ោ': 'o', 'ៅ': '[',
  'ំ': ';', 'ះ': ':', '់': '\'', '្': '@', '។': '4',
  '០': 'j', '១': 'a', '២': 'b', '៣': 'c', '៤': 'd',
  '៥': 'e', '៦': 'f', '៧': 'g', '៨': 'h', '៩': 'i'
};

export const LAO_BRAILLE: Record<string, string> = {
  'ກ': 'g', 'ຂ': 'k', 'ຄ': 'k', 'ງ': ']', 'ຈ': 'j', 'ສ': 's', 'ຊ': 'z',
  'ຍ': 'y', 'ດ': 'd', 'ຕ': 't', 'ຖ': '?', 'ທ': '?', 'ນ': 'n', 'ບ': 'b',
  'ປ': 'p', 'ຜ': '6', 'ຝ': 'f', 'ພ': 'p', 'ຟ': 'f', 'ມ': 'm', 'ຢ': 'y',
  'ຣ': 'r', 'ລ': 'l', 'ວ': 'w', 'ຫ': 'h', 'ອ': 'o', 'ຮ': '\\',
  'ະ': 'a', 'ັ': 'a', 'າ': '>', 'ຳ': 'am', 'ິ': 'i', 'ີ': '9', 'ຶ': '5', 'ື': '5',
  'ຸ': 'u', 'ູ': '|', 'ເ': 'e', 'ແ': '<', 'ໂ': 'o', 'ໃ': '/', 'ໄ': '/',
  '່': '2', '້': '3', '໊': '6', '໋': '7',
  '໐': 'j', '໑': 'a', '໒': 'b', '໓': 'c', '໔': 'd',
  '໕': 'e', '໖': 'f', '໗': 'g', '໘': 'h', '໙': 'i'
};

export const FILIPINO_SPECIAL: Record<string, string> = {
  'ñ': ']', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')'
};

export const FILIPINO_G2_WORDS: Record<string, string> = {
  'ang': '&', 'mga': 'm', 'ng': ']', 'sa': 's', 'na': 'n',
  'ay': 'y', 'at': 't', 'para': 'p', 'hindi': 'h', 'pero': 'pr',
  'ito': 'i', 'iyan': 'in', 'iyon': 'iy', 'ako': 'a', 'ikaw': 'k',
  'siya': 'sy', 'kami': 'km', 'tayo': 'ty', 'sila': 'sl', 'dahil': 'd',
  'kung': 'kg', 'may': 'my', 'wala': 'w', 'bawat': 'b', 'lahat': 'l'
};

export const MONGOLIAN_EXTRA: Record<string, string> = {
  'ө': '[', 'ү': '\\'
};

// ---------------------------------------------------------------------------
// 4. EUROPEAN & EURASIAN SCRIPTS
// ---------------------------------------------------------------------------

export const ALBANIAN_SPECIAL: Record<string, string> = {
  'ç': '&', 'ë': '$'
};

export const ARMENIAN_BRAILLE: Record<string, string> = {
  'ա': 'a', 'բ': 'b', 'գ': 'g', 'դ': 'd', 'ե': 'e', 'զ': 'z', 'է': '5',
  'ը': '6', 'թ': '?', 'ժ': '0', 'ի': 'i', 'լ': 'l', 'խ': 'x', 'ծ': 'c',
  'կ': 'k', 'հ': 'h', 'ձ': '2', 'ղ': '<', 'ճ': '*', 'մ': 'm', 'յ': 'y',
  'ն': 'n', 'շ': '%', 'ո': 'o', 'չ': '9', 'պ': 'p', 'ջ': 'j', 'ռ': ']',
  'ս': 's', 'վ': 'v', 'տ': 't', 'ր': 'r', 'ց': '3', 'ւ': 'w', 'փ': 'f',
  'ք': 'q', 'և': '&', 'օ': '[', 'ֆ': 'f', '։': '4', '՝': '1'
};

export const AZERBAIJANI_SPECIAL: Record<string, string> = {
  'ç': '&', 'ə': '>', 'ğ': '<', 'ı': '9', 'ö': '[', 'ş': '%', 'ü': '\\'
};

export const BASQUE_SPECIAL: Record<string, string> = {
  'ñ': ']', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')', 'ü': '\\'
};

export const BELARUSIAN_EXTRA: Record<string, string> = {
  'і': 'i', 'ў': '\\', '\'': '\''
};

export const CATALAN_SPECIAL: Record<string, string> = {
  'à': '(', 'é': '=', 'è': '!', 'í': '/', 'ï': ']', 'ó': '+', 'ò': ')',
  'ú': ')', 'ü': '\\', 'ç': '&', '·': '3'
};

export const CROATIAN_SPECIAL: Record<string, string> = {
  'č': '*', 'ć': '&', 'đ': '?', 'š': '%', 'ž': ':'
};

export const ESTONIAN_SPECIAL: Record<string, string> = {
  'ä': '>', 'ö': '[', 'õ': ']', 'ü': '\\', 'š': '%', 'ž': ':'
};

export const GEORGIAN_BRAILLE: Record<string, string> = {
  'ა': 'a', 'ბ': 'b', 'გ': 'g', 'დ': 'd', 'ე': 'e', 'ვ': 'v', 'ზ': 'z',
  'თ': '?', 'ი': 'i', 'კ': 'k', 'ლ': 'l', 'მ': 'm', 'ნ': 'n', 'ო': 'o',
  'პ': 'p', 'ჟ': '0', 'რ': 'r', 'ს': 's', 'ტ': 't', 'უ': 'u', 'ფ': 'f',
  'ქ': 'q', 'ღ': '<', 'ყ': ']', 'შ': '%', 'ჩ': '*', 'ც': 'c', 'ძ': '2',
  'წ': 'w', 'ჭ': '9', 'ხ': 'x', 'ჯ': 'j', 'ჰ': 'h'
};

export const ICELANDIC_SPECIAL: Record<string, string> = {
  'á': '*', 'ð': '?', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')', 'ý': '&',
  'þ': ':', 'æ': '>', 'ö': '['
};

export const KAZAKH_EXTRA: Record<string, string> = {
  'ә': '>', 'ғ': '<', 'қ': 'q', 'ң': ']', 'ө': '[', 'ұ': '(', 'ү': '\\', 'һ': 'h', 'і': 'i'
};

export const LATVIAN_SPECIAL: Record<string, string> = {
  'ā': '>', 'č': '*', 'ē': '=', 'ģ': '<', 'ī': '9', 'ķ': '(', 'ļ': '_',
  'ņ': ']', 'š': '%', 'ū': '|', 'ž': ':'
};

export const LITHUANIAN_SPECIAL: Record<string, string> = {
  'ą': '*', 'č': '%', 'ę': ':', 'ė': '=', 'į': '9', 'š': '?', 'ų': '\\', 'ū': '|', 'ž': '0'
};

export const SERBIAN_EXTRA: Record<string, string> = {
  'ђ': '?', 'ј': 'j', 'љ': '_', 'њ': ']', 'ћ': '&', 'џ': '0',
  'č': '*', 'ć': '&', 'đ': '?', 'š': '%', 'ž': ':'
};

export const SLOVAK_SPECIAL: Record<string, string> = {
  'á': '*', 'ä': '>', 'č': '%', 'ď': '?', 'é': '=', 'í': '/', 'ĺ': '_',
  'ľ': '(', 'ň': ']', 'ó': '+', 'ô': '[', 'ŕ': '<', 'š': ':', 'ť': ')',
  'ú': '|', 'ý': '&', 'ž': '!'
};

export const SLOVENIAN_SPECIAL: Record<string, string> = {
  'č': '*', 'š': '%', 'ž': ':'
};

// ---------------------------------------------------------------------------
// 5. AFRICAN SCRIPTS (AMHARIC/ETHIOPIC, HAUSA, YORUBA, SOMALI, ZULU, XHOSA)
// ---------------------------------------------------------------------------

// Ethiopic / Amharic 6-dot Braille: consonant base + vowel order (1..7)
const ETHIOPIC_CONSONANT_BASES: Record<number, string> = {
  0x1200: 'h',  // ሀ
  0x1208: 'l',  // ለ
  0x1210: 'h',  // ሐ
  0x1218: 'm',  // መ
  0x1220: 's',  // ሠ
  0x1228: 'r',  // ረ
  0x1230: 's',  // ሰ
  0x1238: '%',  // ሸ (sh)
  0x1240: 'q',  // ቀ
  0x1260: 'b',  // በ
  0x1268: 'v',  // ቨ
  0x1270: 't',  // ተ
  0x1278: '*',  // ቸ (ch)
  0x1280: 'x',  // ኀ
  0x1290: 'n',  // ነ
  0x1298: ']',  // ኘ (ny)
  0x12A0: 'a',  // አ
  0x12A8: 'k',  // ከ
  0x12B8: 'x',  // ኸ
  0x12C8: 'w',  // ወ
  0x12D0: '(',  // ዐ
  0x12D8: 'z',  // ዘ
  0x12E0: '0',  // ዠ (zh)
  0x12E8: 'y',  // የ
  0x12F0: 'd',  // ደ
  0x1300: 'j',  // ጀ
  0x1308: 'g',  // ገ
  0x1320: ')',  // ጠ (t')
  0x1328: '<',  // ጨ (ch')
  0x1330: '&',  // ጰ (p')
  0x1338: '!',  // ጸ (ts')
  0x1340: '!',  // ፀ (ts')
  0x1348: 'f',  // ፈ
  0x1350: 'p'   // ፐ
};

const ETHIOPIC_VOWEL_ORDERS = ['e', 'u', 'i', 'a', '=', '', 'o'];

export function translateEthiopicChar(ch: string): string | null {
  const code = ch.charCodeAt(0);
  if (ch === '።') return '4';   // Ethiopic full stop
  if (ch === '፣') return '1';   // Ethiopic comma
  if (ch === '፤') return '2';   // Ethiopic semicolon
  if (ch === '፡') return ' ';   // Wordspace
  if (ch === '፧') return '8';   // Question mark
  if (code >= 0x1369 && code <= 0x1371) {
    const d = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'][code - 0x1369];
    return '#' + d;
  }
  if (code >= 0x1200 && code <= 0x1357) {
    const base = code & ~0x7;
    const order = code & 0x7;
    const cons = ETHIOPIC_CONSONANT_BASES[base];
    if (cons && order < 7) {
      if (base === 0x12A0) {
        return ['a', 'u', 'i', '>', 'e', '5', 'o'][order];
      }
      return cons + ETHIOPIC_VOWEL_ORDERS[order];
    }
  }
  return null;
}

export const HAUSA_SPECIAL: Record<string, string> = {
  'ɓ': '"b', 'ɗ': '"d', 'ƙ': '"k', 'ƴ': '"y', '\'': '\''
};

export const YORUBA_SPECIAL: Record<string, string> = {
  'ẹ': '=', 'ọ': '[', 'ṣ': '%',
  'á': 'a', 'à': 'a', 'é': 'e', 'è': 'e', 'í': 'i', 'ì': 'i',
  'ó': 'o', 'ò': 'o', 'ú': 'u', 'ù': 'u', 'ń': 'n', 'ǹ': 'n'
};

// ---------------------------------------------------------------------------
// 6. TECHNICAL & CLASSICAL STANDARDS (LATIN, MARBURG MATH)
// ---------------------------------------------------------------------------

export const LATIN_SPECIAL: Record<string, string> = {
  'ā': '>a', 'ē': '>e', 'ī': '>i', 'ō': '>o', 'ū': '>u',
  'æ': '>', 'œ': '[', 'ë': '$', 'ï': ']'
};

export const MARBURG_MATH_SYMBOLS: Record<string, string> = {
  '+': '6', '-': '-', '×': '*', '÷': ':', '=': '7',
  '<': '5', '>': 'o', '≤': '57', '≥': 'o7', '≠': '@7',
  '(': '(', ')': ')', '[': '.(', ']': '.)', '{': ',(', '}': ',)',
  '^': '>', '√': '>', '%': '#0', '°': '4j', 'π': '.p',
  '∞': '=', '±': '6-', '∑': '.s', '∫': '!', '/': '/'
};

// ---------------------------------------------------------------------------
// 7. ADDITIONAL GLOBAL, CONTRACTED & SCIENTIFIC BRAILLE MAPS (+35 TABLES)
// ---------------------------------------------------------------------------

// African Contracted & Regional Maps
export const AFRIKAANS_G2_WORDS: Record<string, string> = {
  'die': 'd', 'en': '&', 'van': 'v', 'in': '9', 'nie': 'n',
  'is': 'i', 'het': 'h', 'vir': 'f', 'met': 'm', 'op': 'o',
  'te': 't', 'wat': 'w', 'dat': 'dt', 'maar': 'mr', 'om': '(',
  'ook': 'k', 'uit': 'u', 'by': 'b', 'aan': '>', 'kan': 'kn',
  'sal': 's', 'word': 'wd', 'wees': 'ws', 'hulle': 'hl', 'ons': 'os'
};

export const IGBO_SPECIAL: Record<string, string> = {
  'ị': '9', 'ọ': '[', 'ụ': '\\', 'ṅ': ']',
  'á': 'a', 'à': 'a', 'é': 'e', 'è': 'e', 'í': 'i', 'ì': 'i',
  'ó': 'o', 'ò': 'o', 'ú': 'u', 'ù': 'u'
};

// Asian & Pacific Maps (Tibetan / Dzongkha, Bopomofo, Hawaiian, Māori, Sindhi Devanagari)
export const TIBETAN_BRAILLE: Record<string, string> = {
  'ཀ': 'k', 'ཁ': '.', 'ག': 'g', 'ང': '+', 'ཅ': 'c', 'ཆ': '*', 'ཇ': 'j', 'ཉ': '3',
  'ཏ': 't', 'ཐ': '?', 'ད': 'd', 'ན': 'n', 'པ': 'p', 'ཕ': '6', 'བ': 'b', 'མ': 'm',
  'ཙ': '!', 'ཚ': '$', 'ཛ': 'z', 'ཝ': 'w', 'ཞ': '0', 'ཟ': 'z', 'འ': '\'', 'ཡ': 'y',
  'ར': 'r', 'ལ': 'l', 'ཤ': '%', 'ས': 's', 'ཧ': 'h', 'ཨ': 'a',
  'ི': 'i', 'ུ': 'u', 'ེ': 'e', 'ོ': 'o', '་': ' ', '།': '4', '༎': '44',
  '༠': 'j', '༡': 'a', '༢': 'b', '༣': 'c', '༤': 'd',
  '༥': 'e', '༦': 'f', '༧': 'g', '༨': 'h', '༩': 'i'
};

export const BOPOMOFO_BRAILLE: Record<string, string> = {
  'ㄅ': 'b', 'ㄆ': 'p', 'ㄇ': 'm', 'ㄈ': 'f', 'ㄉ': 'd', 'ㄊ': 't', 'ㄋ': 'n', 'ㄌ': 'l',
  'ㄍ': 'g', 'ㄎ': 'k', 'ㄏ': 'h', 'ㄐ': 'j', 'ㄑ': 'q', 'ㄒ': 'x',
  'ㄓ': '!', 'ㄔ': '*', 'ㄕ': '%', 'ㄖ': 'r', 'ㄗ': 'z', 'ㄘ': 'c', 'ㄙ': 's',
  'ㄧ': 'i', 'ㄨ': 'u', 'ㄩ': '\\',
  'ㄚ': 'a', 'ㄛ': 'o', 'ㄜ': 'e', 'ㄝ': '=', 'ㄞ': '/', 'ㄟ': '9', 'ㄠ': '[', 'ㄡ': '(',
  'ㄢ': '&', 'ㄣ': '5', 'ㄤ': '>', 'ㄥ': '+', 'ㄦ': ']',
  'ˊ': '2', 'ˇ': '3', 'ˋ': '6', '˙': '1'
};

export const HAWAIIAN_SPECIAL: Record<string, string> = {
  'ā': '>a', 'ē': '>e', 'ī': '>i', 'ō': '>o', 'ū': '>u',
  'ʻ': '\'', '‘': '\'', '\'': '\''
};

export const MAORI_SPECIAL: Record<string, string> = {
  'ā': '>a', 'ē': '>e', 'ī': '>i', 'ō': '>o', 'ū': '>u'
};

// European Contracted & Regional Maps
export const WELSH_G2_WORDS: Record<string, string> = {
  'yn': 'y', 'yr': 'r', 'ar': '>', 'am': 'm', 'ac': 'a', 'ag': 'g',
  'bod': 'b', 'gan': 'gn', 'heb': 'h', 'hyd': 'hd', 'i': 'i', 'mae': 'me',
  'nad': 'nd', 'neu': 'n', 'ond': 'o', 'pan': 'p', 'pob': 'pb', 'rhag': 'rh',
  'wedi': 'w', 'wrth': 'w?'
};

export const DANISH_G2_WORDS: Record<string, string> = {
  'og': '&', 'er': ']', 'det': 'd', 'at': 'a', 'en': '5', 'et': 'e',
  'ikke': 'i', 'som': 's', 'til': 't', 'for': '=', 'med': 'm', 'af': 'f',
  'på': 'p', 'har': 'h', 'var': 'v', 'men': 'mn', 'kan': 'k', 'vil': 'l',
  'skal': 'sk', 'fra': 'fr', 'om': 'o', 'der': 'dr', 'ved': 'vd'
};

export const NORWEGIAN_G2_WORDS: Record<string, string> = {
  'og': '&', 'er': ']', 'det': 'd', 'at': 'a', 'en': '5', 'et': 'e',
  'ikke': 'i', 'som': 's', 'til': 't', 'for': '=', 'med': 'm', 'av': 'v',
  'på': 'p', 'har': 'h', 'var': 'vr', 'men': 'mn', 'kan': 'k', 'vil': 'l',
  'skal': 'sk', 'fra': 'fr', 'om': 'o', 'den': 'dn', 'ved': 'vd'
};

export const SWEDISH_G2_WORDS: Record<string, string> = {
  'och': '&', 'är': '>', 'det': 'd', 'att': 'a', 'en': '5', 'ett': 'e',
  'inte': 'i', 'som': 's', 'till': 't', 'för': '=', 'med': 'm', 'av': 'v',
  'på': 'p', 'har': 'h', 'var': 'vr', 'men': 'mn', 'kan': 'k', 'vill': 'l',
  'ska': 'sk', 'från': 'fr', 'om': 'o', 'den': 'dn', 'vid': 'vd'
};

export const SCOTTISH_GAELIC_SPECIAL: Record<string, string> = {
  'à': '(', 'è': '!', 'ì': '/', 'ò': '+', 'ù': ')'
};

export const GALICIAN_SPECIAL: Record<string, string> = {
  'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')', 'ñ': ']', 'ü': '\\', 'ç': '&'
};

export const KYRGYZ_EXTRA: Record<string, string> = {
  'ө': '[', 'ү': '\\', 'ң': ']'
};

export const MACEDONIAN_EXTRA: Record<string, string> = {
  'ѓ': '<', 'ѕ': '2', 'ј': 'j', 'љ': '_', 'њ': ']', 'ќ': '?', 'џ': '0'
};

export const MALTESE_SPECIAL: Record<string, string> = {
  'ċ': '*', 'ġ': '<', 'ħ': ':', 'ż': '!', 'à': '(', 'è': '!', 'ì': '/', 'ò': '+', 'ù': ')'
};

export const UZBEK_SPECIAL: Record<string, string> = {
  'ʻ': '\'', '‘': '\'', '\'': '\''
};

// Middle Eastern & Perso-Arabic Extended Maps
export const DHIVEHI_THAANA_BRAILLE: Record<string, string> = {
  'ހ': 'h', 'ށ': '%', 'ނ': 'n', 'ރ': 'r', 'ބ': 'b', 'ޅ': '_', 'ކ': 'k', 'އ': 'a',
  'ވ': 'v', 'މ': 'm', 'ފ': 'f', 'ދ': 'd', 'ތ': 't', 'ލ': 'l', 'ގ': 'g', 'ޏ': ']',
  'ސ': 's', 'ޑ': '+', 'ޒ': 'z', 'ޓ': '[', 'ޔ': 'y', 'ޕ': 'p', 'ޖ': 'j', 'ޗ': 'c',
  'ަ': '1', 'ާ': '>', 'ި': 'i', 'ީ': '9', 'ު': 'u', 'ޫ': '|',
  'ެ': 'e', 'ޭ': '/', 'ޮ': 'o', 'ޯ': '(', 'ް': '3'
};

export const KURDISH_KURMANJI_SPECIAL: Record<string, string> = {
  'ç': '&', 'ê': '<', 'î': '%', 'ş': ':', 'û': '\\'
};

export const PUNJABI_SHAHMUKHI_EXTRA: Record<string, string> = {
  'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ں': ';', 'ے': '/', 'ݨ': '"n',
  'پ': 'p', 'چ': 'c', 'ژ': '"z', 'گ': 'g', 'ک': 'k', 'ی': 'i', 'ھ': '8', 'ہ': 'h',
  '۰': 'j', '۱': 'a', '۲': 'b', '۳': 'c', '۴': 'd',
  '۵': 'e', '۶': 'f', '۷': 'g', '۸': 'h', '۹': 'i'
};

export const PERSIAN_G2_WORDS: Record<string, string> = {
  'است': 's', 'در': 'd', 'به': 'b', 'از': 'z', 'که': 'k',
  'این': '9', 'آن': '>', 'را': 'r', 'با': 'ba', 'برای': 'br',
  'می': 'm', 'بود': 'bd', 'شد': '%d', 'هم': 'hm', 'یک': 'y',
  'خود': 'xd', 'بر': 'b', 'تا': 't', 'ولی': 'w', 'اما': 'am',
  'نیز': 'nz', 'اگر': 'ag', 'چون': 'cn', 'هر': 'hr', 'همه': 'he'
};

// Technical & Classical Maps (Ancient Polytonic Greek & UEB Chemistry)
export const POLYTONIC_GREEK_EXTRA: Record<string, string> = {
  'ἀ': 'a', 'ἁ': 'ha', 'ἂ': 'a', 'ἃ': 'ha', 'ἄ': 'a', 'ἅ': 'ha', 'ᾶ': 'a',
  'ἐ': 'e', 'ἑ': 'he', 'ἔ': 'e', 'ἕ': 'he',
  'ἠ': ':', 'ἡ': 'h:', 'ἤ': ':', 'ἥ': 'h:', 'ῆ': ':',
  'ἰ': 'i', 'ἱ': 'hi', 'ἴ': 'i', 'ἵ': 'hi', 'ῖ': 'i',
  'ὀ': 'o', 'ὁ': 'ho', 'ὄ': 'o', 'ὅ': 'ho',
  'ὐ': 'u', 'ὑ': 'hu', 'ὔ': 'u', 'ὕ': 'hu', 'ῦ': 'u',
  'ὠ': 'w', 'ὡ': 'hw', 'ὤ': 'w', 'ὥ': 'hw', 'ῶ': 'w',
  'ᾳ': 'a\'', 'ῃ': ':\'', 'ῳ': 'w\'', 'ῥ': 'hr', 'ῤ': 'r'
};

export const UEB_CHEM_SYMBOLS: Record<string, string> = {
  '→': '\\o', '⇌': '\\oo', '⇄': '\\oo', '↑': '\\^', '↓': '\\_',
  '⁺': ';9', '⁻': ';5', '⁰': ';#j', '¹': ';#a', '²': ';#b', '³': ';#c',
  '⁴': ';#d', '⁵': ';#e', '⁶': ';#f', '⁷': ';#g', '⁸': ';#h', '⁹': ';#i',
  '₀': '5#j', '₁': '5#a', '₂': '5#b', '₃': '5#c', '₄': '5#d',
  '₅': '5#e', '₆': '5#f', '₇': '5#g', '₈': '5#h', '₉': '5#i',
  'Δ': '.d', '°': '^j', '±': '"6-', '·': '"4', '×': '"8', '=': '"7', '+': '"6', '-': '-'
};

// ============================================================================
// ADDITIONAL 30 GLOBAL BRAILLE TABLES (140 -> 170)
// ============================================================================

// African Extended Maps (Akan/Twi, Bambara, Setswana/Shona/Luganda)
export const AKAN_SPECIAL: Record<string, string> = {
  'ɛ': '&', 'ɔ': '(', 'á': '(', 'à': '(', 'é': '=', 'è': '!', 'í': '/', 'ó': '+', 'ú': ')'
};

export const BAMBARA_SPECIAL: Record<string, string> = {
  'ɛ': '&', 'ɔ': '(', 'ɲ': ']', 'ŋ': ']', 'à': '(', 'è': '!', 'é': '=', 'ì': '/', 'ò': '+', 'ù': ')'
};

export const SETSWANA_SPECIAL: Record<string, string> = {
  'ê': '<', 'ô': '?', 'š': '%'
};

// Pacific & Asian Extended Maps (Samoan, Tongan, Fijian, Sundanese)
export const POLYNESIAN_SPECIAL: Record<string, string> = {
  'ā': '>', 'ē': '/', 'ī': '9', 'ō': '+', 'ū': '\\', 'ʻ': '\'', '‘': '\''
};

export const SUNDANESE_SPECIAL: Record<string, string> = {
  'é': '='
};

// European Extended & Grade 2 Maps (Breton, Corsican, Faroese, Frisian, Luxembourgish, Italian G2, Dutch G2, Polish G2, Tajik)
export const BRETON_SPECIAL: Record<string, string> = {
  'à': '(', 'â': '*', 'ê': '<', 'é': '=', 'è': '!', 'î': '%', 'ï': ']', 'ô': '?', 'ù': ')', 'û': ':', 'ü': '\\', 'ñ': ']', 'ç': '&'
};

export const CORSICAN_SPECIAL: Record<string, string> = {
  'à': '(', 'è': '!', 'é': '=', 'ì': '/', 'ò': '+', 'ù': ')', 'î': '%', 'ô': '?'
};

export const FAROESE_SPECIAL: Record<string, string> = {
  'á': '(', 'ð': '?', 'í': '/', 'ó': '+', 'ú': ')', 'ý': '&', 'æ': '>', 'ø': '['
};

export const FRISIAN_SPECIAL: Record<string, string> = {
  'â': '*', 'ê': '<', 'î': '%', 'ô': '?', 'û': ':', 'ú': ')', 'é': '=', 'è': '!', 'ë': '$', 'ï': ']', 'ö': '[', 'ü': '\\'
};

export const LUXEMBOURGISH_SPECIAL: Record<string, string> = {
  'ä': '>', 'ë': '$', 'é': '=', 'ö': '[', 'ü': '\\', 'ß': '!'
};

export const ITALIAN_G2_WORDS: Record<string, string> = {
  'che': '*', 'per': 'p', 'con': 'c', 'non': 'n', 'una': 'u', 'del': 'd',
  'della': 'dl', 'gli': 'g', 'nel': 'nl', 'nella': 'nla', 'sono': 's',
  'come': 'cm', 'anche': 'a*', 'più': 'p)', 'tutto': 'tt', 'questo': 'q',
  'questa': 'qa', 'essere': 'es', 'avere': 'av', 'fatto': 'ft', 'molto': 'ml',
  'sempre': 'sm', 'quando': 'qn', 'perché': 'p*'
};

export const DUTCH_G2_WORDS: Record<string, string> = {
  'de': 'd', 'het': 'h', 'een': '5', 'van': 'v', 'en': '&', 'in': '9',
  'op': 'o', 'te': 't', 'dat': 'dt', 'die': 'di', 'niet': 'n', 'met': 'm',
  'voor': '=', 'zijn': 'z', 'maar': 'mr', 'ook': 'ok', 'als': 'a', 'aan': 'an',
  'door': 'dr', 'over': 'ov', 'worden': 'wd', 'hebben': 'hb', 'kunnen': 'kn'
};

export const POLISH_G2_WORDS: Record<string, string> = {
  'się': 's', 'nie': 'n', 'jest': 'j', 'że': '!', 'na': 'a', 'do': 'd',
  'to': 't', 'jak': 'k', 'ale': 'l', 'oraz': 'o', 'przez': 'p', 'tylko': 'tl',
  'może': 'm', 'bardzo': 'bd', 'który': 'kt', 'która': 'ka', 'które': 'ke',
  'wszystko': 'w', 'będzie': 'b', 'przed': 'pd', 'między': 'md'
};

export const TAJIK_EXTRA: Record<string, string> = {
  'ғ': '<', 'ӣ': '9', 'қ': 'q', 'ӯ': '\\', 'ҳ': ':', 'ҷ': 'j'
};

// Middle Eastern & Pakistani Extended Maps (Arabic Quranic Harakaat, Brahui, Hindko)
export const ARABIC_QURAN_EXTRA: Record<string, string> = {
  'ٰ': '@',   // Superscript Alef (Alif Khanjariyah)
  'ٱ': 'a',   // Alef Wasla
  'ۥ': 'w',   // Small Waw
  'ۦ': 'i',   // Small Yeh
  'ۖ': '"4',  // Waqf Sallaa (صلى)
  'ۗ': '"6',  // Waqf Qalaa (قلى)
  'ۘ': '"m',  // Waqf Lazim (م)
  'ۙ': '"l',  // Laa Waqf (لا)
  'ۚ': '"j',  // Waqf Jaiz (ج)
  'ۛ': '"3',  // Mu'anaqah (Three dots)
  'ۜ': '"s',  // Small High Seen
  '۝': '"#',  // End of Ayah sign
  '۞': '"=',  // Rub el Hizb
  '۟': '3',   // Small High Rounded Zero
  'ۤ': '\''   // Small High Madda
};

export const BRAHUI_EXTRA: Record<string, string> = {
  'ڷ': '_l', 'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ں': ';', 'ے': '/', 'پ': 'p', 'چ': 'c', 'ژ': '"z', 'گ': 'g', 'ک': 'k', 'ی': 'i', 'ھ': '8', 'ہ': 'h'
};

export const HINDKO_EXTRA: Record<string, string> = {
  'ٹ': '[', 'ڈ': '+', 'ڑ': ']', 'ݨ': '"n', 'ں': ';', 'ے': '/', 'پ': 'p', 'چ': 'c', 'ژ': '"z', 'گ': 'g', 'ک': 'k', 'ی': 'i', 'ھ': '8', 'ہ': 'h'
};

// Technical Math & Chemistry Extended Maps (French Math, UK/BAUK Math, Nemeth Chemistry)
export const FRENCH_MATH_SYMBOLS: Record<string, string> = {
  '+': '6', '-': '-', '×': '8', '÷': '4', '=': '7', '<': '5', '>': 'o',
  '≤': '57', '≥': 'o7', '≠': '@7', '±': '6-', '(': '(', ')': ')',
  '[': '(6', ']': '3)', '^': '^', '√': '>', 'π': '@p', '∞': '=l',
  '∑': '@s', '∫': '!', '%': '4p', '°': '^j', '/': '/',
  'α': '@a', 'β': '@b', 'γ': '@g', 'δ': '@d', 'θ': '@?', 'λ': '@l',
  'μ': '@m', 'σ': '@s', 'φ': '@f', 'ω': '@w', 'Δ': '@,d', 'Σ': '@,s', 'Ω': '@,w'
};

export const UK_MATH_SYMBOLS: Record<string, string> = {
  '+': '6', '-': '-', '×': '8', '÷': '4', '=': '7', '<': '"<', '>': '">',
  '≤': '"<7', '≥': '">7', '≠': '/7', '±': '6-', '(': '(', ')': ')',
  '[': '(6', ']': '3)', '^': '^', '√': '>', 'π': ';p', '∞': '=l',
  '∑': ';s', '∫': '!', '%': '40', '°': '^j', '/': '/',
  'α': ';a', 'β': ';b', 'γ': ';g', 'δ': ';d', 'θ': ';?', 'λ': ';l',
  'μ': ';m', 'σ': ';s', 'φ': ';f', 'ω': ';w', 'Δ': ';,d', 'Σ': ';,s', 'Ω': ';,w'
};

// African Extended Character Maps (Ewe, Fula, Kikuyu, Lingala, Northern Sotho / Sepedi, Wolof)
export const EWE_SPECIAL: Record<string, string> = {
  'ɖ': ']', 'ɛ': '<', 'ƒ': '$', 'ɣ': '[', 'ŋ': '}', 'ɔ': '{', 'ʋ': '\\',
  'ã': '*', 'ẽ': ':', 'ĩ': '9', 'õ': '?', 'ũ': ')'
};

export const FULA_SPECIAL: Record<string, string> = {
  'ɓ': '^b', 'ɗ': '^d', 'ƴ': '^y', 'ŋ': ']', 'ñ': '\\', 'ɲ': '\\'
};

export const KIKUYU_SPECIAL: Record<string, string> = {
  'ĩ': '9', 'ũ': '\\'
};

export const LINGALA_SPECIAL: Record<string, string> = {
  'ɛ': '<', 'ɔ': '{', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')',
  'â': '*', 'ê': ':', 'î': '%', 'ô': '?', 'û': '\\', 'ě': '!'
};

export const SEPEDI_SPECIAL: Record<string, string> = {
  'š': '%', 'ê': ':', 'ô': '?'
};

export const WOLOF_SPECIAL: Record<string, string> = {
  'à': '(', 'é': '=', 'ë': '$', 'ñ': ']', 'ó': '+', 'ŋ': '}'
};

// Americas & European Extended Character Maps
export const AYMARA_SPECIAL: Record<string, string> = {
  'ä': '>', 'ï': '[', 'ü': '\\', 'ñ': ']', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')'
};

export const GUARANI_SPECIAL: Record<string, string> = {
  'ã': '*', 'ẽ': ':', 'ĩ': '9', 'õ': '?', 'ũ': ')', 'ỹ': '$', 'g̃': ']',
  'ñ': ']', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': '\\', 'ý': '&', 'ʼ': '\''
};

export const HAITIAN_SPECIAL: Record<string, string> = {
  'à': '(', 'è': '!', 'ò': '+', 'é': '=', 'ù': ')'
};

export const OCCITAN_SPECIAL: Record<string, string> = {
  'à': '(', 'á': '*', 'è': '!', 'é': '=', 'í': '/', 'ï': '[',
  'ò': '+', 'ó': '?', 'ú': ')', 'ü': '\\', 'ç': '&', '·': '.'
};

export const PAPIAMENTO_SPECIAL: Record<string, string> = {
  'á': '(', 'é': '=', 'è': '!', 'í': '/', 'ó': '+', 'ò': '?',
  'ú': ')', 'ù': '*', 'ü': '\\', 'ñ': ']', 'ç': '&'
};

export const QUECHUA_SPECIAL: Record<string, string> = {
  'ñ': ']', 'á': '(', 'é': '=', 'í': '/', 'ó': '+', 'ú': ')', 'ü': '\\', 'ʼ': '\''
};

export const ROMANSH_SPECIAL: Record<string, string> = {
  'à': '(', 'ä': '>', 'è': '!', 'é': '=', 'ì': '/', 'ò': '+', 'ö': '[', 'ù': ')', 'ü': '\\'
};

export const TURKMEN_SPECIAL: Record<string, string> = {
  'ä': '>', 'ç': '&', 'ň': ']', 'ö': '[', 'ş': '%', 'ü': '\\', 'ý': '(', 'ž': '!'
};

// Eurasian Cyrillic Extended Character Maps (Abkhaz, Bashkir, Chuvash, Tatar)
export const ABKHAZ_EXTRA: Record<string, string> = {
  'ҕ': '<', 'ӷ': '<', 'җ': 'j', 'ҙ': 'z', 'қ': 'q', 'ҟ': '^k', 'ҧ': '^p',
  'ԥ': '^p', 'ҫ': '$', 'ҭ': '^t', 'ҳ': ':', 'ҵ': '^c', 'ҷ': '*', 'ҽ': '^e', 'ҿ': '&', 'ҩ': 'w', 'џ': ']'
};

export const BASHKIR_EXTRA: Record<string, string> = {
  'ә': '>', 'ө': '[', 'ү': '\\', 'ғ': '<', 'ҡ': 'q', 'ң': ']', 'ҙ': '?', 'ҫ': '$', 'һ': ':'
};

export const CHUVASH_EXTRA: Record<string, string> = {
  'ӑ': '>', 'ӗ': ':', 'ҫ': '$', 'ӳ': '\\'
};

export const TATAR_EXTRA: Record<string, string> = {
  'ә': '>', 'ө': '[', 'ү': '\\', 'җ': 'j', 'ң': ']', 'һ': ':'
};

// Cherokee Syllabary Braille (Unicode U+13A0–U+13F4 phonetic Braille cells)
export const CHEROKEE_SYLLABARY: Record<string, string> = {
  'Ꭰ': 'a', 'Ꭱ': 'e', 'Ꭲ': 'i', 'Ꭳ': 'o', 'Ꭴ': 'u', 'Ꭵ': 'v',
  'Ꭶ': 'ga', 'Ꭷ': 'ka', 'Ꭸ': 'ge', 'Ꭹ': 'gi', 'Ꭺ': 'go', 'Ꭻ': 'gu', 'Ꭼ': 'gv',
  'Ꭽ': 'ha', 'Ꭾ': 'he', 'Ꭿ': 'hi', 'Ꮀ': 'ho', 'Ꮁ': 'hu', 'Ꮂ': 'hv',
  'Ꮃ': 'la', 'Ꮄ': 'le', 'Ꮅ': 'li', 'Ꮆ': 'lo', 'Ꮇ': 'lu', 'Ꮈ': 'lv',
  'Ꮉ': 'ma', 'Ꮊ': 'me', 'Ꮋ': 'mi', 'Ꮌ': 'mo', 'Ꮍ': 'mu',
  'Ꮎ': 'na', 'Ꮏ': 'hna', 'Ꮐ': 'nah', 'Ꮑ': 'ne', 'Ꮒ': 'ni', 'Ꮓ': 'no', 'Ꮔ': 'nu', 'Ꮕ': 'nv',
  'Ꮖ': 'qa', 'Ꮗ': 'qe', 'Ꮘ': 'qi', 'Ꮙ': 'qo', 'Ꮚ': 'qu', 'Ꮛ': 'qv',
  'Ꮜ': 'sa', 'Ꮝ': 's', 'Ꮞ': 'se', 'Ꮟ': 'si', 'Ꮠ': 'so', 'Ꮡ': 'su', 'Ꮢ': 'sv',
  'Ꮣ': 'da', 'Ꮤ': 'ta', 'Ꮥ': 'de', 'Ꮦ': 'te', 'Ꮧ': 'di', 'Ꮨ': 'ti', 'Ꮩ': 'do', 'Ꮪ': 'du', 'Ꮫ': 'dv',
  'Ꮬ': 'dla', 'Ꮭ': 'tla', 'Ꮮ': 'tle', 'Ꮯ': 'tli', 'Ꮰ': 'tlo', 'Ꮱ': 'tlu', 'Ꮲ': 'tlv',
  'Ꮳ': 'tsa', 'Ꮴ': 'tse', 'Ꮵ': 'tsi', 'Ꮶ': 'tso', 'Ꮷ': 'tsu', 'Ꮸ': 'tsv',
  'WA': 'wa', 'Ꮹ': 'wa', 'Ꮺ': 'we', 'Ꮻ': 'wi', 'Ꮼ': 'wo', 'Ꮽ': 'wu', 'Ꮾ': 'wv',
  'Ꮿ': 'ya', 'Ᏸ': 'ye', 'Ᏹ': 'yi', 'Ᏺ': 'yo', 'Ᏻ': 'yu', 'Ᏼ': 'yv'
};

// Inuktitut Canadian Aboriginal Syllabics Braille (Unified Inuktitut Braille)
export const INUKTITUT_SYLLABICS: Record<string, string> = {
  'ᐃ': 'i', 'ᐄ': 'ii', 'ᐅ': 'u', 'ᐆ': 'uu', 'ᐊ': 'a', 'ᐋ': 'aa',
  'ᐱ': 'pi', 'ᐲ': 'pii', 'ᐳ': 'pu', 'ᐴ': 'puu', 'ᐸ': 'pa', 'ᐹ': 'paa', 'ᑉ': 'p',
  'ᑎ': 'ti', 'ᑏ': 'tii', 'ᑐ': 'tu', 'ᑑ': 'tuu', 'ᑕ': 'ta', 'ᑖ': 'taa', 'ᑦ': 't',
  'ᑭ': 'ki', 'ᑮ': 'kii', 'ᑯ': 'ku', 'ᑰ': 'kuu', 'ᑲ': 'ka', 'ᑳ': 'kaa', 'ᒃ': 'k',
  'ᒋ': 'gi', 'ᒌ': 'gii', 'ᒍ': 'gu', 'ᒎ': 'guu', 'ᒐ': 'ga', 'ᒑ': 'gaa', 'ᒡ': 'g',
  'ᒥ': 'mi', 'ᒦ': 'mii', 'ᒧ': 'mu', 'ᒨ': 'muu', 'ᒪ': 'ma', 'ᒫ': 'maa', 'ᒻ': 'm',
  'ᓂ': 'ni', 'ᓃ': 'nii', 'ᓄ': 'nu', 'ᓅ': 'nuu', 'ᓇ': 'na', 'ᓈ': 'naa', 'ᓐ': 'n',
  'ᓯ': 'si', 'ᓰ': 'sii', 'ᓱ': 'su', 'ᓲ': 'suu', 'ᓴ': 'sa', 'ᓵ': 'saa', 'ᔅ': 's',
  'ᓕ': 'li', 'ᓖ': 'lii', 'ᓗ': 'lu', 'ᓘ': 'luu', 'ᓚ': 'la', 'ᓛ': 'laa', 'ᓪ': 'l',
  'ᔨ': 'ji', 'ᔩ': 'jii', 'ᔪ': 'ju', 'ᔫ': 'juu', 'ᔭ': 'ja', 'ᔮ': 'jaa', 'ᔾ': 'j',
  'ᕕ': 'vi', 'ᕖ': 'vii', 'ᕗ': 'vu', 'ᕘ': 'vuu', 'ᕙ': 'va', 'ᕚ': 'vaa', 'ᕝ': 'v',
  'ᕆ': 'ri', 'ᕇ': 'rii', 'ᕈ': 'ru', 'ᕉ': 'ruu', 'ᕋ': 'ra', 'ᕌ': 'raa', 'ᕐ': 'r',
  'ᕿ': 'qi', 'ᖀ': 'qii', 'ᖁ': 'qu', 'ᖂ': 'quu', 'ᖃ': 'qa', 'ᖄ': 'qaa', 'ᖅ': 'q',
  'ᖏ': ']i', 'ᖐ': ']ii', 'ᖑ': ']u', 'ᖒ': ']uu', 'ᖓ': ']a', 'ᖔ': ']aa', 'ᖕ': ']',
  'ᖠ': '&i', 'ᖡ': '&ii', 'ᖢ': '&u', 'ᖣ': '&uu', 'ᖤ': '&a', 'ᖥ': '&aa', 'ᖦ': '&',
  'ᕼ': 'h'
};

// Assamese Grade 2 Common Whole-Word Contractions (Bharati Assamese G2)
export const ASSAMESE_G2_WORDS: Record<string, string> = {
  'আৰু': '>',      // and
  'কিন্তু': 'k',    // but
  'হয়': 'h',      // is / yes
  'নহয়': 'nh',    // is not
  'মই': 'm',       // I
  'তুমি': 't',     // you
  'তেওঁ': 'to',    // he / she
  'আমি': 'am',     // we
  'এই': 'e',       // this
  'সেই': 's',      // that
  'কৰা': 'kr',     // do
  'কৰে': 'ke',     // does
  'আছে': 'ac',     // has / exists
  'আছিল': 'al',    // was
  'বুলি': 'bl',    // saying / that
  'পৰা': 'pr',     // from
  'বাবে': 'bb',    // for
  'অসম': 'asm',    // Assam
  'অসমীয়া': 'as'   // Assamese
};



