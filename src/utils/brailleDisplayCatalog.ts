/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SBraille v1.0 - Refreshable Braille Display Catalog
 * Comprehensive database of refreshable Braille displays, models, variants and hardware specifications.
 */

export type BrailleDisplayBrand = 
  | 'Freedom Scientific'
  | 'HumanWare'
  | 'Orbit Research'
  | 'HIMS / Selvas BLV'
  | 'VisioBraille / BAUM'
  | 'Eurobraille'
  | 'Optelec'
  | 'Innovision'
  | 'Nippon Telesoft'
  | 'Bristol Braille Technology'
  | 'Dot Inc'
  | 'Help Tech / Handy Tech'
  | 'Papenmeier'
  | 'APH / American Printing House'
  | 'Metec / Brailletec'
  | 'Nattiq Technologies'
  | 'KGS Corporation'
  | 'InsideVision'
  | 'Android Standard / Generic';

export type BrailleConnectionType = 
  | 'auto' 
  | 'talkback-native' 
  | 'brailleback' 
  | 'bluetooth-ble' 
  | 'usb-hid';

export type BrailleCursorType = 
  | 'dots78-blink' 
  | 'dot8-underline' 
  | 'dots78-solid' 
  | 'none';

export type BrailleDisplayCode = 
  | 'contracted' 
  | 'uncontracted' 
  | 'computer-8dot';

export type BrailleDisplaySource =
  | 'display-model'
  | 'embosser-layout';

export interface BrailleDisplayDeviceInfo {
  id: string;
  name: string;
  brand: BrailleDisplayBrand;
  defaultCells: number;
  availableCellVariants: number[];
  variantLabel: string;
  connections: ('USB' | 'Bluetooth' | 'Bluetooth LE' | 'Serial' | 'SD Card')[];
  perkinsInput: boolean;
  routingKeys: boolean;
  navControls: string; // e.g. "Nav Rockers & Bumper bars", "Whiz Wheels", "Joysticks"
  androidCompatibility: string; // e.g. "Android 8-17 Native / BrailleBack"
  description: string;
}

export interface BrailleDisplayConfig {
  modelId: string;
  cells: number;
  connection: BrailleConnectionType;
  code: BrailleDisplayCode;
  cursorType: BrailleCursorType;
  cursorBlinkMs: number; // 0 for off, 300, 600, 1000
  routingKeysEnabled: boolean;
  wordWrap: boolean;
  statusCells: 'none' | 'left-2' | 'right-2' | 'left-4';
  autoAdvanceSec: number;
  oneHandedMode: boolean;
  /** Whether the refreshable display wraps to the display model cell width or mirrors the embossing page layout */
  displaySource: BrailleDisplaySource;
  /** Show Previous Line (P) button above the Braille line and Next Line (N) button below the Braille line */
  showNavCells: boolean;
  /** Overlap cells carried over when panning long lines horizontally (0, 1, or 2) */
  panOverlapCells?: number;
  /** Skip completely blank lines while panning or auto-advancing */
  skipBlankLines?: boolean;
  /** Expand contracted Braille word under cursor to Grade 1 for precise editing */
  expandCurrentWord?: boolean;
  /** Automatically stream active line to a connected WebHID / Serial / BLE display */
  hardwareAutoSync?: boolean;
  /** Output encoding for connected serial/HID displays */
  hardwareOutputEncoding?: 'ascii-brf' | 'unicode-utf8';
}

export const DEFAULT_BRAILLE_DISPLAY_CONFIG: BrailleDisplayConfig = {
  modelId: 'braillenote-touch-plus',
  cells: 32,
  connection: 'auto',
  code: 'contracted',
  cursorType: 'dots78-blink',
  cursorBlinkMs: 600,
  routingKeysEnabled: false,
  wordWrap: true,
  statusCells: 'none',
  autoAdvanceSec: 3.5,
  oneHandedMode: false,
  displaySource: 'display-model',
  showNavCells: true,
};

