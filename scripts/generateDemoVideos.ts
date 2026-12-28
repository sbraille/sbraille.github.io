import 'dotenv/config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { createRequire } from 'module';
import {
  DEMO_VIDEO_FILES,
  DemoLanguage,
  DemoSceneItem,
  SBRAILLE_DEMO_SCENES,
} from '../src/data/sbrailleDemoData.ts';
import {
  DEMO_CANVAS_HEIGHT,
  DEMO_CANVAS_WIDTH,
  renderDemoFrame,
} from '../src/utils/demoCanvasRenderer.ts';

const require = createRequire(import.meta.url);
const ffmpegPath: string = (() => {
  for (const candidate of ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/opt/homebrew/bin/ffmpeg']) {
    if (fs.existsSync(candidate)) return candidate;
  }
  try {
    return require('ffmpeg-static');
  } catch {
    return 'ffmpeg';
  }
})();
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const ROOT = path.resolve(import.meta.dirname, '..');
const DEMO_AUDIO_DIR = path.join(ROOT, 'public', 'demo-audio');
const DEMO_VIDEO_DIR = path.join(ROOT, 'public', 'demo-video');
const TMP_DIR = path.join(os.tmpdir(), 'sbraille-studio-demo-v4');

const FPS = 12;
const SR = 44100; // Broadcast 44.1kHz stereo bed + SFX

function registerSystemFonts() {
  const candidates = [
    ['/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', 'Noto Sans'],
    ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Noto Sans'],
    ['/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf', 'JetBrains Mono'],
    ['/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf', 'Noto Naskh Arabic'],
    ['/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf', 'Noto Naskh Arabic'],
    ['/usr/share/fonts/truetype/noto/NotoNastaliqUrdu-Regular.ttf', 'Noto Nastaliq Urdu'],
    ['/usr/share/fonts/truetype/noto/NotoNastaliqUrdu-Bold.ttf', 'Noto Nastaliq Urdu'],
    ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'DejaVu Sans'],
    ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 'DejaVu Sans Mono'],
  ];
  for (const [fontPath, family] of candidates) {
    try {
      if (fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, family);
    } catch {
      // ignore
    }
  }
}

