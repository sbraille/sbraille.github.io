import {
  asciiToUnicode,
  asciiToUnicodeEditable,
  unicodeToAscii,
} from './brailleCore';
import { translateTextToAsciiBraille } from './liblouisTables';
import { LiblouisTableId } from '../types/braille';

export type FindSearchMode = 'text' | 'dots';

export interface ParsedDotQuery {
  ascii: string;
  unicode: string;
  cellCount: number;
  dotsSummary: string;
  isValid: boolean;
  inputKind: 'dot-numbers' | 'unicode' | 'ascii' | 'empty';
}

export interface BrailleSearchMatch {
  start: number;
  end: number;
  line: number;
  col: number;
  matchedText: string;
  matchedBrailleUnicode: string;
  matchedBrailleAscii: string;
  lineExcerpt: string;
}

/**
 * Converts a single dot-number token (e.g. "456", "2-3-4-5-6", "1,5,6", "0" for space)
 * into a 6-dot/8-dot Unicode Braille character (U+2800..U+28FF).
 */
export function dotTokenToUnicodeChar(token: string): string | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  if (trimmed === '0' || trimmed.toLowerCase() === 'sp' || trimmed.toLowerCase() === 'space') {
    return '\u2800';
  }
  const cleaned = trimmed.replace(/[-,+]/g, '');
  if (!/^[1-8]+$/.test(cleaned)) return null;
  let mask = 0;
  for (const ch of cleaned) {
    const d = Number(ch);
    mask |= 1 << (d - 1);
  }
  return String.fromCharCode(0x2800 + mask);
}

/**
 * Formats Unicode Braille cells into readable dot numbers (e.g. "456 23456").
 */
export function unicodeToDotsNumberString(unicodeBraille: string): string {
  const parts: string[] = [];
  for (const ch of unicodeBraille) {
    if (ch === ' ' || ch === '\u2800') {
      parts.push('0');
      continue;
    }
    const code = ch.charCodeAt(0);
    if (code >= 0x2800 && code <= 0x28ff) {
      const mask = code - 0x2800;
      let dots = '';
      for (let b = 0; b < 8; b++) {
        if (mask & (1 << b)) dots += String(b + 1);
      }
      parts.push(dots || '0');
    }
  }
  return parts.join(' ');
}

/**
 * Parses a user's Braille dot-pattern search/replace query.
 * Supports:
 * 1. Dot numbers separated by spaces or slashes: "456 23456", "1 6 123 125", "4-5-6 / 2-3-4-5-6", "1 56"
 * 2. Direct Unicode Braille cells: "⠸⠾", "⠁⠠⠇⠓"
 * 3. Direct Braille ASCII: "_)", "a,lh", "a;"
 */
export function parseBrailleDotQuery(rawInput: string): ParsedDotQuery {
  const raw = rawInput.trim();
  if (!raw) {
    return {
      ascii: '',
      unicode: '',
      cellCount: 0,
      dotsSummary: '',
      isValid: false,
      inputKind: 'empty',
    };
  }

  // Case 1: Contains Unicode Braille cells directly
  if (/[\u2800-\u28FF]/.test(raw)) {
    const unicode = raw.replace(/ /g, '\u2800');
    const ascii = unicodeToAscii(raw);
    return {
      ascii,
      unicode,
      cellCount: Array.from(unicode).length,
      dotsSummary: unicodeToDotsNumberString(unicode),
      isValid: ascii.length > 0,
      inputKind: 'unicode',
    };
  }

  // Case 2: Dot-number syntax (e.g. "456 23456", "1 6 123 125", "4-5-6, 2-3-4-5-6", "5 / 136")
  // Recognize as dot-numbers if every whitespace/slash-separated token is strictly digits 1-8 (or 0/sp) with optional hyphens/commas
  const tokens = raw.split(/[\s/|]+/).filter(Boolean);
  if (tokens.length > 0 && tokens.every((t) => /^(?:0|sp|space|[1-8](?:[-,]?[1-8])*)$/i.test(t))) {
    let unicode = '';
    for (const tok of tokens) {
      const cell = dotTokenToUnicodeChar(tok);
      if (cell === null) {
        return {
          ascii: '',
          unicode: '',
          cellCount: 0,
          dotsSummary: '',
          isValid: false,
          inputKind: 'dot-numbers',
        };
      }
      unicode += cell;
    }
    const ascii = unicodeToAscii(unicode);
    return {
      ascii,
      unicode,
      cellCount: tokens.length,
      dotsSummary: unicodeToDotsNumberString(unicode),
      isValid: unicode.length > 0,
      inputKind: 'dot-numbers',
    };
  }

  // Case 3: Braille ASCII input (e.g., "_)", "a,lh", ";8")
  const unicode = asciiToUnicode(raw);
  const ascii = unicodeToAscii(unicode);
  return {
    ascii,
    unicode,
    cellCount: Array.from(unicode).length,
    dotsSummary: unicodeToDotsNumberString(unicode),
    isValid: ascii.length > 0,
    inputKind: 'ascii',
  };
}

