/**
 * Complete Offline Presentation Packager for SBraille v1.0 Tour
 * Exports both Urdu (ur) and English (en) presentations as:
 * 1. Complete Offline Interactive Slides + Studio Voiceovers + Images + PDF Bundle (.zip)
 * 2. Printable Widescreen 16:9 Presentation Slide Deck (.pdf)
 */

import JSZip from 'jszip';
import {
  SBRAILLE_TOUR_SLIDES,
  TOUR_IMAGES,
  TOUR_TOTAL_DURATION_SEC,
  TourLanguage,
  TourSlideItem,
} from '../data/sbrailleTourData';

export interface TourExportProgress {
  percent: number;
  stage: string;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Pure TypeScript PDF 1.4 binary writer for landscape 16:9 widescreen slide decks
 * (792 x 445.5 pt = standard 16:9 presentation aspect).
 */
function assembleSlideJpegsIntoPdf(
  jpegPages: Uint8Array[],
  imgWidth: number,
  imgHeight: number
): Blob {
  const enc = new TextEncoder();
  const chunks: BlobPart[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(new Uint8Array(b));
    bytePos += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    const copy = new Uint8Array(b.byteLength);
    copy.set(b);
    chunks.push(copy);
    bytePos += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = jpegPages.length;
  const pageRefs = Array.from({ length: pageCount }, (_, i) => `${3 + i * 3} 0 R`).join(' ');

  offsets[1] = bytePos;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = bytePos;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${pageCount} >>\nendobj\n`);

  const ptW = '792.00';
  const ptH = '445.50';

  for (let i = 0; i < pageCount; i++) {
    const pageObj = 3 + i * 3;
    const contentObj = 4 + i * 3;
    const imgObj = 5 + i * 3;
    const imgName = `Sl${i + 1}`;
    const jpg = jpegPages[i];

    offsets[pageObj] = bytePos;
    pushStr(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /${imgName} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
    );

    const drawCmd = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/${imgName} Do\nQ\n`;
    offsets[contentObj] = bytePos;
    pushStr(
      `${contentObj} 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`
    );

    offsets[imgObj] = bytePos;
    pushStr(
      `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`
    );
    pushBytes(jpg);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjs = 2 + pageCount * 3;
  const xrefPos = bytePos;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
  return new Blob(chunks, { type: 'application/pdf' });
}

/**
 * Renders a single 1280x720 HD slide frame onto a 2D canvas (reused by PDF export & Video export).
 */
export function renderTourSlideCanvasFrame(
  ctx: CanvasRenderingContext2D,
  slide: TourSlideItem,
  lang: TourLanguage,
  bgImage: HTMLImageElement | null,
  options?: { progressRatio?: number; kenBurnsScale?: number }
): void {
  const W = 1280;
  const H = 720;
  const isUr = lang === 'ur';
  const scale = options?.kenBurnsScale ?? 1.0;

  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  // Background photograph with gentle Ken Burns framing
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    const drawW = W * scale;
    const drawH = H * scale;
    const ox = (W - drawW) / 2;
    const oy = (H - drawH) / 2;
    ctx.drawImage(bgImage, ox, oy, drawW, drawH);
  }

  // Deep editorial scrim ensuring crisp readability for both Urdu & English
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.58)');
  grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Accent top hairline
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 0, W, 5);

  // Top metadata header
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    `SBraille v1.0 Practical Tour  ·  Slide ${String(slide.index).padStart(2, '0')} / ${SBRAILLE_TOUR_SLIDES.length}`,
    54,
    52
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(isUr ? slide.voiceRoleUr : slide.voiceRoleEn, W - 54, 52);

  // Platform category label
  const platformTag = isUr ? slide.platformTagUr : slide.platformTagEn;
  const title = isUr ? slide.titleUr : slide.titleEn;
  const subtitle = isUr ? slide.subtitleUr : slide.subtitleEn;
  const highlights = isUr ? slide.highlightsUr : slide.highlightsEn;
  const narration = isUr ? slide.narrationUr : slide.narrationEn;

  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textAlign = isUr ? 'right' : 'left';
  const anchorX = isUr ? W - 54 : 54;

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px "Plus Jakarta Sans", "Noto Nastaliq Urdu", "Segoe UI", sans-serif';
  ctx.fillText(platformTag, anchorX, 114, W - 108);

  // Main Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = isUr
    ? '700 44px "Noto Nastaliq Urdu", "Segoe UI", sans-serif'
    : '800 46px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(title, anchorX, 174, W - 108);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = isUr
    ? '500 24px "Noto Nastaliq Urdu", "Segoe UI", sans-serif'
    : '500 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(subtitle, anchorX, 224, W - 108);

  // Highlight Points Card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(54, 258, W - 108, 224, 18);
  ctx.fill();
  ctx.stroke();

  let hy = 312;
  ctx.font = isUr
    ? '600 23px "Noto Nastaliq Urdu", "Segoe UI", sans-serif'
    : '600 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';

  for (const h of highlights.slice(0, 3)) {
    ctx.fillStyle = '#fbbf24';
    const bulletX = isUr ? W - 82 : 82;
    ctx.beginPath();
    ctx.arc(bulletX, hy - 7, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    const textX = isUr ? W - 104 : 104;
    ctx.fillText(h, textX, hy, W - 180);
    hy += 66;
  }

  // Narration Script / Caption Panel at bottom
  ctx.fillStyle = 'rgba(2, 6, 23, 0.90)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(54, 506, W - 108, 164, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = isUr
    ? '400 20px "Noto Nastaliq Urdu", "Segoe UI", sans-serif'
    : '500 19px "Plus Jakarta Sans", "Segoe UI", sans-serif';

  const scriptLines = wrapTextLines(ctx, narration, W - 160, 4);
  let sy = 544;
  for (const line of scriptLines) {
    ctx.fillText(line, isUr ? W - 80 : 80, sy, W - 160);
    sy += 34;
  }

  // Footer attribution & progress bar
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(
    'SBraille v1.0 · Made with love and care by Shahid Sohail Zafar · WhatsApp +923005155202 · rjssz@live.com',
    54,
    702
  );

  if (typeof options?.progressRatio === 'number') {
    const ratio = Math.max(0, Math.min(1, options.progressRatio));
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, H - 6, W, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, H - 6, W * ratio, 6);
  }

  ctx.restore();
}

