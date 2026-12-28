/**
 * SBraille Direct Braille Embossing Engine
 * Supports real direct hardware embossing via WebUSB, WebSerial (COM / USB-Serial),
 * OS Embosser Print Queue (Generic Text-Only / CUPS Raw), and LAN / Raw Spool (.prn / Port 9100).
 */

import { FormattedBook, PageLayoutSettings } from '../types/braille';
import { saveExportToLibraryOrDownload } from './sbrailleLibraryStore';

export type EmbosserConnectionMode = 'usb' | 'serial' | 'system-print' | 'network';

export type EmbosserBrand =
  | 'Index Braille'
  | 'Braillo'
  | 'ViewPlus'
  | 'Enabling Technologies'
  | 'HumanWare'
  | 'Perkins'
  | 'Blista'
  | 'Nippon Telesoft'
  | 'IRIE'
  | 'Interpoint'
  | 'Thiel / Handy Tech'
  | 'Harpo'
  | 'KGS Corporation'
  | 'APH / Educational'
  | 'ONCE / CIDAT'
  | 'Eurobraille'
  | 'Karishma / National'
  | 'Quantum / Mountbatten'
  | 'Telesensory / VersaPoint'
  | 'SinoBraille / Reizen'
  | 'Piaf / Tactile Graphics'
  | 'Papenmeier / Braillex'
  | 'Freedom Scientific / Blazie'
  | 'Triformation / Cranmer'
  | 'Ohtsuki / Japanese Ink+Braille'
  | 'Sagem / French Institutional'
  | 'Nattiq / Middle East & Asia'
  | 'Zychem / Swell Graphics'
  | 'Resus / Eastern Europe Press'
  | 'Elotype / Swiss Institutional'
  | 'TactileView / Thinkable'
  | 'Help Tech / Handy Tech'
  | 'Generic';

export const EMBOSSER_BRANDS: EmbosserBrand[] = [
  'Index Braille',
  'Braillo',
  'ViewPlus',
  'Enabling Technologies',
  'HumanWare',
  'Perkins',
  'Blista',
  'Nippon Telesoft',
  'IRIE',
  'Interpoint',
  'Thiel / Handy Tech',
  'Harpo',
  'KGS Corporation',
  'APH / Educational',
  'ONCE / CIDAT',
  'Eurobraille',
  'Karishma / National',
  'Quantum / Mountbatten',
  'Telesensory / VersaPoint',
  'SinoBraille / Reizen',
  'Piaf / Tactile Graphics',
  'Papenmeier / Braillex',
  'Freedom Scientific / Blazie',
  'Triformation / Cranmer',
  'Ohtsuki / Japanese Ink+Braille',
  'Sagem / French Institutional',
  'Nattiq / Middle East & Asia',
  'Zychem / Swell Graphics',
  'Resus / Eastern Europe Press',
  'Elotype / Swiss Institutional',
  'TactileView / Thinkable',
  'Help Tech / Handy Tech',
  'Generic'
];

export interface EmbosserDeviceModel {
  id: string;
  name: string;
  brand: EmbosserBrand;
  maxCells: number;
  maxLines: number;
  speedCps: number; // Characters per second for realistic embossing time estimates
  supportsInterpoint: boolean;
  supports8Dot: boolean;
  supportsNetwork9100: boolean;
  defaultConnection: EmbosserConnectionMode;
  initType: 'index-v5' | 'braillo' | 'enabling' | 'none';
  description: string;
}

export type EmbosserProtocolId =
  | 'index-v5'
  | 'braillo'
  | 'enabling'
  | 'viewplus-tiger'
  | 'mountbatten'
  | 'thiel'
  | 'esc-p-braille'
  | 'swell-graphics'
  | 'generic-esc';

export interface EmbosserProtocolProfile {
  id: EmbosserProtocolId;
  label: string;
  description: string;
  isSwellGraphics: boolean;
  supportsDirectBrf: boolean;
  recommendedBaud: number;
  recommendedLineEnding: 'crlf' | 'lf';
  recommendedInit: boolean;
}

export interface EmbosserConfig {
  modelId: string;
  connectionMode: EmbosserConnectionMode;
  interpoint: boolean;
  mirrorMargins: boolean;
  copies: number;
  lineEnding: 'crlf' | 'lf';
  formFeedBetweenPages: boolean;
  trailingFormFeed: boolean;
  sendEofCtrlZ: boolean;
  sendHardwareInit: boolean;
  eightDot: boolean;
  baudRate: number;
  flowControl: 'none' | 'hardware';
  networkHost: string;
  networkPort: number;
  /** Optional page selection filter for manual duplex embossing on single-sided units */
  pageSubset?: 'all' | 'odd' | 'even';
  /** Optional back-to-front page ordering so cut-sheet stackers land with Page 1 on top */
  reverseOrder?: boolean;
  /** Optional collated copies (true = 1,2,3 1,2,3; false = 1,1 2,2 3,3) */
  collateCopies?: boolean;
  /** Optional serial framing for legacy embossers */
  serialDataBits?: 7 | 8;
  serialStopBits?: 1 | 2;
  serialParity?: 'none' | 'even' | 'odd';
}

