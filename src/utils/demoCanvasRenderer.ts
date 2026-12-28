import {
  DemoActionVisual,
  DemoLanguage,
  DemoSceneItem,
  SBRAILLE_CONTACT_EMAIL,
  SBRAILLE_CONTACT_WHATSAPP,
  SBRAILLE_DOWNLOAD_SITE,
} from '../data/sbrailleDemoData';

export const DEMO_CANVAS_WIDTH = 1280;
export const DEMO_CANVAS_HEIGHT = 720;

export interface DemoRenderFonts {
  sans: string;
  mono: string;
  urdu: string;
}

const DEFAULT_FONTS: DemoRenderFonts = {
  sans: '"Noto Sans", "DejaVu Sans", system-ui, -apple-system, sans-serif',
  mono: '"JetBrains Mono", "DejaVu Sans Mono", ui-monospace, monospace',
  urdu: '"Noto Naskh Arabic", "Noto Sans Arabic", "Noto Nastaliq Urdu", "DejaVu Sans", sans-serif',
};

// 6-dot Braille bitmask lookup (bits 0..5 => dots 1..6)
const BRAILLE_MAP: Record<string, number> = {
  a: 0b000001, b: 0b000011, c: 0b001001, d: 0b011001, e: 0b010001,
  f: 0b001011, g: 0b011011, h: 0b010011, i: 0b001010, j: 0b011010,
  k: 0b000101, l: 0b000111, m: 0b001101, n: 0b011101, o: 0b010101,
  p: 0b001111, q: 0b011111, r: 0b010111, s: 0b001110, t: 0b011110,
  u: 0b100101, v: 0b100111, w: 0b111010, x: 0b101101, y: 0b111101,
  z: 0b110101, ' ': 0, '.': 0b110010, ',': 0b000010, '!': 0b010110,
  '-': 0b100100, ':': 0b010010, '1': 0b000001, '2': 0b000011, '3': 0b001001,
  '4': 0b011001, '5': 0b010001, '6': 0b001011, '7': 0b011011, '8': 0b010011,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBrailleCell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mask: number,
  dotR: number,
  gapX: number,
  gapY: number,
  activeColor: string,
  dimColor: string
) {
  const coords = [
    [0, 0], [0, 1], [0, 2],
    [1, 0], [1, 1], [1, 2],
  ];
  for (let d = 0; d < 6; d++) {
    const raised = (mask & (1 << d)) !== 0;
    ctx.beginPath();
    ctx.arc(cx + coords[d][0] * gapX, cy + coords[d][1] * gapY, raised ? dotR : dotR * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = raised ? activeColor : dimColor;
    ctx.fill();
  }
}

function drawBrailleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  cellW: number,
  dotR: number,
  activeColor: string,
  dimColor: string,
  maxChars: number,
  visibleChars: number
) {
  const clean = text.toLowerCase();
  const limit = Math.min(clean.length, maxChars, Math.floor(visibleChars));
  const gapX = cellW * 0.34;
  const gapY = dotR * 2.45;
  for (let i = 0; i < limit; i++) {
    const ch = clean[i];
    const mask =
      BRAILLE_MAP[ch] !== undefined
        ? BRAILLE_MAP[ch]
        : (ch.charCodeAt(0) * 13 + 7) & 0x3f;
    drawBrailleCell(ctx, x + i * cellW, y, mask, dotR, gapX, gapY, activeColor, dimColor);
  }
}

function drawKeyCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  active: boolean,
  accent: string,
  fonts: DemoRenderFonts
) {
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = active ? accent : '#1E293B';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = active ? '#FFFFFF' : '#475569';
  ctx.stroke();

  ctx.fillStyle = active ? '#0F172A' : '#E2E8F0';
  ctx.font = `700 14.5px ${fonts.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  globalT: number
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#060B18');
  grad.addColorStop(0.55, '#0F172A');
  grad.addColorStop(1, '#111C36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const gx = w * (0.22 + 0.56 * (0.5 + 0.5 * Math.sin(globalT * 0.28)));
  const gy = h * 0.3;
  const rad = ctx.createRadialGradient(gx, gy, 24, gx, gy, 560);
  rad.addColorStop(0, accent + '2B');
  rad.addColorStop(1, accent + '00');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
  for (let py = 36; py < h; py += 36) {
    for (let px = 36; px < w; px += 36) {
      ctx.beginPath();
      ctx.arc(px, py, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  scene: DemoSceneItem,
  lang: DemoLanguage,
  progress: number,
  totalScenes: number,
  fonts: DemoRenderFonts
) {
  const w = DEMO_CANVAS_WIDTH;
  const h = DEMO_CANVAS_HEIGHT;
  const isUr = lang === 'ur';

  ctx.fillStyle = 'rgba(6, 11, 24, 0.84)';
  ctx.fillRect(0, 0, w, 74);
  ctx.fillStyle = scene.accentHex + '77';
  ctx.fillRect(0, 73, w, 1.5);

  roundRectPath(ctx, 32, 18, 38, 38, 10);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  drawBrailleCell(ctx, 43, 25, 0b101110, 3.1, 13, 10, '#0F172A', 'rgba(15,23,42,0.22)');

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 20px ${fonts.sans}`;
  ctx.fillText('SBraille v1.0', 82, 30);
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 ${isUr ? 13 : 12}px ${isUr ? fonts.urdu : fonts.sans}`;
  if (isUr) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillText(scene.platformBadgeUr, 82 + 340, 51);
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillText(scene.platformBadgeEn, 82, 51);
  }

  // Right voice pill
  const voiceText = isUr
    ? `آواز: ${scene.voiceRoleUr}  ·  ${scene.index}/${totalScenes}`
    : `${scene.voiceRoleEn}  ·  ${scene.index}/${totalScenes}`;
  ctx.font = `700 13px ${isUr ? fonts.urdu : fonts.sans}`;
  const badgeW = Math.min(390, Math.max(220, ctx.measureText(voiceText).width + 48));
  roundRectPath(ctx, w - badgeW - 32, 18, badgeW, 38, 19);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = scene.accentHex;
  ctx.stroke();

  const pulse = 5 + Math.sin(progress * Math.PI * 10) * 1.3;
  ctx.beginPath();
  ctx.arc(w - badgeW - 10, 37, pulse, 0, Math.PI * 2);
  ctx.fillStyle = scene.accentHex;
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.fillText(voiceText, w - badgeW / 2 - 20, 38);

  // Bottom caption strip
  ctx.fillStyle = 'rgba(6, 11, 24, 0.9)';
  ctx.fillRect(0, h - 108, w, 108);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(0, h - 108, w, 1.5);

  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = scene.accentHex;
  ctx.font = `800 ${isUr ? 25 : 22}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(isUr ? scene.titleUr : scene.titleEn, isUr ? w - 42 : 42, h - 72);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `500 ${isUr ? 19.5 : 17.5}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(isUr ? scene.captionUr : scene.captionEn, isUr ? w - 42 : 42, h - 38);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, h - 6, w, 6);
  const totalFrac = (scene.index - 1 + clamp01(progress)) / totalScenes;
  ctx.fillStyle = scene.accentHex;
  ctx.fillRect(0, h - 6, w * totalFrac, 6);
}

/* ===================================================
   SCENE 1: Proper Studio Introduction & Unique Features
   =================================================== */
function drawIntroUniqueScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const heroEnter = easeOutCubic(t / 0.2);

  // Center Studio Emblem
  const cx = 640;
  const cy = 205;
  ctx.save();
  ctx.globalAlpha = heroEnter;
  const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 130 + Math.sin(t * 6) * 14);
  glow.addColorStop(0, accent + '66');
  glow.addColorStop(1, accent + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 150, cy - 150, 300, 300);

  roundRectPath(ctx, cx - 50, cy - 50, 100, 100, 26);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  drawBrailleCell(ctx, cx - 22, cy - 28, 0b101110, 8.2, 34, 28, '#0F172A', 'rgba(15,23,42,0.2)');

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 42px ${fonts.sans}`;
  ctx.fillText('SBraille v1.0', cx, cy + 84);
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 ${isUr ? 20 : 18}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.fillText(
    isUr ? 'شاہد سہیل ظفر کی طرف سے نابینا صارفین کے لیے منفرد بریل ورک اسپیس' : 'Crafted Braille-First by Shahid Sohail Zafar · What Makes It Unique',
    cx,
    cy + 122
  );
  ctx.restore();

  // 6 Unique Differentiator Cards in a 3x2 grid
  const uniques = isUr
    ? [
        { t: 'صفر ڈبل آواز', s: 'اسکرین ریڈر سے کبھی ٹکراؤ نہیں' },
        { t: 'ٹیکٹائل گرافکس SVG', s: 'تصاویر کو ابھرے ہوئے ڈاٹس میں بدلیں' },
        { t: '۳۷۲ آف لائن ٹیبلز', s: '۳۳۱ عالمی زبانیں بشمول اردو گریڈ ۲' },
        { t: '۲۶۰ ایمبوسرز و ۷۳ ڈسپلے', s: 'مکمل ہارڈویئر سپورٹ بغیر سیٹ اپ' },
        { t: 'سیل ۱ سے صاف آغاز', s: 'ہیڈر اور صفحہ نمبر ڈیفالٹ بند' },
        { t: 'مکمل آن لائن و آف لائن', s: 'ونڈوز، اینڈرائیڈ، میک، لینکس و ویب' },
      ]
    : [
        { t: 'Zero Double-Speaking', s: 'Clean harmony with NVDA, JAWS & TalkBack' },
        { t: 'Tactile Graphics to SVG', s: 'JPG/PNG diagrams to raised dots & swell paper' },
        { t: '372 Offline Tables', s: '331 languages + Urdu Grade 2 Dot-5' },
        { t: '260 Embossers · 73 Displays', s: 'Default Index FanFold-D V5 built in' },
        { t: 'Flush-Left Cell 1 Default', s: 'Header & page# OFF · 28 clean lines' },
        { t: '100% Online & Offline', s: 'Windows, Android, Mac, Linux, iOS & Web' },
      ];

  uniques.forEach((u, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const enter = easeOutCubic((t - 0.14 - i * 0.08) / 0.18);
    const bx = 94 + col * 372;
    const by = 374 + row * 102 + (1 - enter) * 20;
    ctx.save();
    ctx.globalAlpha = Math.max(0.08, enter);
    roundRectPath(ctx, bx, by, 348, 84, 14);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = i === Math.floor(t * 6) % 6 ? '#F59E0B' : '#334155';
    ctx.stroke();

    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#FBBF24';
    ctx.font = `800 ${isUr ? 19 : 17}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(u.t, isUr ? bx + 324 : bx + 22, by + 30);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${isUr ? 15 : 13.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(u.s, isUr ? bx + 324 : bx + 22, by + 58);
    ctx.restore();
  });
}

/* ===========================
   SCENE 2: Unified Start Menu
   =========================== */
function drawUnifiedStartScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const ox = 150;
  const oy = 110;
  const ww = 980;
  const wh = 474;

  roundRectPath(ctx, ox, oy, ww, wh, 18);
  ctx.fillStyle = '#0B1222';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  roundRectPath(ctx, ox, oy, ww, 44, 18);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.fillRect(ox, oy + 26, ww, 18);
  ['#EF4444', '#F59E0B', '#22C55E'].forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(ox + 26 + i * 20, oy + 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 14px ${fonts.sans}`;
  ctx.fillText('SBraille v1.0 — Unified Single Start Menu', ox + ww / 2, oy + 23);

  const items = isUr
    ? [
        'نئی بریل دستاویز شروع کریں',
        'موجودہ فائل کھولیں (.BRF / .DOCX / .PDF)',
        'پرنٹ یا اردو سے بریل میں تبدیل کریں',
        'ایمبوسر اور صفحہ سیٹنگز',
        'یوزر گائیڈ اور عملی ویڈیو',
      ]
    : [
        'New Braille Document  (Ctrl + N)',
        'Open File  (.BRF / .DOCX / .PDF)',
        'Import & Translate  (Urdu / English)',
        'Page Setup & Embosser Settings',
        'User Guide & Demo Video  (F1)',
      ];
  const selectedIdx = Math.min(items.length - 1, Math.floor(clamp01((t - 0.1) / 0.72) * items.length));

  const mx = ox + 52;
  const my = oy + 78;
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.fillStyle = accent;
  ctx.font = `800 ${isUr ? 22 : 20}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(isUr ? 'ایک ہی صاف اسٹارٹ مینو' : 'One Unified Start Menu', isUr ? mx + 520 : mx, my);

  items.forEach((label, i) => {
    const iy = my + 32 + i * 62;
    const isSel = i === selectedIdx;
    roundRectPath(ctx, mx, iy, 540, 50, 12);
    ctx.fillStyle = isSel ? accent : '#131F36';
    ctx.fill();
    ctx.lineWidth = isSel ? 3 : 1.5;
    ctx.strokeStyle = isSel ? '#FFFFFF' : '#334155';
    ctx.stroke();

    ctx.fillStyle = isSel ? '#0F172A' : '#E2E8F0';
    ctx.font = `700 ${isUr ? 18 : 16}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillText(label, isUr ? mx + 516 : mx + 24, iy + 26);
  });

  // Right side: arrow keys + 4 High-Contrast Theme swatches
  const rx = ox + 640;
  const ry = oy + 92;
  roundRectPath(ctx, rx, ry, 290, 294, 16);
  ctx.fillStyle = '#111B30';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 12.5px ${fonts.sans}`;
  ctx.fillText('ARROW KEYS + 4 CONTRAST THEMES', rx + 145, ry + 28);

  const downActive = Math.sin(t * Math.PI * 10) > 0;
  drawKeyCap(ctx, rx + 115, ry + 54, 60, 44, '▲', !downActive, accent, fonts);
  drawKeyCap(ctx, rx + 115, ry + 106, 60, 44, '▼', downActive, accent, fonts);
  drawKeyCap(ctx, rx + 70, ry + 162, 150, 40, 'ENTER ↵', t > 0.78, '#34D399', fonts);

  const swatches = ['#0F172A', '#000000', '#FFFBEB', '#1E3A5F'];
  const swBorders = ['#38BDF8', '#F59E0B', '#0F172A', '#FDE68A'];
  swatches.forEach((bg, i) => {
    roundRectPath(ctx, rx + 34 + i * 58, ry + 224, 48, 36, 8);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = swBorders[i];
    ctx.stroke();
  });

  roundRectPath(ctx, ox + 52, oy + 412, ww - 104, 42, 10);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.strokeStyle = accent + 'AA';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#7DD3FC';
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.font = `600 14px ${fonts.mono}`;
  ctx.fillText(`Screen Reader > Focused: "${['New Document', 'Open File', 'Import & Translate', 'Settings', 'User Guide'][selectedIdx]}" (${selectedIdx + 1}/5)`, ox + 70, oy + 434);
}

/* ============================================
   SCENE 3: Windows PC Flush-Left Cell 1 + Bell
   ============================================ */
function drawDesktopNvdaScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const ox = 110;
  const oy = 104;
  const ww = 1060;
  const wh = 486;

  roundRectPath(ctx, ox, oy, ww, wh, 16);
  ctx.fillStyle = '#0B1222';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  roundRectPath(ctx, ox + 2, oy + 2, ww - 4, 38, 14);
  ctx.fill();
  ctx.fillRect(ox + 2, oy + 24, ww - 4, 16);
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = `600 13px ${fonts.sans}`;
  ctx.fillText('File    Edit    View    Braille    Insert    Tools    Emboss    Help', ox + 24, oy + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.fillText('Windows 11 · NVDA / JAWS / Narrator', ox + ww - 24, oy + 22);

  const chips = isUr
    ? ['سیل ۱ سے شروع (کوئی خالی جگہ نہیں)', 'ہیڈر: بند', 'صفحہ نمبر: بند', '۵ سیل مارجن بیل']
    : ['Start at Cell 1 (0 Blank Cells)', 'Header: OFF', 'Page #: OFF', '5-Cell Margin Bell'];
  let cx = ox + 30;
  chips.forEach((label, i) => {
    ctx.font = `700 ${isUr ? 14 : 12.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    const cw = Math.max(120, ctx.measureText(label).width + 28);
    roundRectPath(ctx, cx, oy + 52, cw, 30, 8);
    ctx.fillStyle = i === 0 || (i === 3 && t > 0.58) ? '#064E3B' : '#1E293B';
    ctx.fill();
    ctx.strokeStyle = i === 0 || (i === 3 && t > 0.58) ? '#34D399' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = i === 0 || (i === 3 && t > 0.58) ? '#6EE7B7' : '#CBD5E1';
    ctx.textAlign = 'center';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillText(label, cx + cw / 2, oy + 68);
    cx += cw + 12;
  });

  const bx = ox + 30;
  const by = oy + 96;
  const bw = ww - 60;
  const bh = 228;
  roundRectPath(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = '#050A15';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cellStartX = bx + 26;
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(cellStartX - 6, by + 12);
  ctx.lineTo(cellStartX - 6, by + bh - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  const lines = [
    'Welcome to SBraille Windows',
    'Every line starts at Cell 1.',
    'Clean 28 lines, 34 cells wide.',
    'Ding! 5-Cell margin bell alert.',
  ];
  const typedTotal = clamp01((t - 0.06) / 0.78) * 116;
  let rem = typedTotal;
  lines.forEach((line, idx) => {
    const show = Math.max(0, Math.min(line.length, rem));
    rem -= line.length;
    drawBrailleLine(ctx, line, cellStartX, by + 28 + idx * 48, 30, 3.5, '#FDE68A', 'rgba(148,163,184,0.16)', 32, show);
  });

  const ex = ox + 30;
  const ey = oy + 340;
  roundRectPath(ctx, ex, ey, ww - 60, 82, 12);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  const fullText = 'Welcome to SBraille Windows — Every line starts cleanly at Cell 1.';
  const sub = fullText.slice(0, Math.floor(clamp01((t - 0.06) / 0.78) * fullText.length));
  const cursorOn = Math.floor(t * 14) % 2 === 0;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 19.5px ${fonts.mono}`;
  ctx.fillText(sub + (cursorOn ? '|' : ''), ex + 24, ey + 42);

  roundRectPath(ctx, ox + 30, oy + 434, ww - 60, 36, 8);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.fillStyle = '#34D399';
  ctx.font = `600 13.5px ${fonts.mono}`;
  ctx.fillText(
    t > 0.62
      ? 'BELL!  5 cells remaining on line · Perkins tactile click active.'
      : 'NVDA Speech: "Line 1, Column 1 — Braille Page Layout, flush left."',
    ox + 46,
    oy + 453
  );
}

/* ======================================
   SCENE 4: Android Phone & TalkBack Pad
   ====================================== */
function drawAndroidScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const px = 210;
  const py = 92;
  const pw = 290;
  const ph = 502;
  roundRectPath(ctx, px, py, pw, ph, 34);
  ctx.fillStyle = '#0B1120';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#64748B';
  ctx.stroke();

  roundRectPath(ctx, px + 14, py + 26, pw - 28, ph - 52, 22);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  roundRectPath(ctx, px + pw / 2 - 36, py + 12, 72, 10, 5);
  ctx.fillStyle = '#334155';
  ctx.fill();

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F59E0B';
  ctx.font = `800 15px ${fonts.sans}`;
  ctx.fillText('SBraille', px + 32, py + 54);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#22D3EE';
  ctx.font = `700 11px ${fonts.sans}`;
  ctx.fillText('TalkBack ON', px + pw - 32, py + 54);

  roundRectPath(ctx, px + 26, py + 76, pw - 52, 118, 14);
  ctx.fillStyle = '#050A15';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#22C55E';
  ctx.stroke();

  drawBrailleLine(ctx, 'hello', px + 42, py + 106, 38, 4.2, '#FDE68A', 'rgba(148,163,184,0.2)', 5, 1 + clamp01((t - 0.15) / 0.55) * 5);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 12px ${fonts.mono}`;
  ctx.fillText('Line 1 · Cell 1', px + 42, py + 174);

  const chordStep = Math.floor(t * 9) % 5;
  const activeMask = [0b010011, 0b010001, 0b000111, 0b000111, 0b010101][chordStep];
  const padLabels = ['Dot 3', 'Dot 2', 'Dot 1', 'Dot 4', 'Dot 5', 'Dot 6'];
  const dotBits = [2, 1, 0, 3, 4, 5];
  for (let i = 0; i < 6; i++) {
    const col = i < 3 ? 0 : 1;
    const row = i % 3;
    const kx = px + 30 + col * 120;
    const ky = py + 216 + row * 66;
    const isPressed = (activeMask & (1 << dotBits[i])) !== 0;
    roundRectPath(ctx, kx, ky, 108, 54, 14);
    ctx.fillStyle = isPressed ? accent : '#1E293B';
    ctx.fill();
    ctx.strokeStyle = isPressed ? '#FFFFFF' : '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isPressed ? '#0F172A' : '#E2E8F0';
    ctx.textAlign = 'center';
    ctx.font = `800 14px ${fonts.sans}`;
    ctx.fillText(padLabels[i], kx + 54, ky + 28);
  }

  roundRectPath(ctx, px + 26, py + 420, pw - 52, 42, 10);
  ctx.fillStyle = t > 0.65 ? '#065F46' : '#1E293B';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `700 11.5px ${fonts.sans}`;
  ctx.fillText(t > 0.65 ? 'Saved: Downloads/SBraille Library' : 'Space · Enter · Backspace', px + pw / 2, py + 442);

  const rx = 568;
  const cards = isUr
    ? [
        { title: 'براہِ راست شارٹ کٹ', sub: 'انسٹال ہوتے ہی ہوم اسکرین پر آئیکن بن جاتا ہے' },
        { title: 'پہلی بار ضروری اجازت', sub: 'اسٹوریج اور بلوٹوتھ اجازت واضح طور پر مانگتا ہے' },
        { title: 'ٹاک بیک اور بریل نوٹ ٹچ پلس', sub: 'ہر بٹن اور ۶ کی پیڈ مکمل طور پر قابلِ رسائی' },
        { title: 'آف لائن اینڈرائیڈ محفوظ فولڈر', sub: 'Downloads/SBraille Library میں سیدھا محفوظ' },
      ]
    : [
        { title: 'Direct Home Screen Shortcut', sub: 'Launches directly like a native Android app' },
        { title: 'First-Launch Permissions', sub: 'Requests storage & Bluetooth permissions clearly' },
        { title: 'TalkBack & BrailleNote Touch Plus', sub: 'Clean focus boxes and responsive 6-key Perkins pad' },
        { title: 'Saved in SBraille Library', sub: 'Exports go straight to Downloads/SBraille Library' },
      ];

  cards.forEach((c, i) => {
    const enter = easeOutCubic((t - i * 0.12) / 0.18);
    const cy = 128 + i * 110 + (1 - enter) * 20;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, enter);
    roundRectPath(ctx, rx, cy, 520, 90, 16);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = i === Math.floor(t * 4) ? accent : '#334155';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(isUr ? rx + 480 : rx + 40, cy + 45, 16, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.font = `900 16px ${fonts.sans}`;
    ctx.fillText('✓', isUr ? rx + 480 : rx + 40, cy + 46);

    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isUr ? 20 : 18}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(c.title, isUr ? rx + 448 : rx + 72, cy + 32);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${isUr ? 16 : 14.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(c.sub, isUr ? rx + 448 : rx + 72, cy + 62);
    ctx.restore();
  });
}

/* ===================================================
   SCENE 5: macOS, Linux & Refreshable Braille Display
   =================================================== */
function drawMacosLinuxScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const pageBreakDone = t > 0.54;

  // Dual OS cards top: macOS + Linux
  const osCards = [
    { name: 'macOS (.dmg)', reader: 'Apple VoiceOver · Universal', x: 104, color: '#C4B5FD' },
    { name: 'Linux (.AppImage / .deb)', reader: 'Orca Screen Reader · USB/Serial', x: 656, color: '#38BDF8' },
  ];
  osCards.forEach((o, i) => {
    roundRectPath(ctx, o.x, 108, 520, 212, 18);
    ctx.fillStyle = '#0B1222';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = o.color;
    ctx.stroke();

    roundRectPath(ctx, o.x + 2, 110, 516, 36, 16);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.fillRect(o.x + 2, 130, 516, 16);
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 15px ${fonts.sans}`;
    ctx.fillText(o.name, o.x + 22, 128);
    ctx.textAlign = 'right';
    ctx.fillStyle = o.color;
    ctx.font = `600 12.5px ${fonts.sans}`;
    ctx.fillText(o.reader, o.x + 498, 128);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 16px ${fonts.mono}`;
    ctx.fillText(
      pageBreakDone
        ? 'Page 2/2 — Manual Page Break'
        : i === 0 ? 'Page 1/2 — VoiceOver Ready' : 'Page 1/2 — Orca Ready',
      o.x + 24,
      188
    );
    drawBrailleLine(
      ctx,
      pageBreakDone ? 'page two ready' : i === 0 ? 'macos voiceover' : 'linux orca sync',
      o.x + 24,
      222,
      30,
      3.5,
      '#FDE68A',
      'rgba(148,163,184,0.16)',
      15,
      4 + clamp01(t * 1.4) * 12
    );
  });

  // Bottom hardware Refreshable Braille Display (73 models!)
  const dx = 92;
  const dy = 356;
  const dw = 1096;
  const dh = 152;
  roundRectPath(ctx, dx, dy, dw, dh, 24);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  roundRectPath(ctx, dx + 42, dy + 42, dw - 84, 72, 12);
  ctx.fillStyle = '#050A15';
  ctx.fill();

  const wave = t * 28;
  const sample = pageBreakDone ? 'page two clean braille sheet' : '73 refreshable displays sync';
  for (let i = 0; i < 28; i++) {
    const ch = sample[i] || ' ';
    const baseMask = BRAILLE_MAP[ch] ?? 0b010101;
    drawBrailleCell(ctx, dx + 64 + i * 35.5, dy + 56, baseMask, 3.8, 12, 14, i <= wave % 34 ? '#C4B5FD' : '#FDE68A', 'rgba(148,163,184,0.18)');
  }

  drawKeyCap(ctx, 320, 528, 86, 42, 'P ↑', !pageBreakDone && Math.floor(t * 6) % 2 === 0, accent, fonts);
  drawKeyCap(ctx, 420, 528, 86, 42, 'N ↓', !pageBreakDone && Math.floor(t * 6) % 2 === 1, accent, fonts);
  drawKeyCap(ctx, 560, 528, 210, 42, 'CTRL + ENTER', t > 0.45 && t < 0.72, '#34D399', fonts);
  ctx.fillStyle = '#CBD5E1';
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.font = `700 ${isUr ? 16 : 14}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(isUr ? '۷۳ بریل ڈسپلے سپورٹ' : '73 Displays · Manual Page Break', isUr ? 990 : 790, 550);
}

/* ===================================================
   SCENE 6: iPhone, iPad & Web / PWA Online + Offline
   =================================================== */
function drawIosWebOfflineScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const offlineActive = t > 0.46;

  // Browser / PWA Window left
  roundRectPath(ctx, 84, 120, 660, 444, 18);
  ctx.fillStyle = '#0B1222';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = offlineActive ? '#34D399' : accent;
  ctx.stroke();

  roundRectPath(ctx, 86, 122, 656, 46, 16);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.fillRect(86, 152, 656, 16);

  // URL Bar
  roundRectPath(ctx, 184, 130, 420, 28, 14);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#93C5FD';
  ctx.font = `700 13.5px ${fonts.mono}`;
  ctx.fillText(SBRAILLE_DOWNLOAD_SITE, 394, 145);

  // Online / Offline pill
  roundRectPath(ctx, 118, 198, 280, 46, 12);
  ctx.fillStyle = offlineActive ? '#064E3B' : '#1E3A8A';
  ctx.fill();
  ctx.strokeStyle = offlineActive ? '#34D399' : '#60A5FA';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 15px ${fonts.sans}`;
  ctx.fillText(offlineActive ? '✈ OFFLINE MODE · WORKS 100%' : '● ONLINE MODE · AUTO-CACHED', 258, 222);

  // Cached asset checklist inside browser
  const cachedItems = isUr
    ? [
        '۳۷۲ آف لائن بریل ٹیبلز محفوظ',
        'دستاویزات اور ڈرافٹس محفوظ',
        'خوش آمدید اور اللہ حافظ آوازیں محفوظ',
        'اردو اور انگریزی ڈیمو ویڈیوز محفوظ',
      ]
    : [
        '372 Offline Braille Tables Cached',
        'Documents, Drafts & Settings Local',
        'Welcome & Allah Hafiz Studio Audio',
        'Full Urdu & English Demo Videos Cached',
      ];
  cachedItems.forEach((lbl, i) => {
    const enter = easeOutCubic((t - 0.12 - i * 0.1) / 0.18);
    const cy = 272 + i * 64;
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, enter);
    roundRectPath(ctx, 118, cy, 592, 48, 10);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.strokeStyle = offlineActive ? '#34D399' : '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${isUr ? 17 : 15}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(`✓  ${lbl}`, isUr ? 684 : 142, cy + 25);
    ctx.restore();
  });

  // Right: iPhone / iPad Card
  roundRectPath(ctx, 810, 120, 380, 444, 34);
  ctx.fillStyle = '#0B1120';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#64748B';
  ctx.stroke();

  roundRectPath(ctx, 830, 152, 340, 380, 22);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `800 22px ${fonts.sans}`;
  ctx.fillText('iPhone & iPad', 1000, 206);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 14.5px ${fonts.sans}`;
  ctx.fillText('Safari Add to Home Screen · VoiceOver', 1000, 240);

  roundRectPath(ctx, 858, 276, 284, 108, 14);
  ctx.fillStyle = '#050A15';
  ctx.fill();
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawBrailleLine(ctx, 'ios web', 882, 304, 35, 3.8, '#FDE68A', 'rgba(148,163,184,0.2)', 7, 7);

  roundRectPath(ctx, 878, 424, 244, 58, 14);
  ctx.fillStyle = offlineActive ? '#065F46' : '#1D4ED8';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 15px ${fonts.sans}`;
  ctx.fillText(offlineActive ? 'Ready Offline Anytime ✓' : 'Install Free PWA', 1000, 454);
}

