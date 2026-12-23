/**
 * Multi-format Document Importer & Exporter for SBraille v1.0.
 * Supports: .brf, .brl, .bra, .pef, .docx, .doc, .pdf, .rtf, .odt, .epub, .html, .htm, .md, .txt, .csv, .json
 * Works 100% client-side (offline-capable) with granular progress reporting for UI & screen readers.
 */

import JSZip from 'jszip';
import { FormattedBook, PageLayoutSettings } from '../types/braille';
import { asciiCharToMask } from './brailleCore';

export interface FileProgressInfo {
  percent: number;
  stage: string;
  detail?: string;
}

export type ProgressCallback = (info: FileProgressInfo) => void;

export interface ImportedDocumentResult {
  kind: 'braille' | 'print';
  content: string;
  formatLabel: string;
  pageCountHint?: number;
}

export type ExportFormatId =
  | 'brf-formatted'
  | 'brf-unformatted'
  | 'brl'
  | 'pef'
  | 'txt-braille'
  | 'txt-braille-unformatted'
  | 'docx'
  | 'doc'
  | 'pdf'
  | 'pdf-proofread'
  | 'rtf'
  | 'odt'
  | 'html'
  | 'md'
  | 'txt-print';

export type DocumentContentVariant = 'print' | 'braille';

export interface ProofreadPdfOptions {
  /** 'interline-and-overlay': vector 6-dot Braille + cell-aligned print char beneath + full back-translated line above; 'direct-overlay': SimBraille print char overlaid directly onto 6-dot cells + full print line above */
  overlayMode: 'interline-and-overlay' | 'direct-overlay';
  /** Show faint silver unraised dot sockets so sighted editors can verify exact dot coordinates (1-6) */
  showEmptySockets: boolean;
  /** Show line numbers, cell column ruler, and dashed left binding margin guide */
  showLineNumbersAndMargin: boolean;
}

export interface ExportDocumentPayload {
  book: FormattedBook;
  documentTitle: string;
  printText: string;
  tableName: string;
  settings?: PageLayoutSettings;
  variant: DocumentContentVariant;
  proofreadOptions?: ProofreadPdfOptions;
  /** Optional user-entered filename (with or without extension) from the export naming prompt */
  customFilename?: string;
}

export interface ExportedFileResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

export const SUPPORTED_IMPORT_ACCEPT =
  '.brf,.brl,.bra,.pef,.docx,.doc,.pdf,.rtf,.odt,.epub,.html,.htm,.md,.txt,.csv,.json';

export const SUPPORTED_IMPORT_SUMMARY =
  '.brf, .brl, .bra, .pef, .docx, .doc, .pdf, .rtf, .odt, .epub, .html, .md, .txt';

const yieldFrame = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

function hasRtlScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF]/.test(text);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cleanFileBaseName(title: string): string {
  const cleaned = title.trim().replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || 'SBraille_Document';
}

export function getExportFileExtension(format: ExportFormatId): string {
  switch (format) {
    case 'brf-formatted':
    case 'brf-unformatted':
      return '.brf';
    case 'brl':
      return '.brl';
    case 'pef':
      return '.pef';
    case 'txt-braille':
    case 'txt-braille-unformatted':
    case 'txt-print':
      return '.txt';
    case 'docx':
      return '.docx';
    case 'doc':
      return '.doc';
    case 'pdf':
    case 'pdf-proofread':
      return '.pdf';
    case 'rtf':
      return '.rtf';
    case 'odt':
      return '.odt';
    case 'html':
      return '.html';
    case 'md':
      return '.md';
    default:
      return '.txt';
  }
}

export function getDefaultExportBaseName(
  format: ExportFormatId,
  documentTitle: string,
  variant: DocumentContentVariant
): string {
  const base = cleanFileBaseName(documentTitle);
  const variantSuffix = variant === 'braille' ? '_braille' : '';
  switch (format) {
    case 'brf-unformatted':
      return `${base}_unformatted`;
    case 'txt-braille':
      return `${base}_braille_dots`;
    case 'txt-braille-unformatted':
      return `${base}_braille_dots_unformatted`;
    case 'pdf-proofread':
      return `${base}_braille_proofread`;
    case 'txt-print':
      return `${base}_print`;
    case 'docx':
    case 'doc':
    case 'pdf':
    case 'rtf':
    case 'odt':
    case 'html':
    case 'md':
      return `${base}${variantSuffix}`;
    default:
      return base;
  }
}

