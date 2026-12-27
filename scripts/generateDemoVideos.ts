import 'dotenv/config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { createRequire } from 'module';
import { GoogleGenAI } from '@google/genai';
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
const ffmpegPath: string = require('ffmpeg-static');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const ROOT = path.resolve(import.meta.dirname, '..');
const DEMO_AUDIO_DIR = path.join(ROOT, 'public', 'demo-audio');
const DEMO_VIDEO_DIR = path.join(ROOT, 'public', 'demo-video');
const TMP_DIR = path.join(os.tmpdir(), 'sbraille-studio-demo-v2');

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

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    apiVersion: 'v1beta',
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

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

// Synthesize rich studio background music + timed real sound effects per scene
function synthesizeStudioBedAndSfx(
  scene: DemoSceneItem,
  totalSec: number,
  outWavPath: string
) {
  const n = Math.floor(totalSec * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // Lush studio chord progression (C major / G / Am / F / Dm / Em feel rotating cleanly)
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

  // 1) Warm Stereo Ambient Studio Music Pad + Gentle Pulse
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const progress = t / totalSec;
    const envIn = Math.min(1, t / 0.8);
    const envOut = Math.min(1, (totalSec - t) / 1.0);
    const env = envIn * envOut;

    const blend = Math.max(0, Math.min(1, (progress - 0.5) * 2));
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < baseChord.length; k++) {
      const f = baseChord[k] * (1 - blend) + nextChord[k] * blend;
      const w = k === 0 ? 0.34 : 0.16 / (1 + k * 0.15);
      const detune = (k % 2 === 0 ? 0.0022 : -0.0022);
      const lfo = 0.86 + 0.14 * Math.sin(2 * Math.PI * (0.18 + k * 0.05) * t);
      padL += w * lfo * Math.sin(2 * Math.PI * f * (1 - detune) * t);
      padR += w * lfo * Math.sin(2 * Math.PI * f * (1 + detune) * t);
    }
    // Very soft gentle studio pulse (100 BPM subtle heartbeat shimmer)
    const beatPos = (t * 1.666) % 1;
    const pulse = Math.exp(-beatPos * 9) * 0.12;
    const softPulse = pulse * Math.sin(2 * Math.PI * baseChord[0] * 0.5 * t);

    // Subtle music bed level so voiceover is crystal-clear for blind listeners
    const bedGain = scene.sfxProfile === 'intro-chime' && t < 1.8
      ? 0.095
      : scene.sfxProfile === 'closing-swell' && t > totalSec - 2.6
      ? 0.11
      : 0.048;

    L[i] += (padL + softPulse) * env * bedGain;
    R[i] += (padR + softPulse) * env * bedGain;
  }

  // Helper: add a crisp bell / chime note
  const addChime = (startSec: number, freq: number, durSec: number, gain: number, pan = 0) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const dt = k / SR;
      const env = Math.min(1, dt / 0.008) * Math.exp(-dt * (3.2 / durSec));
      const sig =
        Math.sin(2 * Math.PI * freq * dt) * 0.7 +
        Math.sin(2 * Math.PI * freq * 2.0 * dt) * 0.2 +
        Math.sin(2 * Math.PI * freq * 3.01 * dt) * 0.1;
      L[startIdx + k] += sig * env * gL;
      R[startIdx + k] += sig * env * gR;
    }
  };

  // Helper: soft tactile click (Perkins / UI focus / paper feed)
  const addClick = (startSec: number, freq: number, gain: number, pan = 0) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(0.032 * SR);
    const gL = gain * (pan <= 0 ? 1 : 0.7);
    const gR = gain * (pan >= 0 ? 1 : 0.7);
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const dt = k / SR;
      const env = Math.exp(-dt * 140);
      const noise = (Math.sin(k * 12.9898) * 43758.5453) % 1;
      const sig = Math.sin(2 * Math.PI * freq * dt) * 0.65 + noise * 0.35;
      L[startIdx + k] += sig * env * gL;
      R[startIdx + k] += sig * env * gR;
    }
  };

  // Helper: smooth stereo air whoosh transition
  const addWhoosh = (startSec: number, durSec: number, gain: number) => {
    const startIdx = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    let lpL = 0;
    let lpR = 0;
    for (let k = 0; k < len && startIdx + k < n; k++) {
      const u = k / len;
      const env = Math.sin(u * Math.PI) ** 1.6;
      const alpha = 0.04 + 0.16 * Math.sin(u * Math.PI);
      const nL = Math.sin(k * 0.713 + 1.3) * 0.5 + ((Math.sin(k * 78.233) * 1941.3) % 1) * 0.5;
      const nR = Math.sin(k * 0.691 + 2.7) * 0.5 + ((Math.sin(k * 63.171) * 2387.1) % 1) * 0.5;
      lpL += alpha * (nL - lpL);
      lpR += alpha * (nR - lpR);
      L[startIdx + k] += lpL * env * gain;
      R[startIdx + k] += lpR * env * gain;
    }
  };

  // 2) Subtle transition whoosh on every scene entry
  addWhoosh(0.02, 0.55, 0.14);

  // 3) Scene-specific professional studio SFX
  switch (scene.sfxProfile) {
    case 'intro-chime':
      addChime(0.05, 523.25, 1.4, 0.16, -0.3);
      addChime(0.18, 659.25, 1.5, 0.16, 0.0);
      addChime(0.32, 783.99, 1.8, 0.18, 0.3);
      addChime(0.46, 1046.5, 2.2, 0.16, 0.0);
      break;
    case 'ui-ticks':
      [1.8, 4.1, 6.4, 8.7, 11.0].forEach((sec, idx) => {
        if (sec < totalSec - 1) addClick(sec, 720 + idx * 55, 0.09, idx % 2 === 0 ? -0.25 : 0.25);
      });
      break;
    case 'perkins-bell':
      // Crisp Perkins 6-key typing clicks
      for (let t = 1.6; t < totalSec - 4.0; t += 0.34) {
        if (Math.sin(t * 1.9) > -0.35) addClick(t, 440 + ((Math.floor(t * 10) % 5) * 45), 0.085, -0.15);
      }
      // Classic bright 5-cell brass margin bell!
      addChime(Math.max(4, totalSec * 0.62), 2093, 1.3, 0.15, 0.25);
      addChime(Math.max(4, totalSec * 0.62) + 0.015, 4186, 0.8, 0.06, 0.25);
      break;
    case 'touch-chords':
      [1.8, 3.0, 4.2, 5.6, 7.0, 8.4, 10.2].forEach((sec, i) => {
        if (sec < totalSec - 1.5) {
          addClick(sec, 620 + (i % 3) * 80, 0.08, i % 2 === 0 ? -0.3 : 0.3);
        }
      });
      addChime(totalSec * 0.72, 659.25, 0.9, 0.11, 0.15);
      addChime(totalSec * 0.72 + 0.11, 987.77, 1.0, 0.11, 0.15);
      break;
    case 'display-ripple':
      for (let i = 0; i < 6; i++) {
        addClick(2.2 + i * 0.12, 950 + i * 90, 0.055, -0.6 + i * 0.24);
      }
      addWhoosh(totalSec * 0.52, 0.45, 0.11);
      addChime(totalSec * 0.54, 783.99, 0.8, 0.1, 0.0);
      break;
    case 'offline-ping':
      addChime(totalSec * 0.46, 587.33, 0.8, 0.12, -0.2);
      addChime(totalSec * 0.46 + 0.12, 880.0, 1.1, 0.13, 0.2);
      break;
    case 'urdu-shimmer':
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        addChime(1.1 + i * 0.14, f, 1.2, 0.085, -0.4 + i * 0.26);
      });
      break;
    case 'save-chime':
      [totalSec * 0.36, totalSec * 0.5, totalSec * 0.64].forEach((sec, i) => {
        addChime(sec, 659.25 + i * 130, 0.85, 0.11, 0.2);
      });
      break;
    case 'embosser-feed':
      for (let t = 1.5; t < Math.min(totalSec - 2.0, 11.5); t += 0.24) {
        addClick(t, 280 + (Math.floor(t * 7) % 3) * 35, 0.05, -0.25);
      }
      addChime(totalSec * 0.72, 783.99, 1.0, 0.09, 0.2);
      break;
    case 'pricing-chime':
      addChime(0.45, 587.33, 1.1, 0.12, -0.25);
      addChime(0.62, 880.0, 1.4, 0.12, 0.25);
      break;
    case 'closing-swell':
      addChime(totalSec - 2.8, 261.63, 2.5, 0.14, -0.35);
      addChime(totalSec - 2.55, 329.63, 2.4, 0.14, -0.1);
      addChime(totalSec - 2.3, 392.0, 2.2, 0.15, 0.15);
      addChime(totalSec - 2.0, 523.25, 2.0, 0.16, 0.35);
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