/**
 * Generates a crisp 10-slide 16:9 widescreen PDF presentation deck in Urdu or English.
 */
export async function buildTourSlidesPdfBlob(
  lang: TourLanguage,
  onProgress?: (info: TourExportProgress) => void
): Promise<Blob> {
  const isUr = lang === 'ur';
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  const imageCache = new Map<string, HTMLImageElement | null>();
  const uniqueUrls = Array.from(new Set(SBRAILLE_TOUR_SLIDES.map((s) => s.imageUrl)));

  onProgress?.({
    percent: 8,
    stage: isUr ? 'سلائیڈز کی تصاویر لوڈ کی جا رہی ہیں...' : 'Loading presentation artwork...',
  });

  for (const url of uniqueUrls) {
    imageCache.set(url, await loadImageElement(url));
  }

  const jpegPages: Uint8Array[] = [];
  for (let i = 0; i < SBRAILLE_TOUR_SLIDES.length; i++) {
    const slide = SBRAILLE_TOUR_SLIDES[i];
    onProgress?.({
      percent: 15 + Math.round(((i + 1) / SBRAILLE_TOUR_SLIDES.length) * 75),
      stage: isUr
        ? `سلائیڈ ${i + 1} از ${SBRAILLE_TOUR_SLIDES.length} تیار کی جا رہی ہے...`
        : `Rendering Slide ${i + 1} of ${SBRAILLE_TOUR_SLIDES.length}...`,
    });
    await yieldFrame();

    renderTourSlideCanvasFrame(ctx, slide, lang, imageCache.get(slide.imageUrl) || null);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const arr = new Uint8Array(binary.length);
    for (let k = 0; k < binary.length; k++) {
      arr[k] = binary.charCodeAt(k);
    }
    jpegPages.push(arr);
  }

  onProgress?.({
    percent: 95,
    stage: isUr ? 'پی ڈی ایف سلائیڈ ڈیک مکمل کیا جا رہا ہے...' : 'Assembling PDF slide deck...',
  });
  await yieldFrame();

  return assembleSlideJpegsIntoPdf(jpegPages, 1280, 720);
}

/**
 * Fetches binary studio audio for a given tour slide & language (compressed static MP3 first,
 * then static WAV, falling back to /api/tour-voice generation if not yet cached).
 */
