/**
 * SBraille Core - Standard Braille Dot Mask & ASCII/Unicode Conversions
 * Compliant with North American Braille ASCII (ASCII 32..95) & ISO/IEC 10646 (U+2800 - U+28FF)
 */

// Bitmask constants for 8-dot Braille cells:
// Dot 1: 0x01, Dot 2: 0x02, Dot 3: 0x04, Dot 4: 0x08
// Dot 5: 0x10, Dot 6: 0x20, Dot 7: 0x40, Dot 8: 0x80

export const DOT_VALUES: Record<number, number> = {
  1: 0x01,
  2: 0x02,
  3: 0x04,
  4: 0x08,
  5: 0x10,
  6: 0x20,
  7: 0x40,
  8: 0x80,
};

// Exact 64-character 1-to-1 North American Braille ASCII mapping table (0x00 .. 0x3F):
const ASCII_BRAILLE_MAP: Record<string, { mask: number; desc: string }> = {
  ' ': { mask: 0x00, desc: 'Space, blank cell' },
  '!': { mask: 0x2E, desc: 'Dots 2, 3, 4, 6 (the)' },
  '"': { mask: 0x10, desc: 'Dot 5 (contraction prefix)' },
  '#': { mask: 0x3C, desc: 'Dots 3, 4, 5, 6 (number sign)' },
  '$': { mask: 0x2B, desc: 'Dots 1, 2, 4, 6 (ed)' },
  '%': { mask: 0x29, desc: 'Dots 1, 4, 6 (sh)' },
  '&': { mask: 0x2F, desc: 'Dots 1, 2, 3, 4, 6 (and)' },
  '\'': { mask: 0x04, desc: 'Dot 3 (apostrophe)' },
  '(': { mask: 0x37, desc: 'Dots 1, 2, 3, 5, 6 (of)' },
  ')': { mask: 0x3E, desc: 'Dots 2, 3, 4, 5, 6 (with)' },
  '*': { mask: 0x21, desc: 'Dots 1, 6 (ch)' },
  '+': { mask: 0x2C, desc: 'Dots 3, 4, 6 (ing)' },
  ',': { mask: 0x20, desc: 'Dot 6 (capital indicator)' },
  '-': { mask: 0x24, desc: 'Dots 3, 6 (hyphen)' },
  '.': { mask: 0x28, desc: 'Dots 4, 6 (italic / decimal)' },
  '/': { mask: 0x0C, desc: 'Dots 3, 4 (st / slash)' },
  '0': { mask: 0x34, desc: 'Dots 3, 5, 6 (lower j / close quote)' },
  '1': { mask: 0x02, desc: 'Dot 2 (comma / lower a)' },
  '2': { mask: 0x06, desc: 'Dots 2, 3 (semicolon / lower b)' },
  '3': { mask: 0x12, desc: 'Dots 2, 5 (colon / lower c)' },
  '4': { mask: 0x32, desc: 'Dots 2, 5, 6 (period / lower d)' },
  '5': { mask: 0x22, desc: 'Dots 2, 6 (question / en)' },
  '6': { mask: 0x16, desc: 'Dots 2, 3, 5 (exclamation / lower f)' },
  '7': { mask: 0x36, desc: 'Dots 2, 3, 5, 6 (parentheses / lower g)' },
  '8': { mask: 0x26, desc: 'Dots 2, 3, 6 (question / open quote)' },
  '9': { mask: 0x14, desc: 'Dots 3, 5 (in / lower i)' },
  ':': { mask: 0x31, desc: 'Dots 1, 5, 6 (wh)' },
  ';': { mask: 0x30, desc: 'Dots 5, 6 (grade 1 / letter sign)' },
  '<': { mask: 0x23, desc: 'Dots 1, 2, 6 (gh)' },
  '=': { mask: 0x3F, desc: 'Dots 1, 2, 3, 4, 5, 6 (full cell / for)' },
  '>': { mask: 0x1C, desc: 'Dots 3, 4, 5 (ar)' },
  '?': { mask: 0x39, desc: 'Dots 1, 4, 5, 6 (th)' },
  '@': { mask: 0x08, desc: 'Dot 4 (accent / currency prefix)' },
  'A': { mask: 0x01, desc: 'Dot 1, Letter A (or 1)' },
  'B': { mask: 0x03, desc: 'Dots 1, 2, Letter B (or 2)' },
  'C': { mask: 0x09, desc: 'Dots 1, 4, Letter C (or 3)' },
  'D': { mask: 0x19, desc: 'Dots 1, 4, 5, Letter D (or 4)' },
  'E': { mask: 0x11, desc: 'Dots 1, 5, Letter E (or 5)' },
  'F': { mask: 0x0B, desc: 'Dots 1, 2, 4, Letter F (or 6)' },
  'G': { mask: 0x1B, desc: 'Dots 1, 2, 4, 5, Letter G (or 7)' },
  'H': { mask: 0x13, desc: 'Dots 1, 2, 5, Letter H (or 8)' },
  'I': { mask: 0x0A, desc: 'Dots 2, 4, Letter I (or 9)' },
  'J': { mask: 0x1A, desc: 'Dots 2, 4, 5, Letter J (or 0)' },
  'K': { mask: 0x05, desc: 'Dots 1, 3, Letter K' },
  'L': { mask: 0x07, desc: 'Dots 1, 2, 3, Letter L' },
  'M': { mask: 0x0D, desc: 'Dots 1, 3, 4, Letter M' },
  'N': { mask: 0x1D, desc: 'Dots 1, 3, 4, 5, Letter N' },
  'O': { mask: 0x15, desc: 'Dots 1, 3, 5, Letter O' },
  'P': { mask: 0x0F, desc: 'Dots 1, 2, 3, 4, Letter P' },
  'Q': { mask: 0x1F, desc: 'Dots 1, 2, 3, 4, 5, Letter Q' },
  'R': { mask: 0x17, desc: 'Dots 1, 2, 3, 5, Letter R' },
  'S': { mask: 0x0E, desc: 'Dots 2, 3, 4, Letter S' },
  'T': { mask: 0x1E, desc: 'Dots 2, 3, 4, 5, Letter T' },
  'U': { mask: 0x25, desc: 'Dots 1, 3, 6, Letter U' },
  'V': { mask: 0x27, desc: 'Dots 1, 2, 3, 6, Letter V' },
  'W': { mask: 0x3A, desc: 'Dots 2, 4, 5, 6, Letter W' },
  'X': { mask: 0x2D, desc: 'Dots 1, 3, 4, 6, Letter X' },
  'Y': { mask: 0x3D, desc: 'Dots 1, 3, 4, 5, 6, Letter Y' },
  'Z': { mask: 0x35, desc: 'Dots 1, 3, 5, 6, Letter Z' },
  '[': { mask: 0x2A, desc: 'Dots 2, 4, 6 (ow)' },
  '\\': { mask: 0x33, desc: 'Dots 1, 2, 5, 6 (ou)' },
  ']': { mask: 0x3B, desc: 'Dots 1, 2, 4, 5, 6 (er)' },
  '^': { mask: 0x18, desc: 'Dots 4, 5 (contraction prefix)' },
  '_': { mask: 0x38, desc: 'Dots 4, 5, 6 (prefix indicator)' },
};