export function sanitizeExportFilename(rawName: string, extension: string): string {
  const ext = extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
  let cleaned = (rawName || '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .trim();

  if (cleaned.toLowerCase().endsWith(ext)) {
    cleaned = cleaned.slice(0, -ext.length).trim();
  }
  cleaned = cleaned.replace(/^\.+|\.+$/g, '').trim();
  if (!cleaned) {
    cleaned = 'SBraille_Document';
  }
  return `${cleaned}${ext}`;
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function detectMostlyBrailleText(text: string): boolean {
  const sample = text.slice(0, 4000).replace(/\s+/g, '');
  if (!sample) return false;
  let unicodeBrailleCount = 0;
  for (const ch of sample) {
    const code = ch.charCodeAt(0);
    if (code >= 0x2800 && code <= 0x28FF) {
      unicodeBrailleCount++;
    }
  }
  return unicodeBrailleCount / sample.length >= 0.45;
}

// ============================================================================
// IMPORT PARSERS
// ============================================================================

function parsePefXml(xmlText: string): { content: string; pageCount: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const pages = Array.from(doc.getElementsByTagNameNS('*', 'page'));

  if (pages.length === 0) {
    const rows = Array.from(doc.getElementsByTagNameNS('*', 'row')).map((r) => r.textContent || '');
    return { content: rows.join('\n'), pageCount: Math.max(1, rows.length > 0 ? 1 : 0) };
  }

  const pageStrings = pages.map((page) => {
    const rows = Array.from(page.getElementsByTagNameNS('*', 'row')).map((r) => r.textContent || '');
    return rows.join('\n');
  });

  return {
    content: pageStrings.join('\n\x0C\n'),
    pageCount: pages.length
  };
}

function extractTextFromHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove non-visible elements
  doc.querySelectorAll('script, style, noscript, svg, template, head').forEach((el) => el.remove());

  const blockTags = new Set([
    'P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER'
  ]);

  const chunks: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const val = node.textContent || '';
      if (val) chunks.push(val);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'BR') {
      chunks.push('\n');
      return;
    }
    if (tag === 'HR') {
      chunks.push('\n\n');
      return;
    }

    const isBlock = blockTags.has(tag);
    if (isBlock && chunks.length > 0 && !chunks[chunks.length - 1].endsWith('\n')) {
      chunks.push('\n');
    }

    el.childNodes.forEach(walk);

    if (tag === 'TD' || tag === 'TH') {
      chunks.push('\t');
    } else if (isBlock) {
      chunks.push('\n');
    }
  };

  if (doc.body) {
    walk(doc.body);
  }

  return normalizeNewlines(chunks.join(''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseRtfToText(rtf: string): string {
  let out = '';
  let i = 0;
  const len = rtf.length;
  let ucCount = 1;
  const skipDestinations = new Set([
    'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object', 'header', 'footer',
    'headerl', 'headerr', 'headerf', 'footerl', 'footerr', 'footerf', 'listtable',
    'listoverridetable', 'revtbl', 'rsidtbl', 'mmathPr', 'themedata', 'colorschememapping',
    'latentstyles', 'datastore', 'xmlnstbl', 'generator'
  ]);

  const groupStack: Array<{ uc: number; skip: boolean }> = [];
  let skip = false;

  const cp1252Extras: Record<number, string> = {
    0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡',
    0x88: 'ˆ', 0x89: '‰', 0x8A: 'Š', 0x8B: '‹', 0x8C: 'Œ', 0x8E: 'Ž',
    0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—',
    0x98: '˜', 0x99: '™', 0x9A: 'š', 0x9B: '›', 0x9C: 'œ', 0x9E: 'ž', 0x9F: 'Ÿ'
  };

  while (i < len) {
    const ch = rtf[i];

    if (ch === '{') {
      groupStack.push({ uc: ucCount, skip });
      i++;
      continue;
    }
    if (ch === '}') {
      const prev = groupStack.pop();
      if (prev) {
        ucCount = prev.uc;
        skip = prev.skip;
      }
      i++;
      continue;
    }
    if (ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    if (ch === '\\') {
      i++;
      if (i >= len) break;
      const next = rtf[i];

      if (next === '*' ) {
        skip = true;
        i++;
        continue;
      }
      if (next === '\\' || next === '{' || next === '}') {
        if (!skip) out += next;
        i++;
        continue;
      }
      if (next === '~') {
        if (!skip) out += ' ';
        i++;
        continue;
      }
      if (next === '_' || next === '-') {
        if (!skip) out += '-';
        i++;
        continue;
      }
      if (next === '\r' || next === '\n') {
        if (!skip) out += '\n';
        i++;
        continue;
      }
      if (next === '\'') {
        const hex = rtf.slice(i + 1, i + 3);
        const code = parseInt(hex, 16);
        if (!Number.isNaN(code) && !skip) {
          out += cp1252Extras[code] ?? String.fromCharCode(code);
        }
        i += 3;
        continue;
      }

      // Control word
      const wordStart = i;
      while (i < len && /[a-zA-Z]/.test(rtf[i])) i++;
      const word = rtf.slice(wordStart, i);

      let paramStr = '';
      if (i < len && (rtf[i] === '-' || /[0-9]/.test(rtf[i]))) {
        const pStart = i;
        if (rtf[i] === '-') i++;
        while (i < len && /[0-9]/.test(rtf[i])) i++;
        paramStr = rtf.slice(pStart, i);
      }
      // Consume optional single space delimiter after control word
      if (i < len && rtf[i] === ' ') i++;

      if (skipDestinations.has(word)) {
        skip = true;
        continue;
      }

      if (word === 'uc' && paramStr) {
        ucCount = Math.max(0, parseInt(paramStr, 10) || 1);
        continue;
      }

      if (skip) continue;

      if (word === 'u' && paramStr) {
        let codePoint = parseInt(paramStr, 10);
        if (!Number.isNaN(codePoint)) {
          if (codePoint < 0) codePoint += 65536;
          out += String.fromCharCode(codePoint);
          // Skip ucCount replacement characters/escapes
          let toSkip = ucCount;
          while (toSkip > 0 && i < len) {
            if (rtf[i] === '\\' && rtf[i + 1] === '\'') {
              i += 4;
            } else if (rtf[i] === '{' || rtf[i] === '}') {
              break;
            } else {
              i++;
            }
            toSkip--;
          }
        }
      } else if (word === 'par' || word === 'line' || word === 'page') {
        out += '\n';
      } else if (word === 'tab') {
        out += '\t';
      } else if (word === 'emdash') {
        out += '—';
      } else if (word === 'endash') {
        out += '–';
      } else if (word === 'lquote') {
        out += '‘';
      } else if (word === 'rquote') {
        out += '’';
      } else if (word === 'ldblquote') {
        out += '“';
      } else if (word === 'rdblquote') {
        out += '”';
      } else if (word === 'bullet') {
        out += '•';
      }
      continue;
    }

    if (!skip) out += ch;
    i++;
  }

  return normalizeNewlines(out).replace(/\n{3,}/g, '\n\n').trim();
}

async function parseDocxArrayBuffer(
  buffer: ArrayBuffer,
  onProgress: ProgressCallback
): Promise<{ content: string; pageCountHint?: number }> {
  onProgress({ percent: 25, stage: 'Unpacking Word (.docx) archive...' });
  await yieldFrame();

  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('This .docx file does not contain a valid word/document.xml body.');
  }

  onProgress({ percent: 55, stage: 'Reading Word document XML...' });
  await yieldFrame();

  const xmlText = await docFile.async('string');

  onProgress({ percent: 75, stage: 'Extracting paragraphs and text...' });
  await yieldFrame();

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const body = doc.getElementsByTagNameNS('*', 'body')[0] || doc.documentElement;

  const paragraphs: string[] = [];
  let pageBreaks = 1;

  const extractParagraph = (pEl: Element): string => {
    let text = '';
    const walk = (node: Node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as Element;
      const local = el.localName;
      if (local === 't') {
        text += el.textContent || '';
        return;
      }
      if (local === 'tab') {
        text += '\t';
        return;
      }
      if (local === 'br' || local === 'cr') {
        const brType = el.getAttribute('w:type') || el.getAttribute('type');
        if (brType === 'page') {
          pageBreaks++;
          text += '\n';
        } else {
          text += '\n';
        }
        return;
      }
      if (local === 'delText' || local === 'instrText') return;
      el.childNodes.forEach(walk);
    };
    pEl.childNodes.forEach(walk);
    return text;
  };

  const pNodes = Array.from(body.getElementsByTagNameNS('*', 'p'));
  for (const p of pNodes) {
    paragraphs.push(extractParagraph(p));
  }

  return {
    content: normalizeNewlines(paragraphs.join('\n')).replace(/\n{3,}/g, '\n\n').trim(),
    pageCountHint: pageBreaks
  };
}

async function parseOdtArrayBuffer(
  buffer: ArrayBuffer,
  onProgress: ProgressCallback
): Promise<string> {
  onProgress({ percent: 25, stage: 'Unpacking OpenDocument (.odt) archive...' });
  await yieldFrame();

  const zip = await JSZip.loadAsync(buffer);
  const contentFile = zip.file('content.xml');
  if (!contentFile) {
    throw new Error('This .odt file does not contain content.xml.');
  }

  onProgress({ percent: 60, stage: 'Extracting OpenDocument text...' });
  await yieldFrame();

  const xmlText = await contentFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const body = doc.getElementsByTagNameNS('*', 'text')[0] || doc.documentElement;

  const lines: string[] = [];
  const walkBlock = (el: Element): string => {
    let text = '';
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent || '';
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const child = node as Element;
      const local = child.localName;
      if (local === 's') {
        const count = parseInt(child.getAttribute('text:c') || child.getAttribute('c') || '1', 10) || 1;
        text += ' '.repeat(count);
        return;
      }
      if (local === 'tab') {
        text += '\t';
        return;
      }
      if (local === 'line-break') {
        text += '\n';
        return;
      }
      child.childNodes.forEach(walk);
    };
    el.childNodes.forEach(walk);
    return text;
  };

  const elements = Array.from(body.getElementsByTagName('*'));
  for (const el of elements) {
    if (el.localName === 'p' || el.localName === 'h') {
      lines.push(walkBlock(el));
    }
  }

  return normalizeNewlines(lines.join('\n')).replace(/\n{3,}/g, '\n\n').trim();
}

async function parseEpubArrayBuffer(
  buffer: ArrayBuffer,
  onProgress: ProgressCallback
): Promise<{ content: string; chapterCount: number }> {
  onProgress({ percent: 15, stage: 'Opening EPUB eBook archive...' });
  await yieldFrame();

  const zip = await JSZip.loadAsync(buffer);
  const parser = new DOMParser();

  // Locate OPF via META-INF/container.xml
  let opfPath = '';
  const containerFile = zip.file('META-INF/container.xml');
  if (containerFile) {
    const containerXml = await containerFile.async('string');
    const containerDoc = parser.parseFromString(containerXml, 'application/xml');
    const rootfile = containerDoc.getElementsByTagNameNS('*', 'rootfile')[0];
    opfPath = rootfile?.getAttribute('full-path') || '';
  }

  const chapterPaths: string[] = [];
  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath)!.async('string');
    const opfDoc = parser.parseFromString(opfXml, 'application/xml');
    const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';

    const manifestMap = new Map<string, string>();
    Array.from(opfDoc.getElementsByTagNameNS('*', 'item')).forEach((item) => {
      const id = item.getAttribute('id');
      const href = item.getAttribute('href');
      if (id && href) manifestMap.set(id, href);
    });

    Array.from(opfDoc.getElementsByTagNameNS('*', 'itemref')).forEach((ref) => {
      const idref = ref.getAttribute('idref');
      if (idref && manifestMap.has(idref)) {
        const href = decodeURIComponent(manifestMap.get(idref)!);
        chapterPaths.push(opfDir + href);
      }
    });
  }

  if (chapterPaths.length === 0) {
    zip.forEach((relativePath, file) => {
      if (!file.dir && /\.(xhtml|html|htm)$/i.test(relativePath)) {
        chapterPaths.push(relativePath);
      }
    });
    chapterPaths.sort();
  }

  const sections: string[] = [];
  const total = Math.max(1, chapterPaths.length);

  for (let idx = 0; idx < chapterPaths.length; idx++) {
    const path = chapterPaths[idx];
    const pct = 20 + Math.round(((idx + 1) / total) * 70);
    onProgress({
      percent: pct,
      stage: `Reading EPUB chapter ${idx + 1} of ${total}...`
    });
    if (idx % 2 === 0) await yieldFrame();

    const entry = zip.file(path);
    if (!entry) continue;
    const html = await entry.async('string');
    const text = extractTextFromHtml(html);
    if (text) sections.push(text);
  }

  return {
    content: sections.join('\n\n'),
    chapterCount: sections.length
  };
}

/**
 * Parses a legacy Microsoft Word (.doc) file.
 * Handles:
 *  - .docx renamed as .doc (ZIP magic)
 *  - .rtf renamed as .doc ({\rtf)
 *  - Word HTML / MHTML saved as .doc
 *  - Binary OLE2 Compound File (.doc) via FIB + PlcPcd piece table extraction (supports UTF-16LE Urdu/Arabic & CP1252!)
 */
async function parseLegacyDocArrayBuffer(
  buffer: ArrayBuffer,
  onProgress: ProgressCallback
): Promise<string> {
  const bytes = new Uint8Array(buffer);

  // 1. ZIP signature (DOCX saved with .doc extension)
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const docx = await parseDocxArrayBuffer(buffer, onProgress);
    return docx.content;
  }

  // Peek first 512 bytes as ASCII
  const headerStr = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(512, bytes.length)));

  // 2. RTF saved with .doc extension
  if (headerStr.trimStart().startsWith('{\\rtf')) {
    onProgress({ percent: 55, stage: 'Decoding Rich Text inside .doc file...' });
    await yieldFrame();
    return parseRtfToText(new TextDecoder('latin1').decode(bytes));
  }

  // 3. HTML / Word HTML saved with .doc extension
  if (/<html|<!doctype|<o:documentproperties|<w:worddocument/i.test(headerStr)) {
    onProgress({ percent: 55, stage: 'Extracting Word HTML document...' });
    await yieldFrame();
    const htmlStr = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return extractTextFromHtml(htmlStr);
  }

  // 4. Binary OLE2 Compound File (.doc)
  const isOle2 =
    bytes.length >= 512 &&
    bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 && bytes[5] === 0xb1 && bytes[6] === 0x1a && bytes[7] === 0xe1;

  if (isOle2) {
    onProgress({ percent: 40, stage: 'Parsing binary Word 97–2003 (.doc) compound streams...' });
    await yieldFrame();
    const extracted = extractTextFromOle2Doc(buffer);
    if (extracted && extracted.trim().length > 0) {
      return extracted;
    }
  }

  // Fallback UTF-8 / UTF-16LE clean text recovery
  onProgress({ percent: 70, stage: 'Recovering readable text from .doc file...' });
  await yieldFrame();
  return fallbackRecoverBinaryDocText(bytes);
}

