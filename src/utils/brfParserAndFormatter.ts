/**
 * SBraille - BRF (Braille Ready Format) Parser & Page Layout Formatting Engine
 * Generates formatted (with form feeds, headers, footers, margins) and unformatted .brf files.
 */

import { FormattedBook, FormattedPage, PageLayoutSettings, PagePreset, ParagraphIndentStyle } from '../types/braille';
import { asciiToUnicode, unicodeToAscii } from './brailleCore';
import { DEFAULT_BRAILLE_DISPLAY_CONFIG } from './brailleDisplayCatalog';
import { DEFAULT_EMBOSSER_CONFIG } from './embosserEngine';

export const PAGE_PRESETS: Record<
  PagePreset,
  {
    name: string;
    lines: number;
    chars: number;
    leftMargin: number;
    topMargin?: number;
    pageNumberLocation?: PageLayoutSettings['pageNumber']['location'];
    description: string;
  }
> = {
  '11.5x12': {
    name: 'Embosser Sheet (11.5" × 12") — Default',
    lines: 28,
    chars: 34,
    leftMargin: 6,
    topMargin: 0,
    pageNumberLocation: 'top-right',
    description: '27 content lines + 1 top header/page# line = 28 total (28 content if header & page# off). 34 content cells + 6-cell left margin outside (40 embossed cols).'
  },
  '11.5x11': {
    name: 'US Continuous FanFold (11.5" × 11")',
    lines: 27,
    chars: 42,
    leftMargin: 0,
    topMargin: 0,
    description: 'Duxbury DBT standard for tractor-feed continuous paper (Index FanFold-D V5 & Braillo).'
  },
  '11x11.5': {
    name: 'Standard US Braille Paper (11" × 11.5")',
    lines: 25,
    chars: 40,
    leftMargin: 0,
    topMargin: 0,
    description: 'Duxbury DBT / BANA standard for braille books & textbooks (add binding margin outside 40 cells if punched).'
  },
  '11x8.5': {
    name: 'Compact / Landscape (11" × 8.5")',
    lines: 20,
    chars: 40,
    leftMargin: 0,
    topMargin: 0,
    description: 'Wide short format for personal notes and compact tractor sheets.'
  },
  '12x11.5': {
    name: 'Large Production Sheet (12" × 11.5")',
    lines: 27,
    chars: 42,
    leftMargin: 0,
    topMargin: 0,
    description: 'High-capacity braille sheet for production embossers (margins kept outside line count).'
  },
  'A4': {
    name: 'European A4 Braille (210 × 297 mm)',
    lines: 28,
    chars: 32,
    leftMargin: 0,
    topMargin: 0,
    description: 'Duxbury DBT international A4 standard for UK, Europe, Australia, and Asia.'
  },
  'Letter': {
    name: 'US Letter Braille (8.5" × 11")',
    lines: 25,
    chars: 30,
    leftMargin: 0,
    topMargin: 0,
    description: 'Duxbury DBT standard for office cut-sheet US Letter paper.'
  },
  'B5': {
    name: 'B5 Braille (176 × 250 mm)',
    lines: 24,
    chars: 28,
    leftMargin: 0,
    topMargin: 0,
    description: 'Popular Japanese and East Asian educational braille format.'
  },
  'Pocket': {
    name: 'Pocket Braille / Index Card (4" × 6")',
    lines: 18,
    chars: 20,
    leftMargin: 0,
    topMargin: 0,
    description: 'Compact size for index cards, flashcards, labels, and personal memos.'
  },
  'Custom': {
    name: 'Custom Dimensions',
    lines: 28,
    chars: 34,
    leftMargin: 6,
    topMargin: 0,
    description: 'Custom lines/page (1 line reserved for header/page# when enabled), content chars/line, and left margin added outside.'
  }
};

export const DEFAULT_PAGE_SETTINGS: PageLayoutSettings = {
  preset: '11.5x12',
  linesPerPage: 28,
  charsPerLine: 34,
  margins: {
    top: 0,
    bottom: 0,
    left: 6,
    right: 0
  },
  header: {
    text: '',
    location: 'none',
    suppressFirstPage: false
  },
  footer: {
    text: '',
    location: 'none'
  },
  pageNumber: {
    type: 'none',
    location: 'top-right',
    startNumber: 1,
    prefix: '#'
  },
  paragraphIndent: 'bana-2cell',
  appearance: {
    brailleSize: 'normal',
    showLineRuler: true,
    showBindingGuide: true,
    highContrastDots: false
  },
  brailleDisplay: DEFAULT_BRAILLE_DISPLAY_CONFIG,
  embosser: DEFAULT_EMBOSSER_CONFIG
};