async function synthesizeSceneAudio(
  scene: DemoSceneItem,
  lang: DemoLanguage,
  wavOut: string,
  mp3Out: string
): Promise<{ voiceUsed: string; durationSec: number }> {
  if (fs.existsSync(wavOut) && fs.statSync(wavOut).size > 4000 && fs.existsSync(mp3Out)) {
    return {
      voiceUsed: scene.voiceName,
      durationSec: getMediaDurationSec(wavOut, scene.estimatedSec),
    };
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing.');
  }

  const text = lang === 'ur' ? scene.narrationUr : scene.narrationEn;
  const style = lang === 'ur' ? scene.speechStyleUr : scene.speechStyleEn;
  const voices = Array.from(new Set([scene.voiceName, scene.fallbackVoiceName, 'Kore']));
  // Rotate starting model across scenes so we balance load across all 3 TTS models!
  const allModels = ['gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-lite-tts'];
  const startOffset = (scene.index + (lang === 'ur' ? 1 : 0)) % 2;
  const models = [
    allModels[startOffset],
    allModels[(startOffset + 1) % allModels.length],
    allModels[(startOffset + 2) % allModels.length],
  ];

  let lastErr: unknown = null;
  for (const model of models) {
    const supportsAnnotations = model.startsWith('gemini-3.8-');
    for (const voice of voices) {
      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            supportsAnnotations
              ? {
                  type: 'text',
                  text,
                  annotations: [{ type: 'speech_metadata', style }],
                }
              : {
                  type: 'text',
                  text,
                },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: lang === 'ur' ? 'ur-PK' : 'en-US', voice }],
          },
          store: false,
        });

        const audioData = interaction.output_audio?.data;
        if (!audioData) throw new Error('Empty output_audio');

        const wavBuf = Buffer.from(audioData, 'base64');
        fs.mkdirSync(path.dirname(wavOut), { recursive: true });
        fs.writeFileSync(wavOut, wavBuf);

        // Save crisp 64kbps MP3 for fast web interactive playback
        fs.mkdirSync(path.dirname(mp3Out), { recursive: true });
        execFileSync(
          ffmpegPath,
          ['-y', '-i', wavOut, '-codec:a', 'libmp3lame', '-b:a', '64k', '-ar', '24000', '-ac', '1', mp3Out],
          { stdio: 'ignore' }
        );

        const durationSec = getMediaDurationSec(wavOut, scene.estimatedSec);
        console.log(`  [TTS] ${lang}/${scene.id} model=${model} voice=${voice} dur=${durationSec.toFixed(2)}s`);
        return { voiceUsed: voice, durationSec };
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`  [TTS retry] ${lang}/${scene.id} model=${model} voice=${voice}: ${msg.slice(0, 140)}`);
        if (msg.includes('429') || msg.toLowerCase().includes('rate limit') || msg.toLowerCase().includes('too_many_requests')) {
          break;
        }
        await new Promise((r) => setTimeout(r, 700));
      }
    }
  }
  throw lastErr || new Error(`Failed TTS for ${lang}/${scene.id}`);
}

