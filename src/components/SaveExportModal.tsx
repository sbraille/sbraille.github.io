import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
  Layers,
  FileText,
  FileCode2,
  Loader2,
  Eye,
  Lock
} from 'lucide-react';
import { FormattedBook, LiblouisTableId, PageLayoutSettings } from '../types/braille';
import { screenReader } from '../utils/screenReaderAssistant';
import {
  asciiToDotsLabel,
  applyDirectBrailleOverrides,
  backTranslateBrailleToText,
  findUnknownCharacters,
  getTableMetaById,
  translateTextToAsciiBraille
} from '../utils/liblouisTables';
import { parseUserDotsInputToAscii } from '../utils/customTablesStore';
import { formatBrailleBook } from '../utils/brfParserAndFormatter';
import {
  DocumentContentVariant,
  ExportFormatId,
  FileProgressInfo,
  ProofreadPdfOptions,
  exportDocumentFile,
  getDefaultExportBaseName,
  getExportFileExtension,
  sanitizeExportFilename,
} from '../utils/documentFileCodec';
import { saveExportToLibraryOrDownload } from '../utils/sbrailleLibraryStore';

import { asciiToUnicode } from '../utils/brailleCore';
import {
  MANDATORY_SBRAILLE_LAST_LINE,
  isPersonalUseRestrictedUser,
  type RegisteredSBrailleUser
} from '../types/adminConfig';

interface SaveExportModalProps {
  isOpen: boolean;
  asWindow?: boolean;
  book: FormattedBook;
  documentTitle: string;
  printText?: string;
  directInputText?: string;
  editorMode?: 'print' | 'braille';
  tableId?: LiblouisTableId;
  settings?: PageLayoutSettings;
  registeredUser?: RegisteredSBrailleUser | null;
  isManualSixKeyDocument?: boolean;
  onRequestFullLicense?: () => void;
  onProFeatureBlocked?: (featureName: string, description?: string) => void;
  onExportCompleted?: (exportedFileName: string, formatId: ExportFormatId) => void;
  onSaveRulesToTable?: (mappings: Array<{ char: string; dotsInput: string; ascii: string }>) => void;
  onApplyToWorkspace?: (resolvedAscii: string) => void;
  onOpenTableCustomiser?: () => void;
  onClose: () => void;
}

interface ExportFormatCardDef {
  id: ExportFormatId;
  label: string;
  extLabel: string;
  description: string;
  accent?: 'emerald' | 'sky' | 'amber' | 'slate';
}

const DOCUMENT_FORMATS: ExportFormatCardDef[] = [
  {
    id: 'docx',
    label: 'Microsoft Word (.DOCX)',
    extLabel: '.docx',
    description: 'Modern Word format with full Unicode, Urdu right-to-left layout, and clean page breaks.',
    accent: 'sky'
  },
  {
    id: 'doc',
    label: 'Microsoft Word 97–2003 (.DOC)',
    extLabel: '.doc',
    description: 'Classic Word-compatible document for older Microsoft Word, WPS Office, and LibreOffice.',
    accent: 'sky'
  },
  {
    id: 'pdf',
    label: 'Printable PDF (.PDF)',
    extLabel: '.pdf',
    description: 'Multi-page PDF preserving crisp Unicode Braille dots and Urdu/multilingual scripts offline.',
    accent: 'amber'
  },
  {
    id: 'rtf',
    label: 'Rich Text Format (.RTF)',
    extLabel: '.rtf',
    description: 'Universal Rich Text with Unicode escapes and RTL support for WordPad, Pages, and Word.',
    accent: 'slate'
  },
  {
    id: 'odt',
    label: 'OpenDocument Text (.ODT)',
    extLabel: '.odt',
    description: 'Standard open format for LibreOffice Writer, OpenOffice, and Google Docs.',
    accent: 'slate'
  },
  {
    id: 'html',
    label: 'Accessible Web Page (.HTML)',
    extLabel: '.html',
    description: 'Screen-reader-ready semantic HTML5 document with built-in print styles.',
    accent: 'slate'
  },
  {
    id: 'md',
    label: 'Markdown (.MD)',
    extLabel: '.md',
    description: 'Clean plain-text Markdown document for documentation, notes, and publishing.',
    accent: 'slate'
  },
  {
    id: 'txt-print',
    label: 'Plain Print Text (.TXT)',
    extLabel: '.txt',
    description: 'UTF-8 plain print text (original text or back-translated from Braille).',
    accent: 'slate'
  }
];