export const EMBOSSER_CATALOG: EmbosserDeviceModel[] = [
  // Index Braille (14 models — Index FanFold-D V5 is the default)
  {
    id: 'index-fanfold-v5',
    name: 'Index FanFold-D V5 (Default)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'High-speed tractor-fed continuous fanfold interpoint production embosser (300 CPS, USB, Wi-Fi & LAN Port 9100, acoustic hood).'
  },
  {
    id: 'index-fanfold-v4',
    name: 'Index FanFold-D V4',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Classic V4 high-speed tractor-fed continuous fanfold interpoint Braille embosser (300 CPS).'
  },
  {
    id: 'index-everest-v5',
    name: 'Index Everest-D V5',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Cut-sheet interpoint desktop Braille embosser (100 CPS, USB, Wi-Fi & LAN Port 9100).'
  },
  {
    id: 'index-everest-v4',
    name: 'Index Everest-D V4',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Classic V4 cut-sheet interpoint desktop Braille embosser (100 CPS, USB/Serial/LAN).'
  },
  {
    id: 'index-everest-v3',
    name: 'Index Everest-D V3',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'V3 cut-sheet interpoint desktop Braille embosser (100 CPS, USB/Serial/Parallel).'
  },
  {
    id: 'index-basic-v5',
    name: 'Index Basic-D V5',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Tractor-fed continuous fanfold interpoint embosser (100 CPS, USB & Network).'
  },
  {
    id: 'index-basic-v4',
    name: 'Index Basic-D V4',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Classic V4 tractor-fed fanfold interpoint Braille embosser (100 CPS).'
  },
  {
    id: 'index-basic-v3',
    name: 'Index Basic-D V3',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'V3 tractor-fed continuous fanfold interpoint embosser (100 CPS).'
  },
  {
    id: 'index-basic-s-v3',
    name: 'Index Basic-S V3 (Single-Sided)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Single-sided tractor-fed desktop Braille embosser (50 CPS).'
  },
  {
    id: 'index-braillebox-v5',
    name: 'Index BrailleBox V5',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'High-speed production cut-sheet Braille embosser (300 CPS, 400-sheet tray).'
  },
  {
    id: 'index-braillebox-v4',
    name: 'Index BrailleBox V4',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'V4 high-speed cut-sheet booklet production Braille embosser (300 CPS).'
  },
  {
    id: 'index-4waves-pro',
    name: 'Index 4Waves PRO',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'High-volume production tractor-fed Braille embosser with integrated acoustic cabinet (300 CPS).'
  },
  {
    id: 'index-4x4-pro-v3',
    name: 'Index 4x4 PRO V3',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Magazine and newspaper saddle-folded 4-page booklet interpoint embosser (100 CPS).'
  },
  {
    id: 'index-4x4-pro-v2',
    name: 'Index 4x4 PRO V2',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Classic V2 saddle-stitched booklet interpoint Braille embosser (100 CPS).'
  },

  // Braillo (10 models)
  {
    id: 'braillo-200',
    name: 'Braillo 200',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'braillo',
    description: 'Heavy-duty continuous tractor-feed interpoint Braille embosser (200 CPS).'
  },
  {
    id: 'braillo-270',
    name: 'Braillo 270',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 270,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'braillo',
    description: 'Classic industrial continuous fanfold interpoint Braille press (270 CPS).'
  },
  {
    id: 'braillo-300-s2',
    name: 'Braillo 300 S2',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'braillo',
    description: 'Industrial continuous-feed interpoint Braille press embosser (300 CPS).'
  },
  {
    id: 'braillo-400-s',
    name: 'Braillo 400 S',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 400,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'High-speed institutional continuous fanfold Braille press (400 CPS, 1200 pages/hour).'
  },
  {
    id: 'braillo-400-sr',
    name: 'Braillo 400 SR (Roll-Fed)',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 400,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Roll-fed continuous interpoint production Braille press with inline cutter (400 CPS).'
  },
  {
    id: 'braillo-450-s2',
    name: 'Braillo 450 S2',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 450,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Series-2 production interpoint Braille press with enhanced dot consistency (450 CPS).'
  },
  {
    id: 'braillo-600-s2',
    name: 'Braillo 600 S2',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'High-volume production Braille press embosser (600 CPS, 1800 pages/hour).'
  },
  {
    id: 'braillo-600-sr',
    name: 'Braillo 600 SR (Roll-Fed Press)',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'High-speed roll-fed interpoint press with automatic sheet stacking (600 CPS).'
  },
  {
    id: 'braillo-650-sf',
    name: 'Braillo 650 SF (Sheet Feeder)',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 650,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Roll-fed & sheet-cutting press embosser with saddle-stitching support (650 CPS).'
  },
  {
    id: 'braillo-650-sw',
    name: 'Braillo 650 SW (Continuous Roll)',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 650,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Industrial roll-to-booklet high-speed Braille press with inline folder/stitcher (650 CPS).'
  },

  // ViewPlus (14 models)
  {
    id: 'viewplus-columbia',
    name: 'ViewPlus Columbia',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Tractor-fed interpoint embosser with Tiger tactile graphics support (100 CPS).'
  },
  {
    id: 'viewplus-delta',
    name: 'ViewPlus Delta',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Cut-sheet interpoint desktop embosser with Tiger graphics (100 CPS).'
  },
  {
    id: 'viewplus-premier-100',
    name: 'ViewPlus Tiger Premier 100',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'High-speed double-sided Braille and tactile graphics embosser (100 CPS).'
  },
  {
    id: 'viewplus-premier-80',
    name: 'ViewPlus Tiger Premier 80',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Double-sided interpoint Tiger tactile graphics and Braille embosser (80 CPS).'
  },
  {
    id: 'viewplus-pro-ink',
    name: 'ViewPlus Tiger Pro + Ink Attachment',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Heavy-duty Braille, tactile graphics, and optional color ink overprint embosser (100 CPS).'
  },
  {
    id: 'viewplus-embraille',
    name: 'ViewPlus EmBraille',
    brand: 'ViewPlus',
    maxCells: 34,
    maxLines: 25,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact single-sided desktop Braille embosser for home and classroom (25 CPS).'
  },
  {
    id: 'viewplus-spotdot',
    name: 'ViewPlus SpotDot (Ink + Braille)',
    brand: 'ViewPlus',
    maxCells: 34,
    maxLines: 25,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Combined color ink printer and Braille/tactile graphics embosser (50 CPS).'
  },
  {
    id: 'viewplus-max',
    name: 'ViewPlus Max (Wide Tactile & Braille)',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Wide-format tractor-fed Braille and 20 DPI tactile graphics embosser (60 CPS).'
  },
  {
    id: 'viewplus-cub',
    name: 'ViewPlus Tiger Cub',
    brand: 'ViewPlus',
    maxCells: 34,
    maxLines: 25,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Desktop single-sided Tiger tactile graphics and Braille embosser (50 CPS).'
  },
  {
    id: 'viewplus-cub-jr',
    name: 'ViewPlus Tiger Cub Jr.',
    brand: 'ViewPlus',
    maxCells: 34,
    maxLines: 25,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact personal single-sided Braille and tactile graphics embosser (30 CPS).'
  },
  {
    id: 'viewplus-elite-150',
    name: 'ViewPlus Elite 150',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Production interpoint Braille and Tiger tactile graphics embosser (150 CPS).'
  },
  {
    id: 'viewplus-elite-200',
    name: 'ViewPlus Elite 200',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-volume interpoint Braille and tactile graphics production embosser (200 CPS).'
  },
  {
    id: 'viewplus-rogue-sheet',
    name: 'ViewPlus Rogue Sheet',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Cut-sheet interpoint embosser with high-resolution Tiger tactile graphics (120 CPS).'
  },
  {
    id: 'viewplus-rogue-track',
    name: 'ViewPlus Rogue Track',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Continuous tractor-fed interpoint Braille and tactile graphics embosser (120 CPS).'
  },

  // Enabling Technologies (13 models)
  {
    id: 'enabling-juliet-120',
    name: 'Enabling Juliet 120',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Reliable double-sided interpoint tractor-fed embosser (120 CPS, USB/Serial/LAN).'
  },
  {
    id: 'enabling-juliet-pro-60',
    name: 'Enabling Juliet Pro 60',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Classic wide-carriage interpoint desktop embosser (60 CPS, Serial/Parallel/USB).'
  },
  {
    id: 'enabling-juliet-classic',
    name: 'Enabling Juliet Classic',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 55,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Proven narrow/wide tractor-fed interpoint school embosser (55 CPS).'
  },
  {
    id: 'enabling-romeo-60',
    name: 'Enabling Romeo 60',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Single-sided desktop Braille embosser (60 CPS, USB/Serial/Wi-Fi).'
  },
  {
    id: 'enabling-romeo-pro-50',
    name: 'Enabling Romeo Pro 50',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Proven single-sided classroom and office tractor-fed embosser (50 CPS).'
  },
  {
    id: 'enabling-romeo-attache',
    name: 'Enabling Romeo Attaché / Pro',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Portable briefcase-style single-sided Braille embosser for travel and field work (25 CPS).'
  },
  {
    id: 'enabling-romeo-25',
    name: 'Enabling Romeo 25',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Entry-level single-sided tractor-fed Braille embosser (25 CPS).'
  },
  {
    id: 'enabling-thomas-pro',
    name: 'Enabling Thomas Pro',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Compact single-sided personal and educational Braille embosser (40 CPS).'
  },
  {
    id: 'enabling-braille-express-150',
    name: 'Enabling Braille Express 150',
    brand: 'Enabling Technologies',
    maxCells: 44,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Production interpoint embosser for schools and regional Braille presses (150 CPS).'
  },
  {
    id: 'enabling-braille-express-100',
    name: 'Enabling Braille Express 100',
    brand: 'Enabling Technologies',
    maxCells: 44,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Medium-to-high-volume interpoint production embosser (100 CPS).'
  },
  {
    id: 'enabling-bookmaker',
    name: 'Enabling Bookmaker',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Medium-volume interpoint tractor-fed embosser built for continuous textbook production (80 CPS).'
  },
  {
    id: 'enabling-brailleplace',
    name: 'Enabling BraillePlace',
    brand: 'Enabling Technologies',
    maxCells: 44,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: 'Heavy-duty institutional interpoint Braille production embosser (120 CPS).'
  },
  {
    id: 'enabling-marathon',
    name: 'Enabling Marathon Brailler',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'High-speed continuous single-sided tractor-fed Braille embosser (200 CPS).'
  },

  // HumanWare (3 models)
  {
    id: 'mountbatten-tutor',
    name: 'Mountbatten Brailler / Tutor',
    brand: 'HumanWare',
    maxCells: 34,
    maxLines: 25,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Classroom electronic Brailler and tactile embosser (USB/Serial/Bluetooth).'
  },
  {
    id: 'mountbatten-whisperer',
    name: 'Mountbatten Whisperer / LS',
    brand: 'HumanWare',
    maxCells: 34,
    maxLines: 25,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Low-noise electronic Brailler and learning system embosser for early Braille literacy (20 CPS).'
  },
  {
    id: 'mountbatten-pro',
    name: 'Mountbatten Pro',
    brand: 'HumanWare',
    maxCells: 34,
    maxLines: 25,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Professional electronic Brailler with integrated audio feedback and direct BRF embossing.'
  },

  // Perkins (2 models)
  {
    id: 'perkins-smart-brailler',
    name: 'Perkins SMART Brailler',
    brand: 'Perkins',
    maxCells: 34,
    maxLines: 25,
    speedCps: 18,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Interactive audio-visual mechanical Brailler with USB BRF transfer support.'
  },
  {
    id: 'perkins-electric-embosser',
    name: 'Perkins Electronic / USB Embosser Adapter',
    brand: 'Perkins',
    maxCells: 34,
    maxLines: 25,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Motorized Perkins Brailler profile for direct serial/USB single-sided embossing.'
  },

  // Blista (3 models)
  {
    id: 'blista-brailletec',
    name: 'Blista Brailletec / Puma',
    brand: 'Blista',
    maxCells: 40,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'German precision interpoint Braille embosser (6-dot & 8-dot, 120 CPS).'
  },
  {
    id: 'blista-box-interpoint',
    name: 'Blista-Box Interpoint',
    brand: 'Blista',
    maxCells: 40,
    maxLines: 29,
    speedCps: 160,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Enclosed acoustic interpoint sheet Braille embosser engineered for libraries (160 CPS).'
  },
  {
    id: 'blista-puma-vii',
    name: 'Blista Puma VII Production Press',
    brand: 'Blista',
    maxCells: 42,
    maxLines: 29,
    speedCps: 240,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-speed German institutional interpoint press with 6-dot and 8-dot embossing (240 CPS).'
  },

  // Nippon Telesoft (5 models)
  {
    id: 'nippon-gemini-super',
    name: 'Nippon Telesoft Gemini Super',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Simultaneous ink-print and double-sided interpoint Braille embosser (80 CPS).'
  },
  {
    id: 'nippon-dog-multi',
    name: 'Nippon Telesoft Dog-Multi / ESA721',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 28,
    speedCps: 90,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'High-precision Japanese/International interpoint Braille and tactile graphics embosser (90 CPS).'
  },
  {
    id: 'nippon-tp-32',
    name: 'Nippon Telesoft TP-32 Compact',
    brand: 'Nippon Telesoft',
    maxCells: 32,
    maxLines: 24,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact 32-cell single-sided desktop Braille embosser for schools and offices (40 CPS).'
  },
  {
    id: 'nippon-esa600',
    name: 'Nippon Telesoft ESA600 Interpoint',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Fast cut-sheet interpoint Braille embosser with tactile graphics capability (100 CPS).'
  },
  {
    id: 'nippon-bp-300',
    name: 'Nippon Telesoft BP-300 Production',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-volume interpoint Braille press for libraries and publishing centers (200 CPS).'
  },

  // IRIE (4 models)
  {
    id: 'irie-brailletrac-120',
    name: 'IRIE BrailleTrac 120',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Tractor-fed interpoint Braille embosser with tactile graphics and quiet operation (120 CPS).'
  },
  {
    id: 'irie-braillesheet-120',
    name: 'IRIE BrailleSheet 120',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Cut-sheet interpoint Braille embosser with 100-sheet automatic feeder (120 CPS).'
  },
  {
    id: 'irie-braillebuddy',
    name: 'IRIE BrailleBuddy',
    brand: 'IRIE',
    maxCells: 34,
    maxLines: 25,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Lightweight portable single-sided Braille embosser for students and personal use (25 CPS).'
  },
  {
    id: 'irie-brailleexpress-200',
    name: 'IRIE BrailleExpress 200',
    brand: 'IRIE',
    maxCells: 44,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-speed production interpoint tractor-fed embosser with tactile graphics (200 CPS).'
  },

  // Interpoint (Belgium) (3 models)
  {
    id: 'interpoint-55',
    name: 'Interpoint 55 (High-Speed Press)',
    brand: 'Interpoint',
    maxCells: 44,
    maxLines: 29,
    speedCps: 800,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Belgian pneumatic ultra-high-speed interpoint Braille press (800 CPS, 2400 pages/hour).'
  },
  {
    id: 'interpoint-55-roll',
    name: 'Interpoint 55 Roll-Fed Press',
    brand: 'Interpoint',
    maxCells: 44,
    maxLines: 29,
    speedCps: 800,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Continuous paper-roll industrial Braille press with inline folding and binding (800 CPS).'
  },
  {
    id: 'interpoint-nv-pro',
    name: 'Interpoint NV Production Press',
    brand: 'Interpoint',
    maxCells: 44,
    maxLines: 29,
    speedCps: 500,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Heavy-duty institutional double-sided Braille book press (500 CPS).'
  },

  // Thiel / Handy Tech (4 models)
  {
    id: 'thiel-porta',
    name: 'Thiel Porta Personal Embosser',
    brand: 'Thiel / Handy Tech',
    maxCells: 40,
    maxLines: 28,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'German portable single-sided desktop Braille embosser (30 CPS, 6-dot & 8-dot).'
  },
  {
    id: 'thiel-beta-x3',
    name: 'Thiel Beta X3 Interpoint',
    brand: 'Thiel / Handy Tech',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'High-precision German interpoint continuous-feed Braille embosser (120 CPS).'
  },
  {
    id: 'thiel-impacto-600',
    name: 'Thiel Impacto 600 Production',
    brand: 'Thiel / Handy Tech',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Fast double-sided production embosser widely used in European Braille centers (200 CPS).'
  },
  {
    id: 'thiel-impacto-texto',
    name: 'Thiel Impacto Texto (Ink + Braille)',
    brand: 'Thiel / Handy Tech',
    maxCells: 42,
    maxLines: 29,
    speedCps: 180,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Combined interpoint Braille embosser and synchronized ink-print text printer (180 CPS).'
  },

  // Harpo (3 models)
  {
    id: 'harpo-piaf',
    name: 'Harpo PIAF Tactile & Braille Maker',
    brand: 'Harpo',
    maxCells: 34,
    maxLines: 25,
    speedCps: 35,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Swelled-paper tactile graphics and Braille preparation print profile for PIAF fusers.'
  },
  {
    id: 'harpo-mountbatten-b',
    name: 'Harpo Mountbatten Learning System',
    brand: 'Harpo',
    maxCells: 34,
    maxLines: 25,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Harpo-engineered Mountbatten Tutor/Whisperer Braille writer and classroom embosser.'
  },
  {
    id: 'harpo-braille-pen-emboss',
    name: 'Harpo Compact Desktop Embosser',
    brand: 'Harpo',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact European desktop interpoint BRF embosser profile (60 CPS).'
  },

  // KGS Corporation (Japan) (3 models)
  {
    id: 'kgs-bt-5000',
    name: 'KGS BT-5000 Interpoint Embosser',
    brand: 'KGS Corporation',
    maxCells: 42,
    maxLines: 28,
    speedCps: 90,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Japanese precision interpoint Braille embosser with silent mechanical drive (90 CPS).'
  },
  {
    id: 'kgs-bp-10',
    name: 'KGS Braille Printer BP-10',
    brand: 'KGS Corporation',
    maxCells: 34,
    maxLines: 25,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Personal single-sided desktop Braille printer from KGS Corporation (30 CPS).'
  },
  {
    id: 'kgs-dots-printer',
    name: 'KGS Tactile & Braille Printer',
    brand: 'KGS Corporation',
    maxCells: 40,
    maxLines: 28,
    speedCps: 70,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Dual Braille text and raised tactile diagram embosser from KGS (70 CPS).'
  },

  // APH / Educational (2 models)
  {
    id: 'aph-pageblaster',
    name: 'APH PageBlaster (Interpoint)',
    brand: 'APH / Educational',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'American Printing House for the Blind double-sided tractor-fed classroom embosser (100 CPS).'
  },
  {
    id: 'aph-pixblaster',
    name: 'APH PixBlaster (Tactile & Braille)',
    brand: 'APH / Educational',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'APH high-resolution tactile graphics and interpoint Braille embosser for STEM classrooms (100 CPS).'
  },

  // ONCE / CIDAT (2 models)
  {
    id: 'cidat-impacto',
    name: 'ONCE CIDAT Impacto 600',
    brand: 'ONCE / CIDAT',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Spanish ONCE / CIDAT interpoint institutional Braille press (200 CPS).'
  },
  {
    id: 'cidat-porta-braille',
    name: 'ONCE CIDAT Porta-Thiel Desktop',
    brand: 'ONCE / CIDAT',
    maxCells: 40,
    maxLines: 28,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Compact ONCE educational desktop single-sided Braille embosser (45 CPS).'
  },

  // Eurobraille (2 models)
  {
    id: 'eurobraille-bbook-emboss',
    name: 'Eurobraille Desktop Interpoint Embosser',
    brand: 'Eurobraille',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'French/European interpoint Braille embosser profile supporting 6-dot and 8-dot BRF (100 CPS).'
  },
  {
    id: 'eurobraille-esys-spool',
    name: 'Eurobraille Standard BRF Embosser',
    brand: 'Eurobraille',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Standard European 40-cell desktop BRF embosser profile (60 CPS).'
  },

  // Karishma / National (India) (2 models)
  {
    id: 'karishma-braille-press',
    name: 'Karishma Bharati Braille Embosser',
    brand: 'Karishma / National',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'South Asian Bharati-standard interpoint Braille embosser for schools and presses (80 CPS).'
  },
  {
    id: 'national-braille-press-ind',
    name: 'National Interpoint Braille Embosser',
    brand: 'Karishma / National',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Institutional tractor-fed interpoint Braille embosser widely used across South Asia (100 CPS).'
  },

  // Generic (3 models)
  {
    id: 'generic-brf-6dot',
    name: 'Generic 6-Dot BRF Embosser (Standard)',
    brand: 'Generic',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Universal North American ASCII BRF pass-through compatible with any standard Braille embosser.'
  },
  {
    id: 'generic-comp8',
    name: 'Generic 8-Dot Computer Braille Embosser',
    brand: 'Generic',
    maxCells: 44,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Universal 8-dot raw ASCII pass-through for computer and technical Braille embossers.'
  },
  {
    id: 'generic-interpoint-press',
    name: 'Generic Interpoint Tractor Press',
    brand: 'Generic',
    maxCells: 44,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Universal double-sided tractor-fed Braille press profile using raw CR/LF + Form Feed (0x0C).'
  },
  // Additional Index Braille Production & Legacy Models
  {
    id: 'index-fanfold-d-v5-pro',
    name: 'Index FanFold-D V5 High-Volume Press',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 340,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'High-volume continuous tractor-fed fanfold interpoint press with acoustic cabinet and Gigabit Port 9100 spooling.'
  },
  {
    id: 'index-braillebox-v5-pro',
    name: 'Index BrailleBox V5 Newspaper & Book Press',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 330,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: '400-sheet A3/11.5x12 saddle-stitch booklet & textbook production press (330 CPS).'
  },
  {
    id: 'index-advanced-v2',
    name: 'Index Advanced-D V2',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Classic V2 tractor-fed interpoint Braille embosser (80 CPS, Serial/Centronics).'
  },
  {
    id: 'index-classic-v2',
    name: 'Index Classic-S V2',
    brand: 'Index Braille',
    maxCells: 40,
    maxLines: 28,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Single-sided desktop tractor-fed Braille embosser (45 CPS, RS-232 Serial).'
  },
  // Additional Braillo Norway High-Speed Presses
  {
    id: 'braillo-650-sf2',
    name: 'Braillo 650 SF2 Magazine & Textbook Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 650,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '650 CPS automated 4-page signature folder and stitcher industrial Braille press.'
  },
  // Additional Enabling Technologies Models
  {
    id: 'enabling-romeo-pro-le',
    name: 'Enabling Romeo Pro LE (Narrow)',
    brand: 'Enabling Technologies',
    maxCells: 34,
    maxLines: 28,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Compact single-sided narrow-carriage tractor-fed Braille embosser (50 CPS).'
  },
  {
    id: 'enabling-pedigree',
    name: 'Enabling Pedigree Compact',
    brand: 'Enabling Technologies',
    maxCells: 32,
    maxLines: 25,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Portable personal single-sided Braille embosser (30 CPS).'
  },
  // Additional HumanWare Models
  {
    id: 'humanware-romeo-40',
    name: 'HumanWare Romeo 40',
    brand: 'HumanWare',
    maxCells: 40,
    maxLines: 28,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Single-sided 40-cell desktop tractor-fed Braille embosser with Firebird tactile support.'
  },
  {
    id: 'humanware-juliet-60',
    name: 'HumanWare Juliet 60',
    brand: 'HumanWare',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Double-sided interpoint 40-cell desktop tractor-fed Braille embosser (60 CPS).'
  },
  // Quantum / Mountbatten Australia (Additional Models)
  {
    id: 'mountbatten-learning-system',
    name: 'Mountbatten Learning System (LS)',
    brand: 'Quantum / Mountbatten',
    maxCells: 34,
    maxLines: 27,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Classroom electronic Braille writer and computer-connected single-sheet embosser.'
  },
  {
    id: 'quantum-braille-writer-ii',
    name: 'Quantum Technology MB-II Embosser',
    brand: 'Quantum / Mountbatten',
    maxCells: 34,
    maxLines: 26,
    speedCps: 18,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Australian Quantum Technology serial Braille writer and desktop embosser.'
  },
  {
    id: 'mountbatten-mimic-pro',
    name: 'Mountbatten Brailler + Mimic LCD Suite',
    brand: 'Quantum / Mountbatten',
    maxCells: 34,
    maxLines: 27,
    speedCps: 24,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Teacher-student bidirectional Braille embosser with live print display integration.'
  },
  // Telesensory / VersaPoint (5 models)
  {
    id: 'telesensory-versapoint-40',
    name: 'Telesensory VersaPoint 40',
    brand: 'Telesensory / VersaPoint',
    maxCells: 40,
    maxLines: 28,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Classic 40 CPS tractor-fed single-sided desktop Braille embosser (RS-232 / Centronics).'
  },
  {
    id: 'telesensory-versapoint-duo',
    name: 'Telesensory VersaPoint Duo (Interpoint)',
    brand: 'Telesensory / VersaPoint',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Double-sided interpoint tractor-fed Braille embosser developed with Enabling Technologies (60 CPS).'
  },
  {
    id: 'telesensory-ozy',
    name: 'Telesensory Ozy Compact Embosser',
    brand: 'Telesensory / VersaPoint',
    maxCells: 34,
    maxLines: 27,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Compact personal single-sided serial Braille embosser.'
  },
  {
    id: 'telesensory-vanguard',
    name: 'Telesensory Vanguard Production Embosser',
    brand: 'Telesensory / VersaPoint',
    maxCells: 42,
    maxLines: 29,
    speedCps: 90,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'High-duty 90 CPS double-sided interpoint continuous fanfold Braille embosser.'
  },
  {
    id: 'telesensory-bp-1',
    name: 'Telesensory BraillePrinter BP-1',
    brand: 'Telesensory / VersaPoint',
    maxCells: 40,
    maxLines: 28,
    speedCps: 35,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Classic institutional tractor-fed single-sided ASCII Braille printer.'
  },
  // SinoBraille / Reizen (5 models)
  {
    id: 'sinobraille-sb-120',
    name: 'SinoBraille SB-120 Interpoint',
    brand: 'SinoBraille / Reizen',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '120 CPS double-sided tractor-fed interpoint Braille embosser for schools and resource centers.'
  },
  {
    id: 'sinobraille-sb-60',
    name: 'SinoBraille SB-60 Desktop',
    brand: 'SinoBraille / Reizen',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '60 CPS single-sided fanfold desktop Braille embosser with USB & LAN connectivity.'
  },
  {
    id: 'sinobraille-sb-300-press',
    name: 'SinoBraille SB-300 High-Speed Press',
    brand: 'SinoBraille / Reizen',
    maxCells: 44,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: '300 CPS double-sided continuous fanfold production Braille press.'
  },
  {
    id: 'reizen-rl-350',
    name: 'Reizen RL-350 Tactile & Braille Embosser',
    brand: 'SinoBraille / Reizen',
    maxCells: 40,
    maxLines: 28,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact desktop USB single-sided Braille and tactile relief embosser.'
  },
  {
    id: 'reizen-braille-pro-100',
    name: 'Reizen BraillePro 100 Interpoint',
    brand: 'SinoBraille / Reizen',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '100 CPS interpoint tractor-fed Braille embosser with built-in acoustic dampening.'
  },
  // Piaf / Tactile Graphics (4 models)
  {
    id: 'harpo-piaf-tactile',
    name: 'Harpo PIAF (Pictures In A Flash) Tactile Maker',
    brand: 'Piaf / Tactile Graphics',
    maxCells: 40,
    maxLines: 28,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Capsule/swell-paper tactile graphics and raised Braille diagram processor via OS print queue.'
  },
  {
    id: 'zychem-zyfuse-tactile',
    name: 'Zychem Zyfuse Tactile Swell-Paper Heater',
    brand: 'Piaf / Tactile Graphics',
    maxCells: 40,
    maxLines: 28,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Zytex2 swell-paper tactile diagram & mathematical Braille sheet formatter.'
  },
  {
    id: 'thermoform-brailon-duplicator',
    name: 'American Thermoform Brailon Master Profile',
    brand: 'Piaf / Tactile Graphics',
    maxCells: 42,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Single-sided deep-dot master page profile optimized for Brailon thermoform vacuum duplication.'
  },
  {
    id: 'tactile-view-graphic-press',
    name: 'TactileView High-Relief Braille & Diagram Profile',
    brand: 'Piaf / Tactile Graphics',
    maxCells: 42,
    maxLines: 29,
    speedCps: 75,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'High-relief tactile STEM chart and 6/8-dot Braille production profile.'
  },
  // Additional Nippon Telesoft, IRIE, KGS, APH & Karishma Models
  {
    id: 'nippon-gemini-super-pro',
    name: 'Nippon Telesoft Gemini Super Pro (Ink + Braille)',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Simultaneous ink-print and double-sided interpoint Braille tractor-fed embosser.'
  },
  {
    id: 'nippon-tp-32-pro',
    name: 'Nippon Telesoft TP-32 Pro (8-Dot USB)',
    brand: 'Nippon Telesoft',
    maxCells: 32,
    maxLines: 26,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact Japanese 32-cell tractor-fed single-sided desktop 8-dot Braille embosser.'
  },
  {
    id: 'irie-braille-buddy-usb',
    name: 'IRIE Braille Buddy Personal USB',
    brand: 'IRIE',
    maxCells: 40,
    maxLines: 28,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact low-cost single-sided tractor-fed Braille and Tiger tactile graphics embosser.'
  },
  {
    id: 'aph-pageblaster-pro',
    name: 'APH PageBlaster Cut-Sheet Interpoint',
    brand: 'APH / Educational',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'American Printing House for the Blind cut-sheet interpoint classroom & textbook embosser (100 CPS).'
  },
  {
    id: 'aph-pixblaster-graphics',
    name: 'APH PixBlaster High-Resolution Tactile Graphics',
    brand: 'APH / Educational',
    maxCells: 42,
    maxLines: 29,
    speedCps: 90,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'APH tractor-fed interpoint Braille and high-resolution STEM tactile graphics embosser (90 CPS).'
  },
  {
    id: 'karishma-national-press-200',
    name: 'National Braille Press India / Pakistan High-Speed 200',
    brand: 'Karishma / National',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'South Asian regional textbook and Urdu/Bharati curriculum interpoint production press (200 CPS).'
  },

  // Papenmeier / Braillex (5 models)
  {
    id: 'papenmeier-braillex-print-80',
    name: 'Papenmeier Braillex Print 80',
    brand: 'Papenmeier / Braillex',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'German institutional 6/8-dot interpoint desktop Braille embosser (80 CPS).'
  },
  {
    id: 'papenmeier-el-emboss-120',
    name: 'Papenmeier EL-Emboss 120 Interpoint',
    brand: 'Papenmeier / Braillex',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Quiet enclosed double-sided office & university Braille embosser (120 CPS).'
  },
  {
    id: 'papenmeier-braillex-compact',
    name: 'Papenmeier Braillex Compact 40',
    brand: 'Papenmeier / Braillex',
    maxCells: 40,
    maxLines: 28,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Portable single-sided German personal Braille embosser (45 CPS).'
  },
  {
    id: 'papenmeier-braillex-press-250',
    name: 'Papenmeier Braillex Production Press 250',
    brand: 'Papenmeier / Braillex',
    maxCells: 44,
    maxLines: 29,
    speedCps: 250,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Heavy-duty tractor-fed European production interpoint Braille press (250 CPS).'
  },
  {
    id: 'papenmeier-braillex-ink-duo',
    name: 'Papenmeier Braillex Ink+Braille Duo',
    brand: 'Papenmeier / Braillex',
    maxCells: 40,
    maxLines: 28,
    speedCps: 70,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Combined synchronized ink-print and single-sided Braille educational printer (70 CPS).'
  },

  // Freedom Scientific / Blazie (6 models)
  {
    id: 'blazie-braille-blazer',
    name: 'Blazie Braille Blazer (Classic)',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 34,
    maxLines: 25,
    speedCps: 15,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Iconic portable personal Braille embosser with built-in speech synthesizer (15 CPS, Serial).'
  },
  {
    id: 'blazie-braille-blazer-usb',
    name: 'Blazie Braille Blazer USB/Serial Adapter',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 34,
    maxLines: 25,
    speedCps: 18,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Blazie Blazer configured for modern USB-to-Serial RS-232 bridges (9600 baud).'
  },
  {
    id: 'blazie-power-brailler',
    name: 'Blazie Power Brailler 40',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 40,
    maxLines: 28,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Classic 40-cell tractor-fed single-sided desktop Braille embosser (40 CPS).'
  },
  {
    id: 'fs-focus-emboss-bridge',
    name: 'Freedom Scientific Institutional Print Queue',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Standard Windows Generic Text-Only / Freedom Scientific Braille spool profile.'
  },
  {
    id: 'fs-romeo-pro-60-fs',
    name: 'Freedom Scientific / Enabling Romeo Pro 60',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Rugged 60 CPS single-sided tractor-fed Braille embosser with tactile graphics.'
  },
  {
    id: 'fs-juliet-pro-120-fs',
    name: 'Freedom Scientific / Enabling Juliet Pro 120',
    brand: 'Freedom Scientific / Blazie',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'High-reliability 120 CPS interpoint tractor-fed Braille embosser.'
  },

  // Triformation / Cranmer (6 models)
  {
    id: 'cranmer-modified-perkins',
    name: 'Cranmer Modified Perkins Brailler (CMPB)',
    brand: 'Triformation / Cranmer',
    maxCells: 42,
    maxLines: 25,
    speedCps: 12,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Classic computer-driven Perkins Brailler capable of tactile graphics and 6-dot Braille.'
  },
  {
    id: 'triformation-ted-600',
    name: 'Triformation TED-600 High-Speed Press',
    brand: 'Triformation / Cranmer',
    maxCells: 42,
    maxLines: 28,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Legacy high-speed double-sided institutional Braille production embosser (600 CPS).'
  },
  {
    id: 'triformation-led-120',
    name: 'Triformation LED-120 Production Embosser',
    brand: 'Triformation / Cranmer',
    maxCells: 40,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: '120 CPS continuous-form single-sided institutional Braille embosser.'
  },
  {
    id: 'triformation-led-15',
    name: 'Triformation LED-15 Desktop',
    brand: 'Triformation / Cranmer',
    maxCells: 40,
    maxLines: 25,
    speedCps: 15,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Compact 15 CPS serial desktop Braille embosser for schools and offices.'
  },
  {
    id: 'triformation-bd-3',
    name: 'Triformation BD-3 Heavy Duty',
    brand: 'Triformation / Cranmer',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Heavy-duty continuous tractor-fed Braille embosser (60 CPS).'
  },
  {
    id: 'triformation-mb-2400',
    name: 'Triformation Micro-Brailler 2400',
    brand: 'Triformation / Cranmer',
    maxCells: 40,
    maxLines: 25,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Compact tabletop single-sided Braille embosser for educational agencies (30 CPS).'
  },

  // Ohtsuki / Japanese Ink+Braille (5 models)
  {
    id: 'ohtsuki-bt-5000',
    name: 'Ohtsuki BT-5000 (Simultaneous Ink + Braille)',
    brand: 'Ohtsuki / Japanese Ink+Braille',
    maxCells: 40,
    maxLines: 25,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Renowned Japanese parallel ink-print and tactile Braille simultaneous printer (50 CPS).'
  },
  {
    id: 'ohtsuki-bt-3000',
    name: 'Ohtsuki BT-3000 Desktop Ink+Braille',
    brand: 'Ohtsuki / Japanese Ink+Braille',
    maxCells: 40,
    maxLines: 25,
    speedCps: 35,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Simultaneous print and Braille classroom embosser for blind students and sighted teachers.'
  },
  {
    id: 'ohtsuki-bt-2000',
    name: 'Ohtsuki BT-2000 Personal',
    brand: 'Ohtsuki / Japanese Ink+Braille',
    maxCells: 32,
    maxLines: 24,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'Compact single-sided ink-and-Braille desktop embosser (25 CPS).'
  },
  {
    id: 'ohtsuki-super-interpoint',
    name: 'Ohtsuki Super Interpoint Pro',
    brand: 'Ohtsuki / Japanese Ink+Braille',
    maxCells: 42,
    maxLines: 28,
    speedCps: 90,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Modern USB/LAN double-sided Braille and ink-overlay production embosser (90 CPS).'
  },
  {
    id: 'ohtsuki-tactile-80',
    name: 'Ohtsuki Tactile Graphics 80',
    brand: 'Ohtsuki / Japanese Ink+Braille',
    maxCells: 42,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'High-precision tactile chart and double-sided Braille embosser (80 CPS).'
  },

  // Sagem / French Institutional (5 models)
  {
    id: 'sagem-brailprint-80',
    name: 'Sagem BrailPrint 80',
    brand: 'Sagem / French Institutional',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'none',
    description: 'French institutional 80 CPS tractor-fed single-sided Braille embosser.'
  },
  {
    id: 'sagem-brailprint-120-interpoint',
    name: 'Sagem BrailPrint 120 Interpoint',
    brand: 'Sagem / French Institutional',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Double-sided French library and school Braille production embosser (120 CPS).'
  },
  {
    id: 'sagem-elekul-press',
    name: 'Sagem / Elekul High-Speed Press 200',
    brand: 'Sagem / French Institutional',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-volume French interpoint textbook and magazine Braille press (200 CPS).'
  },
  {
    id: 'sagem-avh-desktop-40',
    name: 'AVH / Sagem Desktop 40',
    brand: 'Sagem / French Institutional',
    maxCells: 40,
    maxLines: 28,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'French Association Valentin Haüy compatible 40-cell desktop embosser (45 CPS).'
  },
  {
    id: 'sagem-cutsheet-pro',
    name: 'Sagem Cut-Sheet Interpoint Pro',
    brand: 'Sagem / French Institutional',
    maxCells: 40,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'A4 cut-sheet double-sided Braille embosser for European universities and agencies (100 CPS).'
  },

  // Nattiq / Middle East & Asia (7 models)
  {
    id: 'nattiq-albayan-120',
    name: 'Nattiq Al-Bayan Interpoint 120',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Middle East & Arabic/Urdu institutional double-sided fanfold Braille embosser (120 CPS).'
  },
  {
    id: 'nattiq-braillemaster-300',
    name: 'Nattiq BrailleMaster 300 Production Press',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'High-speed Arabic, Quranic, and Urdu textbook interpoint production press (300 CPS).'
  },
  {
    id: 'alnoor-braille-press-150',
    name: 'Al-Noor Institutional Braille Press 150',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 40,
    maxLines: 28,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: '150 CPS interpoint press configured for 11.5×12 & 11×11.5 Urdu/Arabic Braille books.'
  },
  {
    id: 'pakistan-ncrd-braille-press',
    name: 'Pakistan NCRD / Special Education Press Profile',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Standard Pakistan Special Education 28×34 (11.5×12, left margin 7) interpoint embosser profile.'
  },
  {
    id: 'almaktabah-quran-press-400',
    name: 'Al-Maktabah Quranic & Literature Press 400',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 42,
    maxLines: 29,
    speedCps: 400,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Ultra-high-volume interpoint book press engineered for multi-volume Braille Quran & textbook printing.'
  },
  {
    id: 'gulf-accessible-cutsheet-100',
    name: 'Gulf Accessible A4 Cut-Sheet Embosser 100',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 40,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Cut-sheet interpoint office & bank statement Braille embosser for Arabic/English documents (100 CPS).'
  },
  {
    id: 'south-asia-campus-60',
    name: 'South Asia Campus Desktop 60 (Urdu / Bharati)',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Affordable 60 CPS single-sided tractor-fed embosser for schools, madrasas, and resource rooms.'
  },

  // Additional Flagship & Classic Models Across Existing Major Brands (15 models)
  {
    id: 'index-basic-d-v3',
    name: 'Index Basic-D V3 (Classic Tractor-Fed)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Widely deployed classic Index Basic-D V3 tractor-fed interpoint embosser (100 CPS).'
  },
  {
    id: 'index-everest-d-v3',
    name: 'Index Everest-D V3 (Classic Cut-Sheet)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Classic Index Everest-D V3 cut-sheet interpoint desktop embosser (100 CPS).'
  },
  {
    id: 'index-basic-v5-acoustic',
    name: 'Index Basic-D V5 + Acoustic Hood',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Acoustic-enclosed Index Basic-D V5 tractor-fed interpoint embosser for offices & classrooms (140 CPS).'
  },
  {
    id: 'braillo-270-classic',
    name: 'Braillo 270 High-Speed Tractor Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 270,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Durable Norwegian 270 CPS tractor-fed interpoint production embosser.'
  },
  {
    id: 'braillo-650-sw2',
    name: 'Braillo 650 SW2 Roll-to-Booklet Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 650,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '650 CPS Series-2 roll-fed Braille press with automatic saddle-stitch booklet folding.'
  },
  {
    id: 'braillo-300-s2-roll',
    name: 'Braillo 300 S2 Roll-Feed Edition',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '300 CPS Norwegian interpoint production embosser with continuous roll unwinder.'
  },
  {
    id: 'viewplus-cub-jr-plus',
    name: 'ViewPlus Cub Jr. Plus (Tactile Desktop)',
    brand: 'ViewPlus',
    maxCells: 34,
    maxLines: 26,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact personal Tiger tactile graphics and Braille desktop embosser (30 CPS).'
  },
  {
    id: 'viewplus-columbia-2',
    name: 'ViewPlus Columbia 2 (2nd Gen Interpoint)',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Next-generation 120 CPS tractor-fed interpoint Braille & high-resolution Tiger graphics embosser.'
  },
  {
    id: 'viewplus-delta-2',
    name: 'ViewPlus Delta 2 Cut-Sheet Interpoint',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Next-generation 120 CPS cut-sheet interpoint Braille & tactile graphics embosser.'
  },
  {
    id: 'enabling-trident-pro',
    name: 'Enabling Technologies Trident',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Compact quiet desktop double-sided interpoint tractor-fed Braille embosser (60 CPS).'
  },
  {
    id: 'enabling-cyclone-plus',
    name: 'Enabling Technologies Cyclone Plus',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'High-durability single-sided classroom and university tractor-fed Braille embosser (60 CPS).'
  },
  {
    id: 'enabling-phoenix-gold',
    name: 'Enabling Technologies Phoenix Gold',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'High-resolution 25 DPI tactile graphics and 60 CPS Braille embosser.'
  },
  {
    id: 'perkins-smart-brailler-usb',
    name: 'Perkins SMART Brailler (USB Direct)',
    brand: 'Perkins',
    maxCells: 42,
    maxLines: 25,
    speedCps: 15,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Digital/mechanical Perkins SMART Brailler with visual screen, audio feedback, and USB file output.'
  },
  {
    id: 'once-portathiel-blue',
    name: 'ONCE / CIDAT Portathiel Blue (Bluetooth/USB)',
    brand: 'ONCE / CIDAT',
    maxCells: 42,
    maxLines: 29,
    speedCps: 60,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Portable Spanish ONCE interpoint Braille embosser with USB & Bluetooth support (60 CPS).'
  },
  {
    id: 'kgs-tp-200-press',
    name: 'KGS Corporation TP-200 Interpoint Press',
    brand: 'KGS Corporation',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-speed Japanese institutional double-sided Braille book press (200 CPS).'
  },

  // Expanded Global & Regional Embosser Series (+47 models -> 220 total)
  {
    id: 'index-basic-s-v2',
    name: 'Index Basic-S V2 (Single-Sided Tractor)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Classic single-sided continuous tractor-fed Index Basic-S V2 desktop embosser (50 CPS).'
  },
  {
    id: 'index-basic-d-v2',
    name: 'Index Basic-D V2 (Double-Sided Tractor)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Classic double-sided continuous fanfold Index Basic-D V2 embosser (80 CPS).'
  },
  {
    id: 'index-everest-d-v2',
    name: 'Index Everest-D V2 (Cut-Sheet Interpoint)',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'index-v5',
    description: 'Classic cut-sheet double-sided Index Everest-D V2 embosser (80 CPS).'
  },
  {
    id: 'index-4x4-pro-v3',
    name: 'Index 4X4 PRO V3 Booklet Maker',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Saddle-stitch newspaper and booklet interpoint A3/11×17 Braille embosser (100 CPS).'
  },
  {
    id: 'index-braille-box-v4',
    name: 'Index Braille Box V4 Cut-Sheet Press',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: '400-sheet tray cut-sheet interpoint production press (Index V4 generation, 300 CPS).'
  },
  {
    id: 'index-fanfold-d-v4',
    name: 'Index FanFold-D V4 High-Speed Tractor Press',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Enclosed continuous fanfold production press based on Index V4 architecture (300 CPS).'
  },
  {
    id: 'braillo-200-s2',
    name: 'Braillo 200 S2 Tractor-Fed Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Series-2 Norwegian 200 CPS continuous fanfold interpoint production embosser.'
  },
  {
    id: 'braillo-400-sr',
    name: 'Braillo 400 SR Roll-Fed Production Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 400,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '400 CPS paper-roll interpoint Braille press with automated sheet cutter and stacker.'
  },
  {
    id: 'braillo-440-sw',
    name: 'Braillo 440 SW Magazine & Textbook Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 440,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '440 CPS 4-page signature interpoint roll-fed textbook & magazine press.'
  },
  {
    id: 'braillo-600-s2',
    name: 'Braillo 600 S2 Continuous Fanfold Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 29,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '600 CPS ultra-high-volume continuous fanfold national printing house press.'
  },
  {
    id: 'viewplus-premier-80',
    name: 'ViewPlus Premier 80 Interpoint & Tactile',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '80 CPS tractor-fed interpoint Braille and 100 DPI Tiger tactile graphics embosser.'
  },
  {
    id: 'viewplus-elite-150',
    name: 'ViewPlus Elite 150 Production Tactile Press',
    brand: 'ViewPlus',
    maxCells: 44,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: '150 CPS double-sided interpoint Braille & high-resolution STEM tactile graphics press.'
  },
  {
    id: 'viewplus-emprint-spotdot-2',
    name: 'ViewPlus Emprint SpotDot II Color Ink + Braille',
    brand: 'ViewPlus',
    maxCells: 40,
    maxLines: 28,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Full-color HP inkjet overlay combined with raised 8-grade tactile graphics and Braille.'
  },
  {
    id: 'viewplus-max-tractor',
    name: 'ViewPlus Max Tractor-Fed Graphics Embosser',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '60 CPS wide-carriage tractor-fed Braille and variable-height Tiger tactile graphics embosser.'
  },
  {
    id: 'enabling-romeo-attache-pro',
    name: 'Enabling Technologies Romeo Attaché Pro',
    brand: 'Enabling Technologies',
    maxCells: 34,
    maxLines: 26,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Briefcase-portable 34-cell personal single-sided Braille embosser (30 CPS).'
  },
  {
    id: 'enabling-thomas-classic',
    name: 'Enabling Technologies Thomas Classic 40',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 40,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Workhorse 40 CPS single-sided school and rehabilitation center tractor-fed embosser.'
  },
  {
    id: 'enabling-thomas-pro',
    name: 'Enabling Technologies Thomas Pro USB/Network',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: '60 CPS single-sided wide-format tractor-fed Braille embosser with USB & Ethernet.'
  },
  {
    id: 'enabling-et-interpoint-55',
    name: 'Enabling Technologies ET Interpoint 55',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 55,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'enabling',
    description: 'Classic 55 CPS double-sided tractor-fed interpoint Braille embosser.'
  },
  {
    id: 'enabling-marathon-300',
    name: 'Enabling Technologies Marathon 300 Heavy Duty',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: '300 CPS commercial continuous-duty interpoint Braille publishing press.'
  },
  {
    id: 'enabling-bookmaker-pro',
    name: 'Enabling Technologies BookMaker Pro 150',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: '150 CPS high-duty library and textbook double-sided tractor-fed embosser.'
  },
  {
    id: 'enabling-braille-place-kiosk',
    name: 'Enabling Technologies BraillePlace Kiosk Embosser',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: 'Self-service public kiosk and banking statement on-demand interpoint Braille embosser.'
  },
  {
    id: 'humanware-romeo-60-ed',
    name: 'HumanWare Romeo 60 Classroom Edition',
    brand: 'HumanWare',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'HumanWare classroom single-sided 60 CPS tractor-fed embosser with Wi-Fi & USB.'
  },
  {
    id: 'humanware-juliet-120-ed',
    name: 'HumanWare Juliet 120 Interpoint Edition',
    brand: 'HumanWare',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'HumanWare 120 CPS double-sided interpoint tractor-fed embosser with Firebird tactile graphics.'
  },
  {
    id: 'humanware-brailliant-spool',
    name: 'HumanWare Brailliant Direct BRF Spooler',
    brand: 'HumanWare',
    maxCells: 40,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Direct BRF USB/Network print profile for HumanWare note-taker and embosser fleets.'
  },
  {
    id: 'perkins-brailler-nextgen-bridge',
    name: 'Perkins Next Generation Computer-Assisted Profile',
    brand: 'Perkins',
    maxCells: 42,
    maxLines: 25,
    speedCps: 15,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: '42-cell wide-margin page geometry matching Perkins Next Generation Brailler sheets.'
  },
  {
    id: 'perkins-classic-34cell',
    name: 'Perkins Standard 11.5×11 Sheet Profile (34 Cells)',
    brand: 'Perkins',
    maxCells: 34,
    maxLines: 28,
    speedCps: 15,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Classic 34-cell × 28-line Pakistani & Commonwealth Perkins paper sheet profile.'
  },
  {
    id: 'mountbatten-whisperer-plus',
    name: 'Harpo Mountbatten Whisperer Plus',
    brand: 'Harpo',
    maxCells: 34,
    maxLines: 27,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Quiet Bluetooth & USB classroom Braille writer and single-sheet embosser.'
  },
  {
    id: 'mountbatten-pro-exec',
    name: 'Harpo Mountbatten Pro Executive',
    brand: 'Harpo',
    maxCells: 36,
    maxLines: 27,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Professional 36-cell portable Braille writer and computer-driven embosser.'
  },
  {
    id: 'nippon-bes-400-press',
    name: 'Nippon Telesoft BES-400 High-Speed Press',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 29,
    speedCps: 400,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: '400 CPS Japanese heavy-duty interpoint fanfold production press.'
  },
  {
    id: 'nippon-dog-pro-100',
    name: 'Nippon Telesoft DOG-Pro 100 Interpoint',
    brand: 'Nippon Telesoft',
    maxCells: 42,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '100 CPS Japanese desktop interpoint tractor-fed Braille embosser.'
  },
  {
    id: 'irie-tractordot-120',
    name: 'IRIE TractorDot 120 Interpoint',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '120 CPS continuous tractor-fed interpoint Braille and Tiger tactile graphics embosser.'
  },
  {
    id: 'irie-sheetdot-100',
    name: 'IRIE SheetDot 100 Cut-Sheet Interpoint',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '100 CPS cut-sheet double-sided Braille and tactile graphics office embosser.'
  },
  {
    id: 'once-impacto-600',
    name: 'ONCE / CIDAT Impacto 600 High-Speed Press',
    brand: 'ONCE / CIDAT',
    maxCells: 42,
    maxLines: 29,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Spanish ONCE 600 CPS national production interpoint Braille press.'
  },
  {
    id: 'once-braillino-personal',
    name: 'ONCE / CIDAT Braillino Personal 40',
    brand: 'ONCE / CIDAT',
    maxCells: 40,
    maxLines: 28,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact Spanish personal single-sided desktop Braille embosser (45 CPS).'
  },
  {
    id: 'nattiq-pakistan-hec-press-250',
    name: 'Pakistan HEC University Resource Center Press 250',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 250,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Configured for Pakistani university disability centers (28×34 cells, Left Margin 7, Urdu G2 + UEB G2).'
  },
  {
    id: 'nattiq-punjab-special-ed-140',
    name: 'Punjab Special Education Textbook Press 140',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Standard Punjab & Federal Directorate of Special Education 11.5×12 Urdu/English textbook profile.'
  },
  {
    id: 'nattiq-sindh-balochistan-press-140',
    name: 'Sindh & Balochistan Regional Braille Press 140',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Regional interpoint press profile for Urdu, Sindhi, and Balochi curriculum textbooks.'
  },
  {
    id: 'nattiq-kp-gilgit-press-140',
    name: 'KP & Gilgit-Baltistan Braille Resource Press 140',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Regional interpoint press profile for Urdu, Pashto, Hindko, Khowar, and Shina Braille books.'
  },
  {
    id: 'nattiq-madrasa-quran-120',
    name: 'Wifaq-ul-Madaris Quranic & Hadith Braille Embosser 120',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 34,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'Dedicated interpoint profile for Quranic Arabic with Harakaat and bilingual Urdu Tafseer.'
  },
  {
    id: 'karishma-niepvd-dehradun-300',
    name: 'NIEPVD National Braille Press 300 (Bharati & Urdu)',
    brand: 'Karishma / National',
    maxCells: 40,
    maxLines: 28,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: '300 CPS high-volume South Asian interpoint textbook and literature production press.'
  },
  {
    id: 'karishma-worth-trust-100',
    name: 'Worth Trust Institutional Interpoint 100',
    brand: 'Karishma / National',
    maxCells: 40,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: '100 CPS institutional tractor-fed interpoint embosser for schools for the blind.'
  },
  {
    id: 'sinobraille-sb-200-pro',
    name: 'SinoBraille SB-200 Pro Interpoint',
    brand: 'SinoBraille / Reizen',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: '200 CPS enclosed interpoint fanfold production embosser for libraries and schools.'
  },
  {
    id: 'sinobraille-cutsheet-80',
    name: 'SinoBraille Cut-Sheet 80 Desktop',
    brand: 'SinoBraille / Reizen',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '80 CPS cut-sheet A4/Letter double-sided office Braille embosser.'
  },
  {
    id: 'aph-brailleblaster-pro-140',
    name: 'APH Textbook Production Interpoint 140',
    brand: 'APH / Educational',
    maxCells: 42,
    maxLines: 29,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: '140 CPS tractor-fed interpoint classroom and state resource center textbook embosser.'
  },
  {
    id: 'aph-tactile-math-80',
    name: 'APH Tactile Math & Nemeth Diagram Embosser 80',
    brand: 'APH / Educational',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: '80 CPS STEM geometry, Nemeth math, and tactile graph classroom embosser.'
  },
  {
    id: 'kgs-bm-smart-emboss-60',
    name: 'KGS BM-Smart Emboss 60 USB',
    brand: 'KGS Corporation',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: '60 CPS Japanese single-sided desktop tractor-fed Braille embosser.'
  },
  {
    id: 'generic-raw-tcp-9100-press',
    name: 'Universal Raw TCP/IP Port 9100 Network Press',
    brand: 'Generic',
    maxCells: 42,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Zero-driver universal raw ASCII BRF stream over TCP/IP port 9100 to any LAN print server.'
  },
  // Additional Global & Institutional Embosser Models (+40 -> 260 total)
  {
    id: 'index-everest-d-v5-compact',
    name: 'Index Everest-D V5 Acoustic Hood Edition',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Cut-sheet interpoint Everest-D V5 paired with low-noise acoustic cabinet for quiet libraries.'
  },
  {
    id: 'index-basic-d-v5-edu',
    name: 'Index Basic-D V5 Classroom Package',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'index-v5',
    description: 'School-ready Basic-D V5 tractor-fed interpoint embosser tuned for daily classroom worksheets.'
  },
  {
    id: 'index-fanfold-d-v5-dual',
    name: 'Index FanFold-D V5 Dual-Stacker Press',
    brand: 'Index Braille',
    maxCells: 44,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'High-volume FanFold-D V5 configuration with dual output trays for continuous book runs.'
  },
  {
    id: 'index-acoustic-cabinet-v5',
    name: 'Index V5 Office Acoustic Cabinet System',
    brand: 'Index Braille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 140,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Sound-dampened office Braille production station compatible with Everest-D and Basic-D V5.'
  },
  {
    id: 'braillo-300-s2-press',
    name: 'Braillo 300 S2 Production Interpoint',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 300,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Industrial 300 CPS tractor-fed interpoint press with precision Norwegian solenoid hammers.'
  },
  {
    id: 'braillo-450-s2-press',
    name: 'Braillo 450 S2 High-Speed Continuous',
    brand: 'Braillo',
    maxCells: 42,
    maxLines: 29,
    speedCps: 450,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'High-output 450 CPS production embosser built for national textbook and magazine printing.'
  },
  {
    id: 'braillo-600-sr2-roll',
    name: 'Braillo 600 SR2 Continuous Roll Feed',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 30,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Roll-fed 600 CPS Braille press capable of uninterrupted long-run book production.'
  },
  {
    id: 'braillo-650-sf2-stack',
    name: 'Braillo 650 SF2 Automated Folder Press',
    brand: 'Braillo',
    maxCells: 44,
    maxLines: 30,
    speedCps: 650,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'braillo',
    description: 'Automated 650 CPS interpoint press with inline folding and stacking for publishing houses.'
  },
  {
    id: 'braillo-200-classic-edu',
    name: 'Braillo 200 Classic Institutional',
    brand: 'Braillo',
    maxCells: 40,
    maxLines: 28,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'serial',
    initType: 'braillo',
    description: 'Workhorse 200 CPS legacy Braillo press still deployed in major regional printing centers.'
  },
  {
    id: 'viewplus-rogue-sheet-v2',
    name: 'ViewPlus Rogue Sheet Tactile + Braille',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Cut-sheet Tiger-dot tactile graphics and crisp Grade 1/2 Braille embosser.'
  },
  {
    id: 'viewplus-rogue-track-v2',
    name: 'ViewPlus Rogue Track Tractor-Fed',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Tractor-fed Tiger-engine embosser for continuous math diagrams and textbooks.'
  },
  {
    id: 'viewplus-embraille-desktop',
    name: 'ViewPlus EmBraille Desktop Personal',
    brand: 'ViewPlus',
    maxCells: 32,
    maxLines: 25,
    speedCps: 25,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Compact, affordable personal desktop Braille embosser for home offices and students.'
  },
  {
    id: 'viewplus-spotdot-ii',
    name: 'ViewPlus SpotDot II Color Ink + Braille',
    brand: 'ViewPlus',
    maxCells: 36,
    maxLines: 27,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Simultaneous color ink print and raised Braille embosser for sighted+blind materials.'
  },
  {
    id: 'viewplus-premier-100-v2',
    name: 'ViewPlus Premier 100 Interpoint II',
    brand: 'ViewPlus',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Dual-sided 100 CPS interpoint Tiger embosser for accessible university labs.'
  },
  {
    id: 'viewplus-max-2-wide',
    name: 'ViewPlus Max 2 Wide-Format Tactile',
    brand: 'ViewPlus',
    maxCells: 48,
    maxLines: 32,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Extra-wide format embosser engineered for large maps, architectural plans, and music scores.'
  },
  {
    id: 'enabling-romeo-60-g2',
    name: 'Enabling Romeo 60 Gen2 Wi-Fi',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 60,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: 'Updated single-sided 60 CPS Romeo embosser with built-in wireless networking and USB.'
  },
  {
    id: 'enabling-juliet-120-g2',
    name: 'Enabling Juliet 120 Gen2 Interpoint',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: 'Next-generation 120 CPS double-sided tractor-fed embosser with fast Ethernet spooling.'
  },
  {
    id: 'enabling-bookmaker-exp',
    name: 'Enabling BookMaker Express 120',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: 'Compact interpoint book-making press built for mid-size transcription offices.'
  },
  {
    id: 'enabling-braille-express-150-v2',
    name: 'Enabling Braille Express 150 Pro',
    brand: 'Enabling Technologies',
    maxCells: 42,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'enabling',
    description: '150 CPS high-speed double-sided continuous paper embosser for heavy book runs.'
  },
  {
    id: 'enabling-et-interpoint-pro',
    name: 'Enabling ET Interpoint Pro',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'Reliable Enabling Technologies double-sided desktop embosser with sharp dot definition.'
  },
  {
    id: 'enabling-phoenix-gold-ii',
    name: 'Enabling Phoenix Gold II Tactile',
    brand: 'Enabling Technologies',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'enabling',
    description: 'High-resolution tactile graphics and Braille embosser for science and geometry educators.'
  },
  {
    id: 'irie-braillesheet-120-v2',
    name: 'IRIE BrailleSheet 120 Cut-Sheet',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Cut-sheet interpoint 120 CPS embosser designed for fast office and campus printing.'
  },
  {
    id: 'irie-brailletrac-120-v2',
    name: 'IRIE BrailleTrac 120 Tractor-Fed',
    brand: 'IRIE',
    maxCells: 42,
    maxLines: 29,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Tractor-fed IRIE 120 CPS double-sided embosser supporting heavy card stock.'
  },
  {
    id: 'irie-braillebook-600-v2',
    name: 'IRIE BrailleBook 600 Production',
    brand: 'IRIE',
    maxCells: 44,
    maxLines: 30,
    speedCps: 600,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-speed 600 CPS institutional BrailleBook production press.'
  },
  {
    id: 'harpo-mountbatten-tutor-v2',
    name: 'Harpo Mountbatten Brailler Tutor',
    brand: 'Harpo',
    maxCells: 32,
    maxLines: 24,
    speedCps: 20,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Modern wireless Mountbatten learning Brailler with audio prompts and embossed sheet output.'
  },
  {
    id: 'harpo-mountbatten-whisperer-v2',
    name: 'Harpo Mountbatten Whisperer Quiet',
    brand: 'Harpo',
    maxCells: 32,
    maxLines: 24,
    speedCps: 22,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Quieter classroom Mountbatten embosser designed for inclusive mainstream schools.'
  },
  {
    id: 'blista-brailletec-180',
    name: 'Blista Brailletec Production 180',
    brand: 'Blista',
    maxCells: 42,
    maxLines: 29,
    speedCps: 180,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'German high-endurance 180 CPS double-sided Braille press from Marburg.'
  },
  {
    id: 'nippon-gemini-super-200',
    name: 'Nippon Telesoft Gemini Super 200',
    brand: 'Nippon Telesoft',
    maxCells: 40,
    maxLines: 28,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'High-speed Japanese interpoint ink+Braille simultaneous production embosser.'
  },
  {
    id: 'nippon-bpw-32-pro',
    name: 'Nippon Telesoft BPW-32 Wide Desktop',
    brand: 'Nippon Telesoft',
    maxCells: 36,
    maxLines: 26,
    speedCps: 45,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Precision Japanese desktop Braille printer ideal for certificates, notes, and Tenji.'
  },
  {
    id: 'nattiq-arabic-press-150',
    name: 'Nattiq Arabic Press 150 Interpoint',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 42,
    maxLines: 29,
    speedCps: 150,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: '150 CPS regional interpoint press tuned for Arabic and bilingual textbooks.'
  },
  {
    id: 'nattiq-urdu-textbook-120',
    name: 'Nattiq Urdu & Curriculum Press 120',
    brand: 'Nattiq / Middle East & Asia',
    maxCells: 40,
    maxLines: 28,
    speedCps: 120,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Double-sided 120 CPS textbook embosser tuned for Urdu Pakistan Grade 1 & 2 volumes.'
  },
  {
    id: 'once-impacto-600-v2',
    name: 'ONCE / CIDAT Impacto 600 II',
    brand: 'ONCE / CIDAT',
    maxCells: 42,
    maxLines: 29,
    speedCps: 200,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'Updated Spanish institutional high-volume interpoint Braille press.'
  },
  {
    id: 'kgs-dog-multi-ii',
    name: 'KGS DOG-Multi II Graphics + Braille',
    brand: 'KGS Corporation',
    maxCells: 40,
    maxLines: 28,
    speedCps: 50,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: false,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'Japanese tactile map and Braille combination printer for libraries and stations.'
  },
  {
    id: 'eurobraille-prod-press-180',
    name: 'Eurobraille Production Press 180',
    brand: 'Eurobraille',
    maxCells: 42,
    maxLines: 29,
    speedCps: 180,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'French 180 CPS interpoint press supporting European and multilingual BRF queues.'
  },
  // 5 New Brands
  {
    id: 'zychem-zyfuse-heater-pro',
    name: 'Zychem Zyfuse Tactile Swell Heater Pro',
    brand: 'Zychem / Swell Graphics',
    maxCells: 40,
    maxLines: 28,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Microcapsule swell-paper tactile diagram workflow paired with standard Braille output.'
  },
  {
    id: 'zychem-tactile-enhancer-a3',
    name: 'Zychem A3 Tactile Image Enhancer',
    brand: 'Zychem / Swell Graphics',
    maxCells: 46,
    maxLines: 32,
    speedCps: 30,
    supportsInterpoint: false,
    supports8Dot: false,
    supportsNetwork9100: false,
    defaultConnection: 'system-print',
    initType: 'none',
    description: 'Wide A3 swell-paper tactile graphic maker for campus science maps and charts.'
  },
  {
    id: 'resus-braille-press-180',
    name: 'Resus Institutional Braille Press 180',
    brand: 'Resus / Eastern Europe Press',
    maxCells: 42,
    maxLines: 29,
    speedCps: 180,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Eastern European 180 CPS continuous-feed interpoint press for Cyrillic and Latin books.'
  },
  {
    id: 'elotype-swiss-interpoint-160',
    name: 'Elotype Swiss Interpoint 160',
    brand: 'Elotype / Swiss Institutional',
    maxCells: 42,
    maxLines: 29,
    speedCps: 160,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'none',
    description: 'Swiss-engineered precision interpoint embosser built for German, French, and Italian press.'
  },
  {
    id: 'tactileview-diagram-embosser',
    name: 'TactileView Direct Diagram Profile',
    brand: 'TactileView / Thinkable',
    maxCells: 40,
    maxLines: 28,
    speedCps: 80,
    supportsInterpoint: false,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'usb',
    initType: 'none',
    description: 'TactileView-compatible embosser workflow for labeled diagrams, geometry, and school maps.'
  },
  {
    id: 'helptech-actiembo-100',
    name: 'Help Tech / Handy Tech Tactile Embosser 100',
    brand: 'Help Tech / Handy Tech',
    maxCells: 42,
    maxLines: 29,
    speedCps: 100,
    supportsInterpoint: true,
    supports8Dot: true,
    supportsNetwork9100: true,
    defaultConnection: 'network',
    initType: 'index-v5',
    description: 'German institutional 100 CPS interpoint embosser compatible with Help Tech software suites.'
  }
];

