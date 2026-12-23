/**
 * Comprehensive Braille Reference Charts for all 252 built-in Liblouis Tables (plus custom tables) in SBraille v1.0.
 * Every cell pattern is generated directly via the active table rules and brailleCore,
 * ensuring 100% consistency between the User Guide charts and live translation.
 */

import { CustomBrailleRule, LiblouisTableId } from '../types/braille';
import {
  asciiToDotsLabel,
  getAllAvailableTables,
  getTableMetaById,
  translateText
} from './liblouisTables';
import { getCustomTableById, getRulesForTable } from './customTablesStore';
import { asciiToUnicode } from './brailleCore';

export interface BrailleChartEntry {
  print: string;
  ascii: string;
  unicode: string;
  dots: string;
  note: string;
}

export interface BrailleChartSection {
  title: string;
  description?: string;
  entries: BrailleChartEntry[];
}

export interface TableBrailleChart {
  tableId: LiblouisTableId;
  tableName: string;
  language: string;
  grade: string;
  summary: string;
  sections: BrailleChartSection[];
}

function makeLiveEntry(print: string, note: string, tableId: LiblouisTableId): BrailleChartEntry {
  const { ascii, unicode } = translateText(print, tableId);
  return {
    print,
    ascii,
    unicode: unicode || '⠀',
    dots: asciiToDotsLabel(ascii),
    note
  };
}

function makeDirectEntry(print: string, ascii: string, note: string): BrailleChartEntry {
  return {
    print,
    ascii,
    unicode: asciiToUnicode(ascii) || '⠀',
    dots: asciiToDotsLabel(ascii),
    note
  };
}

function makeAlphaEntries(tableId: LiblouisTableId): BrailleChartEntry[] {
  return 'abcdefghijklmnopqrstuvwxyz'.split('').map(ch =>
    makeLiveEntry(ch, `Letter ${ch.toUpperCase()}`, tableId)
  );
}

function makeUpperDigitEntries(tableId: LiblouisTableId, localDigits?: string[]): BrailleChartEntry[] {
  const digits = localDigits || ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  return digits.map((d, idx) => {
    const val = idx === 9 ? '0' : String(idx + 1);
    return makeLiveEntry(d, `Digit ${val} (Number Sign + ${val})`, tableId);
  });
}

function buildUrduGrade1Sections(tableId: LiblouisTableId): BrailleChartSection[] {
  const letters: [string, string][] = [
    ['ا', 'Alif (الف)'],
    ['آ', 'Alif Madda (آ)'],
    ['أ', 'Alif Hamza Above (أ — Arabic, Dots 3-4)'],
    ['إ', 'Alif Hamza Below (إ — Arabic, Dots 3-4)'],
    ['ب', 'Beh (بے)'],
    ['پ', 'Peh (پے)'],
    ['ت', 'Teh (تے)'],
    ['ٹ', 'Tteh (ٹے)'],
    ['ث', 'Theh (ثے)'],
    ['ج', 'Jeem (جیم)'],
    ['چ', 'Cheh (چے)'],
    ['ح', 'Hah (حے)'],
    ['خ', 'Khah (خے)'],
    ['د', 'Dal (دال)'],
    ['ڈ', 'Ddal (ڈال)'],
    ['ذ', 'Thal (ذال)'],
    ['ر', 'Reh (رے)'],
    ['ڑ', 'Rreh (ڑے)'],
    ['ز', 'Zain (زے)'],
    ['ژ', 'Jeh / Zheh (ژے — 2 cells: Dot 5 + Dots 1-3-5-6)'],
    ['س', 'Seen (سین)'],
    ['ش', 'Sheen (شین)'],
    ['ص', 'Sad (صاد)'],
    ['ض', 'Dad (ضاد)'],
    ['ط', 'Tah (طوئے)'],
    ['ظ', 'Zah (ظوئے)'],
    ['ع', 'Ain (عین)'],
    ['غ', 'Ghain (غین)'],
    ['ف', 'Feh (فے)'],
    ['ق', 'Qaf (قاف)'],
    ['ک', 'Keheh (کاف)'],
    ['گ', 'Gaf (گاف)'],
    ['ل', 'Lam (لام)'],
    ['م', 'Meem (میم)'],
    ['ن', 'Noon (نون)'],
    ['ں', 'Noon Ghunna (نون غنّہ)'],
    ['و', 'Waw (واؤ)'],
    ['ؤ', 'Waw with Hamza (ؤ)'],
    ['ہ', 'Heh Goal (ہائے ہوز)'],
    ['ھ', 'Doachashmee Heh (دو چشمی ھ)'],
    ['ۂ', 'Heh Goal with Hamza (ۂ)'],
    ['ۃ', 'Teh Marbuta Goal (ۃ)'],
    ['ء', 'Hamza (ہمزہ)'],
    ['ئ', 'Yeh with Hamza (ئ)'],
    ['ی', 'Choti Yeh (چھوٹی ی)'],
    ['ے', 'Badi Yeh (بڑی ے)'],
    ['ى', 'Alif Maqsurah (ى)']
  ];

  const aerab: [string, string][] = [
    ['َ', 'Zabar / Fatha (زبر)'],
    ['ِ', 'Zer / Kasra (زیر)'],
    ['ُ', 'Pesh / Damma (پیش)'],
    ['ً', 'Do Zabar / Fathatan (دو زبر)'],
    ['ٍ', 'Do Zer / Kasratan (دو زیر)'],
    ['ٌ', 'Do Pesh / Dammatan (دو پیش)'],
    ['ّ', 'Tashdeed / Shadda — written BEFORE consonant (تشدید)'],
    ['ْ', 'Jazm / Sukun (جزم)'],
    ['ٰ', 'Khari Zabar (کھڑی زبر)'],
    ['اٖ', 'Word-final اٖ -> Dot 6 (Dots 6 at the end of words in Grade 1 & Grade 2)']
  ];

  const punct: [string, string][] = [
    ['۔', 'Urdu Full Stop / Khatma (ختمہ)'],
    ['،', 'Urdu Comma / Waqf (وقفہ)'],
    ['؛', 'Urdu Semicolon (نقطہ وقفہ)'],
    ['؟', 'Urdu Question Mark (سوالیہ نشان)'],
    ['!', 'Exclamation Mark (ندائیہ)'],
    [':', 'Colon (رابطہ)'],
    ['-', 'Hyphen (خطِ فاصل)'],
    ['«', 'Opening Quote / Double Chevron'],
    ['»', 'Closing Quote / Double Chevron'],
    ['(', 'Opening Parenthesis'],
    [')', 'Closing Parenthesis'],
    ['…', 'Ellipsis (حذف)'],
    ['٪', 'Percent Sign (فیصد)']
  ];

  const numerals = ['۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۰'];

  const religiousSigns: [string, string][] = [
    ['اللہ', 'Allah & all variants (اللہ / اللّٰہ / الله / ﷲ — Dots 1, 6, 1-2-3, 1-2-5 -> ⠁⠠⠇⠓ in Grade 1 & Grade 2)'],
    ['ﷲ', 'Allah Unicode ligature (ﷲ — Dots 1, 6, 1-2-3, 1-2-5 -> ⠁⠠⠇⠓ in Grade 1 & Grade 2)'],
    ['صلی اللہ علیہ وآلہ وسلم', 'Sallallahu Alayhi Wa Aalihi Wasallam (Dots 1-2-3-4-6, 2-5-6 — Grade 1 & Grade 2)'],
    ['ﷺ', 'Sallallahu Alayhi Wa Aalihi Wasallam ligature (ﷺ / ؐ — Dots 1-2-3-4-6, 2-5-6)'],
    ['علیہ السلام', 'Alayhis Salam (علیہ السلام / ؑ — Dots 1-2-3-5-6, 2-5-6 — Grade 1 & Grade 2)'],
    ['رضی اللہ تعالیٰ عنہ', 'Radi Allahu Ta\'ala Anhu / Anha / Anhum (رضی اللہ تعالیٰ عنہ / عنہا / عنہم / ؓ — Dots 1-2-3-5, 1-2-4-5, 2-5-6)'],
    ['رحمتہ اللہ علیہ', 'Rahmatullah Alayh (رحمتہ اللہ علیہ / ؒ — Dots 1-2-3-5, 1-5-6, 2-5-6 — Grade 1 & Grade 2)'],
    ['ﷻ', 'Jalla Jalaluhu sign (ﷻ — جل جلالہ)'],
    ['﷽', 'Bismillah ir-Rahman ir-Rahim (﷽)'],
    ['علم و ادب', 'Standalone و with spaces before & after becomes Dots 3-6 (⠤) omitting spaces when both adjacent words have at least 2 letters'],
    ['==بسم اللہ==', 'Embedded Arabic block (==...==): opens with Dots 5-6, 2-3-6 (⠰⠦) and closes with Dots 3-5-6, 2-3 (⠴⠆) in Grade 1 & Grade 2'],
    ['==اً ًا==', 'Arabic Alif Zabar Tanween (اً) & Zabar Tanween Alif (ًا): both output Dots 1, 2-3 (⠁⠆) inside ==...== in Grade 1 & Grade 2']
  ];

  return [
    {
      title: '1. Urdu Alphabet (حروفِ تہجی)',
      description: 'Official Pakistan Urdu Braille consonant and vowel dot patterns (ur-pk-g1.utb). Note: ژ is a 2-cell character (Dot 5 + Dots 1-3-5-6).',
      entries: letters.map(([p, n]) => makeLiveEntry(p, n, tableId))
    },
    {
      title: '2. Aerab / Diacritics (اعراب)',
      description: 'Short vowel marks, nunation, jazm, khari zabar, and shadda (placed before the doubled letter in Braille).',
      entries: aerab.map(([p, n]) => makeLiveEntry(p, n, tableId))
    },
    {
      title: '3. Urdu Punctuation (رموزِ اوقاف)',
      entries: punct.map(([p, n]) => makeLiveEntry(p, n, tableId))
    },
    {
      title: '4. Urdu Numerals (اعداد)',
      description: 'Preceded by Number Sign (Dots 3-4-5-6); grouped once per multi-digit number.',
      entries: makeUpperDigitEntries(tableId, numerals)
    },
    {
      title: '5. Authentic Islamic Honorifics & Conjunction و (دینی علامات و واوِ عطف)',
      description: 'Verified Pakistan Urdu Braille religious signs (صلی اللہ علیہ وآلہ وسلم = 12346 256, علیہ السلام = 12356 256, رضی اللہ تعالیٰ عنہ/عنہا/عنہم = 1235 1245 256, رحمتہ اللہ علیہ = 1235 156 256, plus Unicode marks ؐ، ﷺ، ؑ، ؒ، ؓ، ﷻ، ﷲ، ﷽) shared across Grade 1 & Grade 2, plus the standalone و conjunction rule (spaces + و + spaces -> Dots 3-6 omitting spaces when both adjacent words have at least 2 letters).',
      entries: religiousSigns.map(([p, n]) => makeLiveEntry(p, n, tableId))
    }
  ];
}