function writeStereoWav(filePath: string, left: Float32Array, right: Float32Array, sampleRate = SR) {
  const frames = left.length;
  const buf = Buffer.alloc(44 + frames * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + frames * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(frames * 4, 40);
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(filePath, buf);
}

// 1) Synthesize a clearer, richer stereo background music bed (pad + gentle melodic arpeggio + soft pulse)
//    Kept in its own WAV so FFmpeg can sidechain-duck it smoothly under the narrator without touching SFX!
function synthesizeStudioMusic(scene: DemoSceneItem, totalSec: number, outWavPath: string) {
  const n = Math.floor(totalSec * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const chordSet = [
    [130.81, 196.0, 261.63, 329.63, 392.0], // Cmaj
    [196.0, 246.94, 293.66, 392.0, 493.88], // Gmaj
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [164.81, 196.0, 246.94, 329.63, 392.0], // Em7
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
    [174.61, 220.0, 261.63, 349.23, 440.0], // Fmaj
    [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
    [196.0, 246.94, 293.66, 349.23, 440.0], // G9
    [174.61, 220.0, 261.63, 329.63, 440.0], // Fmaj7
    [130.81, 196.0, 261.63, 329.63, 523.25], // C resolving closing
  ];
  const baseChord = chordSet[(scene.index - 1) % chordSet.length];
  const nextChord = chordSet[scene.index % chordSet.length];

  // Warm stereo pad with subtle harmonic shimmer so it reads clearly on phone & laptop speakers
  const arpPeriod = 0.6; // 100 BPM gentle plucked piano-like note
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const progress = t / totalSec;
    const envIn = Math.min(1, t / 0.55);
    const envOut = Math.min(1, (totalSec - t) / 0.9);
    const env = envIn * envOut;

    const blend = Math.max(0, Math.min(1, (progress - 0.45) * 1.8));
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < baseChord.length; k++) {
      const f = baseChord[k] * (1 - blend) + nextChord[k] * blend;
      const w = k === 0 ? 0.34 : 0.2 / (1 + k * 0.14);
      const detune = k % 2 === 0 ? 0.0028 : -0.0028;
      const lfo = 0.84 + 0.16 * Math.sin(2 * Math.PI * (0.2 + k * 0.06) * t);
      const fL = f * (1 - detune);
      const fR = f * (1 + detune);
      // Fundamental + gentle 2nd harmonic warmth for clarity on small speakers
      padL += w * lfo * (Math.sin(2 * Math.PI * fL * t) * 0.82 + Math.sin(4 * Math.PI * fL * t) * 0.18);
      padR += w * lfo * (Math.sin(2 * Math.PI * fR * t) * 0.82 + Math.sin(4 * Math.PI * fR * t) * 0.18);
    }

    // Gentle melodic studio arpeggio pluck (adds unmistakable clarity & warmth)
    const stepIdx = Math.floor(t / arpPeriod);
    const stepT = t - stepIdx * arpPeriod;
    const arpFreq = baseChord[stepIdx % baseChord.length] * (stepIdx % 5 === 4 ? 2 : 1) * (1 - blend)
      + nextChord[stepIdx % nextChord.length] * (stepIdx % 5 === 4 ? 2 : 1) * blend;
    const arpEnv = Math.min(1, stepT / 0.012) * Math.exp(-stepT * 4.8);
    const arpSig =
      (Math.sin(2 * Math.PI * arpFreq * stepT) * 0.72 +
        Math.sin(4 * Math.PI * arpFreq * stepT) * 0.22 +
        Math.sin(6 * Math.PI * arpFreq * stepT) * 0.06) * arpEnv * 0.28;
    const pan = stepIdx % 2 === 0 ? -0.35 : 0.35;
    const arpL = arpSig * Math.cos(((pan + 1) * Math.PI) / 4);
    const arpR = arpSig * Math.sin(((pan + 1) * Math.PI) / 4);

    // Subtle soft warm bass pulse (100 BPM)
    const beatPos = (t * 1.6666) % 1;
    const pulse = Math.exp(-beatPos * 7.5) * 0.22;
    const softPulse = pulse * Math.sin(2 * Math.PI * baseChord[0] * 0.5 * t);

    // Clearer, richer music level — still respectful of narration after sidechain ducking
    const bedGain = scene.sfxProfile === 'intro-chime' && t < 1.9
      ? 0.24
      : scene.sfxProfile === 'closing-swell' && t > totalSec - 2.9
      ? 0.26
      : 0.15;

    L[i] = (padL + arpL + softPulse) * env * bedGain;
    R[i] = (padR + arpR + softPulse) * env * bedGain;
  }

  writeStereoWav(outWavPath, L, R, SR);
}

// 2) Synthesize punchy, louder, crystal-clear real tactile sound effects per scene
function synthesizeStudioSfx(scene: DemoSceneItem, totalSec: number, outWavPath: string) {
  const n = Math.floor(totalSec * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const addChime = (startSec: number, freq: number, durSec: number, gain: number, pan = 0) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const dt = k / SR;
      const env = Math.min(1, dt / 0.005) * Math.exp(-dt * (2.9 / durSec));
      const sig =
        Math.sin(2 * Math.PI * freq * dt) * 0.62 +
        Math.sin(2 * Math.PI * freq * 2.0 * dt) * 0.26 +
        Math.sin(2 * Math.PI * freq * 3.01 * dt) * 0.12;
      L[startIdx + k] += sig * env * gL;
      R[startIdx + k] += sig * env * gR;
    }
  };

  const addClick = (startSec: number, freq: number, gain: number, pan = 0) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(0.044 * SR);
    const gL = gain * (pan <= 0 ? 1 : 0.7);
    const gR = gain * (pan >= 0 ? 1 : 0.7);
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const dt = k / SR;
      const env = Math.min(1, dt / 0.0015) * Math.exp(-dt * 115);
      const noise = (Math.sin(k * 12.9898) * 43758.5453) % 1;
      const sig =
        Math.sin(2 * Math.PI * freq * dt) * 0.58 +
        Math.sin(2 * Math.PI * freq * 1.9 * dt) * 0.18 +
        noise * 0.28;
      L[startIdx + k] += sig * env * gL;
      R[startIdx + k] += sig * env * gR;
    }
  };

  const addWhoosh = (startSec: number, durSec: number, gain: number) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    let lpL = 0;
    let lpR = 0;
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const u = k / len;
      const env = Math.sin(u * Math.PI) ** 1.4;
      const alpha = 0.06 + 0.22 * Math.sin(u * Math.PI);
      const nL = Math.sin(k * 0.713 + 1.3) * 0.5 + ((Math.sin(k * 78.233) * 1941.3) % 1) * 0.5;
      const nR = Math.sin(k * 0.691 + 2.7) * 0.5 + ((Math.sin(k * 63.171) * 2387.1) % 1) * 0.5;
      lpL += alpha * (nL - lpL);
      lpR += alpha * (nR - lpR);
      L[startIdx + k] += lpL * env * gain;
      R[startIdx + k] += lpR * env * gain;
    }
  };

  // Crisp stereo transition whoosh on every scene entry
  addWhoosh(0.02, 0.52, 0.34);

  switch (scene.sfxProfile) {
    case 'intro-chime':
      addChime(0.04, 523.25, 1.5, 0.36, -0.35);
      addChime(0.16, 659.25, 1.6, 0.36, -0.05);
      addChime(0.28, 783.99, 1.9, 0.40, 0.25);
      addChime(0.42, 1046.5, 2.3, 0.38, 0.0);
      break;
    case 'ui-ticks':
      [1.8, 3.8, 5.9, 8.1, 10.4, 12.6].forEach((sec, idx) => {
        if (sec < totalSec - 1) addClick(sec, 760 + idx * 60, 0.28, idx % 2 === 0 ? -0.3 : 0.3);
      });
      addChime(Math.max(3, totalSec * 0.78), 880, 0.75, 0.26, 0.1);
      break;
    case 'perkins-bell':
      // Crisp, unmistakable Perkins 6-key typing clicks
      for (let t = 1.4; t < totalSec - 3.6; t += 0.34) {
        if (Math.sin(t * 1.9) > -0.35) addClick(t, 460 + ((Math.floor(t * 10) % 5) * 52), 0.27, -0.18);
      }
      // Classic bright 5-cell brass margin bell!
      addChime(Math.max(4, totalSec * 0.62), 2093, 1.4, 0.38, 0.28);
      addChime(Math.max(4, totalSec * 0.62) + 0.015, 4186, 0.9, 0.18, 0.28);
      break;
    case 'touch-chords':
      [1.6, 2.8, 4.1, 5.4, 6.8, 8.2, 9.8, 11.4].forEach((sec, i) => {
        if (sec < totalSec - 1.5) {
          addClick(sec, 640 + (i % 3) * 90, 0.26, i % 2 === 0 ? -0.32 : 0.32);
        }
      });
      addChime(totalSec * 0.70, 659.25, 0.95, 0.30, -0.15);
      addChime(totalSec * 0.70 + 0.11, 987.77, 1.1, 0.32, 0.20);
      break;
    case 'display-ripple':
      for (let i = 0; i < 6; i++) {
        addClick(2.0 + i * 0.12, 920 + i * 95, 0.21, -0.6 + i * 0.24);
      }
      addWhoosh(totalSec * 0.52, 0.45, 0.28);
      addChime(totalSec * 0.54, 783.99, 0.85, 0.28, 0.0);
      break;
    case 'offline-ping':
      addChime(totalSec * 0.46, 587.33, 0.85, 0.30, -0.22);
      addChime(totalSec * 0.46 + 0.12, 880.0, 1.15, 0.34, 0.22);
      break;
    case 'urdu-shimmer':
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        addChime(0.9 + i * 0.14, f, 1.35, 0.26, -0.4 + i * 0.26);
      });
      break;
    case 'save-chime':
      [totalSec * 0.28, totalSec * 0.42, totalSec * 0.56, totalSec * 0.70].forEach((sec, i) => {
        addChime(sec, 620 + i * 118, 0.9, 0.30, -0.25 + i * 0.16);
      });
      break;
    case 'embosser-feed':
      for (let t = 1.4; t < Math.min(totalSec - 2.0, 12.0); t += 0.22) {
        addClick(t, 290 + (Math.floor(t * 7) % 3) * 40, 0.21, -0.24);
      }
      addChime(totalSec * 0.72, 783.99, 1.1, 0.28, 0.22);
      break;
    case 'pricing-chime':
      addChime(0.45, 587.33, 1.2, 0.30, -0.25);
      addChime(0.62, 880.0, 1.5, 0.32, 0.25);
      addChime(totalSec * 0.5, 659.25, 1.0, 0.22, 0.0);
      break;
    case 'closing-swell':
      addChime(Math.max(0.2, totalSec - 2.8), 261.63, 2.5, 0.30, -0.35);
      addChime(Math.max(0.4, totalSec - 2.55), 329.63, 2.4, 0.30, -0.1);
      addChime(Math.max(0.6, totalSec - 2.3), 392.0, 2.2, 0.32, 0.15);
      addChime(Math.max(0.8, totalSec - 2.0), 523.25, 2.1, 0.36, 0.35);
      break;
  }

  writeStereoWav(outWavPath, L, R, SR);
}

