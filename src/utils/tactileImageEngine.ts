/**
 * SBraille — Client-Side Tactile Image Engine
 * Converts JPG/PNG/WebP/BMP photos & diagrams into:
 *   1. 6-Dot BRF/ASCII-safe Braille tactile blocks (universal embosser compatible)
 *   2. 8-Dot Unicode Braille graphics (high-detail display / graphics embosser)
 *   3. Crisp Vector SVG & High-DPI PNG raised-dot sheets (PIAF, Zyfuse, Swell Paper, Tiger)
 * Runs 100% locally in the browser (offline-capable, zero uploads).
 */

import { maskToAsciiChar } from './brailleCore';

export type TactileConversionMode =
  | 'edges'
  | 'floyd-steinberg'
  | 'atkinson'
  | 'threshold'
  | 'bayer';

export type TactileDotResolution = '6dot' | '8dot';

export interface TactileConversionOptions {
  widthCells: number;
  heightLines?: number;
  lockAspectRatio: boolean;
  mode: TactileConversionMode;
  resolution: TactileDotResolution;
  threshold: number;       // 10 - 245
  brightness: number;      // -100 to +100
  contrast: number;        // -100 to +100
  edgeStrength: number;    // 0.4 - 3.0 (used in 'edges' mode)
  invert: boolean;
  addBorder: boolean;
  caption?: string;
}

export interface TactileConversionResult {
  unicodeLines: string[];
  asciiLines: string[];
  unicodeText: string;
  asciiText: string;
  widthCells: number;
  heightLines: number;
  dotWidth: number;
  dotHeight: number;
  /** 1 = raised dot, 0 = flat paper, row-major [y * dotWidth + x] */
  dotMatrix: Uint8Array;
  /** Grayscale processed pixels (0..255), row-major [y * dotWidth + x] */
  grayscalePixels: Uint8Array;
  filledDotCount: number;
  dotDensityPct: number;
  resolution: TactileDotResolution;
  mode: TactileConversionMode;
}

export const TACTILE_MODE_INFO: Record<
  TactileConversionMode,
  { label: string; shortDesc: string; bestFor: string }
> = {
  edges: {
    label: 'Outline / Edges',
    shortDesc: 'Traces bold shapes and clear borders.',
    bestFor: 'Diagrams, maps, charts & shapes'
  },
  'floyd-steinberg': {
    label: 'Smooth Shading',
    shortDesc: 'Soft dot density gradients.',
    bestFor: 'Photos, portraits & landscapes'
  },
  atkinson: {
    label: 'Crisp Dither',
    shortDesc: 'High-contrast vintage dot pattern.',
    bestFor: 'Sketches, icons & illustrations'
  },
  threshold: {
    label: 'Solid Black / White',
    shortDesc: 'Simple raised shapes with no shading.',
    bestFor: 'Logos, bold symbols & silhouettes'
  },
  bayer: {
    label: 'Halftone Pattern',
    shortDesc: 'Even, repeatable tactile texture.',
    bestFor: 'Geometric art & shaded graphs'
  }
};

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

export const DEFAULT_TACTILE_OPTIONS: TactileConversionOptions = {
  widthCells: 30,
  lockAspectRatio: true,
  mode: 'edges',
  resolution: '6dot',
  threshold: 115,
  brightness: 0,
  contrast: 20,
  edgeStrength: 1.4,
  invert: false,
  addBorder: false,
  caption: ''
};

/**
 * Physical cell height / width ratio in standard Braille (~6.0mm × 10.0mm => 0.60).
 */
export const BRAILLE_CELL_ASPECT_FACTOR = 0.6;

export function computeAutoHeightLines(
  naturalWidth: number,
  naturalHeight: number,
  widthCells: number
): number {
  if (!naturalWidth || !naturalHeight) return Math.max(4, Math.round(widthCells * 0.55));
  const raw = Math.round((naturalHeight / naturalWidth) * widthCells * BRAILLE_CELL_ASPECT_FACTOR);
  return Math.max(3, Math.min(40, raw));
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file. Please try a JPG, PNG, WebP, or BMP image.'));
    img.src = src;
  });
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Converts an HTMLImageElement into tactile dot matrices, 6-dot ASCII BRF, and Unicode Braille strings.
 */