// Build reverse lookup caches (all 64 masks 0x00..0x3F mapped 1-to-1)
const MASK_TO_ASCII: string[] = new Array(64).fill(' ');
const MASK_TO_DESC: string[] = new Array(64).fill('');

Object.entries(ASCII_BRAILLE_MAP).forEach(([char, { mask, desc }]) => {
  MASK_TO_ASCII[mask] = char;
  MASK_TO_DESC[mask] = desc;
});

// Normalize mobile smart quotes, curly apostrophes, dashes, and lowercase ASCII 96..126 equivalents
const ASCII_ALIAS_MAP: Record<string, string> = {
  '`': '@',   // Dot 4
  '{': '[',   // Dots 2,4,6
  '|': '\\',  // Dots 1,2,5,6
  '}': ']',   // Dots 1,2,4,5,6
  '~': '^',   // Dots 4,5
  '\u201C': '"', // Left double smart quote -> Dot 5
  '\u201D': '"', // Right double smart quote -> Dot 5
  '\u201E': '"', // Double low-9 quote -> Dot 5
  '\u201F': '"', // Double high-reversed-9 quote -> Dot 5
  '\u2033': '"', // Double prime -> Dot 5
  '\u2018': '\'', // Left single smart quote -> Dot 3
  '\u2019': '\'', // Right single smart quote -> Dot 3
  '\u201A': '\'', // Single low-9 quote -> Dot 3
  '\u201B': '\'', // Single high-reversed-9 quote -> Dot 3
  '\u2032': '\'', // Prime -> Dot 3
  '\u2013': '-',  // En dash -> Dots 3,6
  '\u2014': '-',  // Em dash -> Dots 3,6
  '\u2212': '-',  // Minus sign -> Dots 3,6
  '\u2010': '-',  // Unicode hyphen -> Dots 3,6
  '\u2011': '-',  // Non-breaking hyphen -> Dots 3,6
  '\u00A0': ' ',  // Non-breaking space -> Space
};