export const SaveExportModal: React.FC<SaveExportModalProps> = ({
  isOpen,
  asWindow = false,
  book,
  documentTitle,
  printText = '',
  directInputText = '',
  editorMode = 'braille',
  tableId = 'ur-pk-g2',
  settings,
  registeredUser,
  isManualSixKeyDocument = false,
  onRequestFullLicense,
  onProFeatureBlocked,
  onExportCompleted,
  onSaveRulesToTable,
  onApplyToWorkspace,
  onOpenTableCustomiser,
  onClose
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [dotInputs, setDotInputs] = useState<Record<string, string>>({});
  const [saveToTableChecked, setSaveToTableChecked] = useState<boolean>(true);
  const [appliedBanner, setAppliedBanner] = useState<string>('');
  const [docContentVariant, setDocContentVariant] = useState<DocumentContentVariant>(
    editorMode === 'print' ? 'print' : 'braille'
  );
  const [proofreadOptions, setProofreadOptions] = useState<ProofreadPdfOptions>({
    overlayMode: 'interline-and-overlay',
    showEmptySockets: true,
    showLineNumbersAndMargin: true
  });
  const [exportProgress, setExportProgress] = useState<{
    active: boolean;
    formatLabel: string;
    percent: number;
    stage: string;
    detail?: string;
    completedFile?: string;
    error?: string;
  } | null>(null);

  const [pendingExport, setPendingExport] = useState<{
    formatId: ExportFormatId;
    formatLabel: string;
    variant: DocumentContentVariant;
    extension: string;
  } | null>(null);
  const [exportFilenameInput, setExportFilenameInput] = useState<string>('');
  const [exportFilenameError, setExportFilenameError] = useState<string>('');
  const [selectedSinglePageNumber, setSelectedSinglePageNumber] = useState<number>(1);

  const dialogRef = useRef<HTMLDivElement>(null);
  const filenameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAppliedBanner('');
    setExportProgress(null);
    setPendingExport(null);
    setExportFilenameError('');
    setDocContentVariant(editorMode === 'print' ? 'print' : 'braille');
    setTimeout(() => dialogRef.current?.focus(), 40);
  }, [isOpen, editorMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (pendingExport) {
          setPendingExport(null);
          setExportFilenameError('');
          screenReader.announce('Cancelled file name prompt', 'polite');
          return;
        }
        screenReader.announce('Closed save and export window', 'polite');
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose, pendingExport]);

  useEffect(() => {
    if (!pendingExport) return;
    const timer = window.setTimeout(() => {
      filenameInputRef.current?.focus();
      filenameInputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [pendingExport]);

  const activeTableMeta = useMemo(() => getTableMetaById(tableId), [tableId]);

  const sourceTextForCheck = editorMode === 'print' ? printText : directInputText;

  const unknownChars = useMemo(() => {
    return findUnknownCharacters(sourceTextForCheck, tableId, editorMode);
  }, [sourceTextForCheck, tableId, editorMode]);

  // Parse each user-entered dot sequence live
  const parsedEntries = useMemo(() => {
    const results: Record<
      string,
      {
        ascii: string;
        unicode: string;
        dotsLabel: string;
        error?: string;
        hasValue: boolean;
      }
    > = {};

    for (const item of unknownChars) {
      const raw = (dotInputs[item.char] || '').trim();
      if (!raw) {
        results[item.char] = {
          ascii: '',
          unicode: '',
          dotsLabel: '',
          hasValue: false
        };
      } else {
        const parsed = parseUserDotsInputToAscii(raw);
        results[item.char] = {
          ascii: parsed.ascii,
          unicode: parsed.unicode,
          dotsLabel: parsed.dotsLabel,
          error: parsed.error,
          hasValue: true
        };
      }
    }
    return results;
  }, [unknownChars, dotInputs]);

  const validOverrides = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of unknownChars) {
      const entry = parsedEntries[item.char];
      if (entry && entry.hasValue && !entry.error && entry.ascii.length > 0) {
        map[item.char] = entry.ascii;
      }
    }
    return map;
  }, [unknownChars, parsedEntries]);

  const validOverrideCount = Object.keys(validOverrides).length;
  const unresolvedCount = Math.max(0, unknownChars.length - validOverrideCount);

  // Recompute the exportable book whenever valid dot overrides are entered
  const resolvedAsciiForExport = useMemo(() => {
    if (validOverrideCount === 0) return null;
    if (editorMode === 'print') {
      return translateTextToAsciiBraille(printText, tableId, validOverrides);
    }
    return applyDirectBrailleOverrides(directInputText, validOverrides);
  }, [validOverrideCount, editorMode, printText, directInputText, tableId, validOverrides]);

  const baseBook: FormattedBook = useMemo(() => {
    if (!resolvedAsciiForExport || !settings) return book;
    return formatBrailleBook(
      resolvedAsciiForExport,
      settings,
      (line) => backTranslateBrailleToText(line, tableId),
      (txt) => translateTextToAsciiBraille(txt, tableId, validOverrides)
    );
  }, [resolvedAsciiForExport, settings, book, tableId, validOverrides]);

  const isPersonalAccount = useMemo(
    () => isPersonalUseRestrictedUser(registeredUser),
    [registeredUser]
  );

  // If the user typed their document manually using 6-key entry, Personal accounts can export unlimited pages in one attempt!
  const isPersonalUseExport = useMemo(
    () => isPersonalAccount && !isManualSixKeyDocument,
    [isPersonalAccount, isManualSixKeyDocument]
  );

  const totalAvailablePages = Math.max(1, baseBook.pages.length);

  useEffect(() => {
    setSelectedSinglePageNumber((prev) => Math.max(1, Math.min(totalAvailablePages, prev)));
  }, [totalAvailablePages]);

  // Build the export-ready book:
  // Personal Use Only: Unlimited daily exports, 1 page of the user's choice in one attempt (up to 28 lines × 40 characters per line), clean output with no forced footer line.
  const effectiveBook: FormattedBook = useMemo(() => {
    const maxPages = isPersonalUseExport
      ? 1
      : Math.max(1, registeredUser?.limits.maxPagesPerDocument || 50000);
    const leftMarginAllowance = Math.max(0, settings?.margins?.left || 0);
    const vertMarginAllowance = Math.max(0, settings?.margins?.top || 0) + Math.max(0, settings?.margins?.bottom || 0);
    const maxLines = isPersonalUseExport
      ? Math.max(1, (registeredUser?.limits.maxExportLinesPerPage || 28) + vertMarginAllowance)
      : (settings?.linesPerPage || 28) + vertMarginAllowance;
    const maxChars = isPersonalUseExport
      ? Math.max(10, (registeredUser?.limits.maxExportCharsPerLine || 40) + leftMarginAllowance)
      : (settings?.charsPerLine || 40) + leftMarginAllowance;

    const allPages =
      baseBook.pages.length > 0
        ? baseBook.pages
        : [
            {
              pageNumber: 1,
              lines: [''],
              unicodeLines: [''],
              printLines: [''],
            },
          ];

    const chosenPageZeroIdx = Math.max(0, Math.min(allPages.length - 1, selectedSinglePageNumber - 1));
    const sourcePages = isPersonalUseExport
      ? [allPages[chosenPageZeroIdx]]
      : allPages.slice(0, maxPages);

    const isFullBookExport = !isPersonalUseExport && sourcePages.length === allPages.length && baseBook.pages.length > 0;

    const slicedPages = sourcePages.map((page) => {
      const clampedAsciiLines = page.lines.slice(0, maxLines).map((l) => l.slice(0, maxChars));
      const clampedUnicodeLines = page.unicodeLines.slice(0, maxLines).map((l) => l.slice(0, maxChars));
      const clampedPrintLines = page.printLines.slice(0, maxLines).map((l) => l.slice(0, maxChars));

      return {
        pageNumber: page.pageNumber,
        lines: clampedAsciiLines,
        unicodeLines: clampedUnicodeLines,
        printLines: clampedPrintLines,
        unformattedText: page.unformattedText,
      };
    });

    const formattedBrf = isFullBookExport
      ? baseBook.formattedBrf
      : slicedPages.map((p) => p.lines.join('\r\n')).join('\r\n\x0C\r\n');
    const formattedUnicode = isFullBookExport
      ? baseBook.formattedUnicode
      : slicedPages.map((p) => p.unicodeLines.join('\n')).join('\n\n--- PAGE BREAK ---\n\n');

    // True Unformatted Braille: NO margins, NO headers, NO footers, NO page numbers, NO paragraph indents, NO forced line breaks
    const unformattedBrf = isFullBookExport
      ? baseBook.unformattedBrf
      : sourcePages
          .map((p) =>
            p.unformattedText !== undefined
              ? p.unformattedText
              : p.lines
                  .filter((l) => l.trim().length > 0)
                  .map((l) => l.trim())
                  .join(' ')
          )
          .filter((s) => s.length > 0)
          .join('\r\n\r\n');
    const unformattedUnicode = isFullBookExport
      ? baseBook.unformattedUnicode
      : asciiToUnicode(unformattedBrf);

    return {
      pages: slicedPages,
      totalPages: slicedPages.length,
      formattedBrf,
      formattedUnicode,
      unformattedBrf,
      unformattedUnicode,
    };
  }, [baseBook, isPersonalUseExport, registeredUser, settings, selectedSinglePageNumber]);

  const effectivePrintText = useMemo(() => {
    if (isPersonalUseExport) {
      const chosenPageLines = effectiveBook.pages[0]?.printLines || [];
      return chosenPageLines.filter((l) => l.trim().length > 0).join('\n');
    }
    const baseText =
      printText.trim().length > 0
        ? printText.trimEnd()
        : effectiveBook.pages.map((p) => p.printLines.join('\n')).join('\n\n').trimEnd();
    return baseText;
  }, [printText, effectiveBook, isPersonalUseExport]);

  // First non-empty formatted line for the live Sighted Editor Proofreading PDF preview
  const proofreadPreviewSample = useMemo(() => {
    for (const p of effectiveBook.pages) {
      for (let i = 0; i < p.lines.length; i++) {
        const ascii = (p.lines[i] || '').trimEnd();
        const unicode = (p.unicodeLines[i] || '').trimEnd();
        const print = (p.printLines[i] || '').trim();
        if (ascii.trim().length > 0) {
          return {
            pageNumber: p.pageNumber,
            lineNumber: i + 1,
            ascii: ascii.slice(0, 26),
            unicode: unicode.slice(0, 26),
            print
          };
        }
      }
    }
    return {
      pageNumber: 1,
      lineNumber: 1,
      ascii: '  sbraille proof',
      unicode: '⠀⠀⠎⠃⠗⠁⠊⠇⠇⠑⠀⠏⠗⠕⠕⠋',
      print: 'SBraille proofreading preview'
    };
  }, [effectiveBook]);

  if (!isOpen) return null;

  const persistIfRequested = () => {
    if (validOverrideCount === 0) return;
    if (saveToTableChecked && onSaveRulesToTable) {
      const mappings = unknownChars
        .filter((item) => validOverrides[item.char])
        .map((item) => ({
          char: item.char,
          dotsInput: (dotInputs[item.char] || '').trim(),
          ascii: validOverrides[item.char]
        }));
      if (mappings.length > 0) {
        onSaveRulesToTable(mappings);
      }
    }
    if (resolvedAsciiForExport && onApplyToWorkspace) {
      onApplyToWorkspace(resolvedAsciiForExport);
    }
  };

  const handleApplyDotsClick = () => {
    if (validOverrideCount === 0) {
      screenReader.announce('Enter dot numbers or Braille dots for at least one unknown character first.', 'assertive');
      return;
    }
    persistIfRequested();
    const msg = saveToTableChecked
      ? `Applied ${validOverrideCount} dot mapping${validOverrideCount === 1 ? '' : 's'} to this export and saved them to ${activeTableMeta.name}.`
      : `Applied ${validOverrideCount} dot mapping${validOverrideCount === 1 ? '' : 's'} to this document export.`;
    setAppliedBanner(msg);
    setDotInputs({});
    screenReader.announce(msg, 'assertive');
  };

  const handleExportFormat = (
    formatId: ExportFormatId,
    formatLabel: string,
    overrideVariant?: DocumentContentVariant
  ) => {
    if (exportProgress?.active) return;

    if (registeredUser) {
      if (formatId === 'pdf-proofread' && !registeredUser.features.allowProofreadPdf) {
        const msg =
          'Sighted Proofreading PDF export is a paid SBraille Pro feature. Explore our Pro plans to pick the option that fits your work best—whether you need an Annual Pro Plan or Pay-As-You-Go Book Conversion.';
        screenReader.announce(msg, 'assertive');
        if (onProFeatureBlocked) {
          onProFeatureBlocked('Sighted Proofreading PDF Export', msg);
        } else {
          onRequestFullLicense?.();
        }
        return;
      }
      if (formatId === 'pef' && !registeredUser.features.allowPefExport) {
        const msg =
          'Portable Embosser Format (.PEF XML) press output is a paid SBraille Pro feature designed for organizations and Braille presses. Explore our Annual Pro Plans to choose the plan that suits you best.';
        screenReader.announce(msg, 'assertive');
        if (onProFeatureBlocked) {
          onProFeatureBlocked('PEF XML Braille Press Output', msg);
        } else {
          onRequestFullLicense?.();
        }
        return;
      }
    }

    const chosenVariant = overrideVariant ?? docContentVariant;
    const extension = getExportFileExtension(formatId);
    const suggestedBase = getDefaultExportBaseName(formatId, documentTitle, chosenVariant);

    setExportFilenameInput(suggestedBase);
    setExportFilenameError('');
    setPendingExport({
      formatId,
      formatLabel,
      variant: chosenVariant,
      extension
    });
    screenReader.announce(
      `Name your exported ${formatLabel} file. Suggested name: ${suggestedBase}${extension}. Type a file name and press Enter to save, or Escape to cancel.`,
      'assertive'
    );
  };

  const performExportFormat = async (
    formatId: ExportFormatId,
    formatLabel: string,
    chosenVariant: DocumentContentVariant,
    customFilename: string
  ) => {
    if (exportProgress?.active) return;

    if (validOverrideCount > 0 && saveToTableChecked) {
      persistIfRequested();
    }

    setExportProgress({
      active: true,
      formatLabel,
      percent: 5,
      stage: `Starting ${formatLabel} export...`
    });
    screenReader.announce(`Saving ${customFilename}. Please wait.`, 'polite');

    try {
      const result = await exportDocumentFile(
        formatId,
        {
          book: effectiveBook,
          documentTitle,
          printText: effectivePrintText,
          tableName: activeTableMeta.name,
          settings,
          variant: chosenVariant,
          proofreadOptions,
          customFilename
        },
        (info: FileProgressInfo) => {
          setExportProgress({
            active: true,
            formatLabel,
            percent: info.percent,
            stage: info.stage,
            detail: info.detail
          });
        }
      );

      const outcome = await saveExportToLibraryOrDownload(result.blob, result.filename);
      onExportCompleted?.(outcome.filename, formatId);

      const savedMessage =
        outcome.method === 'desktop-library'
          ? `Saved ${outcome.filename} to your SBraille Library folder`
          : outcome.method === 'android-library'
          ? `Saved ${outcome.filename} to ${outcome.savedPath || 'Downloads/SBraille Library'}`
          : outcome.method === 'web-library'
          ? `Saved ${outcome.filename} to your SBraille Library folder`
          : `Saved and downloaded ${outcome.filename}`;

      setExportProgress({
        active: false,
        formatLabel,
        percent: 100,
        stage: savedMessage,
        completedFile: outcome.filename
      });
      screenReader.announce(savedMessage, 'assertive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to export this file format.';
      setExportProgress({
        active: false,
        formatLabel,
        percent: 0,
        stage: `Export failed: ${msg}`,
        error: msg
      });
      screenReader.announce(`Export failed for ${formatLabel}. ${msg}`, 'assertive');
    }
  };

  const handleConfirmExportFilename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingExport) return;
    const trimmed = exportFilenameInput.trim();
    if (!trimmed) {
      const errMsg = 'Please enter a file name for your exported document.';
      setExportFilenameError(errMsg);
      screenReader.announce(errMsg, 'assertive');
      filenameInputRef.current?.focus();
      return;
    }

    const finalFilename = sanitizeExportFilename(trimmed, pendingExport.extension);
    const target = pendingExport;
    setPendingExport(null);
    setExportFilenameError('');
    void performExportFormat(target.formatId, target.formatLabel, target.variant, finalFilename);
  };

  const handleCopy = (content: string, label: string) => {
    if (isPersonalAccount) {
      const msg = `Direct clipboard copying for ${label} is a paid SBraille Pro feature. On the Free Personal Edition, you can still download clean single-page files anytime—or choose an SBraille Pro plan to unlock instant clipboard copy and full multi-page exports.`;
      screenReader.announce(msg, 'assertive');
      if (onProFeatureBlocked) {
        onProFeatureBlocked(`Copy ${label} to Clipboard`, msg);
      } else {
        onRequestFullLicense?.();
      }
      return;
    }
    navigator.clipboard.writeText(content).then(() => {
      setCopiedType(label);
      screenReader.announce(`Copied ${label} to clipboard`, 'polite');
      setTimeout(() => setCopiedType(null), 2500);
    });
  };

  const isBusy = Boolean(exportProgress?.active);

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={
        asWindow
          ? 'flex-1 overflow-y-auto p-3 sm:p-6 flex justify-center focus:outline-none'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto focus:outline-none'
      }
      role={asWindow ? 'region' : 'dialog'}
      aria-modal={asWindow ? undefined : true}
      aria-labelledby="save-export-title"
    >
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            {asWindow && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5 min-h-[44px]"
                aria-label="Back to Workspace"
              >
                <ArrowLeft className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <Download className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <h1 id="save-export-title" className="text-base sm:text-lg font-bold text-white">
                Save &amp; Export Document
              </h1>
              <p className="text-xs text-slate-400">
                Active Table: {activeTableMeta.name} · {effectiveBook.totalPages}{' '}
                {effectiveBook.totalPages === 1 ? 'page' : 'pages'} · Braille, Word, PDF &amp; Office formats
              </p>
            </div>
          </div>
          {!asWindow && (
            <button
              type="button"
              onClick={() => {
                screenReader.announce('Closed save dialog', 'polite');
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close export dialog"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* PERSONAL ACCOUNT: 6-KEY MANUAL ENTRY UNLIMITED PAGES UNLOCKED BANNER */}
          {isPersonalAccount && isManualSixKeyDocument && (
            <section
              aria-label="6-Key Manual Entry Unlimited Multi-Page Export Unlocked"
              className="rounded-2xl border border-emerald-500/45 bg-emerald-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                <div className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>6-Key Manual Entry Active — Unlimited Pages Export Unlocked on Your Personal Account!</span>
                </div>
                <p>
                  Because this document was typed manually using <strong>6-Key Perkins Braille Entry</strong>, your Personal Use account is allowed to export{' '}
                  <strong className="text-emerald-300">all {totalAvailablePages} {totalAvailablePages === 1 ? 'page' : 'pages'} (unlimited pages)</strong> in a single attempt with clean output.
                </p>
              </div>
            </section>
          )}

          {/* PERSONAL USE ONLY EXPORT RULES & SINGLE-PAGE SELECTOR BANNER (For Imported / Non-6-Key Files) */}
          {isPersonalUseExport && (
            <section
              aria-label="Personal Use Only single-page choice export selector"
              className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                  <div className="font-bold text-amber-300 text-sm">
                    Free Personal Edition — Export Unlimited Pages (1 Page of Your Choice per Attempt)
                  </div>
                  <p>
                    For imported or translated files, you can save and download <strong>unlimited pages every day</strong> with clean output (no forced footer line) by choosing{' '}
                    <strong>1 page at a time</strong> (up to{' '}
                    <strong className="tabular-nums">{registeredUser?.limits.maxExportLinesPerPage || 28} lines</strong> ×{' '}
                    <strong className="tabular-nums">{registeredUser?.limits.maxExportCharsPerLine || 40} characters per line</strong>). Currently selected:{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      Page {selectedSinglePageNumber} of {totalAvailablePages}
                    </strong>
                    . Direct clipboard copy, Proofreading PDF, and full multi-page exports are available in SBraille Pro.{' '}
                    <span className="text-sky-300">(Tip: Documents typed manually with 6-Key Entry export unlimited pages at once!)</span>
                  </p>
                </div>
                {(onProFeatureBlocked || onRequestFullLicense) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onProFeatureBlocked) {
                        onProFeatureBlocked(
                          'Full Multi-Page Book Export & Clipboard Copy',
                          'Export entire multi-page books in one click and copy formatted or unformatted Braille directly to your clipboard with an SBraille Pro plan tailored to your work.'
                        );
                      } else {
                        onRequestFullLicense?.();
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0 min-h-[44px] shadow cursor-pointer whitespace-nowrap"
                  >
                    Explore Pro Plans
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-amber-500/25">
                <label htmlFor="personal-export-page-select" className="text-xs font-bold text-amber-200">
                  Choose Page to Export in This Attempt:
                </label>
                <button
                  type="button"
                  disabled={selectedSinglePageNumber <= 1}
                  onClick={() => {
                    const next = Math.max(1, selectedSinglePageNumber - 1);
                    setSelectedSinglePageNumber(next);
                    screenReader.announce(`Selected Page ${next} of ${totalAvailablePages} for export`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 min-h-[38px] cursor-pointer"
                >
                  ← Prev Page
                </button>
                <select
                  id="personal-export-page-select"
                  value={selectedSinglePageNumber}
                  onChange={(e) => {
                    const next = Math.max(1, Math.min(totalAvailablePages, Number(e.target.value) || 1));
                    setSelectedSinglePageNumber(next);
                    screenReader.announce(`Selected Page ${next} of ${totalAvailablePages} for export`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/60 text-white text-xs font-bold min-h-[38px]"
                >
                  {Array.from({ length: totalAvailablePages }, (_, idx) => idx + 1).map((pg) => (
                    <option key={pg} value={pg}>
                      Page {pg} of {totalAvailablePages}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={selectedSinglePageNumber >= totalAvailablePages}
                  onClick={() => {
                    const next = Math.min(totalAvailablePages, selectedSinglePageNumber + 1);
                    setSelectedSinglePageNumber(next);
                    screenReader.announce(`Selected Page ${next} of ${totalAvailablePages} for export`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 min-h-[38px] cursor-pointer"
                >
                  Next Page →
                </button>
              </div>
            </section>
          )}

          {/* SAVING / EXPORTING PROGRESS STATUS BANNER */}
          {exportProgress && (
            <section
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={`rounded-2xl border p-4 space-y-2.5 ${
                exportProgress.error
                  ? 'bg-rose-950/25 border-rose-500/40'
                  : exportProgress.active
                  ? 'bg-sky-950/25 border-sky-500/40'
                  : 'bg-emerald-950/25 border-emerald-500/40'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {exportProgress.active ? (
                    <Loader2 className="w-5 h-5 text-sky-400 animate-spin shrink-0" aria-hidden="true" />
                  ) : exportProgress.error ? (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {exportProgress.active
                        ? `Saving ${exportProgress.formatLabel}...`
                        : exportProgress.error
                        ? `Could not save ${exportProgress.formatLabel}`
                        : `Saved ${exportProgress.formatLabel}`}
                    </div>
                    <div className="text-xs text-slate-300">
                      {exportProgress.stage}
                      {exportProgress.detail ? ` (${exportProgress.detail})` : ''}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-200 tabular-nums shrink-0">
                  {exportProgress.percent}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={`Saving ${exportProgress.formatLabel}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={exportProgress.percent}
                className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden"
              >
                <div
                  className={`h-full transition-all duration-200 ${
                    exportProgress.error
                      ? 'bg-rose-500'
                      : exportProgress.active
                      ? 'bg-sky-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, exportProgress.percent))}%` }}
                />
              </div>
            </section>
          )}

          {/* UNKNOWN CHARACTERS CHECK & DOT ASSIGNMENT */}
          <section
            className={`rounded-2xl border p-4 space-y-3.5 ${
              unknownChars.length > 0
                ? 'bg-amber-950/15 border-amber-500/40'
                : 'bg-emerald-950/10 border-emerald-500/30'
            }`}
            aria-labelledby="unknown-chars-heading"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {unknownChars.length > 0 ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <h2 id="unknown-chars-heading" className="text-sm sm:text-base font-bold text-white">
                    {unknownChars.length > 0
                      ? `Unknown Characters Found (${unknownChars.length})`
                      : 'Character Check Passed — No Unknown Characters'}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    {unknownChars.length > 0
                      ? `Your document contains ${unknownChars.length} ${unknownChars.length === 1 ? 'character' : 'characters'} not yet defined in ${activeTableMeta.name}. Type Braille dots for each character below so your exported file embosses accurately.`
                      : `Every character in this document is recognized cleanly by ${activeTableMeta.name}.`}
                  </p>
                </div>
              </div>

              {onOpenTableCustomiser && (
                <button
                  type="button"
                  onClick={onOpenTableCustomiser}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1.5 min-h-[44px] shrink-0"
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Customise Table Rules</span>
                </button>
              )}
            </div>

            {appliedBanner && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{appliedBanner}</span>
              </div>
            )}

            {unknownChars.length > 0 && (
              <>
                <div
                  id="export-dot-typing-tip"
                  className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-300 space-y-1.5"
                >
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Tip: How to Type Braille Dots for an Unknown Character</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 leading-relaxed text-slate-300">
                    <li>
                      <strong>Single cell using dot numbers (1 to 6):</strong> Type digits together, such as{' '}
                      <code className="text-amber-300 font-mono">146</code> or{' '}
                      <code className="text-amber-300 font-mono">1-4-6</code> for Dots 1-4-6 (⠩).
                    </li>
                    <li>
                      <strong>Multiple cells:</strong> Separate each cell with a space or plus sign, such as{' '}
                      <code className="text-amber-300 font-mono">45 14</code> (Dot 4-5 followed by Dots 1-4, e.g. ⠘⠉ for ©) or{' '}
                      <code className="text-amber-300 font-mono">4 15</code> (⠈⠑ for €).
                    </li>
                    <li>
                      <strong>TalkBack Braille Keyboard / Unicode Dots:</strong> You may also type Braille dots directly (e.g.{' '}
                      <code className="text-amber-300 font-mono braille-font">⠘⠉</code>) or type{' '}
                      <code className="text-amber-300 font-mono">0</code> for a blank space cell.
                    </li>
                  </ul>
                </div>

                <div className="space-y-3" role="list" aria-label="Unknown characters awaiting Braille dots">
                  {unknownChars.map((item, idx) => {
                    const inputId = `unknown-char-dots-${idx}`;
                    const tipId = `unknown-char-tip-${idx}`;
                    const statusId = `unknown-char-status-${idx}`;
                    const currentVal = dotInputs[item.char] || '';
                    const parsed = parsedEntries[item.char];
                    const isValid = Boolean(parsed?.hasValue && !parsed.error && parsed.ascii.length > 0);

                    return (
                      <div
                        key={item.codePoint + idx}
                        role="listitem"
                        className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="min-w-[48px] h-12 px-2.5 rounded-xl bg-amber-500/20 border-2 border-amber-400 text-amber-200 font-extrabold text-2xl flex items-center justify-center shrink-0 select-text"
                              aria-hidden="true"
                            >
                              {item.char}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm sm:text-base font-bold text-white">
                                Unknown Letter / Symbol: <span className="text-amber-300 text-lg font-extrabold">{item.char}</span>
                              </div>
                              <div className="text-xs text-slate-300 mt-0.5">
                                Appears {item.count} {item.count === 1 ? 'time' : 'times'} · Example: &ldquo;{item.sampleContext}&rdquo;
                              </div>
                            </div>
                          </div>

                          <div
                            id={statusId}
                            className="text-xs font-semibold shrink-0"
                            aria-live="polite"
                          >
                            {isValid ? (
                              <span className="text-emerald-300">
                                Assigned: <span className="braille-font text-base text-amber-300">{parsed.unicode}</span>{' '}
                                ({parsed.dotsLabel})
                              </span>
                            ) : parsed?.error ? (
                              <span className="text-rose-300">{parsed.error}</span>
                            ) : (
                              <span className="text-amber-300">Needs dots</span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={inputId}
                            className="block text-xs sm:text-sm font-semibold text-slate-100"
                          >
                            Type Braille dots for {item.char}:
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id={inputId}
                              type="text"
                              value={currentVal}
                              onChange={(e) =>
                                setDotInputs((prev) => ({
                                  ...prev,
                                  [item.char]: e.target.value
                                }))
                              }
                              aria-describedby={`${tipId} export-dot-typing-tip ${statusId}`}
                              placeholder="Example: 45 14 (for 2 cells) or 146 (for 1 cell) or type ⠘⠉"
                              className={`flex-1 bg-slate-900 border rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none min-h-[44px] font-mono ${
                                parsed?.error
                                  ? 'border-rose-500 focus:border-rose-400'
                                  : isValid
                                  ? 'border-emerald-500/60 focus:border-emerald-400'
                                  : 'border-slate-700 focus:border-amber-400'
                              }`}
                            />
                            {currentVal && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDotInputs((prev) => {
                                    const copy = { ...prev };
                                    delete copy[item.char];
                                    return copy;
                                  })
                                }
                                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 min-h-[44px]"
                                aria-label={`Clear dots for ${item.char}`}
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <p id={tipId} className="text-[11px] text-slate-400">
                            Tip: Enter dot numbers 1–6 (e.g. <code>45 14</code> for Dot 4-5 then Dots 1-4) or type Braille dots directly.
                            {isValid && (
                              <span className="text-emerald-300 ml-1">
                                BRF output: <code>{parsed.ascii}</code> ({asciiToDotsLabel(parsed.ascii)}).
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
                  <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={saveToTableChecked}
                      onChange={(e) => setSaveToTableChecked(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-600 text-amber-500"
                    />
                    <span>
                      Also save these dot mappings into <strong>{activeTableMeta.name}</strong> for future documents
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleApplyDotsClick}
                    disabled={validOverrideCount === 0}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition min-h-[44px] shrink-0 flex items-center justify-center gap-1.5 ${
                      validOverrideCount > 0
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Apply Assigned Dots ({validOverrideCount}/{unknownChars.length})
                    </span>
                  </button>
                </div>

                {unresolvedCount > 0 && validOverrideCount > 0 && (
                  <p className="text-xs text-amber-300">
                    {validOverrideCount} {validOverrideCount === 1 ? 'character is' : 'characters are'} ready and will automatically appear in your downloads below. {unresolvedCount} still need dots.
                  </p>
                )}
              </>
            )}
          </section>

          {/* SECTION 1: BRAILLE EMBOSSER & DISPLAY FORMATS */}
          <section className="space-y-3" aria-labelledby="export-braille-formats-heading">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <h2 id="export-braille-formats-heading" className="text-sm font-bold uppercase tracking-wider text-emerald-300">
                Braille Embosser &amp; Display Formats
              </h2>
            </div>

            {/* Formatted .BRF */}
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/10 hover:bg-emerald-950/20 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-bold text-white text-sm sm:text-base">Formatted .BRF</span>
                  <span className="text-xs font-semibold text-emerald-400">· Recommended for Braille Embossers</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Includes binding margins, headers, page numbers, and standard form-feed page breaks for physical Braille printing.
                </p>
                <div className="text-xs text-slate-400 mt-1 tabular-nums">
                  Total pages: {effectiveBook.totalPages}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('brf-formatted', 'Formatted .BRF')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition shadow flex items-center gap-1.5 min-h-[44px]"
                  aria-label="Download Formatted BRF file"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download .brf</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(effectiveBook.formattedBrf, 'Formatted BRF')}
                  aria-disabled={isPersonalAccount}
                  className={`px-2.5 py-2 rounded-lg border transition min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 cursor-pointer ${
                    isPersonalAccount
                      ? 'border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-950/50'
                      : 'border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                  aria-label={
                    isPersonalAccount
                      ? 'Copy formatted BRF — SBraille Pro feature'
                      : 'Copy formatted BRF to clipboard'
                  }
                  title={
                    isPersonalAccount
                      ? 'SBraille Pro feature — click to explore Pro plans'
                      : 'Copy to clipboard'
                  }
                >
                  {isPersonalAccount ? (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold">Pro</span>
                    </>
                  ) : copiedType === 'Formatted BRF' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Unformatted .BRF */}
            <div className="p-4 rounded-xl border border-slate-700 bg-slate-800/40 hover:bg-slate-800/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-bold text-white text-sm sm:text-base">Unformatted .BRF</span>
                  <span className="text-xs font-medium text-slate-400">· Continuous Braille Stream</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Pure continuous Braille stream with no margins, headers, footers, page numbers, or forced line breaks. Ideal for Braille displays and unformatted Braille documents.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('brf-unformatted', 'Unformatted .BRF')}
                  className="px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center gap-1.5 min-h-[44px]"
                  aria-label="Download Unformatted BRF file"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download .brf</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(effectiveBook.unformattedBrf, 'Unformatted BRF')}
                  aria-disabled={isPersonalAccount}
                  className={`px-2.5 py-2 rounded-lg border transition min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 cursor-pointer ${
                    isPersonalAccount
                      ? 'border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-950/50'
                      : 'border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                  aria-label={
                    isPersonalAccount
                      ? 'Copy unformatted BRF — SBraille Pro feature'
                      : 'Copy unformatted BRF to clipboard'
                  }
                  title={
                    isPersonalAccount
                      ? 'SBraille Pro feature — click to explore Pro plans'
                      : 'Copy to clipboard'
                  }
                >
                  {isPersonalAccount ? (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold">Pro</span>
                    </>
                  ) : copiedType === 'Unformatted BRF' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* .BRL & .PEF compact grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-800/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-semibold text-white text-sm">Braille Ready (.BRL)</div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Classic .brl ASCII Braille file compatible with BrailleNote, Duxbury, and legacy embossers.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('brl', 'Braille .BRL')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 disabled:opacity-50 text-slate-100 text-xs font-semibold transition flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Download className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Download .brl</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-800/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white text-sm">Portable Embosser Format (.PEF)</span>
                    {registeredUser && !registeredUser.features.allowPefExport && (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-300 font-medium">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Pro</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    ISO/DAISY XML Braille book standard with Unicode dots and page metadata.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('pef', 'PEF Braille XML')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 disabled:opacity-50 text-slate-100 text-xs font-semibold transition flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Download className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Download .pef</span>
                </button>
              </div>
            </div>

            {/* Unicode Braille .TXT (Formatted & Unformatted) */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-white text-sm">Unicode Braille Dots (.TXT)</span>
                <p className="text-xs text-slate-400 mt-0.5">
                  Universal Unicode Braille symbols (⠁⠃⠉) for modern text editors, phones, and screen readers — formatted or unformatted (no margins, headers, footers, page numbers, or forced new lines).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('txt-braille', 'Formatted Unicode Braille .TXT', 'braille')}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 disabled:opacity-50 text-slate-200 text-xs font-medium transition flex items-center gap-1.5 min-h-[44px]"
                  aria-label="Download Formatted Unicode Braille text file"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Formatted .txt</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExportFormat('txt-braille-unformatted', 'Unformatted Unicode Braille .TXT', 'braille')}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5 min-h-[44px]"
                  aria-label="Download Unformatted Unicode Braille text file"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Unformatted .txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(effectiveBook.unformattedUnicode, 'Unformatted Unicode Braille')}
                  aria-disabled={isPersonalAccount}
                  className={`px-2.5 py-2 rounded-lg border transition min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 cursor-pointer ${
                    isPersonalAccount
                      ? 'border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-950/50'
                      : 'border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                  aria-label={
                    isPersonalAccount
                      ? 'Copy unformatted Unicode Braille — SBraille Pro feature'
                      : 'Copy unformatted Unicode Braille to clipboard'
                  }
                  title={
                    isPersonalAccount
                      ? 'SBraille Pro feature — click to explore Pro plans'
                      : 'Copy unformatted Unicode Braille to clipboard'
                  }
                >
                  {isPersonalAccount ? (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold">Pro</span>
                    </>
                  ) : copiedType === 'Unformatted Unicode Braille' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* SECTION 1.5: SIGHTED EDITOR PROOFREADING PDF (OVERLAID BRAILLE-TO-PRINT SIMULATION) */}
          <section
            className="rounded-2xl border border-amber-500/40 bg-amber-950/15 p-4 space-y-3.5"
            aria-labelledby="export-proofread-pdf-heading"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <h2 id="export-proofread-pdf-heading" className="text-sm sm:text-base font-bold text-white">
                    Print-Readable Proofreading PDF (Overlaid Braille-to-Print Simulation)
                  </h2>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Designed specifically for sighted editors and proofreaders. Exports every formatted Braille page ({effectiveBook.totalPages}{' '}
                  {effectiveBook.totalPages === 1 ? 'page' : 'pages'}) with razor-sharp vector 6-dot Braille cells, binding margins, line numbers, back-translated print lines, and an overlaid cell-by-cell Braille-to-print character simulation.
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  handleExportFormat(
                    'pdf-proofread',
                    'Print-Readable Proofreading PDF (.PDF)',
                    'braille'
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs transition shadow flex items-center justify-center gap-1.5 min-h-[44px] shrink-0 whitespace-nowrap"
                aria-label="Download Print-Readable Braille-to-Print Proofreading PDF"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Proofreading .pdf</span>
              </button>
            </div>

            {/* Proofreading Simulation Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div
                role="radiogroup"
                aria-label="Braille-to-Print Overlay Simulation Style"
                className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={proofreadOptions.overlayMode === 'interline-and-overlay'}
                  onClick={() =>
                    setProofreadOptions((prev) => ({ ...prev, overlayMode: 'interline-and-overlay' }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] ${
                    proofreadOptions.overlayMode === 'interline-and-overlay'
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Interline + Cell Overlay
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={proofreadOptions.overlayMode === 'direct-overlay'}
                  onClick={() =>
                    setProofreadOptions((prev) => ({ ...prev, overlayMode: 'direct-overlay' }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] ${
                    proofreadOptions.overlayMode === 'direct-overlay'
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Direct Print-Over-Dots (SimBraille)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200">
                <label className="flex items-center gap-2 cursor-pointer min-h-[38px]">
                  <input
                    type="checkbox"
                    checked={proofreadOptions.showEmptySockets}
                    onChange={(e) =>
                      setProofreadOptions((prev) => ({ ...prev, showEmptySockets: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-600 accent-amber-400"
                  />
                  <span>Show unraised dot sockets</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer min-h-[38px]">
                  <input
                    type="checkbox"
                    checked={proofreadOptions.showLineNumbersAndMargin}
                    onChange={(e) =>
                      setProofreadOptions((prev) => ({
                        ...prev,
                        showLineNumbersAndMargin: e.target.checked
                      }))
                    }
                    className="w-4 h-4 rounded border-slate-600 accent-amber-400"
                  />
                  <span>Line numbers &amp; binding margin guide</span>
                </label>
              </div>
            </div>

            {/* Live Mini Sighted-Editor Proofreading Preview */}
            <div className="rounded-xl bg-white text-slate-950 p-3 border border-slate-300 space-y-1.5 overflow-x-auto">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>
                  Live Proofing Preview · Page {proofreadPreviewSample.pageNumber}, Line{' '}
                  {String(proofreadPreviewSample.lineNumber).padStart(2, '0')}
                </span>
                <span className="text-blue-700">
                  {proofreadOptions.overlayMode === 'direct-overlay'
                    ? 'Print character overlaid directly on 6-dot cells'
                    : 'Print line above + cell character aligned below dots'}
                </span>
              </div>
              {proofreadPreviewSample.print && (
                <div className="text-xs font-bold text-blue-900 border-b border-slate-200 pb-1">
                  {proofreadPreviewSample.print}
                </div>
              )}
              <div className="flex items-center gap-1 pt-0.5">
                {Array.from(proofreadPreviewSample.unicode).map((uChar, idx) => {
                  const aChar = proofreadPreviewSample.ascii[idx] || ' ';
                  return (
                    <div
                      key={idx}
                      className="w-6 shrink-0 flex flex-col items-center justify-center relative py-0.5 rounded bg-slate-50 border border-slate-200"
                    >
                      <span className="text-lg leading-none text-black braille-font font-bold">{uChar}</span>
                      {proofreadOptions.overlayMode === 'direct-overlay' ? (
                        aChar !== ' ' && (
                          <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-black text-blue-700/60">
                            {aChar}
                          </span>
                        )
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-blue-700 leading-tight">
                          {aChar === ' ' ? '·' : aChar}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 2: WORD, PDF & FAMOUS DOCUMENT FORMATS */}
          <section className="space-y-3 pt-2 border-t border-slate-800" aria-labelledby="export-doc-formats-heading">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-400" aria-hidden="true" />
                <h2 id="export-doc-formats-heading" className="text-sm font-bold uppercase tracking-wider text-sky-300">
                  Word, PDF &amp; Office Document Formats
                </h2>
              </div>

              {/* Accessible Print vs Unicode Braille content selector */}
              <div
                role="radiogroup"
                aria-label="Content to place inside Word, PDF, RTF, ODT, HTML, and Markdown exports"
                className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={docContentVariant === 'print'}
                  onClick={() => {
                    setDocContentVariant('print');
                    screenReader.announce('Document exports will contain readable print text', 'polite');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] ${
                    docContentVariant === 'print'
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Print Text
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={docContentVariant === 'braille'}
                  onClick={() => {
                    setDocContentVariant('braille');
                    screenReader.announce('Document exports will contain Unicode Braille dots', 'polite');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[38px] ${
                    docContentVariant === 'braille'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Braille Dots (⠁⠃⠉)
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Currently exporting{' '}
              <strong className="text-slate-200">
                {docContentVariant === 'print' ? 'Readable Print Text' : 'Unicode Braille Dots'}
              </strong>{' '}
              into Word (.docx, .doc), PDF, RTF, ODT, HTML, and Markdown files.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DOCUMENT_FORMATS.map((fmt) => (
                <div
                  key={fmt.id}
                  className="p-3.5 rounded-xl border border-slate-800 bg-slate-800/35 hover:bg-slate-800/55 transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-white text-sm">{fmt.label}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{fmt.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleExportFormat(
                          fmt.id,
                          fmt.label,
                          fmt.id === 'txt-print' ? 'print' : undefined
                        )
                      }
                      className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 min-h-[44px] disabled:opacity-50 ${
                        fmt.accent === 'sky'
                          ? 'bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200'
                          : fmt.accent === 'amber'
                          ? 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200'
                          : 'bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-100'
                      }`}
                      aria-label={`Download ${fmt.label}`}
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Download {fmt.extLabel}</span>
                    </button>
                    {fmt.id === 'txt-print' && (
                      <button
                        type="button"
                        onClick={() => handleCopy(effectivePrintText, 'Print Text')}
                        aria-disabled={isPersonalAccount}
                        className={`px-2.5 py-2 rounded-lg border transition min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 cursor-pointer ${
                          isPersonalAccount
                            ? 'border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-950/50'
                            : 'border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        aria-label={
                          isPersonalAccount
                            ? 'Copy Print Text — SBraille Pro feature'
                            : 'Copy Print Text to clipboard'
                        }
                        title={
                          isPersonalAccount
                            ? 'SBraille Pro feature — click to explore Pro plans'
                            : 'Copy to clipboard'
                        }
                      >
                        {isPersonalAccount ? (
                          <>
                            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="text-xs font-semibold">Pro</span>
                          </>
                        ) : copiedType === 'Print Text' ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>

      {/* NAME EXPORTED DOCUMENT FILE PROMPT */}
      {pendingExport && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-filename-dialog-title"
          aria-describedby="export-filename-dialog-desc"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPendingExport(null);
              setExportFilenameError('');
              screenReader.announce('Cancelled file name prompt', 'polite');
            }
          }}
        >
          <form
            onSubmit={handleConfirmExportFilename}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <Download className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <h2
                  id="export-filename-dialog-title"
                  className="text-base font-bold text-white truncate"
                >
                  Name Exported File
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingExport(null);
                  setExportFilenameError('');
                  screenReader.announce('Cancelled file name prompt', 'polite');
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Cancel export file naming"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p id="export-filename-dialog-desc" className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Enter a name for your <strong className="text-white">{pendingExport.formatLabel}</strong> file before saving.
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="export-filename-input"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-300"
                >
                  File Name
                </label>
                <div className="flex items-stretch gap-2">
                  <input
                    ref={filenameInputRef}
                    id="export-filename-input"
                    type="text"
                    value={exportFilenameInput}
                    onChange={(e) => {
                      setExportFilenameInput(e.target.value);
                      if (exportFilenameError) setExportFilenameError('');
                    }}
                    placeholder="Enter document name"
                    autoComplete="off"
                    aria-invalid={Boolean(exportFilenameError)}
                    aria-describedby="export-filename-preview"
                    className={`flex-1 bg-slate-950 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none min-h-[44px] ${
                      exportFilenameError
                        ? 'border-rose-500 focus:border-rose-400'
                        : 'border-slate-700 focus:border-emerald-400'
                    }`}
                  />
                  <span
                    className="px-3 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-emerald-300 flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    {pendingExport.extension}
                  </span>
                </div>

                {exportFilenameError ? (
                  <p role="alert" className="text-xs text-rose-400 font-medium pt-0.5">
                    {exportFilenameError}
                  </p>
                ) : (
                  <p id="export-filename-preview" className="text-xs text-slate-400 pt-0.5 break-all">
                    Will save as:{' '}
                    <span className="font-mono text-slate-200">
                      {sanitizeExportFilename(exportFilenameInput || 'SBraille_Document', pendingExport.extension)}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPendingExport(null);
                  setExportFilenameError('');
                  screenReader.announce('Cancelled file name prompt', 'polite');
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold transition shadow flex items-center gap-1.5 min-h-[44px]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Save &amp; Export</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
