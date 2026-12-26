import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  X,
  Printer,
  Usb,
  Cable,
  Network,
  Monitor,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Sliders,
  Layers,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  StopCircle,
  Loader2,
  Minus,
  Plus
} from 'lucide-react';
import {
  FormattedBook,
  PageLayoutSettings,
  EmbosserConfig,
  EmbosserConnectionMode,
  LiblouisTableId
} from '../types/braille';
import {
  EMBOSSER_CATALOG,
  EMBOSSER_BRANDS,
  DEFAULT_EMBOSSER_CONFIG,
  getEmbosserModel,
  getEmbosserProtocolProfile,
  checkSheetFitsEmbosser,
  buildHardwareInitHeader,
  formatReadableInitSequence,
  buildEmbosserResetBytes,
  getEmbossCapabilities,
  buildEmbossPayload,
  buildEmbosserTestPagePayload,
  embossViaWebUSB,
  embossViaWebSerial,
  embossViaSystemPrint,
  downloadRawEmbossSpool,
  formatEstimatedTime,
  EmbossProgress
} from '../utils/embosserEngine';
import { asciiToUnicode } from '../utils/brailleCore';
import { translateTextToAsciiBraille } from '../utils/liblouisTables';
import { screenReader } from '../utils/screenReaderAssistant';
import {
  MANDATORY_SBRAILLE_LAST_LINE,
  isPersonalUseRestrictedUser,
  type RegisteredSBrailleUser
} from '../types/adminConfig';

interface EmbossModalProps {
  isOpen: boolean;
  asWindow?: boolean;
  book: FormattedBook;
  documentTitle: string;
  currentPage: number;
  tableId?: LiblouisTableId;
  settings: PageLayoutSettings;
  registeredUser?: RegisteredSBrailleUser | null;
  isManualSixKeyDocument?: boolean;
  onRequestFullLicense?: () => void;
  onProFeatureBlocked?: (featureName: string, description?: string) => void;
  onEmbossCompleted?: (pagesEmbossed: number) => void;
  onUpdateEmbosserConfig: (next: EmbosserConfig) => void;
  onOpenEmbosserSettings?: () => void;
  onEmbossingStateChange?: (active: boolean, abortNow: () => void) => void;
  onClose: () => void;
}

const BRAND_ORDER = EMBOSSER_BRANDS;

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200];

