/**
 * SBraille v1.0 - Enhanced Low-Vision & Blind Accessibility Display System
 * Provides 4 clinical WCAG AAA high-contrast color schemes (defaulting to Pitch-Black
 * Dots on Crisp White Background), system-wide UI text magnification (100% / 115% / 130%),
 * and extra-bold high-visibility outlines for blind and low-vision readers.
 */

export type VisionThemeId =
  | 'high-contrast-light'
  | 'black-yellow'
  | 'navy-yellow'
  | 'high-contrast-dark';

export type TextScaleId = 'normal' | 'large' | 'xlarge';

export interface VisionThemeMeta {
  id: VisionThemeId;
  label: string;
  shortLabel: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
}

export interface TextScaleMeta {
  id: TextScaleId;
  label: string;
  shortLabel: string;
  percentLabel: string;
  description: string;
}

export const VISION_THEMES: VisionThemeMeta[] = [
  {
    id: 'high-contrast-light',
    label: 'Black on White (Default — Best for Low Vision)',
    shortLabel: 'Black/White',
    description: 'Pure pitch-black Braille dots and crisp black ink on clean white surfaces (21:1 contrast).',
    swatchBg: '#FFFFFF',
    swatchAccent: '#000000'
  },
  {
    id: 'black-yellow',
    label: 'Yellow on Pure Black (21:1 Dark Contrast)',
    shortLabel: 'Yellow/Black',
    description: 'Pure black surfaces with vivid electric yellow Braille dots, borders, and icons for glare sensitivity.',
    swatchBg: '#000000',
    swatchAccent: '#FFFF00'
  },
  {
    id: 'navy-yellow',
    label: 'Yellow on Deep Navy (Glare-Reduced)',
    shortLabel: 'Yellow/Navy',
    description: 'Deep navy blue canvas with bright yellow Braille dots and white text, ideal for macular sensitivity.',
    swatchBg: '#061533',
    swatchAccent: '#FFE600'
  },
  {
    id: 'high-contrast-dark',
    label: 'Gold on Dark Slate (Night Reading)',
    shortLabel: 'Dark Gold',
    description: 'Deep dark slate surfaces with crisp white text and warm gold Braille dots for low-light comfort.',
    swatchBg: '#090D16',
    swatchAccent: '#FBBF24'
  }
];

export const TEXT_SCALES: TextScaleMeta[] = [
  { id: 'normal', label: 'Standard Size (100%)', shortLabel: '100%', percentLabel: '100%', description: 'Crisp baseline text and large 48px touch controls.' },
  { id: 'large', label: 'Large Low-Vision (115%)', shortLabel: '115%', percentLabel: '115%', description: 'Enlarged buttons, menus, and labels across every page.' },
  { id: 'xlarge', label: 'Extra-Large Low-Vision (130%)', shortLabel: '130%', percentLabel: '130%', description: 'Maximum readability for close-up low-vision use.' }
];

const THEME_STORAGE_KEY = 'sbraille_vision_theme_v2';
const TEXT_SCALE_STORAGE_KEY = 'sbraille_text_scale';
const BOLD_OUTLINES_STORAGE_KEY = 'sbraille_bold_outlines';

export function getSavedVisionTheme(): VisionThemeId {
  if (typeof window === 'undefined') return 'high-contrast-light';
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (
    saved === 'high-contrast-light' ||
    saved === 'black-yellow' ||
    saved === 'navy-yellow' ||
    saved === 'high-contrast-dark'
  ) {
    return saved;
  }
  return 'high-contrast-light';
}

export function applyVisionTheme(theme: VisionThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-vision-theme', theme);
  if (typeof window !== 'undefined') {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }
}

export function getNextVisionTheme(current: VisionThemeId): VisionThemeId {
  const order: VisionThemeId[] = [
    'high-contrast-light',
    'black-yellow',
    'navy-yellow',
    'high-contrast-dark'
  ];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function getVisionThemeMeta(id: VisionThemeId): VisionThemeMeta {
  return VISION_THEMES.find(t => t.id === id) || VISION_THEMES[0];
}

export function getSavedTextScale(): TextScaleId {
  if (typeof window === 'undefined') return 'normal';
  const saved = localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
  if (saved === 'normal' || saved === 'large' || saved === 'xlarge') {
    return saved;
  }
  return 'normal';
}

export function applyTextScale(scale: TextScaleId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-text-scale', scale);
  if (typeof window !== 'undefined') {
    localStorage.setItem(TEXT_SCALE_STORAGE_KEY, scale);
  }
}

export function getNextTextScale(current: TextScaleId): TextScaleId {
  const order: TextScaleId[] = ['normal', 'large', 'xlarge'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function getTextScaleMeta(id: TextScaleId): TextScaleMeta {
  return TEXT_SCALES.find(s => s.id === id) || TEXT_SCALES[0];
}

export function getSavedBoldOutlines(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(BOLD_OUTLINES_STORAGE_KEY);
  if (saved === 'false') return false;
  return true;
}

export function applyBoldOutlines(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-bold-outlines', enabled ? 'true' : 'false');
  if (typeof window !== 'undefined') {
    localStorage.setItem(BOLD_OUTLINES_STORAGE_KEY, String(enabled));
  }
}
