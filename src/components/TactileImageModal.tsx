import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  Download,
  Copy,
  Check,
  RotateCcw,
  PlusCircle,
  Lock,
  Unlock,
  FileCode2
} from 'lucide-react';
import {
  convertImageToTactile,
  createSampleDiagramDataUrl,
  DEFAULT_TACTILE_OPTIONS,
  exportTactilePngDataUrl,
  exportTactileSvg,
  loadImageElement,
  renderTactilePreviewCanvas,
  TACTILE_DEVICE_PRESETS,
  TACTILE_MODE_INFO,
  TactileBookPlacement,
  TactileConversionMode,
  TactileConversionOptions,
  TactileConversionResult,
  TactileTargetDevicePreset
} from '../utils/tactileImageEngine';
import { screenReader } from '../utils/screenReaderAssistant';
import { saveExportToLibraryOrDownload } from '../utils/sbrailleLibraryStore';

interface TactileImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxCharsPerLine: number;
  defaultOutputFormat?: 'unicode' | 'ascii';
  onInsertIntoDocument: (payload: {
    unicodeText: string;
    asciiText: string;
    caption: string;
    widthCells: number;
    heightLines: number;
    resolution: '6dot' | '8dot';
    placement?: TactileBookPlacement;
    includeCaption?: boolean;
    targetPreset?: TactileTargetDevicePreset;
  }) => void;
}