function extractTextFromOle2Doc(buffer: ArrayBuffer): string {
  try {
    const dv = new DataView(buffer);
    const bytes = new Uint8Array(buffer);

    const sectorShift = dv.getUint16(30, true);
    const miniSectorShift = dv.getUint16(32, true);
    const sectorSize = 1 << sectorShift; // usually 512 or 4096
    const miniSectorSize = 1 << miniSectorShift; // usually 64
    const firstDirSector = dv.getUint32(48, true);
    const miniStreamCutoff = dv.getUint32(56, true);
    const firstMiniFatSector = dv.getUint32(60, true);
    const firstDifatSector = dv.getUint32(68, true);
    const numDifatSectors = dv.getUint32(72, true);

    const ENDOFCHAIN = 0xfffffffe;
    const FREESECT = 0xffffffff;

    const sectorOffset = (sec: number) => (sec + 1) * sectorSize;

    // Collect FAT sector indices from header DIFAT (109 entries at offset 76) + extended DIFAT
    const fatSectors: number[] = [];
    for (let i = 0; i < 109; i++) {
      const s = dv.getUint32(76 + i * 4, true);
      if (s !== FREESECT && s !== ENDOFCHAIN) fatSectors.push(s);
    }
    let difatSec = firstDifatSector;
    let difatCount = 0;
    while (difatSec !== ENDOFCHAIN && difatSec !== FREESECT && difatCount < numDifatSectors && difatCount < 256) {
      const off = sectorOffset(difatSec);
      if (off + sectorSize > bytes.length) break;
      const entriesPerSec = sectorSize / 4 - 1;
      for (let i = 0; i < entriesPerSec; i++) {
        const s = dv.getUint32(off + i * 4, true);
        if (s !== FREESECT && s !== ENDOFCHAIN) fatSectors.push(s);
      }
      difatSec = dv.getUint32(off + entriesPerSec * 4, true);
      difatCount++;
    }

    // Build FAT array
    const fat: number[] = [];
    for (const fSec of fatSectors) {
      const off = sectorOffset(fSec);
      if (off + sectorSize > bytes.length) continue;
      for (let i = 0; i < sectorSize; i += 4) {
        fat.push(dv.getUint32(off + i, true));
      }
    }

    const readChain = (startSec: number, maxSize?: number): Uint8Array => {
      const chunks: Uint8Array[] = [];
      let cur = startSec;
      let total = 0;
      const visited = new Set<number>();
      while (cur !== ENDOFCHAIN && cur !== FREESECT && cur < fat.length && !visited.has(cur)) {
        visited.add(cur);
        const off = sectorOffset(cur);
        if (off >= bytes.length) break;
        const end = Math.min(off + sectorSize, bytes.length);
        chunks.push(bytes.subarray(off, end));
        total += end - off;
        if (maxSize !== undefined && total >= maxSize) break;
        cur = fat[cur];
      }
      const outLen = maxSize !== undefined ? Math.min(total, maxSize) : total;
      const out = new Uint8Array(outLen);
      let pos = 0;
      for (const c of chunks) {
        const copyLen = Math.min(c.length, outLen - pos);
        out.set(c.subarray(0, copyLen), pos);
        pos += copyLen;
        if (pos >= outLen) break;
      }
      return out;
    };

    // Read Directory Stream
    const dirBytes = readChain(firstDirSector);
    const dirDv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);

    interface DirEntry {
      name: string;
      type: number;
      startSec: number;
      size: number;
    }

    const entries: DirEntry[] = [];
    for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
      const nameLen = dirDv.getUint16(off + 64, true);
      const type = dirBytes[off + 66];
      if (type === 0 || nameLen < 2 || nameLen > 64) continue;
      let name = '';
      for (let j = 0; j < nameLen - 2; j += 2) {
        name += String.fromCharCode(dirDv.getUint16(off + j, true));
      }
      const startSec = dirDv.getUint32(off + 116, true);
      const size = dirDv.getUint32(off + 120, true);
      entries.push({ name, type, startSec, size });
    }

    // MiniFAT & Root MiniStream (in case a table stream is < 4096 bytes)
    const rootEntry = entries.find((e) => e.type === 5);
    const miniStream = rootEntry && rootEntry.startSec !== ENDOFCHAIN
      ? readChain(rootEntry.startSec, rootEntry.size)
      : new Uint8Array(0);
    const miniFatBytes = firstMiniFatSector !== ENDOFCHAIN && firstMiniFatSector !== FREESECT
      ? readChain(firstMiniFatSector)
      : new Uint8Array(0);
    const miniFat: number[] = [];
    if (miniFatBytes.length >= 4) {
      const mDv = new DataView(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength);
      for (let i = 0; i + 4 <= miniFatBytes.length; i += 4) {
        miniFat.push(mDv.getUint32(i, true));
      }
    }

    const readStream = (entry: DirEntry): Uint8Array => {
      if (entry.size < miniStreamCutoff && miniStream.length > 0 && miniFat.length > 0) {
        const out = new Uint8Array(entry.size);
        let pos = 0;
        let cur = entry.startSec;
        const visited = new Set<number>();
        while (cur !== ENDOFCHAIN && cur !== FREESECT && pos < entry.size && !visited.has(cur)) {
          visited.add(cur);
          const off = cur * miniSectorSize;
          if (off >= miniStream.length) break;
          const copyLen = Math.min(miniSectorSize, entry.size - pos, miniStream.length - off);
          out.set(miniStream.subarray(off, off + copyLen), pos);
          pos += copyLen;
          cur = cur < miniFat.length ? miniFat[cur] : ENDOFCHAIN;
        }
        return out;
      }
      return readChain(entry.startSec, entry.size);
    };

    const wordDocEntry = entries.find((e) => e.name === 'WordDocument');
    if (!wordDocEntry) return '';
    const wordDoc = readStream(wordDocEntry);
    if (wordDoc.length < 0x1B0) return '';

    const wDv = new DataView(wordDoc.buffer, wordDoc.byteOffset, wordDoc.byteLength);
    const flags = wDv.getUint16(0x000A, true);
    const use1Table = (flags & 0x0200) !== 0;
    const tableName = use1Table ? '1Table' : '0Table';
    const tableEntry = entries.find((e) => e.name === tableName) || entries.find((e) => e.name === '1Table' || e.name === '0Table');
    if (!tableEntry) return '';

    const tableStream = readStream(tableEntry);
    const fcClx = wDv.getUint32(0x01A2, true);
    const lcbClx = wDv.getUint32(0x01A6, true);
    if (fcClx + lcbClx > tableStream.length || lcbClx < 5) return '';

    const clx = tableStream.subarray(fcClx, fcClx + lcbClx);
    const clxDv = new DataView(clx.buffer, clx.byteOffset, clx.byteLength);

    // Skip optional Prc entries (clxt === 0x01) until Pcdt (clxt === 0x02)
    let pos = 0;
    while (pos < clx.length && clx[pos] === 0x01) {
      if (pos + 3 > clx.length) break;
      const cbGrpprl = clxDv.getInt16(pos + 1, true);
      pos += 3 + Math.max(0, cbGrpprl);
    }

    if (pos + 5 > clx.length || clx[pos] !== 0x02) return '';
    const lcbPlcPcd = clxDv.getUint32(pos + 1, true);
    const plcStart = pos + 5;
    if (plcStart + lcbPlcPcd > clx.length) return '';

    // Number of pieces n satisfies: 4*(n+1) + 8*n = lcbPlcPcd => 12*n + 4 = lcbPlcPcd
    const pieceCount = Math.floor((lcbPlcPcd - 4) / 12);
    if (pieceCount <= 0) return '';

    const cpArrayOffset = plcStart;
    const pcdArrayOffset = plcStart + (pieceCount + 1) * 4;

    const piecesText: string[] = [];
    const utf16Decoder = new TextDecoder('utf-16le', { fatal: false });

    for (let p = 0; p < pieceCount; p++) {
      const cpStart = clxDv.getUint32(cpArrayOffset + p * 4, true);
      const cpEnd = clxDv.getUint32(cpArrayOffset + (p + 1) * 4, true);
      const charCount = cpEnd - cpStart;
      if (charCount <= 0 || charCount > 5_000_000) continue;

      const pcdOff = pcdArrayOffset + p * 8;
      const fcRaw = clxDv.getUint32(pcdOff + 2, true);
      const isCompressedAnsi = (fcRaw & 0x40000000) !== 0;

      if (isCompressedAnsi) {
        const byteOffset = (fcRaw & 0x3fffffff) >> 1;
        const slice = wordDoc.subarray(byteOffset, Math.min(byteOffset + charCount, wordDoc.length));
        let s = '';
        for (let k = 0; k < slice.length; k++) {
          s += String.fromCharCode(slice[k]);
        }
        piecesText.push(s);
      } else {
        const byteOffset = fcRaw & 0x3fffffff;
        const byteLen = charCount * 2;
        const slice = wordDoc.subarray(byteOffset, Math.min(byteOffset + byteLen, wordDoc.length));
        piecesText.push(utf16Decoder.decode(slice));
      }
    }

    // Clean Word special control characters (0x0D = paragraph, 0x0B = soft break, 0x07 = table cell, 0x13..0x15 = field codes)
    let raw = piecesText.join('');
    // Strip embedded Word field instructions (\x13 ... \x14 visible \x15)
    raw = raw.replace(/\x13[^\x14\x15]*\x14([^\x15]*)\x15/g, '$1');
    raw = raw.replace(/\x13[^\x15]*\x15/g, '');
    raw = raw
      .replace(/\r/g, '\n')
      .replace(/\x0b/g, '\n')
      .replace(/\x0c/g, '\n\n')
      .replace(/\x07/g, '\t')
      .replace(/[\x00-\x08\x0e-\x1f]/g, '')
      .replace(/\t+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return raw;
  } catch {
    return '';
  }
}