export function convertImageToTactile(
  img: HTMLImageElement,
  options: TactileConversionOptions
): TactileConversionResult {
  const widthCells = Math.max(6, Math.min(55, Math.round(options.widthCells)));
  const contentCellsW = options.addBorder ? Math.max(4, widthCells - 2) : widthCells;

  const autoLines = computeAutoHeightLines(img.naturalWidth || img.width, img.naturalHeight || img.height, contentCellsW);
  const rawHeightLines = options.lockAspectRatio
    ? autoLines
    : Math.max(3, Math.min(40, Math.round(options.heightLines || autoLines)));

  const heightLines = options.addBorder ? Math.min(42, rawHeightLines + 2) : rawHeightLines;
  const contentLinesH = options.addBorder ? Math.max(2, heightLines - 2) : heightLines;

  const dotsPerCol = 2;
  const dotsPerRow = options.resolution === '8dot' ? 4 : 3;

  const innerDotW = contentCellsW * dotsPerCol;
  const innerDotH = contentLinesH * dotsPerRow;
  const dotWidth = widthCells * dotsPerCol;
  const dotHeight = heightLines * dotsPerRow;

  // Draw image onto an offscreen canvas at exact dot resolution with white background (for transparent PNGs)
  const canvas = document.createElement('canvas');
  canvas.width = innerDotW;
  canvas.height = innerDotH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, innerDotW, innerDotH);
  ctx.drawImage(img, 0, 0, innerDotW, innerDotH);

  const imgData = ctx.getImageData(0, 0, innerDotW, innerDotH).data;
  const innerGray = new Float32Array(innerDotW * innerDotH);

  // Brightness & contrast adjustment factor
  const cFactor = (259 * (options.contrast + 255)) / (255 * (259 - options.contrast));
  const bright = options.brightness * 1.6;

  for (let i = 0; i < innerDotW * innerDotH; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    let lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lum = cFactor * (lum - 128) + 128 + bright;
    innerGray[i] = clampByte(lum);
  }

  const innerDots = new Uint8Array(innerDotW * innerDotH);

  if (options.mode === 'edges') {
    // 3×3 Sobel gradient edge detector — produces crisp raised outlines for diagrams & maps
    const strength = Math.max(0.3, Math.min(3.5, options.edgeStrength));
    const thr = Math.max(15, Math.min(245, options.threshold));
    for (let y = 0; y < innerDotH; y++) {
      for (let x = 0; x < innerDotW; x++) {
        const xm = Math.max(0, x - 1);
        const xp = Math.min(innerDotW - 1, x + 1);
        const ym = Math.max(0, y - 1);
        const yp = Math.min(innerDotH - 1, y + 1);

        const tl = innerGray[ym * innerDotW + xm];
        const tc = innerGray[ym * innerDotW + x];
        const tr = innerGray[ym * innerDotW + xp];
        const ml = innerGray[y * innerDotW + xm];
        const mr = innerGray[y * innerDotW + xp];
        const bl = innerGray[yp * innerDotW + xm];
        const bc = innerGray[yp * innerDotW + x];
        const br = innerGray[yp * innerDotW + xp];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.min(255, Math.hypot(gx, gy) * 0.36 * strength);
        // Dark ink edges raised
        innerDots[y * innerDotW + x] = mag >= thr ? 1 : 0;
      }
    }
  } else if (options.mode === 'threshold') {
    const thr = options.threshold;
    for (let i = 0; i < innerGray.length; i++) {
      // Darker regions become raised dots
      innerDots[i] = innerGray[i] < thr ? 1 : 0;
    }
  } else if (options.mode === 'bayer') {
    for (let y = 0; y < innerDotH; y++) {
      for (let x = 0; x < innerDotW; x++) {
        const bayerVal = (BAYER_4X4[y % 4][x % 4] / 16) * 255;
        const shift = options.threshold - 128;
        innerDots[y * innerDotW + x] = innerGray[y * innerDotW + x] - shift < bayerVal ? 1 : 0;
      }
    }
  } else if (options.mode === 'floyd-steinberg') {
    const work = new Float32Array(innerGray);
    const thr = options.threshold;
    for (let y = 0; y < innerDotH; y++) {
      for (let x = 0; x < innerDotW; x++) {
        const idx = y * innerDotW + x;
        const oldVal = work[idx];
        const newVal = oldVal < thr ? 0 : 255;
        const err = oldVal - newVal;
        innerDots[idx] = newVal === 0 ? 1 : 0;

        if (x + 1 < innerDotW) work[idx + 1] += err * (7 / 16);
        if (y + 1 < innerDotH) {
          if (x > 0) work[(y + 1) * innerDotW + (x - 1)] += err * (3 / 16);
          work[(y + 1) * innerDotW + x] += err * (5 / 16);
          if (x + 1 < innerDotW) work[(y + 1) * innerDotW + (x + 1)] += err * (1 / 16);
        }
      }
    }
  } else {
    // Atkinson dithering (cleaner light areas for tactile clarity)
    const work = new Float32Array(innerGray);
    const thr = options.threshold;
    for (let y = 0; y < innerDotH; y++) {
      for (let x = 0; x < innerDotW; x++) {
        const idx = y * innerDotW + x;
        const oldVal = work[idx];
        const newVal = oldVal < thr ? 0 : 255;
        const err = (oldVal - newVal) / 8;
        innerDots[idx] = newVal === 0 ? 1 : 0;

        if (x + 1 < innerDotW) work[idx + 1] += err;
        if (x + 2 < innerDotW) work[idx + 2] += err;
        if (y + 1 < innerDotH) {
          if (x > 0) work[(y + 1) * innerDotW + (x - 1)] += err;
          work[(y + 1) * innerDotW + x] += err;
          if (x + 1 < innerDotW) work[(y + 1) * innerDotW + (x + 1)] += err;
        }
        if (y + 2 < innerDotH) {
          work[(y + 2) * innerDotW + x] += err;
        }
      }
    }
  }

  if (options.invert) {
    for (let i = 0; i < innerDots.length; i++) {
      innerDots[i] = innerDots[i] ? 0 : 1;
    }
  }

  // Embed inside full dot matrix (adding crisp single-dot tactile border if requested)
  const dotMatrix = new Uint8Array(dotWidth * dotHeight);
  const grayscalePixels = new Uint8Array(dotWidth * dotHeight);
  grayscalePixels.fill(255);

  const offsetX = options.addBorder ? dotsPerCol : 0;
  const offsetY = options.addBorder ? dotsPerRow : 0;

  for (let y = 0; y < innerDotH; y++) {
    for (let x = 0; x < innerDotW; x++) {
      const dstIdx = (y + offsetY) * dotWidth + (x + offsetX);
      dotMatrix[dstIdx] = innerDots[y * innerDotW + x];
      grayscalePixels[dstIdx] = clampByte(innerGray[y * innerDotW + x]);
    }
  }

  if (options.addBorder) {
    for (let x = 0; x < dotWidth; x++) {
      dotMatrix[x] = 1;
      dotMatrix[(dotHeight - 1) * dotWidth + x] = 1;
    }
    for (let y = 0; y < dotHeight; y++) {
      dotMatrix[y * dotWidth] = 1;
      dotMatrix[y * dotWidth + (dotWidth - 1)] = 1;
    }
  }

  // Pack dots into Braille Unicode & 6-dot ASCII BRF
  const unicodeLines: string[] = [];
  const asciiLines: string[] = [];
  let filledDotCount = 0;

  for (let cellY = 0; cellY < heightLines; cellY++) {
    let uLine = '';
    let aLine = '';
    const baseY = cellY * dotsPerRow;

    for (let cellX = 0; cellX < widthCells; cellX++) {
      const baseX = cellX * dotsPerCol;
      let mask = 0;

      const d1 = dotMatrix[baseY * dotWidth + baseX];
      const d4 = dotMatrix[baseY * dotWidth + baseX + 1];
      const d2 = dotMatrix[(baseY + 1) * dotWidth + baseX];
      const d5 = dotMatrix[(baseY + 1) * dotWidth + baseX + 1];
      const d3 = dotMatrix[(baseY + 2) * dotWidth + baseX];
      const d6 = dotMatrix[(baseY + 2) * dotWidth + baseX + 1];

      if (d1) { mask |= 0x01; filledDotCount++; }
      if (d2) { mask |= 0x02; filledDotCount++; }
      if (d3) { mask |= 0x04; filledDotCount++; }
      if (d4) { mask |= 0x08; filledDotCount++; }
      if (d5) { mask |= 0x10; filledDotCount++; }
      if (d6) { mask |= 0x20; filledDotCount++; }

      if (options.resolution === '8dot') {
        const d7 = dotMatrix[(baseY + 3) * dotWidth + baseX];
        const d8 = dotMatrix[(baseY + 3) * dotWidth + baseX + 1];
        if (d7) { mask |= 0x40; filledDotCount++; }
        if (d8) { mask |= 0x80; filledDotCount++; }
      }

      uLine += String.fromCharCode(0x2800 + mask);
      // ASCII BRF representation is strictly 6-dot (dots 1–6)
      aLine += maskToAsciiChar(mask & 0x3f);
    }

    unicodeLines.push(uLine);
    asciiLines.push(aLine);
  }

  const totalPossibleDots = dotWidth * dotHeight;
  const dotDensityPct = totalPossibleDots > 0 ? Math.round((filledDotCount / totalPossibleDots) * 100) : 0;

  return {
    unicodeLines,
    asciiLines,
    unicodeText: unicodeLines.join('\n'),
    asciiText: asciiLines.join('\n'),
    widthCells,
    heightLines,
    dotWidth,
    dotHeight,
    dotMatrix,
    grayscalePixels,
    filledDotCount,
    dotDensityPct,
    resolution: options.resolution,
    mode: options.mode
  };
}