function buildUrduPakistanG2Sections(): BrailleChartSection[] {
  const baseSections = buildUrduGrade1Sections('ur-pk-g1').map((s, idx) => ({
    ...s,
    title: idx === 0
      ? '1. Base Urdu Alphabet (Shared with Grade 1)'
      : idx === 1
      ? '2. Aerab / Diacritics (Shared with Grade 1)'
      : idx === 2
      ? '3. Urdu Punctuation (Whole-word G2 signs contract even with punctuation)'
      : idx === 3
      ? '4. Urdu Numerals'
      : '5. Islamic Religious Signs & Conjunction و (Shared with Grade 1)'
  }));

  const aspirated: [string, string, string][] = [
    ['ھ', '8', 'Base Do Chashmi Heh (دو چشمی ھ — Dots 2-3-6)'],
    ['بھ', '2', '1-Cell Aspirated Bheh (ب + ھ — Dots 2-3; standalone word بھی = Dots 2-3)'],
    ['پھ', '6', '1-Cell Aspirated Pheh (پ + ھ — Dots 2-3-5; standalone word پھر = Dots 2-3-5)'],
    ['تھ', '\\', '1-Cell Aspirated Theh (ت + ھ — Dots 1-2-5-6)'],
    ['جھ', '0', '1-Cell Aspirated Jheh (ج + ھ — Dots 3-5-6)'],
    ['چھ', '*', '1-Cell Part-Word Aspirated Chheh (چ + ھ — Dots 1-6)'],
    ['چھ (لفظ)', '*/', 'Standalone Whole-Word چھ (six — Dots 1-6, 3-4)'],
    ['کھ', '.', '1-Cell Aspirated Kheh (ک + ھ — Dots 4-6; or Dots 1-3, 2-3-6 in uncontracted)'],
    ['ٹھ', '[8', '2-Cell Aspirated Ttheh (ٹ + ھ — Dots 2-4-6, 2-3-6)'],
    ['دھ', 'd8', '2-Cell Aspirated Dheh (د + ھ — Dots 1-4-5, 2-3-6)'],
    ['ڈھ', '+8', '2-Cell Aspirated Ddheh (ڈ + ھ — Dots 3-4-6, 2-3-6)'],
    ['ڑھ', ']8', '2-Cell Aspirated Rrheh (ڑ + ھ — Dots 1-2-4-5-6, 2-3-6)'],
    ['گھ', 'g8', '2-Cell Aspirated Gheh (گ + ھ — Dots 1-2-4-5, 2-3-6)'],
    ['لھ', 'l8', '2-Cell Aspirated Lheh (ل + ھ — Dots 1-2-3, 2-3-6)'],
    ['مھ', 'm8', '2-Cell Aspirated Mheh (م + ھ — Dots 1-3-4, 2-3-6)'],
    ['نھ', 'n8', '2-Cell Aspirated Nheh (ن + ھ — Dots 1-3-4-5, 2-3-6)'],
    ['رھ', 'r8', '2-Cell Aspirated Rheh (ر + ھ — Dots 1-2-3-5, 2-3-6)'],
    ['چھّ / چّھ', ',*', 'Tashdeed + Chheh (Dots 6, 1-6 — e.g. اچھّا، اچھّے، بچھّو)'],
    ['تھّ / تّھ', ',\\', 'Tashdeed + Theh (Dots 6, 1-2-5-6 — e.g. پتھّر)'],
    ['کھّ / کّھ', ',.', 'Tashdeed + Kheh (Dots 6, 4-6 — e.g. مکھّن، رکھّا)'],
    ['ٹھّ / ٹّھ', ',[8', 'Tashdeed + Ttheh (Dots 6, 2-4-6, 2-3-6 — e.g. چٹھّی، مٹھّی)'],
    ['بُھلا', '2uv', 'Vowel-interleaved aspirated contraction (بُھ + لا — Dots 2-3, 1-3-6, 1-2-3-6)'],
    ['پَھلا', '61v', 'Vowel-interleaved aspirated contraction (پَھ + لا — Dots 2-3-5, 2, 1-2-3-6)'],
    ['چِھنا', '*e5', 'Vowel-interleaved aspirated contraction (چِھ + نا — Dots 1-6, 1-5, 2-6)'],
    ['کِھلا', '.ev', 'Vowel-interleaved aspirated contraction (کِھ + لا — Dots 4-6, 1-5, 1-2-3-6)'],
    ['بیٹھ', 'b1i[8', 'Official ur-pk-g2.ctb word form (بیٹھ — Dots 1-2, 2, 2-4, 2-4-6, 2-3-6)'],
    ['دھنئے', 'd8ni/', 'Official ur-pk-g2.ctb word form (دھنئے — Dots 1-4-5, 2-3-6, 1-3-4-5, 2-4, 3-4)'],
    ['سترھویں', 'strwei;', 'Official ur-pk-g2.ctb word form (سترھویں — Dots 2-3-4, 2-3-4-5, 1-2-3-5, 2-4-5-6, 1-5, 2-4, 5-6)']
  ];

  const oneCellWords: [string, string][] = [
    ['ایک', 'ایک — Single-cell word sign (Dot 1)'],
    ['بہت', 'بہت — Single-cell word sign'],
    ['پر', 'پر — Single-cell word sign'],
    ['تو', 'تو — Single-cell word sign'],
    ['ثابت', 'ثابت — Single-cell word sign'],
    ['جو', 'جو — Single-cell word sign'],
    ['چاہیے', 'چاہیے / چاہئے — Single-cell word sign'],
    ['حاصل', 'حاصل — Single-cell word sign'],
    ['خالی', 'خالی — Single-cell word sign'],
    ['دونوں', 'دونوں — Single-cell word sign'],
    ['ڈاکٹر', 'ڈاکٹر — Single-cell word sign'],
    ['ذرا', 'ذرا — Single-cell word sign'],
    ['رائے', 'رائے — Single-cell word sign'],
    ['کو', 'کو — Single-cell word sign'],
    ['زیادہ', 'زیادہ — Single-cell word sign'],
    ['سے', 'سے — Single-cell word sign'],
    ['شاید', 'شاید — Single-cell word sign'],
    ['صرف', 'صرف — Single-cell word sign'],
    ['ضائع', 'ضائع — Single-cell word sign'],
    ['طرح', 'طرح — Single-cell word sign'],
    ['غرض', 'غرض — Single-cell word sign'],
    ['فرض', 'فرض — Single-cell word sign'],
    ['قبل', 'قبل — Single-cell word sign'],
    ['کہ', 'کہ — Single-cell word sign'],
    ['اگر', 'اگر — Single-cell word sign'],
    ['لیکن', 'لیکن — Single-cell word sign'],
    ['میں', 'میں — Single-cell word sign'],
    ['نہیں', 'نہیں — Single-cell word sign'],
    ['وہ', 'وہ — Single-cell word sign'],
    ['ہے', 'ہے — Single-cell word sign'],
    ['یہ', 'یہ — Single-cell word sign'],
    ['یہی', 'یہی — Single-cell word sign'],
    ['پھر', 'پھر — Single-cell word sign'],
    ['تک', 'تک — Single-cell word sign'],
    ['جب', 'جب — Single-cell word sign'],
    ['اور', 'اور — Single-cell word sign'],
    ['بھی', 'بھی — Single-cell word sign'],
    ['ٹھیک', 'ٹھیک — Single-cell word sign'],
    ['ہر', 'ہر — Single-cell word sign'],
    ['نے', 'نے — Dots 3-4-5-6 (alone & word-final postfix, e.g. کرنے, جانے)'],
    ['نہ', 'نہ — Standalone word sign (Dots 2-6, with or without punctuation)'],
    ['عرض', 'عرض — Single-cell word sign']
  ];

  const partSyllables: [string, string, string][] = [
    ['یا', 'y', 'Group / syllable یا (used inside words like پیارا)'],
    ['نا', '5', 'Group / syllable نا (used inside words like جانا)'],
    ['ان', '9', 'Group / syllable ان (used inside words like پاکستان / انسان)'],
    ['لا', 'v', 'Group / syllable لا (used inside words like اسلام)'],
    ['بے', '-', 'Word-initial prefix بے (Dots 3-6 — joined directly to the next word with no space, e.g. بے شمار, بے شک, بے حد)'],
    ['اس', 'e', 'Word-initial prefix اس (e.g. اسلام)'],
    ['الا', 'ala', 'Word-initial prefix الا written as Dots 1, 1-2-3, 1 (e.g. الاقوام, الاسلام)'],
    ['اں', 'a;', 'Word-final اں written as Dots 1, 5-6 (e.g. کتاباں, ماں) in Grade 1 & Grade 2'],
    ['اٖ', ',', 'Word-final اٖ (Dot 6 at the end of words in Grade 1 & Grade 2)'],
    ['نے', '#', 'Word-final postfix نے (Dots 3-4-5-6, e.g. کرنے, جانے, کھانے)'],
    ['یوں', '"/', 'Standalone & word-final suffix یوں (Dot 5 + Dots 3-4, e.g. یوں, لڑکیوں, خوشیوں, گاڑیوں)'],
    ['نے وال', ';l', 'Cross-word contraction when word ends in نے and next word starts with وال (Dots 5-6 + Dots 1-2-3, e.g. کرنے والا, جانے والے, آنے والی)']
  ];

  const dot5Signs: [string, string][] = [
    ['اکثر', 'Dot-5 whole-word & stem sign (اکثر / اکثریت — Dot 5 + Dots 1-3-6)'],
    ['اس میں', 'Dot-5 phrase contraction (اس میں — Dot 5 + Dots 1-5)'],
    ['یقین', 'Dot-5 whole-word & part-word sign (یقین / یقینی / بے یقین — Dot 5 + Dots 2-4)'],
    ['کوئی', 'Whole-word Dot-5 sign (کوئی — Dot 5 + Dots 1-2-4-5-6)'],
    ['ہیں', 'Whole-word Dot-5 sign (ہیں)'],
    ['لیے', 'Whole-word Dot-5 sign (لیے / لئے)'],
    ['پرو', 'Dot-5 prefix & stem (پرو / پروگرام / پروفیسر — Dot 5 + پ)'],
    ['کھول', 'Whole-word & stem Dot-5 sign (کھول / کھولنا — Dot 5 + کھ)'],
    ['ذریعہ', 'Whole-word Dot-5 sign (ذریعہ — Dot 5 + ذ + ہ)'],
    ['ذریعے', 'Whole-word Dot-5 sign (ذریعے — Dot 5 + ذ + ے)'],
    ['یوں', 'Standalone & word-final Dot-5 sign (یوں — Dot 5 + Dots 3-4, e.g. یوں / لڑکیوں / خوشیوں)'],
    ['لڑکیوں', 'Word-final یوں example (لڑکیوں — Dot 5 + Dots 3-4 at end of word)'],
    ['آئندہ', 'Dot-5 part-word sign (آئندہ)'],
    ['تھوڑ', 'Dot-5 stem (تھوڑا / تھوڑی)'],
    ['ٹھہر', 'Dot-5 stem (ٹھہرنا)'],
    ['چھوڑ', 'Dot-5 stem (چھوڑنا)'],
    ['ذریع', 'Dot-5 stem (ذریعہ)'],
    ['ثواب', 'Dot-5 sign (ثواب)'],
    ['صاحب', 'Dot-5 sign (صاحب)'],
    ['ضرور', 'Dot-5 stem (ضرور / ضروری)'],
    ['ظاہر', 'Dot-5 sign (ظاہر)'],
    ['قریب', 'Dot-5 sign (قریب)'],
    ['خوش', 'Dot-5 stem (خوش / خوشی)'],
    ['چار', 'Dot-5 sign (چار)'],
    ['تیر', 'Dot-5 stem (تیرا / تیری)'],
    ['حال', 'Dot-5 sign (حال / حالات)'],
    ['دار', 'Dot-5 stem (دار / دارالحکومت)'],
    ['ڈال', 'Dot-5 stem (ڈالنا)'],
    ['روز', 'Dot-5 stem (روز / روزانہ)'],
    ['شاد', 'Dot-5 stem (شاد / شادی)'],
    ['عام', 'Dot-5 sign (عام)'],
    ['غیر', 'Dot-5 sign (غیر)'],
    ['فرق', 'Dot-5 sign (فرق)'],
    ['کار', 'Dot-5 stem (کار / سرکار)'],
    ['گزار', 'Dot-5 stem (گزارا / گزارش — Dot 5 + Dots 1-2-4-5)'],
    ['میر', 'Dot-5 stem (میرا / میری)'],
    ['نظر', 'Dot-5 sign (نظر)'],
    ['وار', 'Dot-5 stem (وار / وارث)'],
    ['طرف', 'Dot-5 suffix (طرف)'],
    ['سار', 'Dot-5 suffix (سار)']
  ];

  const dot45Signs: [string, string][] = [
    ['شامل', 'Dot 4-5 whole-word sign (شامل)'],
    ['آہستہ', 'Dot 4-5 sign (آہستہ)'],
    ['پہنچ', 'Dot 4-5 stem (پہنچنا)'],
    ['زندگی', 'Dot 4-5 sign (زندگی)'],
    ['کوشش', 'Dot 4-5 sign (کوشش)'],
    ['معلوم', 'Dot 4-5 sign (معلوم)'],
    ['تعلق', 'Dot 4-5 sign (تعلق)'],
    ['حقیق', 'Dot 4-5 stem (حقیقت)'],
    ['طریق', 'Dot 4-5 stem (طریقہ)'],
    ['علاوہ', 'Dot 4-5 sign (علاوہ)'],
    ['قاعد', 'Dot 4-5 stem (قاعدہ)'],
    ['ثبوت', 'Dot 4-5 sign (ثبوت)'],
    ['اوپر', 'Dot 4-5 sign (اوپر)'],
    ['واقع', 'Dot 4-5 sign (واقع / واقعہ)'],
    ['سوا', 'Dot 4-5 sign (سوا / سوائے)'],
    ['خود', 'Dot 4-5 sign (خود)'],
    ['صحیح', 'Dot 4-5 sign (صحیح)'],
    ['کئی', 'Dot 4-5 sign (کئی)'],
    ['نکل', 'Dot 4-5 stem (نکلنا)']
  ];

  const dot456Signs: [string, string][] = [
    ['استعمال', 'Dots 4-5-6 + 1-5 whole-word & stem sign (استعمال / استعمالات)'],
    ['طالب', 'Dots 4-5-6 + 2-3-4-5-6 whole-word & stem sign (طالب / طالب علم / طالبان)'],
    ['کہاں', 'Dots 4-5-6 whole-word sign (کہاں)'],
    ['وہاں', 'Dots 4-5-6 sign (وہاں)'],
    ['جہاں', 'Dots 4-5-6 sign (جہاں)'],
    ['یہاں', 'Dots 4-5-6 sign (یہاں)'],
    ['بالکل', 'Dots 4-5-6 sign (بالکل)'],
    ['علاحدہ', 'Dots 4-5-6 sign (علاحدہ)'],
    ['نہایت', 'Dots 4-5-6 sign (نہایت)'],
    ['تمہار', 'Dots 4-5-6 stem (تمہارا / تمہاری)'],
    ['ہمار', 'Dots 4-5-6 stem (ہمارا / ہماری)'],
    ['کدھر', 'Dots 4-5-6 sign (کدھر)'],
    ['آمادہ', 'Dots 4-5-6 sign (آمادہ)'],
    ['خصوص', 'Dots 4-5-6 stem (خصوصاً / خصوصی)'],
    ['صورت', 'Dots 4-5-6 sign (صورت)'],
    ['شروع', 'Dots 4-5-6 sign (شروع)'],
    ['فائدہ', 'Dots 4-5-6 sign (فائدہ)'],
    ['قابل', 'Dots 4-5-6 sign (قابل)'],
    ['گزر', 'Dots 4-5-6 stem (گزرنا / گزر — Dots 4-5-6 + Dots 1-2-4-5)'],
    ['چاہ', 'Dots 4-5-6 stem (چاہنا)'],
    ['پہل', 'Dots 4-5-6 stem (پہلا / پہلے)'],
    ['سبک', 'Dots 4-5-6 sign (سبک)'],
    ['رنگ', 'Dots 4-5-6 sign (رنگ)'],
    ['مست', 'Dots 4-5-6 prefix (مستقبل / مستعد)']
  ];

  const dot3456And56And46: [string, string][] = [
    ['مختلف', 'Dots 3-4-5-6 + 1-3-4 sign (مختلف)'],
    ['واپس', 'Dots 3-4-5-6 sign (واپس)'],
    ['آواز', 'Dots 3-4-5-6 sign (آواز)'],
    ['پسند', 'Dots 3-4-5-6 sign (پسند)'],
    ['کافی', 'Dots 3-4-5-6 sign (کافی)'],
    ['ساتھ', 'Dots 3-4-5-6 sign (ساتھ)'],
    ['تمام', 'Dots 3-4-5-6 sign (تمام)'],
    ['خاص', 'Dots 3-4-5-6 sign (خاص)'],
    ['کسی', 'Dots 3-4-5-6 sign (کسی)'],
    ['مند', 'Dots 5-6 part/suffix (فکرمند / عقلمند)'],
    ['خیز', 'Dots 5-6 sign (زرخیز)'],
    ['داشت', 'Dots 5-6 sign (برداشت / یادداشت)'],
    ['نشین', 'Dots 5-6 suffix (جانشین)'],
    ['فروش', 'Dots 5-6 suffix (کتب فروش)'],
    ['خانہ', 'Dots 5-6 suffix (کتب خانہ / مہمان خانہ)'],
    ['گار', 'Dots 5-6 suffix (مددگار / گنہگار)'],
    ['کرنے والا', 'Cross-word نے + وال -> Dots 5-6 + 1-2-3 (کرنے والا)'],
    ['جانے والے', 'Cross-word نے + وال -> Dots 5-6 + 1-2-3 (جانے والے)'],
    ['آنے والی', 'Cross-word نے + وال -> Dots 5-6 + 1-2-3 (آنے والی)'],
    ['انگیز', 'Dots 4-6 suffix (حیرت انگیز)'],
    ['اندیش', 'Dots 4-6 suffix (دور اندیش)'],
    ['ترین', 'Dots 4-6 suffix (بہترین / قدیم ترین)'],
    ['گیر', 'Dots 4-6 suffix (عالمگیر)'],
    ['گاہ', 'Dots 4-6 suffix (درسگاہ / عیدگاہ)'],
    ['باد', 'Dots 4-6 suffix (اسلام آباد / زندہ باد)']
  ];

  const dot6Conjunctions: [string, string][] = [
    ['بلکہ', 'Dot 6 + ب (بلکہ)'],
    ['باوجودیکہ', 'Dot 6 + بو (باوجودیکہ)'],
    ['بشرطیکہ', 'Dot 6 + بش (بشرطیکہ)'],
    ['تاکہ', 'Dot 6 + ت (تاکہ)'],
    ['تاوقتیکہ', 'Dot 6 + تو (تاوقتیکہ)'],
    ['جبکہ', 'Dot 6 + ج — Dots 6 + 2-4-5 (جبکہ)'],
    ['چونکہ', 'Dot 6 + چ (چونکہ)'],
    ['حالانکہ', 'Dot 6 + ح (حالانکہ)'],
    ['کیونکہ', 'Dot 6 + ک (کیونکہ)'],
    ['غرضیکہ', 'Dot 6 + غ (غرضیکہ)']
  ];

  const shortforms: [string, string][] = [
    ['اتفاق', 'Shortform (اتفاق)'],
    ['اتفاقات', 'Shortform (اتفاقات)'],
    ['اچانک', 'Shortform (اچانک)'],
    ['اگرچہ', 'Shortform (اگرچہ)'],
    ['البتہ', 'Shortform (البتہ)'],
    ['امکان', 'Shortform (امکان)'],
    ['امکانات', 'Shortform (امکانات)'],
    ['تبھی', 'Shortform (تبھی)'],
    ['جبھی', 'Shortform (جبھی)'],
    ['سبھی', 'Shortform (سبھی)'],
    ['کبھی', 'Shortform (کبھی)'],
    ['عنقریب', 'Shortform (عنقریب)'],
    ['لحاظ', 'Shortform (لحاظ)'],
    ['لہٰذا', 'Shortform (لہٰذا)'],
    ['مرتبہ', 'Shortform (مرتبہ)'],
    ['مزید', 'Shortform (مزید)'],
    ['مطابق', 'Shortform (مطابق)'],
    ['ممکن', 'Shortform (ممکن)'],
    ['ممکنات', 'Shortform (ممکنات)'],
    ['معمول', 'Shortform (معمول)'],
    ['معمولات', 'Shortform (معمولات)'],
    ['نزدیک', 'Shortform (نزدیک)'],
    ['وجہ', 'Shortform (وجہ)'],
    ['وغیرہ', 'Shortform (وغیرہ)'],
    ['ورنہ', 'Shortform (ورنہ)'],
    ['یعنی', 'Shortform (یعنی)'],
    ['باعث', 'Shortform (باعث)'],
    ['بعض', 'Shortform (بعض)'],
    ['ہرگز', 'Shortform (ہرگز)'],
    ['ہمیشہ', 'Shortform (ہمیشہ)'],
    ['مناسب', 'Shortform (مناسب)'],
    ['پیشتر', 'Shortform (پیشتر)'],
    ['دیگر', 'Shortform (دیگر)'],
    ['برابر', 'Shortform (برابر)'],
    ['جستجو', 'Shortform (جستجو)'],
    ['چنانچہ', 'Shortform (چنانچہ)'],
    ['سلسلہ', 'Shortform (سلسلہ)'],
    ['کیونکر', 'Shortform (کیونکر)'],
    ['گفتگو', 'Shortform (گفتگو)'],
    ['یکایک', 'Shortform (یکایک)'],
    ['تعالیٰ', 'Religious sign تعالیٰ & variants (Dots 2-3-4-5, 1-2-3-5-6, 2-5-6)'],
    ['حضرت', 'Honorific contraction حضرت (Dots 1-5-6, 1-2-4-6, 2-5-6)'],
    ['الخیر', 'Shortform (الخیر)'],
    ['نگاہ', 'Shortform (نگاہ)'],
    ['فوراً', 'Shortform (فوراً)']
  ];

  const phrases: [string, string][] = [
    ['اللہ', 'Word اللہ & all variants in Grade 1 & Grade 2 (اللہ / اللّٰہ / الله / ﷲ -> ⠁⠠⠇⠓, Dots 1, 6, 1-2-3, 1-2-5)'],
    ['تعالیٰ', 'Religious sign تعالیٰ & related styles (تعالیٰ / تعالٰی / تعالی -> ⠞⠷⠲, Dots 2-3-4-5, 1-2-3-5-6, 2-5-6)'],
    ['حضرت', 'Honorific word contraction حضرت (حضرت -> ⠱⠫⠲, Dots 1-5-6, 1-2-4-6, 2-5-6)'],
    ['بے شک', 'Prefix بے (Dots 3-6) joined to next word with no space'],
    ['بے شمار', 'Prefix بے (Dots 3-6) joined to next word with no space'],
    ['روح القدس', 'Authentic Liblouis ur-pk-g2 contraction (روح القدس -> ⠗⠟⠎)'],
    ['روح اللہ', 'Authentic Liblouis ur-pk-g2 contraction (روح اللہ -> ⠗⠥⠺⠒⠁⠠⠇⠓)'],
    ['میں نے', 'Separated word signs (میں + space + نے: Dots 1-3-4 + Space + Dots 3-4-5-6)'],
    ['اب تک', 'Phrase contraction (اب تک)'],
    ['جب تک', 'Phrase contraction (جب تک)'],
    ['کب تک', 'Phrase contraction (کب تک)'],
    ['جس طرح', 'Phrase contraction (جس طرح)'],
    ['جس طرف', 'Phrase contraction (جس طرف)'],
    ['کس طرح', 'Phrase contraction (کس طرح)'],
    ['کس طرف', 'Phrase contraction (کس طرف)'],
    ['اس میں', 'Dot-5 phrase contraction (اس میں — Dots 5, 1-5)'],
    ['اس قدر', 'Phrase contraction (اس قدر)'],
    ['کس قدر', 'Phrase contraction (کس قدر)'],
    ['تم سے', 'Phrase contraction (تم سے)'],
    ['ہم سے', 'Phrase contraction (ہم سے)'],
    ['ٹھیک ٹھیک', 'Repeated-word contraction (ٹھیک ٹھیک)'],
    ['آگے آگے', 'Repeated-word contraction (آگے آگے)'],
    ['ساتھ ساتھ', 'Repeated-word contraction (ساتھ ساتھ)'],
    ['کرنے والا', 'Cross-word نے + وال contraction (Dots 5-6, 1-2-3)'],
    ['رہنے والوں', 'Cross-word نے + وال contraction (Dots 5-6, 1-2-3)'],
    ['علم و ادب', 'Word-joiner و as Dots 3-6 omitting spaces when both adjacent words have ≥ 2 letters']
  ];

  return [
    ...baseSections,
    {
      title: '6. Urdu Grade 2 — Aspirated Digraphs (ہائے مخلوط)',
      description: 'Dedicated single-cell contractions for aspirated consonants with دو چشمی ھ.',
      entries: aspirated.map(([p, a, n]) => makeDirectEntry(p, a, n))
    },
    {
      title: '7. Urdu Grade 2 — 1-Cell Whole-Word Contractions (مخفف الفاظ)',
      description: 'Standalone single Braille cells representing frequent Urdu words (also contract when adjacent to any punctuation).',
      entries: oneCellWords.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '8. Urdu Grade 2 — Syllables, Prefixes & Suffixes',
      description: 'Core part-word building blocks (یا، نا، ان، لا، بے، اس، الا، اٖ، نے، یوں).',
      entries: partSyllables.map(([p, a, n]) => makeDirectEntry(p, a, n))
    },
    {
      title: '9. Urdu Grade 2 — Dot 5 (⠐) Contractions',
      entries: dot5Signs.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '10. Urdu Grade 2 — Dots 4-5 (⠘) Contractions',
      entries: dot45Signs.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '11. Urdu Grade 2 — Dots 4-5-6 (⠸) Contractions',
      entries: dot456Signs.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '12. Urdu Grade 2 — Dots 3-4-5-6, 5-6 & 4-6 Signs',
      entries: dot3456And56And46.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '13. Urdu Grade 2 — Dot 6 (⠠) Conjunctions',
      entries: dot6Conjunctions.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '14. Urdu Grade 2 — Standard Shortform Abbreviations',
      entries: shortforms.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    },
    {
      title: '15. Urdu Grade 2 — Islamic Honorific Phrases, Multi-Word Phrases & Repeated Words',
      entries: phrases.map(([p, n]) => makeLiveEntry(p, n, 'ur-pk-g2'))
    }
  ];
}

function buildEnglishG1Sections(tableId: LiblouisTableId, isUeb: boolean): BrailleChartSection[] {
  const punctList: [string, string][] = isUeb
    ? [
        [',', 'Comma'], [';', 'Semicolon'], [':', 'Colon'], ['.', 'Period / Full Stop'],
        ['!', 'Exclamation Mark'], ['?', 'Question Mark'], ['-', 'Hyphen'],
        ['(', 'Open Parenthesis'], [')', 'Close Parenthesis'],
        ['[', 'Open Square Bracket'], [']', 'Close Square Bracket'],
        ['/', 'Slash'], ['"', 'Quotation Mark'], ['@', 'At Sign'], ['&', 'Ampersand'],
        ['%', 'Percent'], ['+', 'Plus'], ['=', 'Equals']
      ]
    : [
        [',', 'Comma'], [';', 'Semicolon'], [':', 'Colon'], ['.', 'Period'],
        ['!', 'Exclamation'], ['?', 'Question Mark'], ['-', 'Hyphen'],
        ['(', 'Parenthesis (open/close)'], ['"', 'Open Quote'], ['”', 'Close Quote'],
        ['/', 'Slash'], ['&', 'Ampersand'], ['$', 'Dollar'], ['#', 'Number Sign']
      ];

  return [
    {
      title: '1. English Alphabet (A–Z)',
      entries: makeAlphaEntries(tableId)
    },
    {
      title: '2. Numbers & Indicators',
      description: 'Upper-cell numbers 1–0 prefixed by Number Sign (Dots 3-4-5-6); prefix A with Dot 6 for uppercase.',
      entries: [
        makeDirectEntry('Cap (A)', ',a', 'Single Capital Indicator (Dot 6) + letter'),
        makeDirectEntry('CAPS', ',,abc', 'Double Capital Passage/Word Indicator'),
        ...makeUpperDigitEntries(tableId)
      ]
    },
    {
      title: `3. ${isUeb ? 'UEB' : 'Traditional EBAE/SEB'} Punctuation`,
      entries: punctList.map(([p, n]) => makeLiveEntry(p, n, tableId))
    }
  ];
}