function fallbackRecoverBinaryDocText(bytes: Uint8Array): string {
  // Attempt UTF-16LE runs first (captures Urdu/Arabic/Unicode text in binary .doc files)
  const utf16 = new TextDecoder('utf-16le', { fatal: false }).decode(bytes);
  const unicodeRuns = utf16.match(/[\u0020-\u007E\u0600-\u06FF\u0750-\u077F\u0900-\u097F\n\r\t]{8,}/g) || [];
  const filteredRuns = unicodeRuns
    .map((r) => r.trim())
    .filter((r) => /[a-zA-Z\u0600-\u06FF\u0900-\u097F]{3,}/.test(r) && !/Microsoft Word|Normal\.dot|Times New Roman|Calibri|Cambria|Root Entry|WordDocument/i.test(r));

  if (filteredRuns.length > 0) {
    return normalizeNewlines(filteredRuns.join('\n')).replace(/\n{3,}/g, '\n\n').trim();
  }

  const latin = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return normalizeNewlines(latin.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, '')).trim();
}

async function parsePdfArrayBuffer(
  buffer: ArrayBuffer,
  onProgress: ProgressCallback
): Promise<{ content: string; pageCount: number }> {
  onProgress({ percent: 15, stage: 'Loading PDF reader engine...' });
  await yieldFrame();

  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  onProgress({ percent: 25, stage: 'Opening PDF document...' });
  await yieldFrame();

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const pct = 28 + Math.round((pageNum / Math.max(1, totalPages)) * 64);
    onProgress({
      percent: pct,
      stage: `Extracting PDF page ${pageNum} of ${totalPages}...`,
      detail: `${totalPages} ${totalPages === 1 ? 'page' : 'pages'} total`
    });
    await yieldFrame();

    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    let lastY: number | null = null;
    let lineText = '';
    const lines: string[] = [];

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const transform = item.transform as number[] | undefined;
      const y: number | null = transform ? Math.round(transform[5]) : lastY;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (lineText.trim()) lines.push(lineText.trim());
        lineText = str;
      } else {
        if (lineText && str && !lineText.endsWith(' ') && !str.startsWith(' ')) {
          lineText += ' ';
        }
        lineText += str;
      }

      if (item.hasEOL) {
        if (lineText.trim()) lines.push(lineText.trim());
        lineText = '';
        lastY = null;
      } else {
        lastY = y;
      }
    }

    if (lineText.trim()) lines.push(lineText.trim());
    pageTexts.push(lines.join('\n'));
  }

  return {
    content: pageTexts.filter(Boolean).join('\n\n'),
    pageCount: totalPages
  };
}

/**
 * Main multi-format importer with live progress updates.
 */
export async function importDocumentFile(
  file: File,
  onProgress: ProgressCallback
): Promise<ImportedDocumentResult> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  onProgress({
    percent: 5,
    stage: `Reading ${file.name}...`,
    detail: `${(file.size / 1024).toFixed(1)} KB`
  });

  // Start reading from the File reference immediately (synchronously in the selection tick)
  // BEFORE awaiting yieldFrame(), so browser/OS file input cleanup never invalidates the File blob.
  const readAsArrayBufferWithProgress = async (): Promise<ArrayBuffer> => {
    const readerPromise = new Promise<ArrayBuffer>((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            const pct = Math.min(20, 5 + Math.round((ev.loaded / ev.total) * 15));
            onProgress({ percent: pct, stage: `Reading ${file.name}...` });
          }
        };
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(new Error(`Unable to read file ${file.name}`));
        reader.readAsArrayBuffer(file);
      } catch (err) {
        reject(err);
      }
    });
    try {
      const [buf] = await Promise.all([readerPromise, yieldFrame()]);
      return buf;
    } catch {
      if (typeof file.arrayBuffer === 'function') {
        return await file.arrayBuffer();
      }
      throw new Error(`Unable to read file ${file.name}`);
    }
  };

  const readAsTextWithProgress = async (): Promise<string> => {
    const readerPromise = new Promise<string>((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            const pct = Math.min(40, 5 + Math.round((ev.loaded / ev.total) * 35));
            onProgress({ percent: pct, stage: `Reading ${file.name}...` });
          }
        };
        reader.onload = () => resolve((reader.result as string) || '');
        reader.onerror = () => reject(new Error(`Unable to read file ${file.name}`));
        reader.readAsText(file, 'utf-8');
      } catch (err) {
        reject(err);
      }
    });
    try {
      const [txt] = await Promise.all([readerPromise, yieldFrame()]);
      return txt.replace(/^\uFEFF/, '');
    } catch {
      if (typeof file.text === 'function') {
        const txt = await file.text();
        return txt.replace(/^\uFEFF/, '');
      }
      throw new Error(`Unable to read file ${file.name}`);
    }
  };

  // 1. Braille Embosser Files (.brf, .brl, .bra)
  if (ext === 'brf' || ext === 'brl' || ext === 'bra') {
    const text = await readAsTextWithProgress();
    onProgress({ percent: 85, stage: 'Parsing Braille formatting & page breaks...' });
    await yieldFrame();
    return {
      kind: 'braille',
      content: text,
      formatLabel: `.${ext.toUpperCase()} Braille File`
    };
  }

  // 2. PEF Braille XML (.pef)
  if (ext === 'pef') {
    const xmlText = await readAsTextWithProgress();
    onProgress({ percent: 70, stage: 'Parsing Portable Embosser Format (.pef)...' });
    await yieldFrame();
    const parsed = parsePefXml(xmlText);
    return {
      kind: 'braille',
      content: parsed.content,
      formatLabel: 'PEF Braille XML (.pef)',
      pageCountHint: parsed.pageCount
    };
  }

  // 3. Microsoft Word (.docx)
  if (ext === 'docx') {
    const buf = await readAsArrayBufferWithProgress();
    const res = await parseDocxArrayBuffer(buf, onProgress);
    return {
      kind: 'print',
      content: res.content,
      formatLabel: 'Microsoft Word (.docx)',
      pageCountHint: res.pageCountHint
    };
  }

  // 4. Legacy Microsoft Word (.doc)
  if (ext === 'doc') {
    const buf = await readAsArrayBufferWithProgress();
    const text = await parseLegacyDocArrayBuffer(buf, onProgress);
    return {
      kind: 'print',
      content: text,
      formatLabel: 'Microsoft Word (.doc)'
    };
  }

  // 5. PDF Document (.pdf)
  if (ext === 'pdf') {
    const buf = await readAsArrayBufferWithProgress();
    const res = await parsePdfArrayBuffer(buf, onProgress);
    return {
      kind: 'print',
      content: res.content,
      formatLabel: 'PDF Document (.pdf)',
      pageCountHint: res.pageCount
    };
  }

  // 6. Rich Text Format (.rtf)
  if (ext === 'rtf') {
    const buf = await readAsArrayBufferWithProgress();
    onProgress({ percent: 55, stage: 'Decoding Rich Text (.rtf)...' });
    await yieldFrame();
    const rawRtf = new TextDecoder('latin1').decode(new Uint8Array(buf));
    return {
      kind: 'print',
      content: parseRtfToText(rawRtf),
      formatLabel: 'Rich Text Format (.rtf)'
    };
  }

  // 7. OpenDocument Text (.odt)
  if (ext === 'odt') {
    const buf = await readAsArrayBufferWithProgress();
    const text = await parseOdtArrayBuffer(buf, onProgress);
    return {
      kind: 'print',
      content: text,
      formatLabel: 'OpenDocument Text (.odt)'
    };
  }

  // 8. EPUB eBook (.epub)
  if (ext === 'epub') {
    const buf = await readAsArrayBufferWithProgress();
    const res = await parseEpubArrayBuffer(buf, onProgress);
    return {
      kind: 'print',
      content: res.content,
      formatLabel: 'EPUB eBook (.epub)',
      pageCountHint: res.chapterCount
    };
  }

  // 9. HTML Web Page (.html, .htm)
  if (ext === 'html' || ext === 'htm') {
    const html = await readAsTextWithProgress();
    onProgress({ percent: 65, stage: 'Extracting clean text from HTML...' });
    await yieldFrame();
    return {
      kind: 'print',
      content: extractTextFromHtml(html),
      formatLabel: 'HTML Document (.html)'
    };
  }

  // 10. Plain Text / Markdown / CSV / JSON (.txt, .md, .csv, .json, or fallback)
  const text = await readAsTextWithProgress();
  onProgress({ percent: 70, stage: 'Detecting Braille vs Print text...' });
  await yieldFrame();

  if (detectMostlyBrailleText(text)) {
    return {
      kind: 'braille',
      content: text,
      formatLabel: 'Unicode Braille Text'
    };
  }

  return {
    kind: 'print',
    content: normalizeNewlines(text),
    formatLabel: ext === 'md' ? 'Markdown (.md)' : ext === 'csv' ? 'CSV (.csv)' : 'Plain Text (.txt)'
  };
}