async function fetchTourSlideAudioBytes(
  lang: TourLanguage,
  slideId: string
): Promise<{ bytes: Uint8Array; ext: 'mp3' | 'wav' } | null> {
  const staticCandidates: Array<{ ext: 'mp3' | 'wav'; url: string }> = [
    { ext: 'mp3', url: `/tour-audio/${lang}/${slideId}.mp3?v=2` },
    { ext: 'wav', url: `/tour-audio/${lang}/${slideId}.wav?v=2` },
  ];

  for (const candidate of staticCandidates) {
    try {
      const staticRes = await fetch(candidate.url);
      if (staticRes.ok) {
        const ct = staticRes.headers.get('content-type') || '';
        if (ct.includes('audio') || ct.includes('octet-stream') || ct.includes('mpeg') || ct.includes('wav')) {
          const buf = await staticRes.arrayBuffer();
          if (buf.byteLength > 1000) {
            return { bytes: new Uint8Array(buf), ext: candidate.ext };
          }
        }
      }
    } catch {
      // Try next candidate
    }
  }

  try {
    const apiRes = await fetch(`/api/tour-voice?lang=${lang}&slideId=${encodeURIComponent(slideId)}`);
    if (!apiRes.ok) return null;
    const data = await apiRes.json();
    if (data?.audioBase64) {
      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const mime = String(data.mimeType || '').toLowerCase();
      const ext: 'mp3' | 'wav' = mime.includes('mpeg') || mime.includes('mp3') ? 'mp3' : 'wav';
      return { bytes, ext };
    }
  } catch {
    // Gracefully skip if offline and uncached
  }
  return null;
}

/**
 * Generates a 100% standalone, offline-playable HTML5 interactive presentation player
 * referencing relative `images/*.jpg` and `audio/slide-XX.{mp3|wav}` files inside the ZIP package.
 */
