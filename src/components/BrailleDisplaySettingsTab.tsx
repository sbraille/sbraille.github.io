/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SBraille v1.0 - Braille Display Hardware & Variants Settings Tab
 * Full catalog of refreshable Braille displays, models, variants and hardware options.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Check, 
  Tv, 
  Sliders, 
  Sparkles, 
  Bluetooth, 
  Keyboard, 
  CheckCircle2, 
  Eye,
  RotateCcw,
  Layers,
  FileText,
  Usb,
  Cable,
  Unplug,
  Activity
} from 'lucide-react';
import { 
  BrailleDisplayConfig, 
  BrailleDisplayDeviceInfo, 
  BrailleDisplayBrand,
  BrailleDisplaySource,
  BRAILLE_DISPLAY_CATALOG, 
  getBrailleDisplayModel,
  getBrailleDisplayGeometry,
  getBrailleDisplayCapabilities,
  getBrailleStripLayout,
  DEFAULT_BRAILLE_DISPLAY_CONFIG,
  BrailleDisplayLineItem
} from '../utils/brailleDisplayCatalog';
import {
  brailleHardwareBridge,
  buildPinTestLine,
  getBrailleBridgeCapabilities,
  BrailleBridgeStatus,
  BraillePinTestPattern
} from '../utils/brailleHardwareBridge';
import { screenReader } from '../utils/screenReaderAssistant';
import { audioFeedback } from '../utils/audioFeedback';
import { RefreshableBrailleHardwareStrip } from './RefreshableBrailleHardwareStrip';

interface BrailleDisplaySettingsTabProps {
  config: BrailleDisplayConfig;
  onChange: (updated: BrailleDisplayConfig) => void;
  panelId?: string;
  labelledBy?: string;
}