export interface BrailleCellCatalogItem {
  mask: number;
  ascii: string;
  unicode: string;
  dots: number[];
  dotsLabel: string;
  desc: string;
}

export const ALL_64_BRAILLE_CELLS: BrailleCellCatalogItem[] = Array.from({ length: 64 }, (_, mask) => {
  const dots: number[] = [];
  if (mask & 0x01) dots.push(1);
  if (mask & 0x02) dots.push(2);
  if (mask & 0x04) dots.push(3);
  if (mask & 0x08) dots.push(4);
  if (mask & 0x10) dots.push(5);
  if (mask & 0x20) dots.push(6);
  return {
    mask,
    ascii: MASK_TO_ASCII[mask] || ' ',
    unicode: String.fromCharCode(0x2800 + mask),
    dots,
    dotsLabel: dots.length > 0 ? dots.join('-') : 'Blank',
    desc: MASK_TO_DESC[mask] || 'Blank cell',
  };
});

export function normalizeInputCharToBrailleAscii(char: string): string {
  if (!char) return ' ';
  if (ASCII_ALIAS_MAP[char] !== undefined) {
    return ASCII_ALIAS_MAP[char];
  }
  const upper = char.toUpperCase();
  if (ASCII_BRAILLE_MAP[upper] !== undefined) {
    return upper;
  }
  return char;
}

export function isUnicodeBrailleChar(char: string): boolean {
  if (!char) return false;
  const code = char.charCodeAt(0);
  return code >= 0x2800 && code <= 0x28FF;
}

export function asciiCharToMask(char: string): number {
  if (!char) return 0;
  const code = char.charCodeAt(0);
  if (code >= 0x2800 && code <= 0x28FF) {
    return code - 0x2800;
  }
  const normalized = normalizeInputCharToBrailleAscii(char);
  if (ASCII_BRAILLE_MAP[normalized]) {
    return ASCII_BRAILLE_MAP[normalized].mask;
  }
  return 0;
}

export function maskToAsciiChar(mask: number): string {
  const m = mask & 0x3F;
  return MASK_TO_ASCII[m] || ' ';
}

export function maskToUnicodeChar(mask: number): string {
  const m = mask & 0xFF;
  return String.fromCharCode(0x2800 + m);
}

export function unicodeCharToMask(char: string): number {
  if (!char) return 0;
  const code = char.charCodeAt(0);
  if (code >= 0x2800 && code <= 0x28FF) {
    return code - 0x2800;
  }
  return 0;
}

export function maskToDotList(mask: number): number[] {
  const dots: number[] = [];
  if (mask & 0x01) dots.push(1);
  if (mask & 0x02) dots.push(2);
  if (mask & 0x04) dots.push(3);
  if (mask & 0x08) dots.push(4);
  if (mask & 0x10) dots.push(5);
  if (mask & 0x20) dots.push(6);
  if (mask & 0x40) dots.push(7);
  if (mask & 0x80) dots.push(8);
  return dots;
}

export function dotListToMask(dots: number[]): number {
  let mask = 0;
  dots.forEach(d => {
    if (DOT_VALUES[d]) mask |= DOT_VALUES[d];
  });
  return mask;
}