function getMediaDurationSec(filePath: string, fallbackSec: number): number {
  try {
    execFileSync(ffmpegPath, ['-i', filePath], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (err: unknown) {
    const stderr = (err as { stderr?: Buffer })?.stderr?.toString('utf8') || '';
    const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (match) {
      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const s = parseFloat(match[3]);
      const total = h * 3600 + m * 60 + s;
      if (Number.isFinite(total) && total > 0.5) return total;
    }
  }
  return fallbackSec;
}

async function renderSceneMp4(
  scene: DemoSceneItem,
  lang: DemoLanguage,
  voicePath: string,
  narrationDurationSec: number,
  musicWavPath: string,
  sfxWavPath: string,
  outMp4Path: string,
  globalStartSec: number
): Promise<number> {
  const leadInSec = scene.index === 1 ? 0.5 : 0.25;
  const tailOutSec = scene.index === SBRAILLE_DEMO_SCENES.length ? 2.6 : 0.65;
  const totalSec = leadInSec + narrationDurationSec + tailOutSec;
  const totalFrames = Math.max(FPS, Math.ceil(totalSec * FPS));

  synthesizeStudioMusic(scene, totalSec, musicWavPath);
  synthesizeStudioSfx(scene, totalSec, sfxWavPath);

  const canvas = createCanvas(DEMO_CANVAS_WIDTH, DEMO_CANVAS_HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const fonts = {
    sans: '"Noto Sans", "DejaVu Sans", sans-serif',
    mono: '"JetBrains Mono", "DejaVu Sans Mono", monospace',
    urdu: '"Noto Naskh Arabic", "Noto Nastaliq Urdu", "DejaVu Sans", sans-serif',
  };

  // Studio mastering chain:
  // - Warm crisp narrator EQ split into [vo_main] and [vo_sc] (sidechain trigger)
  // - Sidechain-compress background music smoothly under narration (clear & audible without overpowering voice!)
  // - Punchy stereo SFX mixed directly without being ducked
  // - Gentle peak limiter so max_volume stays safely under -0.5 dB with zero distortion
  const delayMs = Math.round(leadInSec * 1000);
  const filterComplex = [
    `[1:a]aresample=${SR},pan=stereo|c0=c0|c1=c0,highpass=f=75,equalizer=f=180:t=q:w=1.2:g=1.6,equalizer=f=3200:t=q:w=1.6:g=1.8,adelay=${delayMs}|${delayMs},apad=pad_dur=${tailOutSec.toFixed(2)},atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=1.18,asplit=2[vo_main][vo_sc]`,
    `[2:a]aresample=${SR},atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.98[mus_raw]`,
    `[mus_raw][vo_sc]sidechaincompress=threshold=0.06:ratio=2.8:attack=120:release=420:makeup=1.05[mus_duck]`,
    `[3:a]aresample=${SR},atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=1.05[sfx]`,
    `[vo_main][mus_duck][sfx]amix=inputs=3:duration=first:weights=1.15 0.85 1.0:normalize=0,volume=-2.0dB,alimiter=limit=0.89:attack=5:release=50:level=false[aout]`,
  ].join(';');

  const ffmpegArgs = [
    '-y',
    '-f', 'rawvideo',
    '-pixel_format', 'rgba',
    '-video_size', `${DEMO_CANVAS_WIDTH}x${DEMO_CANVAS_HEIGHT}`,
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-i', voicePath,
    '-i', musicWavPath,
    '-i', sfxWavPath,
    '-filter_complex', filterComplex,
    '-map', '0:v:0',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'animation',
    '-crf', '24',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', String(SR),
    '-ac', '2',
    '-shortest',
    outMp4Path,
  ];

  await new Promise<void>((resolve, reject) => {
    const proc = spawn(ffmpegPath, ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderrBuf = '';
    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
    });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg scene ${scene.id} failed (${code}): ${stderrBuf.slice(-450)}`));
    });

    (async () => {
      try {
        for (let f = 0; f < totalFrames; f++) {
          const sceneProgress = f / Math.max(1, totalFrames - 1);
          renderDemoFrame(
            ctx,
            scene,
            lang,
            sceneProgress,
            globalStartSec + f / FPS,
            SBRAILLE_DEMO_SCENES.length,
            fonts
          );
          const imgData = ctx.getImageData(0, 0, DEMO_CANVAS_WIDTH, DEMO_CANVAS_HEIGHT);
          const rawBuf = Buffer.from(imgData.data.buffer, imgData.data.byteOffset, imgData.data.byteLength);
          if (!proc.stdin.write(rawBuf)) {
            await new Promise<void>((res) => proc.stdin.once('drain', () => res()));
          }
        }
        proc.stdin.end();
      } catch (err) {
        proc.kill('SIGKILL');
        reject(err);
      }
    })();
  });

  console.log(`  [MP4 v3] ${lang}/${scene.id} frames=${totalFrames} dur=${totalSec.toFixed(2)}s sfx=${scene.sfxProfile}`);
  return totalSec;
}

async function buildLanguage(lang: DemoLanguage) {
  console.log(`\n=== Building Enhanced STUDIO v3 ${lang.toUpperCase()} Video (11 Scenes) ===`);
  const langTmp = path.join(TMP_DIR, lang);
  const langAudioOut = path.join(DEMO_AUDIO_DIR, lang);
  fs.mkdirSync(langTmp, { recursive: true });
  fs.mkdirSync(DEMO_VIDEO_DIR, { recursive: true });

  const sceneManifest: Record<string, { durationSec: number; voiceUsed: string; sfxProfile: string }> = {};
  const partPaths: string[] = [];
  let globalStartSec = 0;

  for (const scene of SBRAILLE_DEMO_SCENES) {
    const mp3Path = path.join(langAudioOut, `${scene.id}.mp3`);
    if (!fs.existsSync(mp3Path)) {
      throw new Error(`Missing existing narration clip: ${mp3Path}`);
    }
    const durationSec = getMediaDurationSec(mp3Path, scene.estimatedSec);
    const musicWavPath = path.join(langTmp, `${scene.id}-music.wav`);
    const sfxWavPath = path.join(langTmp, `${scene.id}-sfx.wav`);
    const partMp4 = path.join(langTmp, `${scene.id}.mp4`);

    const actualPartDur = await renderSceneMp4(
      scene,
      lang,
      mp3Path,
      durationSec,
      musicWavPath,
      sfxWavPath,
      partMp4,
      globalStartSec
    );
    partPaths.push(partMp4);
    sceneManifest[scene.id] = {
      durationSec: Number(actualPartDur.toFixed(2)),
      voiceUsed: scene.voiceName,
      sfxProfile: scene.sfxProfile,
    };
    globalStartSec += actualPartDur;
  }

  const listFile = path.join(langTmp, 'concat.txt');
  fs.writeFileSync(
    listFile,
    partPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
    'utf8'
  );

  const finalMp4 = path.join(DEMO_VIDEO_DIR, DEMO_VIDEO_FILES[lang]);
  execFileSync(
    ffmpegPath,
    ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', finalMp4],
    { stdio: 'inherit' }
  );

  const stat = fs.statSync(finalMp4);
  console.log(`=== DONE v3 ${lang.toUpperCase()}: ${DEMO_VIDEO_FILES[lang]} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${globalStartSec.toFixed(1)}s) ===`);
  return { totalSec: Number(globalStartSec.toFixed(2)), scenes: sceneManifest, file: DEMO_VIDEO_FILES[lang], sizeBytes: stat.size };
}

async function main() {
  registerSystemFonts();
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const en = await buildLanguage('en');
  const ur = await buildLanguage('ur');

  const manifest = {
    version: '4.0-studio-github-io-rjssz-verified',
    generatedAt: new Date().toISOString(),
    fps: FPS,
    resolution: `${DEMO_CANVAS_WIDTH}x${DEMO_CANVAS_HEIGHT}`,
    sceneCount: SBRAILLE_DEMO_SCENES.length,
    en,
    ur,
  };
  fs.mkdirSync(DEMO_AUDIO_DIR, { recursive: true });
  fs.writeFileSync(path.join(DEMO_AUDIO_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\nStudio v3 manifest written to public/demo-audio/manifest.json');
}

main().catch((err) => {
  console.error('Studio v3 demo generation failed:', err);
  process.exit(1);
});