// ============================================================================
// EXPORT GENERATORS
// ============================================================================

function resolveContentForDocumentExport(payload: ExportDocumentPayload): {
  text: string;
  isBraille: boolean;
  isRtl: boolean;
  pagesText: string[];
} {
  if (payload.variant === 'braille') {
    const pagesText = payload.book.pages.map((p) => p.unicodeLines.join('\n'));
    return {
      text: payload.book.formattedUnicode,
      isBraille: true,
      isRtl: false,
      pagesText
    };
  }

  const resolvedPrint =
    payload.printText.trim().length > 0
      ? payload.printText
      : payload.book.pages
          .map((p) => p.printLines.join('\n'))
          .join('\n\n');

  const isRtl = hasRtlScript(resolvedPrint);
  return {
    text: resolvedPrint,
    isBraille: false,
    isRtl,
    pagesText: [resolvedPrint]
  };
}

function buildPefXml(payload: ExportDocumentPayload): string {
  const cols = payload.settings?.charsPerLine || 40;
  const rows = payload.settings?.linesPerPage || 25;
  const isoDate = new Date().toISOString().slice(0, 10);

  const pageBlocks = payload.book.pages
    .map((page) => {
      const rowXml = page.unicodeLines
        .map((line) => `          <row>${escapeXml(line)}</row>`)
        .join('\n');
      return `        <page>\n${rowXml}\n        </page>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<pef version="2008-1" xmlns="http://www.daisy.org/ns/2008/pef">
  <head>
    <meta xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:format>application/x-pef+xml</dc:format>
      <dc:identifier>sbraille-${Date.now()}</dc:identifier>
      <dc:title>${escapeXml(payload.documentTitle || 'SBraille Document')}</dc:title>
      <dc:creator>SBraille v1.0</dc:creator>
      <dc:date>${isoDate}</dc:date>
      <dc:description>Exported using ${escapeXml(payload.tableName)}</dc:description>
    </meta>
  </head>
  <body>
    <volume cols="${cols}" rows="${rows}" rowgap="0" duplex="false">
      <section>
${pageBlocks}
      </section>
    </volume>
  </body>
</pef>`;
}

async function buildDocxBlob(
  payload: ExportDocumentPayload,
  onProgress: ProgressCallback
): Promise<Blob> {
  onProgress({ percent: 20, stage: 'Preparing Microsoft Word (.docx) structure...' });
  await yieldFrame();

  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  const fontName = isBraille ? 'Segoe UI Symbol' : isRtl ? 'Jameel Noori Nastaleeq' : 'Calibri';
  const fontSizeHalfPt = isBraille ? '32' : isRtl ? '28' : '24';

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="${fontName}" w:hAnsi="${fontName}" w:cs="${isRtl ? 'Tahoma' : fontName}"/>
        <w:sz w:val="${fontSizeHalfPt}"/>
        <w:szCs w:val="${fontSizeHalfPt}"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>`
  );

  onProgress({ percent: 50, stage: 'Formatting Word paragraphs...' });
  await yieldFrame();

  const makeParagraphXml = (line: string, pageBreakBefore = false): string => {
    const pPrParts: string[] = [];
    if (isRtl) {
      pPrParts.push('<w:bidi/>');
      pPrParts.push('<w:jc w:val="right"/>');
    }
    if (pageBreakBefore) {
      pPrParts.push('<w:pageBreakBefore/>');
    }
    const pPr = pPrParts.length > 0 ? `<w:pPr>${pPrParts.join('')}</w:pPr>` : '';
    const rPr = isRtl ? '<w:rPr><w:rtl/></w:rPr>' : '';
    return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`;
  };

  const paragraphXmlList: string[] = [];
  if (isBraille) {
    pagesText.forEach((pageStr, pIdx) => {
      const lines = pageStr.split('\n');
      lines.forEach((line, lIdx) => {
        paragraphXmlList.push(makeParagraphXml(line, pIdx > 0 && lIdx === 0));
      });
    });
  } else {
    const lines = normalizeNewlines(text).split('\n');
    for (const line of lines) {
      paragraphXmlList.push(makeParagraphXml(line, false));
    }
  }

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphXmlList.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  onProgress({ percent: 80, stage: 'Compressing .docx package...' });
  await yieldFrame();

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE'
  });
}

function buildWordDocHtml(payload: ExportDocumentPayload): string {
  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);
  const dir = isRtl ? 'rtl' : 'ltr';
  const fontFamily = isBraille
    ? "'Segoe UI Symbol', 'Apple Braille', 'DejaVu Sans', monospace"
    : isRtl
    ? "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Tahoma', sans-serif"
    : "'Calibri', 'Segoe UI', Arial, sans-serif";

  const bodyHtml = isBraille
    ? pagesText
        .map(
          (pageStr, idx) =>
            `<div class="braille-page" style="${idx > 0 ? 'page-break-before: always;' : ''}">` +
            pageStr
              .split('\n')
              .map((line) => `<p class="braille-line">${escapeHtml(line) || '&nbsp;'}</p>`)
              .join('\n') +
            '</div>'
        )
        .join('\n')
    : normalizeNewlines(text)
        .split('\n')
        .map((line) => `<p>${escapeHtml(line) || '&nbsp;'}</p>`)
        .join('\n');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40" dir="${dir}">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(payload.documentTitle)}</title>
<style>
  body {
    font-family: ${fontFamily};
    font-size: ${isBraille ? '16pt' : isRtl ? '14pt' : '12pt'};
    line-height: ${isBraille ? '1.6' : isRtl ? '2.0' : '1.55'};
    color: #111111;
    margin: 24mm;
    direction: ${dir};
  }
  p { margin: 0 0 6pt 0; white-space: pre-wrap; }
  .braille-line { font-family: ${fontFamily}; margin: 0 0 2pt 0; letter-spacing: 0.04em; }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function buildRtfContent(payload: ExportDocumentPayload): string {
  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);

  const encodeRtfText = (s: string): string => {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code === 92 || code === 123 || code === 125) {
        out += '\\' + s[i];
      } else if (code === 9) {
        out += '\\tab ';
      } else if (code >= 32 && code <= 126) {
        out += s[i];
      } else {
        const signed = code > 32767 ? code - 65536 : code;
        out += `\\u${signed}?`;
      }
    }
    return out;
  };

  const fontName = isBraille ? 'Segoe UI Symbol' : isRtl ? 'Tahoma' : 'Calibri';
  const fs = isBraille ? 32 : 26;
  const paraDir = isRtl ? '\\rtlpar\\qr ' : '\\ltrpar\\ql ';

  const bodyLines: string[] = [];
  if (isBraille) {
    pagesText.forEach((pStr, pIdx) => {
      if (pIdx > 0) bodyLines.push('\\page ');
      pStr.split('\n').forEach((line) => {
        bodyLines.push(`${paraDir}${encodeRtfText(line)}\\par`);
      });
    });
  } else {
    normalizeNewlines(text)
      .split('\n')
      .forEach((line) => {
        bodyLines.push(`${paraDir}${encodeRtfText(line)}\\par`);
      });
  }

  return `{\\rtf1\\ansi\\ansicpg1252\\uc1\\deff0{\\fonttbl{\\f0\\fnil ${fontName};}}\\f0\\fs${fs}\n${bodyLines.join('\n')}\n}`;
}