/* ======================================
   SCENE 7: Urdu Grade 2 & Mixed English
   ====================================== */
function drawUrduTranslationScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  roundRectPath(ctx, 76, 128, 520, 420, 18);
  ctx.fillStyle = '#0B1222';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = `700 13px ${fonts.sans}`;
  ctx.fillText('SOURCE · URDU (RTL) + ARABIC + ENGLISH', 104, 162);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(t / 0.45);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 32px ${fonts.urdu}`;
  ctx.fillText('السلام علیکم! ایس بریل', 562, 240);
  ctx.fillStyle = '#DDD6FE';
  ctx.font = `600 28px ${fonts.urdu}`;
  ctx.fillText('پاکستان اردو گریڈ ۲ بریل', 562, 310);
  ctx.fillStyle = '#93C5FD';
  ctx.font = `600 24px ${fonts.urdu}`;
  ctx.fillText('عربی اعراب: بِسْمِ اللّٰهِ', 562, 380);
  ctx.restore();

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6EE7B7';
  ctx.font = `700 22px ${fonts.sans}`;
  ctx.fillText('+ Mixed English: SBraille v1.0', 104, 464);
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 13.5px ${fonts.sans}`;
  ctx.fillText('Verified Dot-5 Contractions · Offline Built-In', 104, 506);

  const pulseX = 640 + Math.sin(t * Math.PI * 6) * 8;
  ctx.beginPath();
  ctx.arc(pulseX, 338, 30, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = `900 28px ${fonts.sans}`;
  ctx.fillText('→', pulseX, 339);

  roundRectPath(ctx, 684, 128, 520, 420, 18);
  ctx.fillStyle = '#050A15';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#34D399';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#34D399';
  ctx.font = `700 13px ${fonts.sans}`;
  ctx.fillText('BRAILLE OUTPUT · 372 TABLES / 331 LANGUAGES', 712, 162);

  const bLines = ['salam sbraille', 'urdu pk grade2', 'arabic vowels', 'sbraille v1.0'];
  let rem = clamp01((t - 0.1) / 0.7) * 56;
  bLines.forEach((bl, idx) => {
    const vis = Math.max(0, Math.min(bl.length, rem));
    rem -= bl.length;
    drawBrailleLine(ctx, bl, 714, 214 + idx * 72, 32, 3.8, idx === 1 ? '#C4B5FD' : '#FDE68A', 'rgba(148,163,184,0.16)', 14, vis);
  });

  roundRectPath(ctx, 712, 494, 464, 34, 8);
  ctx.fillStyle = '#1E1B4B';
  ctx.fill();
  ctx.fillStyle = '#DDD6FE';
  ctx.textAlign = 'center';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.font = `700 ${isUr ? 15 : 13.5}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(isUr ? 'انٹرنیٹ کے بغیر ۳۳۱ زبانوں میں درست ترجمہ' : '100% Offline Translation Across 331 World Languages', 944, 512);
}

/* ===================================================
   SCENE 8: Direct Save to SBraille Library Folder
   =================================================== */
function drawExportLibraryScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const files = [
    { name: 'Proofreading.pdf', color: '#EF4444', label: 'Proofreading PDF' },
    { name: 'Book_Urdu.brf', color: '#38BDF8', label: 'BRF Ready' },
    { name: 'Lesson.dbt', color: '#A78BFA', label: 'DBT File' },
    { name: 'Tactile_Map.svg', color: '#34D399', label: 'Tactile SVG' },
  ];

  files.forEach((f, i) => {
    const prog = easeOutCubic((t - i * 0.12) / 0.36);
    const fx = 104 + prog * 470;
    const fy = 132 + i * 102;
    ctx.save();
    ctx.globalAlpha = prog < 0.96 ? 1 : 0.3;
    roundRectPath(ctx, fx, fy, 260, 82, 14);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = f.color;
    ctx.stroke();

    roundRectPath(ctx, fx + 18, fy + 16, 48, 50, 8);
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.font = `900 12px ${fonts.sans}`;
    ctx.fillText(f.name.split('.')[1].toUpperCase(), fx + 42, fy + 42);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 16px ${fonts.sans}`;
    ctx.fillText(f.label, fx + 82, fy + 34);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 13px ${fonts.mono}`;
    ctx.fillText(f.name, fx + 82, fy + 58);
    ctx.restore();
  });

  const lx = 736;
  const ly = 122;
  const lw = 446;
  const lh = 442;
  roundRectPath(ctx, lx, ly - 18, 170, 38, 12);
  ctx.fillStyle = accent;
  ctx.fill();
  roundRectPath(ctx, lx, ly, lw, lh, 20);
  ctx.fillStyle = '#0B1222';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 24px ${fonts.sans}`;
  ctx.fillText('SBraille Library', lx + 30, ly + 44);
  ctx.fillStyle = '#FDBA74';
  ctx.font = `600 13px ${fonts.mono}`;
  ctx.fillText('Documents/SBraille Library (Desktop)', lx + 30, ly + 72);
  ctx.fillText('Downloads/SBraille Library (Android)', lx + 30, ly + 94);

  files.forEach((f, i) => {
    const landed = clamp01((t - 0.30 - i * 0.12) / 0.12);
    const sy = ly + 120 + i * 54;
    roundRectPath(ctx, lx + 28, sy, lw - 56, 44, 10);
    ctx.fillStyle = landed > 0.5 ? '#064E3B' : '#1E293B';
    ctx.fill();
    ctx.strokeStyle = landed > 0.5 ? '#34D399' : '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 14px ${fonts.mono}`;
    ctx.fillText(`${landed > 0.5 ? '✓ Saved: ' : 'Saving... '}${f.name}`, lx + 46, sy + 23);
  });

  roundRectPath(ctx, lx + 28, ly + 350, lw - 56, 66, 12);
  ctx.fillStyle = '#172554';
  ctx.fill();
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#BFDBFE';
  ctx.font = `800 14px ${fonts.sans}`;
  ctx.fillText('Temp/ — Auto-Saved Working Drafts', lx + 48, ly + 375);
  ctx.fillStyle = '#93C5FD';
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.font = `600 ${isUr ? 14 : 12.5}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(
    isUr ? 'فائل ایپ کے اندر نہیں کھلتی، سیدھی محفوظ ہوتی ہے' : 'Saved directly — never opens inline inside app',
    isUr ? lx + lw - 48 : lx + 48,
    ly + 399
  );
}

/* ===================================================
   SCENE 9: Embosser Index FanFold-D V5 (Pro vs Free)
   =================================================== */
function drawEmbosserScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const ex = 112;
  const ey = 320;
  const feed = easeOutCubic(clamp01(t / 0.85)) * 185;
  roundRectPath(ctx, ex + 58, ey - feed, 290, 210, 8);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  const dotRows = Math.floor(feed / 34);
  for (let r = 0; r < dotRows; r++) {
    drawBrailleLine(ctx, 'sbraille emboss', ex + 78, ey - feed + 22 + r * 32, 21, 2.4, '#0F172A', 'rgba(15,23,42,0.12)', 12, 12);
  }

  roundRectPath(ctx, ex, ey, 406, 170, 20);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.fillStyle = '#020617';
  roundRectPath(ctx, ex + 40, ey + 18, 326, 14, 7);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ex + 54, ey + 86, 8, 0, Math.PI * 2);
  ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? '#22C55E' : '#86EFAC';
  ctx.fill();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 20px ${fonts.sans}`;
  ctx.fillText('Index FanFold-D V5', ex + 76, ey + 88);
  ctx.fillStyle = '#FBCFE8';
  ctx.font = `600 13.5px ${fonts.sans}`;
  ctx.fillText('Default of 260 Hardware Embosser Profiles', ex + 76, ey + 116);

  const cards = [
    {
      badge: isUr ? 'پرو ایڈیشن' : 'PRO EDITION DEFAULT',
      title: isUr ? 'ڈبل سائیڈڈ ایمبوسنگ' : 'Double-Sided (Interpoint)',
      sub: isUr ? 'پوری کتاب خودکار، تیز اور کاغذ کی بچت' : 'Multi-page books embossed on both sides automatically',
      color: '#F472B6',
    },
    {
      badge: isUr ? 'مفت ذاتی ایڈیشن' : 'FREE PERSONAL DEFAULT',
      title: isUr ? 'سنگل سائیڈڈ ایمبوسنگ' : 'Single-Sided Embossing',
      sub: isUr ? 'صفحہ ۱ مفت آٹو، پرو خودکار سوئچ' : 'Auto Page 1 Free · switches smoothly to Pro anytime',
      color: '#38BDF8',
    },
    {
      badge: isUr ? 'ہمیشہ مفت' : 'UNLIMITED & FREE',
      title: isUr ? 'پرکنز ۶ کی دستی صفحات' : 'Perkins 6-Key Manual Pages',
      sub: isUr ? 'جتنے چاہیں دستی صفحات مفت لکھیں اور پرنٹ کریں' : 'Write and emboss unlimited manual pages free forever',
      color: '#34D399',
    },
  ];

  cards.forEach((c, i) => {
    const enter = easeOutCubic((t - i * 0.14) / 0.22);
    const cy = 128 + i * 144 + (1 - enter) * 20;
    roundRectPath(ctx, 578, cy, 594, 120, 16);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.color;
    ctx.stroke();

    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = c.color;
    ctx.font = `800 13px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(c.badge, isUr ? 1140 : 610, cy + 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isUr ? 23 : 21}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(c.title, isUr ? 1140 : 610, cy + 64);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${isUr ? 16 : 14.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(c.sub, isUr ? 1140 : 610, cy + 94);
  });
}

/* ===================================================
   SCENE 10: Personal Free, Annual Pro & Pay-As-You-Go
   =================================================== */
function drawPlansPricingScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  _accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const columns = isUr
    ? [
        {
          title: 'ذاتی مفت ایڈیشن',
          price: 'ہمیشہ مفت',
          color: '#38BDF8',
          lines: [
            '• روزمرہ بریل ٹائپنگ اور مطالعہ',
            '• پرکنز ۶ کی صفحات: لامحدود مفت',
            '• کنورژن کا صفحہ ۱ آٹو مفت',
            '• سنگل سائیڈڈ ایمبوسنگ ڈیفالٹ',
            '• تمام پلیٹ فارمز اور آف لائن رسائی',
          ],
          foot: 'کوئی کارڈ یا فیس درکار نہیں',
        },
        {
          title: 'سالانہ پرو پلانز',
          price: '۵۰٪ تجدید ڈسکاؤنٹ',
          color: '#F59E0B',
          lines: [
            '• پرسنل پرو: PKR 50,000 / سال',
            '• NGO پلان: PKR 100,000 / سال',
            '• کمرشل پریس: PKR 150,000 / سال',
            '• اضافی سیٹ اور تجدید: آدھی قیمت',
            '• ڈبل سائیڈڈ + مکمل کتاب کنورژن',
          ],
          foot: '۱ دن کا مفت پرو ٹرائل دستیاب',
        },
        {
          title: 'پے ایز یو گو سروس',
          price: 'صرف چند کتابوں کے لیے',
          color: '#10B981',
          lines: [
            '• PDF سے ورڈ: 10 روپے / صفحہ',
            '• تیار بریل (.brf): 20 روپے / صفحہ',
            '• ڈکسبری (.dbt): 20 روپے / صفحہ',
            '• نرسری تا میٹرک کتابیں و نوٹس',
            '• ۳ دن سے کم وقت میں ترسیل',
          ],
          foot: 'بین الاقوامی ریٹ واٹس ایپ پر',
        },
      ]
    : [
        {
          title: 'Personal Free',
          price: 'FREE FOREVER',
          color: '#38BDF8',
          lines: [
            '• Everyday Braille typing & reading',
            '• Perkins 6-key: Unlimited free',
            '• Auto Page 1 free on conversions',
            '• Single-sided embossing default',
            '• Works online & offline everywhere',
          ],
          foot: 'No credit card required',
        },
        {
          title: 'Annual Pro Plans',
          price: '50% OFF RENEWALS',
          color: '#F59E0B',
          lines: [
            '• Personal Pro: PKR 50,000 / yr',
            '• NGO Plan: PKR 100,000 / yr',
            '• Commercial Press: PKR 150,000 / yr',
            '• Extra seats always 50% off',
            '• Double-sided + unlimited books',
          ],
          foot: '1-Day Free Full Pro Trial',
        },
        {
          title: 'Pay-As-You-Go',
          price: 'RS. 10 – 20 / PAGE',
          color: '#10B981',
          lines: [
            '• PDF → Word (.docx): Rs. 10/page',
            '• Formatted .BRF: Rs. 20/page',
            '• Duxbury .DBT: Rs. 20/Braille page',
            '• Nursery to Matric books & notes',
            '• Delivered in under 3 days',
          ],
          foot: 'Custom & intl. quotes on WhatsApp',
        },
      ];

  columns.forEach((col, i) => {
    const enter = easeOutCubic((t - i * 0.14) / 0.22);
    const x = 68 + i * 392;
    const y = 114 + (1 - enter) * 26;
    const w = 360;
    const h = 456;
    const isHighlight = i === Math.min(2, Math.floor(t * 3.4));

    ctx.save();
    ctx.globalAlpha = Math.max(0.2, enter);
    roundRectPath(ctx, x, y, w, h, 20);
    ctx.fillStyle = '#0B1222';
    ctx.fill();
    ctx.lineWidth = isHighlight ? 3.5 : 2;
    ctx.strokeStyle = col.color;
    ctx.stroke();

    // Header band
    roundRectPath(ctx, x, y, w, 96, 20);
    ctx.fillStyle = col.color + '26';
    ctx.fill();
    ctx.fillRect(x, y + 70, w, 26);

    ctx.textAlign = 'center';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isUr ? 25 : 23}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(col.title, x + w / 2, y + 36);

    ctx.fillStyle = col.color;
    ctx.font = `800 ${isUr ? 16 : 14.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(col.price, x + w / 2, y + 72);

    // Bullet lines
    col.lines.forEach((line, li) => {
      ctx.textAlign = isUr ? 'right' : 'left';
      ctx.direction = isUr ? 'rtl' : 'ltr';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 ${isUr ? 16 : 15}px ${isUr ? fonts.urdu : fonts.sans}`;
      ctx.fillText(line, isUr ? x + w - 26 : x + 26, y + 144 + li * 48);
    });

    // Bottom pill
    roundRectPath(ctx, x + 26, y + h - 66, w - 52, 42, 12);
    ctx.fillStyle = col.color;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${isUr ? 14 : 13.5}px ${isUr ? fonts.urdu : fonts.sans}`;
    ctx.fillText(col.foot, x + w / 2, y + h - 45);
    ctx.restore();
  });
}

/* ===================================================
   SCENE 11: Download sbraille.github.io & Contact
   =================================================== */
function drawClosingScene(
  ctx: CanvasRenderingContext2D,
  t: number,
  lang: DemoLanguage,
  accent: string,
  fonts: DemoRenderFonts
) {
  const isUr = lang === 'ur';
  const platforms = [
    { name: 'Windows PC', sub: 'NVDA · JAWS · Narrator' },
    { name: 'Android', sub: 'TalkBack · APK' },
    { name: 'macOS & Linux', sub: 'VoiceOver · Orca' },
    { name: 'iPhone & iPad', sub: 'Safari PWA' },
    { name: 'Web Offline', sub: 'Any Browser' },
  ];

  platforms.forEach((p, i) => {
    const enter = easeOutCubic((t - i * 0.06) / 0.2);
    const px = 76 + i * 230;
    const py = 112 + Math.sin(t * Math.PI * 2 + i) * 4 + (1 - enter) * 20;
    roundRectPath(ctx, px, py, 206, 94, 15);
    ctx.fillStyle = '#111C33';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent + 'AA';
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 17.5px ${fonts.sans}`;
    ctx.fillText(p.name, px + 103, py + 36);
    ctx.fillStyle = accent;
    ctx.font = `600 12.5px ${fonts.sans}`;
    ctx.fillText(p.sub, px + 103, py + 64);
  });

  // Big Download Website Hero Banner
  roundRectPath(ctx, 180, 224, 920, 120, 22);
  const dlGrad = ctx.createLinearGradient(180, 224, 1100, 344);
  dlGrad.addColorStop(0, '#F59E0B');
  dlGrad.addColorStop(1, '#FBBF24');
  ctx.fillStyle = dlGrad;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 ${isUr ? 19 : 16}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(
    isUr ? 'آفیشل ویب سائٹ اور تمام ڈیوائسز کے ڈاؤن لوڈ:' : 'OFFICIAL WEBSITE & DOWNLOADS FOR EVERY PLATFORM:',
    640,
    254
  );
  ctx.direction = 'ltr';
  ctx.font = `900 40px ${fonts.mono}`;
  ctx.fillText(SBRAILLE_DOWNLOAD_SITE, 640, 297);
  ctx.font = `700 14.5px ${fonts.mono}`;
  ctx.fillStyle = '#1E293B';
  ctx.fillText('Every dot, on every device, every where.  ·  Offline Ready', 640, 329);

  // Contact Details Card
  roundRectPath(ctx, 180, 364, 920, 206, 22);
  const grad = ctx.createLinearGradient(180, 364, 1100, 570);
  grad.addColorStop(0, '#1E293B');
  grad.addColorStop(1, '#312E81');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#FDE68A';
  ctx.font = `800 ${isUr ? 29 : 25}px ${isUr ? fonts.urdu : fonts.sans}`;
  ctx.fillText(
    isUr ? 'ہر ڈاٹ، ہر ڈیوائس پر، ہر جگہ — اللہ حافظ' : 'Every dot, on every device, every where. — Thank You!',
    640,
    406
  );

  ctx.direction = 'ltr';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 20px ${fonts.sans}`;
  ctx.fillText('Creator & Personal Support: Shahid Sohail Zafar', 640, 452);

  // Contact Pills
  roundRectPath(ctx, 250, 484, 370, 56, 14);
  ctx.fillStyle = '#065F46';
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 18px ${fonts.mono}`;
  ctx.fillText(`WhatsApp: ${SBRAILLE_CONTACT_WHATSAPP}`, 435, 513);

  roundRectPath(ctx, 660, 484, 370, 56, 14);
  ctx.fillStyle = '#1E3A8A';
  ctx.fill();
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 18px ${fonts.mono}`;
  ctx.fillText(`Email: ${SBRAILLE_CONTACT_EMAIL}`, 845, 513);
}

export function renderDemoFrame(
  ctx: CanvasRenderingContext2D,
  scene: DemoSceneItem,
  lang: DemoLanguage,
  sceneProgress: number,
  globalTimeSec: number,
  totalScenes: number,
  fonts: DemoRenderFonts = DEFAULT_FONTS
) {
  const t = clamp01(sceneProgress);
  drawBackground(ctx, DEMO_CANVAS_WIDTH, DEMO_CANVAS_HEIGHT, scene.accentHex, globalTimeSec);

  const map: Record<DemoActionVisual, () => void> = {
    'intro-unique-features': () => drawIntroUniqueScene(ctx, t, lang, scene.accentHex, fonts),
    'unified-start-windows': () => drawUnifiedStartScene(ctx, t, lang, scene.accentHex, fonts),
    'desktop-nvda-typing': () => drawDesktopNvdaScene(ctx, t, lang, scene.accentHex, fonts),
    'android-talkback-perkins': () => drawAndroidScene(ctx, t, lang, scene.accentHex, fonts),
    'macos-linux-display': () => drawMacosLinuxScene(ctx, t, lang, scene.accentHex, fonts),
    'ios-web-offline': () => drawIosWebOfflineScene(ctx, t, lang, scene.accentHex, fonts),
    'urdu-mixed-translation': () => drawUrduTranslationScene(ctx, t, lang, scene.accentHex, fonts),
    'export-sbraille-library': () => drawExportLibraryScene(ctx, t, lang, scene.accentHex, fonts),
    'embosser-duplex-index': () => drawEmbosserScene(ctx, t, lang, scene.accentHex, fonts),
    'plans-pricing-studio': () => drawPlansPricingScene(ctx, t, lang, scene.accentHex, fonts),
    'all-platforms-closing': () => drawClosingScene(ctx, t, lang, scene.accentHex, fonts),
  };

  map[scene.actionType]();
  drawHeaderAndFooter(ctx, scene, lang, t, totalScenes, fonts);

  const fade = t < 0.04 ? t / 0.04 : t > 0.96 ? (1 - t) / 0.04 : 1;
  if (fade < 1) {
    ctx.fillStyle = `rgba(6, 11, 24, ${(1 - fade) * 0.85})`;
    ctx.fillRect(0, 0, DEMO_CANVAS_WIDTH, DEMO_CANVAS_HEIGHT);
  }
}