/**
 * Renders a crisp visual embossed-dot simulation on an HTML canvas (paper texture + raised shadows).
 */
export function renderTactilePreviewCanvas(
  canvas: HTMLCanvasElement,
  result: TactileConversionResult,
  style: 'dark' | 'paper' = 'paper'
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dotsPerRow = result.resolution === '8dot' ? 4 : 3;
  const pitchX = 7;
  const pitchY = 7;
  const cellGapX = 4;
  const cellGapY = 6;
  const pad = 18;

  const totalW =
    pad * 2 +
    result.widthCells * (pitchX + cellGapX) +
    (result.widthCells - 1) * 0;
  const totalH =
    pad * 2 +
    result.heightLines * ((dotsPerRow - 1) * pitchY + cellGapY + 2);

  canvas.width = Math.max(240, Math.round(totalW));
  canvas.height = Math.max(120, Math.round(totalH));

  ctx.fillStyle = style === 'paper' ? '#faf8f2' : '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle cell grid guides for sighted proofreading
  ctx.strokeStyle = style === 'paper' ? 'rgba(148, 163, 184, 0.25)' : 'rgba(71, 85, 105, 0.22)';
  ctx.lineWidth = 0.75;

  const dotR = 2.4;
  for (let cy = 0; cy < result.heightLines; cy++) {
    const rowTop = pad + cy * ((dotsPerRow - 1) * pitchY + cellGapY + 2);
    for (let cx = 0; cx < result.widthCells; cx++) {
      const colLeft = pad + cx * (pitchX + cellGapX);

      for (let dy = 0; dy < dotsPerRow; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const isRaised = result.dotMatrix[(cy * dotsPerRow + dy) * result.dotWidth + (cx * 2 + dx)] === 1;
          const x = colLeft + dx * pitchX + 1.5;
          const y = rowTop + dy * pitchY + 2;

          if (isRaised) {
            // Soft emboss shadow for tactile depth perception
            ctx.beginPath();
            ctx.arc(x + 0.6, y + 0.8, dotR + 0.3, 0, Math.PI * 2);
            ctx.fillStyle = style === 'paper' ? 'rgba(15, 23, 42, 0.22)' : 'rgba(0, 0, 0, 0.45)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
            ctx.fillStyle = style === 'paper' ? '#0f172a' : '#f59e0b';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(x - 0.65, y - 0.65, dotR * 0.32, 0, Math.PI * 2);
            ctx.fillStyle = style === 'paper' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.55)';
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(x, y, 0.65, 0, Math.PI * 2);
            ctx.fillStyle = style === 'paper' ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.16)';
            ctx.fill();
          }
        }
      }
    }
  }
}