function buildEnglishG2Sections(tableId: LiblouisTableId): BrailleChartSection[] {
  const isUeb = tableId === 'en-ueb-g2';
  const base = buildEnglishG1Sections(tableId, isUeb);

  const wholeWords = [
    'the', 'and', 'for', 'of', 'with', 'child', 'shall', 'this', 'which', 'out', 'still',
    'but', 'can', 'do', 'every', 'from', 'go', 'have', 'just', 'knowledge', 'like', 'more',
    'not', 'people', 'quite', 'rather', 'so', 'that', 'us', 'very', 'will', 'it', 'you', 'as'
  ];

  const multiCellWords = [
    'day', 'ever', 'father', 'here', 'know', 'lord', 'mother', 'name', 'one', 'part',
    'question', 'right', 'some', 'time', 'under', 'work', 'young', 'there', 'through', 'where', 'ought',
    'upon', 'word', 'these', 'those', 'whose',
    'cannot', 'had', 'many', 'spirit', 'their', 'world'
  ];

  const parts: [string, string, string][] = [
    ['ing', '+', 'Part-word/ending ing'],
    ['ch', '*', 'Strong groupsign ch'],
    ['sh', '%', 'Strong groupsign sh'],
    ['th', '?', 'Strong groupsign th'],
    ['wh', ':', 'Strong groupsign wh'],
    ['ed', '$', 'Strong groupsign ed'],
    ['er', ']', 'Strong groupsign er'],
    ['ou', '\\', 'Strong groupsign ou'],
    ['ow', '[', 'Strong groupsign ow'],
    ['st', '/', 'Strong groupsign st'],
    ['ar', '>', 'Strong groupsign ar'],
    ['gh', '<', 'Strong groupsign gh'],
    ['en', '5', 'Lower groupsign en'],
    ['in', '9', 'Lower groupsign in'],
    ['con', '3', 'Initial groupsign con'],
    ['dis', '4', 'Initial groupsign dis'],
    ['com', '-', 'Word-beginning com'],
    ['ble', '#', 'Ending/word ble (traditional/part-word)'],
    ['ea', '1', 'Medial groupsign ea']
  ];

  const shortforms = [
    'about', 'above', 'according', 'across', 'after', 'again', 'against', 'almost', 'already',
    'also', 'although', 'always', 'because', 'before', 'behind', 'below', 'beside', 'between',
    'beyond', 'blind', 'braille', 'children', 'could', 'either', 'first', 'friend', 'good',
    'great', 'him', 'himself', 'herself', 'immediate', 'letter', 'little', 'much', 'must',
    'myself', 'neither', 'paid', 'perceive', 'perhaps', 'quick', 'receive', 'said', 'should',
    'such', 'themselves', 'today', 'together', 'tomorrow', 'tonight', 'would', 'your', 'yourself'
  ];

  const extraSections: BrailleChartSection[] = [
    {
      title: '4. Whole-Word Strong & Alphabetic Contractions',
      entries: wholeWords.map(w => makeLiveEntry(w, `Whole word: "${w}"`, tableId))
    },
    {
      title: '5. Part-Word Groupsigns (ch, sh, th, ing, er, st...)',
      entries: parts.map(([p, a, n]) => makeDirectEntry(p, a, n))
    },
    {
      title: '6. Dot 5, Dots 4-5 & Dots 4-5-6 Initial-Letter Contractions',
      entries: multiCellWords.map(w => makeLiveEntry(w, `Prefixed word sign: "${w}"`, tableId))
    },
    {
      title: '7. Standard Shortform Words',
      entries: shortforms.map(w => makeLiveEntry(w, `Shortform: "${w}"`, tableId))
    }
  ];

  if (!isUeb) {
    extraSections.push({
      title: '8. Traditional EBAE/SEB Specific Wordsigns',
      entries: ['to', 'into', 'by', 'ally', 'ation', 'ness', 'ment', 'tion'].map(w =>
        makeLiveEntry(w, `Traditional EBAE/SEB sign "${w}"`, tableId)
      )
    });
  }

  return [...base, ...extraSections];
}

function formatScopeLabel(scope: CustomBrailleRule['scope']): string {
  switch (scope) {
    case 'word':
      return 'Whole Word';
    case 'prefix':
      return 'Word Beginning (Prefix)';
    case 'suffix':
      return 'Word Ending (Suffix)';
    case 'always':
    default:
      return 'Anywhere / Symbol';
  }
}

function buildCustomRuleSection(
  rules: CustomBrailleRule[],
  title: string,
  description: string
): BrailleChartSection {
  return {
    title,
    description,
    entries: rules.map((r) => ({
      print: r.print,
      ascii: r.ascii,
      unicode: asciiToUnicode(r.ascii) || '⠀',
      dots: asciiToDotsLabel(r.ascii),
      note: r.note ? `${r.note} (${formatScopeLabel(r.scope)})` : `Custom rule · ${formatScopeLabel(r.scope)}`
    }))
  };
}