function buildStandaloneOfflineHtmlPlayer(
  lang: TourLanguage,
  imageFileMap: Record<string, string>,
  audioFileMap: Map<string, string>
): string {
  const isUr = lang === 'ur';
  const slidesPayload = SBRAILLE_TOUR_SLIDES.map((s) => ({
    id: s.id,
    index: s.index,
    durationSec: s.durationSec,
    voiceRole: isUr ? s.voiceRoleUr : s.voiceRoleEn,
    platformTag: isUr ? s.platformTagUr : s.platformTagEn,
    title: isUr ? s.titleUr : s.titleEn,
    subtitle: isUr ? s.subtitleUr : s.subtitleEn,
    highlights: isUr ? s.highlightsUr : s.highlightsEn,
    narration: isUr ? s.narrationUr : s.narrationEn,
    image: `images/${imageFileMap[s.imageUrl] || 'hero.jpg'}`,
    audio: audioFileMap.has(s.id) ? `audio/${audioFileMap.get(s.id)}` : null,
  }));

  const safeJson = JSON.stringify(slidesPayload).replace(/</g, '\\u003c');
  const docTitle = isUr
    ? 'ایس بریل ورژن ۱.۰ — مکمل آف لائن عملی ٹور پریزنٹیشن'
    : 'SBraille v1.0 — Complete Offline Practical Tour Presentation';

  return `<!doctype html>
<html lang="${lang}" dir="${isUr ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${docTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: #020617; color: #f8fafc; min-height: 100vh; display: flex; flex-direction: column;
    }
    header {
      background: #0f172a; border-bottom: 1px solid #1e293b; padding: 14px 20px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
    }
    header h1 { margin: 0; font-size: 18px; color: #fbbf24; }
    header p { margin: 2px 0 0; font-size: 12px; color: #94a3b8; }
    main { max-width: 1120px; width: 100%; margin: 18px auto; padding: 0 16px 32px; flex: 1; }
    .stage {
      position: relative; aspect-ratio: 16 / 9; border-radius: 18px; overflow: hidden;
      background: #0f172a; border: 1px solid #334155; box-shadow: 0 24px 60px rgba(0,0,0,0.55);
    }
    .stage img {
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
      transition: transform 10s ease-out;
    }
    .stage.playing img { transform: scale(1.08); }
    .scrim {
      position: absolute; inset: 0;
      background: linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.68) 48%, rgba(2,6,23,0.95) 100%);
    }
    .overlay {
      position: relative; z-index: 2; height: 100%; padding: 24px;
      display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
    }
    .meta { display: flex; flex-wrap: wrap; justify-content: space-between; font-size: 13px; color: #cbd5e1; font-weight: 600; }
    .meta .tag { color: #fbbf24; }
    .headline h2 { margin: 0 0 8px; font-size: clamp(22px, 3vw, 34px); color: #fff; }
    .headline p { margin: 0; font-size: clamp(14px, 1.6vw, 18px); color: #e2e8f0; }
    .highlights {
      margin: 12px 0 0; padding: 14px 18px; list-style: disc; list-style-position: inside;
      background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(251, 191, 36, 0.4); border-radius: 14px;
      font-size: 14px; line-height: 1.65; color: #f8fafc;
    }
    .caption {
      background: rgba(2, 6, 23, 0.88); border: 1px solid rgba(148, 163, 184, 0.35);
      border-radius: 12px; padding: 12px 16px; font-size: 14px; line-height: 1.65; color: #fef3c7;
      max-height: 112px; overflow-y: auto;
    }
    .controls {
      margin-top: 14px; background: #0f172a; border: 1px solid #1e293b; border-radius: 16px;
      padding: 14px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button {
      cursor: pointer; border-radius: 10px; border: 1px solid #334155; background: #1e293b;
      color: #f8fafc; font-weight: 700; font-size: 13px; padding: 10px 16px; min-height: 44px;
    }
    button:hover { background: #334155; }
    button.primary { background: #fbbf24; color: #020617; border-color: #fbbf24; }
    button.primary:hover { background: #fcd34d; }
    .chapters {
      margin-top: 16px; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px;
    }
    .chap {
      text-align: inherit; display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; border-radius: 12px; background: #0f172a; border: 1px solid #1e293b;
    }
    .chap.active { border-color: #fbbf24; background: rgba(251, 191, 36, 0.14); }
    .num {
      width: 28px; height: 28px; border-radius: 8px; background: #1e293b; color: #fbbf24;
      display: inline-flex; align-items: center; justify-content: center; font-weight: 800; flex-shrink: 0;
    }
    .chap.active .num { background: #fbbf24; color: #020617; }
    .chap-title { font-size: 13px; font-weight: 700; color: #fff; }
    .chap-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
    footer { text-align: center; padding: 14px; font-size: 12px; color: #94a3b8; border-top: 1px solid #1e293b; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${docTitle}</h1>
      <p>${isUr ? `شاہد سہیل ظفر کی کاوش · ${SBRAILLE_TOUR_SLIDES.length} ابواب · تمام تصاویر اور اسٹوڈیو وائس اوور شامل ہیں` : `Crafted by Shahid Sohail Zafar · ${SBRAILLE_TOUR_SLIDES.length} Chapters · Complete Images & Multi-Voice Studio Audio Included`}</p>
    </div>
    <div id="statusText" style="font-size:13px;color:#38bdf8;font-weight:700;">1 / ${SBRAILLE_TOUR_SLIDES.length}</div>
  </header>
  <main>
    <div id="stage" class="stage">
      <img id="slideImg" alt="" />
      <div class="scrim"></div>
      <div class="overlay">
        <div class="meta">
          <span id="platformTag" class="tag"></span>
          <span id="voiceRole"></span>
        </div>
        <div class="headline">
          <h2 id="slideTitle"></h2>
          <p id="slideSub"></p>
          <ul id="slideHighlights" class="highlights"></ul>
        </div>
        <div id="slideCaption" class="caption"></div>
      </div>
    </div>

    <div class="controls">
      <div class="btn-row">
        <button id="prevBtn" type="button">${isUr ? 'پچھلی سلائیڈ' : 'Previous'}</button>
        <button id="playBtn" class="primary" type="button">${isUr ? 'مکمل ٹور چلائیں' : 'Play Full Tour'}</button>
        <button id="nextBtn" type="button">${isUr ? 'اگلی سلائیڈ' : 'Next'}</button>
        <button id="musicBtn" type="button" aria-pressed="true">${isUr ? 'میوزک: آن' : 'Music: ON'}</button>
      </div>
      <audio id="voicePlayer" controls aria-label="${isUr ? 'سلائیڈ وائس اوور آڈیو پلیئر' : 'Slide voiceover audio player'}" style="height:40px;max-width:300px;"></audio>
    </div>

    <div id="liveAnnounce" role="status" aria-live="polite" aria-atomic="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;"></div>
    <div id="chapters" class="chapters" role="list" aria-label="${isUr ? 'ٹور کے ابواب' : 'Tour chapters'}"></div>
  </main>
  <footer>SBraille v1.0 · Shahid Sohail Zafar · WhatsApp: +923005155202 · Email: rjssz@live.com</footer>

  <script>
    const SLIDES = ${safeJson};
    let idx = 0;
    let isPlaying = false;
    let musicOn = true;
    let musicCtx = null;
    let musicGain = null;
    let musicTimer = null;

    const stage = document.getElementById('stage');
    const slideImg = document.getElementById('slideImg');
    const platformTag = document.getElementById('platformTag');
    const voiceRole = document.getElementById('voiceRole');
    const slideTitle = document.getElementById('slideTitle');
    const slideSub = document.getElementById('slideSub');
    const slideHighlights = document.getElementById('slideHighlights');
    const slideCaption = document.getElementById('slideCaption');
    const statusText = document.getElementById('statusText');
    const playBtn = document.getElementById('playBtn');
    const musicBtn = document.getElementById('musicBtn');
    const voicePlayer = document.getElementById('voicePlayer');
    const chaptersEl = document.getElementById('chapters');

    function startMusic() {
      if (!musicOn) return;
      try {
        if (!musicCtx) {
          musicCtx = new (window.AudioContext || window.webkitAudioContext)();
          musicGain = musicCtx.createGain();
          musicGain.gain.value = 0.06;
          musicGain.connect(musicCtx.destination);
        }
        if (musicCtx.state === 'suspended') musicCtx.resume();
        if (musicTimer) return;
        const chords = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
        let step = 0;
        const playChord = () => {
          if (!musicCtx || !musicGain || !isPlaying || !musicOn) return;
          const now = musicCtx.currentTime;
          chords[step % chords.length].forEach((freq) => {
            const osc = musicCtx.createOscillator();
            const g = musicCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.22, now + 0.8);
            g.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
            osc.connect(g); g.connect(musicGain);
            osc.start(now); osc.stop(now + 3.9);
          });
          step++;
        };
        playChord();
        musicTimer = setInterval(playChord, 3800);
      } catch {}
    }

    function stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }

    function render(i, autoPlay) {
      idx = Math.max(0, Math.min(SLIDES.length - 1, i));
      const s = SLIDES[idx];
      slideImg.src = s.image;
      slideImg.alt = s.title;
      platformTag.textContent = s.platformTag;
      voiceRole.textContent = s.voiceRole;
      slideTitle.textContent = s.title;
      slideSub.textContent = s.subtitle;
      slideCaption.textContent = s.narration;
      statusText.textContent = s.index + ' / ' + SLIDES.length;
      const liveEl = document.getElementById('liveAnnounce');
      if (liveEl) {
        liveEl.textContent = (${isUr ? "'سلائیڈ '" : "'Slide '"} + s.index + ${isUr ? "' از '" : "' of '"} + SLIDES.length + ': ' + s.title + '. ' + s.subtitle);
      }
      slideHighlights.innerHTML = s.highlights.map(h => '<li>' + h.replace(/</g, '&lt;') + '</li>').join('');

      document.querySelectorAll('.chap').forEach((el, cIdx) => {
        el.classList.toggle('active', cIdx === idx);
      });

      if (s.audio) {
        voicePlayer.src = s.audio;
        if (autoPlay) {
          isPlaying = true;
          stage.classList.add('playing');
          playBtn.textContent = '${isUr ? 'توقف (Pause)' : 'Pause'}';
          startMusic();
          voicePlayer.play().catch(() => {});
        }
      }
    }

    voicePlayer.addEventListener('ended', () => {
      if (isPlaying && idx + 1 < SLIDES.length) {
        setTimeout(() => render(idx + 1, true), 900);
      } else {
        isPlaying = false;
        stage.classList.remove('playing');
        stopMusic();
        playBtn.textContent = '${isUr ? 'مکمل ٹور چلائیں' : 'Play Full Tour'}';
      }
    });

    playBtn.addEventListener('click', () => {
      if (isPlaying) {
        isPlaying = false;
        stage.classList.remove('playing');
        voicePlayer.pause();
        stopMusic();
        playBtn.textContent = '${isUr ? 'مکمل ٹور چلائیں' : 'Play Full Tour'}';
      } else {
        isPlaying = true;
        stage.classList.add('playing');
        playBtn.textContent = '${isUr ? 'توقف (Pause)' : 'Pause'}';
        startMusic();
        if (!voicePlayer.src) render(idx, true);
        else voicePlayer.play().catch(() => render(idx, true));
      }
    });

    document.getElementById('prevBtn').addEventListener('click', () => render(idx - 1, isPlaying));
    document.getElementById('nextBtn').addEventListener('click', () => render(idx + 1, isPlaying));
    musicBtn.addEventListener('click', () => {
      musicOn = !musicOn;
      musicBtn.textContent = musicOn ? '${isUr ? 'میوزک: آن' : 'Music: ON'}' : '${isUr ? 'میوزک: آف' : 'Music: OFF'}';
      if (musicOn && isPlaying) startMusic(); else stopMusic();
    });

    SLIDES.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chap';
      btn.innerHTML = '<span class="num">' + s.index + '</span><div><div class="chap-title">' + s.title.replace(/</g, '&lt;') + '</div><div class="chap-sub">' + s.voiceRole.replace(/</g, '&lt;') + '</div></div>';
      btn.addEventListener('click', () => render(i, isPlaying));
      chaptersEl.appendChild(btn);
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { e.preventDefault(); playBtn.click(); }
      if (e.key === 'ArrowRight') render(idx + 1, isPlaying);
      if (e.key === 'ArrowLeft') render(idx - 1, isPlaying);
    });

    render(0, false);
  </script>
</body>
</html>`;
}

