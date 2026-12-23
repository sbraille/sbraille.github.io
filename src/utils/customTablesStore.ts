/**
 * Custom Braille Tables & Rule Overrides Store
 * Enables blind users and Braille transcribers to customise built-in tables,
 * create custom tables, and import/export standard Liblouis (.ctb/.utb) or JSON tables.
 */

import {
  BuiltInLiblouisTableId,
  CustomBrailleRule,
  CustomBrailleTable,
  CustomRuleScope,
  LiblouisTableId,
  TableCategory
} from '../types/braille';
import {
  asciiCharToMask,
  asciiToUnicode,
  dotListToMask,
  maskToAsciiChar,
  maskToDotList,
  unicodeToAscii
} from './brailleCore';

const CUSTOM_TABLES_KEY = 'sbraille_v1_custom_tables';
const BUILTIN_OVERRIDES_KEY = 'sbraille_v1_table_overrides';

export interface ParsedDotsResult {
  ascii: string;
  unicode: string;
  dotsLabel: string;
  cellCount: number;
  error?: string;
}

function asciiToReadableDots(asciiSeq: string): string {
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

function asciiToLiblouisDotString(asciiSeq: string): string {
  if (!asciiSeq) return '0';
  return Array.from(asciiSeq)
    .map(ch => {
      if (ch === ' ') return '0';
      const dots = maskToDotList(asciiCharToMask(ch));
      return dots.length > 0 ? dots.join('') : '0';
    })
    .join('-');
}

/**
 * Parses Liblouis dot notation (e.g. "1245", "5-125", "4-14", "0") into ASCII Braille.
 */
export function parseLiblouisDotsToAscii(dotPattern: string): string {
  const cleaned = dotPattern.trim();
  if (!cleaned) return '';
  const cells = cleaned.split('-');
  let out = '';
  for (const cell of cells) {
    if (!cell || cell === '0') {
      out += ' ';
      continue;
    }
    const digits: number[] = [];
    for (const ch of cell) {
      const n = parseInt(ch, 10);
      if (n >= 1 && n <= 6 && !digits.includes(n)) {
        digits.push(n);
      }
    }
    out += maskToAsciiChar(dotListToMask(digits));
  }
  return out;
}

/**
 * Human-friendly Braille dots parser for screen-reader and keyboard users.
 * Accepts:
 *  - Unicode Braille directly (e.g. "⠈⠉" or "⠩" from TalkBack Braille Keyboard)
 *  - Dot numbers for 1 cell (e.g. "146" or "1-4-6" or "1,4,6")
 *  - Multi-cell dot numbers separated by spaces, +, or / (e.g. "4 14", "5 + 125", "45/1234")
 *  - Liblouis multi-cell dash notation (e.g. "5-125", "4-14")
 *  - Explicit BRF ASCII with "brf:" prefix (e.g. "brf:@c")
 *  - "0" or "space" for blank cell
 */
export function parseUserDotsInputToAscii(rawInput: string): ParsedDotsResult {
  const raw = rawInput.trim();
  if (!raw) {
    return { ascii: '', unicode: '', dotsLabel: '', cellCount: 0 };
  }

  // 1. Explicit ASCII BRF prefix (e.g. "brf:@c")
  if (/^(brf|ascii):/i.test(raw)) {
    const brf = raw.replace(/^(brf|ascii):/i, '');
    const ascii = unicodeToAscii(brf);
    return {
      ascii,
      unicode: asciiToUnicode(ascii),
      dotsLabel: asciiToReadableDots(ascii),
      cellCount: ascii.length
    };
  }

  // 2. Unicode Braille characters directly (e.g. TalkBack Braille Keyboard)
  if (/[\u2800-\u28FF]/.test(raw)) {
    const ascii = unicodeToAscii(raw);
    return {
      ascii,
      unicode: asciiToUnicode(ascii),
      dotsLabel: asciiToReadableDots(ascii),
      cellCount: ascii.length
    };
  }

  // 3. Space keyword
  if (/^(space|blank)$/i.test(raw)) {
    return { ascii: ' ', unicode: '⠀', dotsLabel: 'Blank', cellCount: 1 };
  }

  // 4. Dot numbers (1-6) with cell separators (space, +, /, ;) or single/multi-cell dashes
  if (/^[0-9\s,\-+/;]+$/.test(raw)) {
    if (/[789]/.test(raw)) {
      return {
        ascii: '',
        unicode: '',
        dotsLabel: '',
        cellCount: 0,
        error: 'Use dot numbers 1 to 6 only (for example: 146 for Dots 1-4-6, or 4 14 for two cells).'
      };
    }

    const groups = raw.split(/[\s+/;]+/).filter(Boolean);
    let ascii = '';

    for (const grp of groups) {
      // Check if commas or hyphens appear inside a group
      if (grp.includes('-') || grp.includes(',')) {
        const parts = grp.split(/[-,]+/).filter(Boolean);
        // Determine if "1-4-6" (single cell: all single digits strictly ascending) vs "5-125" (multi-cell Liblouis)
        const allSingleDigits = parts.every(p => p.length === 1 && /^[1-6]$/.test(p));
        let strictlyAscending = true;
        for (let i = 1; i < parts.length; i++) {
          if (parseInt(parts[i], 10) <= parseInt(parts[i - 1], 10)) {
            strictlyAscending = false;
            break;
          }
        }
        if (allSingleDigits && strictlyAscending && parts.length > 1) {
          const dots = parts.map(p => parseInt(p, 10));
          ascii += maskToAsciiChar(dotListToMask(dots));
        } else {
          // Treat each part as its own cell
          for (const part of parts) {
            if (part === '0') {
              ascii += ' ';
            } else {
              const dots = Array.from(new Set(part.split('').map(d => parseInt(d, 10)).filter(n => n >= 1 && n <= 6)));
              ascii += maskToAsciiChar(dotListToMask(dots));
            }
          }
        }
      } else {
        if (grp === '0') {
          ascii += ' ';
        } else {
          const dots = Array.from(new Set(grp.split('').map(d => parseInt(d, 10)).filter(n => n >= 1 && n <= 6)));
          if (dots.length === 0) {
            return {
              ascii: '',
              unicode: '',
              dotsLabel: '',
              cellCount: 0,
              error: 'Type dot numbers from 1 to 6 (for example: 146 or 4 14).'
            };
          }
          ascii += maskToAsciiChar(dotListToMask(dots));
        }
      }
    }

    return {
      ascii,
      unicode: asciiToUnicode(ascii),
      dotsLabel: asciiToReadableDots(ascii),
      cellCount: ascii.length
    };
  }

  return {
    ascii: '',
    unicode: '',
    dotsLabel: '',
    cellCount: 0,
    error: 'Type dot numbers 1 to 6 (e.g. 146 or 4 14), Braille dots directly (⠩), or brf:% for ASCII Braille.'
  };
}

// ============================================================================
// STORAGE (localStorage, safe offline + SSR fallback)
// ============================================================================

let memoryCustomTables: CustomBrailleTable[] | null = null;
let memoryOverrides: Record<string, CustomBrailleRule[]> | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadCustomTables(): CustomBrailleTable[] {
  if (memoryCustomTables !== null) return memoryCustomTables;
  if (!hasLocalStorage()) {
    memoryCustomTables = [];
    return memoryCustomTables;
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_TABLES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    memoryCustomTables = Array.isArray(parsed) ? parsed : [];
  } catch {
    memoryCustomTables = [];
  }
  return memoryCustomTables;
}

function persistCustomTables(tables: CustomBrailleTable[]): void {
  memoryCustomTables = tables;
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(CUSTOM_TABLES_KEY, JSON.stringify(tables));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function loadTableOverrides(): Record<string, CustomBrailleRule[]> {
  if (memoryOverrides !== null) return memoryOverrides;
  if (!hasLocalStorage()) {
    memoryOverrides = {};
    return memoryOverrides;
  }
  try {
    const raw = window.localStorage.getItem(BUILTIN_OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    memoryOverrides = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    memoryOverrides = {};
  }
  return memoryOverrides || {};
}

function persistTableOverrides(map: Record<string, CustomBrailleRule[]>): void {
  memoryOverrides = map;
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(BUILTIN_OVERRIDES_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function getCustomTableById(tableId: LiblouisTableId): CustomBrailleTable | undefined {
  return loadCustomTables().find(t => t.id === tableId);
}

export function getRulesForTable(tableId: LiblouisTableId): CustomBrailleRule[] {
  const custom = getCustomTableById(tableId);
  if (custom) return custom.rules;
  const overrides = loadTableOverrides();
  return overrides[tableId] || [];
}

export function createCustomTable(input: {
  name: string;
  language: string;
  grade: string;
  category: TableCategory;
  description: string;
  baseTableId?: BuiltInLiblouisTableId | 'none';
  rules?: CustomBrailleRule[];
}): CustomBrailleTable {
  const tables = [...loadCustomTables()];
  const newTable: CustomBrailleTable = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim() || 'Custom Braille Table',
    language: input.language.trim() || 'Custom',
    grade: input.grade.trim() || 'Custom',
    category: input.category || 'english',
    description: input.description.trim() || 'User-customised Braille translation table.',
    baseTableId: input.baseTableId || 'none',
    rules: input.rules || [],
    updatedAt: Date.now()
  };
  tables.unshift(newTable);
  persistCustomTables(tables);
  return newTable;
}

export function updateCustomTableMeta(
  tableId: string,
  patch: Partial<Pick<CustomBrailleTable, 'name' | 'language' | 'grade' | 'category' | 'description' | 'baseTableId'>>
): CustomBrailleTable | null {
  const tables = [...loadCustomTables()];
  const idx = tables.findIndex(t => t.id === tableId);
  if (idx === -1) return null;
  tables[idx] = { ...tables[idx], ...patch, updatedAt: Date.now() };
  persistCustomTables(tables);
  return tables[idx];
}

export function deleteCustomTable(tableId: string): void {
  const tables = loadCustomTables().filter(t => t.id !== tableId);
  persistCustomTables(tables);
}

export function upsertRuleForTable(
  tableId: LiblouisTableId,
  ruleInput: { id?: string; print: string; scope: CustomRuleScope; dotsInput: string; ascii: string; note?: string }
): CustomBrailleRule[] {
  const cleanRule: CustomBrailleRule = {
    id: ruleInput.id || `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    print: ruleInput.print,
    scope: ruleInput.scope,
    dotsInput: ruleInput.dotsInput,
    ascii: ruleInput.ascii,
    note: ruleInput.note?.trim() || undefined
  };

  const tables = [...loadCustomTables()];
  const customIdx = tables.findIndex(t => t.id === tableId);
  if (customIdx !== -1) {
    const existing = [...tables[customIdx].rules];
    const matchIdx = existing.findIndex(
      r => r.id === cleanRule.id || (r.print === cleanRule.print && r.scope === cleanRule.scope)
    );
    if (matchIdx !== -1) {
      existing[matchIdx] = { ...cleanRule, id: existing[matchIdx].id };
    } else {
      existing.unshift(cleanRule);
    }
    tables[customIdx] = { ...tables[customIdx], rules: existing, updatedAt: Date.now() };
    persistCustomTables(tables);
    return existing;
  }

  const overrides = { ...loadTableOverrides() };
  const existing = [...(overrides[tableId] || [])];
  const matchIdx = existing.findIndex(
    r => r.id === cleanRule.id || (r.print === cleanRule.print && r.scope === cleanRule.scope)
  );
  if (matchIdx !== -1) {
    existing[matchIdx] = { ...cleanRule, id: existing[matchIdx].id };
  } else {
    existing.unshift(cleanRule);
  }
  overrides[tableId] = existing;
  persistTableOverrides(overrides);
  return existing;
}

export function deleteRuleForTable(tableId: LiblouisTableId, ruleId: string): CustomBrailleRule[] {
  const tables = [...loadCustomTables()];
  const customIdx = tables.findIndex(t => t.id === tableId);
  if (customIdx !== -1) {
    const next = tables[customIdx].rules.filter(r => r.id !== ruleId);
    tables[customIdx] = { ...tables[customIdx], rules: next, updatedAt: Date.now() };
    persistCustomTables(tables);
    return next;
  }

  const overrides = { ...loadTableOverrides() };
  const next = (overrides[tableId] || []).filter(r => r.id !== ruleId);
  if (next.length === 0) {
    delete overrides[tableId];
  } else {
    overrides[tableId] = next;
  }
  persistTableOverrides(overrides);
  return next;
}

export function resetBuiltInTableOverrides(tableId: LiblouisTableId): void {
  const overrides = { ...loadTableOverrides() };
  delete overrides[tableId];
  persistTableOverrides(overrides);
}

// ============================================================================
// IMPORT / EXPORT (Liblouis .ctb/.utb & SBraille .json)
// ============================================================================

function unescapeLiblouisToken(tok: string): string {
  return tok
    .replace(/\\x([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\s/g, ' ')
    .replace(/\\t/g, '\t')
    .replace(/\\n/g, '\n');
}

function escapeLiblouisToken(text: string): string {
  let out = '';
  for (const ch of text) {
    if (ch === ' ') {
      out += '\\s';
    } else if (ch === '#') {
      out += '\\x0023';
    } else {
      out += ch;
    }
  }
  return out;
}

export interface ImportedTableResult {
  table: CustomBrailleTable;
  importedRuleCount: number;
  format: 'json' | 'liblouis';
}

export function importBrailleTableFromContent(
  fileContent: string,
  fileName: string,
  defaultBaseTableId: BuiltInLiblouisTableId | 'none' = 'none'
): ImportedTableResult {
  const trimmed = fileContent.trim();
  const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Imported Braille Table';

  // 1. Try JSON format (.sbraille-table.json / .json)
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && Array.isArray(parsed.rules)) {
        const rules: CustomBrailleRule[] = [];
        for (const r of parsed.rules) {
          if (!r || typeof r.print !== 'string') continue;
          const scope: CustomRuleScope =
            r.scope === 'word' || r.scope === 'prefix' || r.scope === 'suffix' ? r.scope : 'always';
          let ascii = typeof r.ascii === 'string' ? r.ascii : '';
          let dotsInput = typeof r.dotsInput === 'string' ? r.dotsInput : '';
          if (!ascii && dotsInput) {
            ascii = parseUserDotsInputToAscii(dotsInput).ascii;
          }
          if (!dotsInput && ascii) {
            dotsInput = asciiToLiblouisDotString(ascii);
          }
          if (ascii) {
            rules.push({
              id: `imp-${Date.now()}-${rules.length}`,
              print: r.print,
              scope,
              dotsInput,
              ascii,
              note: typeof r.note === 'string' ? r.note : undefined
            });
          }
        }
        const table = createCustomTable({
          name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : baseName,
          language: typeof parsed.language === 'string' ? parsed.language : 'Custom',
          grade: typeof parsed.grade === 'string' ? parsed.grade : 'Imported',
          category: (['english', 'european', 'asian', 'middle-east', 'african', 'technical'].includes(parsed.category)
            ? parsed.category
            : 'english') as TableCategory,
          description:
            typeof parsed.description === 'string' && parsed.description.trim()
              ? parsed.description.trim()
              : `Imported from ${fileName} (${rules.length} rules).`,
          baseTableId: parsed.baseTableId || defaultBaseTableId,
          rules
        });
        return { table, importedRuleCount: rules.length, format: 'json' };
      }
    } catch {
      // Fall through to Liblouis line parser
    }
  }

  // 2. Standard Liblouis Table Parser (.ctb, .utb, .cti, .uti, .txt)
  const rules: CustomBrailleRule[] = [];
  let detectedName = baseName;
  let detectedLang = 'Custom';
  const seenKeys = new Set<string>();

  const lines = fileContent.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const displayMatch = line.match(/^#-\s*display-name:\s*(.+)$/i);
      if (displayMatch) detectedName = displayMatch[1].trim();
      const langMatch = line.match(/^#-\s*language:\s*(.+)$/i);
      if (langMatch) detectedLang = langMatch[1].trim();
      continue;
    }

    const parts = line.split(/\s+/);
    if (parts.length < 3) continue;

    let idx = 0;
    // Skip Liblouis direction prefixes like noback / nofor
    if (parts[idx] === 'noback' || parts[idx] === 'nofor') {
      idx++;
    }
    const opcode = (parts[idx] || '').toLowerCase();
    const token = parts[idx + 1];
    const dotsSpec = parts[idx + 2];
    if (!token || !dotsSpec) continue;

    let scope: CustomRuleScope | null = null;
    if (
      opcode === 'letter' ||
      opcode === 'lowercase' ||
      opcode === 'uppercase' ||
      opcode === 'sign' ||
      opcode === 'punctuation' ||
      opcode === 'math' ||
      opcode === 'always' ||
      opcode === 'partword' ||
      opcode === 'midword' ||
      opcode === 'litdigit' ||
      opcode === 'digit'
    ) {
      scope = 'always';
    } else if (opcode === 'word' || opcode === 'contraction') {
      scope = 'word';
    } else if (opcode === 'begword' || opcode === 'prfword') {
      scope = 'prefix';
    } else if (opcode === 'endword' || opcode === 'sufword') {
      scope = 'suffix';
    }

    if (!scope) continue;
    if (!/^[0-8\-]+$/.test(dotsSpec)) continue;

    const printStr = unescapeLiblouisToken(token);
    const ascii = parseLiblouisDotsToAscii(dotsSpec);
    if (!printStr || !ascii) continue;

    const dedupeKey = `${scope}::${printStr}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const inlineComment = parts.slice(idx + 3).join(' ').replace(/^#\s*/, '').trim();
    rules.push({
      id: `lib-${Date.now()}-${rules.length}`,
      print: printStr,
      scope,
      dotsInput: dotsSpec,
      ascii,
      note: inlineComment || `${opcode} rule`
    });
  }

  const lowerName = (detectedName + ' ' + fileName).toLowerCase();
  let category: TableCategory = 'english';
  if (lowerName.includes('ur') || lowerName.includes('urdu') || lowerName.includes('ar') || lowerName.includes('he')) {
    category = 'middle-east';
  } else if (lowerName.includes('hi') || lowerName.includes('ta') || lowerName.includes('bn') || lowerName.includes('ja') || lowerName.includes('ko') || lowerName.includes('zh')) {
    category = 'asian';
  } else if (lowerName.includes('es') || lowerName.includes('fr') || lowerName.includes('de') || lowerName.includes('it') || lowerName.includes('pt') || lowerName.includes('ru') || lowerName.includes('nl')) {
    category = 'european';
  } else if (lowerName.includes('math') || lowerName.includes('nemeth') || lowerName.includes('music') || lowerName.includes('comp')) {
    category = 'technical';
  }

  const table = createCustomTable({
    name: detectedName,
    language: detectedLang,
    grade: fileName.endsWith('.utb') ? 'Grade 1 (Imported)' : 'Custom Liblouis',
    category,
    description: `Imported Liblouis table from ${fileName} with ${rules.length} active rules.`,
    baseTableId: defaultBaseTableId,
    rules
  });

  return { table, importedRuleCount: rules.length, format: 'liblouis' };
}

export function exportTableAsLiblouis(
  meta: {
    id: string;
    name: string;
    language: string;
    grade: string;
    description: string;
    baseTableId?: BuiltInLiblouisTableId | 'none';
  },
  customRules: CustomBrailleRule[],
  baseChartEntries: Array<{ print: string; ascii: string; note?: string }> = []
): string {
  const lines: string[] = [
    `# Exported from SBraille v1.0 — Made with love and care by Shahid Sohail Zafar.`,
    `#-display-name: ${meta.name}`,
    `#-language: ${meta.language}`,
    `#-grade: ${meta.grade}`,
    `# Description: ${meta.description}`,
    ''
  ];

  if (customRules.length > 0) {
    lines.push('# === Customised & User-Added Rules ===');
    for (const r of customRules) {
      const opcode =
        r.scope === 'word'
          ? 'word'
          : r.scope === 'prefix'
          ? 'begword'
          : r.scope === 'suffix'
          ? 'endword'
          : r.print.length === 1
          ? 'sign'
          : 'always';
      const dots = asciiToLiblouisDotString(r.ascii);
      const comment = r.note ? ` # ${r.note}` : '';
      lines.push(`${opcode} ${escapeLiblouisToken(r.print)} ${dots}${comment}`);
    }
    lines.push('');
  }

  if (baseChartEntries.length > 0) {
    lines.push('# === Base Table Reference Rules ===');
    const seen = new Set<string>(customRules.map(r => r.print));
    for (const entry of baseChartEntries) {
      if (!entry.print || !entry.ascii || seen.has(entry.print)) continue;
      seen.add(entry.print);
      const opcode = entry.print.length === 1 ? 'sign' : entry.print.includes(' ') ? 'always' : 'word';
      const dots = asciiToLiblouisDotString(entry.ascii);
      const comment = entry.note ? ` # ${entry.note}` : '';
      lines.push(`${opcode} ${escapeLiblouisToken(entry.print)} ${dots}${comment}`);
    }
  }

  return lines.join('\n') + '\n';
}

export function exportTableAsJson(
  meta: {
    id: string;
    name: string;
    language: string;
    grade: string;
    category: TableCategory;
    description: string;
    baseTableId?: BuiltInLiblouisTableId | 'none';
  },
  rules: CustomBrailleRule[]
): string {
  return JSON.stringify(
    {
      format: 'sbraille-table-v1',
      exportedAt: new Date().toISOString(),
      name: meta.name,
      language: meta.language,
      grade: meta.grade,
      category: meta.category,
      description: meta.description,
      baseTableId: meta.baseTableId || (meta.id.startsWith('custom-') ? 'none' : meta.id),
      rules
    },
    null,
    2
  );
}