/**
 * Converts a page number to Braille representation (ASCII Braille)
 */
export function formatPageNumber(num: number, type: PageLayoutSettings['pageNumber']['type'], prefix = '#'): string {
  if (type === 'none') return '';

  if (type === 'braille-arabic') {
    const digitsMap: Record<string, string> = {
      '1': 'a', '2': 'b', '3': 'c', '4': 'd', '5': 'e',
      '6': 'f', '7': 'g', '8': 'h', '9': 'i', '0': 'j'
    };
    const s = num.toString();
    let brailleDigits = '';
    for (const d of s) {
      brailleDigits += digitsMap[d] || d;
    }
    return `${prefix}${brailleDigits}`;
  }

  if (type === 'braille-roman') {
    const roman = toRoman(num).toLowerCase();
    return `${prefix}${roman}`;
  }

  if (type === 'print-reference') {
    return `p.${num}`;
  }

  return num.toString();
}

function toRoman(num: number): string {
  const lookup: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let res = '';
  for (const [val, roman] of lookup) {
    while (num >= val) {
      res += roman;
      num -= val;
    }
  }
  return res || 'I';
}

interface WrappedLineMeta {
  line: string;
  rawContent: string;
  startsNewParagraph: boolean;
  splitMidWord: boolean;
  isBlankPara: boolean;
}

function wrapTextWithMeta(
  text: string,
  maxWidth: number,
  indentStyle: ParagraphIndentStyle = 'bana-2cell'
): WrappedLineMeta[] {
  if (maxWidth <= 0) maxWidth = 40;
  const lines: WrappedLineMeta[] = [];
  const paragraphs = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push({
        line: '',
        rawContent: '',
        startsNewParagraph: true,
        splitMidWord: false,
        isBlankPara: true
      });
      continue;
    }

    const indentPrefix =
      indentStyle === 'bana-2cell' ? '  ' :
      indentStyle === 'indent-3cell' ? '   ' : '';

    // Tokenize into alternating non-space words and whitespace runs so explicit spaces are preserved
    const tokens = para.match(/(\S+|\s+)/g) || [];
    let currentLine = indentPrefix;
    let currentRaw = '';
    let isFirstLineInPara = true;
    let nextStartsMidWord = false;

    for (const token of tokens) {
      const isSpaceToken = /^\s+$/.test(token);

      if (isSpaceToken) {
        // Preserve leading spaces on first line of a paragraph and inline spaces; skip only at start of wrapped continuation line
        if ((currentLine.length > 0 || isFirstLineInPara) && currentLine.length + token.length <= maxWidth) {
          currentLine += token;
          currentRaw += token;
        }
        continue;
      }

      if (currentLine.length + token.length <= maxWidth) {
        currentLine += token;
        currentRaw += token;
      } else {
        if (currentLine.length > 0) {
          lines.push({
            line: currentLine.replace(/ +$/, ''),
            rawContent: currentRaw.replace(/ +$/, ''),
            startsNewParagraph: isFirstLineInPara,
            splitMidWord: nextStartsMidWord,
            isBlankPara: false
          });
          isFirstLineInPara = false;
          nextStartsMidWord = false;
          currentLine = '';
          currentRaw = '';
        }
        if (token.length <= maxWidth) {
          currentLine = token;
          currentRaw = token;
        } else {
          let remaining = token;
          let firstChunkOfWord = true;
          while (remaining.length > maxWidth) {
            const slice = remaining.slice(0, maxWidth);
            lines.push({
              line: slice,
              rawContent: slice,
              startsNewParagraph: isFirstLineInPara && firstChunkOfWord,
              splitMidWord: !firstChunkOfWord,
              isBlankPara: false
            });
            isFirstLineInPara = false;
            firstChunkOfWord = false;
            remaining = remaining.slice(maxWidth);
          }
          currentLine = remaining;
          currentRaw = remaining;
          nextStartsMidWord = true;
        }
      }
    }

    if (currentLine.length > 0) {
      lines.push({
        line: currentLine,
        rawContent: currentRaw,
        startsNewParagraph: isFirstLineInPara,
        splitMidWord: nextStartsMidWord,
        isBlankPara: false
      });
    } else {
      lines.push({
        line: '',
        rawContent: '',
        startsNewParagraph: isFirstLineInPara,
        splitMidWord: false,
        isBlankPara: false
      });
    }
  }

  return lines;
}