/**
 * Builds the COMPLETE offline Urdu or English presentation bundle (.zip):
 * - Standalone offline HTML5 player (`index.html`)
 * - All 5 bespoke high-res slide images (`images/*.jpg`)
 * - All 10 recorded natural multi-voice WAV narrations (`audio/slide-01.wav` .. `slide-10.wav`)
 * - Complete 10-slide printable widescreen PDF (`SBraille_v1_Tour_{Urdu|English}_Slides.pdf`)
 * - Structured JSON metadata + human-readable README (`data/presentation.json`, `README.txt`)
 */
export async function buildCompleteTourZipBlob(
  lang: TourLanguage,
  onProgress?: (info: TourExportProgress) => void
): Promise<Blob> {
  const isUr = lang === 'ur';
  const langLabel = isUr ? 'Urdu' : 'English';
  const zip = new JSZip();

  onProgress?.({
    percent: 4,
    stage: isUr ? 'پریزنٹیشن پیکج تیار کیا جا رہا ہے...' : 'Initializing offline presentation package...',
  });

  // 1. Pack all 5 high-resolution slide photographs into images/
  const imageEntries: Array<[string, string]> = [
    [TOUR_IMAGES.heroStudio, '01_sbraille_studio.jpg'],
    [TOUR_IMAGES.androidMobile, '02_android_talkback.jpg'],
    [TOUR_IMAGES.appleVoiceover, '03_apple_voiceover.jpg'],
    [TOUR_IMAGES.windowsPerkins, '04_windows_perkins.jpg'],
    [TOUR_IMAGES.urduProofread, '05_urdu_proofread.jpg'],
  ];
  const imageFileMap: Record<string, string> = {};
  const imagesFolder = zip.folder('images');

  for (let i = 0; i < imageEntries.length; i++) {
    const [url, fileName] = imageEntries[i];
    imageFileMap[url] = fileName;
    onProgress?.({
      percent: 6 + Math.round(((i + 1) / imageEntries.length) * 14),
      stage: isUr
        ? `تصویر ${i + 1} از ${imageEntries.length} شامل کی جا رہی ہے...`
        : `Packing slide image ${i + 1} of ${imageEntries.length}...`,
    });
    try {
      const res = await fetch(url);
      if (res.ok) {
        const bytes = new Uint8Array(await res.arrayBuffer());
        imagesFolder?.file(fileName, bytes);
      }
    } catch {
      // Continue even if an image fetch fails offline
    }
  }

  // 2. Pack all 10 recorded natural multi-voice studio narrations (MP3/WAV) into audio/
  const audioFolder = zip.folder('audio');
  const audioFileMap = new Map<string, string>();
  for (let i = 0; i < SBRAILLE_TOUR_SLIDES.length; i++) {
    const slide = SBRAILLE_TOUR_SLIDES[i];
    onProgress?.({
      percent: 22 + Math.round(((i + 1) / SBRAILLE_TOUR_SLIDES.length) * 42),
      stage: isUr
        ? `اسٹوڈیو وائس اوور ${i + 1} از ${SBRAILLE_TOUR_SLIDES.length} (${slide.voiceName}) شامل کیا جا رہا ہے...`
        : `Packing recorded voiceover ${i + 1} of ${SBRAILLE_TOUR_SLIDES.length} (${slide.voiceName})...`,
    });
    const audioResult = await fetchTourSlideAudioBytes(lang, slide.id);
    if (audioResult && audioResult.bytes.byteLength > 0) {
      const fileName = `${slide.id}.${audioResult.ext}`;
      audioFolder?.file(fileName, audioResult.bytes);
      audioFileMap.set(slide.id, fileName);
    }
  }

  // 3. Generate and include the widescreen PDF deck
  onProgress?.({
    percent: 68,
    stage: isUr
      ? `${SBRAILLE_TOUR_SLIDES.length} سلائیڈز کی پی ڈی ایف تیار کی جا رہی ہے...`
      : `Building ${SBRAILLE_TOUR_SLIDES.length}-slide widescreen PDF deck...`,
  });
  const pdfBlob = await buildTourSlidesPdfBlob(lang);
  const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
  zip.file(`SBraille_v1_Tour_${langLabel}_Slides.pdf`, pdfBytes);

  // 4. Add standalone offline HTML5 player + structured JSON + README
  onProgress?.({
    percent: 82,
    stage: isUr ? 'آف لائن انٹرایکٹو پلیئر اور ڈیٹا شامل کیا جا رہا ہے...' : 'Writing offline interactive player & data...',
  });

  const htmlPlayer = buildStandaloneOfflineHtmlPlayer(lang, imageFileMap, audioFileMap);
  zip.file('index.html', htmlPlayer);

  const structuredData = {
    app: 'SBraille v1.0',
    creator: 'Shahid Sohail Zafar',
    contact: { whatsapp: '+923005155202', email: 'rjssz@live.com' },
    language: lang,
    languageLabel: langLabel,
    totalDurationSeconds: TOUR_TOTAL_DURATION_SEC,
    recordedVoiceCount: audioFileMap.size,
    slides: SBRAILLE_TOUR_SLIDES.map((s) => ({
      id: s.id,
      index: s.index,
      durationSec: s.durationSec,
      voiceName: s.voiceName,
      voiceRole: isUr ? s.voiceRoleUr : s.voiceRoleEn,
      platformTag: isUr ? s.platformTagUr : s.platformTagEn,
      title: isUr ? s.titleUr : s.titleEn,
      subtitle: isUr ? s.subtitleUr : s.subtitleEn,
      highlights: isUr ? s.highlightsUr : s.highlightsEn,
      narration: isUr ? s.narrationUr : s.narrationEn,
      imageFile: `images/${imageFileMap[s.imageUrl]}`,
      audioFile: audioFileMap.has(s.id) ? `audio/${audioFileMap.get(s.id)}` : null,
    })),
  };
  zip.folder('data')?.file('presentation.json', JSON.stringify(structuredData, null, 2));

  const readmeText = isUr
    ? [
        'ایس بریل ورژن ۱.۰ — مکمل آف لائن عملی ٹور پریزنٹیشن پیکج (اردو)',
        'تیار کنندہ: شاہد سہیل ظفر | WhatsApp: +923005155202 | Email: rjssz@live.com',
        '',
        'اس پیکج میں کیا شامل ہے:',
        '1. index.html — مکمل آف لائن انٹرایکٹو سلائیڈز پلیئر (بغیر انٹرنیٹ کسی بھی براؤزر میں کھولیں)',
        `2. audio/slide-01.mp3 تا slide-${String(SBRAILLE_TOUR_SLIDES.length).padStart(2, '0')}.mp3 — تمام ${SBRAILLE_TOUR_SLIDES.length} ابواب کی مختلف قدرتی آوازوں میں ریکارڈ شدہ اردو وائس اوور`,
        '3. images/ — تمام اعلیٰ معیار کی پریزنٹیشن تصاویر',
        `4. SBraille_v1_Tour_Urdu_Slides.pdf — پرنٹ یا شیئر کرنے کے لیے ${SBRAILLE_TOUR_SLIDES.length} سلائیڈز کی مکمل پی ڈی ایف`,
        '5. data/presentation.json — مکمل اسکرپٹ، نکات اور ڈیٹا',
        '',
        'استعمال کا طریقہ: اس ZIP فائل کو Extract کریں اور index.html پر ڈبل کلک کریں۔',
      ].join('\n')
    : [
        'SBraille v1.0 — Complete Offline Practical Tour Presentation Package (English)',
        'Crafted by Shahid Sohail Zafar | WhatsApp: +923005155202 | Email: rjssz@live.com',
        '',
        'What is inside this package:',
        '1. index.html — Standalone offline HTML5 interactive slideshow player (double-click to open anywhere with zero internet)',
        `2. audio/slide-01.mp3 to slide-${String(SBRAILLE_TOUR_SLIDES.length).padStart(2, '0')}.mp3 — All ${SBRAILLE_TOUR_SLIDES.length} recorded multi-voice studio narrations`,
        '3. images/ — All 5 high-resolution editorial presentation images',
        `4. SBraille_v1_Tour_English_Slides.pdf — Printable 16:9 widescreen ${SBRAILLE_TOUR_SLIDES.length}-slide PDF deck`,
        '5. data/presentation.json — Complete structured slide data, voice credits, and transcripts',
        '',
        'How to use: Extract this ZIP folder and open index.html in any web browser.',
      ].join('\n');

  zip.file('README.txt', readmeText);

  onProgress?.({
    percent: 90,
    stage: isUr ? 'ZIP آرکائیو کمپریس کیا جا رہا ہے...' : 'Compressing complete offline ZIP archive...',
  });

  const zipBlob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } },
    (meta) => {
      onProgress?.({
        percent: Math.min(99, 90 + Math.round((meta.percent / 100) * 9)),
        stage: isUr
          ? `ZIP فائل تیار ہو رہی ہے (${Math.round(meta.percent)}%)...`
          : `Finalizing ZIP archive (${Math.round(meta.percent)}%)...`,
      });
    }
  );

  onProgress?.({
    percent: 100,
    stage: isUr ? 'مکمل پریزنٹیشن پیکج ڈاؤن لوڈ کے لیے تیار ہے!' : 'Complete offline presentation package ready!',
  });

  return zipBlob;
}

