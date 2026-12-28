import 'dotenv/config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { GoogleGenAI } from '@google/genai';
import { SBRAILLE_DEMO_SCENES } from '../src/data/sbrailleDemoData.ts';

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

const ROOT = path.resolve(import.meta.dirname, '..');
const DEMO_AUDIO_DIR = path.join(ROOT, 'public', 'demo-audio');
const TMP_DIR = path.join(os.tmpdir(), 'sbraille-scene11-regen');

// Audio transcription and TTS require v1beta on @google/genai.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function wrapPcmAsWavIfNeeded(rawBuf: Buffer, mimeType: string): Buffer {
  if (rawBuf.length >= 4 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuf;
  }
  let sampleRate = 24000;
  const rateMatch = /rate=(\d+)/i.exec(mimeType || '');
  if (rateMatch) {
    const parsed = parseInt(rateMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) sampleRate = parsed;
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + rawBuf.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(rawBuf.length, 40);
  return Buffer.concat([header, rawBuf]);
}

async function generateScene11(lang: 'en' | 'ur') {
  const scene = SBRAILLE_DEMO_SCENES.find((s) => s.id === 'demo-11');
  if (!scene) throw new Error('demo-11 not found');

  const text = lang === 'en' ? scene.narrationEn : scene.narrationUr;
  const style = lang === 'en' ? scene.speechStyleEn : scene.speechStyleUr;
  const language = lang === 'en' ? 'en-US' : 'ur-PK';

  console.log(`\nSynthesizing ${lang.toUpperCase()} Scene 11 with voice ${scene.voiceName}...`);
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language,
          voice: scene.voiceName,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error(`No audio returned for ${lang} demo-11`);
  }

  const rawBuf = Buffer.from(audio.data, 'base64');
  const wavBuf = wrapPcmAsWavIfNeeded(rawBuf, audio.mime_type || 'audio/wav');
  const wavPath = path.join(TMP_DIR, `demo-11-${lang}.wav`);
  const mp3Path = path.join(DEMO_AUDIO_DIR, lang, 'demo-11.mp3');
  fs.mkdirSync(path.dirname(mp3Path), { recursive: true });
  fs.writeFileSync(wavPath, wavBuf);

  execFileSync(
    ffmpegPath,
    ['-y', '-i', wavPath, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', mp3Path],
    { stdio: 'ignore' }
  );

  const mp3Bytes = fs.readFileSync(mp3Path);
  console.log(`  Saved ${mp3Path} (${(mp3Bytes.length / 1024).toFixed(1)} KB)`);

  // Transcribe back to verify spoken website URL and email address
  const verify = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: mp3Bytes.toString('base64'),
        mime_type: 'audio/mp3',
      },
      {
        type: 'text',
        text: 'Transcribe this audio verbatim, keeping exact spelled letters, website URL, and email address.',
      },
    ],
    store: false,
  });
  console.log(`  [VERIFY ${lang.toUpperCase()}]: ${verify.output_text}`);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing in environment');
  }
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const only = process.argv[2];
  if (!only || only === 'en') await generateScene11('en');
  if (!only || only === 'ur') await generateScene11('ur');
}

main().catch((err) => {
  console.error('Scene 11 regeneration failed:', err);
  process.exit(1);
});