async function buildOdtBlob(
  payload: ExportDocumentPayload,
  onProgress: ProgressCallback
): Promise<Blob> {
  onProgress({ percent: 25, stage: 'Building OpenDocument (.odt) package...' });
  await yieldFrame();

  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);
  const zip = new JSZip();

  // ODF spec requires mimetype to be stored uncompressed first
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });

  zip.file(
    'META-INF/manifest.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`
  );

  zip.file(
    'meta.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2">
  <office:meta>
    <dc:title>${escapeXml(payload.documentTitle)}</dc:title>
    <dc:creator>SBraille v1.0</dc:creator>
  </office:meta>
</office:document-meta>`
  );

  zip.file(
    'styles.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:styles>
    <style:default-style style:family="paragraph">
      <style:paragraph-properties style:writing-mode="${isRtl ? 'rl-tb' : 'lr-tb'}" fo:text-align="${isRtl ? 'end' : 'start'}"/>
      <style:text-properties fo:font-size="${isBraille ? '16pt' : '13pt'}"/>
    </style:default-style>
  </office:styles>
</office:document-styles>`
  );

  const lines = isBraille ? pagesText.join('\n\n').split('\n') : normalizeNewlines(text).split('\n');
  const pXml = lines.map((line) => `<text:p>${escapeXml(line)}</text:p>`).join('\n      ');

  zip.file(
    'content.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2">
  <office:body>
    <office:text>
      ${pXml}
    </office:text>
  </office:body>
</office:document-content>`
  );

  onProgress({ percent: 80, stage: 'Compressing .odt file...' });
  await yieldFrame();

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.oasis.opendocument.text',
    compression: 'DEFLATE'
  });
}

function buildAccessibleHtml(payload: ExportDocumentPayload): string {
  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);
  const dir = isRtl ? 'rtl' : 'ltr';

  const contentBlocks = isBraille
    ? pagesText
        .map(
          (pageStr, idx) => `
    <section class="page" aria-label="Page ${idx + 1}">
      <div class="page-label">Page ${idx + 1}</div>
      <pre class="braille-pre">${escapeHtml(pageStr)}</pre>
    </section>`
        )
        .join('\n')
    : `<article class="print-body">${normalizeNewlines(text)
        .split('\n')
        .map((line) => `<p>${escapeHtml(line) || '&nbsp;'}</p>`)
        .join('\n')}</article>`;

  return `<!DOCTYPE html>
<html lang="${isRtl ? 'ur' : 'en'}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(payload.documentTitle)} — SBraille</title>
  <style>
    body {
      max-width: 820px;
      margin: 2rem auto;
      padding: 0 1.25rem;
      font-family: ${isBraille ? "'Segoe UI Symbol', 'Apple Braille', 'DejaVu Sans', monospace" : isRtl ? "'Noto Nastaliq Urdu', 'Segoe UI', Tahoma, sans-serif" : "system-ui, -apple-system, 'Segoe UI', sans-serif"};
      line-height: ${isBraille ? '1.7' : isRtl ? '2.1' : '1.65'};
      color: #0f172a;
      background: #ffffff;
    }
    header { border-bottom: 1px solid #cbd5e1; padding-bottom: 0.75rem; margin-bottom: 1.5rem; }
    h1 { font-size: 1.5rem; margin: 0 0 0.25rem 0; }
    .meta { font-size: 0.85rem; color: #475569; }
    .page { margin-bottom: 2rem; page-break-after: always; }
    .page-label { font-size: 0.75rem; color: #64748b; margin-bottom: 0.5rem; font-family: system-ui, sans-serif; }
    .braille-pre { font-size: 1.35rem; white-space: pre-wrap; margin: 0; letter-spacing: 0.04em; }
    .print-body p { margin: 0 0 0.75rem 0; font-size: 1.1rem; }
    @media print { body { margin: 0; max-width: none; } }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(payload.documentTitle)}</h1>
    <div class="meta">Exported from SBraille v1.0 · Table: ${escapeHtml(payload.tableName)}</div>
  </header>
  <main>
    ${contentBlocks}
  </main>
</body>
</html>`;
}

/**
 * Renders crisp multi-page PDF offline via HiDPI canvas -> JPEG -> PDF 1.4 binary writer.
 * Guarantees 100% accurate glyphs for both Unicode Braille Dots (⠁⠃⠉) AND Urdu/Arabic/Hindi scripts!
 */
async function buildPdfBlob(
  payload: ExportDocumentPayload,
  onProgress: ProgressCallback
): Promise<Blob> {
  const { text, isBraille, isRtl, pagesText } = resolveContentForDocumentExport(payload);

  // A4 at 150 DPI (1240 x 1754 px) for crisp typography and compact file size
  const pageWidthPx = 1240;
  const pageHeightPx = 1754;
  const marginX = 92;
  const marginTop = 104;
  const marginBottom = 96;
  const maxTextWidth = pageWidthPx - marginX * 2;

  const canvas = document.createElement('canvas');
  canvas.width = pageWidthPx;
  canvas.height = pageHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas rendering is unavailable for PDF generation.');
  }

  const fontSize = isBraille ? 32 : isRtl ? 30 : 26;
  const lineHeight = isBraille ? 48 : isRtl ? 56 : 42;
  const fontSpec = isBraille
    ? `${fontSize}px "DejaVu Sans", "Segoe UI Symbol", "Apple Braille", monospace`
    : isRtl
    ? `${fontSize}px "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Tahoma", sans-serif`
    : `${fontSize}px "Inter", "Segoe UI", Arial, sans-serif`;

  ctx.font = fontSpec;

  const wrapLine = (line: string): string[] => {
    if (!line) return [''];
    if (isBraille) {
      // Preserve exact Braille line formatting if it fits; wrap cleanly if long
      if (ctx.measureText(line).width <= maxTextWidth) return [line];
      const wrapped: string[] = [];
      let cur = '';
      for (const ch of line) {
        if (ctx.measureText(cur + ch).width > maxTextWidth && cur) {
          wrapped.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
      if (cur) wrapped.push(cur);
      return wrapped;
    }

    const words = line.split(/(\s+)/);
    const wrapped: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current + word;
      if (ctx.measureText(candidate).width > maxTextWidth && current.trim()) {
        wrapped.push(current.trimEnd());
        current = word.trimStart();
      } else {
        current = candidate;
      }
    }
    if (current || wrapped.length === 0) wrapped.push(current);
    return wrapped;
  };

  // Paginate lines
  const linesPerPage = Math.max(8, Math.floor((pageHeightPx - marginTop - marginBottom) / lineHeight));
  const paginatedPages: string[][] = [];

  if (isBraille) {
    for (const pageStr of pagesText) {
      const pageLines: string[] = [];
      for (const l of pageStr.split('\n')) {
        pageLines.push(...wrapLine(l));
      }
      // Split further if a Braille page has more lines than fit
      for (let i = 0; i < pageLines.length; i += linesPerPage) {
        paginatedPages.push(pageLines.slice(i, i + linesPerPage));
      }
    }
  } else {
    const allWrapped: string[] = [];
    for (const rawLine of normalizeNewlines(text).split('\n')) {
      allWrapped.push(...wrapLine(rawLine));
    }
    for (let i = 0; i < allWrapped.length; i += linesPerPage) {
      paginatedPages.push(allWrapped.slice(i, i + linesPerPage));
    }
  }

  if (paginatedPages.length === 0) {
    paginatedPages.push(['']);
  }

  const jpegPages: Uint8Array[] = [];
  const total = paginatedPages.length;

  for (let pIdx = 0; pIdx < total; pIdx++) {
    const pct = 15 + Math.round(((pIdx + 1) / total) * 70);
    onProgress({
      percent: pct,
      stage: `Rendering PDF page ${pIdx + 1} of ${total}...`,
      detail: isBraille ? 'Unicode Braille layout' : 'Print layout'
    });
    await yieldFrame();

    // White page background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);

    // Subtle header
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '18px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `${payload.documentTitle} · ${payload.tableName}`,
      marginX,
      54
    );
    ctx.textAlign = 'right';
    ctx.fillText(`Page ${pIdx + 1} of ${total}`, pageWidthPx - marginX, 54);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(marginX, 68);
    ctx.lineTo(pageWidthPx - marginX, 68);
    ctx.stroke();

    // Body lines
    ctx.fillStyle = '#0f172a';
    ctx.font = fontSpec;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    const drawX = isRtl ? pageWidthPx - marginX : marginX;

    let y = marginTop + fontSize;
    for (const line of paginatedPages[pIdx]) {
      ctx.fillText(line, drawX, y);
      y += lineHeight;
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const arr = new Uint8Array(binary.length);
    for (let k = 0; k < binary.length; k++) {
      arr[k] = binary.charCodeAt(k);
    }
    jpegPages.push(arr);
  }

  onProgress({ percent: 90, stage: 'Assembling PDF binary file...' });
  await yieldFrame();

  return assembleJpegPagesIntoPdf(jpegPages, pageWidthPx, pageHeightPx);
}

/**
 * Renders a Print-Readable Proofreading PDF of the currently formatted Braille document,
 * with geometrically accurate vector 6-dot Braille cells and an overlaid Braille-to-Print
 * character simulation + full line back-translation so sighted editors can proofread every cell.
 */
async function buildProofreadBraillePdfBlob(
  payload: ExportDocumentPayload,
  onProgress: ProgressCallback
): Promise<Blob> {
  const opts: ProofreadPdfOptions = {
    overlayMode: 'interline-and-overlay',
    showEmptySockets: true,
    showLineNumbersAndMargin: true,
    ...(payload.proofreadOptions || {})
  };

  // High-resolution A4 canvas (1488 x 2104 px @ ~180 DPI) for crystal-clear Braille dots & overlaid print
  const pageWidthPx = 1488;
  const pageHeightPx = 2104;
  const marginLeftPx = opts.showLineNumbersAndMargin ? 104 : 68;
  const marginRightPx = 68;
  const headerBottomY = 128;
  const rulerBottomY = opts.showLineNumbersAndMargin ? 158 : 138;
  const footerTopY = pageHeightPx - 78;

  const canvas = document.createElement('canvas');
  canvas.width = pageWidthPx;
  canvas.height = pageHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas rendering is unavailable for Proofreading PDF generation.');
  }

  const leftBindingCells = Math.max(0, payload.settings?.margins?.left ?? 0);
  const contentCharsPerLine = Math.max(18, payload.settings?.charsPerLine || 40);
  const charsPerLine = Math.max(
    18,
    contentCharsPerLine + leftBindingCells,
    ...payload.book.pages.flatMap((p) => p.lines.map((l) => l.length))
  );

  const usableWidthPx = pageWidthPx - marginLeftPx - marginRightPx;
  const cellStepX = usableWidthPx / charsPerLine;
  const usableHeightPx = footerTopY - rulerBottomY - 12;

  const totalBookPages = Math.max(1, payload.book.pages.length);
  const jpegPages: Uint8Array[] = [];

  for (let pIdx = 0; pIdx < totalBookPages; pIdx++) {
    const page = payload.book.pages[pIdx];
    const pct = 12 + Math.round(((pIdx + 1) / totalBookPages) * 76);
    onProgress({
      percent: pct,
      stage: `Rendering Proofreading PDF page ${pIdx + 1} of ${totalBookPages}...`,
      detail:
        opts.overlayMode === 'direct-overlay'
          ? 'Direct print-over-dots overlay'
          : 'Interline + cell character simulation'
    });
    await yieldFrame();

    // Crisp white editorial proofing sheet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);

    // Top Proofreading Sheet Header
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    ctx.fillText(payload.documentTitle || 'SBraille Document', 68, 56);

    ctx.fillStyle = '#475569';
    ctx.font = '16px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    ctx.fillText(
      `Proofreading Copy · Table: ${payload.tableName} · ${payload.settings?.linesPerPage || page.lines.length} lines × ${contentCharsPerLine} chars${leftBindingCells > 0 ? ` (+${leftBindingCells} left binding)` : ''}`,
      68,
      86
    );

    // Right header page badge (clean editorial typography)
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`Braille Page ${page.pageNumber} (${pIdx + 1} / ${totalBookPages})`, pageWidthPx - 68, 56);

    ctx.fillStyle = '#1d4ed8';
    ctx.font = '600 15px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    ctx.fillText(
      opts.overlayMode === 'direct-overlay'
        ? 'Mode: Overlaid Print Character on 6-Dot Braille'
        : 'Mode: Interline Print + Cell-Aligned Simulation',
      pageWidthPx - 68,
      86
    );

    // Header divider hairline
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(68, 108);
    ctx.lineTo(pageWidthPx - 68, 108);
    ctx.stroke();

    // Optional Cell Column Ruler (every 5 cells) + Binding Margin Label
    if (opts.showLineNumbersAndMargin) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(68, headerBottomY - 12, pageWidthPx - 136, 36);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(68, rulerBottomY - 4);
      ctx.lineTo(pageWidthPx - 68, rulerBottomY - 4);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LN', 84, rulerBottomY - 14);

      for (let col = 1; col <= charsPerLine; col++) {
        const cx = marginLeftPx + (col - 0.5) * cellStepX;
        const isInBinding = col <= leftBindingCells;
        const logicalCol = col - leftBindingCells;
        if (isInBinding) {
          if (col === 1 || col === leftBindingCells) {
            ctx.fillStyle = '#d97706';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.fillText(`B${col}`, cx, rulerBottomY - 15);
          } else {
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(cx - 0.75, rulerBottomY - 16, 1.5, 6);
          }
        } else if (logicalCol === 1 || logicalCol % 5 === 0 || logicalCol === contentCharsPerLine) {
          ctx.fillStyle = '#475569';
          ctx.font = 'bold 12px "JetBrains Mono", monospace';
          ctx.fillText(String(logicalCol), cx, rulerBottomY - 15);
        } else {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(cx - 0.75, rulerBottomY - 16, 1.5, 6);
        }
      }

      // Dashed vertical left binding margin line
      if (leftBindingCells > 0 && leftBindingCells < charsPerLine) {
        const bindX = marginLeftPx + leftBindingCells * cellStepX;
        ctx.save();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(bindX, rulerBottomY - 4);
        ctx.lineTo(bindX, footerTopY - 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Calculate vertical slot per formatted Braille line
    const lineCount = Math.max(1, page.lines.length);
    const rowHeight = Math.min(82, usableHeightPx / lineCount);

    // Dot geometry scaled cleanly to cell width & row height
    const cellBoxW = Math.min(cellStepX * 0.76, rowHeight * 0.34);
    const dotColGap = Math.max(4.8, cellBoxW * 0.52);
    const dotRowGap = Math.max(5.4, Math.min(rowHeight * 0.145, dotColGap * 1.08));
    const raisedDotR = Math.max(2.1, Math.min(dotColGap * 0.3, 3.6));
    const socketDotR = Math.max(1.0, raisedDotR * 0.42);
    const cellCharFontPx = Math.max(11, Math.min(18, Math.round(cellStepX * 0.54)));
    const printLineFontPx = Math.max(14, Math.min(20, Math.round(rowHeight * 0.25)));

    for (let lIdx = 0; lIdx < lineCount; lIdx++) {
      const rowTop = rulerBottomY + 4 + lIdx * rowHeight;
      const asciiLine = page.lines[lIdx] || '';
      const backTranslatedPrint = (page.printLines[lIdx] || '').trim();
      const lineHasRtl = hasRtlScript(backTranslatedPrint);

      // Subtle alternating proof band for effortless horizontal eye tracking
      if (lIdx % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(68, rowTop, pageWidthPx - 136, rowHeight - 1);
      }

      // Faint hairline divider beneath row
      ctx.strokeStyle = '#eef2f6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(68, rowTop + rowHeight - 1);
      ctx.lineTo(pageWidthPx - 68, rowTop + rowHeight - 1);
      ctx.stroke();

      // Line number column
      if (opts.showLineNumbersAndMargin) {
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.fillText(String(lIdx + 1).padStart(2, '0'), 84, rowTop + rowHeight * 0.55);
      }

      // 1. Back-translated full readable print line above the Braille row (handles Urdu RTL & English LTR cleanly)
      if (backTranslatedPrint.length > 0) {
        ctx.save();
        ctx.fillStyle = '#1e3a8a';
        ctx.textBaseline = 'top';
        if (lineHasRtl) {
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.font = `600 ${printLineFontPx}px "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Tahoma", sans-serif`;
          ctx.fillText(backTranslatedPrint, pageWidthPx - marginRightPx - 4, rowTop + 3, usableWidthPx - 8);
        } else {
          ctx.direction = 'ltr';
          ctx.textAlign = 'left';
          ctx.font = `600 ${printLineFontPx}px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif`;
          const indentOffsetPx =
            asciiLine.startsWith('  ') ? Math.min(leftBindingCells + 2, 6) * cellStepX : leftBindingCells * cellStepX;
          ctx.fillText(backTranslatedPrint, marginLeftPx + indentOffsetPx, rowTop + 3, usableWidthPx - indentOffsetPx);
        }
        ctx.restore();
      }

      // 2. Vector 6-Dot Braille cells + overlaid character-by-character print simulation
      const brailleCenterY =
        opts.overlayMode === 'direct-overlay'
          ? rowTop + rowHeight * 0.64
          : rowTop + rowHeight * 0.54;
      const cellCharY = rowTop + rowHeight * 0.86;

      // Render up to charsPerLine (draw all cells in line; if empty line, still keep clean proof band)
      const trimmedLen = asciiLine.replace(/ +$/, '').length;
      const renderCols = trimmedLen > 0 ? Math.min(charsPerLine, Math.max(trimmedLen, leftBindingCells)) : 0;

      for (let c = 0; c < renderCols; c++) {
        const ch = asciiLine[c] || ' ';
        const mask = asciiCharToMask(ch);
        const cx = marginLeftPx + (c + 0.5) * cellStepX;

        const leftX = cx - dotColGap / 2;
        const rightX = cx + dotColGap / 2;
        const y1 = brailleCenterY - dotRowGap;
        const y2 = brailleCenterY;
        const y3 = brailleCenterY + dotRowGap;

        const dotCoords: Array<{ bit: number; x: number; y: number }> = [
          { bit: 1, x: leftX, y: y1 },
          { bit: 2, x: leftX, y: y2 },
          { bit: 4, x: leftX, y: y3 },
          { bit: 8, x: rightX, y: y1 },
          { bit: 16, x: rightX, y: y2 },
          { bit: 32, x: rightX, y: y3 }
        ];

        for (const d of dotCoords) {
          const isRaised = (mask & d.bit) !== 0;
          if (isRaised) {
            ctx.beginPath();
            ctx.arc(d.x, d.y, raisedDotR, 0, Math.PI * 2);
            ctx.fillStyle = opts.overlayMode === 'direct-overlay' ? '#0f172a' : '#020617';
            ctx.fill();
          } else if (opts.showEmptySockets) {
            ctx.beginPath();
            ctx.arc(d.x, d.y, socketDotR, 0, Math.PI * 2);
            ctx.fillStyle = '#cbd5e1';
            ctx.fill();
          }
        }

        // Character-by-character overlaid print simulation
        if (ch !== ' ') {
          ctx.save();
          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          if (opts.overlayMode === 'direct-overlay') {
            // SimBraille-style translucent bold cobalt character overlaid directly over the 6-dot cell
            ctx.fillStyle = 'rgba(29, 78, 216, 0.52)';
            ctx.font = `800 ${Math.round(cellCharFontPx * 1.25)}px "JetBrains Mono", "Consolas", monospace`;
            ctx.fillText(ch, cx, brailleCenterY + 1);
          } else {
            // Crisp cell-aligned print character directly beneath each 6-dot Braille cell
            ctx.fillStyle = '#2563eb';
            ctx.font = `700 ${cellCharFontPx}px "JetBrains Mono", "Consolas", monospace`;
            ctx.fillText(ch, cx, cellCharY);
          }
          ctx.restore();
        }
      }
    }

    // Proofreading Footer Legend
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(68, footerTopY);
    ctx.lineTo(pageWidthPx - 68, footerTopY);
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#475569';
    ctx.font = '14px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    ctx.fillText(
      'Legend:  ● Raised Braille Dot   · Unraised Socket   Blue = Braille-to-Print Character Simulation   Amber Dashed Line = Binding Margin',
      68,
      footerTopY + 30
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    ctx.fillText('SBraille v1.0 · Sighted Editor Proofing Copy', pageWidthPx - 68, footerTopY + 30);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const arr = new Uint8Array(binary.length);
    for (let k = 0; k < binary.length; k++) {
      arr[k] = binary.charCodeAt(k);
    }
    jpegPages.push(arr);
  }

  onProgress({ percent: 92, stage: 'Assembling Print-Readable Proofreading PDF...' });
  await yieldFrame();

  return assembleJpegPagesIntoPdf(jpegPages, pageWidthPx, pageHeightPx);
}

/**
 * Pure TypeScript PDF 1.4 binary writer embedding JPEG pages (A4: 595.28 x 841.89 pt).
 */
function assembleJpegPagesIntoPdf(
  jpegPages: Uint8Array[],
  imgWidth: number,
  imgHeight: number
): Blob {
  const enc = new TextEncoder();
  const chunks: BlobPart[] = [];
  const offsets: number[] = [0]; // obj 0 unused
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(new Uint8Array(b));
    bytePos += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    const copy = new Uint8Array(b.byteLength);
    copy.set(b);
    chunks.push(copy);
    bytePos += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Objects:
  // 1 = Catalog, 2 = Pages
  // For each page i (0..N-1):
  //   pageObj = 3 + i*3
  //   contentObj = 4 + i*3
  //   imageObj = 5 + i*3
  const pageCount = jpegPages.length;
  const pageRefs = Array.from({ length: pageCount }, (_, i) => `${3 + i * 3} 0 R`).join(' ');

  // 1: Catalog
  offsets[1] = bytePos;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = bytePos;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${pageCount} >>\nendobj\n`);

  const ptW = '595.28';
  const ptH = '841.89';

  for (let i = 0; i < pageCount; i++) {
    const pageObj = 3 + i * 3;
    const contentObj = 4 + i * 3;
    const imgObj = 5 + i * 3;
    const imgName = `Im${i + 1}`;
    const jpg = jpegPages[i];

    // Page object
    offsets[pageObj] = bytePos;
    pushStr(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /${imgName} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
    );

    // Content stream drawing full-page image
    const drawCmd = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/${imgName} Do\nQ\n`;
    offsets[contentObj] = bytePos;
    pushStr(
      `${contentObj} 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`
    );

    // JPEG XObject
    offsets[imgObj] = bytePos;
    pushStr(
      `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`
    );
    pushBytes(jpg);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjs = 2 + pageCount * 3;
  const xrefPos = bytePos;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

/**
 * Main multi-format document exporter with live progress reporting.
 */
export async function exportDocumentFile(
  format: ExportFormatId,
  payload: ExportDocumentPayload,
  onProgress: ProgressCallback
): Promise<ExportedFileResult> {
  const base = cleanFileBaseName(payload.documentTitle);
  const variantSuffix = payload.variant === 'braille' ? '_braille' : '';

  const ext = getExportFileExtension(format);
  const resolveFilename = (defaultName: string): string => {
    if (payload.customFilename && payload.customFilename.trim().length > 0) {
      return sanitizeExportFilename(payload.customFilename, ext);
    }
    return defaultName;
  };

  onProgress({ percent: 10, stage: 'Preparing document content...' });
  await yieldFrame();

  switch (format) {
    case 'brf-formatted': {
      onProgress({ percent: 65, stage: 'Formatting .BRF pages for embosser...' });
      await yieldFrame();
      const blob = new Blob([payload.book.formattedBrf], { type: 'text/plain;charset=ascii' });
      onProgress({ percent: 100, stage: 'Formatted .BRF ready!' });
      return { blob, filename: resolveFilename(`${base}.brf`), mimeType: 'text/plain' };
    }

    case 'brf-unformatted': {
      onProgress({ percent: 65, stage: 'Building continuous .BRF stream...' });
      await yieldFrame();
      const blob = new Blob([payload.book.unformattedBrf], { type: 'text/plain;charset=ascii' });
      onProgress({ percent: 100, stage: 'Unformatted .BRF ready!' });
      return { blob, filename: resolveFilename(`${base}_unformatted.brf`), mimeType: 'text/plain' };
    }

    case 'brl': {
      onProgress({ percent: 65, stage: 'Building .BRL Braille file...' });
      await yieldFrame();
      const blob = new Blob([payload.book.formattedBrf], { type: 'text/plain;charset=ascii' });
      onProgress({ percent: 100, stage: '.BRL file ready!' });
      return { blob, filename: resolveFilename(`${base}.brl`), mimeType: 'text/plain' };
    }

    case 'pef': {
      onProgress({ percent: 55, stage: 'Generating ISO/DAISY .PEF Braille XML...' });
      await yieldFrame();
      const xml = buildPefXml(payload);
      const blob = new Blob([xml], { type: 'application/x-pef+xml;charset=utf-8' });
      onProgress({ percent: 100, stage: '.PEF file ready!' });
      return { blob, filename: resolveFilename(`${base}.pef`), mimeType: 'application/x-pef+xml' };
    }

    case 'txt-braille': {
      onProgress({ percent: 65, stage: 'Encoding Unicode Braille dots (.txt)...' });
      await yieldFrame();
      const blob = new Blob([payload.book.formattedUnicode], { type: 'text/plain;charset=utf-8' });
      onProgress({ percent: 100, stage: 'Unicode Braille .txt ready!' });
      return { blob, filename: resolveFilename(`${base}_braille_dots.txt`), mimeType: 'text/plain;charset=utf-8' };
    }

    case 'txt-braille-unformatted': {
      onProgress({ percent: 65, stage: 'Encoding unformatted Unicode Braille dots (.txt)...' });
      await yieldFrame();
      const blob = new Blob([payload.book.unformattedUnicode], { type: 'text/plain;charset=utf-8' });
      onProgress({ percent: 100, stage: 'Unformatted Unicode Braille .txt ready!' });
      return {
        blob,
        filename: resolveFilename(`${base}_braille_dots_unformatted.txt`),
        mimeType: 'text/plain;charset=utf-8'
      };
    }

    case 'docx': {
      const blob = await buildDocxBlob(payload, onProgress);
      onProgress({ percent: 100, stage: 'Microsoft Word (.docx) ready!' });
      return {
        blob,
        filename: resolveFilename(`${base}${variantSuffix}.docx`),
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      };
    }

    case 'doc': {
      onProgress({ percent: 55, stage: 'Formatting Word (.doc) document...' });
      await yieldFrame();
      const htmlDoc = '\uFEFF' + buildWordDocHtml(payload);
      const blob = new Blob([htmlDoc], { type: 'application/msword;charset=utf-8' });
      onProgress({ percent: 100, stage: 'Word (.doc) ready!' });
      return { blob, filename: resolveFilename(`${base}${variantSuffix}.doc`), mimeType: 'application/msword' };
    }

    case 'pdf': {
      const blob = await buildPdfBlob(payload, onProgress);
      onProgress({ percent: 100, stage: 'PDF document ready!' });
      return { blob, filename: resolveFilename(`${base}${variantSuffix}.pdf`), mimeType: 'application/pdf' };
    }

    case 'pdf-proofread': {
      const blob = await buildProofreadBraillePdfBlob(payload, onProgress);
      onProgress({ percent: 100, stage: 'Print-Readable Proofreading PDF ready!' });
      return { blob, filename: resolveFilename(`${base}_braille_proofread.pdf`), mimeType: 'application/pdf' };
    }

    case 'rtf': {
      onProgress({ percent: 55, stage: 'Encoding Rich Text (.rtf) with Unicode...' });
      await yieldFrame();
      const rtf = buildRtfContent(payload);
      const blob = new Blob([rtf], { type: 'application/rtf' });
      onProgress({ percent: 100, stage: 'Rich Text (.rtf) ready!' });
      return { blob, filename: resolveFilename(`${base}${variantSuffix}.rtf`), mimeType: 'application/rtf' };
    }

    case 'odt': {
      const blob = await buildOdtBlob(payload, onProgress);
      onProgress({ percent: 100, stage: 'OpenDocument (.odt) ready!' });
      return {
        blob,
        filename: resolveFilename(`${base}${variantSuffix}.odt`),
        mimeType: 'application/vnd.oasis.opendocument.text'
      };
    }

    case 'html': {
      onProgress({ percent: 60, stage: 'Generating accessible HTML5 document...' });
      await yieldFrame();
      const html = buildAccessibleHtml(payload);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      onProgress({ percent: 100, stage: 'HTML document ready!' });
      return { blob, filename: resolveFilename(`${base}${variantSuffix}.html`), mimeType: 'text/html;charset=utf-8' };
    }

    case 'md': {
      onProgress({ percent: 65, stage: 'Formatting Markdown (.md)...' });
      await yieldFrame();
      const { text } = resolveContentForDocumentExport(payload);
      const md = `# ${payload.documentTitle}\n\n${text}\n`;
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      onProgress({ percent: 100, stage: 'Markdown (.md) ready!' });
      return { blob, filename: resolveFilename(`${base}${variantSuffix}.md`), mimeType: 'text/markdown;charset=utf-8' };
    }

    case 'txt-print':
    default: {
      onProgress({ percent: 65, stage: 'Preparing UTF-8 Print Text (.txt)...' });
      await yieldFrame();
      const { text } = resolveContentForDocumentExport({ ...payload, variant: 'print' });
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      onProgress({ percent: 100, stage: 'Print Text (.txt) ready!' });
      return { blob, filename: resolveFilename(`${base}_print.txt`), mimeType: 'text/plain;charset=utf-8' };
    }
  }
}

export function triggerBlobDownload(result: ExportedFileResult): void {
  const url = URL.createObjectURL(result.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