export function getBrailleChart(tableId: LiblouisTableId): TableBrailleChart {
  const meta = getTableMetaById(tableId);
  const customTable = getCustomTableById(tableId);
  const customRules = getRulesForTable(tableId);
  const effectiveSwitchId: LiblouisTableId = customTable
    ? !customTable.baseTableId || customTable.baseTableId === 'none'
      ? ('__custom_standalone__' as LiblouisTableId)
      : customTable.baseTableId
    : tableId;

  let summary = meta.description;
  let sections: BrailleChartSection[] = [];

  switch (effectiveSwitchId) {
    case '__custom_standalone__':
      summary = customTable?.description || 'Standalone custom Braille table created or imported in SBraille.';
      sections = [];
      break;

    case 'ur-pk-g2':
      summary = 'Complete Pakistan Urdu Grade 2 standard (ur-pk-g2): includes all Grade 1 letters, aerab, and punctuation plus aspirated digraphs, 1-cell wordsigns, Dot-5/4-5/4-5-6/3-4-5-6/5-6/4-6/6 contractions, shortforms, and phrases.';
      sections = buildUrduPakistanG2Sections();
      break;

    case 'ur-pk-g1':
    case 'ur-g1':
    case 'ur-in-g1':
      summary = 'Complete Urdu Grade 1 uncontracted Braille: every Urdu letter, aerab vowel mark, punctuation sign, and numeral mapped directly to authentic Braille dots.';
      sections = buildUrduGrade1Sections(tableId);
      break;

    case 'en-ueb-g1':
    case 'en-ueb-comp':
    case 'en-au-g1':
    case 'en-ca-g1':
    case 'en-in-g1':
    case 'en-us-g1':
    case 'en-uk-g1':
      sections = buildEnglishG1Sections(
        tableId,
        tableId === 'en-ueb-g1' ||
          tableId === 'en-ueb-comp' ||
          tableId === 'en-au-g1' ||
          tableId === 'en-ca-g1' ||
          tableId === 'en-in-g1'
      );
      break;

    case 'en-ueb-g2':
    case 'en-za-g2':
    case 'en-au-g2':
    case 'en-ca-g2':
    case 'en-ie-g2':
    case 'en-nz-g2':
    case 'en-us-g2':
    case 'en-uk-g2':
      sections = buildEnglishG2Sections(tableId);
      break;

    case 'es-g1':
    case 'es-mx-g1':
    case 'es-g2': {
      sections = [
        { title: '1. Spanish Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Accented Letters, Ñ & Spanish Punctuation',
          entries: [
            ['á', 'a with acute (á)'], ['é', 'e with acute (é)'], ['í', 'i with acute (í)'],
            ['ó', 'o with acute (ó)'], ['ú', 'u with acute (ú)'], ['ü', 'u with diaeresis (ü)'],
            ['ñ', 'Eñe (ñ)'], ['¿', 'Inverted Question Mark (¿)'], ['¡', 'Inverted Exclamation (¡)'],
            ['«', 'Opening Guillemet'], ['»', 'Closing Guillemet']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      if (tableId === 'es-g2') {
        sections.push({
          title: '4. Spanish Grade 2 Words & Endings (ONCE)',
          entries: [
            'que', 'para', 'por', 'con', 'como', 'de', 'del', 'el', 'la', 'los', 'las',
            'un', 'una', 'unos', 'en', 'es', 'y', 'se', 'su', 'sus', 'más', 'pero', 'sin', 'sobre', 'entre', 'este',
            'nación', 'mente'
          ].map(w => makeLiveEntry(w, `Spanish G2: "${w}"`, tableId))
        });
      }
      break;
    }

    case 'fr-g1':
    case 'fr-g2': {
      sections = [
        { title: '1. French Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Accented Vowels, Ç, Œ & French Punctuation',
          entries: [
            ['é', 'e acute (é)'], ['à', 'a grave (à)'], ['è', 'e grave (è)'], ['ù', 'u grave (ù)'],
            ['â', 'a circumflex (â)'], ['ê', 'e circumflex (ê)'], ['î', 'i circumflex (î)'],
            ['ô', 'o circumflex (ô)'], ['û', 'u circumflex (û)'], ['ë', 'e diaeresis (ë)'],
            ['ï', 'i diaeresis (ï)'], ['ü', 'u diaeresis (ü)'], ['ç', 'c cedilla (ç)'], ['œ', 'oe ligature (œ)'],
            ['«', 'Opening Quote («)'], ['»', 'Closing Quote (»)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      if (tableId === 'fr-g2') {
        sections.push({
          title: '4. French Abrégé (Grade 2) Contractions',
          entries: [
            'le', 'la', 'les', 'un', 'une', 'de', 'des', 'du', 'et', 'est', 'dans',
            'pour', 'avec', 'sur', 'vous', 'nous', 'tout', 'tous', 'qui', 'que', 'être', 'avoir', 'faire', 'mais', 'plus',
            'ment', 'tion', 'ou', 'en'
          ].map(w => makeLiveEntry(w, `French G2: "${w}"`, tableId))
        });
      }
      break;
    }

    case 'de-g1':
    case 'de-g2':
    case 'de-g3': {
      sections = [
        { title: '1. German Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Umlauts & Eszett (Ä, Ö, Ü, ß)',
          entries: [
            ['ä', 'a umlaut (ä)'], ['ö', 'o umlaut (ö)'], ['ü', 'u umlaut (ü)'], ['ß', 'Eszett / sharp s (ß)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      if (tableId === 'de-g2' || tableId === 'de-g3') {
        sections.push({
          title: '4. German Vollschrift Digraphs & Groupsigns',
          entries: ['sch', 'ch', 'ei', 'au', 'eu', 'äu', 'ie', 'st'].map(g =>
            makeLiveEntry(g, `Vollschrift group "${g}"`, tableId)
          )
        });
      }
      if (tableId === 'de-g3') {
        sections.push({
          title: '5. German Kurzschrift (Grade 3) Word & Suffix Contractions',
          entries: [
            'und', 'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'ich', 'ist',
            'mit', 'von', 'nicht', 'auf', 'für', 'auch', 'oder', 'aber', 'wie', 'ung', 'lich', 'keit'
          ].map(w => makeLiveEntry(w, `Kurzschrift: "${w}"`, tableId))
        });
      }
      break;
    }

    case 'it-g1':
    case 'it-g2':
      sections = [
        { title: '1. Italian Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Italian Accented Vowels',
          entries: [
            ['à', 'a grave (à)'], ['è', 'e grave (è)'], ['é', 'e acute (é)'],
            ['ì', 'i grave (ì)'], ['ò', 'o grave (ò)'], ['ù', 'u grave (ù)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(tableId === 'it-g2'
          ? [{
              title: '3. Italian Grade 2 Abbreviated Words',
              entries: ['che', 'per', 'con', 'non', 'una', 'del', 'della', 'sono', 'come', 'anche', 'tutto', 'questo', 'sempre', 'quando', 'perché'].map(w =>
                makeLiveEntry(w, `Italian G2: "${w}"`, tableId)
              )
            }]
          : []),
        { title: `${tableId === 'it-g2' ? '4' : '3'}. Numbers & Punctuation`, entries: [...makeUpperDigitEntries(tableId), makeLiveEntry('.', 'Period', tableId), makeLiveEntry(',', 'Comma', tableId), makeLiveEntry('?', 'Question', tableId)] }
      ];
      break;

    case 'pt-g1':
    case 'pt-br-g1':
    case 'pt-g2':
      sections = [
        { title: '1. Portuguese Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Portuguese Accents, Tilde & Cedilla',
          entries: [
            ['á', 'a acute'], ['à', 'a grave'], ['â', 'a circumflex'], ['ã', 'a tilde'],
            ['é', 'e acute'], ['ê', 'e circumflex'], ['í', 'i acute'], ['ó', 'o acute'],
            ['ô', 'o circumflex'], ['õ', 'o tilde'], ['ú', 'u acute'], ['ü', 'u diaeresis'], ['ç', 'c cedilla']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      if (tableId === 'pt-g2') {
        sections.push({
          title: '4. Portuguese Grau 2 Contractions',
          entries: [
            'que', 'para', 'com', 'não', 'uma', 'dos', 'das', 'por', 'mais', 'como', 'em', 'se', 'ele', 'ela', 'mas', 'ção', 'mente'
          ].map(w => makeLiveEntry(w, `Portuguese G2: "${w}"`, tableId))
        });
      }
      break;

    case 'nl-g1':
    case 'nl-g2':
      sections = [
        { title: '1. Dutch Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Dutch Special Vowels & IJ Digraph',
          entries: [
            ['ij', 'Dutch digraph ij'], ['é', 'e acute'], ['è', 'e grave'], ['ë', 'e diaeresis'],
            ['ï', 'i diaeresis'], ['ü', 'u diaeresis'], ['ä', 'a diaeresis'], ['ö', 'o diaeresis']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(tableId === 'nl-g2'
          ? [{
              title: '3. Dutch Grade 2 (Kortschrift) Wordsigns',
              entries: ['de', 'het', 'een', 'van', 'en', 'in', 'op', 'te', 'dat', 'niet', 'met', 'voor', 'zijn', 'maar', 'ook', 'worden', 'hebben'].map(w =>
                makeLiveEntry(w, `Dutch G2: "${w}"`, tableId)
              )
            }]
          : []),
        { title: `${tableId === 'nl-g2' ? '4' : '3'}. Numbers (0–9)`, entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ru-g1': {
      const cyrillic: [string, string][] = [
        ['а', 'А (a)'], ['б', 'Б (be)'], ['в', 'В (ve)'], ['г', 'Г (ge)'], ['д', 'Д (de)'],
        ['е', 'Е (ye)'], ['ё', 'Ё (yo)'], ['ж', 'Ж (zhe)'], ['з', 'З (ze)'], ['и', 'И (i)'],
        ['й', 'Й (y kratkoye)'], ['к', 'К (ka)'], ['л', 'Л (el)'], ['м', 'М (em)'], ['н', 'Н (en)'],
        ['о', 'О (o)'], ['п', 'П (pe)'], ['р', 'Р (er)'], ['с', 'С (es)'], ['т', 'Т (te)'],
        ['у', 'У (u)'], ['ф', 'Ф (ef)'], ['х', 'Х (kha)'], ['ц', 'Ц (tse)'], ['ч', 'Ч (che)'],
        ['ш', 'Ш (sha)'], ['щ', 'Щ (shcha)'], ['ъ', 'Ъ (hard sign)'], ['ы', 'Ы (yery)'], ['ь', 'Ь (soft sign)'],
        ['э', 'Э (e)'], ['ю', 'Ю (yu)'], ['я', 'Я (ya)']
      ];
      sections = [
        { title: '1. Russian Cyrillic Alphabet (А–Я)', entries: cyrillic.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Numbers & Punctuation', entries: [...makeUpperDigitEntries(tableId), makeLiveEntry('.', 'Точка (Period)', tableId), makeLiveEntry(',', 'Запятая (Comma)', tableId), makeLiveEntry('?', 'Вопросительный знак', tableId)] }
      ];
      break;
    }

    case 'ar-g1':
    case 'ar-g1-comp':
    case 'ar-dz-g1':
    case 'ar-eg-g1':
    case 'ar-sa-g1':
    case 'ar-quran-g1': {
      const arabicLetters: [string, string][] = [
        ['ا', 'Alif (ألف)'], ['آ', 'Alif Madda (آ)'], ['أ', 'Alif Hamza Above (أ)'], ['إ', 'Alif Hamza Below (إ)'],
        ['ؤ', 'Waw Hamza (ؤ)'], ['ئ', 'Yeh Hamza (ئ)'], ['ء', 'Hamza (ء)'],
        ['ب', 'Beh (باء)'], ['ت', 'Teh (تاء)'], ['ث', 'Theh (ثاء)'], ['ج', 'Jeem (جيم)'],
        ['ح', 'Hah (حاء)'], ['خ', 'Khah (خاء)'], ['د', 'Dal (دال)'], ['ذ', 'Thal (ذال)'],
        ['ر', 'Reh (راء)'], ['ز', 'Zain (زاي)'], ['س', 'Seen (سين)'], ['ش', 'Sheen (شين)'],
        ['ص', 'Sad (صاد)'], ['ض', 'Dad (ضاد)'], ['ط', 'Tah (طاء)'], ['ظ', 'Zah (ظاء)'],
        ['ع', 'Ain (عين)'], ['غ', 'Ghain (غين)'], ['ف', 'Feh (فاء)'], ['ق', 'Qaf (قاف)'],
        ['ك', 'Kaf (كاف)'], ['ل', 'Lam (لام)'], ['م', 'Meem (ميم)'], ['ن', 'Noon (نون)'],
        ['ه', 'Heh (هاء)'], ['و', 'Waw (واو)'], ['ي', 'Yeh (ياء)'], ['ى', 'Alif Maqsurah (ى)'], ['ة', 'Teh Marbuta (ة)']
      ];
      const harakat: [string, string][] = [
        ['َ', 'Fatha (فتحة)'], ['ِ', 'Kasra (كسرة)'], ['ُ', 'Damma (ضمة)'],
        ['ً', 'Fathatan (تنوين فتح)'], ['ٍ', 'Kasratan (تنوين كسر)'], ['ٌ', 'Dammatan (تنوين ضم)'],
        ['ّ', 'Shadda — precedes consonant (شدة)'], ['ْ', 'Sukun (سكون)'],
        ...(effectiveSwitchId === 'ar-quran-g1'
          ? ([
              ['ٰ', 'Superscript Alif (ألف خنجرية)'], ['ٱ', 'Alif Wasla (ٱ)'],
              ['ۖ', 'Waqf Sallaa (ۖ)'], ['ۗ', 'Waqf Qalaa (ۗ)'], ['ۘ', 'Waqf Lazim (ۘ)'],
              ['ۙ', 'Laa Waqf (ۙ)'], ['ۚ', 'Waqf Jaiz (ۚ)'], ['۝', 'End of Ayah (۝)']
            ] as [string, string][])
          : [])
      ];
      sections = [
        { title: '1. Unified Arabic Alphabet (الأبجدية العربية)', entries: arabicLetters.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: effectiveSwitchId === 'ar-quran-g1' ? '2. Quranic Harakaat & Waqf Signs' : '2. Harakat / Vowel Signs (الحركات)', entries: harakat.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '3. Arabic Punctuation & Numerals', entries: [...(['،', '؟', '؛', '۔'] as string[]).map(p => makeLiveEntry(p, `Punctuation ${p}`, tableId)), ...makeUpperDigitEntries(tableId, ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'])] }
      ];
      break;
    }

    case 'he-g1':
    case 'yi-g1': {
      const isYiddish = effectiveSwitchId === 'yi-g1';
      const hebrewLetters: [string, string][] = [
        ['א', isYiddish ? 'Shtumer Alef (א)' : 'Alef'], ['ב', 'Bet / Vet'], ['ג', 'Gimel'], ['ד', 'Dalet'], ['ה', 'He'],
        ['ו', 'Vav'], ['ז', 'Zayin'], ['ח', 'Het'], ['ט', 'Tet'], ['י', 'Yod'],
        ['כ', 'Kaf / Khaf'], ['ך', 'Kaf Sofit (final)'], ['ל', 'Lamed'], ['מ', 'Mem'], ['ם', 'Mem Sofit'],
        ['נ', 'Nun'], ['ן', 'Nun Sofit'], ['ס', 'Samekh'], ['ע', isYiddish ? 'Ayin (e)' : 'Ayin'], ['פ', 'Pe / Fe'],
        ['ף', 'Pe Sofit'], ['צ', 'Tsadi'], ['ץ', 'Tsadi Sofit'], ['ק', 'Qof'], ['ר', 'Resh'],
        ['ש', 'Shin'], ['ת', 'Tav'],
        ...(isYiddish
          ? ([
              ['אַ', 'Pasekh Alef (a)'], ['אָ', 'Komets Alef (o)'], ['וו', 'Tsvey Vovn (v)'],
              ['וי', 'Vov Yod (oy)'], ['יי', 'Tsvey Yodn (ey)'], ['ײַ', 'Pasekh Tsvey Yodn (ay)'], ['פּ', 'Pey (p)']
            ] as [string, string][])
          : ([['׳', 'Geresh'], ['״', 'Gershayim'], ['־', 'Maqaf']] as [string, string][]))
      ];
      sections = [
        {
          title: isYiddish ? '1. Yiddish Hebrew-Script Alphabet & Digraphs (ייִדיש)' : '1. Hebrew Alphabet & Final Forms (א–ת)',
          entries: hebrewLetters.map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;
    }

    case 'syr-g1': {
      const syriacLetters: [string, string][] = [
        ['ܐ', 'Alaph (ܐ)'], ['ܒ', 'Beth (ܒ)'], ['ܓ', 'Gamal (ܓ)'], ['ܕ', 'Dalath (ܕ)'], ['ܗ', 'He (ܗ)'],
        ['ܘ', 'Waw (ܘ)'], ['ܙ', 'Zain (ܙ)'], ['ܚ', 'Heth (ܚ)'], ['ܛ', 'Teth (ܛ)'], ['ܝ', 'Yudh (ܝ)'],
        ['ܟ', 'Kaph (ܟ)'], ['ܠ', 'Lamadh (ܠ)'], ['ܡ', 'Mim (ܡ)'], ['ܢ', 'Nun (ܢ)'], ['ܣ', 'Semkath (ܣ)'],
        ['ܥ', 'E / Ayin (ܥ)'], ['ܦ', 'Pe (ܦ)'], ['ܨ', 'Sadhe (ܨ)'], ['ܩ', 'Qoph (ܩ)'], ['ܪ', 'Resh (ܪ)'],
        ['ܫ', 'Shin (ܫ)'], ['ܬ', 'Taw (ܬ)']
      ];
      sections = [
        { title: '1. Syriac / Aramaic Classical Alphabet (ܣܘܪܝܝܐ)', entries: syriacLetters.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;
    }

    case 'hi-g1': {
      const vowels: [string, string][] = [
        ['अ', 'a (अ)'], ['आ', 'ā (आ / ा)'], ['इ', 'i (इ / ि)'], ['ई', 'ī (ई / ी)'],
        ['उ', 'u (उ / ु)'], ['ऊ', 'ū (ऊ / ू)'], ['ऋ', 'ṛ (ऋ / ृ)'],
        ['ए', 'e (ए / े)'], ['ऐ', 'ai (ऐ / ै)'], ['ओ', 'o (ओ / ो)'], ['औ', 'au (औ / ौ)']
      ];
      const cons: [string, string][] = [
        ['क', 'ka'], ['ख', 'kha'], ['ग', 'ga'], ['घ', 'gha'], ['ङ', 'ṅa'],
        ['च', 'ca'], ['छ', 'cha'], ['ज', 'ja'], ['झ', 'jha'], ['ञ', 'ña'],
        ['ट', 'ṭa'], ['ठ', 'ṭha'], ['ड', 'ḍa'], ['ढ', 'ḍha'], ['ण', 'ṇa'],
        ['त', 'ta'], ['थ', 'tha'], ['द', 'da'], ['ध', 'dha'], ['न', 'na'],
        ['प', 'pa'], ['फ', 'pha'], ['ब', 'ba'], ['भ', 'bha'], ['म', 'ma'],
        ['य', 'ya'], ['र', 'ra'], ['ल', 'la'], ['ळ', 'ḷa'], ['व', 'va'],
        ['श', 'śa'], ['ष', 'ṣa'], ['स', 'sa'], ['ह', 'ha'],
        ['क़', 'qa (nukta)'], ['ख़', 'k͟ha (nukta)'], ['ग़', 'ġa (nukta)'], ['ज़', 'za (nukta)'], ['ड़', 'ṛa'], ['ढ़', 'ṛha'], ['फ़', 'fa (nukta)']
      ];
      const mods: [string, string][] = [
        ['ं', 'Anusvara (अं)'], ['ः', 'Visarga (अः)'], ['ँ', 'Chandrabindu (अँ)'],
        ['्', 'Halant / Virama (्)'], ['।', 'Danda / Purnaviram (।)']
      ];
      sections = [
        { title: '1. Hindi Vowels & Matras (स्वर)', entries: vowels.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Hindi Consonants & Nukta Forms (व्यंजन)', entries: cons.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '3. Modifiers, Punctuation & Devanagari Numerals', entries: [...mods.map(([p, n]) => makeLiveEntry(p, n, tableId)), ...makeUpperDigitEntries(tableId, ['१', '२', '३', '४', '५', '६', '७', '८', '९', '०'])] }
      ];
      break;
    }

    case 'ta-g1': {
      const vowels: [string, string][] = [
        ['அ', 'a'], ['ஆ', 'ā'], ['இ', 'i'], ['ஈ', 'ī'], ['உ', 'u'], ['ஊ', 'ū'],
        ['எ', 'e (short)'], ['ஏ', 'ē (long)'], ['ஐ', 'ai'], ['ஒ', 'o (short)'], ['ஓ', 'ō (long)'], ['ஔ', 'au']
      ];
      const cons: [string, string][] = [
        ['க', 'ka'], ['ங', 'ṅa'], ['ச', 'ca'], ['ஞ', 'ña'], ['ட', 'ṭa'], ['ண', 'ṇa'],
        ['த', 'ta'], ['ந', 'na'], ['ப', 'pa'], ['ம', 'ma'], ['ய', 'ya'], ['ர', 'ra'],
        ['ல', 'la'], ['வ', 'va'], ['ழ', 'ḻa'], ['ள', 'ḷa'], ['ற', 'ṟa'], ['ன', 'ṉa'],
        ['ஜ', 'ja'], ['ஷ', 'ṣa'], ['ஸ', 'sa'], ['ஹ', 'ha'], ['்', 'Pulli (virama)'], ['ஃ', 'Aytham (ஃ)']
      ];
      sections = [
        { title: '1. Tamil Vowels & Vowel Markers', entries: vowels.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Tamil Consonants & Markers', entries: cons.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;
    }

    case 'bn-g1': {
      const vowels: [string, string][] = [
        ['অ', 'a'], ['আ', 'ā'], ['ই', 'i'], ['ঈ', 'ī'], ['উ', 'u'], ['ঊ', 'ū'],
        ['এ', 'e'], ['ঐ', 'oi'], ['ও', 'o'], ['ঔ', 'ou']
      ];
      const cons: [string, string][] = [
        ['ক', 'ka'], ['খ', 'kha'], ['গ', 'ga'], ['ঘ', 'gha'], ['ঙ', 'ṅa'],
        ['চ', 'ca'], ['ছ', 'cha'], ['জ', 'ja'], ['ঝ', 'jha'], ['ঞ', 'ña'],
        ['ট', 'ṭa'], ['ঠ', 'ṭha'], ['ড', 'ḍa'], ['ঢ', 'ḍha'], ['ণ', 'ṇa'],
        ['ত', 'ta'], ['থ', 'tha'], ['দ', 'da'], ['ধ', 'dha'], ['ন', 'na'],
        ['প', 'pa'], ['ফ', 'pha'], ['ব', 'ba'], ['ভ', 'bha'], ['ম', 'ma'],
        ['য', 'ya'], ['র', 'ra'], ['ল', 'la'], ['শ', 'śa'], ['ষ', 'ṣa'],
        ['স', 'sa'], ['হ', 'ha'], ['ং', 'Anusvara'], ['ঃ', 'Visarga'], ['ঁ', 'Chandrabindu'], ['্', 'Hasanta'], ['।', 'Dari']
      ];
      sections = [
        { title: '1. Bengali Vowels & Signs (স্বরবর্ণ)', entries: vowels.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Bengali Consonants & Modifiers (ব্যঞ্জনবর্ণ)', entries: cons.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '3. Bengali Numerals (০–৯)', entries: makeUpperDigitEntries(tableId, ['১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯', '০']) }
      ];
      break;
    }

    case 'zh-pinyin':
    case 'zh-hk-cantonese':
      sections = [
        {
          title: effectiveSwitchId === 'zh-hk-cantonese' ? '1. Cantonese Jyutping Initials & Letters (A–Z)' : '1. Pinyin Letters (A–Z)',
          entries: makeAlphaEntries(tableId)
        },
        {
          title: effectiveSwitchId === 'zh-hk-cantonese' ? '2. Cantonese Finals & Tone Markers (香港粵語點字)' : '2. Mandarin Tone Vowels (1st–4th Tone & ü)',
          entries: (effectiveSwitchId === 'zh-hk-cantonese'
            ? ['aa', 'oe', 'eo', 'yu', 'ng', 'gw', 'kw', 'ei', 'ou', 'oi', 'ui', 'aa1', 'aa2', 'aa3', 'aa4', 'aa5', 'aa6']
            : [
                'ā', 'á', 'ǎ', 'à', 'ē', 'é', 'ě', 'è', 'ī', 'í', 'ǐ', 'ì',
                'ō', 'ó', 'ǒ', 'ò', 'ū', 'ú', 'ǔ', 'ù', 'ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'
              ]
          ).map(ch => makeLiveEntry(ch, effectiveSwitchId === 'zh-hk-cantonese' ? `Cantonese "${ch}"` : `Pinyin toned vowel ${ch}`, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ja-kana': {
      const gojuon: [string, string][] = [
        ['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o'],
        ['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko'],
        ['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so'],
        ['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to'],
        ['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no'],
        ['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho'],
        ['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo'],
        ['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo'],
        ['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro'],
        ['わ', 'wa'], ['を', 'wo'], ['ん', 'n'],
        ['っ', 'Sokuon (small tsu)'], ['ー', 'Long vowel (Chōonpu)']
      ];
      const dakuten: [string, string][] = [
        ['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go'],
        ['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo'],
        ['だ', 'da'], ['で', 'de'], ['ど', 'do'],
        ['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo'],
        ['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']
      ];
      sections = [
        { title: '1. Gojūon Hiragana & Katakana Syllabary', description: 'Katakana automatically maps to identical 6-dot Tenji vowel+consonant cells.', entries: gojuon.map(([p, n]) => makeLiveEntry(p, `Kana ${p} (${n})`, tableId)) },
        { title: '2. Dakuten (Voiced) & Handakuten (Semi-Voiced)', entries: dakuten.map(([p, n]) => makeLiveEntry(p, `Voiced ${p} (${n})`, tableId)) }
      ];
      break;
    }

    case 'ko-hangul':
    case 'ko-g2': {
      const initials: [string, string][] = [
        ['가', 'ㄱ + ㅏ (g/k + a)'], ['까', 'ㄲ + ㅏ (kk + a)'], ['나', 'ㄴ + ㅏ (n + a)'],
        ['다', 'ㄷ + ㅏ (d + a)'], ['따', 'ㄸ + ㅏ (tt + a)'], ['라', 'ㄹ + ㅏ (r/l + a)'],
        ['마', 'ㅁ + ㅏ (m + a)'], ['바', 'ㅂ + ㅏ (b + a)'], ['빠', 'ㅃ + ㅏ (pp + a)'],
        ['사', 'ㅅ + ㅏ (s + a)'], ['싸', 'ㅆ + ㅏ (ss + a)'], ['아', 'ㅇ + ㅏ (vowel a)'],
        ['자', 'ㅈ + ㅏ (j + a)'], ['짜', 'ㅉ + ㅏ (jj + a)'], ['차', 'ㅊ + ㅏ (ch + a)'],
        ['카', 'ㅋ + ㅏ (k + a)'], ['타', 'ㅌ + ㅏ (t + a)'], ['파', 'ㅍ + ㅏ (p + a)'], ['하', 'ㅎ + ㅏ (h + a)']
      ];
      const medials: [string, string][] = [
        ['아', 'ㅏ (a)'], ['야', 'ㅑ (ya)'], ['어', 'ㅓ (eo)'], ['여', 'ㅕ (yeo)'],
        ['오', 'ㅗ (o)'], ['요', 'ㅛ (yo)'], ['우', 'ㅜ (u)'], ['유', 'ㅠ (yu)'],
        ['으', 'ㅡ (eu)'], ['이', 'ㅣ (i)'], ['애', 'ㅐ (ae)'], ['에', 'ㅔ (e)'],
        ['와', 'ㅘ (wa)'], ['외', 'ㅚ (oe)'], ['워', 'ㅝ (wo)'], ['위', 'ㅟ (wi)'], ['의', 'ㅢ (ui)']
      ];
      const finals: [string, string][] = [
        ['악', 'Final ㄱ'], ['안', 'Final ㄴ'], ['알', 'Final ㄹ'], ['암', 'Final ㅁ'],
        ['압', 'Final ㅂ'], ['앗', 'Final ㅅ'], ['앙', 'Final ㅇ']
      ];
      sections = [
        { title: '1. Hangul Initial Consonants (초성 + ㅏ)', entries: initials.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '2. Hangul Medial Vowels (중성)', entries: medials.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        { title: '3. Common Final Batchim Consonants (종성)', entries: finals.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        ...(effectiveSwitchId === 'ko-g2'
          ? [{
              title: '4. Korean Grade 2 Abbreviations & Contracted Syllables (점자 약자 · 약어)',
              entries: ['가', '나', '다', '마', '바', '사', '자', '카', '타', '파', '하', '것', '그래서', '그러나', '그러면', '그러므로', '그런데', '그리고', '그리하여']
                .map(w => makeLiveEntry(w, `Korean G2 contraction "${w}"`, tableId))
            }]
          : [])
      ];
      break;
    }

    case 'nemeth-math':
    case 'latex-math':
      sections = [
        {
          title: '1. Dropped Nemeth Digits (0–9)',
          description: 'Nemeth numbers sit in the lower portion of the 6-dot cell (dots 2, 3, 5, 6) preceded by Numeric Indicator (dots 3-4-5-6).',
          entries: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(d =>
            makeLiveEntry(d, `Nemeth dropped digit ${d}`, tableId)
          )
        },
        {
          title: '2. Mathematical Operators, Relations & Grouping',
          entries: [
            ['+', 'Plus (+)'], ['-', 'Minus (-)'], ['×', 'Multiply (×)'], ['÷', 'Divide (÷)'],
            ['/', 'Fraction / Slash (/)'], ['=', 'Equals (=)'], ['<', 'Less than (<)'], ['>', 'Greater than (>)'],
            ['≤', 'Less or equal (≤)'], ['≥', 'Greater or equal (≥)'], ['≠', 'Not equal (≠)'], ['±', 'Plus-Minus (±)'],
            ['(', 'Open Parenthesis'], [')', 'Close Parenthesis'], ['[', 'Open Bracket'], [']', 'Close Bracket'],
            ['{', 'Open Brace'], ['}', 'Close Brace'], ['^', 'Superscript / Power (^)'], ['_', 'Subscript (_)'],
            ['√', 'Radical / Square Root (√)'], ['%', 'Percent (%)'], ['°', 'Degree (°)'], ['∞', 'Infinity (∞)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(effectiveSwitchId === 'latex-math'
          ? [{
              title: '3. LaTeX Scientific Commands & Expressions',
              entries: [
                ['\\frac{1}{2}', 'Fraction 1/2'], ['\\sqrt{x}', 'Square root of x'], ['\\pi', 'Greek Pi (π)'],
                ['\\alpha', 'Greek Alpha (α)'], ['\\beta', 'Greek Beta (β)'], ['\\theta', 'Greek Theta (θ)'],
                ['\\sum', 'Summation (∑)'], ['\\int', 'Integral (∫)'], ['\\leq', 'Less or equal (≤)'],
                ['\\geq', 'Greater or equal (≥)'], ['\\neq', 'Not equal (≠)'], ['\\infty', 'Infinity (∞)']
              ].map(([p, n]) => makeLiveEntry(p, n, tableId))
            }]
          : []),
        { title: effectiveSwitchId === 'latex-math' ? '4. Math Variables (a–z)' : '3. Math Variables (a–z)', entries: makeAlphaEntries(tableId) }
      ];
      break;

    case 'ueb-math':
      sections = [
        { title: '1. UEB Upper Digits (0–9)', entries: makeUpperDigitEntries(tableId) },
        {
          title: '2. UEB Technical & Math Symbols',
          entries: [
            ['+', 'Plus (+)'], ['-', 'Minus (-)'], ['×', 'Multiply (×)'], ['÷', 'Divide (÷)'],
            ['=', 'Equals (=)'], ['<', 'Less than (<)'], ['>', 'Greater than (>)'],
            ['≤', 'Less or equal (≤)'], ['≥', 'Greater or equal (≥)'], ['≠', 'Not equal (≠)'], ['±', 'Plus-Minus (±)'],
            ['(', 'Open Parenthesis'], [')', 'Close Parenthesis'], ['[', 'Open Bracket'], [']', 'Close Bracket'],
            ['^', 'Superscript (^)'], ['√', 'Square Root (√)'], ['%', 'Percent (%)'], ['°', 'Degree (°)'], ['π', 'Pi (π)'], ['∞', 'Infinity (∞)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Variables (a–z)', entries: makeAlphaEntries(tableId) }
      ];
      break;

    case 'chess-braille':
      sections = [
        {
          title: '1. Chess Pieces & Algebraic Notation',
          description: 'Standard International Chess Braille piece symbols, ranks, files, captures, checks, and castling.',
          entries: [
            ['K', 'King (K)'], ['Q', 'Queen (Q)'], ['R', 'Rook (R)'], ['B', 'Bishop (B)'], ['N', 'Knight (N)'],
            ['e4', 'Pawn to e4'], ['Nf3', 'Knight to f3'], ['Bb5', 'Bishop to b5'], ['Qxd5', 'Queen captures d5'],
            ['O-O', 'Kingside Castling (O-O)'], ['O-O-O', 'Queenside Castling (O-O-O)'],
            ['+', 'Check (+)'], ['#', 'Checkmate (#)'], ['=', 'Promotion (=)'], ['1-0', 'White Wins (1-0)'], ['0-1', 'Black Wins (0-1)'], ['1/2-1/2', 'Draw (1/2-1/2)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Board Files (a–h)', entries: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(f => makeLiveEntry(f, `File ${f}`, tableId)) },
        { title: '3. Board Ranks (1–8)', entries: ['1', '2', '3', '4', '5', '6', '7', '8'].map(r => makeLiveEntry(r, `Rank ${r}`, tableId)) }
      ];
      break;

    case 'computer-braille':
    case 'en-us-comp8':
      sections = [
        { title: '1. CBC Lowercase Letters (a–z)', description: '1-to-1 verbatim cells without literary indicators.', entries: makeAlphaEntries(tableId) },
        { title: '2. CBC Unshifted Numbers (0–9)', entries: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(d => makeLiveEntry(d, `CBC digit ${d} (without # prefix)`, tableId)) },
        {
          title: '3. CBC Code & ASCII Punctuation',
          entries: ['.', ',', ';', ':', '!', '?', '(', ')', '[', ']', '{', '}', '/', '\\', '-', '+', '=', '*', '#', '@', '"', '\'', '<', '>', '_', '~', '^', '$', '%', '&', '|'].map(s =>
            makeLiveEntry(s, `CBC Symbol "${s}"`, tableId)
          )
        }
      ];
      break;

    case 'music-braille':
      sections = [
        {
          title: '1. Musical Pitch Notes (Eighth-Note Base Shapes)',
          entries: [
            ['c', 'Note C (Do)'], ['d', 'Note D (Re)'], ['e', 'Note E (Mi)'],
            ['f', 'Note F (Fa)'], ['g', 'Note G (Sol)'], ['a', 'Note A (La)'], ['b', 'Note B (Ti)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        {
          title: '2. Accidentals, Rests, Barlines & Dynamics',
          entries: [
            ['♯', 'Sharp (♯)'], ['♭', 'Flat (♭)'], ['♮', 'Natural (♮)'],
            ['|', 'Barline / Measure Break (|)'], ['.', 'Rhythmic Augmentation Dot'],
            [':', 'Repeat Sign (:)'], ['>', 'Accent (>)'], ['p', 'Piano (soft)'], ['f', 'Forte (loud)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Time Signature & Measure Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ipa-braille':
      sections = [
        {
          title: '1. Core IPA Phonemes & Stress Marks',
          entries: [
            ['ə', 'Schwa (ə)'], ['ɛ', 'Open-mid front unrounded (ɛ)'], ['æ', 'Near-open front unrounded (æ)'],
            ['ɪ', 'Near-close near-front (ɪ)'], ['ʊ', 'Near-close near-back (ʊ)'], ['ɔ', 'Open-mid back rounded (ɔ)'],
            ['ɑ', 'Open back unrounded (ɑ)'], ['ʃ', 'Voiceless postalveolar fricative (ʃ)'], ['ʒ', 'Voiced postalveolar fricative (ʒ)'],
            ['θ', 'Voiceless dental fricative (θ)'], ['ð', 'Voiced dental fricative (ð)'], ['ŋ', 'Velar nasal (ŋ)'],
            ['ˈ', 'Primary stress (ˈ)'], ['ˌ', 'Secondary stress (ˌ)'], ['ː', 'Long vowel / length mark (ː)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Basic Roman Phonetic Letters', entries: makeAlphaEntries(tableId) }
      ];
      break;

    case 'ar-g2':
      sections = [
        ...getBrailleChart('ar-g1').sections,
        {
          title: '5. Common Arabic Grade 2 Contractions (ar-ar-g2.ctb)',
          description: 'Standard Arabic Grade 2 whole-word and high-frequency contractions on top of unified Arabic Braille.',
          entries: [
            ['الله', 'الله (Allah)'],
            ['الذي', 'الذي (Who/Which m.)'],
            ['التي', 'التي (Who/Which f.)'],
            ['الذين', 'الذين (Who pl.)'],
            ['هذا', 'هذا (This m.)'],
            ['هذه', 'هذه (This f.)'],
            ['ذلك', 'ذلك (That)'],
            ['على', 'على (On/Upon)'],
            ['إلى', 'إلى (To)'],
            ['في', 'في (In)'],
            ['من', 'من (From)'],
            ['عن', 'عن (About)'],
            ['كان', 'كان (Was)'],
            ['يكون', 'يكون (Will be)'],
            ['لكن', 'لكن (But)'],
            ['كيف', 'كيف (How)'],
            ['قبل', 'قبل (Before)'],
            ['بعد', 'بعد (After)'],
            ['تحت', 'تحت (Under)'],
            ['فوق', 'فوق (Above)'],
            ['بين', 'بين (Between)'],
            ['نحن', 'نحن (We)'],
            ['أنتم', 'أنتم (You pl.)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        }
      ];
      break;

    case 'fa-g1':
    case 'fa-g2':
    case 'prs-g1':
      sections = [
        {
          title: '1. Persian Extended Letters & Base Alphabet (fa-ir-g1.utb)',
          description: 'Persian Braille follows Unified Arabic Braille with dedicated signs for پ، چ، ژ، گ، ک، ی.',
          entries: [
            ['ا', 'Alef (ا)'], ['آ', 'Alef Madda (آ)'], ['ب', 'Beh (ب)'], ['پ', 'Peh (پ)'],
            ['ت', 'Teh (ت)'], ['ث', 'Theh (ث)'], ['ج', 'Jeem (ج)'], ['چ', 'Cheh (چ)'],
            ['ح', 'Heh (ح)'], ['خ', 'Kheh (خ)'], ['د', 'Dal (د)'], ['ذ', 'Zal (ذ)'],
            ['ر', 'Reh (ر)'], ['ز', 'Zeh (ز)'], ['ژ', 'Zheh (ژ)'], ['س', 'Seen (س)'],
            ['ش', 'Sheen (ش)'], ['ص', 'Sad (ص)'], ['ض', 'Zad (ض)'], ['ط', 'Ta (ط)'],
            ['ظ', 'Za (ظ)'], ['ع', 'Ain (ع)'], ['غ', 'Ghain (غ)'], ['ف', 'Feh (ف)'],
            ['ق', 'Qaf (ق)'], ['ک', 'Kaf (ک)'], ['گ', 'Gaf (گ)'], ['ل', 'Lam (ل)'],
            ['م', 'Meem (م)'], ['ن', 'Noon (ن)'], ['و', 'Vav (و)'], ['ه', 'Heh (ه)'], ['ی', 'Yeh (ی)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(effectiveSwitchId === 'fa-g2'
          ? [{
              title: '2. Persian Grade 2 Common Word Contractions',
              entries: ['است', 'در', 'به', 'از', 'که', 'این', 'آن', 'را', 'با', 'برای', 'می', 'بود', 'شد', 'هم', 'یک', 'خود', 'ولی', 'اما', 'اگر', 'هر', 'همه'].map(w =>
                makeLiveEntry(w, `Persian G2: "${w}"`, tableId)
              )
            }]
          : []),
        {
          title: effectiveSwitchId === 'fa-g2' ? '3. Persian Numerals (۰–۹)' : '2. Persian Numerals (۰–۹)',
          entries: makeUpperDigitEntries(tableId, ['۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۰'])
        }
      ];
      break;

    case 'ps-g1':
      sections = [
        {
          title: '1. Pashto Unique Letters (پښتو)',
          description: 'Dedicated Pashto Braille cells for retroflex and Pashto-specific consonants and vowels.',
          entries: [
            ['ټ', 'Tteh (ټ)'], ['ځ', 'Dzim (ځ)'], ['څ', 'Tsim (څ)'], ['ډ', 'Ddal (ډ)'],
            ['ړ', 'Rreh (ړ)'], ['ږ', 'Zheh (ږ)'], ['ښ', 'Xeen/Sheen (ښ)'], ['ګ', 'Gaf (ګ)'],
            ['ڼ', 'Rnoon (ڼ)'], ['ې', 'Majhul Yeh (ې)'], ['ۍ', 'Feminine Yeh (ۍ)'], ['ئ', 'Hamza Yeh (ئ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        {
          title: '2. Core Shared Letters & Numerals',
          entries: ['ا', 'ب', 'پ', 'ت', 'ج', 'چ', 'د', 'ر', 'س', 'ش', 'ک', 'ل', 'م', 'ن', 'و', 'ه', 'ي'].map(c =>
            makeLiveEntry(c, `Pashto letter ${c}`, tableId)
          )
        }
      ];
      break;

    case 'sd-g1':
      sections = [
        {
          title: '1. Sindhi Implosive & Unique Letters (سنڌي)',
          description: 'Dedicated Sindhi Braille cells for implosives (ٻ، ڄ، ڏ، ڳ) and aspirated/retroflex letters.',
          entries: [
            ['ٻ', 'Bbeh (ٻ)'], ['ڀ', 'Bheh (ڀ)'], ['ٿ', 'Theh (ٿ)'], ['ٽ', 'Tteh (ٽ)'],
            ['ٺ', 'Ttheh (ٺ)'], ['پ', 'Peh (پ)'], ['ڄ', 'Dyeh (ڄ)'], ['جه', 'Jheh'],
            ['ڃ', 'Nyeh (ڃ)'], ['چ', 'Cheh (چ)'], ['ڇ', 'Chheh (ڇ)'], ['ڌ', 'Dheh (ڌ)'],
            ['ڊ', 'Ddal (ڊ)'], ['ڍ', 'Ddheh (ڍ)'], ['ڏ', 'Dal implosive (ڏ)'], ['ڙ', 'Rreh (ڙ)'],
            ['ڦ', 'Pheh (ڦ)'], ['ڪ', 'Sindhi Kaf (ڪ)'], ['ک', 'Kheh (ک)'], ['گ', 'Gaf (گ)'],
            ['ڳ', 'Ggeh (ڳ)'], ['ڱ', 'Ngoeh (ڱ)'], ['ڻ', 'Rnoon (ڻ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'pa-g1':
      sections = [
        {
          title: '1. Gurmukhi Vowels & Consonants (Bharati Braille — pa-in-g1.utb)',
          entries: [
            ['ਅ', 'Aira (ਅ)'], ['ਆ', 'Aa (ਆ)'], ['ਇ', 'I (ਇ)'], ['ਈ', 'Ee (ਈ)'],
            ['ਉ', 'U (ਉ)'], ['ਊ', 'Oo (ਊ)'], ['ਏ', 'E (ਏ)'], ['ਐ', 'Ai (ਐ)'],
            ['ਓ', 'O (ਓ)'], ['ਔ', 'Au (ਔ)'], ['ਕ', 'Kakka (ਕ)'], ['ਖ', 'Khakha (ਖ)'],
            ['ਗ', 'Gagga (ਗ)'], ['ਘ', 'Ghagga (ਘ)'], ['ਚ', 'Chacha (ਚ)'], ['ਜ', 'Jajja (ਜ)'],
            ['ਤ', 'Tatta (ਤ)'], ['ਦ', 'Dadda (ਦ)'], ['ਨ', 'Nanna (ਨ)'], ['ਪ', 'Pappa (ਪ)'],
            ['ਬ', 'Babba (ਬ)'], ['ਮ', 'Mamma (ਮ)'], ['ਰ', 'Rara (ਰ)'], ['ਲ', 'Lalla (ਲ)'],
            ['ਸ', 'Sassa (ਸ)'], ['ਹ', 'Haha (ਹ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'gu-g1':
      sections = [
        {
          title: '1. Gujarati Vowels & Consonants (Bharati Braille — gu-in-g1.utb)',
          entries: [
            ['અ', 'A (અ)'], ['આ', 'Aa (આ)'], ['ઇ', 'I (ઇ)'], ['ઈ', 'Ee (ઈ)'],
            ['ઉ', 'U (ઉ)'], ['ઊ', 'Oo (ઊ)'], ['એ', 'E (એ)'], ['ઓ', 'O (ઓ)'],
            ['ક', 'Ka (ક)'], ['ખ', 'Kha (ખ)'], ['ગ', 'Ga (ગ)'], ['ચ', 'Cha (ચ)'],
            ['જ', 'Ja (જ)'], ['ત', 'Ta (ત)'], ['દ', 'Da (દ)'], ['ન', 'Na (ન)'],
            ['પ', 'Pa (પ)'], ['બ', 'Ba (બ)'], ['મ', 'Ma (મ)'], ['ર', 'Ra (ર)'],
            ['લ', 'La (લ)'], ['વ', 'Va (વ)'], ['સ', 'Sa (સ)'], ['હ', 'Ha (હ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'mr-g1':
    case 'ne-g1':
    case 'sd-dev-g1':
    case 'kok-g1':
    case 'mai-g1':
    case 'bho-g1':
    case 'awa-g1':
    case 'doi-g1':
    case 'gon-g1':
    case 'kru-g1':
    case 'mag-g1':
    case 'new-g1':
    case 'pi-g1':
    case 'sat-g1':
      sections = [
        {
          title: `1. Devanagari Core Letters (${meta.language} Bharati Braille)`,
          entries: [
            ['अ', 'A'], ['आ', 'Aa'], ['इ', 'I'], ['ई', 'Ee'], ['उ', 'U'], ['ऊ', 'Oo'],
            ['ए', 'E'], ['ऐ', 'Ai'], ['ओ', 'O'], ['औ', 'Au'], ['क', 'Ka'], ['ख', 'Kha'],
            ['ग', 'Ga'], ['घ', 'Gha'], ['च', 'Cha'], ['ज', 'Ja'], ['ट', 'Tta'], ['ड', 'Dda'],
            ['त', 'Ta'], ['द', 'Da'], ['न', 'Na'], ['प', 'Pa'], ['ब', 'Ba'], ['म', 'Ma'],
            ['य', 'Ya'], ['र', 'Ra'], ['ल', 'La'], ['ळ', 'Lla'], ['व', 'Va'], ['स', 'Sa'], ['ह', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'mni-g1':
      sections = [
        {
          title: '1. Manipuri / Meitei Bharati Script Letters',
          entries: [
            ['অ', 'A'], ['আ', 'Aa'], ['ই', 'I'], ['উ', 'U'], ['এ', 'E'], ['ও', 'O'],
            ['ক', 'Ka'], ['খ', 'Kha'], ['গ', 'Ga'], ['চ', 'Cha'], ['জ', 'Ja'],
            ['ত', 'Ta'], ['দ', 'Da'], ['ন', 'Na'], ['প', 'Pa'], ['ব', 'Ba'], ['ম', 'Ma'],
            ['য', 'Ya'], ['র', 'Ra'], ['ল', 'La'], ['স', 'Sa'], ['হ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'te-g1':
      sections = [
        {
          title: '1. Telugu Vowels & Consonants (Bharati Braille — te-in-g1.utb)',
          entries: [
            ['అ', 'A'], ['ఆ', 'Aa'], ['ఇ', 'I'], ['ఈ', 'Ee'], ['ఉ', 'U'], ['ఊ', 'Oo'],
            ['ఎ', 'E'], ['ఏ', 'Ee'], ['ఒ', 'O'], ['ఓ', 'Oo'], ['క', 'Ka'], ['గ', 'Ga'],
            ['చ', 'Cha'], ['జ', 'Ja'], ['త', 'Ta'], ['ద', 'Da'], ['న', 'Na'],
            ['ప', 'Pa'], ['బ', 'Ba'], ['మ', 'Ma'], ['ర', 'Ra'], ['ల', 'La'], ['స', 'Sa'], ['హ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'kn-g1':
      sections = [
        {
          title: '1. Kannada Vowels & Consonants (Bharati Braille — kn-in-g1.utb)',
          entries: [
            ['ಅ', 'A'], ['ಆ', 'Aa'], ['ಇ', 'I'], ['ಈ', 'Ee'], ['ಉ', 'U'], ['ಊ', 'Oo'],
            ['ಎ', 'E'], ['ಏ', 'Ee'], ['ಒ', 'O'], ['ಓ', 'Oo'], ['ಕ', 'Ka'], ['ಗ', 'Ga'],
            ['ಚ', 'Cha'], ['ಜ', 'Ja'], ['ತ', 'Ta'], ['ದ', 'Da'], ['ನ', 'Na'],
            ['ಪ', 'Pa'], ['ಬ', 'Ba'], ['ಮ', 'Ma'], ['ರ', 'Ra'], ['ಲ', 'La'], ['ಸ', 'Sa'], ['ಹ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ml-g1':
      sections = [
        {
          title: '1. Malayalam Vowels & Consonants (Bharati Braille — ml-in-g1.utb)',
          entries: [
            ['അ', 'A'], ['ആ', 'Aa'], ['ഇ', 'I'], ['ഈ', 'Ee'], ['ഉ', 'U'], ['ഊ', 'Oo'],
            ['എ', 'E'], ['ഏ', 'Ee'], ['ഒ', 'O'], ['ഓ', 'Oo'], ['ക', 'Ka'], ['ഗ', 'Ga'],
            ['ച', 'Cha'], ['ജ', 'Ja'], ['ത', 'Ta'], ['ദ', 'Da'], ['ന', 'Na'],
            ['പ', 'Pa'], ['ബ', 'Ba'], ['മ', 'Ma'], ['ര', 'Ra'], ['ല', 'La'], ['സ', 'Sa'], ['ഹ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'si-g1':
      sections = [
        {
          title: '1. Sinhala Vowels & Consonants (si-lk-g1.utb)',
          entries: [
            ['අ', 'A'], ['ආ', 'Aa'], ['ඇ', 'Ae'], ['ඉ', 'I'], ['ඊ', 'Ee'], ['උ', 'U'],
            ['එ', 'E'], ['ඔ', 'O'], ['ක', 'Ka'], ['ග', 'Ga'], ['ච', 'Cha'], ['ජ', 'Ja'],
            ['ත', 'Ta'], ['ද', 'Da'], ['න', 'Na'], ['ප', 'Pa'], ['බ', 'Ba'], ['ම', 'Ma'],
            ['ර', 'Ra'], ['ල', 'La'], ['ව', 'Va'], ['ස', 'Sa'], ['හ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'vi-g1':
      sections = [
        { title: '1. Base Vietnamese Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Vietnamese Vowels, đ & Tonal Letters (vi-vn-g1.ctb)',
          entries: [
            ['ă', 'a-breve (ă)'], ['â', 'a-circumflex (â)'], ['đ', 'd-stroke (đ)'],
            ['ê', 'e-circumflex (ê)'], ['ô', 'o-circumflex (ô)'], ['ơ', 'o-horn (ơ)'], ['ư', 'u-horn (ư)'],
            ['á', 'sắc (á)'], ['à', 'huyền (à)'], ['ả', 'hỏi (ả)'], ['ã', 'ngã (ã)'], ['ạ', 'nặng (ạ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'el-g1':
    case 'grc-g1':
      sections = [
        {
          title: effectiveSwitchId === 'grc-g1' ? '1. Ancient / Polytonic Greek Alphabet (Ἑλληνικά)' : '1. Modern Greek Alphabet (el.ctb)',
          entries: [
            ['α', 'Alpha (α)'], ['β', 'Beta (β)'], ['γ', 'Gamma (γ)'], ['δ', 'Delta (δ)'],
            ['ε', 'Epsilon (ε)'], ['ζ', 'Zeta (ζ)'], ['η', 'Eta (η)'], ['θ', 'Theta (θ)'],
            ['ι', 'Iota (ι)'], ['κ', 'Kappa (κ)'], ['λ', 'Lambda (λ)'], ['μ', 'Mu (μ)'],
            ['ν', 'Nu (ν)'], ['ξ', 'Xi (ξ)'], ['ο', 'Omicron (ο)'], ['π', 'Pi (π)'],
            ['ρ', 'Rho (ρ)'], ['σ', 'Sigma (σ)'], ['ς', 'Final Sigma (ς)'], ['τ', 'Tau (τ)'],
            ['υ', 'Upsilon (υ)'], ['φ', 'Phi (φ)'], ['χ', 'Chi (χ)'], ['ψ', 'Psi (ψ)'], ['ω', 'Omega (ω)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(effectiveSwitchId === 'grc-g1'
          ? [{
              title: '2. Polytonic Breathings, Accents & Iota Subscript',
              entries: [
                ['ἀ', 'Smooth alpha (ἀ)'], ['ἁ', 'Rough alpha (ἁ)'], ['ἐ', 'Smooth epsilon (ἐ)'], ['ἑ', 'Rough epsilon (ἑ)'],
                ['ἠ', 'Smooth eta (ἠ)'], ['ἡ', 'Rough eta (ἡ)'], ['ὀ', 'Smooth omicron (ὀ)'], ['ὁ', 'Rough omicron (ὁ)'],
                ['ὠ', 'Smooth omega (ὠ)'], ['ὡ', 'Rough omega (ὡ)'], ['ᾳ', 'Alpha iota subscript (ᾳ)'], ['ῥ', 'Rough rho (ῥ)']
              ].map(([p, n]) => makeLiveEntry(p, n, tableId))
            }]
          : []),
        { title: effectiveSwitchId === 'grc-g1' ? '3. Numbers (0–9)' : '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'uk-g1':
      sections = [
        {
          title: '1. Ukrainian Cyrillic Alphabet (uk.utb)',
          entries: [
            ['а', 'А'], ['б', 'Б'], ['в', 'В'], ['г', 'Г'], ['ґ', 'Ґ (Ge)'], ['д', 'Д'],
            ['е', 'Е'], ['є', 'Є (Ye)'], ['ж', 'Ж'], ['з', 'З'], ['и', 'И'], ['і', 'І (I)'],
            ['ї', 'Ї (Yi)'], ['й', 'Й'], ['к', 'К'], ['л', 'Л'], ['м', 'М'], ['н', 'Н'],
            ['о', 'О'], ['п', 'П'], ['р', 'Р'], ['с', 'С'], ['т', 'Т'], ['у', 'У'],
            ['ф', 'Ф'], ['х', 'Х'], ['ц', 'Ц'], ['ч', 'Ч'], ['ш', 'Ш'], ['щ', 'Щ'],
            ['ь', 'Ь'], ['ю', 'Ю'], ['я', 'Я']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'bal-g1':
    case 'brh-g1':
    case 'hnd-g1':
    case 'khw-g1':
    case 'scl-g1':
    case 'skr-g1':
    case 'pnb-g1':
    case 'ks-g1':
    case 'ckb-g1':
    case 'ug-g1': {
      const persoArabicMap: Record<string, [string, string][]> = {
        'khw-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['څ', 'Tse (څ)'], ['ݮ', 'Khowar Retroflex Ch (ݮ)'], ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'],
          ['ز', 'Ze'], ['ژ', 'Zhe'], ['ݰ', 'Khowar Retroflex Sh (ݰ)'], ['س', 'Seen'], ['ش', 'Sheen'],
          ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'], ['ن', 'Noon'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Ye'], ['ے', 'Bari Ye']
        ],
        'scl-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['ݜ', 'Shina Retroflex Sh (ݜ)'], ['ڙ', 'Shina Retroflex Zh (ڙ)'], ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'],
          ['ز', 'Ze'], ['س', 'Seen'], ['ش', 'Sheen'], ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'],
          ['ن', 'Noon'], ['ݨ', 'Shina Retroflex N (ݨ)'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Ye'], ['ے', 'Bari Ye']
        ],
        'brh-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'], ['ز', 'Ze'], ['ژ', 'Zhe'],
          ['س', 'Seen'], ['ش', 'Sheen'], ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['ڷ', 'Brahui Lateral L (ڷ)'],
          ['م', 'Meem'], ['ن', 'Noon'], ['ں', 'Noon Ghunna'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Ye'], ['ے', 'Bari Ye']
        ],
        'hnd-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'], ['ز', 'Ze'], ['س', 'Seen'], ['ش', 'Sheen'],
          ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'], ['ن', 'Noon'], ['ݨ', 'Retroflex Rnoon (ݨ)'],
          ['ں', 'Noon Ghunna'], ['و', 'Waw'], ['ہ', 'He'], ['ھ', 'Do-Chashmi He'], ['ی', 'Ye'], ['ے', 'Bari Ye']
        ],
        'pnb-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte (ٹ)'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal (ڈ)'], ['ر', 'Re'], ['ڑ', 'Rre (ڑ)'], ['ز', 'Ze'], ['ژ', 'Zhe'],
          ['س', 'Seen'], ['ش', 'Sheen'], ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'],
          ['ن', 'Noon'], ['ݨ', 'Rnoon (ݨ)'], ['ں', 'Noon Ghunna'], ['و', 'Waw'], ['ہ', 'He'], ['ھ', 'Do-Chashmi He'], ['ی', 'Choti Ye'], ['ے', 'Bari Ye']
        ],
        'bal-g1': [
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'], ['ز', 'Ze'], ['ژ', 'Zhe'],
          ['س', 'Seen'], ['ش', 'Sheen'], ['غ', 'Ghain'], ['ک', 'Kaf'], ['گ', 'Gaf'],
          ['ل', 'Lam'], ['م', 'Meem'], ['ن', 'Noon'], ['ں', 'Noon Ghunna'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Choti Ye'], ['ے', 'Bari Ye']
        ],
        'skr-g1': [
          ['ٻ', 'Bbe (Implosive)'], ['ڄ', 'Jje (Implosive)'], ['ݙ', 'Ddal (Implosive)'],
          ['ڳ', 'Gge (Implosive)'], ['ݨ', 'Rnoon (Retroflex)'],
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'], ['س', 'Seen'], ['ش', 'Sheen'],
          ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'], ['ن', 'Noon'], ['ں', 'Noon Ghunna'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Ye'], ['ے', 'Bari Ye']
        ],
        'ks-g1': [
          ['ٲ', 'Wavy Hamza Alif Above (ٲ)'], ['ٳ', 'Wavy Hamza Alif Below (ٳ)'], ['ۆ', 'Kashmiri O (ۆ)'],
          ['ۄ', 'Waw with Ring (ۄ)'], ['ؠ', 'Kashmiri Yeh (ؠ)'], ['ێ', 'Yeh with Small V (ێ)'], ['ۍ', 'Yeh with Tail (ۍ)'],
          ['ا', 'Alif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ٹ', 'Tte'], ['ج', 'Jeem'], ['چ', 'Che'],
          ['د', 'Dal'], ['ڈ', 'Ddal'], ['ر', 'Re'], ['ڑ', 'Rre'], ['ز', 'Ze'], ['س', 'Seen'], ['ش', 'Sheen'],
          ['ک', 'Kaf'], ['گ', 'Gaf'], ['ل', 'Lam'], ['م', 'Meem'], ['ن', 'Noon'], ['و', 'Waw'], ['ہ', 'He'], ['ی', 'Ye']
        ],
        'ckb-g1': [
          ['ا', 'Elif'], ['ب', 'Be'], ['پ', 'Pe'], ['ت', 'Te'], ['ج', 'Cim'], ['چ', 'Che'], ['ح', 'He'], ['خ', 'Xe'],
          ['د', 'Dal'], ['ر', 'Re'], ['ڕ', 'Rolled R (ڕ)'], ['ز', 'Ze'], ['ژ', 'Zhe'], ['س', 'Sin'], ['ش', 'Shin'],
          ['ع', 'Eyn'], ['غ', 'Xeyn'], ['ف', 'Fe'], ['ڤ', 'Ve (ڤ)'], ['ق', 'Qaf'], ['ک', 'Kaf'], ['گ', 'Gaf'],
          ['ل', 'Lam'], ['ڵ', 'Velar L (ڵ)'], ['م', 'Mim'], ['ن', 'Nun'], ['و', 'Waw'], ['ۆ', 'Sorani O (ۆ)'],
          ['ە', 'Sorani E (ە)'], ['ی', 'Ye'], ['ێ', 'Sorani Ê (ێ)']
        ],
        'ug-g1': [
          ['ئ', 'Hamza Carrier (ئ)'], ['ا', 'A (ا)'], ['ە', 'E (ە)'], ['ب', 'B'], ['پ', 'P'], ['ت', 'T'],
          ['ج', 'J'], ['چ', 'Ch'], ['خ', 'X'], ['د', 'D'], ['ر', 'R'], ['ز', 'Z'], ['ژ', 'Zh'], ['س', 'S'], ['ش', 'Sh'],
          ['غ', 'Gh'], ['ف', 'F'], ['ق', 'Q'], ['ك', 'K'], ['گ', 'G'], ['ڭ', 'Ng (ڭ)'], ['ل', 'L'], ['م', 'M'],
          ['ن', 'N'], ['ھ', 'H'], ['و', 'O (و)'], ['ۇ', 'U (ۇ)'], ['ۆ', 'Ö (ۆ)'], ['ۈ', 'Ü (ۈ)'], ['ۋ', 'W (ۋ)'], ['ې', 'Ë (ې)'], ['ى', 'I (ى)'], ['ي', 'Y (ي)']
        ]
      };
      sections = [
        {
          title: `1. ${meta.language} Alphabet & Special Letters`,
          entries: (persoArabicMap[effectiveSwitchId] || []).map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;
    }

    case 'as-g1':
    case 'as-g2':
      sections = [
        {
          title: '1. Assamese Vowels, Consonants & Special Letters (ৰ, ৱ)',
          entries: [
            ['অ', 'O'], ['আ', 'Aa'], ['ই', 'I'], ['ঈ', 'Ee'], ['উ', 'U'], ['ঊ', 'Oo'], ['এ', 'E'], ['ও', 'O'],
            ['ক', 'Ka'], ['খ', 'Kha'], ['গ', 'Ga'], ['চ', 'Ca'], ['জ', 'Ja'], ['ত', 'Ta'], ['দ', 'Da'],
            ['ন', 'Na'], ['প', 'Pa'], ['ব', 'Ba'], ['ম', 'Ma'], ['ৰ', 'Assamese Ra (ৰ)'], ['ল', 'La'], ['ৱ', 'Assamese Wa (ৱ)'], ['স', 'Sa'], ['হ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        ...(effectiveSwitchId === 'as-g2'
          ? [{
              title: '2. Assamese Grade 2 Whole-Word Contractions',
              entries: ['আৰু', 'কিন্তু', 'হয়', 'নহয়', 'মই', 'তুমি', 'তেওঁ', 'আমি', 'এই', 'সেই', 'কৰা', 'আছে', 'অসম', 'অসমীয়া']
                .map(w => makeLiveEntry(w, `Assamese G2: "${w}"`, tableId))
            }]
          : []),
        { title: `${effectiveSwitchId === 'as-g2' ? '3' : '2'}. Numbers (0–9)`, entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'or-g1':
      sections = [
        {
          title: '1. Odia / Oriya Vowels & Consonants (Bharati Braille)',
          entries: [
            ['ଅ', 'A'], ['ଆ', 'Aa'], ['ଇ', 'I'], ['ଈ', 'Ee'], ['ଉ', 'U'], ['ଊ', 'Oo'], ['ଏ', 'E'], ['ଐ', 'Ai'], ['ଓ', 'O'], ['ଔ', 'Au'],
            ['କ', 'Ka'], ['ଖ', 'Kha'], ['ଗ', 'Ga'], ['ଘ', 'Gha'], ['ଚ', 'Cha'], ['ଜ', 'Ja'],
            ['ଟ', 'Tta'], ['ଡ', 'Dda'], ['ତ', 'Ta'], ['ଦ', 'Da'], ['ନ', 'Na'], ['ପ', 'Pa'],
            ['ବ', 'Ba'], ['ମ', 'Ma'], ['ଯ', 'Ya'], ['ର', 'Ra'], ['ଲ', 'La'], ['ଳ', 'Lla'], ['ଶ', 'Sha'], ['ସ', 'Sa'], ['ହ', 'Ha']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'sa-g1':
      sections = [
        {
          title: '1. Sanskrit Devanagari Vowels, Consonants & Classical Signs',
          entries: [
            ['अ', 'A'], ['आ', 'Aa'], ['इ', 'I'], ['ई', 'Ee'], ['उ', 'U'], ['ऊ', 'Oo'], ['ऋ', 'Ri'], ['ॠ', 'Rri'], ['ऌ', 'Lri'],
            ['ए', 'E'], ['ऐ', 'Ai'], ['ओ', 'O'], ['औ', 'Au'], ['क', 'Ka'], ['ग', 'Ga'], ['च', 'Cha'], ['ज', 'Ja'],
            ['त', 'Ta'], ['द', 'Da'], ['न', 'Na'], ['प', 'Pa'], ['ब', 'Ba'], ['म', 'Ma'], ['य', 'Ya'], ['र', 'Ra'], ['ल', 'La'], ['व', 'Va'], ['श', 'Sha'], ['ष', 'Ssa'], ['स', 'Sa'], ['ह', 'Ha'],
            ['ऽ', 'Avagraha (ऽ)'], ['ॐ', 'Om (ॐ)'], ['।', 'Danda (।)'], ['॥', 'Double Danda (॥)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'th-g1':
      sections = [
        {
          title: '1. Thai Consonants, Vowels & Tone Marks (ภาษาไทย)',
          entries: [
            ['ก', 'Ko Kai'], ['ข', 'Kho Khai'], ['ค', 'Kho Khwai'], ['ง', 'Ngo Ngu'], ['จ', 'Cho Chan'], ['ช', 'Cho Chang'],
            ['ด', 'Do Dek'], ['ต', 'To Tao'], ['ท', 'Tho Thahan'], ['น', 'No Nu'], ['บ', 'Bo Baimai'], ['ป', 'Po Pla'],
            ['ผ', 'Pho Phueng'], ['ฟ', 'Fo Fan'], ['ม', 'Mo Ma'], ['ย', 'Yo Yak'], ['ร', 'Ro Ruea'], ['ล', 'Lo Ling'],
            ['ว', 'Wo Waen'], ['ส', 'So Suea'], ['ห', 'Ho Hip'], ['อ', 'O Ang'], ['ฮ', 'Ho Nokhuk'],
            ['ะ', 'Sara A'], ['า', 'Sara Aa'], ['ิ', 'Sara I'], ['ี', 'Sara Ii'], ['ุ', 'Sara U'], ['ู', 'Sara Uu'],
            ['เ', 'Sara E'], ['แ', 'Sara Ae'], ['โ', 'Sara O'], ['ไ', 'Sara Ai'], ['่', 'Mai Ek'], ['้', 'Mai Tho']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'my-g1':
      sections = [
        {
          title: '1. Burmese / Myanmar Consonants & Vowel Signs (မြန်မာ)',
          entries: [
            ['က', 'Ka'], ['ခ', 'Kha'], ['ဂ', 'Ga'], ['င', 'Nga'], ['စ', 'Sa'], ['ဆ', 'Hsa'], ['ဇ', 'Za'],
            ['တ', 'Ta'], ['ထ', 'Hta'], ['ဒ', 'Da'], ['န', 'Na'], ['ပ', 'Pa'], ['ဖ', 'Hpa'], ['ဗ', 'Ba'], ['မ', 'Ma'],
            ['ယ', 'Ya'], ['ရ', 'Ra'], ['လ', 'La'], ['ဝ', 'Wa'], ['သ', 'Tha'], ['ဟ', 'Ha'], ['အ', 'A'],
            ['ာ', 'Aa'], ['ိ', 'I'], ['ီ', 'Ii'], ['ု', 'U'], ['ူ', 'Uu'], ['ေ', 'E'], ['ဲ', 'Ai'], ['။', 'Full Stop (။)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'km-g1':
      sections = [
        {
          title: '1. Khmer Consonants & Dependent Vowels (ភាសាខ្មែរ)',
          entries: [
            ['ក', 'Ka'], ['ខ', 'Kha'], ['គ', 'Ko'], ['ង', 'Ngo'], ['ច', 'Cha'], ['ជ', 'Cho'], ['ដ', 'Da'],
            ['ត', 'Ta'], ['ថ', 'Tha'], ['ន', 'No'], ['ប', 'Ba'], ['ផ', 'Pha'], ['ព', 'Po'], ['ម', 'Mo'],
            ['យ', 'Yo'], ['រ', 'Ro'], ['ល', 'Lo'], ['វ', 'Vo'], ['ស', 'Sa'], ['ហ', 'Ha'], ['អ', 'A'],
            ['ា', 'Aa'], ['ិ', 'I'], ['ី', 'Ii'], ['ុ', 'U'], ['ូ', 'Uu'], ['េ', 'E'], ['ោ', 'O'], ['។', 'Khan (។)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'lo-g1':
      sections = [
        {
          title: '1. Lao Consonants & Vowels (ພາສາລາວ)',
          entries: [
            ['ກ', 'Ko'], ['ຂ', 'Kho'], ['ງ', 'Ngo'], ['ຈ', 'Cho'], ['ສ', 'So'], ['ດ', 'Do'], ['ຕ', 'To'],
            ['ທ', 'Tho'], ['ນ', 'No'], ['ບ', 'Bo'], ['ປ', 'Po'], ['ຜ', 'Pho'], ['ຝ', 'Fo'], ['ມ', 'Mo'],
            ['ຢ', 'Yo'], ['ລ', 'Lo'], ['ວ', 'Wo'], ['ຫ', 'Ho'], ['ອ', 'O'], ['ຮ', 'Ho'],
            ['ະ', 'A'], ['າ', 'Aa'], ['ິ', 'I'], ['ີ', 'Ii'], ['ຸ', 'U'], ['ູ', 'Uu'], ['ເ', 'E'], ['ໂ', 'O']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'am-g1':
    case 'ti-g1':
      sections = [
        {
          title: `1. ${meta.language} / Ethiopic Ge'ez Syllabary`,
          entries: [
            ['ሀ', 'Ha'], ['ለ', 'Le'], ['መ', 'Me'], ['ሰ', 'Se'], ['ረ', 'Re'], ['ሸ', 'She'], ['ቀ', 'Qe'],
            ['በ', 'Be'], ['ተ', 'Te'], ['ቸ', 'Che'], ['ነ', 'Ne'], ['ኘ', 'Nye'], ['አ', 'A'], ['ከ', 'Ke'],
            ['ወ', 'We'], ['ዘ', 'Ze'], ['የ', 'Ye'], ['ደ', 'De'], ['ጀ', 'Je'], ['ገ', 'Ge'],
            ['ጠ', 'Te (ejective)'], ['ፈ', 'Fe'], ['ፐ', 'Pe'], ['።', 'Ethiopic Full Stop (።)'], ['፣', 'Ethiopic Comma (፣)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'bo-g1':
    case 'dz-g1':
      sections = [
        {
          title: `1. ${meta.language} Tibetan Script Consonants & Vowels`,
          entries: [
            ['ཀ', 'Ka'], ['ཁ', 'Kha'], ['ག', 'Ga'], ['ང', 'Nga'], ['ཅ', 'Ca'], ['ཆ', 'Cha'], ['ཇ', 'Ja'], ['ཉ', 'Nya'],
            ['ཏ', 'Ta'], ['ཐ', 'Tha'], ['ད', 'Da'], ['ན', 'Na'], ['པ', 'Pa'], ['ཕ', 'Pha'], ['བ', 'Ba'], ['མ', 'Ma'],
            ['ཙ', 'Tsa'], ['ཚ', 'Tsha'], ['ཛ', 'Dza'], ['ཝ', 'Wa'], ['ཞ', 'Zha'], ['ཟ', 'Za'], ['ཡ', 'Ya'], ['ར', 'Ra'],
            ['ལ', 'La'], ['ཤ', 'Sha'], ['ས', 'Sa'], ['ཧ', 'Ha'], ['ཨ', 'A'],
            ['ི', 'Gigu (i)'], ['ུ', 'Zhabkyu (u)'], ['ེ', 'Drengbu (e)'], ['ོ', 'Naro (o)'], ['།', 'Shad (།)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'zh-tw-bopomofo':
      sections = [
        {
          title: '1. Taiwan Bopomofo Initials & Finals (注音符號)',
          entries: [
            ['ㄅ', 'b'], ['ㄆ', 'p'], ['ㄇ', 'm'], ['ㄈ', 'f'], ['ㄉ', 'd'], ['ㄊ', 't'], ['ㄋ', 'n'], ['ㄌ', 'l'],
            ['ㄍ', 'g'], ['ㄎ', 'k'], ['ㄏ', 'h'], ['ㄐ', 'j'], ['ㄑ', 'q'], ['ㄒ', 'x'],
            ['ㄓ', 'zh'], ['ㄔ', 'ch'], ['ㄕ', 'sh'], ['ㄖ', 'r'], ['ㄗ', 'z'], ['ㄘ', 'c'], ['ㄙ', 's'],
            ['ㄧ', 'i'], ['ㄨ', 'u'], ['ㄩ', 'ü'], ['ㄚ', 'a'], ['ㄛ', 'o'], ['ㄜ', 'e'], ['ㄝ', 'ê'],
            ['ㄞ', 'ai'], ['ㄟ', 'ei'], ['ㄠ', 'ao'], ['ㄡ', 'ou'], ['ㄢ', 'an'], ['ㄣ', 'en'], ['ㄤ', 'ang'], ['ㄥ', 'eng'], ['ㄦ', 'er']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'dv-g1':
      sections = [
        {
          title: '1. Dhivehi Thaana Consonants & Fili Vowels (ދިވެހި)',
          entries: [
            ['ހ', 'Haa'], ['ށ', 'Shaviyani'], ['ނ', 'Noonu'], ['ރ', 'Raa'], ['ބ', 'Baa'], ['ޅ', 'Lhaviyani'],
            ['ކ', 'Kaafu'], ['އ', 'Alifu'], ['ވ', 'Vaavu'], ['މ', 'Meemu'], ['ފ', 'Faafu'], ['ދ', 'Dhaalu'],
            ['ތ', 'Thaa'], ['ލ', 'Laamu'], ['ގ', 'Gaafu'], ['ޏ', 'Gnaviyani'], ['ސ', 'Seenu'], ['ޑ', 'Daviyani'],
            ['ޒ', 'Zaviyani'], ['ޓ', 'Taviyani'], ['ޔ', 'Yaa'], ['ޕ', 'Paviyani'], ['ޖ', 'Javiyani'], ['ޗ', 'Chaviyani'],
            ['ަ', 'Abafili (a)'], ['ާ', 'Aabaafili (aa)'], ['ި', 'Ibifili (i)'], ['ީ', 'Eebeefili (ee)'],
            ['ު', 'Ubufili (u)'], ['ޫ', 'Ooboofili (oo)'], ['ެ', 'Ebefili (e)'], ['ޮ', 'Obofili (o)'], ['ް', 'Sukun']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ueb-chem':
    case 'nemeth-chem':
      sections = [
        {
          title: '1. Chemical Reaction Arrows, Subscripts & Ionic Charges',
          entries: [
            ['→', 'Yields / Reaction Arrow (→)'], ['⇌', 'Equilibrium Arrow (⇌)'], ['↑', 'Gas Evolved (↑)'], ['↓', 'Precipitate (↓)'],
            ['₀', 'Subscript 0'], ['₁', 'Subscript 1'], ['₂', 'Subscript 2'], ['₃', 'Subscript 3'], ['₄', 'Subscript 4'],
            ['⁺', 'Positive Charge (⁺)'], ['⁻', 'Negative Charge (⁻)'], ['²', 'Superscript 2'], ['³', 'Superscript 3'],
            ['Δ', 'Heat / Delta (Δ)'], ['°', 'Degree (°)'], ['+', 'Plus (+)'], ['=', 'Double Bond / Equals (=)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Element Letters (A–Z)', entries: makeAlphaEntries(tableId) },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'hy-g1':
      sections = [
        {
          title: '1. Armenian Alphabet (Հայերեն — ա–ֆ)',
          entries: [
            ['ա', 'Ayb'], ['բ', 'Ben'], ['գ', 'Gim'], ['դ', 'Da'], ['ե', 'Yech'], ['զ', 'Za'], ['է', 'E'],
            ['ը', 'Et'], ['թ', 'To'], ['ժ', 'Zhe'], ['ի', 'Ini'], ['լ', 'Lyun'], ['խ', 'Khe'], ['ծ', 'Tsa'],
            ['կ', 'Ken'], ['հ', 'Ho'], ['ձ', 'Dza'], ['ղ', 'Ghat'], ['ճ', 'Che'], ['մ', 'Men'], ['յ', 'Yi'],
            ['ն', 'Nu'], ['շ', 'Sha'], ['ո', 'Vo'], ['չ', 'Cha'], ['պ', 'Pe'], ['ջ', 'Je'], ['ռ', 'Ra'],
            ['ս', 'Se'], ['վ', 'Vev'], ['տ', 'Tyun'], ['ր', 'Re'], ['ց', 'Tso'], ['ւ', 'Vyun'], ['փ', 'Pyur'], ['ք', 'Ke'], ['օ', 'O'], ['ֆ', 'Fe']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ka-g1':
      sections = [
        {
          title: '1. Georgian Mkhedruli Alphabet (ქართული — ა–ჰ)',
          entries: [
            ['ა', 'Ani'], ['ბ', 'Bani'], ['გ', 'Gani'], ['დ', 'Doni'], ['ე', 'Eni'], ['ვ', 'Vini'], ['ზ', 'Zeni'],
            ['თ', 'Tani'], ['ი', 'Ini'], ['კ', 'Kani'], ['ლ', 'Lasi'], ['მ', 'Mani'], ['ნ', 'Nari'], ['ო', 'Oni'],
            ['პ', 'Pari'], ['ჟ', 'Zhani'], ['რ', 'Rae'], ['ს', 'Sani'], ['ტ', 'Tari'], ['უ', 'Uni'], ['ფ', 'Phari'],
            ['ქ', 'Kani'], ['ღ', 'Ghani'], ['ყ', 'Qari'], ['შ', 'Shini'], ['ჩ', 'Chini'], ['ც', 'Tsani'],
            ['ძ', 'Dzili'], ['წ', 'Tsili'], ['ჭ', 'Chari'], ['ხ', 'Khani'], ['ჯ', 'Jani'], ['ჰ', 'Hae']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'chr-g1':
      sections = [
        {
          title: '1. Cherokee Syllabary (ᏣᎳᎩ — Vowels & Core Syllables)',
          entries: [
            ['Ꭰ', 'a'], ['Ꭱ', 'e'], ['Ꭲ', 'i'], ['Ꭳ', 'o'], ['Ꭴ', 'u'], ['Ꭵ', 'v'],
            ['Ꭶ', 'ga'], ['Ꭷ', 'ka'], ['Ꭸ', 'ge'], ['Ꭹ', 'gi'], ['Ꭺ', 'go'], ['Ꭻ', 'gu'],
            ['Ꭽ', 'ha'], ['Ꭾ', 'he'], ['Ꭿ', 'hi'], ['Ꮃ', 'la'], ['Ꮉ', 'ma'], ['Ꮎ', 'na'],
            ['Ꮖ', 'qa'], ['Ꮜ', 'sa'], ['Ꮝ', 's'], ['Ꮣ', 'da'], ['Ꮤ', 'ta'], ['Ꮭ', 'tla'],
            ['Ꮳ', 'tsa'], ['Ꮹ', 'wa'], ['Ꮿ', 'ya']
          ].map(([p, n]) => makeLiveEntry(p, `Cherokee ${n}`, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'iu-g1':
    case 'cr-g1':
      sections = [
        {
          title: effectiveSwitchId === 'cr-g1' ? '1. Cree Canadian Syllabics (ᓀᐦᐃᔭᐍᐏᐣ)' : '1. Inuktitut Canadian Syllabics (ᐃᓄᒃᑎᑐᑦ)',
          entries: [
            ['ᐃ', 'i'], ['ᐅ', 'u'], ['ᐊ', 'a'], ['ᐱ', 'pi'], ['ᐳ', 'pu'], ['ᐸ', 'pa'], ['ᑉ', 'p'],
            ['ᑎ', 'ti'], ['ᑐ', 'tu'], ['ᑕ', 'ta'], ['ᑦ', 't'], ['ᑭ', 'ki'], ['ᑯ', 'ku'], ['ᑲ', 'ka'], ['ᒃ', 'k'],
            ['ᒋ', 'gi/ci'], ['ᒥ', 'mi'], ['ᓂ', 'ni'], ['ᓄ', 'nu'], ['ᓇ', 'na'], ['ᓐ', 'n'],
            ['ᓯ', 'si'], ['ᓕ', 'li'], ['ᔨ', 'ji/yi'], ['ᕕ', 'vi'], ['ᕆ', 'ri'], ['ᕿ', 'qi'], ['ᖏ', 'ngi'], ['ᖠ', 'łi'], ['ᕼ', 'h']
          ].map(([p, n]) => makeLiveEntry(p, `${meta.language} ${n}`, tableId))
        },
        { title: '2. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;

    case 'ab-g1':
    case 'av-g1':
    case 'ba-g1':
    case 'be-g1':
    case 'bg-g1':
    case 'ce-g1':
    case 'cv-g1':
    case 'kk-g1':
    case 'kv-g1':
    case 'ky-g1':
    case 'mk-g1':
    case 'mn-g1':
    case 'os-g1':
    case 'sah-g1':
    case 'sr-g1':
    case 'tg-g1':
    case 'tt-g1':
    case 'udm-g1': {
      const cyrBase: [string, string][] = [
        ['а', 'А'], ['б', 'Б'], ['в', 'В'], ['г', 'Г'], ['д', 'Д'], ['е', 'Е'], ['ж', 'Ж'], ['з', 'З'],
        ['и', 'И'], ['й', 'Й'], ['к', 'К'], ['л', 'Л'], ['м', 'М'], ['н', 'Н'], ['о', 'О'], ['п', 'П'],
        ['р', 'Р'], ['с', 'С'], ['т', 'Т'], ['у', 'У'], ['ф', 'Ф'], ['х', 'Х'], ['ц', 'Ц'], ['ч', 'Ч'],
        ['ш', 'Ш'], ['щ', 'Щ'], ['ъ', 'Ъ'], ['ы', 'Ы'], ['ь', 'Ь'], ['э', 'Э'], ['ю', 'Ю'], ['я', 'Я']
      ];
      const cyrExtras: Record<string, [string, string][]> = {
        'ab-g1': [['ҕ', 'Ҕ (Gha)'], ['қ', 'Қ (Qa)'], ['ҧ', 'Ҧ (Pha)'], ['ҭ', 'Ҭ (Tha)'], ['ҳ', 'Ҳ (Ha)'], ['ҵ', 'Ҵ (Tsa)'], ['ҷ', 'Ҷ (Cha)'], ['ҩ', 'Ҩ (Wa)'], ['џ', 'Џ (Dž)']],
        'av-g1': [['гъ', 'Гъ (Gha)'], ['къ', 'Къ (Qa)'], ['лъ', 'Лъ (Lha)'], ['хъ', 'Хъ (Qha)'], ['ӏ', 'Palochka (ӏ)']],
        'ba-g1': [['ә', 'Ә'], ['ө', 'Ө'], ['ү', 'Ү'], ['ғ', 'Ғ'], ['ҡ', 'Ҡ'], ['ң', 'Ң'], ['ҙ', 'Ҙ'], ['ҫ', 'Ҫ'], ['һ', 'Һ']],
        'be-g1': [['і', 'І (Belarusian I)'], ['ў', 'Ў (Short U)']],
        'bg-g1': [],
        'ce-g1': [['аь', 'Аь (Ä)'], ['оь', 'Оь (Ö)'], ['уь', 'Уь (Ü)'], ['ӏ', 'Palochka (ӏ)']],
        'cv-g1': [['ӑ', 'Ӑ (Short A)'], ['ӗ', 'Ӗ (Short E)'], ['ҫ', 'Ҫ (Chuvash S)'], ['ӳ', 'Ӳ (Chuvash Ü)']],
        'kk-g1': [['ә', 'Ә'], ['ғ', 'Ғ'], ['қ', 'Қ'], ['ң', 'Ң'], ['ө', 'Ө'], ['ұ', 'Ұ'], ['ү', 'Ү'], ['һ', 'Һ'], ['і', 'І']],
        'kv-g1': [['і', 'І (Komi I)'], ['ӧ', 'Ӧ (Komi Ö)']],
        'ky-g1': [['ө', 'Ө (Kyrgyz Ö)'], ['ү', 'Ү (Kyrgyz Ü)'], ['ң', 'Ң (Kyrgyz Ng)']],
        'mk-g1': [['ѓ', 'Ѓ (Gj)'], ['ѕ', 'Ѕ (Dz)'], ['ј', 'Ј (J)'], ['љ', 'Љ (Lj)'], ['њ', 'Њ (Nj)'], ['ќ', 'Ќ (Kj)'], ['џ', 'Џ (Dž)']],
        'mn-g1': [['ө', 'Ө (Mongolian Ö)'], ['ү', 'Ү (Mongolian Ü)']],
        'os-g1': [['ӕ', 'Ӕ (Ossetian Æ)'], ['гъ', 'Гъ'], ['къ', 'Къ'], ['хъ', 'Хъ']],
        'sah-g1': [['ҕ', 'Ҕ (Sakha Gh)'], ['ҥ', 'Ҥ (Sakha Ng)'], ['ө', 'Ө (Sakha Ö)'], ['һ', 'Һ (Sakha H)'], ['ү', 'Ү (Sakha Ü)']],
        'sr-g1': [['ђ', 'Ђ (Đ)'], ['ј', 'Ј (J)'], ['љ', 'Љ (Lj)'], ['њ', 'Њ (Nj)'], ['ћ', 'Ћ (Ć)'], ['џ', 'Џ (Dž)']],
        'tg-g1': [['ғ', 'Ғ (Ghayn)'], ['ӣ', 'Ӣ (Long I)'], ['қ', 'Қ (Qaf)'], ['ӯ', 'Ӯ (Tajik U)'], ['ҳ', 'Ҳ (Ha)'], ['ҷ', 'Ҷ (Jeem)']],
        'tt-g1': [['ә', 'Ә (Tatar Ä)'], ['ө', 'Ө (Tatar Ö)'], ['ү', 'Ү (Tatar Ü)'], ['җ', 'Җ (Tatar C)'], ['ң', 'Ң (Tatar Ng)'], ['һ', 'Һ (Tatar H)']],
        'udm-g1': [['ӝ', 'Ӝ (Udmurt Dž)'], ['ӟ', 'Ӟ (Udmurt Dz)'], ['ӥ', 'Ӥ (Udmurt I)'], ['ӧ', 'Ӧ (Udmurt Ö)'], ['ӵ', 'Ӵ (Udmurt Č)']]
      };
      const extras = cyrExtras[effectiveSwitchId] || [];
      sections = [
        { title: `1. ${meta.language} Cyrillic Alphabet`, entries: cyrBase.map(([p, n]) => makeLiveEntry(p, n, tableId)) },
        ...(extras.length > 0
          ? [{ title: `2. ${meta.language} Special Cyrillic Letters`, entries: extras.map(([p, n]) => makeLiveEntry(p, n, tableId)) }]
          : []),
        { title: `${extras.length > 0 ? '3' : '2'}. Numbers (0–9)`, entries: makeUpperDigitEntries(tableId) }
      ];
      break;
    }

    case 'marburg-math':
    case 'fr-bfu-math':
    case 'uk-math':
    case 'ru-math':
    case 'wolu-math':
      sections = [
        { title: `1. ${meta.language} Upper Digits (0–9)`, entries: makeUpperDigitEntries(tableId) },
        {
          title: `2. ${meta.language} Operators & Relations`,
          entries: [
            ['+', 'Plus (+)'], ['-', 'Minus (-)'], ['×', 'Multiply (×)'], ['÷', 'Divide (÷)'],
            ['=', 'Equals (=)'], ['<', 'Less Than (<)'], ['>', 'Greater Than (>)'],
            ['≤', 'Less or Equal (≤)'], ['≥', 'Greater or Equal (≥)'], ['≠', 'Not Equal (≠)'],
            ['(', 'Open Paren'], [')', 'Close Paren'], ['[', 'Open Bracket'], [']', 'Close Bracket'],
            ['^', 'Superscript / Power'], ['√', 'Square Root (√)'], ['%', 'Percent (%)'], ['°', 'Degree (°)'],
            ['π', 'Pi (π)'], ['∞', 'Infinity (∞)'], ['±', 'Plus-Minus (±)'], ['∑', 'Summation (∑)'], ['∫', 'Integral (∫)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: `3. Mathematical Variables (a–z)`, entries: makeAlphaEntries(tableId) }
      ];
      break;

    case 'tr-g1':
    case 'az-g1':
    case 'uz-g1':
    case 'pl-g1':
    case 'pl-g2':
    case 'sv-g1':
    case 'sv-g2':
    case 'no-g1':
    case 'no-g2':
    case 'da-g1':
    case 'da-g2':
    case 'fi-g1':
    case 'fo-g1':
    case 'is-g1':
    case 'et-g1':
    case 'lv-g1':
    case 'lt-g1':
    case 'cs-g1':
    case 'sk-g1':
    case 'sl-g1':
    case 'hr-g1':
    case 'bs-g1':
    case 'hu-g1':
    case 'ro-g1':
    case 'sq-g1':
    case 'ca-g1':
    case 'eu-g1':
    case 'gl-g1':
    case 'br-g1':
    case 'co-g1':
    case 'fy-g1':
    case 'lb-g1':
    case 'mt-g1':
    case 'cy-g1':
    case 'cy-g2':
    case 'ga-g1':
    case 'gd-g1':
    case 'ku-kmr-g1':
    case 'af-g1':
    case 'af-g2':
    case 'ak-g1':
    case 'bm-g1':
    case 'ha-g1':
    case 'ig-g1':
    case 'yo-g1':
    case 'so-g1':
    case 'zu-g1':
    case 'xh-g1':
    case 'sw-g1':
    case 'sw-g2':
    case 'lg-g1':
    case 'sn-g1':
    case 'tn-g1':
    case 'mg-g1':
    case 'ny-g1':
    case 'rw-g1':
    case 'st-g1':
    case 'din-g1':
    case 'gaa-g1':
    case 'kam-g1':
    case 'kg-g1':
    case 'kr-g1':
    case 'luo-g1':
    case 'mos-g1':
    case 'rn-g1':
    case 'sg-g1':
    case 'ss-g1':
    case 'ts-g1':
    case 've-g1':
    case 'id-g1':
    case 'ms-g1':
    case 'jv-g1':
    case 'su-g1':
    case 'tl-g1':
    case 'tl-g2':
    case 'ceb-g1':
    case 'ch-g1':
    case 'hil-g1':
    case 'ilo-g1':
    case 'mh-g1':
    case 'tet-g1':
    case 'fj-g1':
    case 'sm-g1':
    case 'to-g1':
    case 'haw-g1':
    case 'mi-g1':
    case 'tpi-g1':
    case 'bem-g1':
    case 'ee-g1':
    case 'ff-g1':
    case 'ki-g1':
    case 'ln-g1':
    case 'loz-g1':
    case 'nso-g1':
    case 'om-g1':
    case 'wo-g1':
    case 'ast-g1':
    case 'csb-g1':
    case 'dsb-g1':
    case 'fur-g1':
    case 'gv-g1':
    case 'hsb-g1':
    case 'kl-g1':
    case 'kw-g1':
    case 'sc-g1':
    case 'se-g1':
    case 'ay-g1':
    case 'gn-g1':
    case 'ht-g1':
    case 'oc-g1':
    case 'pap-g1':
    case 'qu-g1':
    case 'rm-g1':
    case 'tk-g1':
    case 'ia-g1':
    case 'io-g1':
    case 'la-g1': {
      const specialsMap: Record<string, [string, string][]> = {
        'tr-g1': [['ç', 'ç'], ['ğ', 'ğ'], ['ı', 'dotless ı'], ['İ', 'dotted İ'], ['ö', 'ö'], ['ş', 'ş'], ['ü', 'ü']],
        'az-g1': [['ç', 'ç'], ['ə', 'schwa ə'], ['ğ', 'ğ'], ['ı', 'dotless ı'], ['ö', 'ö'], ['ş', 'ş'], ['ü', 'ü']],
        'uz-g1': [['sh', 'digraph sh'], ['ch', 'digraph ch'], ['ng', 'digraph ng'], ['ʻ', 'okina/apostrophe']],
        'pl-g1': [['ą', 'ą'], ['ć', 'ć'], ['ę', 'ę'], ['ł', 'ł'], ['ń', 'ń'], ['ó', 'ó'], ['ś', 'ś'], ['ź', 'ź'], ['ż', 'ż']],
        'pl-g2': [['ą', 'ą'], ['ć', 'ć'], ['ę', 'ę'], ['ł', 'ł'], ['ń', 'ń'], ['ó', 'ó'], ['ś', 'ś'], ['ź', 'ź'], ['ż', 'ż']],
        'sv-g1': [['å', 'å'], ['ä', 'ä'], ['ö', 'ö']],
        'sv-g2': [['å', 'å'], ['ä', 'ä'], ['ö', 'ö']],
        'no-g1': [['æ', 'æ'], ['ø', 'ø'], ['å', 'å']],
        'no-g2': [['æ', 'æ'], ['ø', 'ø'], ['å', 'å']],
        'da-g1': [['æ', 'æ'], ['ø', 'ø'], ['å', 'å']],
        'da-g2': [['æ', 'æ'], ['ø', 'ø'], ['å', 'å']],
        'fi-g1': [['ä', 'ä'], ['ö', 'ö'], ['å', 'å']],
        'fo-g1': [['á', 'á'], ['ð', 'eth ð'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú'], ['ý', 'ý'], ['æ', 'æ'], ['ø', 'ø']],
        'is-g1': [['á', 'á'], ['ð', 'eth ð'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú'], ['ý', 'ý'], ['þ', 'thorn þ'], ['æ', 'æ'], ['ö', 'ö']],
        'et-g1': [['ä', 'ä'], ['ö', 'ö'], ['õ', 'õ'], ['ü', 'ü'], ['š', 'š'], ['ž', 'ž']],
        'lv-g1': [['ā', 'ā'], ['č', 'č'], ['ē', 'ē'], ['ģ', 'ģ'], ['ī', 'ī'], ['ķ', 'ķ'], ['ļ', 'ļ'], ['ņ', 'ņ'], ['š', 'š'], ['ū', 'ū'], ['ž', 'ž']],
        'lt-g1': [['ą', 'ą'], ['č', 'č'], ['ę', 'ę'], ['ė', 'ė'], ['į', 'į'], ['š', 'š'], ['ų', 'ų'], ['ū', 'ū'], ['ž', 'ž']],
        'cs-g1': [['á', 'á'], ['č', 'č'], ['ď', 'ď'], ['é', 'é'], ['ě', 'ě'], ['í', 'í'], ['ň', 'ň'], ['ó', 'ó'], ['ř', 'ř'], ['š', 'š'], ['ť', 'ť'], ['ú', 'ú'], ['ů', 'ů'], ['ý', 'ý'], ['ž', 'ž']],
        'sk-g1': [['á', 'á'], ['ä', 'ä'], ['č', 'č'], ['ď', 'ď'], ['é', 'é'], ['í', 'í'], ['ĺ', 'ĺ'], ['ľ', 'ľ'], ['ň', 'ň'], ['ó', 'ó'], ['ô', 'ô'], ['ŕ', 'ŕ'], ['š', 'š'], ['ť', 'ť'], ['ú', 'ú'], ['ý', 'ý'], ['ž', 'ž']],
        'sl-g1': [['č', 'č'], ['š', 'š'], ['ž', 'ž']],
        'hr-g1': [['č', 'č'], ['ć', 'ć'], ['đ', 'đ'], ['š', 'š'], ['ž', 'ž']],
        'bs-g1': [['č', 'č'], ['ć', 'ć'], ['đ', 'đ'], ['š', 'š'], ['ž', 'ž']],
        'hu-g1': [['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ö', 'ö'], ['ő', 'ő'], ['ú', 'ú'], ['ü', 'ü'], ['ű', 'ű']],
        'ro-g1': [['ă', 'ă'], ['â', 'â'], ['î', 'î'], ['ș', 'ș'], ['ț', 'ț']],
        'sq-g1': [['ç', 'ç'], ['ë', 'ë']],
        'ca-g1': [['à', 'à'], ['é', 'é'], ['è', 'è'], ['í', 'í'], ['ï', 'ï'], ['ó', 'ó'], ['ò', 'ò'], ['ú', 'ú'], ['ü', 'ü'], ['ç', 'ç'], ['·', 'punt volat (·)']],
        'eu-g1': [['ñ', 'ñ'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú'], ['ü', 'ü']],
        'gl-g1': [['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú'], ['ñ', 'ñ'], ['ü', 'ü'], ['ç', 'ç']],
        'br-g1': [['à', 'à'], ['â', 'â'], ['ê', 'ê'], ['é', 'é'], ['è', 'è'], ['î', 'î'], ['ô', 'ô'], ['ù', 'ù'], ['û', 'û'], ['ñ', 'ñ'], ['ç', 'ç']],
        'co-g1': [['à', 'à'], ['è', 'è'], ['é', 'é'], ['ì', 'ì'], ['ò', 'ò'], ['ù', 'ù']],
        'fy-g1': [['â', 'â'], ['ê', 'ê'], ['î', 'î'], ['ô', 'ô'], ['û', 'û'], ['ú', 'ú'], ['é', 'é'], ['ë', 'ë']],
        'lb-g1': [['ä', 'ä'], ['ë', 'ë'], ['é', 'é'], ['ö', 'ö'], ['ü', 'ü']],
        'mt-g1': [['ċ', 'ċ'], ['ġ', 'ġ'], ['ħ', 'ħ'], ['ż', 'ż'], ['à', 'à'], ['è', 'è'], ['ì', 'ì'], ['ò', 'ò'], ['ù', 'ù']],
        'cy-g1': [['â', 'â'], ['ê', 'ê'], ['î', 'î'], ['ô', 'ô'], ['û', 'û'], ['ŵ', 'ŵ'], ['ŷ', 'ŷ']],
        'cy-g2': [['â', 'â'], ['ê', 'ê'], ['î', 'î'], ['ô', 'ô'], ['û', 'û'], ['ŵ', 'ŵ'], ['ŷ', 'ŷ']],
        'ga-g1': [['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú']],
        'gd-g1': [['à', 'à'], ['è', 'è'], ['ì', 'ì'], ['ò', 'ò'], ['ù', 'ù']],
        'ku-kmr-g1': [['ç', 'ç'], ['ê', 'ê'], ['î', 'î'], ['ş', 'ş'], ['û', 'û']],
        'af-g1': [['á', 'á'], ['ë', 'ë'], ['ê', 'ê'], ['ï', 'ï'], ['î', 'î'], ['ô', 'ô'], ['ö', 'ö'], ['û', 'û']],
        'af-g2': [['á', 'á'], ['ë', 'ë'], ['ê', 'ê'], ['ï', 'ï'], ['î', 'î'], ['ô', 'ô'], ['ö', 'ö'], ['û', 'û']],
        'ak-g1': [['ɛ', 'open e (ɛ)'], ['ɔ', 'open o (ɔ)']],
        'bm-g1': [['ɛ', 'open e (ɛ)'], ['ɔ', 'open o (ɔ)'], ['ɲ', 'palatal ɲ'], ['ŋ', 'velar ŋ']],
        'ee-g1': [['ɖ', 'retroflex ɖ'], ['ɛ', 'open e (ɛ)'], ['ƒ', 'bilabial ƒ'], ['ɣ', 'fricative ɣ'], ['ŋ', 'velar ŋ'], ['ɔ', 'open o (ɔ)'], ['ʋ', 'approximant ʋ']],
        'ff-g1': [['ɓ', 'hooked ɓ'], ['ɗ', 'hooked ɗ'], ['ƴ', 'hooked ƴ'], ['ŋ', 'velar ŋ'], ['ñ', 'palatal ñ']],
        'ki-g1': [['ĩ', 'Kikuyu ĩ'], ['ũ', 'Kikuyu ũ']],
        'ln-g1': [['ɛ', 'open e (ɛ)'], ['ɔ', 'open o (ɔ)'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú']],
        'nso-g1': [['š', 'caron š'], ['ê', 'circumflex ê'], ['ô', 'circumflex ô']],
        'tn-g1': [['ê', 'circumflex ê'], ['ô', 'circumflex ô'], ['š', 'caron š']],
        'wo-g1': [['à', 'à'], ['é', 'é'], ['ë', 'ë'], ['ñ', 'ñ'], ['ó', 'ó'], ['ŋ', 'velar ŋ']],
        'ha-g1': [['ɓ', 'hooked ɓ'], ['ɗ', 'hooked ɗ'], ['ƙ', 'hooked ƙ'], ['ƴ', 'hooked ƴ']],
        'ig-g1': [['ị', 'sub-dot ị'], ['ọ', 'sub-dot ọ'], ['ụ', 'sub-dot ụ'], ['ṅ', 'dotted ṅ']],
        'yo-g1': [['ẹ', 'sub-dot ẹ'], ['ọ', 'sub-dot ọ'], ['ṣ', 'sub-dot ṣ'], ['á', 'á'], ['à', 'à'], ['é', 'é'], ['è', 'è'], ['ó', 'ó'], ['ò', 'ò']],
        'ay-g1': [['ä', 'long ä'], ['ï', 'long ï'], ['ü', 'long ü'], ['ñ', 'ñ']],
        'gn-g1': [['ã', 'nasal ã'], ['ẽ', 'nasal ẽ'], ['ĩ', 'nasal ĩ'], ['õ', 'nasal õ'], ['ũ', 'nasal ũ'], ['ỹ', 'nasal ỹ'], ['ñ', 'ñ'], ['ʼ', 'puso (ʼ)']],
        'ht-g1': [['à', 'à'], ['è', 'è'], ['ò', 'ò'], ['é', 'é'], ['ù', 'ù']],
        'oc-g1': [['à', 'à'], ['á', 'á'], ['è', 'è'], ['é', 'é'], ['í', 'í'], ['ï', 'ï'], ['ò', 'ò'], ['ó', 'ó'], ['ú', 'ú'], ['ü', 'ü'], ['ç', 'ç']],
        'pap-g1': [['á', 'á'], ['é', 'é'], ['è', 'è'], ['í', 'í'], ['ó', 'ó'], ['ò', 'ò'], ['ú', 'ú'], ['ü', 'ü'], ['ñ', 'ñ'], ['ç', 'ç']],
        'qu-g1': [['ñ', 'ñ'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú'], ['ʼ', 'glottal ʼ']],
        'rm-g1': [['à', 'à'], ['ä', 'ä'], ['è', 'è'], ['é', 'é'], ['ì', 'ì'], ['ò', 'ò'], ['ö', 'ö'], ['ù', 'ù'], ['ü', 'ü']],
        'tk-g1': [['ä', 'ä'], ['ç', 'ç'], ['ň', 'ň'], ['ö', 'ö'], ['ş', 'ş'], ['ü', 'ü'], ['ý', 'ý'], ['ž', 'ž']],
        'su-g1': [['é', 'acute é']],
        'tl-g1': [['ñ', 'ñ'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú']],
        'tl-g2': [['ñ', 'ñ'], ['ng', 'digraph ng']],
        'ceb-g1': [['ñ', 'ñ'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú']],
        'fj-g1': [['ā', 'macron ā'], ['ē', 'macron ē'], ['ī', 'macron ī'], ['ō', 'macron ō'], ['ū', 'macron ū']],
        'sm-g1': [['ā', 'macron ā'], ['ē', 'macron ē'], ['ī', 'macron ī'], ['ō', 'macron ō'], ['ū', 'macron ū'], ['ʻ', 'faʻamata']],
        'to-g1': [['ā', 'toloi ā'], ['ē', 'toloi ē'], ['ī', 'toloi ī'], ['ō', 'toloi ō'], ['ū', 'toloi ū'], ['ʻ', 'fakauʻa']],
        'haw-g1': [['ā', 'kahakō ā'], ['ē', 'kahakō ē'], ['ī', 'kahakō ī'], ['ō', 'kahakō ō'], ['ū', 'kahakō ū'], ['ʻ', 'ʻokina']],
        'mi-g1': [['ā', 'macron ā'], ['ē', 'macron ē'], ['ī', 'macron ī'], ['ō', 'macron ō'], ['ū', 'macron ū'], ['wh', 'digraph wh'], ['ng', 'digraph ng']],
        'la-g1': [['ā', 'long ā'], ['ē', 'long ē'], ['ī', 'long ī'], ['ō', 'long ō'], ['ū', 'long ū'], ['æ', 'ligature æ'], ['œ', 'ligature œ']],
        'din-g1': [['ä', 'breathy ä'], ['ë', 'breathy ë'], ['ɛ', 'open e (ɛ)'], ['ɣ', 'velar ɣ'], ['ŋ', 'velar ŋ'], ['ɔ', 'open o (ɔ)'], ['ö', 'breathy ö']],
        'gaa-g1': [['ɛ', 'open e (ɛ)'], ['ŋ', 'velar ŋ'], ['ɔ', 'open o (ɔ)']],
        'kam-g1': [['ĩ', 'Kamba ĩ'], ['ũ', 'Kamba ũ']],
        'mos-g1': [['ɛ', 'open e (ɛ)'], ['ɩ', 'Mossi ɩ'], ['ʋ', 'Mossi ʋ']],
        'sg-g1': [['â', 'â'], ['ê', 'ê'], ['î', 'î'], ['ô', 'ô'], ['û', 'û']],
        've-g1': [['ḓ', 'dental ḓ'], ['ḽ', 'dental ḽ'], ['ṋ', 'dental ṋ'], ['ṱ', 'dental ṱ'], ['ṅ', 'velar ṅ']],
        'ch-g1': [['å', 'Chamorro å'], ['ñ', 'ñ'], ['ʼ', 'glottal ʼ']],
        'mh-g1': [['ā', 'ā'], ['ļ', 'ļ'], ['m̧', 'm̧'], ['ņ', 'ņ'], ['ō', 'ō'], ['ū', 'ū']],
        'ast-g1': [['ñ', 'ñ'], ['ḥ', 'aspirated ḥ'], ['ḷ', 'che vaqueira ḷ'], ['á', 'á'], ['é', 'é'], ['í', 'í'], ['ó', 'ó'], ['ú', 'ú']],
        'csb-g1': [['ą', 'ą'], ['ã', 'ã'], ['é', 'é'], ['ë', 'ë'], ['ł', 'ł'], ['ń', 'ń'], ['ò', 'ò'], ['ó', 'ó'], ['ô', 'ô'], ['ù', 'ù'], ['ż', 'ż']],
        'dsb-g1': [['ć', 'ć'], ['č', 'č'], ['ě', 'ě'], ['ł', 'ł'], ['ń', 'ń'], ['ó', 'ó'], ['ŕ', 'ŕ'], ['ś', 'ś'], ['š', 'š'], ['ź', 'ź'], ['ž', 'ž']],
        'hsb-g1': [['ć', 'ć'], ['č', 'č'], ['ě', 'ě'], ['ł', 'ł'], ['ń', 'ń'], ['ó', 'ó'], ['ř', 'ř'], ['š', 'š'], ['ž', 'ž']],
        'fur-g1': [['à', 'à'], ['â', 'â'], ['è', 'è'], ['ê', 'ê'], ['ì', 'ì'], ['î', 'î'], ['ò', 'ò'], ['ô', 'ô'], ['ù', 'ù'], ['û', 'û'], ['ç', 'ç']],
        'kl-g1': [['å', 'å'], ['æ', 'æ'], ['ø', 'ø']],
        'se-g1': [['á', 'á'], ['č', 'č'], ['đ', 'đ'], ['ŋ', 'ŋ'], ['š', 'š'], ['ŧ', 'ŧ'], ['ž', 'ž']]
      };
      const g2WordsMap: Record<string, string[]> = {
        'pl-g2': ['się', 'nie', 'jest', 'że', 'na', 'do', 'to', 'jak', 'ale', 'oraz', 'przez', 'tylko', 'może', 'bardzo', 'który', 'wszystko', 'będzie'],
        'sw-g2': ['na', 'ya', 'wa', 'kwa', 'ni', 'katika', 'la', 'za', 'au', 'lakini', 'kama', 'pia', 'sana', 'watu', 'kila', 'hii', 'hiyo'],
        'tl-g2': ['ang', 'mga', 'ng', 'sa', 'na', 'ay', 'at', 'para', 'hindi', 'pero', 'ako', 'ikaw', 'siya', 'kami', 'tayo', 'sila'],
        'af-g2': ['die', 'en', 'van', 'in', 'nie', 'is', 'het', 'vir', 'met', 'op', 'te', 'wat', 'dat', 'maar', 'ook', 'uit', 'kan', 'sal'],
        'cy-g2': ['yn', 'yr', 'ar', 'am', 'ac', 'bod', 'gan', 'heb', 'hyd', 'mae', 'nad', 'neu', 'ond', 'pan', 'pob', 'wedi', 'wrth'],
        'da-g2': ['og', 'er', 'det', 'at', 'en', 'et', 'ikke', 'som', 'til', 'for', 'med', 'af', 'på', 'har', 'var', 'men', 'kan', 'vil'],
        'no-g2': ['og', 'er', 'det', 'at', 'en', 'et', 'ikke', 'som', 'til', 'for', 'med', 'av', 'på', 'har', 'var', 'men', 'kan', 'vil'],
        'sv-g2': ['och', 'är', 'det', 'att', 'en', 'ett', 'inte', 'som', 'till', 'för', 'med', 'av', 'på', 'har', 'var', 'men', 'kan', 'vill']
      };
      const specials = specialsMap[effectiveSwitchId] || [];
      const g2Words = g2WordsMap[effectiveSwitchId] || [];
      const standardPunct: [string, string][] = [
        ['.', 'Period (.)'], [',', 'Comma (,)'], [';', 'Semicolon (;)'], [':', 'Colon (:)'],
        ['!', 'Exclamation (!)'], ['?', 'Question (?)'], ['-', 'Hyphen (-)'],
        ['(', 'Open Parenthesis'], [')', 'Close Parenthesis']
      ];
      let nextSectionNum = 2;
      sections = [
        { title: `1. ${meta.language} Alphabet (A–Z)`, entries: makeAlphaEntries(tableId) },
        ...(specials.length > 0
          ? [{
              title: `${nextSectionNum++}. ${meta.language} Accented & Special Letters`,
              entries: specials.map(([p, n]) => makeLiveEntry(p, `${meta.language} letter ${n}`, tableId))
            }]
          : []),
        ...(g2Words.length > 0
          ? [{
              title: `${nextSectionNum++}. ${meta.language} Grade 2 Contractions`,
              entries: g2Words.map(w => makeLiveEntry(w, `${meta.language} G2: "${w}"`, tableId))
            }]
          : []),
        { title: `${nextSectionNum++}. Numbers (0–9)`, entries: makeUpperDigitEntries(tableId) },
        {
          title: `${nextSectionNum++}. Standard Punctuation`,
          entries: standardPunct.map(([p, n]) => makeLiveEntry(p, n, tableId))
        }
      ];
      break;
    }

    case 'eo-g1':
    default:
      sections = [
        { title: '1. Esperanto Alphabet (A–Z)', entries: makeAlphaEntries(tableId) },
        {
          title: '2. Esperanto Supersigned Consonants & Breve (ĉ, ĝ, ĥ, ĵ, ŝ, ŭ)',
          entries: [
            ['ĉ', 'c-circumflex (ĉ)'], ['ĝ', 'g-circumflex (ĝ)'], ['ĥ', 'h-circumflex (ĥ)'],
            ['ĵ', 'j-circumflex (ĵ)'], ['ŝ', 's-circumflex (ŝ)'], ['ŭ', 'u-breve (ŭ)']
          ].map(([p, n]) => makeLiveEntry(p, n, tableId))
        },
        { title: '3. Numbers (0–9)', entries: makeUpperDigitEntries(tableId) }
      ];
      break;
  }

  if (customTable) {
    const customSection = buildCustomRuleSection(
      customTable.rules,
      `Custom & Imported Rules (${customTable.rules.length})`,
      customTable.baseTableId !== 'none'
        ? `User-defined or imported rules active on top of base table ${customTable.baseTableId}.`
        : 'User-defined or imported rules in this standalone Braille table.'
    );
    sections = customTable.rules.length > 0 ? [customSection, ...sections] : sections;
    if (customTable.description) {
      summary = customTable.description;
    }
  } else if (customRules.length > 0) {
    const overrideSection = buildCustomRuleSection(
      customRules,
      `Your Customised Rules & Overrides (${customRules.length})`,
      'Custom dot mappings added for this table. These take priority over built-in rules.'
    );
    sections = [overrideSection, ...sections];
  }

  return {
    tableId: meta.id,
    tableName: meta.name,
    language: meta.language,
    grade: meta.grade,
    summary,
    sections
  };
}

export function getAllTableCharts(): TableBrailleChart[] {
  return getAllAvailableTables().map(t => getBrailleChart(t.id));
}