/**
 * Wraps text into lines that do not exceed maxWidth characters while preserving
 * user-typed spaces and standalone cells (like Dot 5 ", Dots 1-4-6 %, etc.).
 * Handles paragraph indent styles (BANA standard: 2-cell indent on first line of paragraph).
 */
export function wrapText(text: string, maxWidth: number, indentStyle: ParagraphIndentStyle = 'bana-2cell'): string[] {
  return wrapTextWithMeta(text, maxWidth, indentStyle).map((item) => item.line);
}

/**
 * Builds a single header or footer line with margins and alignment
 */
function buildCompositeLine(
  text: string,
  align: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'none',
  pageNumText: string,
  pageNumLoc: PageLayoutSettings['pageNumber']['location'],
  printableWidth: number,
  isHeader: boolean
): string {
  // Place Page Number if assigned to this row
  let pagePos: 'left' | 'center' | 'right' | 'none' = 'none';
  if (isHeader) {
    if (pageNumLoc === 'top-left') pagePos = 'left';
    else if (pageNumLoc === 'top-right') pagePos = 'right';
  } else {
    if (pageNumLoc === 'bottom-left') pagePos = 'left';
    else if (pageNumLoc === 'bottom-center') pagePos = 'center';
    else if (pageNumLoc === 'bottom-right') pagePos = 'right';
  }

  // Text placement
  let textPos: 'left' | 'center' | 'right' | 'none' = 'none';
  if (align.includes('left')) textPos = 'left';
  else if (align.includes('center')) textPos = 'center';
  else if (align.includes('right')) textPos = 'right';

  const chars = new Array(printableWidth).fill(' ');

  if (text && textPos !== 'none') {
    const t = text.slice(0, Math.max(1, printableWidth - pageNumText.length - 2));
    if (textPos === 'left') {
      for (let i = 0; i < t.length; i++) chars[i] = t[i];
    } else if (textPos === 'center') {
      const start = Math.max(0, Math.floor((printableWidth - t.length) / 2));
      for (let i = 0; i < t.length; i++) chars[start + i] = t[i];
    } else if (textPos === 'right') {
      const start = Math.max(0, printableWidth - t.length);
      for (let i = 0; i < t.length; i++) chars[start + i] = t[i];
    }
  }

  if (pageNumText && pagePos !== 'none') {
    const p = pageNumText;
    if (pagePos === 'left') {
      for (let i = 0; i < p.length; i++) chars[i] = p[i];
    } else if (pagePos === 'center') {
      const start = Math.max(0, Math.floor((printableWidth - p.length) / 2));
      for (let i = 0; i < p.length; i++) chars[start + i] = p[i];
    } else if (pagePos === 'right') {
      const start = Math.max(0, printableWidth - p.length);
      for (let i = 0; i < p.length; i++) chars[start + i] = p[i];
    }
  }

  return chars.join('').trimEnd();
}

/**
 * Formats a raw Braille stream (ASCII Braille) into paginated book pages,
 * including headers, footers, page numbering, margins, and Form Feed breaks.
 */