async function renderSceneMp4(
  scene: DemoSceneItem,
  lang: DemoLanguage,
  voiceWavPath: string,
  narrationDurationSec: number,
  bedSfxWavPath: string,
  outMp4Path: string,
  globalStartSec: number
): Promise<number> {
  const leadInSec = scene.index === 1 ? 0.45 : 0.2;
  const tailOutSec = scene.index === SBRAILLE_DEMO_SCENES.length ? 2.4 : 0.6;
  const totalSec = leadInSec + narrationDurationSec + tailOutSec;
  const totalFrames = Math.max(FPS, Math.ceil(totalSec * FPS));

  // Generate stereo studio background music + real timed SFX matching exact totalSec
  synthesizeStudioBedAndSfx(scene, totalSec, bedSfxWavPath);

  const canvas = createCanvas(DEMO_CANVAS_WIDTH, DEMO_CANVAS_HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const fonts = {
    sans: '"Noto Sans", "DejaVu Sans", sans-serif',
    mono: '"JetBrains Mono", "DejaVu Sans Mono", monospace',
    urdu: '"Noto Naskh Arabic", "Noto Nastaliq Urdu", "DejaVu Sans", sans-serif',
  };

  // Broadcast studio audio mastering chain: warm voice EQ + gentle delay + stereo bed/SFX mix + limiter
  const delayMs = Math.round(leadInSec * 1000);
  const filterComplex = [
    `[1:a]aresample=${SR},pan=stereo|c0=c0|c1=c0,highpass=f=75,equalizer=f=180:t=q:w=1.2:g=1.8,equalizer=f=3200:t=q:w=1.6:g=1.5,adelay=${delayMs}|${delayMs},apad=pad_dur=${tailOutSec.toFixed(2)},atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=1.18[vo]`,
    `[2:a]aresample=${SR},atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.95[bed]`,
    `[vo][bed]amix=inputs=2:duration=first:weights=1.15 0.92:normalize=0,alimiter=limit=0.94[aout]`,
  ].join(';');

  const ffmpegArgs = [
    '-y',
    '-f', 'rawvideo',
    '-pixel_format', 'rgba',
    '-video_size', `${DEMO_CANVAS_WIDTH}x${DEMO_CANVAS_HEIGHT}`,
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-i', voiceWavPath,
    '-i', bedSfxWavPath,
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
      else reject(new Error(`ffmpeg scene ${scene.id} failed (${code}): ${stderrBuf.slice(-400)}`));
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

  console.log(`  [MP4] ${lang}/${scene.id} frames=${totalFrames} dur=${totalSec.toFixed(2)}s sfx=${scene.sfxProfile}`);
  return totalSec;
}

async function buildLanguage(lang: DemoLanguage) {
  console.log(`\n=== Building STUDIO ${lang.toUpperCase()} Action Demonstration (11 Scenes) ===`);
  const langTmp = path.join(TMP_DIR, lang);
  const langAudioOut = path.join(DEMO_AUDIO_DIR, lang);
  fs.mkdirSync(langTmp, { recursive: true });
  fs.mkdirSync(langAudioOut, { recursive: true });
  fs.mkdirSync(DEMO_VIDEO_DIR, { recursive: true });

  const sceneManifest: Record<string, { durationSec: number; voiceUsed: string; sfxProfile: string }> = {};
  const partPaths: string[] = [];
  let globalStartSec = 0;

  for (const scene of SBRAILLE_DEMO_SCENES) {
    const wavPath = path.join(langTmp, `${scene.id}.wav`);
    const bedSfxPath = path.join(langTmp, `${scene.id}-bed-sfx.wav`);
    const mp3Path = path.join(langAudioOut, `${scene.id}.mp3`);
    const { voiceUsed, durationSec } = await synthesizeSceneAudio(scene, lang, wavPath, mp3Path);

    const partMp4 = path.join(langTmp, `${scene.id}.mp4`);
    let actualPartDur: number;
    if (fs.existsSync(partMp4) && fs.statSync(partMp4).size > 15000) {
      actualPartDur = getMediaDurationSec(partMp4, durationSec + 0.8);
      console.log(`  [MP4 cached] ${lang}/${scene.id} dur=${actualPartDur.toFixed(2)}s`);
    } else {
      actualPartDur = await renderSceneMp4(
        scene,
        lang,
        wavPath,
        durationSec,
        bedSfxPath,
        partMp4,
        globalStartSec
      );
    }
    partPaths.push(partMp4);
    sceneManifest[scene.id] = {
      durationSec: Number(actualPartDur.toFixed(2)),
      voiceUsed,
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
  console.log(`=== DONE ${lang.toUpperCase()}: ${DEMO_VIDEO_FILES[lang]} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${globalStartSec.toFixed(1)}s) ===`);
  return { totalSec: Number(globalStartSec.toFixed(2)), scenes: sceneManifest, file: DEMO_VIDEO_FILES[lang], sizeBytes: stat.size };
}

async function main() {
  registerSystemFonts();
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const en = await buildLanguage('en');
  const ur = await buildLanguage('ur');

  const manifest = {
    version: '2.0-studio',
    generatedAt: new Date().toISOString(),
    fps: FPS,
    resolution: `${DEMO_CANVAS_WIDTH}x${DEMO_CANVAS_HEIGHT}`,
    sceneCount: SBRAILLE_DEMO_SCENES.length,
    en,
    ur,
  };
  fs.mkdirSync(DEMO_AUDIO_DIR, { recursive: true });
  fs.writeFileSync(path.join(DEMO_AUDIO_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\nStudio manifest written to public/demo-audio/manifest.json');
}

main().catch((err) => {
  console.error('Studio demo generation failed:', err);
  process.exit(1);
});