export const TactileImageModal: React.FC<TactileImageModalProps> = ({
  isOpen,
  onClose,
  maxCharsPerLine,
  defaultOutputFormat = 'unicode',
  onInsertIntoDocument
}) => {
  const safeMaxWidth = Math.max(12, Math.min(55, maxCharsPerLine || 34));

  const [options, setOptions] = useState<TactileConversionOptions>(() => ({
    ...DEFAULT_TACTILE_OPTIONS,
    widthCells: Math.min(30, safeMaxWidth)
  }));
  const [sourceName, setSourceName] = useState<string>('');
  const [sourceDataUrl, setSourceDataUrl] = useState<string>('');
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [result, setResult] = useState<TactileConversionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [previewStyle, setPreviewStyle] = useState<'paper' | 'dark'>('paper');
  const [copied, setCopied] = useState<boolean>(false);
  const [targetPreset, setTargetPreset] = useState<TactileTargetDevicePreset>('index-v5');
  const [placement, setPlacement] = useState<TactileBookPlacement>('inline');
  const [includeCaption, setIncludeCaption] = useState<boolean>(true);

  const applyDevicePreset = (presetId: TactileTargetDevicePreset) => {
    setTargetPreset(presetId);
    const preset = TACTILE_DEVICE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setOptions((prev) => ({
      ...prev,
      resolution: preset.recommendedResolution,
      mode: preset.recommendedMode,
      widthCells: Math.min(safeMaxWidth, preset.maxWidthCells, preset.recommendedWidthCells)
    }));
    screenReader.announce(`Applied tactile preset: ${preset.label}`, 'polite');
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Sync focus when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setOptions((prev) => ({
        ...prev,
        widthCells: Math.min(prev.widthCells, safeMaxWidth)
      }));
      const t = window.setTimeout(() => dialogRef.current?.focus(), 40);
      screenReader.announce(
        'Opened Tactile Image Converter. Upload a JPG or PNG image to turn it into raised Braille dots inside your document.',
        'polite'
      );
      return () => window.clearTimeout(t);
    }
  }, [isOpen, safeMaxWidth]);

  // Close cleanly on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Re-run tactile conversion whenever image or options change
  useEffect(() => {
    if (!sourceImg) {
      setResult(null);
      return;
    }
    try {
      const converted = convertImageToTactile(sourceImg, options);
      setResult(converted);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to convert image.');
    }
  }, [sourceImg, options]);

  // Render live raised-dot preview canvas
  useEffect(() => {
    if (!result || !previewCanvasRef.current) return;
    renderTactilePreviewCanvas(previewCanvasRef.current, result, previewStyle);
  }, [result, previewStyle]);

  const loadFromFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a JPG, PNG, WebP, or BMP image file.');
      screenReader.announce('Unsupported file type. Please choose an image file.', 'assertive');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 15 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      try {
        const img = await loadImageElement(dataUrl);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        setSourceName(file.name);
        setSourceDataUrl(dataUrl);
        setSourceImg(img);
        setOptions((prev) => ({
          ...prev,
          caption: prev.caption || cleanTitle
        }));
        setErrorMsg('');
        screenReader.announce(`Loaded image ${file.name}. Tactile preview updated.`, 'polite');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not read image.');
      }
    };
    reader.onerror = () => setErrorMsg('Could not read the selected image file.');
    reader.readAsDataURL(file);
  }, []);

  const loadSample = useCallback(async (kind: 'shapes' | 'chart' | 'star', label: string) => {
    const dataUrl = createSampleDiagramDataUrl(kind);
    try {
      const img = await loadImageElement(dataUrl);
      setSourceName(`${label}.svg`);
      setSourceDataUrl(dataUrl);
      setSourceImg(img);
      setOptions((prev) => ({
        ...prev,
        mode: kind === 'chart' ? 'threshold' : 'edges',
        caption: label
      }));
      screenReader.announce(`Loaded sample diagram: ${label}`, 'polite');
    } catch {
      setErrorMsg('Could not load sample diagram.');
    }
  }, []);

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getSafeFileBase = () =>
    (options.caption || sourceName.replace(/\.[^.]+$/, '') || 'tactile-image')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'tactile-image';

  const handleDownloadSvg = () => {
    if (!result) return;
    const svg = exportTactileSvg(result, options.caption);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    void saveExportToLibraryOrDownload(blob, `${getSafeFileBase()}.svg`);
    screenReader.announce('Saved tactile vector SVG for swell paper or Tiger embosser.', 'polite');
  };

  const handleDownloadPng = () => {
    if (!result) return;
    const dataUrl = exportTactilePngDataUrl(result, options.caption);
    if (!dataUrl) return;
    triggerDownload(dataUrl, `${getSafeFileBase()}-tactile.png`);
    screenReader.announce('Saved high-contrast tactile PNG image.', 'polite');
  };

  const handleDownloadBrf = () => {
    if (!result) return;
    const content = result.asciiText.replace(/\n/g, '\r\n');
    const blob = new Blob([content], { type: 'text/plain;charset=ascii' });
    void saveExportToLibraryOrDownload(blob, `${getSafeFileBase()}.brf`);
    screenReader.announce('Saved 6-dot tactile BRF file.', 'polite');
  };

  const handleCopyBraille = async () => {
    if (!result) return;
    const text = defaultOutputFormat === 'ascii' ? result.asciiText : result.unicodeText;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      screenReader.announce('Copied tactile Braille graphic to clipboard.', 'polite');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('Clipboard access was blocked. Use Insert into Document instead.');
    }
  };

  const handleInsert = () => {
    if (!result) return;
    onInsertIntoDocument({
      unicodeText: result.unicodeText,
      asciiText: result.asciiText,
      caption: (options.caption || '').trim(),
      widthCells: result.widthCells,
      heightLines: result.heightLines,
      resolution: result.resolution,
      placement,
      includeCaption,
      targetPreset
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tactile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto focus:outline-none"
    >
      <div className="w-full max-w-6xl max-h-[94vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 id="tactile-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                Tactile Image Converter (JPG to Braille)
              </h1>
              <p className="text-xs text-slate-400 truncate">
                Convert photos, maps &amp; diagrams offline into raised-dot graphics — fits your {safeMaxWidth}-cell page width.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close tactile image converter"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        {/* Scrollable Two-Column Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0">
          {/* Left Controls Pane */}
          <div className="lg:col-span-5 space-y-4">
            {/* Upload / Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void loadFromFile(dropped);
              }}
              className={`p-4 rounded-xl border-2 border-dashed transition text-center space-y-2.5 ${
                isDragging
                  ? 'bg-amber-500/10 border-amber-400'
                  : 'bg-slate-950 border-slate-700 hover:border-slate-500'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/bmp,image/gif,image/svg+xml"
                className="sr-only"
                aria-label="Upload JPG or PNG image for tactile conversion"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void loadFromFile(file);
                  e.target.value = '';
                }}
              />
              <Upload className="w-6 h-6 text-amber-300 mx-auto" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-white">
                  {sourceName ? `Loaded: ${sourceName}` : 'Drop a JPG or PNG image here'}
                </p>
                <p className="text-xs text-slate-400">
                  Processed privately on your device — never uploaded anywhere.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm min-h-[44px] inline-flex items-center gap-2 cursor-pointer transition"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{sourceName ? 'Choose Another Image' : 'Upload JPG / PNG'}</span>
              </button>

              {!sourceImg && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Or try a quick sample diagram:
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void loadSample('shapes', 'Geometric Shapes')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer min-h-[36px]"
                    >
                      Shapes
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadSample('chart', 'Bar Chart')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer min-h-[36px]"
                    >
                      Bar Chart
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadSample('star', 'Five-Point Star')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer min-h-[36px]"
                    >
                      Star
                    </button>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/50 text-xs text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            {/* Target Embosser / Braille Display Preset */}
            <div className="space-y-1.5">
              <label htmlFor="tactile-device-preset" className="block text-xs font-semibold text-slate-200">
                Target Embosser or Braille Display
              </label>
              <select
                id="tactile-device-preset"
                value={targetPreset}
                onChange={(e) => applyDevicePreset(e.target.value as TactileTargetDevicePreset)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white min-h-[44px] focus:outline-none"
              >
                {TACTILE_DEVICE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                {TACTILE_DEVICE_PRESETS.find((p) => p.id === targetPreset)?.description}
              </p>
            </div>

            {/* Placement inside Braille Book */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">Insert Placement in Braille Book</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ['inline', 'Inline at cursor'],
                  ['full-page', 'Full page'],
                  ['end', 'End of book']
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={placement === val}
                    onClick={() => setPlacement(val)}
                    className={`px-2 py-2 rounded-xl border text-xs font-semibold min-h-[40px] cursor-pointer transition ${
                      placement === val
                        ? 'bg-emerald-500/15 border-emerald-400 text-emerald-100'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Caption / Alt-Text */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="tactile-caption" className="block text-xs font-semibold text-slate-200">
                  Figure Title / Tactile Caption
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCaption}
                    onChange={(e) => setIncludeCaption(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-amber-400"
                  />
                  <span>Include label</span>
                </label>
              </div>
              <input
                id="tactile-caption"
                type="text"
                value={options.caption || ''}
                onChange={(e) => setOptions((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="e.g. Map of Pakistan, Plant Cell Diagram"
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white min-h-[44px] focus:outline-none"
              />
            </div>

            {/* Dot Resolution (6-dot Embosser vs 8-dot High Detail) */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">Braille Dot Format</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={options.resolution === '6dot'}
                  onClick={() => setOptions((prev) => ({ ...prev, resolution: '6dot' }))}
                  className={`p-2.5 rounded-xl border text-left transition min-h-[52px] cursor-pointer ${
                    options.resolution === '6dot'
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-xs font-bold">6-Dot Standard</div>
                  <div className="text-[11px] text-slate-400">BRF &amp; all embossers</div>
                </button>
                <button
                  type="button"
                  aria-pressed={options.resolution === '8dot'}
                  onClick={() => setOptions((prev) => ({ ...prev, resolution: '8dot' }))}
                  className={`p-2.5 rounded-xl border text-left transition min-h-[52px] cursor-pointer ${
                    options.resolution === '8dot'
                      ? 'bg-sky-500/15 border-sky-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-xs font-bold">8-Dot High Detail</div>
                  <div className="text-[11px] text-slate-400">Unicode &amp; graphics</div>
                </button>
              </div>
            </div>

            {/* Conversion Style */}
            <div className="space-y-1.5">
              <label htmlFor="tactile-mode" className="block text-xs font-semibold text-slate-200">
                Conversion Style
              </label>
              <select
                id="tactile-mode"
                value={options.mode}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    mode: e.target.value as TactileConversionMode
                  }))
                }
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white min-h-[44px] focus:outline-none"
              >
                {(Object.keys(TACTILE_MODE_INFO) as TactileConversionMode[]).map((modeId) => (
                  <option key={modeId} value={modeId}>
                    {TACTILE_MODE_INFO[modeId].label} — {TACTILE_MODE_INFO[modeId].bestFor}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                {TACTILE_MODE_INFO[options.mode].shortDesc}
              </p>
            </div>

            {/* Dimensions */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200 tabular-nums">
                  Size: {result ? `${result.widthCells} cells × ${result.heightLines} lines` : `${options.widthCells} cells wide`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, lockAspectRatio: !prev.lockAspectRatio }))
                  }
                  aria-pressed={options.lockAspectRatio}
                  className="text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  {options.lockAspectRatio ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{options.lockAspectRatio ? 'Ratio locked' : 'Free height'}</span>
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="tactile-width" className="flex justify-between text-xs text-slate-300">
                  <span>Width (Braille Cells)</span>
                  <span className="font-mono tabular-nums">{options.widthCells} / {safeMaxWidth}</span>
                </label>
                <input
                  id="tactile-width"
                  type="range"
                  min={8}
                  max={safeMaxWidth}
                  value={options.widthCells}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, widthCells: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              {!options.lockAspectRatio && (
                <div className="space-y-1">
                  <label htmlFor="tactile-height" className="flex justify-between text-xs text-slate-300">
                    <span>Height (Braille Lines)</span>
                    <span className="font-mono tabular-nums">{options.heightLines || result?.heightLines || 16}</span>
                  </label>
                  <input
                    id="tactile-height"
                    type="range"
                    min={4}
                    max={36}
                    value={options.heightLines || result?.heightLines || 16}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, heightLines: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              )}
            </div>

            {/* Tone & Detail Sliders */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="space-y-1">
                <label htmlFor="tactile-threshold" className="flex justify-between text-xs text-slate-300">
                  <span>{options.mode === 'edges' ? 'Edge Sensitivity' : 'Dot Threshold'}</span>
                  <span className="font-mono tabular-nums">{options.threshold}</span>
                </label>
                <input
                  id="tactile-threshold"
                  type="range"
                  min={15}
                  max={240}
                  value={options.threshold}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, threshold: Number(e.target.value) }))
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="tactile-brightness" className="flex justify-between text-xs text-slate-300">
                    <span>Brightness</span>
                    <span className="font-mono tabular-nums">{options.brightness}</span>
                  </label>
                  <input
                    id="tactile-brightness"
                    type="range"
                    min={-80}
                    max={80}
                    value={options.brightness}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="tactile-contrast" className="flex justify-between text-xs text-slate-300">
                    <span>Contrast</span>
                    <span className="font-mono tabular-nums">{options.contrast}</span>
                  </label>
                  <input
                    id="tactile-contrast"
                    type="range"
                    min={-60}
                    max={90}
                    value={options.contrast}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-200">
                <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={options.invert}
                    onChange={(e) => setOptions((prev) => ({ ...prev, invert: e.target.checked }))}
                    className="w-4 h-4 rounded accent-amber-400"
                  />
                  <span>Invert raised dots</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={options.addBorder}
                    onChange={(e) => setOptions((prev) => ({ ...prev, addBorder: e.target.checked }))}
                    className="w-4 h-4 rounded accent-amber-400"
                  />
                  <span>Add tactile border</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...DEFAULT_TACTILE_OPTIONS,
                      widthCells: Math.min(30, safeMaxWidth),
                      caption: prev.caption
                    }))
                  }
                  className="ml-auto text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer min-h-[36px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Preview Pane */}
          <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
            {!result ? (
              <div className="flex-1 min-h-[320px] rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center text-center p-8 space-y-3">
                <ImageIcon className="w-10 h-10 text-slate-600" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-200">
                  Preview appears here
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-sm leading-relaxed">
                  Upload any JPG or PNG photo, diagram, or map on the left — or pick a sample diagram — to see your raised-dot tactile image and Braille output immediately.
                </p>
              </div>
            ) : (
              <>
                {/* Original + Raised-Dot Sheet Preview */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-4 rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2">
                    <div className="text-xs font-semibold text-slate-300">Original Image</div>
                    <div className="flex-1 flex items-center justify-center bg-white rounded-lg overflow-hidden min-h-[140px] max-h-[220px]">
                      {sourceDataUrl && (
                        <img
                          src={sourceDataUrl}
                          alt={options.caption || sourceName || 'Source image'}
                          className="max-w-full max-h-[210px] object-contain"
                        />
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-8 rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300 tabular-nums">
                        Raised-Dot Preview · {result.dotDensityPct}% dots raised
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewStyle('paper')}
                          aria-pressed={previewStyle === 'paper'}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                            previewStyle === 'paper'
                              ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          Paper
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewStyle('dark')}
                          aria-pressed={previewStyle === 'dark'}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                            previewStyle === 'dark'
                              ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          Dark
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 flex items-center justify-center overflow-auto rounded-lg border border-slate-800 bg-slate-900/50 p-2 min-h-[160px] max-h-[300px]">
                      <canvas
                        ref={previewCanvasRef}
                        className="max-w-full h-auto rounded"
                        aria-label={`Tactile raised-dot preview, ${result.widthCells} cells wide by ${result.heightLines} lines tall`}
                      />
                    </div>
                  </div>
                </div>

                {/* Tactile Braille Text Output Preview */}
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200 tabular-nums">
                      Braille Cell Output ({result.resolution === '6dot' ? '6-Dot Embosser Ready' : '8-Dot Unicode'} · {result.widthCells} × {result.heightLines})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyBraille()}
                      className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:text-sky-200 font-semibold cursor-pointer min-h-[32px]"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{copied ? 'Copied' : 'Copy Braille'}</span>
                    </button>
                  </div>
                  <pre
                    className="font-mono text-sm leading-tight text-amber-200 bg-slate-900 border border-slate-800 rounded-lg p-3 overflow-x-auto max-h-[210px] select-all whitespace-pre"
                    aria-label="Generated tactile Braille characters"
                  >
                    {result.unicodeText}
                  </pre>
                  {result.resolution === '8dot' && (
                    <p className="text-[11px] text-amber-300/90">
                      Tip: For standard 6-dot Braille embossers and BRF files, switch to <strong>6-Dot Standard</strong> above.
                    </p>
                  )}
                </div>

                {/* Swell-Paper & Embosser Export Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] cursor-pointer transition"
                  >
                    <FileCode2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>Download SVG (Swell Paper / PIAF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] cursor-pointer transition"
                  >
                    <Download className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBrf}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] cursor-pointer transition"
                  >
                    <Download className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>Download BRF</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <footer className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-950/90 shrink-0">
          <div className="text-xs text-slate-400">
            {result
              ? `Ready to insert ${result.widthCells}×${result.heightLines} tactile block (${result.filledDotCount.toLocaleString()} raised dots).`
              : 'Upload a JPG, PNG, WebP, or BMP to get started.'}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-sm font-semibold min-h-[44px] cursor-pointer transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!result}
              onClick={handleInsert}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-sm font-bold inline-flex items-center gap-2 min-h-[44px] cursor-pointer transition"
            >
              <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Insert into Document</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