export interface RenderedMp4Result {
  url: string;
  filename: string;
  sizeBytes: number;
  cached: boolean;
}

/**
 * Renders all 10 1280x720 HD slide frames (with full Urdu RTL or English typography)
 * and builds a universal H.264 + AAC .mp4 video on the server combining all 10 studio
 * multi-voice WAV tracks and a subtle copyright-free ambient music bed.
 */
export async function buildCompleteTourMp4Video(
  lang: TourLanguage,
  onProgress?: (info: TourExportProgress) => void
): Promise<RenderedMp4Result> {
  const isUr = lang === 'ur';

  onProgress?.({
    percent: 8,
    stage: isUr ? 'سلائیڈز کی تصاویر لوڈ کی جا رہی ہیں...' : 'Loading presentation imagery for MP4...',
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  const imageCache = new Map<string, HTMLImageElement | null>();
  const uniqueUrls = Array.from(new Set(SBRAILLE_TOUR_SLIDES.map((s) => s.imageUrl)));
  for (const url of uniqueUrls) {
    imageCache.set(url, await loadImageElement(url));
  }

  const frames: Array<{ slideId: string; imageBase64: string }> = [];
  for (let i = 0; i < SBRAILLE_TOUR_SLIDES.length; i++) {
    const slide = SBRAILLE_TOUR_SLIDES[i];
    onProgress?.({
      percent: 12 + Math.round(((i + 1) / SBRAILLE_TOUR_SLIDES.length) * 38),
      stage: isUr
        ? `ایچ ڈی فریم ${i + 1} از ${SBRAILLE_TOUR_SLIDES.length} تیار کیا جا رہا ہے...`
        : `Preparing HD slide frame ${i + 1} of ${SBRAILLE_TOUR_SLIDES.length}...`,
    });
    await yieldFrame();

    renderTourSlideCanvasFrame(ctx, slide, lang, imageCache.get(slide.imageUrl) || null, {
      progressRatio: (i + 1) / SBRAILLE_TOUR_SLIDES.length,
    });
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.88);
    frames.push({ slideId: slide.id, imageBase64 });
  }

  onProgress?.({
    percent: 58,
    stage: isUr
      ? `تمام ${SBRAILLE_TOUR_SLIDES.length} اسٹوڈیو آوازوں اور میوزک کے ساتھ یونیورسل MP4 ویڈیو انکوڈ ہو رہی ہے...`
      : `Encoding universal H.264/AAC MP4 video with all ${SBRAILLE_TOUR_SLIDES.length} studio voices & music...`,
  });

  const res = await fetch('/api/tour-video-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang, frames, force: true }),
  });

  const data = await res.json();
  if (!res.ok || !data?.url) {
    throw new Error(data?.error || `Server MP4 rendering failed (${res.status})`);
  }

  onProgress?.({
    percent: 100,
    stage: isUr
      ? 'یونیورسل MP4 ویڈیو تیار ہے اور ڈاؤن لوڈ شروع ہو گیا!'
      : 'Universal HD MP4 video ready and downloading!',
  });

  return {
    url: data.url as string,
    filename: (data.filename as string) || `SBraille_v1_Tour_${isUr ? 'Urdu' : 'English'}.mp4`,
    sizeBytes: Number(data.sizeBytes) || 0,
    cached: Boolean(data.cached),
  };
}

/**
 * Converts a browser-captured WebM stream into a universal H.264 + AAC MP4 Blob via server FFmpeg.
 */
export async function convertWebmBlobToMp4Blob(sourceBlob: Blob): Promise<Blob> {
  if (sourceBlob.type.includes('mp4')) {
    return sourceBlob;
  }
  const res = await fetch('/api/convert-webm-to-mp4', {
    method: 'POST',
    headers: { 'Content-Type': sourceBlob.type || 'video/webm' },
    body: sourceBlob,
  });
  if (!res.ok) {
    throw new Error(`MP4 conversion failed (${res.status})`);
  }
  return await res.blob();
}