export function formatBrailleBook(
  rawAsciiBraille: string,
  settings: PageLayoutSettings,
  backTranslateLine?: (asciiLine: string) => string,
  translateHeaderFooter?: (text: string) => string
): FormattedBook {
  const { linesPerPage, charsPerLine, margins, header, footer, pageNumber, paragraphIndent } = settings;

  const leftMarginSpaces = ''.padStart(Math.max(0, margins.left), ' ');
  // Duxbury DBT Standard: Characters per Line does NOT include the left/binding margin.
  // Physical line length emitted = margins.left + charsPerLine (with optional right margin reserved inside charsPerLine).
  const printableWidth = Math.max(10, charsPerLine - Math.max(0, margins.right));

  const toBrailleAsciiLine = (rawText: string): string => {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return '';
    if (/[\u2800-\u28FF]/.test(trimmed)) {
      return unicodeToAscii(trimmed).replace(/[\r\n]+/g, ' ').trim();
    }
    if (translateHeaderFooter) {
      return translateHeaderFooter(trimmed).replace(/[\r\n]+/g, ' ').trim();
    }
    return trimmed;
  };

  const headerAscii = header.location !== 'none' ? toBrailleAsciiLine(header.text) : '';
  const footerAscii = footer.location !== 'none' ? toBrailleAsciiLine(footer.text) : '';

  const hasTopPageNum = pageNumber.type !== 'none' && (pageNumber.location === 'top-right' || pageNumber.location === 'top-left');
  const hasBottomPageNum =
    pageNumber.type !== 'none' &&
    (pageNumber.location === 'bottom-right' || pageNumber.location === 'bottom-center' || pageNumber.location === 'bottom-left');

  // Check if Header and Footer lines are actively used
  const hasHeaderConfig = headerAscii.length > 0 || hasTopPageNum;
  const hasFooterConfig = footerAscii.length > 0 || hasBottomPageNum;

  // Duxbury DBT Standard: Lines per Page does NOT include top or bottom blank margin lines.
  // Physical lines emitted per sheet = margins.top + linesPerPage + margins.bottom.
  const contentLinesPerPage = Math.max(
    5,
    linesPerPage - (hasHeaderConfig ? 1 : 0) - (hasFooterConfig ? 1 : 0)
  );

  let rawSections: string[];
  if (rawAsciiBraille.includes('\x0C')) {
    rawSections = rawAsciiBraille.split('\x0C');
  } else {
    rawSections = [rawAsciiBraille];
  }

  const pages: FormattedPage[] = [];
  let currentPageIndex = 0;

  for (let sectionIdx = 0; sectionIdx < rawSections.length; sectionIdx++) {
    const section = rawSections[sectionIdx];
    const isLastSection = sectionIdx === rawSections.length - 1;
    // Skip empty intermediate sections from imported BRF double breaks,
    // but keep the newly started final page when the user inserts a manual page break (Ctrl+Enter)
    if (section.trim().length === 0 && rawSections.length > 1 && !isLastSection) continue;

    const wrappedBodyItems = wrapTextWithMeta(section, printableWidth, paragraphIndent || 'bana-2cell');

    for (let i = 0; i < wrappedBodyItems.length; i += contentLinesPerPage) {
      currentPageIndex++;
      const currentNumber = settings.pageNumber.startNumber + currentPageIndex - 1;
      const bodyChunk = wrappedBodyItems.slice(i, i + contentLinesPerPage);

      const pageLines: string[] = [];

      // 1. Top Margin
      for (let m = 0; m < margins.top; m++) {
        pageLines.push('');
      }

      // 2. Header Line (suppress only header text on Page 1 if requested, keeping Page 1 page number intact)
      const suppressHeaderText = currentPageIndex === 1 && header.suppressFirstPage;
      if (hasHeaderConfig) {
        const pageNumStr = formatPageNumber(currentNumber, pageNumber.type, pageNumber.prefix);
        const activeHeaderText = suppressHeaderText ? '' : headerAscii;
        if (activeHeaderText || hasTopPageNum) {
          const headerStr = buildCompositeLine(
            activeHeaderText,
            header.location,
            pageNumStr,
            pageNumber.location,
            printableWidth,
            true
          );
          pageLines.push(leftMarginSpaces + headerStr);
        } else {
          pageLines.push('');
        }
      }

      // 3. Body Content Lines
      for (const item of bodyChunk) {
        pageLines.push(leftMarginSpaces + item.line);
      }

      // Fill empty lines if bodyChunk has fewer lines than allowed
      const remainingLines = contentLinesPerPage - bodyChunk.length;
      for (let r = 0; r < remainingLines; r++) {
        pageLines.push('');
      }

      // 4. Footer Line (if enabled; optional Page 1 suppression for footer text)
      const suppressFooterText = currentPageIndex === 1 && Boolean(footer.suppressFirstPage);
      if (hasFooterConfig) {
        const pageNumStr = formatPageNumber(currentNumber, pageNumber.type, pageNumber.prefix);
        const activeFooterText = suppressFooterText ? '' : footerAscii;
        if (activeFooterText || hasBottomPageNum) {
          const footerStr = buildCompositeLine(
            activeFooterText,
            footer.location,
            pageNumStr,
            pageNumber.location,
            printableWidth,
            false
          );
          pageLines.push(leftMarginSpaces + footerStr);
        } else {
          pageLines.push('');
        }
      }

      // 5. Bottom Margin
      for (let m = 0; m < margins.bottom; m++) {
        pageLines.push('');
      }

      // Build continuous unformatted body text for this page (no margins, headers, footers, page numbers, indents, or forced line wraps)
      let pageUnformatted = '';
      let hasStartedBody = false;
      for (const item of bodyChunk) {
        if (!item.isBlankPara && item.rawContent.length === 0) {
          continue;
        }
        if (!hasStartedBody) {
          pageUnformatted += item.rawContent;
          hasStartedBody = true;
        } else if (item.startsNewParagraph) {
          pageUnformatted += '\r\n' + item.rawContent;
        } else if (item.splitMidWord) {
          pageUnformatted += item.rawContent;
        } else {
          pageUnformatted +=
            (pageUnformatted.endsWith(' ') || item.rawContent.startsWith(' ') ? '' : ' ') + item.rawContent;
        }
      }

      // Build Unicode (preserves left margin for emboss/export) and Print (strips left margin for easy on-screen reading)
      const unicodeLines = pageLines.map(l => asciiToUnicode(l));
      const printLines = pageLines.map(l => {
        const contentOnly =
          leftMarginSpaces.length > 0 && l.startsWith(leftMarginSpaces)
            ? l.slice(leftMarginSpaces.length)
            : l;
        return backTranslateLine ? backTranslateLine(contentOnly) : contentOnly;
      });

      pages.push({
        pageNumber: currentNumber,
        lines: pageLines,
        unicodeLines,
        printLines,
        unformattedText: pageUnformatted
      });
    }
  }

  if (pages.length === 0) {
    const totalPhysicalLines = Math.max(1, linesPerPage + Math.max(0, margins.top) + Math.max(0, margins.bottom));
    pages.push({
      pageNumber: settings.pageNumber.startNumber,
      lines: new Array(totalPhysicalLines).fill(''),
      unicodeLines: new Array(totalPhysicalLines).fill(''),
      printLines: new Array(totalPhysicalLines).fill(''),
      unformattedText: ''
    });
  }

  // 1. Formatted BRF (Embosser ready with Form Feeds \x0C between pages)
  const formattedBrf = pages
    .map(p => p.lines.join('\r\n'))
    .join('\r\n\x0C\r\n');

  // 2. Unformatted BRF (Pure continuous stream of ASCII braille — no margins, headers, footers, page numbers, indents, or forced line wraps)
  const unformattedBrf = rawAsciiBraille
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\x0C')
    .map(p => p.replace(/^\n+|\n+$/g, ''))
    .filter(p => p.length > 0)
    .join('\n\n')
    .replace(/\n/g, '\r\n');

  // 3. Formatted Unicode
  const formattedUnicode = pages
    .map(p => p.unicodeLines.join('\n'))
    .join('\n\n--- PAGE BREAK ---\n\n');

  // 4. Unformatted Unicode
  const unformattedUnicode = asciiToUnicode(unformattedBrf);

  return {
    pages,
    totalPages: pages.length,
    formattedBrf,
    unformattedBrf,
    formattedUnicode,
    unformattedUnicode
  };
}