function getLineColAndExcerpt(
  text: string,
  index: number
): { line: number; col: number; lineExcerpt: string } {
  const safeIdx = Math.max(0, Math.min(index, text.length));
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < safeIdx; i++) {
    if (text[i] === '\n') {
      line++;
      lineStart = i + 1;
    }
  }
  let lineEnd = text.indexOf('\n', lineStart);
  if (lineEnd === -1) lineEnd = text.length;
  const fullLine = text.slice(lineStart, lineEnd).trim();
  const excerpt = fullLine.length > 90 ? `${fullLine.slice(0, 87)}...` : fullLine;
  return {
    line,
    col: safeIdx - lineStart + 1,
    lineExcerpt: excerpt,
  };
}

function isWordBoundaryChar(ch: string | undefined): boolean {
  if (!ch) return true;
  return /[\s.,;:!?()[\]{}"'«»۔،؛؟\-–—/\\|<>@#$%^&*+=~`]/.test(ch);
}

/**
 * Advanced Find engine supporting:
 * 1. Text Mode: Print or Direct Braille substring search with optional Match Case & Whole Word.
 * 2. Dot Pattern Mode:
 *    - In Direct Braille mode: matches the exact dot sequence directly in `directInputText`.
 *    - In Print Translate mode: translates each line/word token through the active Liblouis table
 *      and finds every print word/phrase whose Braille output contains the exact requested dot pattern!
 */
export function findAdvancedBrailleMatches(params: {
  sourceText: string;
  query: string;
  searchMode: FindSearchMode;
  editorMode: 'print' | 'braille';
  directBrailleFormat: 'unicode' | 'ascii';
  tableId: LiblouisTableId;
  matchCase?: boolean;
  wholeWord?: boolean;
}): BrailleSearchMatch[] {
  const {
    sourceText,
    query,
    searchMode,
    editorMode,
    directBrailleFormat,
    tableId,
    matchCase = false,
    wholeWord = false,
  } = params;

  if (!sourceText || !query) return [];

  // MODE A: Standard Text / Direct Braille Search
  if (searchMode === 'text') {
    let needle = query;
    if (editorMode === 'braille') {
      const hasUnicode = /[\u2800-\u28FF]/.test(query);
      if (directBrailleFormat === 'unicode') {
        needle = hasUnicode ? query : asciiToUnicodeEditable(query);
      } else {
        needle = hasUnicode ? unicodeToAscii(query) : query;
      }
    }
    if (!needle) return [];

    const caseSensitive =
      matchCase || (editorMode === 'braille' && directBrailleFormat === 'unicode');
    const hay = caseSensitive ? sourceText : sourceText.toLowerCase();
    const target = caseSensitive ? needle : needle.toLowerCase();

    const results: BrailleSearchMatch[] = [];
    let pos = 0;
    while (pos <= hay.length - target.length) {
      const idx = hay.indexOf(target, pos);
      if (idx === -1) break;
      const end = idx + target.length;
      if (
        !wholeWord ||
        (isWordBoundaryChar(sourceText[idx - 1]) && isWordBoundaryChar(sourceText[end]))
      ) {
        const matchedText = sourceText.slice(idx, end);
        const matchedAscii =
          editorMode === 'braille'
            ? unicodeToAscii(matchedText)
            : translateTextToAsciiBraille(matchedText, tableId);
        const loc = getLineColAndExcerpt(sourceText, idx);
        results.push({
          start: idx,
          end,
          line: loc.line,
          col: loc.col,
          matchedText,
          matchedBrailleAscii: matchedAscii,
          matchedBrailleUnicode: asciiToUnicode(matchedAscii),
          lineExcerpt: loc.lineExcerpt,
        });
      }
      pos = idx + Math.max(1, target.length);
    }
    return results;
  }

  // MODE B: Braille Dot Pattern Search (e.g., "456 23456", "1 6 123 125", "⠸⠾", "_)")
  const parsed = parseBrailleDotQuery(query);
  if (!parsed.isValid || !parsed.ascii) return [];

  // B1. Direct Braille Editor — search directly on exact Unicode or ASCII cells
  if (editorMode === 'braille') {
    const target =
      directBrailleFormat === 'unicode' ? parsed.unicode : parsed.ascii.toLowerCase();
    const hay =
      directBrailleFormat === 'unicode'
        ? sourceText.replace(/ /g, '\u2800')
        : sourceText.toLowerCase();

    const results: BrailleSearchMatch[] = [];
    let pos = 0;
    while (pos <= hay.length - target.length) {
      const idx = hay.indexOf(target, pos);
      if (idx === -1) break;
      const end = idx + target.length;
      const matchedText = sourceText.slice(idx, end);
      const matchedAscii = unicodeToAscii(matchedText);
      const loc = getLineColAndExcerpt(sourceText, idx);
      results.push({
        start: idx,
        end,
        line: loc.line,
        col: loc.col,
        matchedText,
        matchedBrailleAscii: matchedAscii,
        matchedBrailleUnicode: asciiToUnicode(matchedAscii),
        lineExcerpt: loc.lineExcerpt,
      });
      pos = idx + Math.max(1, target.length);
    }
    return results;
  }

  // B2. Print Translate Editor — find every word, multi-word phrase, or Arabic ==...== block
  // whose translated Braille matches the requested dot sequence!
  const targetAscii = parsed.ascii.toLowerCase();
  const targetHasSpace = targetAscii.includes(' ');
  const results: BrailleSearchMatch[] = [];

  // Split into lines keeping exact global character offsets
  let lineOffset = 0;
  const lines = sourceText.split('\n');

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineText = lines[lineIdx];
    const lineTranslated = translateTextToAsciiBraille(lineText, tableId).toLowerCase();

    // Fast skip: if the full line's translated Braille doesn't contain the target pattern at all, skip immediately!
    if (!lineTranslated.includes(targetAscii)) {
      lineOffset += lineText.length + 1;
      continue;
    }

    // Tokenize line into spans (keeping ==...== Arabic blocks together, and word tokens)
    const tokenSpans: Array<{ start: number; end: number; text: string }> = [];
    const tokenRe = /==[\s\S]*?==|\S+/g;
    let m: RegExpExecArray | null;
    while ((m = tokenRe.exec(lineText)) !== null) {
      tokenSpans.push({
        start: m.index,
        end: m.index + m[0].length,
        text: m[0],
      });
    }

    const lineMatchesAdded = new Set<string>();

    // First check single-token matches and 2-to-4 word phrase spans (covers multi-word contractions like "اس میں" -> "e, "صلی اللہ علیہ وآلہ وسلم" -> &4)
    const maxWindow = targetHasSpace ? 5 : 4;
    for (let t = 0; t < tokenSpans.length; t++) {
      let matchedThisToken = false;

      // Single token check first (when pattern doesn't require a space)
      if (!targetHasSpace) {
        const tok = tokenSpans[t];
        const tokAscii = translateTextToAsciiBraille(tok.text, tableId).toLowerCase();
        if (tokAscii.includes(targetAscii)) {
          const globalStart = lineOffset + tok.start;
          const globalEnd = lineOffset + tok.end;
          const key = `${globalStart}:${globalEnd}`;
          if (!lineMatchesAdded.has(key)) {
            lineMatchesAdded.add(key);
            const loc = getLineColAndExcerpt(sourceText, globalStart);
            results.push({
              start: globalStart,
              end: globalEnd,
              line: loc.line,
              col: loc.col,
              matchedText: tok.text,
              matchedBrailleAscii: tokAscii,
              matchedBrailleUnicode: asciiToUnicode(tokAscii),
              lineExcerpt: loc.lineExcerpt,
            });
            matchedThisToken = true;
          }
        }
      }

      if (matchedThisToken) continue;

      // Multi-word window check (catches phrases like "اس میں", "روح اللہ", "کرنے والا", or patterns spanning a space)
      for (let win = 2; win <= maxWindow && t + win <= tokenSpans.length; win++) {
        const spanStart = tokenSpans[t].start;
        const spanEnd = tokenSpans[t + win - 1].end;
        const phraseText = lineText.slice(spanStart, spanEnd);
        const phraseAscii = translateTextToAsciiBraille(phraseText, tableId).toLowerCase();
        if (phraseAscii.includes(targetAscii)) {
          // Only record if neither the prefix without the last word nor the suffix without the first word already matches
          const prefixWithoutLast = lineText.slice(spanStart, tokenSpans[t + win - 2].end);
          const suffixWithoutFirst = lineText.slice(tokenSpans[t + 1].start, spanEnd);
          const inPrefix = translateTextToAsciiBraille(prefixWithoutLast, tableId)
            .toLowerCase()
            .includes(targetAscii);
          const inSuffix = translateTextToAsciiBraille(suffixWithoutFirst, tableId)
            .toLowerCase()
            .includes(targetAscii);
          if (!inPrefix && !inSuffix) {
            const globalStart = lineOffset + spanStart;
            const globalEnd = lineOffset + spanEnd;
            const key = `${globalStart}:${globalEnd}`;
            if (!lineMatchesAdded.has(key)) {
              lineMatchesAdded.add(key);
              const loc = getLineColAndExcerpt(sourceText, globalStart);
              results.push({
                start: globalStart,
                end: globalEnd,
                line: loc.line,
                col: loc.col,
                matchedText: phraseText,
                matchedBrailleAscii: phraseAscii,
                matchedBrailleUnicode: asciiToUnicode(phraseAscii),
                lineExcerpt: loc.lineExcerpt,
              });
              break;
            }
          }
        }
      }
    }

    // Fallback: if the full line matched (e.g. due to cross-word و contraction) and no token window captured it, highlight the line
    if (lineMatchesAdded.size === 0 && lineText.length > 0) {
      const loc = getLineColAndExcerpt(sourceText, lineOffset);
      results.push({
        start: lineOffset,
        end: lineOffset + lineText.length,
        line: loc.line,
        col: loc.col,
        matchedText: lineText,
        matchedBrailleAscii: lineTranslated,
        matchedBrailleUnicode: asciiToUnicode(lineTranslated),
        lineExcerpt: loc.lineExcerpt,
      });
    }

    lineOffset += lineText.length + 1;
  }

  return results;
}

/**
 * Resolves the replacement string cleanly for the active editor mode and search mode.
 * In Direct Braille + Dot Mode, accepts dot numbers ("456 23456"), Unicode Braille, or Braille ASCII.
 */
export function resolveBrailleReplacementValue(params: {
  rawReplace: string;
  searchMode: FindSearchMode;
  editorMode: 'print' | 'braille';
  directBrailleFormat: 'unicode' | 'ascii';
}): string {
  const { rawReplace, searchMode, editorMode, directBrailleFormat } = params;
  if (!rawReplace) return '';

  if (editorMode === 'braille') {
    if (searchMode === 'dots') {
      const parsed = parseBrailleDotQuery(rawReplace);
      if (parsed.isValid) {
        return directBrailleFormat === 'unicode' ? parsed.unicode : parsed.ascii;
      }
    }
    const hasUnicode = /[\u2800-\u28FF]/.test(rawReplace);
    if (directBrailleFormat === 'unicode') {
      return hasUnicode ? rawReplace : asciiToUnicodeEditable(rawReplace);
    }
    return hasUnicode ? unicodeToAscii(rawReplace) : rawReplace;
  }

  // In Print mode, replacement text is inserted directly as print text
  return rawReplace;
}