export const BRAILLE_DISPLAY_CATALOG: BrailleDisplayDeviceInfo[] = [
  // 1. Freedom Scientific (Vispero)
  {
    id: 'focus-14-blue-5',
    name: 'Focus 14 Blue (5th Gen)',
    brand: 'Freedom Scientific',
    defaultCells: 14,
    availableCellVariants: [14],
    variantLabel: '5th Generation (USB-C & Bluetooth 4.1)',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual Nav Rockers, selector buttons & bumper bars',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Ultra-portable 14-cell refreshable braille display with 8-dot Perkins keyboard and smooth cell response.'
  },
  {
    id: 'focus-40-blue-5',
    name: 'Focus 40 Blue (5th Gen)',
    brand: 'Freedom Scientific',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: '5th Generation (Rugged Aluminum Housing, USB-C)',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual Nav Rockers, selector buttons, mode buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'The worldwide benchmark 40-cell workstation display. Drop-tested mil-spec aluminum chassis.'
  },
  {
    id: 'focus-80-blue-5',
    name: 'Focus 80 Blue (5th Gen)',
    brand: 'Freedom Scientific',
    defaultCells: 80,
    availableCellVariants: [80],
    variantLabel: '5th Generation (Full Desktop 80-Cell)',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual Nav Rockers & front panning buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Full 80-cell display for professional transcription, code editing, and legal proofreading.'
  },
  {
    id: 'focus-40-blue-4',
    name: 'Focus 40 Blue (4th Gen Classic)',
    brand: 'Freedom Scientific',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: '4th Generation (Whiz Wheels & Mini-USB)',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual patented Whiz Wheels & Nav Rockers',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Classic durable 40-cell display with rotary Whiz Wheels for rapid line-by-line scrolling.'
  },
  {
    id: 'pac-mate-omni',
    name: 'PAC Mate Omni 20 / 40',
    brand: 'Freedom Scientific',
    defaultCells: 40,
    availableCellVariants: [20, 40],
    variantLabel: 'Modular Braille Base (USB & Multi-pin)',
    connections: ['USB', 'Serial'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual 3-way thumb buttons',
    androidCompatibility: 'Android 8 to 14 via USB-OTG & BrailleBack',
    description: 'Modular braille unit for desktop USB connection.'
  },

  // 2. HumanWare
  {
    id: 'brailliant-bi-14',
    name: 'Brailliant BI 14',
    brand: 'HumanWare',
    defaultCells: 14,
    availableCellVariants: [14],
    variantLabel: 'Ultra-Compact BLE 4.0',
    connections: ['Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Joystick navigation & 4 thumb keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Super-compact 14-cell braille display with internal notes app and responsive thumb keys.'
  },
  {
    id: 'brailliant-bi-20x',
    name: 'Brailliant BI 20X',
    brand: 'HumanWare',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'KeySoft Lite, Bluetooth 5.0, USB-C & Audio Speech',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'HumanWare signature thumb keys & dual panning rockers',
    androidCompatibility: 'Android 8 to 17 (Full TalkBack integration)',
    description: 'Next-gen 20-cell smart braille display with text-to-speech feedback and multi-channel Bluetooth.'
  },
  {
    id: 'brailliant-bi-40x',
    name: 'Brailliant BI 40X',
    brand: 'HumanWare',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'KeySoft Lite, Bluetooth 5.0, USB-C & 32GB Storage',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Ergonomic front thumb keys (Previous, Pan Left, Pan Right, Next)',
    androidCompatibility: 'Android 8 to 17 (Full TalkBack integration)',
    description: 'Premier 40-cell workstation display with crisp refresh speed and KeySoft note taking.'
  },
  {
    id: 'brailliant-b-80',
    name: 'Brailliant B 80',
    brand: 'HumanWare',
    defaultCells: 80,
    availableCellVariants: [80],
    variantLabel: 'Full Width 80-Cell Desktop',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Dual thumb keys and multi-action command keys',
    androidCompatibility: 'Android 8 to 17 (Native TalkBack)',
    description: 'Full-line 80-cell display designed for high-throughput transcription.'
  },
  {
    id: 'mantis-q40',
    name: 'Mantis Q40',
    brand: 'HumanWare',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Laptop-Style QWERTY Keyboard with 40-Cell Braille Line',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Full QWERTY key navigation & thumb keys',
    androidCompatibility: 'Android 8 to 17 (TalkBack QWERTY & Braille)',
    description: 'All-in-one laptop-style scissor-switch QWERTY keyboard with an integrated 40-cell refreshable braille display.'
  },
  {
    id: 'braillenote-touch-plus',
    name: 'BrailleNote Touch Plus 32',
    brand: 'HumanWare',
    defaultCells: 32,
    availableCellVariants: [32, 18],
    variantLabel: 'Android Tablet Braille Notetaker with TouchBraille (32 / 18 Cells)',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Physical thumb keys & TouchBraille glass gestures',
    androidCompatibility: 'Android 8 to 17 (Braille terminal mode)',
    description: 'Default 32-cell BrailleNote Touch Plus display with physical thumb keys and capacitive TouchBraille.'
  },

  // 3. Orbit Research
  {
    id: 'orbit-reader-20',
    name: 'Orbit Reader 20',
    brand: 'Orbit Research',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Signage-Motor Actuator (Low Cost, High Durability)',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: false,
    navControls: '4-way directional pad & Select button, dual rocker bars',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Ultra-affordable 20-cell display featuring revolutionary mechanical signage pin actuators with high tactile contrast.'
  },
  {
    id: 'orbit-reader-20-plus',
    name: 'Orbit Reader 20 Plus',
    brand: 'Orbit Research',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'On-Board Forward/Backward Translation & Book Reader',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: false,
    navControls: 'Directional navigation pad and dual rocker bars',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Enhanced 20-cell model with fast internal Liblouis translation, file manager, and clock.'
  },
  {
    id: 'orbit-reader-40',
    name: 'Orbit Reader 40',
    brand: 'Orbit Research',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: '40-Cell Signage Actuator, Fast USB-C',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Navigation pad, dual panning rocker bars, cursor routing',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: '40-cell reading and writing companion with fast refresh rate and rugged build.'
  },
  {
    id: 'orbit-slate-520',
    name: 'Orbit Slate 520 (Multi-Line)',
    brand: 'Orbit Research',
    defaultCells: 100,
    availableCellVariants: [100],
    variantLabel: 'Multi-Line (5 Lines × 20 Cells = 100 Cells)',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Multi-line panning and cursor routing matrix',
    androidCompatibility: 'Android 10 to 17 (USB & Bluetooth)',
    description: 'Groundbreaking multi-line display showing 5 lines of 20 braille cells simultaneously for math and formatted reading.'
  },

  // 4. HIMS / Selvas Healthcare (BLV)
  {
    id: 'braille-sense-6',
    name: 'Braille Sense 6',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 32,
    availableCellVariants: [32],
    variantLabel: 'Octa-Core Android 10, Dual BT 5.1, USB-C',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front scroll keys & dual optical joysticks',
    androidCompatibility: 'Android 8 to 17 (Terminal mode & TalkBack)',
    description: 'Top-tier 32-cell notetaker and braille terminal with lightning-fast tactile response.'
  },
  {
    id: 'braille-sense-6-mini',
    name: 'Braille Sense 6 Mini',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Pocket Android 10 Notetaker',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front scroll buttons & joysticks',
    androidCompatibility: 'Android 8 to 17 (TalkBack)',
    description: 'Pocket-sized 20-cell braille notetaker with full Android connectivity.'
  },
  {
    id: 'braille-sense-polaris',
    name: 'Braille Sense Polaris / Polaris Mini',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 32,
    availableCellVariants: [20, 32],
    variantLabel: 'Android Polaris Architecture',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front scroll buttons & flip LCD',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Reliable 32-cell notetaker with full Perkins keyboard and media controls.'
  },
  {
    id: 'braille-edge-40',
    name: 'Braille EDGE 40',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Dedicated 40-Cell Reader & Bluetooth Terminal',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: '8 Navigation keys (Up, Down, Left, Right, Page Up, Page Down, Home, End)',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Ergonomic 40-cell display with 8 dedicated navigation keys around the Perkins keys.'
  },
  {
    id: 'smart-beetle-14',
    name: 'Smart Beetle 14',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 14,
    availableCellVariants: [14],
    variantLabel: 'Ultra-Compact 5-Device Bluetooth Multi-Pairing',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual scroll keys & 4 function keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'The lightest 14-cell display with 5 simultaneous Bluetooth pairing slots for fast device switching.'
  },
  {
    id: 'qbraille-xl',
    name: 'QBraille XL',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Hybrid Perkins & Full PC Function Keys (F1-F12, Esc, Ctrl, Alt)',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Standard QWERTY functional keys + Perkins dots',
    androidCompatibility: 'Android 8 to 17 (TalkBack)',
    description: 'Innovative hybrid 40-cell display: type braille dots 1-6 while having physical Esc, Tab, Ctrl, Alt, and F1-F12 keys.'
  },

  // 5. VisioBraille / BAUM Retec
  {
    id: 'varioultra-20',
    name: 'VarioUltra 20',
    brand: 'VisioBraille / BAUM',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Magnesium Housing, 4 Bluetooth Channels + USB',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'NaviStick 5-way central joystick & dual front space bars',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Ultra-slim 20-cell display engineered in Germany. Premium magnesium chassis and silky tactile feel.'
  },
  {
    id: 'varioultra-40',
    name: 'VarioUltra 40',
    brand: 'VisioBraille / BAUM',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Magnesium Housing, 4 Bluetooth Channels + USB',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'NaviStick central joystick & dual thumb keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Professional 40-cell transcriber display with fast USB and multi-host Bluetooth.'
  },
  {
    id: 'vario-340',
    name: 'Vario 340 / Vario 40 Pro',
    brand: 'VisioBraille / BAUM',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Heavy-Duty USB Desktop Workstation',
    connections: ['USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: '3-way thumb buttons on left and right',
    androidCompatibility: 'Android 8 to 17 via USB-OTG',
    description: 'High-durability desktop display with seamless cell alignment.'
  },
  {
    id: 'supervario-series',
    name: 'SuperVario 32 / 40 / 64 / 80',
    brand: 'VisioBraille / BAUM',
    defaultCells: 40,
    availableCellVariants: [32, 40, 64, 80],
    variantLabel: 'Modular Desktop Workstation Series',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Left/right thumb rocker buttons',
    androidCompatibility: 'Android 8 to 17',
    description: 'Modular desktop workstation displays ranging from 32 to 80 cells.'
  },

  // 6. Eurobraille
  {
    id: 'esys-12',
    name: 'Esys 12',
    brand: 'Eurobraille',
    defaultCells: 12,
    availableCellVariants: [12],
    variantLabel: 'Ultra-Pocket 12-Cell with Dual Joysticks',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual 5-way joysticks & 2 navigation wheels',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Ultra-portable 12-cell French braille display with dual precision joysticks.'
  },
  {
    id: 'esys-40',
    name: 'Esys 40',
    brand: 'Eurobraille',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Dual Navigation Wheels & 40 Cursor Routing Keys',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual navigation wheels and 2 lateral switches',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Versatile 40-cell braille terminal with on-board calculator and text editor.'
  },
  {
    id: 'esys-64-80',
    name: 'Esys 64 / Esys 80',
    brand: 'Eurobraille',
    defaultCells: 80,
    availableCellVariants: [64, 80],
    variantLabel: 'Extended Transcription Workstation',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual thumb wheels & multi-action rockers',
    androidCompatibility: 'Android 8 to 17 (Native TalkBack)',
    description: 'Full-line professional displays for transcription and book proofreading.'
  },
  {
    id: 'b-note-series',
    name: 'b.note 20 / 40',
    brand: 'Eurobraille',
    defaultCells: 40,
    availableCellVariants: [20, 40],
    variantLabel: 'Modern Linux / Android Connected Terminal',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Ergonomic dual thumb joysticks',
    androidCompatibility: 'Android 8 to 17',
    description: 'Next-generation Eurobraille display with fast tactile response.'
  },

  // 7. Optelec
  {
    id: 'alva-bc640',
    name: 'Alva BC640',
    brand: 'Optelec',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Classic Ergonomic Smartpad (USB & Optional BT)',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: '5 Smartpad thumb keys & front eTouch keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'World-renowned 40-cell display with patented Smartpad and tactile front eTouch keys.'
  },
  {
    id: 'alva-bc680',
    name: 'Alva BC680',
    brand: 'Optelec',
    defaultCells: 80,
    availableCellVariants: [80],
    variantLabel: 'Twin 40-Cell Modules (80-Cell Desktop)',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Dual Smartpads & eTouch keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & Native TalkBack)',
    description: 'Dual-engine 80-cell display for full-line proofreading.'
  },
  {
    id: 'easylink-12',
    name: 'EasyLink 12 / EasyLink Touch',
    brand: 'Optelec',
    defaultCells: 12,
    availableCellVariants: [12],
    variantLabel: 'Pocket Companion for Smartphones',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: '4-way navigation stick',
    androidCompatibility: 'Android 8 to 17',
    description: 'Compact 12-cell companion designed for mobile phone operation.'
  },

  // 8. Innovision
  {
    id: 'braille-me-20',
    name: 'Braille Me 20',
    brand: 'Innovision',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Patented Magnetic Braille Actuator (Low Cost)',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: '6-key Perkins keys, space bar & 4 navigation keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Revolutionary low-cost 20-cell display using electromagnetic actuation for high tactile firmness.'
  },

  // 9. Nippon Telesoft
  {
    id: 'seika-v3-v5',
    name: 'Seika v3 / v5 (40 Cells)',
    brand: 'Nippon Telesoft',
    defaultCells: 40,
    availableCellVariants: [16, 40, 80],
    variantLabel: 'Plug-and-Play USB & Bluetooth',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Pan buttons on left and right ends',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Popular Japanese 40-cell display with fast ceramic pin cells and robust metal casing.'
  },
  {
    id: 'seika-mini-16',
    name: 'Seika Mini 16',
    brand: 'Nippon Telesoft',
    defaultCells: 16,
    availableCellVariants: [16],
    variantLabel: 'Ultra-Portable Pocket 16-Cell',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual thumb keys and multi-way joysticks',
    androidCompatibility: 'Android 8 to 17',
    description: 'Lightweight 16-cell portable reader.'
  },

  // 10. Bristol Braille Technology
  {
    id: 'canute-360',
    name: 'Canute 360 (Multi-Line Book Reader)',
    brand: 'Bristol Braille Technology',
    defaultCells: 360,
    availableCellVariants: [360],
    variantLabel: '9 Lines × 40 Cells = 360 Cells Multi-Line Display',
    connections: ['USB', 'SD Card'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Page forward / backward buttons & line jumper',
    androidCompatibility: 'Android 10 to 17 via USB',
    description: 'The world’s first 9-line multi-line refreshable braille e-reader. Displays full pages of books, music, and tables.'
  },

  // 11. Dot Inc
  {
    id: 'dot-pad-320',
    name: 'Dot Pad 320 (Tactile Graphics & Braille)',
    brand: 'Dot Inc',
    defaultCells: 320,
    availableCellVariants: [300, 320],
    variantLabel: 'Multi-Line Tactile Matrix (10 Lines × 32 Cells / 2,400 tactile pins)',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Multi-directional pan wheel and tactile routing',
    androidCompatibility: 'Android 12 to 17 (TalkBack Tactile Graphics)',
    description: 'High-density multi-line tactile graphics and braille display capable of showing charts, math, and full braille paragraphs.'
  },
  {
    id: 'dot-mini',
    name: 'Dot Mini 16',
    brand: 'Dot Inc',
    defaultCells: 16,
    availableCellVariants: [16],
    variantLabel: 'Electromagnetic Micro-Actuator',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: false,
    navControls: 'Thumb wheel navigation',
    androidCompatibility: 'Android 8 to 17',
    description: 'Affordable AI-assisted smart reader with 16 responsive electromagnetic braille cells.'
  },
  {
    id: 'dot-watch-4',
    name: 'Dot Watch (4-Cell Wearable)',
    brand: 'Dot Inc',
    defaultCells: 4,
    availableCellVariants: [4],
    variantLabel: 'Ultra-Compact Electromagnetic Tactile Smartwatch',
    connections: ['Bluetooth LE'],
    perkinsInput: false,
    routingKeys: false,
    navControls: 'Digital crown & dual tactile side buttons',
    androidCompatibility: 'Android 8 to 17 (Bluetooth LE companion)',
    description: 'Tactile braille smartwatch for timekeeping, short notifications, and quick braille alerts.'
  },

  // Additional models for established manufacturers
  {
    id: 'focus-14-blue-4',
    name: 'Focus 14 Blue (4th Gen)',
    brand: 'Freedom Scientific',
    defaultCells: 14,
    availableCellVariants: [14],
    variantLabel: '4th Generation Pocket Display (Mini-USB & BT)',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual Nav Rockers & front panning buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Compact 14-cell fourth-generation Focus display with durable travel case and crisp pins.'
  },
  {
    id: 'focus-40-blue-3',
    name: 'Focus 40 Blue (3rd Gen Classic)',
    brand: 'Freedom Scientific',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: '3rd Generation (Whiz Wheels & Bluetooth)',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Whiz Wheels & selector buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Classic 40-cell Focus display widely used in schools and rehabilitation centers.'
  },
  {
    id: 'brailliant-bi-32',
    name: 'Brailliant BI 32',
    brand: 'HumanWare',
    defaultCells: 32,
    availableCellVariants: [32],
    variantLabel: '32-Cell Ergonomic Portable Display',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: '4 thumb keys & dual command keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Balanced 32-cell HumanWare display ideal for students and mobile professionals.'
  },
  {
    id: 'brailliant-bi-40-classic',
    name: 'Brailliant BI 40 (Classic)',
    brand: 'HumanWare',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'First-Gen Aluminum 40-Cell Bluetooth Display',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front thumb keys & command bar',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Reliable first-generation 40-cell Brailliant display with sharp tactile feedback.'
  },
  {
    id: 'orbit-writer',
    name: 'Orbit Writer (6-Key Perkins Input)',
    brand: 'Orbit Research',
    defaultCells: 20,
    availableCellVariants: [14, 20, 40],
    variantLabel: 'Compact Wireless Perkins Keyboard Controller',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: false,
    navControls: '4-way D-pad, Select & space bar',
    androidCompatibility: 'Android 8 to 17 (TalkBack & HID Braille)',
    description: 'Pocket-sized wireless 6-dot Perkins braille keyboard paired with screen reader or virtual strip.'
  },
  {
    id: 'orbit-speak-plus',
    name: 'Orbit Speak / Speak Plus',
    brand: 'Orbit Research',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Voice-Guided Perkins Keyboard & Audio Reader',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: false,
    navControls: 'D-pad, dedicated media & voice keys',
    androidCompatibility: 'Android 8 to 17 (Bluetooth & USB)',
    description: 'Standalone voice-assisted Perkins notetaker compatible with SBraille text and BRF workflows.'
  },
  {
    id: 'orbit-graphiti-60x40',
    name: 'Orbit Graphiti (Tactile Graphics Matrix)',
    brand: 'Orbit Research',
    defaultCells: 300,
    availableCellVariants: [300],
    variantLabel: 'Multi-Height Tactile Pin Matrix (60×40 Pins)',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: false,
    navControls: 'Perkins keyboard & directional joystick',
    androidCompatibility: 'Android 10 to 17 via USB / Bluetooth',
    description: 'Multi-height refreshable tactile graphics display for maps, geometry, charts, and diagrams.'
  },
  {
    id: 'braille-sense-u2',
    name: 'Braille Sense U2 32',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 32,
    availableCellVariants: [32],
    variantLabel: 'Classic 32-Cell Perkins Notetaker',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual optical scroll keys & F1–F4 buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Proven 32-cell HIMS notetaker popular across schools and Braille training centers.'
  },
  {
    id: 'braille-sense-u2-mini',
    name: 'Braille Sense U2 Mini 18',
    brand: 'HIMS / Selvas BLV',
    defaultCells: 18,
    availableCellVariants: [18],
    variantLabel: 'Compact 18-Cell Travel Notetaker',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front scroll keys & mini control bar',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Portable 18-cell terminal notetaker with long battery life and crisp tactile cells.'
  },
  {
    id: 'eurobraille-bbook-32',
    name: 'Eurobraille b.book 32',
    brand: 'Eurobraille',
    defaultCells: 32,
    availableCellVariants: [32],
    variantLabel: 'Integrated Windows/Linux Braille Workstation',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual joysticks & 10-key Perkins input',
    androidCompatibility: 'Android 8 to 17 (Terminal Mode)',
    description: 'All-in-one 32-cell braille laptop terminal with quiet piezo cells.'
  },
  {
    id: 'eurobraille-esys-light-40',
    name: 'Eurobraille Esys Light 40',
    brand: 'Eurobraille',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Streamlined 40-Cell USB/Bluetooth Display',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Dual navigation wheels & cursor routing',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Slim 40-cell reading-focused Eurobraille display for office and home desks.'
  },
  {
    id: 'alva-544-570-pro',
    name: 'Alva 544 / 570 Satellite Pro',
    brand: 'Optelec',
    defaultCells: 44,
    availableCellVariants: [44, 70],
    variantLabel: 'Classic Satellite Workstation Display (44 / 70 Cells)',
    connections: ['USB', 'Serial'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Dual satellite keypads & front touch cursors',
    androidCompatibility: 'Android 8 to 14 via USB-OTG',
    description: 'Renowned Dutch desktop display offering extended 44- and 70-cell reading lines.'
  },

  // 12. Help Tech / Handy Tech (Germany)
  {
    id: 'helptech-actilino-16',
    name: 'Actilino 16',
    brand: 'Help Tech / Handy Tech',
    defaultCells: 16,
    availableCellVariants: [16],
    variantLabel: 'Compact 16-Cell with ATC & Active Tactile Control',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Triple Action Keys & Active Tactile Control',
    androidCompatibility: 'Android 8 to 17 (TalkBack & HID Braille)',
    description: 'Pocket-sized German notetaker and display featuring touch-sensitive Active Tactile Control.'
  },
  {
    id: 'helptech-activator-40',
    name: 'Activator 40',
    brand: 'Help Tech / Handy Tech',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Concave Ergonomic Braille Line with SmartDock',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Triple Action Keys, SmartDock & ATC sensors',
    androidCompatibility: 'Android 10 to 17 (Native HID Braille)',
    description: 'Flagship 40-cell Help Tech display with patented concave cells and seamless smartphone dock.'
  },
  {
    id: 'helptech-activator-pro-64-80',
    name: 'Activator Pro 64 / 80',
    brand: 'Help Tech / Handy Tech',
    defaultCells: 80,
    availableCellVariants: [64, 80],
    variantLabel: 'Full-Width Studio Display with Dual Audio Speakers',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Triple Action Keys & ATC auto-panning',
    androidCompatibility: 'Android 10 to 17 (USB-C & Bluetooth)',
    description: 'High-end German 64/80-cell production display built for heavy proofreading and coding.'
  },
  {
    id: 'helptech-basic-braille-plus',
    name: 'Basic Braille Plus (20 / 40 / 64 / 80)',
    brand: 'Help Tech / Handy Tech',
    defaultCells: 40,
    availableCellVariants: [20, 40, 64, 80],
    variantLabel: 'Sleek Anodized Aluminum USB & Multi-Host BT',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Symmetric Triple Action Keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Durable anodized aluminum Braille display line spanning pocket to full-width desktop models.'
  },
  {
    id: 'helptech-active-braille-40',
    name: 'Active Braille 40',
    brand: 'Help Tech / Handy Tech',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Automatic Scrolling via Active Tactile Control',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Active Tactile Control & Triple Action Keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Intelligent 40-cell display that detects your reading finger and advances lines automatically.'
  },

  // 13. Papenmeier (Germany)
  {
    id: 'papenmeier-braillex-el-40c',
    name: 'Braillex EL 40c',
    brand: 'Papenmeier',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Signature Easy Access Bar (EAB) Desktop Display',
    connections: ['USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Patented 4-way Easy Access Bar (up/down/left/right)',
    androidCompatibility: 'Android 8 to 17 via USB-OTG',
    description: 'Classic German 40-cell display famed for its single-bar horizontal and vertical navigation.'
  },
  {
    id: 'papenmeier-braillex-live-20',
    name: 'Braillex Live 20',
    brand: 'Papenmeier',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Portable Bluetooth Display with Easy Access Bar',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Compact Easy Access Bar & Perkins keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Lightweight 20-cell Papenmeier companion combining Perkins input with EAB panning.'
  },
  {
    id: 'papenmeier-braillex-live-plus-40',
    name: 'Braillex Live+ 40',
    brand: 'Papenmeier',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: '40-Cell Mobile Display with Perkins & Dual Routing',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Easy Access Bar & dual routing keys',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Rugged 40-cell mobile display designed for high-speed document navigation.'
  },

  // 14. APH / American Printing House
  {
    id: 'aph-chameleon-20',
    name: 'APH Chameleon 20',
    brand: 'APH / American Printing House',
    defaultCells: 20,
    availableCellVariants: [20],
    variantLabel: 'Classroom 20-Cell Smart Braille Display',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Front thumb keys & ergonomic Perkins layout',
    androidCompatibility: 'Android 8 to 17 (Native TalkBack)',
    description: 'Popular educational 20-cell smart braille display built for students and classroom assignments.'
  },
  {
    id: 'aph-monarch-320',
    name: 'APH Monarch (Multi-Line 10×32)',
    brand: 'APH / American Printing House',
    defaultCells: 320,
    availableCellVariants: [320],
    variantLabel: '10 Lines × 32 Cells Dynamic Tactile Graphics & Braille',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Point-and-click tactile matrix, D-pad & Perkins input',
    androidCompatibility: 'Android 12 to 17 (USB-C & Bluetooth)',
    description: 'Groundbreaking 10-line, 32-cell dynamic braille and tactile graphics tablet for textbooks and STEM.'
  },
  {
    id: 'aph-refreshabraille-18',
    name: 'APH Refreshabraille 18',
    brand: 'APH / American Printing House',
    defaultCells: 18,
    availableCellVariants: [18],
    variantLabel: 'Compact 18-Cell Educational Bluetooth Display',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Joystick & dual panning buttons',
    androidCompatibility: 'Android 8 to 17 (BrailleBack & TalkBack)',
    description: 'Compact 18-cell display built for school mobility and introductory Braille instruction.'
  },

  // 15. Metec / Brailletec (Germany)
  {
    id: 'metec-hyperbraille-400',
    name: 'HyperBraille / BrailleDis 7200',
    brand: 'Metec / Brailletec',
    defaultCells: 400,
    availableCellVariants: [400],
    variantLabel: 'Multi-Line Pin Matrix (10 Lines × 40 Cells)',
    connections: ['USB'],
    perkinsInput: false,
    routingKeys: true,
    navControls: 'Touch-sensitive matrix with pan keys',
    androidCompatibility: 'Android 10 to 17 via USB-OTG',
    description: 'High-density German tactile pin matrix capable of rendering full 10-line Braille pages and graphics.'
  },

  // 16. Nattiq Technologies (Middle East / Arabic & Urdu Focus)
  {
    id: 'nattiq-nbraille-40',
    name: 'Nattiq nBraille 40 (Arabic / Urdu Ready)',
    brand: 'Nattiq Technologies',
    defaultCells: 40,
    availableCellVariants: [20, 40],
    variantLabel: 'Localized Arabic & Urdu Compatible HID Display',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual thumb keys & Perkins keyboard',
    androidCompatibility: 'Android 8 to 17 (Native TalkBack & HID)',
    description: 'Regional 20/40-cell refreshable display optimized for Arabic, Urdu, and bilingual transcription.'
  },

  // 17. KGS Corporation (Japan)
  {
    id: 'kgs-braille-memo-smart-40',
    name: 'KGS Braille Memo Smart 40',
    brand: 'KGS Corporation',
    defaultCells: 40,
    availableCellVariants: [40],
    variantLabel: 'Precision Japanese 40-Cell Notetaker & Terminal',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Dual thumb keys & navigation cross pad',
    androidCompatibility: 'Android 8 to 17 (USB & Bluetooth)',
    description: 'Quiet, crisp 40-cell Japanese smart display with reliable piezo actuation.'
  },
  {
    id: 'kgs-braille-memo-pocket-16',
    name: 'KGS Braille Memo Pocket 16',
    brand: 'KGS Corporation',
    defaultCells: 16,
    availableCellVariants: [16],
    variantLabel: 'Ultra-Slim 16-Cell Japanese Pocket Display',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Compact thumb keys & command buttons',
    androidCompatibility: 'Android 8 to 17 (Bluetooth & USB)',
    description: 'Lightweight 16-cell Japanese mobile braille reader with durable aluminum frame.'
  },

  // 18. Standalone Braille Computers & Classic Android Notetakers
  {
    id: 'braillenote-touch-original',
    name: 'BrailleNote Touch 32 / 18 (Original)',
    brand: 'HumanWare',
    defaultCells: 32,
    availableCellVariants: [32, 18],
    variantLabel: 'Android 4.4 / KeySoft TouchBraille Notetaker',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Physical thumb keys & TouchBraille glass gestures',
    androidCompatibility: 'Android 4.4–8 (KeyWeb / Legacy Chrome)',
    description: 'Original BrailleNote Touch with built-in KeySoft and KeyWeb. For best offline install support, open SBraille in Chrome.'
  },
  {
    id: 'elbraille-40',
    name: 'ElBraille 40 / 14 (Windows JAWS Computer)',
    brand: 'Freedom Scientific',
    defaultCells: 40,
    availableCellVariants: [40, 14],
    variantLabel: 'Pocket Windows 10/11 PC with Focus Braille Line & JAWS',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Focus Nav Rockers, Selector Keys & JAWS Windows Shortcuts',
    androidCompatibility: 'Windows 10/11 Standalone (Edge / Chrome PWA)',
    description: 'Dedicated portable Windows computer with an integrated Focus 40 or 14 Braille display and full browser support.'
  },
  {
    id: 'insideone-plus',
    name: 'InsideOne / InsideOne+ Braille Tablet',
    brand: 'InsideVision',
    defaultCells: 32,
    availableCellVariants: [32],
    variantLabel: 'Windows 10/11 Tablet with Machined Glass Braille Keyboard',
    connections: ['Bluetooth', 'USB', 'SD Card'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Capacitive touch-screen Braille keyboard & sliders',
    androidCompatibility: 'Windows 10/11 Standalone (Edge / Chrome PWA)',
    description: 'Full-featured Windows Braille tablet with integrated 32-cell display and tactile etched glass keyboard.'
  },

  // 12. Android System / Generic Standards
  {
    id: 'android-native-talkback',
    name: 'Android 13 to 17 Native Braille Service',
    brand: 'Android Standard / Generic',
    defaultCells: 40,
    availableCellVariants: [14, 20, 32, 40, 80],
    variantLabel: 'Google TalkBack Built-in USB & Bluetooth HID Braille Driver',
    connections: ['Bluetooth', 'Bluetooth LE', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Standard Android system key combinations & braille shortcuts',
    androidCompatibility: 'Android 13, 14, 15, 16, 17 (Built-in)',
    description: 'Modern Android native braille display service built directly into TalkBack without requiring separate app installation.'
  },
  {
    id: 'android-brailleback-legacy',
    name: 'Google BrailleBack (Android 8 to 12)',
    brand: 'Android Standard / Generic',
    defaultCells: 40,
    availableCellVariants: [14, 20, 32, 40, 80],
    variantLabel: 'Google BrailleBack Accessibility Service for Android 8-12',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Standard BrailleBack keyboard chords & pan keys',
    androidCompatibility: 'Android 8.0, 8.1, 9.0, 10, 11, 12',
    description: 'Legacy Google BrailleBack service ensuring complete compatibility with older Android devices.'
  },
  {
    id: 'generic-hid-40',
    name: 'Generic HID Braille Display (40 Cells)',
    brand: 'Android Standard / Generic',
    defaultCells: 40,
    availableCellVariants: [12, 14, 16, 18, 20, 32, 40, 64, 80],
    variantLabel: 'USB-IF Standard Braille HID Specification',
    connections: ['USB', 'Bluetooth'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Standard USB-IF HID Braille Panning and Routing',
    androidCompatibility: 'Android 8 to 17',
    description: 'Standard USB Human Interface Device (HID) braille display compliant with international USB-IF specifications.'
  },
  {
    id: 'custom-display',
    name: 'Custom / Other Refreshable Display',
    brand: 'Android Standard / Generic',
    defaultCells: 40,
    availableCellVariants: [12, 14, 16, 18, 20, 24, 32, 40, 64, 80, 100, 360],
    variantLabel: 'User-Configurable Cell Width and Connection',
    connections: ['Bluetooth', 'USB'],
    perkinsInput: true,
    routingKeys: true,
    navControls: 'Configurable hardware shortcuts',
    androidCompatibility: 'Android 8 to 17',
    description: 'Custom configuration for DIY braille displays, serial embossers, or unlisted models.'
  }
];

export function getBrailleDisplayModel(modelId: string): BrailleDisplayDeviceInfo {
  const found = BRAILLE_DISPLAY_CATALOG.find(d => d.id === modelId);
  return (
    found ||
    BRAILLE_DISPLAY_CATALOG.find(d => d.id === 'braillenote-touch-plus') ||
    BRAILLE_DISPLAY_CATALOG[0]
  );
}

export interface BrailleDisplayGeometry {
  rows: number;
  colsPerRow: number;
  totalCells: number;
  isMultiLine: boolean;
  geometryLabel: string;
}

/**
 * Resolves exact physical row x column cell geometry for any single-line or multi-line
 * Braille display model and cell variant.
 */
export function getBrailleDisplayGeometry(
  model: BrailleDisplayDeviceInfo,
  configuredCells?: number
): BrailleDisplayGeometry {
  const cells = Math.max(4, configuredCells || model.defaultCells || 40);

  if (model.id === 'orbit-slate-520' || (model.id === 'custom-display' && cells === 100)) {
    const rows = 5;
    const colsPerRow = Math.max(10, Math.round(cells / rows));
    return {
      rows,
      colsPerRow,
      totalCells: rows * colsPerRow,
      isMultiLine: true,
      geometryLabel: `${rows}×${colsPerRow} (${rows * colsPerRow} cells)`
    };
  }

  if (model.id === 'canute-360' || (model.id === 'custom-display' && cells === 360)) {
    const rows = 9;
    const colsPerRow = Math.max(20, Math.round(cells / rows));
    return {
      rows,
      colsPerRow,
      totalCells: rows * colsPerRow,
      isMultiLine: true,
      geometryLabel: `${rows}×${colsPerRow} (${rows * colsPerRow} cells)`
    };
  }

  if (model.id === 'dot-pad-320' || model.id === 'aph-monarch-320' || (model.id === 'custom-display' && cells === 320)) {
    const rows = 10;
    const colsPerRow = cells === 300 ? 30 : Math.max(20, Math.round(cells / rows));
    return {
      rows,
      colsPerRow,
      totalCells: rows * colsPerRow,
      isMultiLine: true,
      geometryLabel: `${rows}×${colsPerRow} (${rows * colsPerRow} cells)`
    };
  }

  if (model.id === 'orbit-graphiti-60x40') {
    const rows = 10;
    const colsPerRow = 30;
    return {
      rows,
      colsPerRow,
      totalCells: rows * colsPerRow,
      isMultiLine: true,
      geometryLabel: `${rows}×${colsPerRow} (${rows * colsPerRow} cells)`
    };
  }

  if (model.id === 'metec-hyperbraille-400') {
    const rows = 10;
    const colsPerRow = 40;
    return {
      rows,
      colsPerRow,
      totalCells: rows * colsPerRow,
      isMultiLine: true,
      geometryLabel: `${rows}×${colsPerRow} (${rows * colsPerRow} cells)`
    };
  }

  return {
    rows: 1,
    colsPerRow: cells,
    totalCells: cells,
    isMultiLine: false,
    geometryLabel: `${cells} cells`
  };
}

export interface BrailleDisplayCapabilities {
  supportsTactileGraphics: boolean;
  supportsMultiLine: boolean;
  isWearable: boolean;
  hasBuiltInBrowser: boolean;
  builtInOS?: string;
  browserInstallTip?: string;
  shortcutGuide: {
    panLeft: string;
    panRight: string;
    prevLine: string;
    nextLine: string;
    home: string;
  };
}

/**
 * Returns hardware-specific capabilities and physical shortcut labels tailored to each display brand.
 */
export function getBrailleDisplayCapabilities(model: BrailleDisplayDeviceInfo): BrailleDisplayCapabilities {
  const id = model.id.toLowerCase();
  const brand = model.brand.toLowerCase();
  const isTactileGraphics =
    id === 'dot-pad-320' ||
    id === 'aph-monarch-320' ||
    id === 'orbit-graphiti-60x40' ||
    id === 'metec-hyperbraille-400';
  const isMultiLine = isTactileGraphics || id === 'canute-360' || id === 'orbit-slate-520';
  const isWearable = model.defaultCells <= 8 || id.includes('dot-watch');

  let shortcutGuide = {
    panLeft: 'Left pan key / Alt + Left',
    panRight: 'Right pan key / Alt + Right',
    prevLine: 'Up rocker / P key',
    nextLine: 'Down rocker / N key',
    home: 'Chord + Dots 1-2-3'
  };

  if (brand.includes('freedom scientific')) {
    shortcutGuide = {
      panLeft: 'Left Selector / Left Rocker',
      panRight: 'Right Selector / Right Rocker',
      prevLine: 'Left Bumper / Nav Rocker Up',
      nextLine: 'Right Bumper / Nav Rocker Down',
      home: 'Dots 1-2-3 + Space'
    };
  } else if (brand.includes('humanware')) {
    shortcutGuide = {
      panLeft: 'Thumb Key 2 (Inner Left)',
      panRight: 'Thumb Key 3 (Inner Right)',
      prevLine: 'Thumb Key 1 (Far Left)',
      nextLine: 'Thumb Key 4 (Far Right)',
      home: 'Dots 1-2-3 + Space'
    };
  } else if (brand.includes('orbit')) {
    shortcutGuide = {
      panLeft: 'Left Panning Bar (Upper)',
      panRight: 'Right Panning Bar (Lower)',
      prevLine: 'Left Up + Space',
      nextLine: 'Right Down + Space',
      home: 'Space + Dots 1-2-3'
    };
  } else if (brand.includes('hims')) {
    shortcutGuide = {
      panLeft: 'Left Scroll Down',
      panRight: 'Right Scroll Down',
      prevLine: 'Left Scroll Up',
      nextLine: 'Right Scroll Up',
      home: 'Space + Dots 1-2-3'
    };
  } else if (brand.includes('eurobraille')) {
    shortcutGuide = {
      panLeft: 'Left Joystick Left',
      panRight: 'Right Joystick Right',
      prevLine: 'Joystick Up',
      nextLine: 'Joystick Down',
      home: 'L1 + L2'
    };
  } else if (brand.includes('optelec')) {
    shortcutGuide = {
      panLeft: 'Left Smartpad Left',
      panRight: 'Right Smartpad Right',
      prevLine: 'Left Thumb Key',
      nextLine: 'Right Thumb Key',
      home: 'Home Button'
    };
  } else if (brand.includes('help tech') || brand.includes('handy tech')) {
    shortcutGuide = {
      panLeft: 'B2 / Left Triple Action',
      panRight: 'B5 / Right Triple Action',
      prevLine: 'Triple Action Up',
      nextLine: 'Triple Action Down',
      home: 'Space + Dots 1-2-3'
    };
  } else if (brand.includes('bristol')) {
    shortcutGuide = {
      panLeft: 'Previous Page Button',
      panRight: 'Next Page Button',
      prevLine: 'Forward Line Step',
      nextLine: 'Next 9-Line Block',
      home: 'Menu + 1'
    };
  }

  let hasBuiltInBrowser = false;
  let builtInOS: string | undefined;
  let browserInstallTip: string | undefined;

  if (id === 'braillenote-touch-plus' || id === 'braillenote-touch-original') {
    hasBuiltInBrowser = true;
    builtInOS = id === 'braillenote-touch-original' ? 'Android 4.4 / KeySoft' : 'Android 8.1 / KeySoft';
    browserInstallTip =
      'KeyWeb does not show the automatic Install popup. Open SBraille in Google Chrome on your BrailleNote, open menu (More options / Enter) → "Add to Home screen" or "Install app" so it launches offline from All Applications.';
  } else if (id === 'braille-sense-6' || id === 'braille-sense-6-mini' || id === 'braille-sense-polaris') {
    hasBuiltInBrowser = true;
    builtInOS = id === 'braille-sense-polaris' ? 'Android 5.1 / Polaris' : 'Android 10 / HIMS OS';
    browserInstallTip =
      'Use Google Chrome on your Braille Sense (instead of the built-in viewer), then choose menu → "Install app" or "Add to Home screen" for offline access. Press F1 for home screen.';
  } else if (id === 'elbraille-40' || id === 'insideone-plus') {
    hasBuiltInBrowser = true;
    builtInOS = 'Windows 10 / 11';
    browserInstallTip =
      'Open SBraille in Microsoft Edge or Google Chrome and choose menu → Apps → "Install SBraille" to run offline like a native Windows app alongside JAWS or NVDA.';
  } else if (id === 'aph-monarch-320') {
    hasBuiltInBrowser = true;
    builtInOS = 'Android 12+ / Monarch';
    browserInstallTip =
      'Open SBraille in Chrome or Chromium on Monarch and select menu → "Install app" for offline multi-line reading and tactile diagram export.';
  } else if (id === 'b-note-series') {
    hasBuiltInBrowser = true;
    builtInOS = 'Linux / Eurobraille';
    browserInstallTip =
      'Use the built-in web browser or pair with Chrome/Edge on your phone or PC for full offline installation and live hardware sync.';
  }

  return {
    supportsTactileGraphics: isTactileGraphics,
    supportsMultiLine: isMultiLine,
    isWearable,
    hasBuiltInBrowser,
    builtInOS,
    browserInstallTip,
    shortcutGuide
  };
}

export interface BrailleStripLayout {
  geometry: BrailleDisplayGeometry;
  showNavCells: boolean;
  navLeftCells: number;
  navRightCells: number;
  leftStatusCount: number;
  rightStatusCount: number;
  contentCells: number;
  totalRowCells: number;
}

/**
 * Computes exact per-row cell allocation so that:
 *   leftStatus + contentCells + rightStatus === geometry.colsPerRow
 * Previous Line (P) is placed above the Braille line and Next Line (N) is placed below,
 * giving all hardware cells on the row to Braille dots.
 */
export function getBrailleStripLayout(
  model: BrailleDisplayDeviceInfo,
  config?: Partial<BrailleDisplayConfig>
): BrailleStripLayout {
  const geometry = getBrailleDisplayGeometry(model, config?.cells ?? model.defaultCells);
  const totalRowCells = geometry.colsPerRow;
  const showNavCells = config?.showNavCells !== false;
  const navLeftCells = 0;
  const navRightCells = 0;

  let leftStatusCount = 0;
  let rightStatusCount = 0;
  if (config?.statusCells === 'left-4') leftStatusCount = 4;
  else if (config?.statusCells === 'left-2') leftStatusCount = 2;
  else if (config?.statusCells === 'right-2') rightStatusCount = 2;

  // Ensure at least 4 content cells remain on compact 12/14-cell displays
  const maxStatusBudget = Math.max(0, totalRowCells - navLeftCells - navRightCells - 4);
  if (leftStatusCount + rightStatusCount > maxStatusBudget) {
    if (leftStatusCount > 0) leftStatusCount = Math.min(leftStatusCount, maxStatusBudget);
    if (rightStatusCount > 0) rightStatusCount = Math.min(rightStatusCount, maxStatusBudget);
  }

  const contentCells = Math.max(
    4,
    totalRowCells - navLeftCells - navRightCells - leftStatusCount - rightStatusCount
  );

  return {
    geometry,
    showNavCells,
    navLeftCells,
    navRightCells,
    leftStatusCount,
    rightStatusCount,
    contentCells,
    totalRowCells
  };
}

export interface BrailleDisplayLineItem {
  ascii: string;
  unicode: string;
  print: string;
  pageNumber: number;
  lineInPage: number;
  sourceLineIndex: number;
  isContinuation?: boolean;
}

/**
 * Wraps an ASCII + Unicode Braille line pair to a strict cell width, honoring wordWrap.
 */
function wrapBraillePairToWidth(
  asciiLine: string,
  unicodeLine: string,
  printLine: string,
  maxWidth: number,
  wordWrap: boolean,
  sourceLineIndex: number
): BrailleDisplayLineItem[] {
  const width = Math.max(4, maxWidth);
  const unicodeChars = Array.from(unicodeLine);
  const asciiChars = Array.from(asciiLine);
  const len = Math.max(asciiChars.length, unicodeChars.length);

  if (len === 0) {
    return [{
      ascii: '',
      unicode: '',
      print: printLine,
      pageNumber: 1,
      lineInPage: sourceLineIndex + 1,
      sourceLineIndex,
      isContinuation: false
    }];
  }

  const normalizedAscii = asciiChars.concat(Array(Math.max(0, len - asciiChars.length)).fill(' '));
  const normalizedUnicode = unicodeChars.concat(Array(Math.max(0, len - unicodeChars.length)).fill('⠀'));

  const chunks: Array<{ start: number; end: number }> = [];
  let cursor = 0;

  while (cursor < len) {
    if (len - cursor <= width) {
      chunks.push({ start: cursor, end: len });
      break;
    }

    let splitAt = cursor + width;
    if (wordWrap) {
      // Find last space boundary within [cursor + 1, cursor + width]
      let lastSpace = -1;
      for (let i = cursor + width; i > cursor; i--) {
        const ch = normalizedAscii[i];
        const uch = normalizedUnicode[i];
        if (ch === ' ' || uch === ' ' || uch === '⠀') {
          lastSpace = i;
          break;
        }
      }
      if (lastSpace > cursor) {
        splitAt = lastSpace;
      }
    }

    chunks.push({ start: cursor, end: splitAt });
    cursor = splitAt;
    // Skip single leading space after a word-wrap break
    if (wordWrap && cursor < len && (normalizedAscii[cursor] === ' ' || normalizedUnicode[cursor] === '⠀' || normalizedUnicode[cursor] === ' ')) {
      cursor += 1;
    }
  }

  const printChars = Array.from(printLine);
  return chunks.map((chunk, idx) => {
    const startRatio = len > 0 ? chunk.start / len : 0;
    const endRatio = len > 0 ? chunk.end / len : 1;
    const pStart = Math.floor(startRatio * printChars.length);
    const pEnd = idx === chunks.length - 1 ? printChars.length : Math.ceil(endRatio * printChars.length);
    const printSlice = printChars.slice(pStart, pEnd).join('').trim();

    return {
      ascii: normalizedAscii.slice(chunk.start, chunk.end).join(''),
      unicode: normalizedUnicode.slice(chunk.start, chunk.end).join(''),
      print: chunks.length === 1 ? printLine : (printSlice || printLine),
      pageNumber: 1,
      lineInPage: 1,
      sourceLineIndex,
      isContinuation: idx > 0
    };
  });
}

export interface BuildBrailleDisplayLinesParams {
  source: BrailleDisplaySource;
  bookPages: Array<{
    pageNumber: number;
    lines: string[];
    unicodeLines: string[];
    printLines: string[];
  }>;
  rawAscii: string;
  rawUnicode: string;
  printText: string;
  contentCells: number;
  wordWrap: boolean;
}

/**
 * Builds the ordered line stream shown on the Refreshable Braille Display according to:
 * - 'display-model': wraps Braille lines strictly to the selected Braille display's content cell width.
 * - 'embosser-layout': mirrors the exact lines formatted for embossing pages (margins, headers, footers, page numbers).
 */
export function buildBrailleDisplayLines({
  source,
  bookPages,
  rawAscii,
  rawUnicode,
  printText,
  contentCells,
  wordWrap
}: BuildBrailleDisplayLinesParams): BrailleDisplayLineItem[] {
  if (source === 'embosser-layout') {
    const items: BrailleDisplayLineItem[] = [];
    const safeWidth = Math.max(8, contentCells);
    for (const page of bookPages) {
      const lineCount = Math.max(page.lines.length, page.unicodeLines.length);
      for (let i = 0; i < lineCount; i++) {
        let rawLineAscii = page.lines[i] ?? '';
        let rawLineUnicode = page.unicodeLines[i] ?? '';

        // If an embossed line exceeds the display's contentCells because of leading spaces
        // (such as 32 leading spaces before right-aligned page number #a or 7 left-margin spaces),
        // shift excess leading blank spaces so raised Braille dots are visible without manual panning.
        if (rawLineAscii.length > safeWidth && rawLineAscii.trim().length > 0) {
          const leadMatch = rawLineAscii.match(/^[ \u2800]+/);
          const leadCount = leadMatch ? leadMatch[0].length : 0;
          if (leadCount > 0) {
            const coreAscii = rawLineAscii.slice(leadCount).replace(/[ \u2800]+$/, '');
            const coreUnicode = Array.from(rawLineUnicode).slice(leadCount).join('').replace(/[ \u2800]+$/, '');
            if (coreAscii.length <= safeWidth) {
              const maxLead = Math.max(0, safeWidth - coreAscii.length);
              const keptLead = leadCount > Math.floor(safeWidth * 0.5) ? maxLead : Math.min(2, maxLead);
              rawLineAscii = ' '.repeat(keptLead) + coreAscii;
              rawLineUnicode = '⠀'.repeat(keptLead) + coreUnicode;
            } else {
              const keptLead = Math.min(2, leadCount);
              rawLineAscii = ' '.repeat(keptLead) + coreAscii;
              rawLineUnicode = '⠀'.repeat(keptLead) + coreUnicode;
            }
          }
        }

        items.push({
          ascii: rawLineAscii,
          unicode: rawLineUnicode,
          print: page.printLines[i] ?? '',
          pageNumber: page.pageNumber,
          lineInPage: i + 1,
          sourceLineIndex: items.length
        });
      }
    }
    if (items.length === 0) {
      return [{
        ascii: '',
        unicode: '',
        print: '',
        pageNumber: 1,
        lineInPage: 1,
        sourceLineIndex: 0
      }];
    }
    return items;
  }

  // 'display-model': wrap raw document lines to exact display content cell width
  const rawAsciiLines = rawAscii.split('\n');
  const rawUnicodeLines = rawUnicode.split('\n');
  const rawPrintLines = printText.split('\n');
  const totalRaw = Math.max(rawAsciiLines.length, rawUnicodeLines.length, 1);

  const items: BrailleDisplayLineItem[] = [];
  for (let i = 0; i < totalRaw; i++) {
    const wrapped = wrapBraillePairToWidth(
      rawAsciiLines[i] ?? '',
      rawUnicodeLines[i] ?? '',
      rawPrintLines[i] ?? '',
      contentCells,
      wordWrap,
      i
    );
    items.push(...wrapped);
  }

  return items.map((item, idx) => ({
    ...item,
    lineInPage: idx + 1
  }));
}