/**
 * Converts ASCII Braille (e.g. from a .BRF file) to Unicode Braille (⠁⠃⠉) for display.
 * Uses Braille Pattern Blank (⠀) for space cells.
 */
export function asciiToUnicode(asciiText: string): string {
  let result = '';
  for (let i = 0; i < asciiText.length; i++) {
    const ch = asciiText[i];
    const code = ch.charCodeAt(0);
    if (ch === '\n' || ch === '\r' || ch === '\x0C') {
      result += ch;
    } else if (code >= 0x2800 && code <= 0x28FF) {
      result += ch;
    } else {
      const mask = asciiCharToMask(ch);
      result += maskToUnicodeChar(mask);
    }
  }
  return result;
}

/**
 * Editable Unicode Braille converter for <textarea> on Android TalkBack & Touch Keyboards:
 * Keeps standard ASCII space (' ') as ' ' instead of replacing it with U+2800 (⠀)
 * so Gboard, Samsung Keyboard, and TalkBack Braille Keyboard never delete Dot 5 (") or Dots 1-4-6 (%) after Space.
 */
export function asciiToUnicodeEditable(inputText: string): string {
  let result = '';
  for (let i = 0; i < inputText.length; i++) {
    const ch = inputText[i];
    const code = ch.charCodeAt(0);
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\x0C' || ch === '\t') {
      result += ch === '\t' ? '  ' : ch;
    } else if (code === 0x2800 || ch === '\u00A0') {
      result += ' ';
    } else if (code >= 0x2801 && code <= 0x28FF) {
      result += ch;
    } else {
      const normalized = normalizeInputCharToBrailleAscii(ch);
      if (ASCII_BRAILLE_MAP[normalized]) {
        result += maskToUnicodeChar(ASCII_BRAILLE_MAP[normalized].mask);
      } else {
        result += ch;
      }
    }
  }
  return result;
}

/**
 * Converts mixed Unicode Braille (⠁⠃⠉) + ASCII input to canonical ASCII Braille (.BRF format).
 * Handles all 64 6-dot cells, ASCII 96..126 equivalents (`{|}~a-z), mobile smart quotes, and U+2800 space.
 */
export function unicodeToAscii(inputText: string): string {
  let result = '';
  for (let i = 0; i < inputText.length; i++) {
    const ch = inputText[i];
    const code = ch.charCodeAt(0);
    if (ch === '\n' || ch === '\r' || ch === '\x0C') {
      result += ch;
    } else if (code >= 0x2800 && code <= 0x28FF) {
      const mask = code - 0x2800;
      result += maskToAsciiChar(mask);
    } else if (ch === '\t') {
      result += '  ';
    } else {
      const normalized = normalizeInputCharToBrailleAscii(ch);
      if (ASCII_BRAILLE_MAP[normalized] !== undefined) {
        // Keep exact ASCII character if it's already in 32..95 (preserve lowercase a-z or uppercase cleanly)
        if (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 95) {
          result += ch;
        } else {
          result += normalized;
        }
      } else {
        result += ' ';
      }
    }
  }
  return result;
}

/**
 * Formats detailed TalkBack announcement for a single Braille cell
 */
export function describeCell(charOrMask: string | number): string {
  let mask: number;
  if (typeof charOrMask === 'number') {
    mask = charOrMask & 0xFF;
  } else if (!charOrMask) {
    return 'Blank cell, space';
  } else if (charOrMask.charCodeAt(0) >= 0x2800 && charOrMask.charCodeAt(0) <= 0x28FF) {
    mask = unicodeCharToMask(charOrMask);
  } else {
    mask = asciiCharToMask(charOrMask);
  }

  const dots = maskToDotList(mask);
  const ascii = maskToAsciiChar(mask & 0x3F);
  const desc = MASK_TO_DESC[mask & 0x3F] || '';

  if (dots.length === 0) {
    return 'Blank cell, space';
  }

  const dotsSpoken = dots.join(', ');
  return `Dots ${dotsSpoken}. Symbol: ${ascii}. ${desc}`;
}