/**
 * Generates a print-ready Vector SVG tailored for swell paper (PIAF/Zyfuse) and Tiger tactile printers.
 * Uses true millimeter units matching standard Braille dot spacing (2.4mm dot pitch, 6.2mm cell pitch, 10.2mm line pitch).
 */
export function exportTactileSvg(
  result: TactileConversionResult,
  caption?: string
): string {
  const dotsPerRow = result.resolution === '8dot' ? 4 : 3;
  const dotPitchMm = 2.4;
  const cellStepXMm = 6.2;
  const lineStepYMm = dotsPerRow === 4 ? 12.2 : 10.2;
  const marginMm = 8;
  const captionSpaceMm = caption && caption.trim() ? 8 : 0;

  const widthMm = marginMm * 2 + result.widthCells * cellStepXMm;
  const heightMm = marginMm * 2 + result.heightLines * lineStepYMm + captionSpaceMm;
  const dotRadiusMm = 0.78;

  const circles: string[] = [];
  for (let cy = 0; cy < result.heightLines; cy++) {
    const rowTop = marginMm + captionSpaceMm + cy * lineStepYMm;
    for (let cx = 0; cx < result.widthCells; cx++) {
      const colLeft = marginMm + cx * cellStepXMm;
      for (let dy = 0; dy < dotsPerRow; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          if (result.dotMatrix[(cy * dotsPerRow + dy) * result.dotWidth + (cx * 2 + dx)] === 1) {
            const x = (colLeft + dx * dotPitchMm + 1.0).toFixed(2);
            const y = (rowTop + dy * dotPitchMm + 1.0).toFixed(2);
            circles.push(`<circle cx="${x}" cy="${y}" r="${dotRadiusMm}" fill="#000000"/>`);
          }
        }
      }
    }
  }

  const safeCaption = (caption || '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm.toFixed(1)}mm" height="${heightMm.toFixed(1)}mm" viewBox="0 0 ${widthMm.toFixed(1)} ${heightMm.toFixed(1)}">`,
    safeCaption ? `  <title>${safeCaption}</title>` : '',
    `  <rect width="100%" height="100%" fill="#ffffff"/>`,
    safeCaption
      ? `  <text x="${marginMm}" y="${marginMm + 3.5}" font-family="Arial, sans-serif" font-size="4.2" font-weight="bold" fill="#000000">${safeCaption}</text>`
      : '',
    `  <g id="tactile-dots">`,
    ...circles.map((c) => `    ${c}`),
    `  </g>`,
    `</svg>`
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Generates a high-DPI PNG data URL suitable for thermal swell paper (black dots on crisp white sheet).
 */
export function exportTactilePngDataUrl(result: TactileConversionResult, caption?: string): string {
  const dotsPerRow = result.resolution === '8dot' ? 4 : 3;
  const scale = 2.2;
  const dotPitch = 9 * scale;
  const cellStepX = 23 * scale;
  const lineStepY = (dotsPerRow === 4 ? 44 : 37) * scale;
  const pad = 28 * scale;
  const captionPad = caption && caption.trim() ? 32 * scale : 0;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(pad * 2 + result.widthCells * cellStepX);
  canvas.height = Math.round(pad * 2 + result.heightLines * lineStepY + captionPad);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (caption && caption.trim()) {
    ctx.fillStyle = '#000000';
    ctx.font = `bold ${Math.round(16 * scale)}px Arial, sans-serif`;
    ctx.fillText(caption.trim(), pad, pad + 12 * scale);
  }

  ctx.fillStyle = '#000000';
  const r = 3.0 * scale;
  for (let cy = 0; cy < result.heightLines; cy++) {
    const rowTop = pad + captionPad + cy * lineStepY;
    for (let cx = 0; cx < result.widthCells; cx++) {
      const colLeft = pad + cx * cellStepX;
      for (let dy = 0; dy < dotsPerRow; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          if (result.dotMatrix[(cy * dotsPerRow + dy) * result.dotWidth + (cx * 2 + dx)] === 1) {
            ctx.beginPath();
            ctx.arc(colLeft + dx * dotPitch + 4 * scale, rowTop + dy * dotPitch + 4 * scale, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  return canvas.toDataURL('image/png');
}

export type TactileTargetDevicePreset =
  | 'index-v5'
  | 'viewplus-tiger'
  | 'braillo'
  | 'swell-paper'
  | 'braille-display'
  | 'universal-brf';

export type TactileBookPlacement = 'inline' | 'full-page' | 'end';

export interface TactileDevicePresetInfo {
  id: TactileTargetDevicePreset;
  label: string;
  description: string;
  recommendedResolution: TactileDotResolution;
  recommendedMode: TactileConversionMode;
  recommendedWidthCells: number;
  maxWidthCells: number;
}

export const TACTILE_DEVICE_PRESETS: TactileDevicePresetInfo[] = [
  {
    id: 'index-v5',
    label: 'Index V5 (FanFold-D / Everest-D / Basic-D / BrailleBox)',
    description: 'Optimized 6-dot tactile outlines with standard 5mm spacing for Index V5 embossers.',
    recommendedResolution: '6dot',
    recommendedMode: 'edges',
    recommendedWidthCells: 34,
    maxWidthCells: 42
  },
  {
    id: 'viewplus-tiger',
    label: 'ViewPlus Tiger / Columbia / Delta',
    description: 'High-detail 8-dot graphics tuned for Tiger embossers and dot-plus printers.',
    recommendedResolution: '8dot',
    recommendedMode: 'floyd-steinberg',
    recommendedWidthCells: 36,
    maxWidthCells: 44
  },
  {
    id: 'braillo',
    label: 'Braillo Interpoint Press (200 / 300 / 400 / 600)',
    description: 'Bold 6-dot single-pass outlines engineered for high-speed tractor-fed presses.',
    recommendedResolution: '6dot',
    recommendedMode: 'edges',
    recommendedWidthCells: 34,
    maxWidthCells: 42
  },
  {
    id: 'swell-paper',
    label: 'Swell Paper / PIAF / Zyfuse (Vector SVG)',
    description: 'Crisp high-contrast raised outlines for thermal swell-paper heaters.',
    recommendedResolution: '6dot',
    recommendedMode: 'edges',
    recommendedWidthCells: 32,
    maxWidthCells: 42
  },
  {
    id: 'braille-display',
    label: 'Refreshable Braille Display (Dot Pad / Monarch / Canute / 32–40 Cell)',
    description: 'High-detail 8-dot Unicode graphic sized cleanly for refreshable tactile & Braille displays.',
    recommendedResolution: '8dot',
    recommendedMode: 'edges',
    recommendedWidthCells: 28,
    maxWidthCells: 32
  },
  {
    id: 'universal-brf',
    label: 'Universal 6-Dot BRF (All Embossers)',
    description: 'Safe 6-dot ASCII-compatible block that opens in every Braille embosser & editor.',
    recommendedResolution: '6dot',
    recommendedMode: 'edges',
    recommendedWidthCells: 30,
    maxWidthCells: 40
  }
];

export function countExistingTactileFigures(text: string): number {
  if (!text) return 0;
  const matches = text.match(/\[(?:Figure\s+\d+|Tactile Image)\s*:/gi);
  return matches ? matches.length : 0;
}

/**
 * Formats the converted tactile graphic ready for insertion directly inside an SBraille document.
 */
export function formatTactileForDocument(
  result: TactileConversionResult,
  options: {
    format: 'unicode' | 'ascii';
    caption?: string;
    figureNumber?: number;
    includeCaption?: boolean;
    placement?: TactileBookPlacement;
  }
): string {
  const body = options.format === 'ascii' ? result.asciiText : result.unicodeText;
  const trimmedCaption = (options.caption || '').trim();
  const shouldCaption = options.includeCaption !== false;
  const label = shouldCaption
    ? options.figureNumber && options.figureNumber > 0
      ? `[Figure ${options.figureNumber}: ${trimmedCaption || 'Tactile Diagram'}]`
      : trimmedCaption
      ? `[Tactile Image: ${trimmedCaption}]`
      : '[Tactile Image]'
    : '';
  const inner = label ? `${label}\n${body}` : body;
  if (options.placement === 'full-page') {
    return `\f\n${inner}\n\f\n`;
  }
  return `\n${inner}\n`;
}

/**
 * Built-in clean geometric sample diagrams (offline SVG data URLs) so users can try tactile conversion immediately.
 */
export function createSampleDiagramDataUrl(kind: 'shapes' | 'chart' | 'star'): string {
  let svg = '';
  if (kind === 'shapes') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240">
      <rect width="420" height="240" fill="#ffffff"/>
      <circle cx="95" cy="120" r="62" fill="none" stroke="#000000" stroke-width="10"/>
      <rect x="180" y="58" width="110" height="124" fill="none" stroke="#000000" stroke-width="10"/>
      <polygon points="355,58 402,182 308,182" fill="none" stroke="#000000" stroke-width="10" stroke-linejoin="round"/>
    </svg>`;
  } else if (kind === 'chart') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240">
      <rect width="420" height="240" fill="#ffffff"/>
      <line x1="45" y1="28" x2="45" y2="205" stroke="#000000" stroke-width="8"/>
      <line x1="45" y1="205" x2="390" y2="205" stroke="#000000" stroke-width="8"/>
      <rect x="80" y="135" width="48" height="70" fill="#000000"/>
      <rect x="155" y="90" width="48" height="115" fill="#000000"/>
      <rect x="230" y="50" width="48" height="155" fill="#000000"/>
      <rect x="305" y="110" width="48" height="95" fill="#000000"/>
    </svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240">
      <rect width="420" height="240" fill="#ffffff"/>
      <polygon points="210,20 242,92 320,96 258,144 278,220 210,176 142,220 162,144 100,96 178,92" fill="none" stroke="#000000" stroke-width="10" stroke-linejoin="round"/>
    </svg>`;
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