/**
 * Parses an imported file (.brf, .txt, .brl) and extracts content & detected layout
 */
export function parseImportedBrf(
  fileContent: string,
  existingSettings: PageLayoutSettings = DEFAULT_PAGE_SETTINGS
): {
  asciiContent: string;
  unicodeContent: string;
  detectedSettings: PageLayoutSettings;
  pageCount: number;
} {
  let asciiContent = '';
  let unicodeContent = '';

  const hasUnicodeBraille = /[\u2800-\u28FF]/.test(fileContent);
  if (hasUnicodeBraille) {
    unicodeContent = fileContent;
    asciiContent = unicodeToAscii(fileContent);
  } else {
    asciiContent = fileContent;
    unicodeContent = asciiToUnicode(fileContent);
  }

  const hasFormFeeds = asciiContent.includes('\x0C');
  if (hasFormFeeds) {
    // Strip a trailing end-of-file Form Feed common in imported BRF files so it does not create an empty final page
    asciiContent = asciiContent.replace(/(?:\r?\n)*\x0C\s*$/, '');
    unicodeContent = unicodeContent.replace(/(?:\r?\n)*\x0C\s*$/, '');
  }
  let detectedLinesPerPage = existingSettings.linesPerPage;
  let detectedCharsPerLine = existingSettings.charsPerLine;
  let pageCount = 1;

  if (hasFormFeeds) {
    const rawPages = asciiContent.split('\x0C');
    pageCount = rawPages.filter(p => p.trim().length > 0).length || 1;
    
    const firstPageLines = rawPages[0].split(/\r?\n/).filter(l => l.length > 0);
    if (firstPageLines.length >= 10 && firstPageLines.length <= 45) {
      detectedLinesPerPage = firstPageLines.length;
    }

    let maxLineLen = 0;
    firstPageLines.forEach(l => {
      if (l.length > maxLineLen) maxLineLen = l.length;
    });
    if (maxLineLen >= 15 && maxLineLen <= 55) {
      detectedCharsPerLine = maxLineLen;
    }
  }

  const detectedSettings: PageLayoutSettings = {
    ...existingSettings,
    linesPerPage: detectedLinesPerPage,
    charsPerLine: detectedCharsPerLine
  };

  return {
    asciiContent,
    unicodeContent,
    detectedSettings,
    pageCount
  };
}