export const DEFAULT_EMBOSSER_CONFIG: EmbosserConfig = {
  modelId: 'index-fanfold-v5',
  connectionMode: 'usb',
  interpoint: false,
  mirrorMargins: true,
  copies: 1,
  lineEnding: 'crlf',
  formFeedBetweenPages: true,
  trailingFormFeed: true,
  sendEofCtrlZ: false,
  sendHardwareInit: false,
  eightDot: false,
  baudRate: 9600,
  flowControl: 'none',
  networkHost: '192.168.1.50',
  networkPort: 9100
};

export function getEmbosserModel(modelId?: string): EmbosserDeviceModel {
  return EMBOSSER_CATALOG.find(m => m.id === modelId) || EMBOSSER_CATALOG[0];
}

export interface EmbossCapabilities {
  webUsb: boolean;
  webSerial: boolean;
  secureContext: boolean;
}

export function getEmbossCapabilities(): EmbossCapabilities {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { usb?: unknown; serial?: unknown }) : undefined;
  return {
    webUsb: Boolean(nav && 'usb' in nav && nav.usb),
    webSerial: Boolean(nav && 'serial' in nav && nav.serial),
    secureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true
  };
}

export interface EmbossPayloadOptions {
  pageRange: 'all' | 'current' | 'custom';
  currentPage: number;
  fromPage: number;
  toPage: number;
  copies: number;
  personalUseFirstPageOnly?: boolean;
  maxLinesPerPage?: number;
  maxCharsPerLine?: number;
  mandatoryLastLineAscii?: string;
}