export const EmbossModal: React.FC<EmbossModalProps> = ({
  isOpen,
  asWindow = false,
  book,
  documentTitle,
  currentPage,
  tableId = 'ur-pk-g2',
  settings,
  registeredUser,
  isManualSixKeyDocument = false,
  onRequestFullLicense,
  onProFeatureBlocked,
  onEmbossCompleted,
  onUpdateEmbosserConfig,
  onOpenEmbosserSettings,
  onEmbossingStateChange,
  onClose
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isPersonalAccount = useMemo(
    () => isPersonalUseRestrictedUser(registeredUser),
    [registeredUser]
  );

  // If the user typed their document manually using 6-key entry, Personal accounts can emboss unlimited pages in one attempt!
  const isPersonalUseEmboss = useMemo(
    () => isPersonalAccount && !isManualSixKeyDocument,
    [isPersonalAccount, isManualSixKeyDocument]
  );

  const config: EmbosserConfig = useMemo(
    () => ({
      ...DEFAULT_EMBOSSER_CONFIG,
      ...(settings.embosser || {})
    }),
    [settings.embosser]
  );

  const model = useMemo(() => getEmbosserModel(config.modelId), [config.modelId]);
  const capabilities = useMemo(() => getEmbossCapabilities(), []);

  const totalBookPages = Math.max(1, book.pages.length);
  const [pageRange, setPageRange] = useState<'all' | 'current' | 'custom'>('all');
  const [fromPage, setFromPage] = useState<number>(1);
  const [toPage, setToPage] = useState<number>(totalBookPages);
  const [personalChosenPage, setPersonalChosenPage] = useState<number>(
    Math.max(1, Math.min(totalBookPages, currentPage || 1))
  );
  const [copies, setCopies] = useState<number>(config.copies || 1);

  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const [previewFormat, setPreviewFormat] = useState<'dots' | 'ascii'>('dots');
  const [showAdvancedProtocol, setShowAdvancedProtocol] = useState<boolean>(false);

  const [isEmbossing, setIsEmbossing] = useState<boolean>(false);
  const [progress, setProgress] = useState<EmbossProgress | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    setToPage(prev => Math.min(Math.max(1, prev), totalBookPages));
    setFromPage(prev => Math.min(Math.max(1, prev), totalBookPages));
    setPersonalChosenPage(prev => Math.min(Math.max(1, prev), totalBookPages));
  }, [totalBookPages]);

  useEffect(() => {
    if (isOpen) {
      setToPage(totalBookPages);
      setPersonalChosenPage(Math.max(1, Math.min(totalBookPages, currentPage || 1)));
      setCopies(isPersonalUseEmboss ? 1 : config.copies || 1);
      setPreviewIdx(0);
      setStatusMessage(null);
      setTimeout(() => containerRef.current?.focus(), 40);
    } else {
      abortControllerRef.current?.abort();
    }
  }, [isOpen, totalBookPages, config.copies, isPersonalUseEmboss, currentPage]);

  useEffect(() => {
    if (!onEmbossingStateChange) return;
    onEmbossingStateChange(isEmbossing, () => {
      abortControllerRef.current?.abort();
      setIsEmbossing(false);
    });
    return () => {
      onEmbossingStateChange(false, () => {});
    };
  }, [isEmbossing, onEmbossingStateChange]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEmbossing) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isEmbossing, onClose]);

  const payload = useMemo(() => {
    return buildEmbossPayload(book, settings, { ...config, copies: isPersonalUseEmboss ? 1 : copies }, {
      pageRange: isPersonalUseEmboss ? 'current' : pageRange,
      currentPage: isPersonalUseEmboss ? personalChosenPage : currentPage,
      fromPage: isPersonalUseEmboss ? personalChosenPage : fromPage,
      toPage: isPersonalUseEmboss ? personalChosenPage : toPage,
      copies: isPersonalUseEmboss ? 1 : copies,
      personalUseFirstPageOnly: isPersonalUseEmboss,
      maxLinesPerPage: registeredUser?.limits.maxExportLinesPerPage || 28,
      maxCharsPerLine: registeredUser?.limits.maxExportCharsPerLine || 40
    });
  }, [
    book,
    settings,
    config,
    pageRange,
    currentPage,
    fromPage,
    toPage,
    personalChosenPage,
    copies,
    isPersonalUseEmboss,
    registeredUser
  ]);

  const safePreviewIdx = Math.min(previewIdx, Math.max(0, payload.previewPages.length - 1));
  const activePreviewPage = payload.previewPages[safePreviewIdx];

  if (!isOpen) return null;

  const updateConfig = (patch: Partial<EmbosserConfig>) => {
    const next: EmbosserConfig = { ...config, ...patch };
    onUpdateEmbosserConfig(next);
  };

  const handleModelChange = (modelId: string) => {
    const nextModel = getEmbosserModel(modelId);
    const nextProfile = getEmbosserProtocolProfile(nextModel);
    updateConfig({
      modelId,
      interpoint: nextModel.supportsInterpoint ? config.interpoint : false,
      eightDot: nextModel.supports8Dot ? config.eightDot : false,
      sendHardwareInit: nextProfile.isSwellGraphics ? false : config.sendHardwareInit,
      baudRate: config.baudRate || nextProfile.recommendedBaud
    });
    screenReader.announce(`Selected embosser ${nextModel.name}. Protocol: ${nextProfile.label}.`, 'polite');
  };

  const handleSendFormFeedReset = async () => {
    if (isEmbossing) return;
    const resetBytes = buildEmbosserResetBytes(true);
    try {
      if (config.connectionMode === 'usb') {
        await embossViaWebUSB(resetBytes, () => {});
        const msg = 'Sent reset and form-feed eject command to your USB embosser.';
        setStatusMessage({ type: 'success', text: msg });
        screenReader.announce(msg, 'assertive');
      } else if (config.connectionMode === 'serial') {
        await embossViaWebSerial(resetBytes, config, () => {});
        const msg = 'Sent reset and form-feed eject command to your Serial embosser.';
        setStatusMessage({ type: 'success', text: msg });
        screenReader.announce(msg, 'assertive');
      } else {
        setStatusMessage({
          type: 'info',
          text: 'Paper eject reset works on direct USB or Serial connections.'
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send eject command.';
      setStatusMessage({ type: 'error', text: msg });
    }
  };

  const handleCopiesChange = (nextVal: number) => {
    const clamped = Math.max(1, Math.min(99, nextVal));
    setCopies(clamped);
    updateConfig({ copies: clamped });
  };

  const checkEmbossDailyQuota = (): boolean => {
    return true;
  };

  const runEmbossJob = async (isTestPage: boolean) => {
    if (isEmbossing) return;
    if (!checkEmbossDailyQuota()) return;

    const jobPayload = isTestPage
      ? buildEmbosserTestPagePayload(settings, config)
      : payload;
    const jobLabel = isTestPage ? `${documentTitle || 'SBraille'} - Calibration Test Page` : (documentTitle || 'SBraille Document');

    setStatusMessage(null);
    setProgress(null);

    if (config.connectionMode === 'system-print') {
      try {
        embossViaSystemPrint(jobPayload.rawText, jobLabel);
        onEmbossCompleted?.(jobPayload.totalPagesAllCopies);
        const msg = isTestPage
          ? 'Sent 1-page calibration test sheet to the OS Print / Embosser dialog. Choose your Braille embosser driver.'
          : `Sent ${jobPayload.totalPagesAllCopies} Braille page${jobPayload.totalPagesAllCopies === 1 ? '' : 's'} to the OS Print / Embosser queue.`;
        setStatusMessage({ type: 'success', text: msg });
        screenReader.announce(msg, 'assertive');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to open OS Embosser print queue.';
        setStatusMessage({ type: 'error', text: msg });
        screenReader.announce(msg, 'assertive');
      }
      return;
    }

    if (config.connectionMode === 'network') {
      const base = isTestPage ? 'SBraille_Embosser_TestPage' : (documentTitle || 'SBraille_Emboss_Job');
      const fileName = downloadRawEmbossSpool(jobPayload.bytes, base, 'prn');
      onEmbossCompleted?.(jobPayload.totalPagesAllCopies);
      const msg = `Downloaded raw embosser spool "${fileName}" (${jobPayload.byteLength.toLocaleString()} bytes). Send it to ${config.networkHost}:${config.networkPort} using the command below.`;
      setStatusMessage({ type: 'success', text: msg });
      screenReader.announce(msg, 'assertive');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsEmbossing(true);

    try {
      if (config.connectionMode === 'usb') {
        const res = await embossViaWebUSB(
          jobPayload.bytes,
          p => setProgress(p),
          controller.signal
        );
        onEmbossCompleted?.(jobPayload.totalPagesAllCopies);
        const msg = isTestPage
          ? `Calibration Test Page sent via USB to ${res.deviceName} (${res.bytesSent.toLocaleString()} bytes).`
          : `Embossing complete! Sent ${jobPayload.totalPagesAllCopies} page${jobPayload.totalPagesAllCopies === 1 ? '' : 's'} (${res.bytesSent.toLocaleString()} bytes) directly to ${res.deviceName}.`;
        setStatusMessage({ type: 'success', text: msg });
        screenReader.announce(msg, 'assertive');
      } else if (config.connectionMode === 'serial') {
        const res = await embossViaWebSerial(
          jobPayload.bytes,
          config,
          p => setProgress(p),
          controller.signal
        );
        onEmbossCompleted?.(jobPayload.totalPagesAllCopies);
        const msg = isTestPage
          ? `Calibration Test Page sent to ${res.portLabel} (${res.bytesSent.toLocaleString()} bytes).`
          : `Embossing complete! Streamed ${jobPayload.totalPagesAllCopies} page${jobPayload.totalPagesAllCopies === 1 ? '' : 's'} (${res.bytesSent.toLocaleString()} bytes) to ${res.portLabel}.`;
        setStatusMessage({ type: 'success', text: msg });
        screenReader.announce(msg, 'assertive');
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Direct embossing failed.';
      const isCancelled = rawMsg.toLowerCase().includes('no device selected') || rawMsg.toLowerCase().includes('no port selected') || rawMsg.toLowerCase().includes('cancelled');
      setStatusMessage({
        type: isCancelled ? 'info' : 'error',
        text: isCancelled
          ? 'Embossing cancelled or no device was picked. You can retry or switch to OS Embosser Print Queue.'
          : rawMsg
      });
      screenReader.announce(rawMsg, 'assertive');
    } finally {
      setIsEmbossing(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelActiveJob = () => {
    abortControllerRef.current?.abort();
    screenReader.announce('Cancelling active embossing stream', 'assertive');
  };

  const handleDownloadBrfCopy = () => {
    if (!checkEmbossDailyQuota()) return;
    const fileName = downloadRawEmbossSpool(payload.bytes, documentTitle || 'SBraille_Emboss_Job', 'brf');
    onEmbossCompleted?.(payload.totalPagesAllCopies);
    const msg = `Saved formatted embosser file ${fileName}.`;
    setStatusMessage({ type: 'success', text: msg });
    screenReader.announce(msg, 'polite');
  };

  const safeSpoolName = `${(documentTitle || 'SBraille_Emboss_Job').replace(/[^a-zA-Z0-9_\-.]/g, '_')}.prn`;
  const lanCommands = [
    {
      id: 'nc',
      label: 'macOS / Linux Direct TCP Port 9100',
      cmd: `nc -w 2 ${config.networkHost || '192.168.1.50'} ${config.networkPort || 9100} < "${safeSpoolName}"`
    },
    {
      id: 'win',
      label: 'Windows Raw Embosser Queue',
      cmd: `copy /b "${safeSpoolName}" "\\\\localhost\\BrailleEmbosser"`
    },
    {
      id: 'cups',
      label: 'CUPS Raw Braille Queue',
      cmd: `lp -d BrailleEmbosser -o raw "${safeSpoolName}"`
    }
  ];

  const handleCopyCommand = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(id);
      screenReader.announce('Copied embosser command to clipboard', 'polite');
      setTimeout(() => setCopiedCmd(null), 2000);
    } catch {
      screenReader.announce('Unable to copy automatically. Select the command text manually.', 'polite');
    }
  };

  const primaryCtaLabel =
    config.connectionMode === 'usb'
      ? 'Emboss Now via USB'
      : config.connectionMode === 'serial'
      ? 'Emboss Now via Serial / COM'
      : config.connectionMode === 'system-print'
      ? 'Send to OS Embosser Queue'
      : 'Download Raw Spool (.prn)';

  const connectionCards: Array<{
    id: EmbosserConnectionMode;
    title: string;
    subtitle: string;
    availability: string;
    available: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'usb',
      title: 'Direct USB (WebUSB)',
      subtitle: 'Stream directly to USB Braille embossers without extra software',
      availability: capabilities.webUsb ? 'Supported in this browser' : 'Use Chrome/Edge or OS Queue',
      available: capabilities.webUsb,
      icon: Usb
    },
    {
      id: 'serial',
      title: 'Serial / COM (WebSerial)',
      subtitle: 'RS-232 or USB-to-Serial port for Braillo, Enabling, Mountbatten',
      availability: capabilities.webSerial ? 'Supported in this browser' : 'Use Desktop Chrome/Edge',
      available: capabilities.webSerial,
      icon: Cable
    },
    {
      id: 'system-print',
      title: 'OS Embosser Print Queue',
      subtitle: 'Windows Generic/Text-Only, Index, ViewPlus Tiger & CUPS drivers',
      availability: 'Available on all devices',
      available: true,
      icon: Monitor
    },
    {
      id: 'network',
      title: 'LAN Port 9100 & Raw Spool',
      subtitle: 'Generate raw .prn spool with escape headers for network embossers',
      availability: 'Available on all devices',
      available: true,
      icon: Network
    }
  ];

  const protocolProfile = getEmbosserProtocolProfile(model);
  const sheetFit = checkSheetFitsEmbosser(model, settings);
  const readableInitPreview = formatReadableInitSequence(
    buildHardwareInitHeader(model, settings, { ...config, copies: isPersonalUseEmboss ? 1 : copies })
  );

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={
        asWindow
          ? 'flex-1 flex flex-col overflow-hidden p-2 sm:p-4 items-center focus:outline-none'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto focus:outline-none'
      }
      role={asWindow ? 'region' : 'dialog'}
      aria-modal={asWindow ? undefined : true}
      aria-labelledby="emboss-center-title"
    >
      <div
        className={`w-full ${
          asWindow ? 'max-w-6xl flex-1 min-h-0' : 'max-w-5xl my-auto max-h-[92vh]'
        } bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100`}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {asWindow && (
              <button
                type="button"
                onClick={onClose}
                disabled={isEmbossing}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-600 text-sm font-semibold transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Back to previous window"
              >
                <ArrowLeft className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <div className="min-w-0">
              <h1 id="emboss-center-title" className="text-base sm:text-lg font-extrabold text-white truncate flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Direct Braille Embossing Center</span>
              </h1>
              <p className="text-xs text-slate-300 truncate tabular-nums">
                {documentTitle || 'Untitled Braille Document'} · {model.name} · Grid {settings.linesPerPage}×{settings.charsPerLine}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenEmbosserSettings && (
              <button
                type="button"
                onClick={onOpenEmbosserSettings}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-xs sm:text-sm transition flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Embosser Settings</span>
              </button>
            )}

            {!asWindow && (
              <button
                type="button"
                onClick={onClose}
                disabled={isEmbossing}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 transition min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close Direct Embossing Center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {isPersonalAccount && isManualSixKeyDocument && (
            <section
              aria-label="6-Key Manual Entry Unlimited Multi-Page Embossing Unlocked"
              className="rounded-2xl border border-emerald-500/45 bg-emerald-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                <div className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>6-Key Manual Entry Active — Unlimited Pages Embossing Unlocked on Your Personal Account!</span>
                </div>
                <p>
                  Because this document was typed manually using <strong>6-Key Perkins Braille Entry</strong>, your Personal Use account is allowed to emboss{' '}
                  <strong className="text-emerald-300">all {totalBookPages} {totalBookPages === 1 ? 'page' : 'pages'} (unlimited pages or any custom range)</strong> in a single attempt with clean output.
                </p>
              </div>
            </section>
          )}
          {isPersonalUseEmboss && (
            <section
              aria-label="Personal Use Only single-page choice embossing selector"
              className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                  <div className="font-bold text-amber-300 text-sm">
                    Free Personal Edition — Emboss Unlimited Pages (1 Page of Your Choice per Attempt)
                  </div>
                  <p>
                    For imported or translated files, you can emboss <strong>unlimited pages every day</strong> with clean output (no forced footer line) by choosing{' '}
                    <strong>1 page at a time</strong> (up to{' '}
                    <strong className="tabular-nums">{registeredUser?.limits.maxExportLinesPerPage || 28} lines</strong> ×{' '}
                    <strong className="tabular-nums">{registeredUser?.limits.maxExportCharsPerLine || 40} characters per line</strong>). Currently embossing:{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      Page {personalChosenPage} of {totalBookPages}
                    </strong>
                    . <span className="text-sky-300">(Tip: Documents typed manually with 6-Key Entry emboss unlimited pages at once!)</span>
                  </p>
                </div>
                {(onProFeatureBlocked || onRequestFullLicense) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onProFeatureBlocked) {
                        onProFeatureBlocked(
                          'Full Multi-Page Book Embossing',
                          'Emboss entire multi-page Braille books in a single print job with an SBraille Pro plan suited to your work, or use our Pay-As-You-Go Book Conversion service for individual books.'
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
                <label htmlFor="personal-emboss-page-select" className="text-xs font-bold text-amber-200">
                  Choose Page to Emboss in This Attempt:
                </label>
                <button
                  type="button"
                  disabled={personalChosenPage <= 1}
                  onClick={() => {
                    const next = Math.max(1, personalChosenPage - 1);
                    setPersonalChosenPage(next);
                    screenReader.announce(`Selected Page ${next} of ${totalBookPages} for embossing`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 min-h-[38px] cursor-pointer"
                >
                  ← Prev Page
                </button>
                <select
                  id="personal-emboss-page-select"
                  value={personalChosenPage}
                  onChange={e => {
                    const next = Math.max(1, Math.min(totalBookPages, Number(e.target.value) || 1));
                    setPersonalChosenPage(next);
                    screenReader.announce(`Selected Page ${next} of ${totalBookPages} for embossing`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/60 text-white text-xs font-bold min-h-[38px]"
                >
                  {Array.from({ length: totalBookPages }, (_, idx) => idx + 1).map(pg => (
                    <option key={pg} value={pg}>
                      Page {pg} of {totalBookPages}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={personalChosenPage >= totalBookPages}
                  onClick={() => {
                    const next = Math.min(totalBookPages, personalChosenPage + 1);
                    setPersonalChosenPage(next);
                    screenReader.announce(`Selected Page ${next} of ${totalBookPages} for embossing`, 'polite');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 min-h-[38px] cursor-pointer"
                >
                  Next Page →
                </button>
              </div>
            </section>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Hardware, Connection & Job Options */}
            <div className="lg:col-span-7 space-y-5">
              {/* 1. Connection Method */}
              <section aria-labelledby="emboss-conn-heading" className="space-y-2.5">
                <h2 id="emboss-conn-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  1. Connection Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Embosser connection method">
                  {connectionCards.map(card => {
                    const Icon = card.icon;
                    const selected = config.connectionMode === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          updateConfig({ connectionMode: card.id });
                          setStatusMessage(null);
                          screenReader.announce(`Connection method set to ${card.title}`, 'polite');
                        }}
                        className={`p-3.5 rounded-xl border text-left transition min-h-[76px] flex flex-col justify-between cursor-pointer ${
                          selected
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold text-sm">
                            <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-amber-300' : 'text-sky-400'}`} aria-hidden="true" />
                            <span>{card.title}</span>
                          </span>
                          {selected && <Check className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />}
                        </div>
                        <p className="text-xs text-slate-300 mt-1 leading-snug">{card.subtitle}</p>
                        <div className={`text-[11px] font-semibold mt-1.5 ${card.available ? 'text-emerald-300' : 'text-amber-300'}`}>
                          {card.availability}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Embosser Model & Duplex */}
              <section aria-labelledby="emboss-model-heading" className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="emboss-model-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    2. Braille Embosser Hardware &amp; Duplex
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    Max {model.maxLines} lines × {model.maxCells} cells · {model.speedCps} CPS
                  </span>
                </div>

                <div>
                  <label htmlFor="emboss-model-select" className="block text-sm font-semibold text-white mb-1.5">
                    Embosser Model ({EMBOSSER_CATALOG.length} Models · {BRAND_ORDER.length} Brands)
                  </label>
                  <select
                    id="emboss-model-select"
                    value={config.modelId}
                    onChange={e => handleModelChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-white text-sm font-semibold min-h-[46px] focus:outline-none"
                  >
                    {BRAND_ORDER.map(brand => {
                      const models = EMBOSSER_CATALOG.filter(m => m.brand === brand);
                      if (models.length === 0) return null;
                      return (
                        <optgroup key={brand} label={brand}>
                          {models.map(m => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.maxLines}×{m.maxCells}, {m.supportsInterpoint ? 'Interpoint' : 'Single-Sided'})
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                  <p className="text-xs text-slate-300 mt-1.5">{model.description}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sky-300">Protocol: {protocolProfile.label}</span>
                    <span className="text-slate-400 tabular-nums">
                      Sheet: {sheetFit.physicalLines} lines × {sheetFit.physicalCols} cols (incl. margins)
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{protocolProfile.description}</p>
                </div>

                {protocolProfile.isSwellGraphics && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/50 text-xs text-amber-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                    <span>
                      <strong>{model.name}</strong> is a thermal swell-paper heater rather than a pin embosser. Use the <strong>Tactile Image</strong> tool to download high-contrast SVG or PNG sheets for printing onto swell paper before passing them through this machine.
                    </span>
                  </div>
                )}

                {!sheetFit.fits && (
                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 text-xs text-amber-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                    <div className="space-y-1">
                      {sheetFit.warnings.map((w, idx) => (
                        <div key={idx}>{w}</div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Single-Sided vs Interpoint */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={!config.interpoint}
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('sbraille:interpoint-manual-change'));
                      updateConfig({ interpoint: false });
                    }}
                    className={`p-3 rounded-xl border text-left transition min-h-[54px] cursor-pointer ${
                      !config.interpoint
                        ? 'bg-amber-500/15 border-amber-400 text-white font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-sm font-bold">Single-Sided (Simplex)</div>
                    <div className="text-xs text-slate-400 mt-0.5">1 Braille page per physical sheet</div>
                  </button>

                  <button
                    type="button"
                    disabled={!model.supportsInterpoint}
                    aria-pressed={config.interpoint && model.supportsInterpoint}
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('sbraille:interpoint-manual-change'));
                      updateConfig({ interpoint: true });
                    }}
                    className={`p-3 rounded-xl border text-left transition min-h-[54px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      config.interpoint && model.supportsInterpoint
                        ? 'bg-emerald-500/15 border-emerald-400 text-white font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-sm font-bold">Interpoint (Double-Sided)</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {model.supportsInterpoint ? '2 Braille pages per sheet (saves 50% paper)' : 'Not supported on this model'}
                    </div>
                  </button>
                </div>

                {config.interpoint && model.supportsInterpoint && (
                  <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.mirrorMargins}
                      onChange={e => updateConfig({ mirrorMargins: e.target.checked })}
                      className="w-5 h-5 mt-0.5 accent-emerald-400 shrink-0"
                    />
                    <div>
                      <div className="text-sm font-semibold text-white">Mirror Binding Margin on Back (Even) Pages</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Shifts left binding margin ({settings.margins.left} cells) to the right edge on even pages so spiral or comb punches stay clear on both sides.
                      </div>
                    </div>
                  </label>
                )}
              </section>

              {/* 3. Page Range & Copies */}
              <section aria-labelledby="emboss-range-heading" className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-4">
                <h2 id="emboss-range-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  3. Pages &amp; Copies
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    aria-pressed={pageRange === 'all'}
                    onClick={() => {
                      setPageRange('all');
                      setPreviewIdx(0);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-bold min-h-[46px] transition cursor-pointer ${
                      pageRange === 'all'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    All Pages (1–{totalBookPages})
                  </button>

                  <button
                    type="button"
                    aria-pressed={pageRange === 'current'}
                    onClick={() => {
                      setPageRange('current');
                      setPreviewIdx(0);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-bold min-h-[46px] transition cursor-pointer ${
                      pageRange === 'current'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    Current Page ({Math.min(currentPage, totalBookPages)})
                  </button>

                  <button
                    type="button"
                    aria-pressed={pageRange === 'custom'}
                    onClick={() => {
                      setPageRange('custom');
                      setPreviewIdx(0);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-bold min-h-[46px] transition cursor-pointer ${
                      pageRange === 'custom'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    Custom Range
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  {pageRange === 'custom' && (
                    <>
                      <div>
                        <label htmlFor="emboss-from-page" className="block text-xs font-bold text-slate-300 mb-1">
                          From Page
                        </label>
                        <input
                          id="emboss-from-page"
                          type="number"
                          min={1}
                          max={totalBookPages}
                          value={fromPage}
                          onChange={e => setFromPage(Math.max(1, Math.min(totalBookPages, Number(e.target.value) || 1)))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="emboss-to-page" className="block text-xs font-bold text-slate-300 mb-1">
                          To Page
                        </label>
                        <input
                          id="emboss-to-page"
                          type="number"
                          min={1}
                          max={totalBookPages}
                          value={toPage}
                          onChange={e => setToPage(Math.max(1, Math.min(totalBookPages, Number(e.target.value) || totalBookPages)))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                        />
                      </div>
                    </>
                  )}

                  <div className={pageRange === 'custom' ? '' : 'sm:col-span-3 sm:max-w-[240px]'}>
                    <label htmlFor="emboss-copies" className="block text-xs font-bold text-slate-300 mb-1">
                      Number of Copies (1–99)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopiesChange(copies - 1)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        aria-label="Decrease copies"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <input
                        id="emboss-copies"
                        type="number"
                        min={1}
                        max={99}
                        value={copies}
                        onChange={e => handleCopiesChange(Number(e.target.value) || 1)}
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-center font-mono font-bold text-sm min-h-[44px] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopiesChange(copies + 1)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        aria-label="Increase copies"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {!isPersonalUseEmboss && (
                  <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label htmlFor="emboss-subset" className="block text-xs font-semibold text-slate-300 mb-1">
                        Page Subset (Manual Duplex)
                      </label>
                      <select
                        id="emboss-subset"
                        value={config.pageSubset || 'all'}
                        onChange={e =>
                          updateConfig({ pageSubset: e.target.value as 'all' | 'odd' | 'even' })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs min-h-[44px]"
                      >
                        <option value="all">All Pages</option>
                        <option value="odd">Odd Pages Only (1, 3, 5…)</option>
                        <option value="even">Even Pages Only (2, 4, 6…)</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-700 cursor-pointer min-h-[44px] self-end">
                      <input
                        type="checkbox"
                        checked={Boolean(config.reverseOrder)}
                        onChange={e => updateConfig({ reverseOrder: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">Reverse Order (Last → First)</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-700 cursor-pointer min-h-[44px] self-end">
                      <input
                        type="checkbox"
                        checked={config.collateCopies !== false}
                        onChange={e => updateConfig({ collateCopies: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">Collate Copies (1,2,3…)</span>
                    </label>
                  </div>
                )}
              </section>

              {/* Conditional Connection Options (Serial or Network LAN) */}
              {config.connectionMode === 'serial' && (
                <section aria-labelledby="emboss-serial-heading" className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <h2 id="emboss-serial-heading" className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Serial / COM Port Settings
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="emboss-baud" className="block text-xs font-bold text-slate-300 mb-1">
                        Baud Rate
                      </label>
                      <select
                        id="emboss-baud"
                        value={config.baudRate}
                        onChange={e => updateConfig({ baudRate: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                      >
                        {BAUD_RATES.map(r => (
                          <option key={r} value={r}>{r} bps</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="emboss-flow" className="block text-xs font-bold text-slate-300 mb-1">
                        Flow Control
                      </label>
                      <select
                        id="emboss-flow"
                        value={config.flowControl}
                        onChange={e => updateConfig({ flowControl: e.target.value as 'none' | 'hardware' })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm min-h-[44px]"
                      >
                        <option value="none">None (Standard)</option>
                        <option value="hardware">Hardware (RTS / CTS)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="emboss-framing" className="block text-xs font-bold text-slate-300 mb-1">
                        Data / Parity / Stop Bits
                      </label>
                      <select
                        id="emboss-framing"
                        value={`${config.serialDataBits || 8}${(config.serialParity || 'none')[0].toUpperCase()}${config.serialStopBits || 1}`}
                        onChange={e => {
                          const val = e.target.value;
                          const dataBits = (val[0] === '7' ? 7 : 8) as 7 | 8;
                          const parity = (val[1] === 'E' ? 'even' : val[1] === 'O' ? 'odd' : 'none') as 'none' | 'even' | 'odd';
                          const stopBits = (val[2] === '2' ? 2 : 1) as 1 | 2;
                          updateConfig({ serialDataBits: dataBits, serialParity: parity, serialStopBits: stopBits });
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                      >
                        <option value="8N1">8N1 (Standard)</option>
                        <option value="7E1">7E1 (Legacy Thiel / Cranmer)</option>
                        <option value="8E1">8E1 (European Serial)</option>
                        <option value="8O1">8O1 (Odd Parity)</option>
                        <option value="8N2">8N2 (2 Stop Bits)</option>
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {config.connectionMode === 'network' && (
                <section aria-labelledby="emboss-net-heading" className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <h2 id="emboss-net-heading" className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    LAN Embosser (Port 9100) &amp; Spool Commands
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="emboss-net-host" className="block text-xs font-bold text-slate-300 mb-1">
                        Embosser IP Address / Hostname
                      </label>
                      <input
                        id="emboss-net-host"
                        type="text"
                        value={config.networkHost}
                        onChange={e => updateConfig({ networkHost: e.target.value })}
                        placeholder="192.168.1.50"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="emboss-net-port" className="block text-xs font-bold text-slate-300 mb-1">
                        TCP Port
                      </label>
                      <input
                        id="emboss-net-port"
                        type="number"
                        min={1}
                        max={65535}
                        value={config.networkPort}
                        onChange={e => updateConfig({ networkPort: Number(e.target.value) || 9100 })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {lanCommands.map(item => (
                      <div key={item.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-400">{item.label}</div>
                          <code className="text-xs font-mono text-amber-300 block truncate mt-0.5">{item.cmd}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(item.id, item.cmd)}
                          className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 min-h-[38px] shrink-0 cursor-pointer"
                          aria-label={`Copy ${item.label} command`}
                        >
                          {copiedCmd === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Advanced Hardware Stream Options */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAdvancedProtocol(v => !v)}
                  aria-expanded={showAdvancedProtocol}
                  className="w-full px-4 py-3 text-left flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300 hover:bg-slate-900/60 transition min-h-[44px] cursor-pointer"
                >
                  <span>Hardware Protocol &amp; Form Feed Controls</span>
                  <span className="text-amber-300">{showAdvancedProtocol ? 'Hide' : 'Show'}</span>
                </button>
                {showAdvancedProtocol && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={config.sendHardwareInit}
                        onChange={e => updateConfig({ sendHardwareInit: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">
                        Send Escape Init Header ({protocolProfile.label})
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={config.formFeedBetweenPages}
                        onChange={e => updateConfig({ formFeedBetweenPages: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">Form Feed (FF \x0C) Between Pages</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={config.trailingFormFeed}
                        onChange={e => updateConfig({ trailingFormFeed: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">Eject Final Sheet (Trailing FF)</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={config.sendEofCtrlZ}
                        onChange={e => updateConfig({ sendEofCtrlZ: e.target.checked })}
                        className="w-4 h-4 accent-amber-400 shrink-0"
                      />
                      <span className="font-semibold text-slate-200">Append EOF (Ctrl+Z \x1A)</span>
                    </label>

                    <div className="sm:col-span-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                      <div className="text-[11px] font-semibold text-slate-400">Init Header Stream Preview</div>
                      <code className="text-xs font-mono text-amber-300 break-all block">
                        {readableInitPreview}
                      </code>
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-400">Line Ending:</span>
                        <button
                          type="button"
                          onClick={() => updateConfig({ lineEnding: 'crlf' })}
                          className={`px-3 py-1.5 rounded-lg border font-bold min-h-[38px] cursor-pointer ${
                            config.lineEnding === 'crlf'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          CR + LF (Standard)
                        </button>
                        <button
                          type="button"
                          onClick={() => updateConfig({ lineEnding: 'lf' })}
                          className={`px-3 py-1.5 rounded-lg border font-bold min-h-[38px] cursor-pointer ${
                            config.lineEnding === 'lf'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          LF Only
                        </button>
                      </div>

                      {(config.connectionMode === 'usb' || config.connectionMode === 'serial') && (
                        <button
                          type="button"
                          onClick={() => void handleSendFormFeedReset()}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold min-h-[38px] cursor-pointer"
                        >
                          Reset &amp; Eject Sheet
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Job Summary, Live Preview & Primary Emboss Action */}
            <div className="lg:col-span-5 space-y-5">
              {/* Job Summary Metrics */}
              <section aria-labelledby="emboss-summary-heading" className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 id="emboss-summary-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Emboss Job Summary
                  </h2>
                  <span className="text-xs font-semibold text-emerald-300">
                    {config.interpoint && model.supportsInterpoint ? 'Interpoint Duplex' : 'Single-Sided'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-semibold">Braille Pages</div>
                    <div className="text-lg font-extrabold text-white mt-0.5">
                      {payload.totalPagesAllCopies}
                      {copies > 1 && <span className="text-xs font-normal text-slate-400 ml-1">({payload.totalPagesPerCopy}×{copies})</span>}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-semibold">Physical Paper Sheets</div>
                    <div className="text-lg font-extrabold text-amber-300 mt-0.5">{payload.totalSheets}</div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-semibold">Estimated Time</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {formatEstimatedTime(payload.estimatedSeconds)}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400 font-semibold">Raw Stream Size</div>
                    <div className="text-base font-bold text-sky-300 mt-0.5">
                      {payload.byteLength >= 1024
                        ? `${(payload.byteLength / 1024).toFixed(1)} KB`
                        : `${payload.byteLength} B`}
                    </div>
                  </div>
                </div>
              </section>

              {/* Live Embosser Output Preview */}
              <section aria-labelledby="emboss-preview-heading" className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <h2 id="emboss-preview-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Sheet Preview
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewFormat('dots')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold min-h-[34px] cursor-pointer ${
                        previewFormat === 'dots'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-700'
                      }`}
                    >
                      Dots
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFormat('ascii')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold min-h-[34px] cursor-pointer ${
                        previewFormat === 'ascii'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-700'
                      }`}
                    >
                      ASCII BRF
                    </button>
                  </div>
                </div>

                {activePreviewPage && (
                  <>
                    <div className="px-4 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="font-semibold text-slate-200">
                        Page {activePreviewPage.pageNumber}{' '}
                        <span className="text-amber-300">
                          · {activePreviewPage.side}
                          {activePreviewPage.side === 'Back' && config.mirrorMargins ? ' (Mirrored)' : ''}
                        </span>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={safePreviewIdx <= 0}
                          onClick={() => setPreviewIdx(i => Math.max(0, i - 1))}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
                          aria-label="Previous preview page"
                        >
                          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-slate-400">
                          {safePreviewIdx + 1}/{payload.previewPages.length}
                        </span>
                        <button
                          type="button"
                          disabled={safePreviewIdx >= payload.previewPages.length - 1}
                          onClick={() => setPreviewIdx(i => Math.min(payload.previewPages.length - 1, i + 1))}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
                          aria-label="Next preview page"
                        >
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 max-h-[220px] overflow-auto bg-slate-950 font-mono text-xs leading-relaxed text-amber-200 whitespace-pre braille-font">
                      {activePreviewPage.lines
                        .map(line => (previewFormat === 'dots' ? asciiToUnicode(line) : line))
                        .join('\n')}
                    </div>
                  </>
                )}
              </section>

              {/* Progress & Status Live Region */}
              <div role="status" aria-live="polite" className="space-y-2">
                {isEmbossing && progress && (
                  <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/50 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-sky-200">
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                        <span>{progress.stage}</span>
                      </span>
                      <span className="tabular-nums">{progress.percent}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all duration-150"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelActiveJob}
                      className="w-full px-3 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer"
                    >
                      <StopCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Cancel Embossing Stream</span>
                    </button>
                  </div>
                )}

                {statusMessage && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                      statusMessage.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                        : statusMessage.type === 'error'
                        ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                        : 'bg-slate-800 border-slate-600 text-slate-200'
                    }`}
                  >
                    {statusMessage.type === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{statusMessage.text}</span>
                  </div>
                )}
              </div>

              {/* Primary & Secondary Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isEmbossing}
                  onClick={() => runEmbossJob(false)}
                  className="w-full px-5 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm sm:text-base transition flex items-center justify-center gap-2 min-h-[52px] whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{isEmbossing ? 'Embossing in Progress...' : primaryCtaLabel}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isEmbossing}
                    onClick={() => runEmbossJob(true)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-600 text-slate-100 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 min-h-[46px] whitespace-nowrap cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>Emboss Test Page</span>
                  </button>

                  <button
                    type="button"
                    disabled={isEmbossing}
                    onClick={handleDownloadBrfCopy}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-600 text-slate-100 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 min-h-[46px] whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>Save .BRF Spool</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