export const BrailleDisplaySettingsTab: React.FC<BrailleDisplaySettingsTabProps> = ({
  config,
  onChange,
  panelId,
  labelledBy
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [previewLineIdx, setPreviewLineIdx] = useState<number>(0);
  const [previewTactilePins, setPreviewTactilePins] = useState<boolean>(false);
  const [bridgeStatus, setBridgeStatus] = useState<BrailleBridgeStatus>(() => brailleHardwareBridge.getStatus());
  const [bridgeBusy, setBridgeBusy] = useState<boolean>(false);
  const [bridgeFeedback, setBridgeFeedback] = useState<string>('');
  const bridgeCaps = useMemo(() => getBrailleBridgeCapabilities(), []);

  useEffect(() => {
    return brailleHardwareBridge.subscribe(setBridgeStatus);
  }, []);

  const effectiveConfig: BrailleDisplayConfig = useMemo(
    () => ({
      ...DEFAULT_BRAILLE_DISPLAY_CONFIG,
      ...config
    }),
    [config]
  );

  const currentModel: BrailleDisplayDeviceInfo = useMemo(() => {
    return getBrailleDisplayModel(effectiveConfig.modelId);
  }, [effectiveConfig.modelId]);

  const currentGeometry = useMemo(
    () => getBrailleDisplayGeometry(currentModel, effectiveConfig.cells),
    [currentModel, effectiveConfig.cells]
  );

  const currentCapabilities = useMemo(
    () => getBrailleDisplayCapabilities(currentModel),
    [currentModel]
  );

  const currentStripLayout = useMemo(
    () => getBrailleStripLayout(currentModel, effectiveConfig),
    [currentModel, effectiveConfig]
  );

  const handleConnectHardware = async (mode: 'hid' | 'serial' | 'ble') => {
    setBridgeBusy(true);
    setBridgeFeedback('');
    try {
      const next =
        mode === 'hid'
          ? await brailleHardwareBridge.connectUSBHID()
          : mode === 'serial'
          ? await brailleHardwareBridge.connectSerial(9600)
          : await brailleHardwareBridge.connectBluetoothLE();
      const msg = `Connected to ${next.deviceName}. Ready to sync Braille lines and run pin checks.`;
      setBridgeFeedback(msg);
      screenReader.announce(msg, 'assertive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to Braille display.';
      setBridgeFeedback(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setBridgeBusy(false);
    }
  };

  const handleRunPinTest = async (pattern: BraillePinTestPattern, label: string) => {
    const testLine = buildPinTestLine(pattern, currentGeometry.colsPerRow);
    const encoding = effectiveConfig.hardwareOutputEncoding || 'unicode-utf8';
    try {
      if (bridgeStatus.connected) {
        await brailleHardwareBridge.sendBrailleLine(
          encoding === 'ascii-brf' ? testLine.ascii : testLine.unicode,
          encoding
        );
      }
      setBridgeFeedback(`Pin test "${label}" sent (${currentGeometry.colsPerRow} cells): ${testLine.unicode.slice(0, 16)}`);
      screenReader.announce(`Pin test ${label} ready on ${currentGeometry.colsPerRow} cells.`, 'polite');
    } catch (err) {
      setBridgeFeedback(err instanceof Error ? err.message : 'Failed to send pin test pattern.');
    }
  };

  const samplePreviewLines: BrailleDisplayLineItem[] = useMemo(() => {
    const rawSamples = [
      {
        ascii: ',sbraille v#a.j ,welcome to braille book transcriber',
        unicode: '⠠⠎⠃⠗⠁⠊⠇⠇⠑⠀⠧⠼⠁⠲⠚⠀⠠⠺⠑⠇⠉⠕⠍⠑⠀⠞⠕⠀⠃⠗⠁⠊⠇⠇⠑⠀⠃⠕⠕⠅⠀⠞⠗⠁⠝⠎⠉⠗⠊⠃⠑⠗',
        print: 'SBraille v1.0 Welcome to Braille Book Transcriber'
      },
      {
        ascii: ',press p for prev l9e & n for next l9e immediately.',
        unicode: '⠠⠏⠗⠑⠎⠎⠀⠏⠀⠋⠕⠗⠀⠏⠗⠑⠧⠀⠇⠔⠑⠀⠯⠀⠝⠀⠋⠕⠗⠀⠝⠑⠭⠞⠀⠇⠔⠑⠀⠊⠍⠍⠑⠙⠊⠁⠞⠑⠇⠽⠲',
        print: 'Press p for previous line and n for next line immediately.'
      },
      {
        ascii: ',swit* betw5n ,display ,wid? & ,emboss+ ,layout.',
        unicode: '⠠⠎⠺⠊⠞⠡⠀⠃⠑⠞⠺⠢⠝⠀⠠⠙⠊⠎⠏⠇⠁⠽⠀⠠⠺⠊⠙⠹⠀⠯⠀⠠⠑⠍⠃⠕⠎⠎⠬⠀⠠⠇⠁⠽⠕⠥⠞⠲',
        print: 'Switch between Display Width and Embossing Page Layout.'
      }
    ];
    return rawSamples.map((s, idx) => ({
      ...s,
      pageNumber: 1,
      lineInPage: idx + 1,
      sourceLineIndex: idx
    }));
  }, []);

  // Unique list of brands for category filter
  const brandList: ('all' | BrailleDisplayBrand)[] = useMemo(() => {
    const brands = Array.from(new Set(BRAILLE_DISPLAY_CATALOG.map(d => d.brand)));
    return ['all', ...brands];
  }, []);

  // Filtered models
  const filteredModels = useMemo(() => {
    return BRAILLE_DISPLAY_CATALOG.filter(device => {
      const matchesBrand = selectedBrand === 'all' || device.brand === selectedBrand;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        !q ||
        device.name.toLowerCase().includes(q) ||
        device.brand.toLowerCase().includes(q) ||
        device.variantLabel.toLowerCase().includes(q) ||
        device.description.toLowerCase().includes(q);
      return matchesBrand && matchesSearch;
    });
  }, [selectedBrand, searchQuery]);

  const handleSelectModel = (device: BrailleDisplayDeviceInfo) => {
    onChange({
      ...config,
      modelId: device.id,
      cells: device.defaultCells
    });
    audioFeedback.playDotClick(1);
    screenReader.announce(
      `Selected ${device.name} by ${device.brand}. Set display cells to ${device.defaultCells}.`,
      'assertive'
    );
  };

  const handleResetDefaults = () => {
    onChange(DEFAULT_BRAILLE_DISPLAY_CONFIG);
    screenReader.announce('Reset Braille display configuration to default BrailleNote Touch Plus 32', 'polite');
  };

  return (
    <div
      id={panelId}
      aria-labelledby={labelledBy}
      className="space-y-6"
      role="tabpanel"
      aria-label="Refreshable Braille Display Hardware and Models"
    >
      {/* Header Banner */}
      <div className="p-4 bg-slate-800/70 rounded-xl border border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
            <Tv className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              Refreshable Braille Display Selection
            </h3>
            <p className="text-xs text-sky-300 font-semibold mt-0.5 tabular-nums">
              Current device: {currentModel.name} · {currentGeometry.geometryLabel}
            </p>
            <p className="text-xs text-slate-300 mt-1">
              Pick your Braille display model, variant cell count, layout source (Display Width or Embossing Page Layout), and first/last navigation cells.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5 shrink-0 self-start sm:self-center min-h-[44px]"
          title="Reset Braille display settings to defaults"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* What to Show on Braille Display: Display Model vs Embossing Page Layout */}
      <div
        className="p-4 bg-slate-900/80 rounded-xl border border-amber-500/40 space-y-3"
        role="radiogroup"
        aria-label="What to show on the Refreshable Braille Display"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white">
              What to Show on Braille Display (Layout Source)
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Choose whether lines on the Braille display follow your Braille display cell width or mirror the Page Layout set for embossing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {([
            {
              id: 'display-model' as BrailleDisplaySource,
              title: 'According to Braille Display Model',
              subtitle: `Wraps lines to fit ${currentModel.name} (${currentStripLayout.contentCells} content cells${effectiveConfig.showNavCells !== false ? ' + p/n nav cells' : ''})`,
              icon: Layers
            },
            {
              id: 'embosser-layout' as BrailleDisplaySource,
              title: 'According to Page Layout for Embossing',
              subtitle: 'Shows exact embossed book pages line-by-line (margins, headers, footers, page numbers, and page breaks)',
              icon: FileText
            }
          ]).map((option) => {
            const Icon = option.icon;
            const isSelected = (effectiveConfig.displaySource || 'display-model') === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange({ ...effectiveConfig, displaySource: option.id });
                  audioFeedback.playDotClick(option.id === 'display-model' ? 1 : 4);
                  screenReader.announce(`Braille display source set to ${option.title}`, 'assertive');
                }}
                className={`p-3.5 rounded-xl border text-left transition flex items-start gap-3 min-h-[68px] ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-300'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-700 text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold">{option.title}</span>
                    {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {option.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Model Hardware Overview Card */}
      <div className="p-4 bg-slate-950/80 rounded-xl border border-sky-500/50 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-bold text-sky-400">Active Display:</span>
            <span className="text-sm font-bold text-white">{currentModel.name}</span>
            <span className="text-xs text-slate-400">by {currentModel.brand}</span>
          </div>
          <span className="text-xs font-mono font-bold text-sky-300 tabular-nums">
            {currentGeometry.geometryLabel}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {currentModel.description}
        </p>

        {/* Model Cell Variant Picker (when model has specific variants) */}
        {currentModel.availableCellVariants.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-400">
              {currentModel.name} Cell Variants:
            </span>
            {currentModel.availableCellVariants.map((variantCells) => {
              const isActiveVariant = effectiveConfig.cells === variantCells;
              return (
                <button
                  key={variantCells}
                  type="button"
                  onClick={() => {
                    onChange({ ...effectiveConfig, cells: variantCells });
                    audioFeedback.playDotClick(2);
                    screenReader.announce(
                      `Selected ${variantCells}-cell variant for ${currentModel.name}`,
                      'polite'
                    );
                  }}
                  aria-pressed={isActiveVariant}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition min-h-[34px] tabular-nums ${
                    isActiveVariant
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {variantCells} cells
                </button>
              );
            })}
          </div>
        )}

        {/* Hardware Specifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 text-xs">
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-2">
            <Bluetooth className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="truncate">
              <span className="text-[10px] text-slate-500 block">Connections</span>
              <span className="font-semibold text-slate-200">{currentModel.connections.join(', ')}</span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="truncate">
              <span className="text-[10px] text-slate-500 block">Keyboard Input</span>
              <span className="font-semibold text-slate-200">{currentModel.perkinsInput ? '8-Dot Perkins' : 'Standard / Navigation'}</span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="truncate">
              <span className="text-[10px] text-slate-500 block">Routing Keys</span>
              <span className="font-semibold text-slate-200">{currentModel.routingKeys ? 'Cursor Routing Available' : 'No Routing Sensors'}</span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
            <div className="truncate">
              <span className="text-[10px] text-slate-500 block">Compatibility</span>
              <span className="font-semibold text-slate-200 truncate">{currentModel.androidCompatibility}</span>
            </div>
          </div>
        </div>

        {currentCapabilities.supportsTactileGraphics && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
            <strong>Tactile Graphics Matrix Supported:</strong> {currentModel.name} can display multi-line raised diagrams exported from SBraille’s <strong>Tactile Image</strong> tool (8-dot Unicode &amp; Vector SVG).
          </div>
        )}

        {currentCapabilities.hasBuiltInBrowser && currentCapabilities.browserInstallTip && (
          <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-400/40 text-xs text-sky-100 space-y-1">
            <div className="font-bold text-sky-300">
              Built-In Browser Install Tip ({currentCapabilities.builtInOS || 'Standalone Device'})
            </div>
            <p className="leading-relaxed text-slate-200">{currentCapabilities.browserInstallTip}</p>
          </div>
        )}

        {/* Brand-Specific Physical Button Shortcut Guide */}
        <div className="pt-2 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div>
            <span className="text-slate-400 block">Pan Left</span>
            <span className="text-slate-200 font-semibold">{currentCapabilities.shortcutGuide.panLeft}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Pan Right</span>
            <span className="text-slate-200 font-semibold">{currentCapabilities.shortcutGuide.panRight}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Previous Line</span>
            <span className="text-slate-200 font-semibold">{currentCapabilities.shortcutGuide.prevLine}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Next Line</span>
            <span className="text-slate-200 font-semibold">{currentCapabilities.shortcutGuide.nextLine}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Top of Document</span>
            <span className="text-slate-200 font-semibold">{currentCapabilities.shortcutGuide.home}</span>
          </div>
        </div>
      </div>

      {/* Live Hardware Connection & Piezo Pin Diagnostics */}
      <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Live Hardware Connection &amp; Pin Test</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Connect a physical Braille display directly in Chrome or Edge, or run a pin check to spot stuck dots.
            </p>
          </div>
          <span className={`text-xs font-semibold ${bridgeStatus.connected ? 'text-emerald-300' : 'text-slate-400'}`}>
            {bridgeStatus.connected
              ? `Connected: ${bridgeStatus.deviceName}`
              : 'Not directly connected'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bridgeBusy || !bridgeCaps.webHid}
            onClick={() => void handleConnectHardware('hid')}
            className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/50 text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] cursor-pointer"
          >
            <Usb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Connect USB-HID</span>
          </button>
          <button
            type="button"
            disabled={bridgeBusy || !bridgeCaps.webSerial}
            onClick={() => void handleConnectHardware('serial')}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] cursor-pointer"
          >
            <Cable className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Connect Serial</span>
          </button>
          <button
            type="button"
            disabled={bridgeBusy || !bridgeCaps.webBluetooth}
            onClick={() => void handleConnectHardware('ble')}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] cursor-pointer"
          >
            <Bluetooth className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Connect Bluetooth LE</span>
          </button>
          {bridgeStatus.connected && (
            <button
              type="button"
              onClick={() => {
                void brailleHardwareBridge.disconnect();
                setBridgeFeedback('Disconnected from Braille display.');
              }}
              className="px-3 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/50 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] cursor-pointer"
            >
              <Unplug className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-semibold text-slate-400">Pin Check Pattern:</span>
          {(
            [
              { id: 'all-up', label: 'All Dots Up (⣿)' },
              { id: 'checkerboard', label: 'Alternating (⠕⠪)' },
              { id: 'ascending-1-8', label: 'Dots 1–8 Sweep' },
              { id: 'clear', label: 'Clear Pins' }
            ] as const
          ).map((pat) => (
            <button
              key={pat.id}
              type="button"
              onClick={() => void handleRunPinTest(pat.id, pat.label)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 font-semibold min-h-[34px] cursor-pointer"
            >
              {pat.label}
            </button>
          ))}
        </div>

        {(bridgeFeedback || bridgeStatus.lastError) && (
          <p className="text-xs text-slate-200 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
            {bridgeFeedback || bridgeStatus.lastError}
          </p>
        )}
      </div>

      {/* Model Search & Brand Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Choose Braille Display Manufacturer & Model ({BRAILLE_DISPLAY_CATALOG.length} Available)
          </label>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search model or brand..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none min-h-[38px]"
              aria-label="Search braille display models"
            />
          </div>
        </div>

        {/* Brand Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Braille display brands">
          {brandList.map(brand => (
            <button
              key={brand}
              type="button"
              onClick={() => {
                setSelectedBrand(brand);
                screenReader.announce(`Filtered by ${brand === 'all' ? 'All brands' : brand}`, 'polite');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap min-h-[32px] ${
                selectedBrand === brand
                  ? 'bg-sky-500 text-slate-950 font-bold shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {brand === 'all' ? 'All Brands' : brand}
            </button>
          ))}
        </div>

        {/* Displays Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto p-1 border border-slate-800 rounded-xl bg-slate-950/50">
          {filteredModels.map(device => {
            const isSelected = config.modelId === device.id;
            return (
              <div
                key={device.id}
                onClick={() => handleSelectModel(device)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/50 shadow-md'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectModel(device);
                  }
                }}
                aria-pressed={isSelected}
                aria-label={`${device.name} by ${device.brand}. ${device.defaultCells} cells. ${isSelected ? 'Currently selected' : 'Tap to select'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                      {device.brand}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                      <span>{device.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-sky-400" />}
                    </h4>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      {device.variantLabel}
                    </span>
                  </div>

                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300 shrink-0">
                    {device.defaultCells} Cells
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                  <span className="truncate">{device.navControls}</span>
                  <span className="font-semibold text-slate-300 shrink-0 ml-2">{device.connections.join('/')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Additional Braille Display Settings (Cells, Connection, Code, Cursor, Routing) */}
      <div className="pt-4 border-t border-slate-800 space-y-4">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-400" />
          <span>Braille Display Parameters & Cell Configuration</span>
        </h4>

        {/* 1. Cell Count Customizer */}
        <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white">
              Display Cells Count
            </label>
            <span className="text-xs font-mono text-amber-400 font-bold">
              {config.cells} Cells on display strip
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Select or enter the exact number of physical cells on your connected unit:
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {[4, 12, 14, 16, 18, 20, 24, 32, 40, 64, 80, 100, 320, 360].map(cellCount => (
              <button
                key={cellCount}
                type="button"
                onClick={() => {
                  onChange({ ...config, cells: cellCount });
                  screenReader.announce(`Display width set to ${cellCount} cells`, 'polite');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition min-h-[38px] tabular-nums ${
                  config.cells === cellCount
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
                aria-pressed={config.cells === cellCount}
                aria-label={`Set display width to ${cellCount} cells`}
              >
                {cellCount}
              </button>
            ))}

            {/* Custom Input */}
            <div className="flex items-center gap-1 ml-auto">
              <span className="text-[11px] text-slate-400">Custom:</span>
              <input
                type="number"
                min="4"
                max="400"
                value={config.cells}
                onChange={e => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 4 && val <= 400) {
                    onChange({ ...config, cells: val });
                  }
                }}
                className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-center text-amber-400 font-bold min-h-[34px] tabular-nums"
                aria-label="Custom cell count"
              />
            </div>
          </div>
        </div>

        {/* 2. Connection Protocol & Braille Code */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Connection Protocol */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
            <label className="text-xs font-semibold text-white block">
              Connection & Driver Protocol
            </label>
            <p className="text-[11px] text-slate-400">
              Communication pathway between Android and braille unit:
            </p>
            <select
              value={config.connection}
              onChange={e => onChange({ ...config, connection: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-sky-400 min-h-[40px]"
            >
              <option value="auto">Auto-Detect (Recommended)</option>
              <option value="talkback-native">Android 13 to 17 Native Braille (Built-in)</option>
              <option value="brailleback">Google BrailleBack (Android 8 to 12 Legacy)</option>
              <option value="bluetooth-ble">Bluetooth Low Energy (BLE)</option>
              <option value="usb-hid">Direct USB-HID (USB-OTG Cable)</option>
            </select>
          </div>

          {/* Braille Display Code */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
            <label className="text-xs font-semibold text-white block">
              Braille Output Code on Display
            </label>
            <p className="text-[11px] text-slate-400">
              Output representation on refreshable pins:
            </p>
            <select
              value={config.code}
              onChange={e => onChange({ ...config, code: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-sky-400 min-h-[40px]"
            >
              <option value="contracted">Contracted Braille (Grade 2 - matches document table)</option>
              <option value="uncontracted">Uncontracted Braille (Grade 1 - letter-by-letter)</option>
              <option value="computer-8dot">8-Dot Computer Braille (Direct character cells)</option>
            </select>
          </div>
        </div>

        {/* 3. Cursor Representation & Blinking */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Cursor Type */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
            <label className="text-xs font-semibold text-white block">
              Braille Display Cursor Type
            </label>
            <select
              value={config.cursorType}
              onChange={e => onChange({ ...config, cursorType: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-sky-400 min-h-[40px]"
            >
              <option value="dots78-blink">Dots 7 and 8 Blinking (Standard)</option>
              <option value="dot8-underline">Dot 8 Underline (Stationary)</option>
              <option value="dots78-solid">Dots 7 and 8 Solid (No Blinking)</option>
              <option value="none">No Cursor (Hidden)</option>
            </select>
          </div>

          {/* Blink Rate */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
            <label className="text-xs font-semibold text-white block">
              Cursor Blink Rate
            </label>
            <select
              value={config.cursorBlinkMs}
              onChange={e => onChange({ ...config, cursorBlinkMs: parseInt(e.target.value, 10) })}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-sky-400 min-h-[40px]"
            >
              <option value={0}>Solid (No Blinking)</option>
              <option value={300}>Fast (300 ms)</option>
              <option value={600}>Normal / Default (600 ms)</option>
              <option value={1000}>Slow (1000 ms)</option>
            </select>
          </div>
        </div>

        {/* 4. Routing Keys & Layout Options */}
        <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
          <label className="text-xs font-semibold text-white block">
            Navigation, Routing Keys & Display Options
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={effectiveConfig.showNavCells !== false}
                onChange={e => onChange({ ...effectiveConfig, showNavCells: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Show Previous Line (P, above Braille line) &amp; Next Line (N, below Braille line)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={effectiveConfig.routingKeysEnabled}
                onChange={e => onChange({ ...effectiveConfig, routingKeysEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Show Cursor Routing Keys above cells (Off by default)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={effectiveConfig.wordWrap}
                onChange={e => onChange({ ...effectiveConfig, wordWrap: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Word Wrap on Display (wrap complete words)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={effectiveConfig.oneHandedMode}
                onChange={e => onChange({ ...effectiveConfig, oneHandedMode: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>One-Handed Braille Input Mode</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(effectiveConfig.skipBlankLines)}
                onChange={e => onChange({ ...effectiveConfig, skipBlankLines: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Skip Blank Lines when panning / auto-advancing</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(effectiveConfig.expandCurrentWord)}
                onChange={e => onChange({ ...effectiveConfig, expandCurrentWord: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Expand Current Word to Grade 1 while editing</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(effectiveConfig.hardwareAutoSync)}
                onChange={e => onChange({ ...effectiveConfig, hardwareAutoSync: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-sky-500 focus:ring-sky-400"
              />
              <span>Auto-sync active line to connected display</span>
            </label>

            <div className="flex flex-wrap items-center gap-3 sm:col-span-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Status Cells:</span>
                <select
                  value={effectiveConfig.statusCells}
                  onChange={e => onChange({ ...effectiveConfig, statusCells: e.target.value as any })}
                  className="bg-slate-950 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-sky-400 min-h-[36px]"
                >
                  <option value="none">None (Full Line)</option>
                  <option value="left-2">2 Cells on Left</option>
                  <option value="right-2">2 Cells on Right</option>
                  <option value="left-4">4 Cells on Left</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Pan Overlap:</span>
                <select
                  value={effectiveConfig.panOverlapCells ?? 0}
                  onChange={e => onChange({ ...effectiveConfig, panOverlapCells: Number(e.target.value) })}
                  className="bg-slate-950 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-sky-400 min-h-[36px]"
                >
                  <option value={0}>0 cells</option>
                  <option value={1}>1 cell</option>
                  <option value={2}>2 cells</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Hardware Encoding:</span>
                <select
                  value={effectiveConfig.hardwareOutputEncoding || 'unicode-utf8'}
                  onChange={e =>
                    onChange({
                      ...effectiveConfig,
                      hardwareOutputEncoding: e.target.value as 'ascii-brf' | 'unicode-utf8'
                    })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-sky-400 min-h-[36px]"
                >
                  <option value="unicode-utf8">Unicode Braille (UTF-8)</option>
                  <option value="ascii-brf">ASCII BRF (6-Dot)</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2 pt-1 space-y-1">
              <label htmlFor="bd-auto-advance" className="flex justify-between text-xs text-slate-300">
                <span>Auto-Advance Reading Speed</span>
                <span className="font-mono tabular-nums">{effectiveConfig.autoAdvanceSec.toFixed(1)} sec / line</span>
              </label>
              <input
                id="bd-auto-advance"
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={effectiveConfig.autoAdvanceSec}
                onChange={e => onChange({ ...effectiveConfig, autoAdvanceSec: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        </div>

        {/* 5. Live Interactive Hardware Simulation of the Active Model */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-bold text-sky-400 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Hardware Preview ({currentModel.name} · {currentGeometry.geometryLabel})</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Tap first cell <strong className="text-sky-300 font-mono">p</strong> or last cell <strong className="text-emerald-300 font-mono">n</strong> to test
            </span>
          </div>

          <RefreshableBrailleHardwareStrip
            config={effectiveConfig}
            lines={samplePreviewLines}
            activeLineIndex={previewLineIdx}
            totalPages={1}
            currentPage={1}
            activeCursorCol={1}
            tactilePinMode={previewTactilePins}
            onToggleTactilePinMode={() => setPreviewTactilePins(prev => !prev)}
            onPrevLine={() => {
              setPreviewLineIdx(prev => (prev > 0 ? prev - 1 : samplePreviewLines.length - 1));
              audioFeedback.playDotClick(1);
            }}
            onNextLine={() => {
              setPreviewLineIdx(prev => (prev < samplePreviewLines.length - 1 ? prev + 1 : 0));
              audioFeedback.playDotClick(4);
            }}
            onSelectLine={(idx) => setPreviewLineIdx(idx)}
            onChangeDisplaySource={(nextSource) => onChange({ ...effectiveConfig, displaySource: nextSource })}
            enableGlobalHotkeys={false}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};