export interface TactileBookFigure {
  index: number;
  figureNumber: number;
  caption: string;
  pageNumber: number;
  lineIndex: number;
  lineCount: number;
}

export interface BuiltEmbossPayload {
  bytes: Uint8Array;
  rawText: string;
  selectedPageNumbers: number[];
  previewPages: { pageNumber: number; side: 'Front' | 'Back'; lines: string[] }[];
  totalPagesPerCopy: number;
  totalPagesAllCopies: number;
  totalSheets: number;
  estimatedSeconds: number;
  byteLength: number;
  tactilePageCount: number;
  tactileFigureCount: number;
}

const TACTILE_MARKER_RE = /\[(Figure\s+(\d+)|Tactile Image)(?:\s*:\s*([^\]]*))?\]/i;

function isHighDensityTactileLine(line: string): boolean {
  if (!line || line.length < 6) return false;
  const unicodeBraille = (line.match(/[\u2801-\u28ff]/g) || []).length;
  if (unicodeBraille >= 6) return true;
  const trimmed = line.replace(/\s+/g, '');
  if (trimmed.length < 8) return false;
  const graphicAscii = (trimmed.match(/[=#\-_:|/\\+*.,'`^~()[\]{}]/g) || []).length;
  return graphicAscii / trimmed.length >= 0.72 && trimmed.length >= 10;
}

/**
 * Scans formatted Braille book pages for inline or full-page tactile figures
 * so embossers (Index V5, Braillo, ViewPlus Tiger) and refreshable Braille displays
 * can protect graphic sheets from bleed-through and jump directly between figures.
 */
export function detectTactileFiguresInPages(pages: FormattedBook['pages']): TactileBookFigure[] {
  const figures: TactileBookFigure[] = [];
  let seq = 0;

  for (const page of pages || []) {
    const lines = page.unicodeLines?.length ? page.unicodeLines : page.lines || [];
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i] || '';
      const markerMatch = TACTILE_MARKER_RE.exec(rawLine);
      if (markerMatch) {
        seq += 1;
        const explicitNum = markerMatch[2] ? parseInt(markerMatch[2], 10) : seq;
        const caption = (markerMatch[3] || '').trim() || `Tactile Figure ${explicitNum}`;
        let span = 1;
        while (i + span < lines.length && (lines[i + span] || '').trim().length > 0 && span < 42) {
          span += 1;
        }
        figures.push({
          index: seq - 1,
          figureNumber: explicitNum,
          caption,
          pageNumber: page.pageNumber,
          lineIndex: i,
          lineCount: span,
        });
        i += Math.max(0, span - 1);
        continue;
      }
      // Also detect untagged multi-line tactile dot art blocks
      if (isHighDensityTactileLine(rawLine)) {
        let span = 1;
        while (i + span < lines.length && isHighDensityTactileLine(lines[i + span] || '') && span < 42) {
          span += 1;
        }
        if (span >= 3) {
          seq += 1;
          figures.push({
            index: seq - 1,
            figureNumber: seq,
            caption: `Tactile Graphic ${seq}`,
            pageNumber: page.pageNumber,
            lineIndex: i,
            lineCount: span,
          });
          i += span - 1;
        }
      }
    }
  }

  return figures;
}

/**
 * Resolves the hardware command protocol profile for every embosser brand/model in the 260-device catalog.
 */
export function getEmbosserProtocolProfile(model: EmbosserDeviceModel): EmbosserProtocolProfile {
  const brandLower = model.brand.toLowerCase();
  const nameLower = model.name.toLowerCase();

  if (
    brandLower.includes('piaf') ||
    brandLower.includes('zychem') ||
    brandLower.includes('tactileview') ||
    nameLower.includes('piaf') ||
    nameLower.includes('zyfuse') ||
    nameLower.includes('swell')
  ) {
    return {
      id: 'swell-graphics',
      label: 'Thermal Swell-Paper / Tactile Graphics',
      description: 'Heats raised black-ink swell paper instead of punching pins. Print high-contrast SVG or PNG from SBraille’s Tactile Image tool.',
      isSwellGraphics: true,
      supportsDirectBrf: false,
      recommendedBaud: 9600,
      recommendedLineEnding: 'crlf',
      recommendedInit: false
    };
  }

  if (model.initType === 'index-v5') {
    return {
      id: 'index-v5',
      label: 'Index Esc D Protocol (V4 / V5)',
      description: 'Sends dot mode, interpoint duplex, physical cells/line, lines/page, and copy count header.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 38400,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (model.initType === 'braillo') {
    return {
      id: 'braillo',
      label: 'Braillo Esc A/B/C Protocol',
      description: 'Configures line width, page length, and single/interpoint embossing before streaming Braille.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 19200,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (model.initType === 'enabling') {
    return {
      id: 'enabling',
      label: 'Enabling Technologies Esc Reset',
      description: 'Initializes Romeo, Juliet, Marathon, and BookMaker embossers cleanly before each job.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 9600,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (brandLower.includes('viewplus') || nameLower.includes('tiger')) {
    return {
      id: 'viewplus-tiger',
      label: 'ViewPlus Tiger ESC/P Braille',
      description: 'Supports high-resolution tactile graphics and 6/8-dot Braille output via ESC @ reset and Tiger driver queues.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 115200,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (brandLower.includes('mountbatten') || brandLower.includes('quantum') || nameLower.includes('mountbatten')) {
    return {
      id: 'mountbatten',
      label: 'Mountbatten MB Command Stream',
      description: 'Prepares Mountbatten Brailler / Whisperer / Tutor with clean reset and margins for serial or USB embossing.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 9600,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (brandLower.includes('thiel') || brandLower.includes('handy tech')) {
    return {
      id: 'thiel',
      label: 'Thiel / Handy Tech ESC Init',
      description: 'Configures page reset and cell pitch for Thiel, PortaThiel, and Handy Tech embossers.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 9600,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  if (
    brandLower.includes('nippon') ||
    brandLower.includes('ohtsuki') ||
    brandLower.includes('kgs') ||
    brandLower.includes('irie')
  ) {
    return {
      id: 'esc-p-braille',
      label: 'ESC/P Braille (Japanese / Asian)',
      description: 'Sends standard ESC/P reset and width header used by Nippon Telesoft, Ohtsuki, KGS, and IRIE embossers.',
      isSwellGraphics: false,
      supportsDirectBrf: true,
      recommendedBaud: 9600,
      recommendedLineEnding: 'crlf',
      recommendedInit: true
    };
  }

  return {
    id: 'generic-esc',
    label: 'Standard ESC @ Reset + BRF Stream',
    description: 'Universal plain-ASCII BRF stream with optional printer reset header compatible with all standard Braille embossers.',
    isSwellGraphics: false,
    supportsDirectBrf: true,
    recommendedBaud: 9600,
    recommendedLineEnding: 'crlf',
    recommendedInit: false
  };
}

/**
 * Checks whether the active Duxbury sheet dimensions (including outer left/top/bottom margins)
 * fit within the selected embosser's physical cell and line limits.
 */
export function checkSheetFitsEmbosser(
  model: EmbosserDeviceModel,
  settings: PageLayoutSettings
): {
  fits: boolean;
  physicalCols: number;
  physicalLines: number;
  warnings: string[];
} {
  const physicalCols = settings.charsPerLine + Math.max(0, settings.margins.left || 0);
  const physicalLines =
    settings.linesPerPage +
    Math.max(0, settings.margins.top || 0) +
    Math.max(0, settings.margins.bottom || 0);
  const warnings: string[] = [];
  if (physicalCols > model.maxCells) {
    warnings.push(
      `Line width (${physicalCols} cols incl. ${settings.margins.left} left binding) exceeds ${model.name} maximum of ${model.maxCells} cells.`
    );
  }
  if (physicalLines > model.maxLines) {
    warnings.push(
      `Page height (${physicalLines} lines incl. top/bottom margins) exceeds ${model.name} maximum of ${model.maxLines} lines.`
    );
  }
  return {
    fits: warnings.length === 0,
    physicalCols,
    physicalLines,
    warnings
  };
}

/**
 * Converts raw control characters into a readable string for previewing escape sequences.
 */
export function formatReadableInitSequence(rawHeader: string): string {
  if (!rawHeader) return '(None — raw BRF only)';
  return rawHeader
    .replace(/\x1b/g, '<ESC>')
    .replace(/\x0c/g, '<FF>')
    .replace(/\x1a/g, '<EOF>')
    .replace(/\r/g, '<CR>')
    .replace(/\n/g, '<LF>')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x09\x0b\x0e-\x19\x1c-\x1f\x7f]/g, (ch) => `<0x${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}>`);
}

/**
 * Builds a minimal printer reset + form-feed byte packet for quick paper eject / recovery.
 */
export function buildEmbosserResetBytes(ejectPage = true): Uint8Array {
  const seq = ejectPage ? '\x1b@\x0c' : '\x1b@';
  const out = new Uint8Array(seq.length);
  for (let i = 0; i < seq.length; i++) out[i] = seq.charCodeAt(i);
  return out;
}

/**
 * Generates hardware escape init sequence for all supported embosser families.
 */
export function buildHardwareInitHeader(
  model: EmbosserDeviceModel,
  settings: PageLayoutSettings,
  config: EmbosserConfig,
  hasTactileGraphics = false
): string {
  if (!config.sendHardwareInit) return '';
  const profile = getEmbosserProtocolProfile(model);
  if (profile.isSwellGraphics) return '';

  const leftMargin = Math.max(0, settings.margins.left);
  const vertMargins = Math.max(0, settings.margins.top) + Math.max(0, settings.margins.bottom);
  const chNum = Math.min(model.maxCells, Math.max(15, settings.charsPerLine + leftMargin));
  const lpNum = Math.min(model.maxLines, Math.max(10, settings.linesPerPage + vertMargins));

  if (profile.id === 'index-v5') {
    const bt = config.eightDot && model.supports8Dot ? 1 : 0;
    const dp = config.interpoint && model.supportsInterpoint ? 2 : 1;
    const mc = Math.min(99, Math.max(1, config.copies));
    // Standard Index V5 5.0mm line spacing (LS50) ensures raised tactile graphic dots align evenly without overlapping
    const lsClause = hasTactileGraphics ? ',LS50' : '';
    return `\x1bDBT${bt},DP${dp},CH${chNum},LP${lpNum},MC${mc}${lsClause};`;
  }
  if (profile.id === 'braillo') {
    const ch = String(chNum).padStart(2, '0');
    const lp = String(lpNum).padStart(2, '0');
    const dp = config.interpoint && model.supportsInterpoint ? '1' : '0';
    return `\x1bA${ch}\x1bB${lp}\x1bC${dp}`;
  }
  if (profile.id === 'thiel') {
    return `\x1b@\x1bC${String(lpNum).padStart(2, '0')}`;
  }
  if (profile.id === 'mountbatten') {
    return `\x1b@\x1blm0\r\n`;
  }
  if (profile.id === 'viewplus-tiger' || profile.id === 'esc-p-braille') {
    return `\x1b@\x1bC\x00${String.fromCharCode(Math.min(127, Math.max(10, Math.round(lpNum / 2.5))))}`;
  }
  // Enabling Technologies & generic ESC @ reset
  return `\x1b@`;
}

/**
 * Applies optional Interpoint mirror margin shifting for even (back-side) pages
 * so binding holes align cleanly on double-sided Braille sheets.
 */
function applyInterpointMirror(lines: string[], settings: PageLayoutSettings, isBackSide: boolean, mirrorMargins: boolean): string[] {
  if (!isBackSide || !mirrorMargins) return lines;
  const leftMargin = Math.max(0, settings.margins.left);
  const rightMargin = Math.max(0, settings.margins.right);
  if (leftMargin === rightMargin) return lines;

  // Duxbury DBT Standard: physical line width = left binding margin + charsPerLine.
  // On the front (odd) sheet, content starts at `leftMargin`.
  // On the back (even) sheet, shift binding margin from left to right by moving content to `rightMargin`.
  const totalWidth = Math.max(10, settings.charsPerLine + leftMargin);
  return lines.map(line => {
    const stripped = line.slice(Math.min(leftMargin, line.length)).replace(/\s+$/, '');
    const shifted = ' '.repeat(rightMargin) + stripped;
    return shifted.slice(0, totalWidth);
  });
}

/**
 * Builds the exact raw ASCII byte stream ready for direct USB, Serial, Network, or OS Embosser spooling.
 */
export function buildEmbossPayload(
  book: FormattedBook,
  settings: PageLayoutSettings,
  config: EmbosserConfig,
  options: EmbossPayloadOptions
): BuiltEmbossPayload {
  const model = getEmbosserModel(config.modelId);
  const totalBookPages = Math.max(1, book.pages.length);

  let startIdx = 0;
  let endIdx = totalBookPages - 1;
  if (options.personalUseFirstPageOnly) {
    const chosenSinglePage = Math.max(
      1,
      Math.min(totalBookPages, Number(options.currentPage || options.fromPage) || 1)
    );
    startIdx = chosenSinglePage - 1;
    endIdx = chosenSinglePage - 1;
  } else if (options.pageRange === 'current') {
    const clamped = Math.max(1, Math.min(totalBookPages, options.currentPage));
    startIdx = clamped - 1;
    endIdx = clamped - 1;
  } else if (options.pageRange === 'custom') {
    const lo = Math.max(1, Math.min(totalBookPages, Math.min(options.fromPage, options.toPage)));
    const hi = Math.max(1, Math.min(totalBookPages, Math.max(options.fromPage, options.toPage)));
    startIdx = lo - 1;
    endIdx = hi - 1;
  }

  let selectedPages = book.pages.slice(startIdx, endIdx + 1);
  if (!options.personalUseFirstPageOnly) {
    if (config.pageSubset === 'odd') {
      selectedPages = selectedPages.filter((p) => p.pageNumber % 2 === 1);
    } else if (config.pageSubset === 'even') {
      selectedPages = selectedPages.filter((p) => p.pageNumber % 2 === 0);
    }
    if (config.reverseOrder) {
      selectedPages = [...selectedPages].reverse();
    }
  }
  const eol = config.lineEnding === 'crlf' ? '\r\n' : '\n';
  const copies = options.personalUseFirstPageOnly
    ? 1
    : Math.min(99, Math.max(1, options.copies || config.copies || 1));
  const useInterpoint = Boolean(!options.personalUseFirstPageOnly && config.interpoint && model.supportsInterpoint);
  const collateCopies = config.collateCopies !== false;

  const leftMarginAllowance = Math.max(0, settings.margins.left || 0);
  const vertMarginAllowance = Math.max(0, settings.margins.top || 0) + Math.max(0, settings.margins.bottom || 0);
  const maxLines = options.personalUseFirstPageOnly
    ? Math.max(1, (options.maxLinesPerPage || 28) + vertMarginAllowance)
    : Math.max(1, (settings.linesPerPage || 28) + vertMarginAllowance);
  const maxChars = options.personalUseFirstPageOnly
    ? Math.max(10, (options.maxCharsPerLine || 40) + leftMarginAllowance)
    : Math.max(10, (settings.charsPerLine || 40) + leftMarginAllowance);

  const tactileFigures = detectTactileFiguresInPages(selectedPages);
  const tactilePageSet = new Set(tactileFigures.map((f) => f.pageNumber));
  const hasTactileGraphics = tactileFigures.length > 0;

  const previewPages: { pageNumber: number; side: 'Front' | 'Back'; lines: string[] }[] = [];
  const renderedSingleCopyPages: string[] = [];

  let sheetSideIdx = 0;
  selectedPages.forEach((page) => {
    const pageHasTactile = tactilePageSet.has(page.pageNumber);
    // On interpoint runs (Index V5, Braillo, etc.), start tactile plates on a fresh Front side
    // and leave the reverse blank so raised diagrams never suffer back-side bleed-through.
    if (useInterpoint && pageHasTactile && sheetSideIdx % 2 === 1) {
      renderedSingleCopyPages.push('');
      sheetSideIdx += 1;
    }

    const isBackSide = useInterpoint && sheetSideIdx % 2 === 1;
    const clampedLines = page.lines.slice(0, maxLines).map((l) => l.slice(0, maxChars));

    const processedLines = applyInterpointMirror(clampedLines, settings, isBackSide, config.mirrorMargins);
    previewPages.push({
      pageNumber: page.pageNumber,
      side: isBackSide ? 'Back' : 'Front',
      lines: processedLines
    });
    renderedSingleCopyPages.push(processedLines.join(eol));
    sheetSideIdx += 1;

    if (useInterpoint && pageHasTactile) {
      renderedSingleCopyPages.push('');
      sheetSideIdx += 1;
    }
  });

  const pageSeparator = config.formFeedBetweenPages ? `${eol}\x0c` : eol;

  // If hardware init handles copies (e.g., Index MC parameter), send body once; otherwise duplicate copies (collated or uncollated)
  const initHeader = buildHardwareInitHeader(model, settings, { ...config, copies }, hasTactileGraphics);
  const hardwareHandlesCopies = Boolean(config.sendHardwareInit && model.initType === 'index-v5');
  let repeatedCopies: string;
  if (hardwareHandlesCopies || copies <= 1) {
    repeatedCopies = renderedSingleCopyPages.join(pageSeparator) + (config.trailingFormFeed ? `${eol}\x0c` : eol);
  } else if (collateCopies) {
    const singleCopyBody = renderedSingleCopyPages.join(pageSeparator) + (config.trailingFormFeed ? `${eol}\x0c` : eol);
    repeatedCopies = singleCopyBody.repeat(copies);
  } else {
    const uncollatedPages: string[] = [];
    for (const pText of renderedSingleCopyPages) {
      for (let c = 0; c < copies; c++) {
        uncollatedPages.push(pText);
      }
    }
    repeatedCopies = uncollatedPages.join(pageSeparator) + (config.trailingFormFeed ? `${eol}\x0c` : eol);
  }
  const eofSuffix = config.sendEofCtrlZ ? '\x1a' : '';
  const rawText = `${initHeader}${repeatedCopies}${eofSuffix}`;

  // Convert to pure 7-bit ASCII byte stream for embossers
  const bytes = new Uint8Array(rawText.length);
  for (let i = 0; i < rawText.length; i++) {
    const code = rawText.charCodeAt(i);
    bytes[i] = code <= 0x7f ? code : 0x20;
  }

  const totalPagesPerCopy = selectedPages.length;
  const totalPagesAllCopies = totalPagesPerCopy * copies;
  const sheetsPerCopy = useInterpoint ? Math.ceil(totalPagesPerCopy / 2) : totalPagesPerCopy;
  const totalSheets = sheetsPerCopy * copies;

  // Estimate embossing duration from total non-control characters + paper feed time (~2.5s per sheet)
  const printableChars = renderedSingleCopyPages.reduce((acc, p) => acc + p.replace(/\s/g, '').length, 0) * copies;
  const estimatedSeconds = Math.max(
    3,
    Math.round(printableChars / Math.max(15, model.speedCps) + totalSheets * 2.5)
  );

  return {
    bytes,
    rawText,
    selectedPageNumbers: selectedPages.map(p => p.pageNumber),
    previewPages,
    totalPagesPerCopy,
    totalPagesAllCopies,
    totalSheets,
    estimatedSeconds,
    byteLength: bytes.length,
    tactilePageCount: tactilePageSet.size,
    tactileFigureCount: tactileFigures.length,
  };
}

/**
 * Generates a 1-page Braille Embosser Calibration & Dot Alignment Test Page.
 */
export function buildEmbosserTestPagePayload(
  settings: PageLayoutSettings,
  config: EmbosserConfig
): BuiltEmbossPayload {
  const model = getEmbosserModel(config.modelId);
  const leftMargin = Math.max(0, settings.margins.left);
  const leftPad = ' '.repeat(leftMargin);
  const usableWidth = Math.max(18, settings.charsPerLine - Math.max(0, settings.margins.right));
  const physicalWidth = leftMargin + settings.charsPerLine;
  const ruler = Array.from({ length: usableWidth }, (_, i) => String((i + 1) % 10)).join('');
  const fullCellLine = '='.repeat(usableWidth); // '=' in ASCII Braille is full 6-dot cell ⠿

  const lines: string[] = [
    ...Array.from({ length: Math.max(0, settings.margins.top) }, () => ''),
    `${leftPad},SBRAILLE V#A.D EMBOSSER TEST`,
    `${leftPad},MODEL: ${model.name.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, Math.max(10, usableWidth - 8))}`,
    `${leftPad},GRID: #${settings.linesPerPage}X#${settings.charsPerLine} ,LEFT: #${leftMargin}`,
    `${leftPad}${ruler}`,
    `${leftPad}${fullCellLine}`,
    `${leftPad}ABCDEFGHIJKLMNOPQRSTUVWXYZ`,
    `${leftPad}#ABCDEFGHIJ`,
    `${leftPad}${fullCellLine}`,
    `${leftPad},ALL #F DOTS ALIGNMENT CHECK OK`
  ].map(l => l.slice(0, physicalWidth));

  const mockBook: FormattedBook = {
    pages: [
      {
        pageNumber: 1,
        lines,
        unicodeLines: lines,
        printLines: lines
      }
    ],
    totalPages: 1,
    formattedBrf: lines.join('\r\n'),
    unformattedBrf: lines.join('\n'),
    formattedUnicode: lines.join('\n'),
    unformattedUnicode: lines.join('\n')
  };

  return buildEmbossPayload(mockBook, settings, { ...config, copies: 1, interpoint: false }, {
    pageRange: 'all',
    currentPage: 1,
    fromPage: 1,
    toPage: 1,
    copies: 1
  });
}

export interface EmbossProgress {
  sentBytes: number;
  totalBytes: number;
  percent: number;
  stage: string;
}

/**
 * Streams raw Braille bytes directly to a USB embosser using WebUSB API.
 */
export async function embossViaWebUSB(
  bytes: Uint8Array,
  onProgress: (p: EmbossProgress) => void,
  signal?: AbortSignal
): Promise<{ deviceName: string; bytesSent: number }> {
  const nav = navigator as Navigator & {
    usb?: {
      requestDevice: (opts: { filters: Array<{ classCode?: number }> }) => Promise<{
        productName?: string;
        manufacturerName?: string;
        configuration: {
          configurationValue: number;
          interfaces: Array<{
            interfaceNumber: number;
            alternate: {
              interfaceClass: number;
              endpoints: Array<{ direction: string; type: string; endpointNumber: number }>;
            };
          }>;
        } | null;
        open: () => Promise<void>;
        close: () => Promise<void>;
        selectConfiguration: (n: number) => Promise<void>;
        claimInterface: (n: number) => Promise<void>;
        releaseInterface: (n: number) => Promise<void>;
        transferOut: (endpointNumber: number, data: BufferSource) => Promise<{ bytesWritten: number; status: string }>;
      }>;
    };
  };

  if (!nav.usb) {
    throw new Error('WebUSB is not supported in this browser. Use Chrome/Edge on Desktop or Android, or switch to OS Embosser Print Queue.');
  }

  onProgress({ sentBytes: 0, totalBytes: bytes.length, percent: 0, stage: 'Select your USB Braille embosser...' });

  // Filter for Printer class (7) or allow user to pick vendor-class embossers
  const device = await nav.usb.requestDevice({ filters: [] });
  const deviceName = [device.manufacturerName, device.productName].filter(Boolean).join(' ') || 'USB Braille Embosser';

  await device.open();
  try {
    if (!device.configuration) {
      await device.selectConfiguration(1);
    }

    const interfaces = device.configuration?.interfaces || [];
    let targetInterfaceNum = -1;
    let bulkOutEndpoint = -1;

    // Prefer USB Printer Class (0x07), then any interface with a bulk OUT endpoint
    const sortedInterfaces = [...interfaces].sort((a, b) => {
      const aPrinter = a.alternate?.interfaceClass === 7 ? 0 : 1;
      const bPrinter = b.alternate?.interfaceClass === 7 ? 0 : 1;
      return aPrinter - bPrinter;
    });

    for (const iface of sortedInterfaces) {
      const ep = iface.alternate?.endpoints?.find(e => e.direction === 'out' && (e.type === 'bulk' || e.type === 'interrupt'));
      if (ep) {
        targetInterfaceNum = iface.interfaceNumber;
        bulkOutEndpoint = ep.endpointNumber;
        break;
      }
    }

    if (targetInterfaceNum < 0 || bulkOutEndpoint < 0) {
      throw new Error(`Connected to "${deviceName}", but no bulk-OUT print endpoint was exposed. Try OS Embosser Print Queue or Serial mode.`);
    }

    await device.claimInterface(targetInterfaceNum);
    try {
      const chunkSize = 512;
      let offset = 0;
      while (offset < bytes.length) {
        if (signal?.aborted) {
          throw new Error('Embossing job cancelled by user.');
        }
        const chunk = bytes.slice(offset, Math.min(offset + chunkSize, bytes.length));
        const res = await device.transferOut(bulkOutEndpoint, chunk);
        if (res.status !== 'ok') {
          throw new Error(`USB transfer error (${res.status}) while embossing.`);
        }
        offset += chunk.length;
        onProgress({
          sentBytes: offset,
          totalBytes: bytes.length,
          percent: Math.round((offset / Math.max(1, bytes.length)) * 100),
          stage: `Embossing via USB (${deviceName})...`
        });
      }
      return { deviceName, bytesSent: offset };
    } finally {
      try {
        await device.releaseInterface(targetInterfaceNum);
      } catch {
        // Ignore release errors on disconnect
      }
    }
  } finally {
    try {
      await device.close();
    } catch {
      // Ignore close errors
    }
  }
}

/**
 * Streams raw Braille bytes directly to a Serial / COM / USB-to-Serial embosser using WebSerial API.
 */
export async function embossViaWebSerial(
  bytes: Uint8Array,
  config: EmbosserConfig,
  onProgress: (p: EmbossProgress) => void,
  signal?: AbortSignal
): Promise<{ portLabel: string; bytesSent: number }> {
  const nav = navigator as Navigator & {
    serial?: {
      requestPort: () => Promise<{
        open: (opts: {
          baudRate: number;
          dataBits?: number;
          stopBits?: number;
          parity?: 'none' | 'even' | 'odd';
          flowControl?: 'none' | 'hardware';
        }) => Promise<void>;
        close: () => Promise<void>;
        writable: WritableStream<Uint8Array> | null;
      }>;
    };
  };

  if (!nav.serial) {
    throw new Error('WebSerial is not supported in this browser. Use Chrome or Edge on Desktop, or switch to OS Embosser Print Queue.');
  }

  onProgress({ sentBytes: 0, totalBytes: bytes.length, percent: 0, stage: 'Select your Serial / COM Braille embosser port...' });

  const port = await nav.serial.requestPort();
  await port.open({
    baudRate: config.baudRate || 9600,
    dataBits: config.serialDataBits || 8,
    stopBits: config.serialStopBits || 1,
    parity: config.serialParity || 'none',
    flowControl: config.flowControl || 'none'
  });

  if (!port.writable) {
    await port.close();
    throw new Error('Selected serial port is not writable.');
  }

  const writer = port.writable.getWriter();
  try {
    const chunkSize = 256;
    let offset = 0;
    while (offset < bytes.length) {
      if (signal?.aborted) {
        throw new Error('Embossing job cancelled by user.');
      }
      const chunk = bytes.slice(offset, Math.min(offset + chunkSize, bytes.length));
      await writer.write(chunk);
      offset += chunk.length;
      onProgress({
        sentBytes: offset,
        totalBytes: bytes.length,
        percent: Math.round((offset / Math.max(1, bytes.length)) * 100),
        stage: `Streaming to Serial Embosser (${config.baudRate} baud)...`
      });
    }
    return { portLabel: `Serial Port (${config.baudRate} baud)`, bytesSent: offset };
  } finally {
    try {
      writer.releaseLock();
    } catch {
      // Ignore lock errors
    }
    try {
      await port.close();
    } catch {
      // Ignore close errors
    }
  }
}

/**
 * Sends raw formatted Braille text directly to the OS Print Dialog using a clean hidden iframe
 * (never uses window.open). Works with Windows Generic / Text-Only, Index, ViewPlus Tiger, and CUPS Braille queues.
 */
export function embossViaSystemPrint(rawText: string, title: string): void {
  const existing = document.getElementById('sbraille-emboss-print-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'sbraille-emboss-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    throw new Error('Unable to initialize system print frame.');
  }

  // Split by Form Feed (\x0C) so each Braille page maps to an exact physical page break
  const pages = rawText
    .replace(/\x1b[^;]*;?/g, '') // Strip escape sequences for OS text print dialog
    .replace(/\x1a/g, '')
    .split('\x0c')
    .filter((p, idx, arr) => idx < arr.length - 1 || p.trim().length > 0);

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const pagesHtml = pages
    .map(
      (pageContent, idx) =>
        `<pre class="brf-page${idx < pages.length - 1 ? ' page-break' : ''}">${escapeHtml(pageContent)}</pre>`
    )
    .join('');

  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title || 'SBraille Emboss Job')}</title>
  <style>
    @page { margin: 0; }
    body { margin: 0; padding: 0; background: #fff; color: #000; }
    .brf-page {
      margin: 0;
      padding: 0;
      font-family: "Braille", "SimBraille", "Courier New", Courier, monospace;
      font-size: 12pt;
      line-height: 1.25;
      white-space: pre;
    }
    .page-break { page-break-after: always; break-after: page; }
  </style>
</head>
<body>${pagesHtml}</body>
</html>`);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 4000);
    }
  }, 120);
}

/**
 * Downloads the exact raw embosser spool file (.prn or .brf) with hardware init headers & form feeds intact.
 */
export function downloadRawEmbossSpool(bytes: Uint8Array, baseName: string, ext: 'prn' | 'brf' = 'prn'): string {
  const safeBase = (baseName || 'SBraille_Emboss_Job').replace(/[^a-zA-Z0-9_\-. ]/g, '_').trim() || 'SBraille_Emboss_Job';
  const fileName = `${safeBase}.${ext}`;
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/octet-stream' });
  void saveExportToLibraryOrDownload(blob, fileName);
  return fileName;
}

export function formatEstimatedTime(seconds: number): string {
  if (seconds < 60) return `~${seconds} sec`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `~${mins}m ${rem}s` : `~${mins} min`;
}
