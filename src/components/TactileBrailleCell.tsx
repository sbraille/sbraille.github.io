import React from 'react';
import { asciiCharToMask, maskToDotList } from '../utils/brailleCore';

import type { BrailleCursorType } from '../utils/brailleDisplayCatalog';

interface TactileBrailleCellProps {
  /** Single ASCII Braille char, Unicode Braille char (U+2800..U+28FF), or space */
  char?: string;
  /** Optional explicit dot mask (overrides char if supplied) */
  mask?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  highContrast?: boolean;
  /** Shows cursor indicator according to cursorType */
  isCursor?: boolean;
  cursorType?: BrailleCursorType;
  /** Accent color for raised pins (default amber; sky/emerald for p/n control cells) */
  accent?: 'amber' | 'sky' | 'emerald';
  /** Show faint Braille ASCII or dot label beneath cell */
  subLabel?: string;
}

const SIZE_MAP = {
  xs: { w: 16, h: 24, rRaised: 2.2, rEmpty: 1.4 },
  sm: { w: 20, h: 30, rRaised: 2.9, rEmpty: 1.7 },
  md: { w: 28, h: 42, rRaised: 3.8, rEmpty: 2.2 },
  lg: { w: 46, h: 68, rRaised: 6.2, rEmpty: 3.5 },
};

/**
 * Vector Tactile Braille Cell (6-dot & 8-dot capable)
 * Guarantees crisp visibility of raised dots vs empty dot sockets on every touchscreen,
 * independent of OS Braille font coverage.
 */
export const TactileBrailleCell: React.FC<TactileBrailleCellProps> = ({
  char = ' ',
  mask,
  size = 'sm',
  highContrast = false,
  isCursor = false,
  cursorType = 'dots78-blink',
  accent = 'amber',
  subLabel,
}) => {
  const effectiveMask = mask !== undefined ? mask : asciiCharToMask(char);
  const dots = maskToDotList(effectiveMask);
  const activeSet = new Set(dots);
  const showEight =
    activeSet.has(7) ||
    activeSet.has(8) ||
    (isCursor && cursorType !== 'none');

  const dims = SIZE_MAP[size];
  const palette =
    accent === 'sky'
      ? {
          raisedFill: 'var(--braille-pin-sky, #075985)',
          raisedStroke: 'var(--braille-pin-sky, #075985)',
        }
      : accent === 'emerald'
      ? {
          raisedFill: 'var(--braille-pin-emerald, #065F46)',
          raisedStroke: 'var(--braille-pin-emerald, #065F46)',
        }
      : {
          raisedFill: highContrast ? 'var(--braille-pin-raised, #000000)' : 'var(--braille-pin-raised, #000000)',
          raisedStroke: 'var(--braille-pin-raised-stroke, #000000)',
        };

  const emptyFill = 'var(--braille-pin-empty, #FFFFFF)';
  const emptyStroke = 'var(--braille-pin-empty-stroke, #94A3B8)';

  // Coordinates in fixed viewBox 0 0 28 42 (or 0 0 28 52 if 8-dot)
  const vbHeight = showEight ? 52 : 42;
  const displayHeight = showEight ? Math.round(dims.h * 1.18) : dims.h;

  const pinPositions: Array<{ dot: number; cx: number; cy: number }> = [
    { dot: 1, cx: 8, cy: 8 },
    { dot: 4, cx: 20, cy: 8 },
    { dot: 2, cx: 8, cy: 20 },
    { dot: 5, cx: 20, cy: 20 },
    { dot: 3, cx: 8, cy: 32 },
    { dot: 6, cx: 20, cy: 32 },
  ];

  const renderCursorDot7 =
    isCursor && (cursorType === 'dots78-blink' || cursorType === 'dots78-solid');
  const renderCursorDot8 =
    isCursor &&
    (cursorType === 'dots78-blink' || cursorType === 'dots78-solid' || cursorType === 'dot8-underline');

  if (showEight) {
    pinPositions.push(
      { dot: 7, cx: 8, cy: 44 },
      { dot: 8, cx: 20, cy: 44 }
    );
  }

  return (
    <span className="inline-flex flex-col items-center justify-center shrink-0" aria-hidden="true">
      <svg
        width={dims.w}
        height={displayHeight}
        viewBox={`0 0 28 ${vbHeight}`}
        className="block overflow-visible"
      >
        {pinPositions.map(({ dot, cx, cy }) => {
          const isCursorPin = (dot === 7 && renderCursorDot7) || (dot === 8 && renderCursorDot8);
          const isRaised = activeSet.has(dot) || isCursorPin;
          const radius = isRaised ? (size === 'lg' ? 4.4 : 4.0) : (size === 'lg' ? 2.4 : 2.0);
          const fill = isCursorPin ? 'var(--braille-pin-cursor, #1D4ED8)' : isRaised ? palette.raisedFill : emptyFill;
          const stroke = isCursorPin ? 'var(--braille-pin-cursor, #1D4ED8)' : isRaised ? palette.raisedStroke : emptyStroke;
          return (
            <circle
              key={dot}
              cx={cx}
              cy={cy}
              r={radius}
              fill={fill}
              stroke={stroke}
              strokeWidth={isRaised ? 1.25 : 1.15}
              className={isCursorPin && cursorType === 'dots78-blink' ? 'animate-pulse' : undefined}
            />
          );
        })}
      </svg>
      {subLabel !== undefined && (
        <span className="text-[10px] leading-none font-mono text-slate-400 mt-0.5 select-none">
          {subLabel}
        </span>
      )}
    </span>
  );
};
